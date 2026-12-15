"""Marking steps: the next one, later ones, late ones, undoing, changing a time; what "now" follows."""
from conftest import D, at_ms

HOUR = 3600_000
MIN = 60_000


def marks(app):
    return app.bake()['marks']


def setup_dough(app, minutes_after_autolyse=-40):
    """Bake made; everything before the dough marked; the clock near the dough stage."""
    app.start()
    url = app.new_bake()
    app.mark_before(stop_type='autolyse')
    app.at(app.step('autolyse')['at'] + minutes_after_autolyse * MIN)
    app.open_stage_of('autolyse')
    return url


def test_box_of_the_next_step_opens_its_instructions_at_any_hour(app):
    setup_dough(app, -40)
    app.p.click('#st-autolyse .cbx'); app.wait(200)
    assert app.p.locator('.sheet .huge, .sheet h2').first.inner_text() == 'מערבבים קמח ומים'
    assert 'autolyse' not in marks(app)
    app.p.click('.sheet [data-act=zoomDone]'); app.wait(200)
    assert 'autolyse' in marks(app)
    # Now the step after it is the next one, and behaves the same.
    app.p.click('#st-levain .cbx'); app.wait(200)
    assert app.p.locator('.sheet [data-act=zoomDone]').count() == 1 and 'levain' not in marks(app)


def test_box_of_a_later_step_asks_about_the_ones_before(app):
    setup_dough(app, -40)
    app.p.click('#st-fold1 .cbx'); app.wait(200)
    sheet = app.text('.sheet')
    assert 'לסמן גם את הצעדים הקודמים?' in sheet and 'לסמן הכול' in sheet
    app.p.click('.sheet [data-act=aheadNo]'); app.wait(150)
    assert 'fold1' not in marks(app)
    app.p.click('#st-fold1 .cbx'); app.p.click('.sheet [data-act=aheadYes]'); app.wait(200)
    m = marks(app)
    assert all(k in m for k in ('autolyse', 'levain', 'fold1'))
    # The system never marks anything on its own: fold2 stays open.
    assert 'fold2' not in m


def test_only_the_last_mark_can_be_undone(app):
    setup_dough(app, 120)
    app.p.click('#st-fold1 .cbx'); app.p.click('.sheet [data-act=aheadYes]'); app.wait(200)
    app.p.click('#st-autolyse .cbx'); app.wait(250)
    assert 'autolyse' in marks(app)
    toast = app.p.locator('#toast')
    assert toast.inner_text().strip(), 'a word on why it stayed marked'
    # The toast sits above the tabs, on one line.
    box, tabs = toast.bounding_box(), app.p.locator('nav.tabs, #tabbar, .tabbar').first.bounding_box()
    assert box['y'] + box['height'] <= tabs['y'] + 1 and box['height'] < 60
    app.p.click('#st-fold1 .cbx'); app.wait(200)
    assert 'fold1' not in marks(app) and 'levain' in marks(app)


def test_now_follows_the_plan_not_the_marks(app):
    app.start()
    app.new_bake()
    app.at(app.step('wake2')['at'] + 5 * MIN)
    # wake1 never marked: still, the refresh on now is the second one.
    assert 'עכשיו · רענון שני' in app.text('section.status')
    assert app.p.locator('.nowpill').count() >= 1


def test_a_stage_past_without_marks_says_so(app):
    app.start()
    app.new_bake()
    app.at(app.step('final')['at'] + 2 * HOUR)
    app.open_stage_of('wake2')
    stage = app.p.locator('.stg[data-val=wake2]').inner_text()
    assert 'לא סומן' in stage
    row = app.p.locator('#st-wake2').inner_text()
    assert 'לא סומן' in row
    color = app.p.eval_on_selector('#st-wake2 .tm.miss', 'e => getComputedStyle(e).color')
    assert color != app.p.eval_on_selector('#st-wake2 .stt', 'e => getComputedStyle(e).color')


def test_a_stage_past_partly_marked_counts_its_marks(app):
    setup_dough(app, 6 * 60)
    app.p.evaluate("""() => { const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
      b.marks.autolyse = b.steps.find(s => s.id === 'autolyse').at; localStorage.setItem('sourdough:bakes', JSON.stringify(L)); }""")
    app.at(app.step('check')['at'] + 2 * HOUR)
    assert '1 מתוך 6' in app.p.locator('.stg[data-val=autolyse]').inner_text()


