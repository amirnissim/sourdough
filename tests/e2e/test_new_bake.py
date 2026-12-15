"""A new bake: the recipe choices, kept as a draft, then the times, then saved."""
from conftest import D


def pressed(app):
    return app.p.eval_on_selector_all('[aria-pressed=true]', 'els => els.map(e => (e.dataset.key || e.dataset.act) + "=" + e.dataset.val)')


def open_new(app):
    app.go('#/mine')
    app.p.click('button[data-act="newBake"] >> nth=0')
    app.wait(200)


def test_empty_bakery_offers_the_next_bread(app):
    app.start()
    app.go('#/mine')
    t = app.text()
    assert 'מתי הלחם הבא?' in t and 'תכנון הלחם' in t


def test_defaults(app):
    app.start()
    open_new(app)
    assert app.text('h1') == 'אפייה חדשה'
    assert sorted(pressed(app)) == sorted(['size=medium', 'flour=regular', 'water=70', 'age=twoWeeks', 'season=winter', 'k=1'])
    assert app.p.locator('.stepper .val').first.inner_text() == '2'


def test_kitchen_default_follows_the_month(app):
    app.start(D(10, 9, month=7))  # July: warm
    open_new(app)
    assert 'season=summer' in pressed(app)


def test_loaves_from_one_to_eight(app):
    app.start()
    open_new(app)
    for _ in range(10):
        app.p.click('button[data-act="loaves"][data-val="1"]')
    assert app.p.locator('.stepper .val').first.inner_text() == '8'
    for _ in range(10):
        app.p.click('button[data-act="loaves"][data-val="-1"]')
    assert app.p.locator('.stepper .val').first.inner_text() == '1'


def test_sizes_show_weight_and_basket(app):
    app.start()
    open_new(app)
    sizes = app.p.eval_on_selector_all('[data-key=size]', 'els => els.map(e => e.innerText.replace(/\\n/g, " / "))')
    assert sizes[0].startswith('קטנה') and 'סלסלה 20 ס"מ' in sizes[0]
    assert sizes[1].startswith('בינונית') and 'סלסלה 22 ס"מ' in sizes[1]
    assert sizes[2].startswith('גדולה') and 'סלסלה 25 ס"מ' in sizes[2]
    w = [int(''.join(c for c in s.split('כ־')[1].split(' ')[0] if c.isdigit())) for s in sizes]
    assert w[0] < w[1] < w[2]


def test_flour_order_and_protein(app):
    app.start()
    open_new(app)
    flours = app.p.eval_on_selector_all('[data-key=flour]', 'els => els.map(e => e.dataset.val + ":" + e.innerText)')
    assert flours[0].startswith('regular:קמח רגיל') and 'חלבון' in flours[0]
    assert flours[1].startswith('strong:קמח חזק')


def test_kitchen_choices_with_temperatures(app):
    app.start()
    open_new(app)
    kit = app.p.eval_on_selector_all('[data-key=season]', 'els => els.map(e => e.dataset.val + ":" + e.innerText.replace(/\\n/g, " "))')
    assert [k.split(':')[0] for k in kit] == ['winter', 'mild', 'summer']
    assert 'כמה מעלות במטבח?' in app.text()
    assert all('°' in k for k in kit)


def test_water_levels(app):
    app.start()
    open_new(app)
    assert app.p.eval_on_selector_all('[data-act=water]', 'els => els.map(e => e.dataset.val)') == ['70', '72', '75', '78', '82']
    off = lambda: app.p.eval_on_selector_all('[data-act=water][aria-disabled=true]', 'els => els.map(e => e.dataset.val)')
    assert off() == ['78', '82'], 'regular flour takes up to 75%'
    app.p.click('[data-key=flour][data-val=strong]')
    assert off() == []


def test_draft_is_cleared_on_save(app):
    app.start()
    app.new_bake(size='large')
    assert app.store('sourdough:draft') is None


def test_old_links_still_open(app):
    app.start()
    app.go('#/newbake?s=summer&n=2')
    assert 'season=summer' in pressed(app)
    app.go('#/newbake?n=2&f=regular&wl=70')
    assert 'size=medium' in pressed(app)


def test_save_keeps_the_choices_in_the_bake(app):
    app.start()
    url = app.new_bake(size='large', season='mild')
    assert 'sz=large' in url and 's=mild' in url
    b = app.bake()
    assert b['summary']['size'] == 'large'
    assert '/bake' in url or '/plan' in url


def test_returning_baker_starts_from_the_last_recipe(app):
    app.start()
    app.new_bake(size='small', water='72')
    open_new(app)
    p = pressed(app)
    assert 'size=small' in p and 'water=72' in p


