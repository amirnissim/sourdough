"""Take the design board's screenshots of the live flow, from a first visit through a finished bake.

Usage: python3 tools/board/shots.py OUT_DIR [BASE_URL]
  OUT_DIR   where to write <key>.jpg and shots.json (key, title, height of each shot)
  BASE_URL  a local server of the repo root, default http://localhost:8766/

Uses the browser tests' App helper and fake clock (tests/e2e/conftest.py). Full-page shots set the
viewport to the page's height first, so fixed bars sit at the bottom. When screens or flows change,
update the steps below; the keys and titles become the artboards' names (Hebrew titles are shown on
the board).
"""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tests', 'e2e'))
from conftest import *
from playwright.sync_api import sync_playwright
OUT=os.path.join(sys.argv[1], ''); os.makedirs(OUT, exist_ok=True)
base=sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8766/'
MIN=60000; HOUR=60*MIN
shots=[]
def shot(a, key, title, full=True):
    a.p.evaluate("()=>{const t=document.getElementById('toast'); if(t) t.style.display='none';}")
    a.wait(150)
    path=OUT+key+'.jpg'
    h=844
    if full:
        h=max(844, a.p.evaluate('document.documentElement.scrollHeight'))
        y=a.p.evaluate('scrollY')
        a.p.set_viewport_size({'width':390,'height':h}); a.wait(250)
        h=max(844, a.p.evaluate('document.documentElement.scrollHeight'))
        a.p.set_viewport_size({'width':390,'height':h}); a.wait(200)
    a.p.screenshot(path=path, type='jpeg', quality=86)
    if full:
        a.p.set_viewport_size({'width':390,'height':844}); a.wait(150)
    shots.append(dict(key=key, title=title, h=max(844,h) if full else 844)); print(key, h)
def fresh(pw, br, welcomed=True, when=D(13,9)):
    c=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,timezone_id=TZ,service_workers='block')
    a=App(c.new_page(), base); a.start(when, welcomed=welcomed); return a, c
with sync_playwright() as pw:
    br=pw.chromium.launch()
    a,c=fresh(pw,br,welcomed=False); a.wait(300); shot(a,'01-welcome','ברוכים הבאים, ביקור ראשון'); c.close()
    a,c=fresh(pw,br); a.go('#/mine'); shot(a,'02-bakery','המאפייה: מתי הלחם הבא?')
    a.p.click('button[data-act="newBake"] >> nth=0'); a.wait(300); shot(a,'03-newbake','אפייה חדשה: מתי אוכלים, ואז המתכון')
    a.p.click('.ovenfield'); a.wait(350); shot(a,'04-eat-wheels','בורר היום והשעה',False); a.p.click('.sheet [data-act=pickClose]'); a.wait(150)
    a.p.click('[data-act=flexInfo]'); a.wait(300); shot(a,'05-not-home','לא בבית באחת השעות?',False); a.p.click('.sheet [data-act=flexClose]'); a.wait(150)
    a.p.click('[data-act=save]'); a.wait(400); a.p.evaluate('scrollTo(0,0)'); shot(a,'06-planned','דף האפייה: לפני ההתחלה')
    url=a.p.url
    a.p.click('[data-act=menu]'); a.wait(250); shot(a,'07-menu','תפריט האפייה',False); a.p.click('.scrim'); a.wait(150)
    st=a.steps()
    a.at(st[0]['at']+MIN); shot(a,'08-refresh-now','רענון, עכשיו')
    a.mark_before(stop_type='final'); a.at(a.step('final')['at']-2*HOUR); shot(a,'09-away','בהמתנה: פנויים עד')
    a.p.click('section.status .timerbtn'); a.wait(250); shot(a,'10-timer','כפתור הטיימר',False); a.p.click('.sheet [data-act=timerClose] >> nth=-1'); a.wait(150)
    a.mark_before(stop_type='autolyse'); a.at(a.step('autolyse')['at']+MIN); shot(a,'11-mix','ערבוב: יד או מיקסר, הכנה לצעד הבא, הערה')
    a.open_stage_of('fold2'); a.p.click('#st-fold2 .stt'); a.wait(250); shot(a,'12-instructions','כרטיס ההוראות של צעד',False); a.p.click('.sheet [data-act=zoomClose] >> nth=0'); a.wait(150)
    a.mark_before(stop_type='fold'); a.at(a.step('fold1')['at']-40*MIN); shot(a,'13-rest','מנוחה בין צעדים')
    a.at(a.step('fold1')['at']+MIN); a.p.click('section.status [data-act=extraAdd]'); a.wait(200); a.p.evaluate('scrollTo(0,0)'); shot(a,'14-additions','קיפול ראשון: זיתים שהוספו')
    a.mark_before(stop_type='divide'); a.at(a.step('divide')['at']+MIN); shot(a,'15-ready-q','הבצק מוכן לעיצוב?')
    a.mark_before(stop_type='bake'); a.at(a.step('bake')['at']+MIN); shot(a,'16-oven','בתנור: סבבים')
    a.mark_all(); a.at(a.step('bake')['at']+2*HOUR); shot(a,'17-finish','בתיאבון!')
    a.go('#/guides'); shot(a,'18-help','עזרה, עם הפס של אפייה פעילה')
    a.p.goto(url); a.wait(300)
    a.p.click('section.status [data-act=finishBake]'); a.wait(500); a.p.evaluate('scrollTo(0,0)'); shot(a,'19-after','אחרי האפייה: איך יצא, תמונה, שיתוף')
    a.go('#/mine'); shot(a,'20-bakery-after','המאפייה אחרי אפייה'); c.close()
    # marking: late, missed
    a,c=fresh(pw,br); a.new_bake(); a.mark_before(stop_id='wake2'); a.at(a.step('wake2')['at']+10*HOUR)
    a.open_stage_of('wake2'); a.p.evaluate("document.getElementById('st-wake2').scrollIntoView({block:'center'})"); shot(a,'21-missed','שלב שעבר ולא סומן',False)
    a.p.click('#st-wake2 .cbx'); a.wait(350); shot(a,'22-late','סימון באיחור: מתי בוצע?',False); c.close()
    a,c=fresh(pw,br); a.new_bake(); a.mark_before(stop_type='autolyse'); a.at(a.step('autolyse')['at']+2*HOUR); a.open_stage_of('autolyse')
    a.p.click('#st-fold1 .cbx'); a.wait(300); shot(a,'23-ahead','סימון צעד מתקדם: גם הקודמים?',False); c.close()
    br.close()
json.dump(shots, open(OUT+'shots.json','w'), ensure_ascii=False)