def test_marking_late_asks_when_with_a_day_wheel(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_id='wake2')
    app.at(app.step('wake2')['at'] + 10 * HOUR)  # next morning
    app.open_stage_of('wake2')
    app.p.click('#st-wake2 .cbx'); app.wait(300)
    sheet = app.text('.sheet')
    assert 'רענון 1:2:2' in sheet and 'מתי בוצע?' in sheet
    wheels = app.p.eval_on_selector_all('.sheet .wheel', 'els => els.map(e => e.dataset.wheel)')
    assert wheels == ['day', 'm', 'h'], 'day, then minutes, then hours: in RTL the hours sit on the left'
    assert app.p.eval_on_selector_all('.sheet .wheel[data-wheel=day] .wi', 'els => els.map(e => e.textContent)') == ['אתמול', 'היום']
    sel = app.p.eval_on_selector_all('.sheet .wi.sel', 'els => els.map(e => e.textContent)')
    assert sel == ['אתמול', '20', '22'], 'set to the planned time'
    hx = {k: app.p.eval_on_selector(f'.sheet .wheel[data-wheel={k}]', 'e => e.getBoundingClientRect().left') for k in 'hm'}
    assert hx['h'] < hx['m'], 'hours left of minutes'
    # Pick 21:30, yesterday.
    app.p.evaluate("document.querySelector('.sheet .wheel[data-wheel=h]').scrollTop = 21 * 44; document.querySelector('.sheet .wheel[data-wheel=m]').scrollTop = 30 * 44")
    app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(250)
    got = at_ms(marks(app)['wake2'])
    assert (got.day, got.hour, got.minute) == (13, 21, 30)
    # The plan follows the time picked: the feeding moves 50 minutes earlier (22:20 → 21:30), not more.
    feed = app.p.evaluate("""async () => { const B = await import('/js/bakes.js');
      return B.track(JSON.parse(localStorage.getItem('sourdough:bakes'))[0]).eff.final; }""")
    assert app.step('final')['at'] - feed == 50 * MIN


def test_marking_late_with_open_steps_before_marks_them_at_their_planned_times(app):
    app.start()
    app.new_bake()
    app.at(app.step('wake2')['at'] + 10 * HOUR)
    app.open_stage_of('wake2')
    app.p.click('#st-wake2 .cbx'); app.wait(300)
    sheet = app.text('.sheet')
    assert 'גם הצעדים הקודמים שלא סומנו יסומנו, בשעות המתוכננות.' in sheet
    assert app.p.locator('.sheet [data-act=pickOk]').inner_text() == 'לסמן הכול'
    app.p.click('.sheet [data-act=pickOk]'); app.wait(250)
    m = marks(app)
    assert m['wake1'] == app.step('wake1')['at'] and m['wake2'] == app.step('wake2')['at']


def test_changing_the_time_of_a_mark(app):
    setup_dough(app, 120)
    app.p.click('#st-fold1 .cbx'); app.p.click('.sheet [data-act=aheadYes]'); app.wait(200)
    app.p.click('#st-autolyse .tm.edit'); app.wait(300)
    assert 'מתי בוצע?' in app.text('.sheet')
    assert app.p.eval_on_selector_all('.sheet .wheel', 'els => els.map(e => e.dataset.wheel)') == ['m', 'h'], 'one day: no day wheel'
    app.p.evaluate("document.querySelector('.sheet .wheel[data-wheel=h]').scrollTop = 13 * 44; document.querySelector('.sheet .wheel[data-wheel=m]').scrollTop = 20 * 44")
    app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(200)
    got = at_ms(marks(app)['autolyse'])
    assert (got.hour, got.minute) == (13, 20)
    # A time after the next mark is held at the next mark; never after now.
    app.p.click('#st-autolyse .tm.edit'); app.wait(300)
    app.p.evaluate("document.querySelector('.sheet .wheel[data-wheel=h]').scrollTop = 23 * 44")
    app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(200)
    assert marks(app)['autolyse'] == marks(app)['levain']


def test_done_stages_are_grouped(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='autolyse')
    app.at(app.step('autolyse')['at'] - HOUR)
    grp = app.p.locator('.stg[data-val=done]')
    assert grp.count() == 1 and 'שלבים שהסתיימו' in grp.inner_text() and '3' in grp.inner_text()
    grp.click(); app.wait(150)
    assert app.p.locator('.stg[data-val=wake1]').count() == 1


def test_a_stage_done_early_ends_the_wait_before_it(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='divide')
    early = app.step('divide')['at'] - 80 * MIN
    app.p.evaluate("""(t) => { const L = JSON.parse(localStorage.getItem('sourdough:bakes')); const b = L[0];
      b.marks.divide = t; b.marks.shape = t + 15 * 60000; localStorage.setItem('sourdough:bakes', JSON.stringify(L)); }""", early)
    app.at(early + 40 * MIN)
    live = app.p.locator('.wline.live')
    assert live.count() == 1 and live.inner_text().startswith('במקרר')
    assert 'פנויים עד' in app.text('section.status')


def test_card_steps_through_its_actions(app):
    app.start()
    app.new_bake()
    app.at(app.steps()[0]['at'] + MIN)
    ticks = app.p.locator('section.status ul.ticks li')
    n = ticks.count()
    assert n == 3
    app.p.click('section.status [data-act=tick][data-val="wake1:0"]'); app.wait(120)
    assert app.bake()['ticks']['wake1'] == 1
    app.p.click('section.status [data-act=tick][data-val="wake1:0"]'); app.wait(120)
    assert app.bake()['ticks']['wake1'] == 0, 'a tick can be taken back'
    app.p.click('section.status [data-act=doneNow]'); app.wait(200)
    assert 'wake1' in marks(app) or app.bake()['ticks']['wake1'] == 1


def test_a_mark_is_never_later_than_now(app):
    setup_dough(app, 20)
    app.p.click('#st-autolyse .cbx'); app.wait(200)
    app.p.click('.sheet [data-act=zoomDone]'); app.wait(200)
    app.open_stage_of('autolyse')
    app.p.click('#st-autolyse .tm.edit'); app.wait(300)
    app.p.evaluate("document.querySelector('.sheet .wheel[data-wheel=h]').scrollTop = 23 * 44")
    app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(200)
    now = app.p.evaluate('Date.now()')
    assert marks(app)['autolyse'] <= now
