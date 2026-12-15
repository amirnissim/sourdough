"""What can move when you're not home: dashed stages, the sheet, the line on a stage's card."""
MIN = 60_000
HOUR = 60 * MIN


def to_times(app):
    app.go('#/mine')
    app.p.click('button[data-act="newBake"] >> nth=0'); app.wait(200)
    app.p.click('a.btn >> text=אישור המתכון'); app.wait(250)


def test_planning_calendar_marks_flexible_stages(app):
    app.start()
    to_times(app)
    blocks = app.p.eval_on_selector_all('.calcol .blk', 'els => els.map(e => [e.classList.contains("flex"), e.innerText.split(" ")[0]])')
    assert blocks == [[True, 'רענון'], [True, 'רענון'], [True, 'האכלה'], [False, 'בצק'], [False, 'עיצוב'], [True, 'תנור']]
    assert app.p.locator('.legend').inner_text().split('\n')[:2] == ['גמיש', 'להיות בבית בזמן'] or \
        app.p.locator('.legend').inner_text().startswith('גמיש')
    style = app.p.eval_on_selector('.calcol .blk.flex', 'e => getComputedStyle(e).borderTopStyle')
    assert style == 'dashed'


def test_not_home_sheet(app):
    app.start()
    to_times(app)
    app.p.click('[data-act=flexInfo]'); app.wait(200)
    rows = app.p.eval_on_selector_all('.sheet .flexrow', 'els => els.map(e => [e.querySelector(".ftag").innerText, e.querySelector("b").innerText])')
    assert rows == [['עד שעתיים', 'רענון'], ['עד שעה', 'האכלה'], ['כ־5 שעות בבית', 'בצק'], ['חצי שעה', 'עיצוב'], ['כמה שעות', 'תנור']]
    t = app.text('.sheet')
    assert 'כל 50 דקות' in t, 'the folds of a winter kitchen'
    assert 'הבצק במקרר: 6 עד 20 שעות מתאימות.' in t
    assert 'משנים את שעת התנור, וכל השלבים זזים איתה.' in t
    app.p.click('.sheet [data-act=flexClose]'); app.wait(150)
    assert app.p.locator('.sheet').count() == 0


def test_folds_follow_the_kitchen(app):
    app.start()
    app.go('#/mine')
    app.p.click('button[data-act="newBake"] >> nth=0'); app.wait(200)
    app.p.click('[data-key=season][data-val=summer]')
    app.p.click('a.btn >> text=אישור המתכון'); app.wait(250)
    app.p.click('[data-act=flexInfo]'); app.wait(200)
    assert 'כל 40 דקות' in app.text('.sheet')


def test_bake_page_calendar_dashes_the_flexible_stages(app):
    app.start()
    app.new_bake()
    got = app.p.eval_on_selector_all('.bcal .cb6', 'els => els.map(e => [e.textContent, e.classList.contains("x")])')
    assert got == [['רענון', True], ['רענון', True], ['האכלה', True], ['בצק', False], ['עיצוב', False], ['תנור', True]]


def test_flexible_stage_cards_say_how_much(app):
    app.start()
    app.new_bake()
    assert 'אפשר עד שעתיים לפני או אחרי. מסמנים את השעה שבה עשיתם.' in app.text('section.status')
    # The refresh on now, then the feeding while away, then the dough: no line for the dough.
    app.at(app.steps()[0]['at'] + MIN)
    assert app.p.locator('section.status .flexline').count() == 1
    app.mark_before(stop_type='final')
    app.at(app.step('final')['at'] - 4 * HOUR)
    assert 'אפשר עד שעה לפני או אחרי.' in app.text('section.status')
    app.mark_before(stop_type='autolyse')
    app.at(app.step('autolyse')['at'] - 2 * HOUR)
    assert app.p.locator('section.status .flexline').count() == 0
    app.at(app.step('autolyse')['at'] + MIN)
    assert app.p.locator('section.status .flexline').count() == 0
    app.mark_before(stop_type='preheat')
    app.at(app.step('preheat')['at'] + MIN)
    assert 'אפשר לאפות כמה שעות מוקדם או מאוחר יותר: הבצק במקרר.' in app.text('section.status')