def test_shared_plan_lists_every_step(app):
    app.start()
    app.go('#/plan?s=winter&a=week&m=pot&mx=hand&n=3&sz=medium&f=strong&wl=72&d=2026-12-20&t=09:00')
    t = app.text()
    assert '3 ככרות בינוניות · קמח חזק · 72% מים · לתנור בראשון 20.12 ב־09:00' in t
    for s in ('רענון 1:4:4', 'האכלה סופית 1:1:1', 'מערבבים קמח ומים', 'קיפול שלישי', 'עיצוב שני, ואל המקרר'):
        assert s in t
    app.p.click('[data-act=save]'); app.wait(300)
    assert len(app.store('sourdough:bakes')) == 1


def test_install_button_when_the_browser_offers(app):
    app.start()
    app.go('#/guides')
    assert app.p.locator('[data-act=install]').count() == 0
    app.p.evaluate("() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); }")
    app.wait(200)
    app.go('#/guides')
    app.p.click('[data-act=install]'); app.wait(200)
    assert app.p.evaluate('window.__prompted') == 1


def test_starter_share_follows_the_kitchen(app):
    app.start()
    open_new(app)
    texts = {}
    for k in ('winter', 'mild', 'summer'):
        app.p.click(f'[data-key=season][data-val={k}]'); app.wait(120)
        texts[k] = app.text()
    assert texts['winter'] != texts['mild'] != texts['summer']


def test_guides_for_the_kitchen_and_baskets(app):
    app.start()
    app.go('#/seasons')
    t = app.text()
    assert 'חום במטבח' in t and 'נעים' in t
    app.go('#/equipment')
    assert 'סלסלת התפחה' in app.text()
    app.go('#/principles')
    assert app.p.locator('main .card.list .row, main li').count() >= 3, 'the principles have their own page'


def test_choices_survive_back_and_close(app):
    app.start()
    open_new(app)
    app.p.click('[data-key=size][data-val=large]')
    app.p.click('[data-act=water][data-val="75"]')
    app.p.click('[data-key=season][data-val=mild]')
    want = sorted(pressed(app))
    app.go('#/guides'); app.p.go_back(); app.wait(300)
    assert sorted(pressed(app)) == want, 'browser back'
    app.p.click('.closex'); app.wait(300)
    app.p.click('button[data-act="newBake"] >> nth=0'); app.wait(300)
    assert sorted(pressed(app)) == want, 'X, then a new bake'


def test_one_screen_when_to_eat_then_the_recipe(app):
    app.start()
    open_new(app)
    t = app.text()
    assert app.p.locator('.flowsteps').count() == 0, 'no steps 1 and 2 any more'
    assert 'מתי אוכלים?' in t and 'מומלץ לפרוס כשעתיים לאחר סיום האפייה.' in t
    assert app.p.locator('.ovenfield').inner_text() == 'שלישי, 12:00'
    assert app.text('.startsline') == 'מתחילים היום 13:20 · התנור ב־08:20'
    names = [n for n in ['רענון', 'האכלה', 'בצק', 'עיצוב', 'תנור'] if n in app.text('.card.cal')]
    assert names == ['רענון', 'האכלה', 'בצק', 'עיצוב', 'תנור']
    assert t.index('מתי אוכלים?') < t.index('כמה ככרות?'), 'the time on top, the recipe under it'
    assert app.p.locator('[data-act=save]').inner_text().strip() == 'שמירה'
    # An old link to the times screen opens the same screen.
    app.go('#/when?s=winter&a=twoWeeks&m=pot&mx=hand&n=2&sz=medium&f=regular&wl=70&d=2026-12-15&t=08:00')
    assert 'מתי אוכלים?' in app.text() and 'כמה ככרות?' in app.text()


def test_a_change_of_recipe_keeps_the_time_to_eat(app):
    app.start()
    open_new(app)
    eat = app.p.locator('.ovenfield').inner_text()
    app.p.click('[data-key=size][data-val=large]'); app.wait(200)
    assert app.p.locator('.ovenfield').inner_text() == eat
    assert app.text('.startsline').endswith('התנור ב־08:10'), 'a large loaf bakes five minutes longer'


def test_time_to_eat_on_wheels(app):
    app.start()
    open_new(app)
    before = app.p.locator('.ovenfield').inner_text()
    app.p.click('.ovenfield'); app.wait(300)
    assert app.text('.sheet h2') == 'מתי אוכלים?'
    wheels = app.p.eval_on_selector_all('.wheel', 'els => els.map(e => e.dataset.wheel + ":" + e.children.length)')
    assert wheels == ['day:21', 't:48']
    sel = app.p.eval_on_selector_all('.wi.sel', 'els => els.map(e => e.textContent)')
    assert sel[1] == before.split(', ')[1]
    app.p.evaluate("document.querySelector('.wheel[data-wheel=t]').scrollTop += 2 * 44")
    app.wait(250)
    app.p.click('[data-act=pickOk]'); app.wait(300)
    assert app.p.locator('.ovenfield').inner_text() == 'שלישי, 13:00'
    assert app.text('.startsline').endswith('התנור ב־09:20'), 'the oven moves with it'


