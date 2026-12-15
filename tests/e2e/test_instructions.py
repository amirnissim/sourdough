"""What each step says: its card, its instructions sheet, amounts, tools, notes, read-aloud."""
from conftest import D

MIN = 60_000


def status(app):
    return app.text('section.status').replace('\n', ' | ')


def at_step(app, sid, after=1, **choices):
    app.start()
    app.new_bake(**choices)
    app.mark_before(stop_id=sid)
    app.at(app.step(sid)['at'] + after * MIN)


def test_mixing_card_weighs_each_ingredient_and_picks_hand_or_mixer(app):
    at_step(app, 'autolyse', size='large')
    s = status(app)
    assert '700 גרם מים' in s and '645 גרם קמח לבן' in s and '355 גרם קמח מלא' in s
    assert 'ביד רטובה או משומנת במעט שמן זית' in s
    tools = app.p.eval_on_selector_all('section.status [data-act=bakeTool]', 'els => els.map(e => e.dataset.val + ":" + e.getAttribute("aria-pressed"))')
    assert tools == ['mx:hand:true', 'mx:mixer:false']
    app.p.click('section.status [data-act=bakeTool][data-val="mx:mixer"]'); app.wait(200)
    assert 'מהירות נמוכה' in status(app) and app.bake()['summary']['mx'] == 'mixer'


def test_what_to_weigh_for_the_next_step(app):
    at_step(app, 'autolyse')
    assert 'להכין לצעד הבא: 175 גרם מחמצת · 15 מלח' in status(app)
    app.p.click('section.status [data-act=doneNow]'); app.wait(200)
    while app.p.locator('section.status [data-act=doneNow]').count() and 'autolyse' not in app.bake()['marks']:
        app.p.click('section.status [data-act=doneNow]'); app.wait(150)
    app.at(app.step('levain')['at'] + MIN)
    s = status(app)
    assert 'להכין לצעד הבא: 50 גרם זיתים, אם מוסיפים' in s
    assert 'תוך כדי הערבוב מותחים ומקפלים את הבצק: המתיחה בונה את רשת הגלוטן.' in s


def test_oven_card_picks_the_baking_vessel(app):
    at_step(app, 'preheat')
    tools = app.p.eval_on_selector_all('section.status [data-act=bakeTool]', 'els => els.map(e => e.dataset.val + ":" + e.getAttribute("aria-pressed"))')
    assert tools == ['method:pot:true', 'method:tray:false', 'method:stone:false']
    app.p.click('section.status [data-act=bakeTool][data-val="method:stone"]'); app.wait(200)
    assert 'אבן' in status(app)


def test_baking_by_colour_and_smell_and_one_pot_at_a_time(app):
    at_step(app, 'bake', size='large')
    s = status(app)
    assert 'עד צבע חום עמוק וריח של לחם אפוי' in s
    assert 'מוציאים את הסלסלה מהמקרר' in s
    assert '2 סבבים, ככר אחת בכל פעם. הככרות שמחכות נשארות במקרר עד שמגיע תורן.' in s


def test_shaping_in_a_basket(app):
    at_step(app, 'divide', size='large')
    if app.p.locator('section.status [data-act=ready]').count():
        app.p.click('section.status [data-act=ready]'); app.wait(200)
    assert 'סלסלות' in status(app)


def test_amounts_and_info_sign_in_the_list(app):
    at_step(app, 'autolyse', size='large')
    app.open_stage_of('levain')
    rows = {r.split('\n')[0]: r for r in app.p.locator('.srow').all_inner_texts()}
    assert '645 גרם קמח לבן · 355 קמח מלא · 700 מים' in rows['מערבבים קמח ומים']
    assert '250 גרם מחמצת · 21 מלח' in rows['מוסיפים מחמצת, ואחריה מלח']
    assert app.p.locator('.srow .sinfo').count() == app.p.locator('.srow').count()
    app.open_stage_of('wake1')
    assert '20 גרם מחמצת · 40 קמח · 35 מים' in app.p.locator('#st-wake1').inner_text()


