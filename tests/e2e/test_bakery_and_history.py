"""The bakery list, the live strip, a finished bake and its page, older data."""
from conftest import D

HOUR = 3600_000


def finished(app, extras=None, notes=None):
    app.start()
    app.new_bake()
    app.p.evaluate("""([ex, no]) => { const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
      if (ex) b.extras = ex; if (no) b.notes = no; localStorage.setItem('sourdough:bakes', JSON.stringify(L)); }""", [extras, notes])
    app.mark_all()
    app.at(app.step('bake')['at'] + 3 * HOUR)
    app.p.click('section.status [data-act=finishBake]')
    app.wait(400)


def test_bakery_lists_a_bake_in_progress(app):
    app.start()
    app.new_bake()
    app.at(app.steps()[0]['at'] + 60_000)
    app.go('#/mine')
    t = app.text()
    assert 'בתהליך' in t and 'לחם ליום שלישי, 08:00' in t and 'רענון 1:2:2: עכשיו' in t
    app.p.locator('.rowmenu').first.click(); app.wait(150)
    assert app.p.locator('.sheet [role=menuitem]').all_inner_texts() == ['המתכון', 'הוספה ליומן', 'שיתוף', 'ביטול האפייה']


def test_live_strip_on_other_pages(app):
    app.start()
    app.new_bake()
    app.at(app.steps()[0]['at'] + 60_000)
    for r in ('#/mine', '#/guides', '#/welcome'):
        app.go(r)
        bar = app.p.locator('#livebar')
        assert bar.is_visible() and 'עכשיו: רענון 1:2:2' in bar.inner_text(), r
        tabs = app.p.locator('nav.tabs, #tabbar, .tabbar').first.bounding_box()
        box = bar.bounding_box()
        assert box['y'] + box['height'] <= tabs['y'] + 1, 'above the tabs'
    app.p.locator('#livebar').click(); app.wait(250)
    assert '/bake' in app.p.url


def test_finished_bake_page(app):
    finished(app, extras={'olives': 80}, notes={'levain': 'שמתי 370 גרם'})
    t = app.text()
    assert 'האפייה מיום שלישי 15.12' in t and 'איך יצא?' in t
    assert 'תוספות: 80 גרם' in t
    assert 'הערות מהצעדים' in t and 'שמתי 370 גרם' in t
    h = app.store('sourdough:history')[0]
    assert h['extras'] == 80 and h['stepNotes'][0]['note'] == 'שמתי 370 גרם'
    app.p.click('[data-act=rate] >> nth=0'); app.wait(150)
    assert app.store('sourdough:history')[0]['rating']
    app.p.click('[data-act=tag] >> nth=0'); app.wait(150)
    assert len(app.store('sourdough:history')[0]['tags']) == 1


def test_finished_bake_again_and_delete(app):
    finished(app)
    app.p.click('[data-act=again]'); app.wait(250)
    assert '/newbake' in app.p.url
    hid = app.store('sourdough:history')[0]['id']
    app.go(f'#/past?id={hid}')
    app.p.click('[data-act=delPast]'); app.wait(120)
    assert len(app.store('sourdough:history')) == 1, 'asks first'
    app.p.click('[data-act=delPast]'); app.wait(400)
    assert app.store('sourdough:history') == [] and '/mine' in app.p.url


def test_bakery_after_a_bake(app):
    finished(app)
    app.go('#/mine')
    t = app.text()
    assert 'כמו בפעם הקודמת' in t and 'הסתיימו' in t
    app.p.locator('.rowmenu').last.click(); app.wait(150)
    assert app.p.locator('.sheet').inner_text().split('\n')[:3] == ['פרטים', 'לאפות שוב', 'מחיקה']


