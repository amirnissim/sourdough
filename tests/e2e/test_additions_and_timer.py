"""Olives (or another addition) counted in the loaves; the timer button and its calendar reminder."""
import re

from conftest import D

MIN = 60_000


def test_additions_marked_and_counted_in_the_loaves(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_id='fold1')
    app.at(app.step('fold1')['at'] + MIN)
    olives = app.p.locator('section.status ul.ticks li').first
    assert olives.inner_text().startswith('מוסיפים 50 גרם זיתים (לא חובה).')
    olives.locator('[data-act=extraAdd]').click(); app.wait(150)
    assert app.bake()['extras'] == {'olives': 50}
    assert '50 גרם' in app.p.locator('section.status [data-act=extraPick]').inner_text()
    app.p.click('section.status [data-act=extraPick]'); app.wait(300)
    assert 'משקל התוספות' in app.text('.sheet')
    vals = app.p.eval_on_selector_all('.sheet .wheel[data-wheel=g] .wi', 'els => els.map(e => e.dataset.v)')
    assert vals[0] == '0' and vals[-1] == '300' and len(vals) == 31
    app.p.evaluate("document.querySelector('.sheet .wheel[data-wheel=g]').scrollTop = 8 * 44"); app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(200)
    assert app.bake()['extras'] == {'olives': 80}
    # Dividing: weigh the dough, and share it with the additions in.
    app.open_stage_of('divide')
    app.p.click('#st-divide .stt'); app.wait(200)
    first = app.p.locator('.sheet .zacts li').first.inner_text()
    per = re.search(r'כ־(\d+) גרם', first).group(1)
    assert first.startswith('מוציאים את הבצק למשטח, שוקלים אותו, ומחלקים ל־2 חלקים שווים במשקל')
    recipe = app.step('divide')['amt']['weight']
    assert int(per) == round((recipe * 2 + 80) / 2 / 10) * 10


def test_divide_without_additions_uses_the_recipe(app):
    app.start()
    app.new_bake()
    app.open_stage_of('divide')
    app.p.click('#st-divide .stt'); app.wait(200)
    first = app.p.locator('.sheet .zacts li').first.inner_text()
    assert f"כ־{app.step('divide')['amt']['weight']} גרם" in first


def rest_card(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='fold')
    app.at(app.step('fold1')['at'] - 40 * MIN)


def test_timer_button_tells_of_the_full_app_and_offers_the_calendar(app):
    rest_card(app)
    btn = app.p.locator('section.status .timerbtn')
    assert btn.inner_text().strip() == 'טיימר ל־40 דקות'
    btn.click(); app.wait(200)
    sheet = app.text('.sheet')
    for line in ('טיימר שמצלצל גם כשהטלפון נעול', 'בקרוב באפליקציה המלאה', 'בינתיים אפשר להוסיף תזכורת ליומן, לזמן הצעד הבא.',
                 'ביומן אפשר לקבוע התראה בזמן האירוע, לפני השמירה.'):
        assert line in sheet
    assert app.p.locator('.sheet [data-act=timerClose]').count() >= 1
    with app.p.expect_download() as dl:
        app.p.click('.sheet [data-act=timerCal]')
    txt = open(dl.value.path(), encoding='utf-8', newline='').read()
    assert txt.count('BEGIN:VEVENT') == 1 and 'SUMMARY:לחם: קיפול ראשון' in txt
    assert app.p.locator('.sheet').count() == 0


def test_timer_close(app):
    rest_card(app)
    app.p.click('section.status .timerbtn'); app.wait(150)
    app.p.click('.sheet [data-act=timerClose] >> nth=-1'); app.wait(150)
    assert app.p.locator('.sheet').count() == 0


def test_timer_on_android_opens_google_calendar(make_app):
    app = make_app(user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')
    rest_card(app)
    opened = []
    app.p.context.on('page', lambda pg: opened.append(pg))
    app.p.context.route('https://calendar.google.com/**', lambda r: r.fulfill(status=200, body='ok'))
    app.p.click('section.status .timerbtn'); app.wait(150)
    app.p.click('.sheet [data-act=timerCal]'); app.wait(500)
    assert opened, 'a new tab'
    url = opened[0].url
    assert url.startswith('https://calendar.google.com/calendar/render?action=TEMPLATE')
    assert 'dates=' in url and 'text=' in url


def test_waiting_card_has_the_timer_too(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='autolyse')
    app.at(app.step('autolyse')['at'] - 90 * MIN)
    assert app.p.locator('section.status .timerbtn').inner_text().strip() == 'טיימר לשעה ו־30 דקות' or \
        'טיימר ל' in app.p.locator('section.status .timerbtn').inner_text()
