import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/v5/'
J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block', has_touch=True)
    p=await c.new_page(); errs=[]
    p.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e))); p.on('console', lambda m: m.type=='error' and errs.append(m.text))
    await p.clock.install(time=D(4,15))
    async def shot(n): await p.wait_for_timeout(300); await p.screenshot(path=OUT+n+'.png', full_page=True)
    async def txt(sel='#app'): return (await p.locator(sel).inner_text()).replace('\n',' | ')[:700]
    await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await shot('01-empty'); print('EMPTY:', await txt())
    await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200); await shot('02-recipe')
    await p.click('a.btn >> text=אישור המתכון'); await shot('03-when'); print('WHEN:', (await txt())[:300])
    await p.click('button[data-act="save"]'); await p.wait_for_timeout(300); await shot('04-planned'); print('PLANNED:', await txt()); print('URL', p.url.split('#')[1][:60])
    await p.click('button[data-act="menu"]'); await shot('05-menu'); await p.click('.scrim')
    await p.click('button[data-act="remind"][data-val="no"]')
    async def press(n):
      for _ in range(n):
        if await p.locator('.donebar').count(): await p.click('.donebar'); await p.wait_for_timeout(120)
    async def at(t, name):
      await p.clock.set_fixed_time(t); await p.reload(); await p.wait_for_timeout(300); await shot(name)
      print(f'\n[{name}] {t:%a %H:%M}', await txt()); 
      if await p.locator('.donebar').count(): print('  BAR:', await p.locator('.donebar').inner_text())
    await at(D(4,21,55),'06-wake-now')
    await press(3)
    await at(D(4,22,30),'07-after-wake')
    await at(D(5,13,2),'08-mix-now')
    await press(4)
    await at(D(5,13,20),'09-rest-levain')
    await at(D(5,14,3),'10-levain'); 
    await press(3)
    await at(D(5,15,5),'11-fold1');await press(1); await p.wait_for_timeout(100)
    await at(D(5,15,10),'12-between-folds')
    await p.click('button[data-act="zoom"]'); await shot('13-zoom'); await p.click('button[data-act="zoomClose"] >> nth=0')
    await p.goto(U+'#/guides'); await p.wait_for_timeout(300); await shot('14-livebar'); print('LIVEBAR:', await txt('#livebar'))
    await p.goto(U+'#/mine'); await p.wait_for_timeout(300); await shot('15-list'); print('LIST:', await txt())
    await p.click('.bakerow'); await p.wait_for_timeout(200)
    await at(D(5,19,35),'16-divide-ask')
    await p.click('button[data-act="notYet"]'); await shot('17-notyet'); print('NOTYET:', await txt())
    await p.click('button[data-act="delay"]'); await p.wait_for_timeout(200)
    await at(D(5,20,40),'18-divide-again')
    await p.click('button[data-act="ready"]'); 
    await press(3)
    await at(D(5,23,30),'19-night')
    await at(D(6,7,20),'20-preheat'); await press(1)
    await at(D(6,8,6),'21-bake')
    await press(5)
    await at(D(6,8,10),'22-bake-timer')
    await at(D(6,12,0),'23-ready')
    await p.click('button[data-act="finishBake"]'); await p.wait_for_timeout(400); await shot('24-past'); print('PAST:', await txt())
    await p.goto(U+'#/mine'); await p.wait_for_timeout(300); await shot('25-list-after'); print('LIST2:', await txt())
    print('\nERRORS:', errs or 'none')
    await b.close()
asyncio.run(main())
