"""The page of a bake: its calendar, the card on now through the whole bake, its menu."""
import re

from conftest import D, at_ms

HOUR = 3600_000
MIN = 60_000


def status(app):
    return app.text('section.status').replace('\n', ' | ')


def test_bake_page_head_calendar_and_stages(app):
    app.start()
    app.new_bake()
    assert 'לחם ליום שלישי, 11:00' in app.text('.pagehead'), 'named for when it is eaten'
    heads = app.p.eval_on_selector_all('.bcal .calhead', 'els => els.map(e => e.innerText.replace(/\\n/g, " "))')
    assert heads == ['היום 13.12', 'מחר 14.12', 'שלישי 15.12']
    stages = app.p.eval_on_selector_all('.stg', 'els => els.map(e => e.innerText.split("\\n")[0])')
    assert stages == ['רענון ראשון', 'רענון שני', 'האכלה', 'בצק', 'עיצוב', 'תנור']
    # Blocks in the calendar never overlap.
    boxes = app.p.eval_on_selector_all('.bcal .cb6', 'els => els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.bottom]; })')
    for i, a in enumerate(boxes):
        for b in boxes[i + 1:]:
            if abs(a[0] - b[0]) < 5:
                assert a[2] <= b[1] + 0.5 or b[2] <= a[1] + 0.5, 'calendar blocks overlap'


def test_wait_lines_between_stages(app):
    app.start()
    app.new_bake()
    lines = app.p.locator('.wline').all_inner_texts()
    assert lines[0] == 'המחמצת מתעוררת · כ־9 שעות'
    assert 'המחמצת תוססת · כ־6 שעות' in lines and 'במקרר · כ־11 שעות' in lines


def test_planned_card_and_calendar_offer(app):
    app.start()
    app.new_bake()
    s = status(app)
    assert 'לפני ההתחלה' in s and 'מתחילים היום 13:15' in s and '20 גרם מחמצת · 40 קמח · 35 מים' in s
    tip = app.text('.tipcard')
    assert 'תזכורות ביומן' in tip
    with app.p.expect_download() as dl:
        app.p.click('[data-act=remind][data-val=yes]')
    assert dl.value.suggested_filename.endswith('.ics')
    app.wait(150)
    assert app.p.locator('.tipcard').count() == 0 and app.bake()['reminded'] is True


def test_calendar_offer_can_be_declined(app):
    app.start()
    app.new_bake()
    app.p.click('[data-act=remind][data-val=no]')
    app.wait(150)
    assert app.p.locator('.tipcard').count() == 0


def test_shared_plan_link_opens_the_plan_even_on_a_first_visit(app):
    app.start(welcomed=False)
    app.go('#/plan?s=winter&a=week&m=pot&mx=hand&n=3&sz=medium&f=strong&wl=72&d=2026-12-20&t=09:00')
    assert '/plan' in app.p.url
    t = app.text()
    assert 'רענון' in t and 'תנור' in t


def test_menu_items_and_calendar_file(app):
    app.start()
    app.new_bake()
    app.p.click('[data-act=menu]'); app.wait(150)
    assert app.p.locator('.sheet [role=menuitem]').all_inner_texts() == ['המתכון', 'הוספה ליומן', 'שיתוף', 'שינוי', 'ביטול האפייה']
    with app.p.expect_download() as dl:
        app.p.click('.sheet [data-act=ics]')
    txt = open(dl.value.path(), encoding='utf-8', newline='').read()
    lines = txt.split('\r\n')
    assert txt.count('BEGIN:VEVENT') == len(app.steps()) + 1 == 14, 'each hands-on step, and the bread ready'
    assert txt.count('BEGIN:VALARM') == 14
    assert all(len(l.encode()) <= 75 for l in lines), 'calendar lines are folded at 75 octets'
    unfolded = re.sub(r'\r\n[ \t]', '', txt)
    urls = [l for l in unfolded.split('\r\n') if l.startswith('URL:')]
    b = app.bake()
    assert len(urls) == 14 and all(f"&id={b['id']}" in u and '#/plan?' in u for u in urls)
    assert 'SUMMARY:לחם: רענון 1:2:2' in unfolded


def test_menu_share_gives_word(app):
    app.start()
    app.new_bake()
    app.p.click('[data-act=menu]'); app.wait(150)
    app.p.click('.sheet [data-act=share]'); app.wait(300)
    assert app.p.locator('#toast').inner_text().strip() != ''


def test_menu_change_opens_the_recipe_while_planned(app):
    app.start()
    app.new_bake()
    app.p.click('[data-act=menu]'); app.wait(150)
    app.p.click('.sheet [data-act=edit]'); app.wait(250)
    assert '/newbake' in app.p.url and app.text('h1') == 'שינוי האפייה'


def test_menu_change_is_gone_once_started(app):
    app.start()
    app.new_bake()
    app.at(app.steps()[0]['at'] + MIN)
    app.p.click('[data-act=menu]'); app.wait(150)
    assert 'שינוי' not in app.p.locator('.sheet [role=menuitem]').all_inner_texts()


