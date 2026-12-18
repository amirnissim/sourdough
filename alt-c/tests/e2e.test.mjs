// Browser smoke test of the whole journey, at phone and desktop sizes.
// Run: node --test tests/  (needs Playwright with Chromium installed)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { chromium = null; }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, () => ok(srv)));
}

async function measureUntil(p, done, max = 14) {
  for (let i = 0; i < max && !(await p.$(done)); i++) {
    await p.click('[data-act=plus]');
    await p.click('[data-act=measure]');
    await p.click('[data-act=snap]');
    await p.click('[data-act=saveMeasure]');
  }
  assert.ok(await p.$(done), `reached ${done}`);
}

for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
  test(`journey end to end (${name})`, { skip: !chromium && 'playwright not installed' }, async () => {
    const srv = await serve();
    const url = `http://localhost:${srv.address().port}/`;
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport, timezoneId: 'Asia/Jerusalem', locale: 'he-IL' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    try {
      await page.goto(url);
      // Sample bake in bulk, with the intro and a forecast band.
      assert.match(await page.textContent('.g-title'), /הבצק תופח/);
      assert.ok(await page.$('.intro'));
      await page.click('[data-act=introOk]');
      assert.equal(await page.$('.intro'), null);
      assert.match(await page.textContent('.forecast'), /\d\d:\d\d–\d\d:\d\d/);

      // Measuring: the cm stepper moves the marker; undo removes the measurement.
      const before = await page.$$eval('.mlist li', (l) => l.length);
      await page.click('[data-act=measure]');
      await page.click('.stepper[data-id=mh] [data-act=inc]');
      await page.click('[data-act=saveMeasure]');
      assert.equal(await page.$$eval('.mlist li', (l) => l.length), before + 1);
      await page.click('[data-act=undoMeasure]');
      assert.equal(await page.$$eval('.mlist li', (l) => l.length), before);

      // Folds are marked only by the user.
      await page.click('[data-act=fold]');
      assert.equal(await page.$$eval('.folds li.done', (l) => l.length), 3);

      await measureUntil(page, '[data-act=toShape]');
      await page.click('[data-act=toShape]');
      await page.click('[data-act=shapeDone]');
      assert.match(await page.textContent('h1'), /הבצק במקרר/);
      await page.click('[data-act=poke][data-k=slow]');
      await page.click('[data-act=toOven]');
      await page.click('[data-act=ovenDone]');
      await page.click('[data-act=result][data-k=over]');
      await page.click('[data-act=resultSave]');
      // Started at +10 from the sample's dense loaf; flat now takes it back to 0.
      assert.match(await page.textContent('.big-line'), /לפי הטבלה/);

      await page.goto(url + '#/log');
      assert.equal(await page.$$eval('table.log tbody tr', (l) => l.length), 2);

      // A new bake from feeding the starter, through the starter gauge to the mix screen.
      await page.goto(url + '#/new');
      await page.click('[data-act=startFeed]');
      await page.click('[data-act=feedDone]');
      assert.match(await page.textContent('.g-title'), /המחמצת/);
      await measureUntil(page, '[data-act=toMix]');
      await page.click('[data-act=toMix]');
      await page.click('.stepper[data-id=temp] [data-act=inc]');
      await page.click('[data-act=mixDone]');
      assert.match(await page.textContent('.g-title'), /הבצק תופח/);

      // A bake can be abandoned, after a confirmation.
      await page.click('[data-act=abandon]');
      await page.click('[data-act=confirmYes]');
      assert.match(await page.textContent('h1'), /אין לחם בתהליך/);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(overflow, 0, 'no horizontal overflow');
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      srv.close();
    }
  });
}
