import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/v5/'
J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]
    p.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e))); p.on('console', lambda m: m.type=='error' and errs.append(m.text))
    await p.clock.install(time=D(4,15))
    # A 4.x user: one active bake in the old format, and a saved plan.
    await p.goto(U+'#/welcome'); await p.wait_for_timeout(200)
    await p.goto(U+'#/newbake'); await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    steps=await p.evaluate("""async()=>{const E=await import('/js/engine.js');const o={ovenTime:new Date(2026,11,6,8,0),season:'winter',loaves:2,flour:'strong',method:'pot',starterAge:'week',water:70,schedule:E.QUIET_NIGHT};return E.plan(o,{},Date.now()).steps.map(({id,type,at,until,dur,presence,title,detail})=>({id,type,at,until,dur,presence,title,detail}));}""")
    await p.evaluate("s=>{localStorage.clear();localStorage.setItem('sourdough:welcomed','true');localStorage.setItem('sourdough:active',JSON.stringify({q:'s=winter&a=week&m=pot&mx=hand&n=2&f=strong&wl=70&d=2026-12-06&t=08:00',steps:s,done:['wake1'],startedAt:111,summary:{n:2,flour:'strong',wl:70,method:'pot',mx:'hand',oven:new Date(2026,11,6,8,0).getTime()}}));localStorage.setItem('sourdough:draft',JSON.stringify({q:'s=winter&a=week&m=pot&mx=hand&n=1&f=regular&wl=70&d=2026-12-12&t=10:00'}));}", steps)
    await p.clock.set_fixed_time(D(5,15,10)); await p.goto(U); await p.wait_for_timeout(400)
    print('ROUTE:', p.url.split('#')[1][:6]); print('LIST:', (await p.locator('#app').inner_text()).replace('\n',' | '))
    print('stored:', await p.evaluate("[localStorage.getItem('sourdough:active'), localStorage.getItem('sourdough:draft'), JSON.parse(localStorage.getItem('sourdough:bakes')).length]"))
    await p.screenshot(path=OUT+'30-migrated.png', full_page=True)
    # migrated bake page: old steps have no amounts -> one action per step from its text
    await p.click('.bakerow >> nth=0'); await p.wait_for_timeout(300)
    print('MIGRATED BAKE:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:500])
    # its recipe and all steps
    await p.click('button[data-act="menu"]'); await p.click('a[role="menuitem"] >> nth=0'); await p.wait_for_timeout(200)
    print('RECIPE:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:200], '| buttons:', await p.locator('#app button').count())
    await p.go_back(); await p.wait_for_timeout(200)
    await p.click('button[data-act="menu"]'); await p.click('a[role="menuitem"] >> nth=1'); await p.wait_for_timeout(200)
    print('STEPS:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:300])
    # a new bake while one is in progress: the calendar shows the other in grey
    await p.goto(U+'#/mine'); await p.wait_for_timeout(200); await p.click('button.fab'); await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(300)
    print('OTHER BLOCKS:', await p.locator('.blk.other').count()); await p.screenshot(path=OUT+'31-when-other.png', full_page=True)
    await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.goto(U+'#/mine'); await p.wait_for_timeout(300); print('LIST3:', (await p.locator('#app').inner_text()).replace('\n',' | '))
    await p.screenshot(path=OUT+'32-three-lists.png', full_page=True)
    # shared plan link opens a plan with "שמירה"
    await p.goto(U+'#/plan?s=winter&a=week&m=pot&mx=hand&n=3&f=strong&wl=72&d=2026-12-20&t=09:00'); await p.wait_for_timeout(300)
    print('SHARED:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:160], '| save:', await p.locator('button[data-act="save"]').count())
    # cancel from the menu
    await p.goto(U+'#/mine'); await p.wait_for_timeout(200); await p.click('.bakerow >> nth=0'); await p.wait_for_timeout(200)
    await p.click('button[data-act="menu"]'); await p.click('button[data-act="cancelBake"]'); await p.click('button[data-act="cancelBake"]'); await p.wait_for_timeout(300)
    print('AFTER CANCEL bakes:', await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes')).length"), p.url.split('#')[1][:6])
    print('ERRORS:', errs or 'none')
    await b.close()
asyncio.run(main())
