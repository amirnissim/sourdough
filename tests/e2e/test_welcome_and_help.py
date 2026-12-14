"""First visit, tabs, help pages, contact links, version."""
import re
import urllib.parse

from conftest import D, ROOT

VERSION = re.search(r"APP_VERSION = '([^']+)'", open(f'{ROOT}/js/version.js').read()).group(1)
GUIDES = {'guides': 'עזרה', 'how': 'איך זה עובד', 'principles': 'העקרונות', 'glossary': 'מילון מונחים',
          'equipment': 'ציוד', 'starter': 'מחמצת מאפס', 'care': 'תחזוקת מחמצת', 'technique': 'קיפול, עיצוב ואפייה',
          'water': 'כמה מים?', 'seasons': 'חום במטבח', 'percent': 'אחוזי אופה', 'recipe': 'המתכון'}


def test_first_visit_is_welcome_then_the_bakery(app):
    app.start(welcomed=False)
    app.wait(200)
    assert '/welcome' in app.p.url
    assert 'ברוכים הבאים' in app.text('h1')
    assert app.p.locator('.tab').all_inner_texts() == ['ברוכים הבאים', 'המאפייה', 'עזרה']
    assert app.p.locator('.tab.on').inner_text() == 'ברוכים הבאים'
    app.p.goto(app.base + '?again=1')
    app.wait(250)
    assert '/mine' in app.p.url and app.text('h1') == 'המאפייה'


def test_welcome_calendar_is_a_fixed_example(app):
    app.start(welcomed=False)
    app.wait(200)
    cal = app.p.locator('.bcal').first
    assert cal.get_attribute('aria-label') == 'אפייה לדוגמה, באמצע שלב הבצק'
    names = app.p.eval_on_selector_all('.bcal .cb6', 'els => els.map(e => e.textContent.trim())')
    assert names == ['רענון', 'רענון', 'האכלה', 'בצק', 'עיצוב', 'תנור']
    heads = app.p.eval_on_selector_all('.bcal .calhead', 'els => els.map(e => e.innerText.replace(/\\n/g, " "))')
    assert [h.split(' ')[0] for h in heads] == ['אתמול', 'היום', 'מחר']


def test_welcome_fits_small_phones_without_scrolling(make_app):
    for vp in ({'width': 360, 'height': 740}, {'width': 412, 'height': 915}):
        a = make_app(viewport=vp)
        a.start(welcomed=False)
        a.wait(300)
        assert a.p.evaluate('document.documentElement.scrollHeight - innerHeight') <= 0, vp


def test_every_help_page_opens_with_its_title(app):
    app.start()
    for route, title in GUIDES.items():
        app.go('#/' + route)
        assert app.text('h1').startswith(title), route
        under = app.p.eval_on_selector_all('main a', 'els => els.filter(e => getComputedStyle(e).textDecorationLine.includes("underline")).length')
        assert under == 0, f'underlined links on {route}'


def test_help_list_opens_a_guide_and_goes_back(app):
    app.start()
    app.go('#/guides')
    assert app.p.locator('.row.guide').count() >= 8
    app.p.locator('.row.guide').first.click()
    app.wait(200)
    assert app.text('h1') == 'העקרונות'
    back = app.p.locator('a.back, [data-act=goBack]').first
    assert 'עזרה' in back.inner_text()
    back.click()
    app.wait(200)
    assert '/guides' in app.p.url


def test_contact_links_and_version(app):
    app.start()
    app.go('#/guides')
    assert app.p.locator('.version').inner_text() == f'גרסה {VERSION}'
    links = app.p.eval_on_selector_all('a[href]', 'els => els.map(e => e.getAttribute("href"))')
    wa = [l for l in links if 'wa.me' in l]
    mail = [l for l in links if l.startswith('mailto:')]
    assert wa and wa[0].startswith('https://wa.me/amirnissim?')
    assert VERSION in urllib.parse.unquote(wa[0])
    assert mail and mail[0].startswith('mailto:amir@amirnissim.com')
    html = app.p.content()
    assert 'tel:' not in html and not re.search(r'wa\.me/\+?\d', html), 'a phone number is published'


def test_version_matches_service_worker(app):
    sw = open(f'{ROOT}/sw.js').read()
    assert f"VERSION = 'v{VERSION}'" in sw


def test_unknown_route_goes_to_the_bakery(app):
    app.start()
    app.go('#/nowhere')
    assert app.text('h1') == 'המאפייה'


def test_season_colours_are_gone(app):
    app.start()
    app.go('#/mine')
    assert app.p.evaluate('document.body.dataset.season') in (None, 'winter')