def test_too_soon_offers_the_earliest_time(app):
    app.start()
    app.go('#/newbake?s=winter&a=twoWeeks&m=pot&mx=hand&n=2&sz=medium&f=regular&wl=70&d=2026-12-13&t=12:00')
    t = app.text()
    assert 'המועד קרוב מדי' in t and 'המועד המוקדם ביותר: מחר ב־22:30' in t
    assert app.p.locator('[data-act=save]').get_attribute('aria-disabled') == 'true'
    app.p.click('[data-act=earliest]'); app.wait(200)
    assert app.p.locator('.ovenfield').inner_text() == 'מחר, 22:30'
    assert 'המועד קרוב מדי' not in app.text()


def test_half_an_hour_a_tap(app):
    app.start()
    app.go('#/newbake?s=winter&a=twoWeeks&m=pot&mx=hand&n=2&sz=medium&f=regular&wl=70&d=2026-12-15&t=08:20')
    assert app.p.locator('.ovenfield').inner_text() == 'שלישי, 12:00'
    app.p.click('[data-act=oven][data-val="30"]'); app.wait(150)
    assert app.p.locator('.ovenfield').inner_text() == 'שלישי, 12:30'
    app.p.click('[data-act=oven][data-val="-30"]'); app.wait(150)
    assert app.p.locator('.ovenfield').inner_text() == 'שלישי, 12:00'


def test_bakery_card_picks_when_to_eat(app):
    app.start()
    app.go('#/mine')
    card = app.p.locator('.card.hero')
    assert card.locator('.ovenfield').inner_text() == 'שלישי, 12:00', 'the nearest comfortable time'
    assert 'מתחילים היום 13:20' in card.inner_text()
    for x in ('כמו בפעם הקודמת', 'המועד הנוח הקרוב', 'שלבים בבית'):
        assert x not in card.inner_text()
    # Earlier only as far as the plan allows.
    for _ in range(60):
        card.locator('[data-act=heroShift][data-val="-30"]').click(); app.wait(60)
        if app.p.locator('#toast').inner_text().strip():
            break
    assert app.p.locator('#toast').inner_text().strip() == 'המועד קרוב מדי'
    early = card.locator('.ovenfield').inner_text()
    card.locator('[data-act=heroShift][data-val="-30"]').click(); app.wait(100)
    assert card.locator('.ovenfield').inner_text() == early
    # A later day on the wheels, then planning takes it along.
    card.locator('[data-act=heroPick]').click(); app.wait(300)
    app.p.evaluate("document.querySelector('.wheel[data-wheel=day]').scrollTop = 5 * 44"); app.wait(250)
    app.p.evaluate("document.querySelector('.wheel[data-wheel=t]').scrollTop = 24 * 44"); app.wait(250)
    app.p.click('.sheet [data-act=pickOk]'); app.wait(250)
    assert card.locator('.ovenfield').inner_text() == 'שישי, 12:00'
    card.locator('[data-act=newBake]').click(); app.wait(300)
    assert '/newbake' in app.p.url and app.p.locator('.ovenfield').inner_text() == 'שישי, 12:00'


def test_loaves_card_size_title_and_oven_rounds(app):
    app.start()
    open_new(app)
    card = app.p.locator('section.card', has=app.p.locator('.stepper')).first
    t = card.inner_text()
    assert 'עד שמונה ככרות' not in t and 'גודל ככר' in t
    assert 'כמה ככרות נכנסות יחד לתנור?' in t and '2 סבבים בתנור · שעה ו־40 דקות' in t
    assert card.locator('[data-key=k]').count() == 2, 'as many choices as loaves'
    eat = app.p.locator('.ovenfield').inner_text()
    for _ in range(2):
        app.p.click('button[data-act="loaves"][data-val="1"]')
    app.wait(200)
    assert card.locator('[data-key=k]').count() == 4
    assert '4 סבבים בתנור · 3 שעות ו־30 דקות' in card.inner_text()
    assert app.p.locator('.ovenfield').inner_text() == eat, 'the time to eat stays'
    assert app.text('.startsline').endswith('התנור ב־06:30'), 'the oven goes in earlier'
    app.p.click('[data-key=k][data-val="4"]'); app.wait(200)
    assert 'סבב אחד בתנור · 45 דקות' in card.inner_text() and 'k=4' in app.p.url
    app.p.click('[data-key=k][data-val="2"]'); app.wait(200)
    for _ in range(3):
        app.p.click('button[data-act="loaves"][data-val="-1"]')
    app.wait(200)
    assert 'נכנסות יחד' not in card.inner_text(), 'one loaf: nothing to ask'
    for _ in range(3):
        app.p.click('button[data-act="loaves"][data-val="1"]')
    app.wait(150)
    app.p.click('[data-act=save]'); app.wait(300)
    b = app.bake()
    bake = next(s for s in b['steps'] if s['id'] == 'bake')
    assert bake['amt']['rounds'] == 2 and bake['amt']['together'] == 2 and bake['dur'] == 2 * 45 + 10
    assert b['summary']['k'] == 2