def test_instructions_sheet(app):
    at_step(app, 'autolyse', -60)
    app.open_stage_of('fold2')
    app.p.click('#st-fold2 .stt'); app.wait(200)
    sheet = app.text('.sheet')
    assert 'קיפול שני' in sheet and 'הקראה' in sheet
    assert 'מרטיבים את הידיים, או משמנים אותן במעט שמן זית.' in sheet
    assert 'הבצק נדבק? מרטיבים שוב את הידיים, או משמנים אותן במעט שמן זית; אין לקמח אותן.' in sheet
    assert 'למה:' in sheet
    assert app.p.locator('.sheet a').count() == 0, 'no links out of the sheet'
    app.p.click('.sheet [data-act=zoomClose] >> nth=0'); app.wait(150)
    assert app.p.locator('.sheet').count() == 0


def test_reading_aloud_stops_with_the_sheet(app):
    app.p.add_init_script("""window.__said = []; window.__cancels = 0;
      const fake = { speak: (u) => { window.__said.push(u.text); }, cancel: () => { window.__cancels++; },
        getVoices: () => [], speaking: false, pending: false, paused: false, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: function (t) { this.text = t; }, configurable: true });""")
    at_step(app, 'autolyse', -60)
    app.open_stage_of('fold2')
    app.p.click('#st-fold2 .stt'); app.wait(200)
    app.p.click('.sheet [data-act=readNow]'); app.wait(200)
    said = app.p.evaluate('window.__said.join(" ")')
    assert 'קיפול שני' in said and 'משמנים' in said
    before = app.p.evaluate('window.__cancels')
    app.p.click('.sheet [data-act=zoomClose] >> nth=0'); app.wait(150)
    assert app.p.evaluate('window.__cancels') > before


def test_notes_on_steps(app):
    at_step(app, 'autolyse', 2)
    card = app.p.locator('section.status')
    assert card.locator('[data-act=addNote]').bounding_box()['width'] < 250, 'a small button'
    card.locator('[data-act=addNote]').click(); app.wait(150)
    assert app.p.get_attribute('#note-card', 'placeholder') == 'למשל: השתמשתי במים פושרים'
    app.p.fill('#note-card', 'מים <b>פושרים</b>')
    app.p.click('section.status [data-act=doneNow]'); app.wait(200)
    assert app.bake()['notes'] == {'autolyse': 'מים <b>פושרים</b>'}
    app.open_stage_of('autolyse')
    row = app.p.locator('#st-autolyse .snote')
    assert row.inner_text() == 'מים <b>פושרים</b>', 'shown as text, never as markup'
    # The sheet shows the same note, for a step already marked too.
    app.p.click('#st-autolyse .stt'); app.wait(200)
    assert app.p.input_value('#note-sheet') == 'מים <b>פושרים</b>'
    app.p.fill('#note-sheet', '')
    app.p.click('.sheet [data-act=zoomClose] >> nth=0'); app.wait(150)
    assert app.bake().get('notes') == {}


def test_note_examples_fit_the_step(app):
    want = {'wake1': 'המחמצת הכפילה את עצמה תוך 6 שעות', 'final': 'המחמצת הגיעה לשיא ב־12:30',
            'autolyse': 'השתמשתי במים פושרים', 'levain': 'שמתי 370 גרם מחמצת, כי במטבח קר',
            'fold2': 'הבצק עדיין דביק, ונמתח בקלות', 'check': 'הבצק תפח בכשליש, ויש בועות בצדדים',
            'divide': 'שתי כיכרות, 760 גרם כל אחת', 'shape': 'הבצק נקרע מעט, ועיצבתי בעדינות',
            'preheat': 'התנור הגיע ל־250 מעלות אחרי 50 דקות', 'bake': '25 דקות בלי מכסה, עד צבע כהה'}
    app.start()
    app.new_bake()
    for sid, example in want.items():
        app.open_stage_of(sid)
        app.p.click(f'#st-{sid} .stt'); app.wait(150)
        app.p.click('.sheet [data-act=addNote]'); app.wait(120)
        assert app.p.get_attribute('#note-sheet', 'placeholder') == 'למשל: ' + example, sid
        app.p.click('.sheet [data-act=zoomClose] >> nth=-1'); app.wait(120)
