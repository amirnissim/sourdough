"""Browser tests: the site in a real Chromium, with a fake clock.

Run from the repository root:  python3 -m pytest tests/e2e
Needs:  pip install pytest playwright && python3 -m playwright install chromium
"""
import datetime
import functools
import http.server
import json
import os
import socketserver
import threading

import pytest
from playwright.sync_api import sync_playwright

# The one-off scripts these tests replaced, kept for reference only: never collected or run.
collect_ignore = ['legacy']

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TZ = 'Asia/Jerusalem'
J = datetime.timezone(datetime.timedelta(hours=2))  # Israel in December


def D(day, h, m=0, month=12, year=2026):
    """A wall-clock time in Israel (December 2026 by default)."""
    return datetime.datetime(year, month, day, h, m, tzinfo=J)


def at_ms(ms):
    return datetime.datetime.fromtimestamp(ms / 1000, J)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


@pytest.fixture(scope='session')
def base_url():
    handler = functools.partial(_Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f'http://127.0.0.1:{srv.server_address[1]}/'
    srv.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        yield br
        br.close()


class App:
    """A phone-sized page of the site, with helpers for the common moves."""

    def __init__(self, page, base):
        self.p = page
        self.base = base
        self.errors = []
        page.on('pageerror', lambda e: self.errors.append(str(e)))

    # ---- navigation and time ----
    def start(self, when=D(13, 9), welcomed=True):
        self.p.clock.install(time=when)
        self.p.goto(self.base)
        if welcomed:
            self.p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
        return self

    def go(self, route):
        self.p.goto(self.base + route)
        self.p.wait_for_timeout(150)

    def at(self, when, url=None):
        """Move the clock and reload (the page reads the clock as it renders)."""
        if isinstance(when, (int, float)):
            when = at_ms(when)
        self.p.clock.set_fixed_time(when)
        if url:
            self.p.goto(url)
        self.p.reload()
        self.p.wait_for_timeout(200)

    def wait(self, ms=150):
        self.p.wait_for_timeout(ms)

    # ---- stored data ----
    def store(self, key):
        return self.p.evaluate(f"JSON.parse(localStorage.getItem('{key}') || 'null')")

    def bake(self):
        return self.store('sourdough:bakes')[0]

    def steps(self):
        """Hands-on steps of the first bake: id, type, planned time (ms)."""
        return [s for s in self.bake()['steps'] if s.get('presence')]

    def step(self, sid):
        return next(s for s in self.bake()['steps'] if s['id'] == sid)

    def mark_before(self, stop_type=None, stop_id=None, through=False):
        """Mark the hands-on steps before a step (or through it) at their planned times."""
        self.p.evaluate("""([stopType, stopId, through]) => {
          const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
          for (const s of b.steps) {
            if (!s.presence) continue;
            const hit = (stopType && s.type === stopType) || (stopId && s.id === stopId);
            if (hit && !through) break;
            b.marks[s.id] = s.at;
            if (hit) break;
          }
          localStorage.setItem('sourdough:bakes', JSON.stringify(L));
        }""", [stop_type, stop_id, through])

    def mark_all(self):
        self.p.evaluate("""() => { const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
          for (const s of b.steps) if (s.presence) b.marks[s.id] = s.at; localStorage.setItem('sourdough:bakes', JSON.stringify(L)); }""")

    # ---- making a bake ----
    def new_bake(self, **choices):
        """From the bakery: a new bake with the default recipe (or `choices`), saved. Returns its URL."""
        self.go('#/mine')
        self.p.click('button[data-act="newBake"] >> nth=0')
        self.wait(200)
        for key, val in choices.items():
            if key == 'water':
                self.p.click(f'[data-act=water][data-val="{val}"]')
            elif key == 'loaves':
                cur = int(self.p.locator('.stepper .val').first.inner_text())
                for _ in range(abs(val - cur)):
                    self.p.click(f'button[data-act="loaves"][data-val="{1 if val > cur else -1}"]')
            else:
                self.p.click(f'[data-key={key}][data-val="{val}"]')
        self.p.click('a.btn >> text=אישור המתכון')
        self.wait(200)
        self.p.click('button[data-act="save"]')
        self.wait(300)
        return self.p.url

    def open_stage_of(self, sid):
        """Open stages in the list (and the group of done ones) until the row of a step shows."""
        for _ in range(12):
            if self.p.locator(f'#st-{sid}').count():
                return
            closed = self.p.locator('.stg[aria-expanded="false"]')
            if not closed.count():
                break
            # The stage holding the step, if known; else open them in order.
            vals = self.p.eval_on_selector_all('.stg[aria-expanded="false"]', 'els => els.map(e => e.dataset.val)')
            order = [s['id'] for s in self.steps()]
            pick = vals[0]
            if sid in order:
                before = [v for v in vals if v in order and order.index(v) <= order.index(sid)]
                pick = before[-1] if before else ('done' if 'done' in vals else vals[0])
            self.p.click(f'.stg[data-val="{pick}"]')
            self.wait(80)
        assert self.p.locator(f'#st-{sid}').count(), f'no row for {sid}'

    def text(self, sel='#app'):
        return self.p.locator(sel).first.inner_text()


@pytest.fixture
def app(browser, base_url):
    ctx = browser.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1,
                              timezone_id=TZ, service_workers='block', locale='he-IL')
    page = ctx.new_page()
    a = App(page, base_url)
    yield a
    errs = a.errors
    ctx.close()
    assert not errs, f'page errors: {errs}'


@pytest.fixture
def make_app(browser, base_url):
    """For tests that need their own viewport or user agent."""
    made = []

    def make(**ctx_opts):
        opts = dict(viewport={'width': 412, 'height': 915}, timezone_id=TZ, service_workers='block', locale='he-IL')
        opts.update(ctx_opts)
        ctx = browser.new_context(**opts)
        a = App(ctx.new_page(), base_url)
        made.append((ctx, a))
        return a
    yield make
    for ctx, a in made:
        errs = a.errors
        ctx.close()
        assert not errs, f'page errors: {errs}'
