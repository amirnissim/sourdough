import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/day/'
J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page()
    await p.clock.install(time=datetime.datetime(2026,12,4,15,0,tzinfo=J))
    await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/newbake'); await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="makeDraft"]')
    await p.click('button[data-act="startDraft"]'); await p.wait_for_timeout(300)
    steps=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:active')).steps.map(s=>[s.id,s.type,s.presence?1:0,new Date(s.at).toLocaleString('he-IL',{weekday:'short',hour:'2-digit',minute:'2-digit'}),s.title,s.until?Math.round((s.until-s.at)/6e4):''])")
    for s in steps: print(s)
    await p.goto(U+'#/mine')
    async def card(label, t, name=None):
      await p.clock.set_fixed_time(t); await p.reload(); await p.wait_for_timeout(250)
      txt=(await p.locator('.card.status').inner_text()).replace('\n',' | ')
      nxt=(await p.locator('.nextlist').inner_text()).replace('\n',' ') if await p.locator('.nextlist').count() else ''
      print(f'\n[{label}] {t:%a %H:%M}\n  CARD: {txt}\n  NEXT: {nxt[:160]}')
      if name: await p.screenshot(path=OUT+name+'.png')
    D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
    print('\n===== Scenario A: user does the steps but only opens the app, never presses "הבא" =====')
    for lab,t,n in [('just started',D(4,15,5),'a1'),('first feed time',D(4,21,35),None),('sleeping',D(5,2,0),None),('morning, final feed',D(5,6,40),None),('noon',D(5,12,40),'a2'),('folds',D(5,14,30),None),('shaping evening',D(5,19,40),'a3'),('night, fridge',D(5,23,30),None),('oven morning',D(6,7,20),'a4')]:
      await card(lab,t,n)
    print('\n===== Scenario B: user presses through bake mode at each step =====')
    act=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:active'))")
    pres=[s for s in act['steps'] if s['presence']]
    async def mark_until(t):
      ids=[s['id'] for s in pres if s['at']<=t.timestamp()*1000+5*60000]
      await p.evaluate("ids=>{const a=JSON.parse(localStorage.getItem('sourdough:active'));a.done=ids;localStorage.setItem('sourdough:active',JSON.stringify(a));}", ids)
    for lab,t,n in [('after first feed',D(4,21,50),'b1'),('sleeping',D(5,2,0),None),('between folds',D(5,15,10),'b2'),('fridge night',D(5,23,30),'b3'),('preheat',D(6,7,20),None)]:
      await mark_until(t); await card(lab,t,n)
    await b.close()
asyncio.run(main())