def test_cancel_asks_twice(app):
    app.start()
    app.new_bake()
    app.p.click('[data-act=menu]'); app.wait(150)
    app.p.click('.sheet [data-act=cancelBake]'); app.wait(100)
    assert app.p.locator('.sheet [data-act=cancelBake]').inner_text() == 'לביטול, לוחצים שוב'
    app.p.click('.sheet [data-act=cancelBake]'); app.wait(300)
    assert '/mine' in app.p.url and (app.store('sourdough:bakes') or []) == []


def test_card_on_now_for_a_refresh(app):
    app.start()
    app.new_bake()
    app.at(app.steps()[0]['at'] + MIN)
    s = status(app)
    assert 'עכשיו · רענון ראשון' in s and 'רענון 1:2:2' in s
    assert 'משאירים 20 גרם מחמצת' in s and 'מוסיפים 40 גרם קמח ו־35 גרם מים' in s
    assert 'הוספת הערה' in s and 'סיימתי' in s


def test_card_while_away_shows_the_next_amounts(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='final')
    app.at(app.step('final')['at'] - 4 * HOUR)
    s = status(app)
    assert 'פנויים עד 07:15' in s
    assert 'ואז: האכלה סופית 1:1:1.' in s and '90 גרם מחמצת · 90 קמח · 90 מים' in s
    assert app.p.locator('section.status .timerbtn').count() == 0, 'no timer for a wait over three hours'
    # The amounts keep each item whole when they wrap.
    assert app.p.locator('section.status .nw').count() == 3


def test_rest_card_within_a_stage(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='levain')
    app.at(app.step('autolyse')['at'] + 30 * MIN)
    s = status(app)
    assert 'הקמח והמים נחים' in s and 'מוסיפים מחמצת, ואחריה מלח ב־14:15' in s and 'טיימר ל־30 דקות' in s


def test_is_the_rise_over(app):
    app.start()
    app.new_bake()
    app.mark_before(stop_type='divide')
    app.at(app.step('divide')['at'] + MIN)
    assert app.p.locator('section.status [data-act=ready]').count() == 1
    app.p.click('section.status [data-act=notYet]'); app.wait(150)
    opts = app.p.locator('section.status [data-act=notYetMins]').all_inner_texts()
    assert len(opts) == 3
    app.p.click('section.status [data-act=notYetMins][data-val="30"]'); app.wait(150)
    before = app.step('divide')['at']
    app.p.click('section.status [data-act=delay]'); app.wait(250)
    assert 'נדחה' in app.p.locator('#toast').inner_text() or app.p.locator('#toast').inner_text().strip()
    from_track = app.p.evaluate("""async () => { const B = await import('/js/bakes.js');
      const b = JSON.parse(localStorage.getItem('sourdough:bakes'))[0]; return B.track(b).eff.divide; }""")
    assert from_track - before == 30 * MIN
    app.at(from_track + MIN)
    app.p.click('section.status [data-act=ready]'); app.wait(200)
    assert app.bake()['ready']['divide'] is True
    assert app.p.locator('section.status [data-act=ready]').count() == 0


def test_bread_ready_and_finished(app):
    app.start()
    app.new_bake()
    app.mark_all()
    app.at(app.step('bake')['at'] + 3 * HOUR)
    s = status(app)
    assert 'בתיאבון!' in s and 'מומלץ לפרוס כשעתיים לאחר סיום האפייה.' in s
    assert app.p.locator('section.status.celebrate .cbadge').count() == 1
    btn = app.p.locator('section.status [data-act=finishBake]')
    assert btn.inner_text().strip() == 'איך יצא?'
    btn.click(); app.wait(400)
    assert '/past' in app.p.url
    assert (app.store('sourdough:bakes') or []) == []
    assert len(app.store('sourdough:history')) == 1


def test_recipe_button_opens_this_bakes_recipe(app):
    app.start()
    app.new_bake(size='large')
    btn = app.p.locator('.allhead .recipelink')
    assert btn.inner_text().strip() == 'מתכון'
    btn.click(); app.wait(250)
    assert '/recipe' in app.p.url and app.text('h1') == 'המתכון'
    rows = app.p.locator('tbody tr').all_inner_texts()
    assert rows and any('קמח' in r for r in rows)
    assert app.p.locator('main button[data-key]').count() == 0, "a bake's recipe is read-only"


def test_route_plan_with_id_opens_the_bake(app):
    app.start()
    app.new_bake()
    b = app.bake()
    app.go(f"#/plan?{b['q']}&id={b['id']}")
    assert 'לחם ליום שלישי' in app.text('.pagehead')
    app.go(f"#/plan?{b['q']}&id=elsewhere")
    assert app.p.locator('.pagehead').count() == 0 or 'לחם ליום שלישי' not in app.text('.pagehead')