def test_old_single_bake_moves_into_the_list(app):
    app.start(D(5, 15, 10))
    steps = app.p.evaluate("""async () => { const E = await import('/js/engine.js');
      const o = { ovenTime: new Date(2026, 11, 6, 8, 0), season: 'winter', loaves: 2, flour: 'strong', method: 'pot', starterAge: 'week', water: 70, schedule: E.QUIET_NIGHT };
      return E.plan(o, {}, new Date(2026, 11, 4, 15).getTime()).steps; }""")
    app.p.evaluate("""(s) => { localStorage.setItem('sourdough:active', JSON.stringify({ q: 's=winter&a=week&m=pot&mx=hand&n=2&f=strong&wl=70&d=2026-12-06&t=08:00',
      steps: s, done: ['wake1'], startedAt: 111, summary: { n: 2, flour: 'strong', wl: 70, method: 'pot', mx: 'hand', oven: new Date(2026, 11, 6, 8, 0).getTime() } })); }""", steps)
    app.go('#/mine'); app.p.reload(); app.wait(300)
    assert app.store('sourdough:active') is None
    bakes = app.store('sourdough:bakes')
    assert len(bakes) == 1 and bakes[0]['id'] == 'b111' and 'wake1' in bakes[0]['marks']


def test_old_step_names_are_brought_up_to_date(app):
    app.start()
    app.new_bake()
    app.p.evaluate("""() => { const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
      for (const s of b.steps) { if (s.id === 'wake1') s.title = 'מוציאים את המחמצת ומאכילים'; if (s.id === 'wake2') s.title = 'האכלת התעוררות 2';
        if (s.id === 'fold2') s.title = 'קיפול II'; }
      localStorage.setItem('sourdough:bakes', JSON.stringify(L)); }""")
    app.p.reload(); app.wait(250)
    for sid, name in (('wake1', 'רענון 1:2:2'), ('wake2', 'רענון 1:2:2'), ('fold2', 'קיפול שני')):
        app.open_stage_of(sid)
        assert app.p.locator(f'#st-{sid} .stn').inner_text().strip() == name, sid


def test_cancel_from_the_bakery_list_asks_twice(app):
    app.start()
    app.new_bake()
    app.go('#/mine')
    app.p.locator('.rowmenu').first.click(); app.wait(150)
    app.p.click('.sheet [data-act=cancelBake]'); app.wait(100)
    assert len(app.store('sourdough:bakes')) == 1
    app.p.click('.sheet [data-act=cancelBake]'); app.wait(300)
    assert (app.store('sourdough:bakes') or []) == [] and '/mine' in app.p.url


def test_delete_a_finished_bake_from_the_list_asks_twice(app):
    finished(app)
    app.go('#/mine')
    app.p.locator('.rowmenu').last.click(); app.wait(150)
    app.p.click('.sheet [data-act=menuDelHist]'); app.wait(100)
    assert len(app.store('sourdough:history')) == 1
    app.p.click('.sheet [data-act=menuDelHist]'); app.wait(400)
    assert app.store('sourdough:history') == []


def test_new_bake_button_with_bakes_in_the_list(app):
    app.start()
    app.new_bake()
    app.go('#/mine')
    fab = app.p.locator('.fab')
    assert fab.is_visible()
    fab.click(); app.wait(200)
    assert '/newbake' in app.p.url


def test_live_strip_is_not_on_its_own_bake_page(app):
    app.start()
    url = app.new_bake()
    app.at(app.steps()[0]['at'] + 60_000, url)
    bar = app.p.locator('#livebar')
    assert bar.count() == 0 or not bar.is_visible() or bar.inner_text().strip() == ''


def test_times_of_a_new_bake_show_the_other_bakes(app):
    app.start()
    app.new_bake()
    app.go('#/mine')
    app.p.click('.fab'); app.wait(200)
    app.p.click('a.btn >> text=אישור המתכון'); app.wait(250)
    assert app.p.locator('.blk.other').count() >= 1
    assert 'לחם ליום' in app.p.locator('.blk.other').first.inner_text() or app.p.locator('.legend .lg.other').count() == 1
