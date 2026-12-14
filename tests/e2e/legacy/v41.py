import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/v41/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch()
    c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block', has_touch=True)
    p=await c.new_page(); errs=[]
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type=='error' and errs.append(m.text))
    await p.clock.install(time=datetime.datetime(2026,12,4,13,14,tzinfo=datetime.timezone.utc))
    async def shot(n): await p.wait_for_timeout(250); await p.screenshot(path=OUT+n+'.png', full_page=True)
    async def txt(): return (await p.locator('#app').inner_text()).replace('\n',' | ')
    await p.goto(U); await p.wait_for_timeout(300); await shot('00-welcome'); print('WELCOME:', await txt()); print('tabs:', await p.locator('.tab').all_inner_texts())
    await p.goto(U+'#/mine'); await shot('01-empty'); print('EMPTY:', await txt())
    await p.goto(U+'#/newbake'); await p.wait_for_timeout(200)
    for _ in range(8): await p.click('button[data-act="loaves"][data-val="1"]')
    print('loaves max:', await p.locator('.stepper .val').inner_text())
    for _ in range(6): await p.click('button[data-act="loaves"][data-val="-1"]')
    await shot('02-recipe'); print('RECIPE:', await txt())
    await p.click('a.btn >> text=אישור המתכון'); await shot('03-when'); print('WHEN:', await txt())
    await p.click('button[data-act="more"]'); await p.click('button[data-act="fridge"][data-val="30"]'); await shot('03b-more')
    print('more open after click:', await p.locator('button[data-act="more"]').get_attribute('aria-expanded'))
    await p.click('button[data-act="makeDraft"]'); await shot('04-draft'); print('DRAFT:', await txt())
    await p.click('a >> text=כל התוכנית'); await shot('05-plan'); print('PLAN:', (await txt())[:400])
    await p.go_back(); await p.wait_for_timeout(200)
    await p.click('button[data-act="startDraft"]'); await p.wait_for_timeout(300); await shot('06-bake'); print('BAKE:', await p.locator('.k').inner_text())
    await p.click('button[data-act="why"]'); await shot('06b-why')
    await p.click('a.exit'); await shot('07-active'); print('ACTIVE:', await txt())
    await p.click('nav.actions a'); await p.wait_for_timeout(200); await shot('08-recipe-ro'); print('RECIPE RO buttons:', await p.locator('#app button').count(), '|', await txt())
    await p.goto(U+'#/mine')
    await p.evaluate("""()=>{const a=JSON.parse(localStorage.getItem('sourdough:active')); a.done=a.steps.filter(s=>s.presence&&!['preheat','bake','eat'].includes(s.type)).map(s=>s.id); localStorage.setItem('sourdough:active',JSON.stringify(a));}""")
    await p.clock.set_fixed_time(datetime.datetime(2026,12,5,21,0,tzinfo=datetime.timezone.utc)); await p.reload(); await p.wait_for_timeout(300)
    print('finish visible in fridge wait:', await p.locator('button[data-act="finishBake"]').count())
    await shot('09-waiting')
    await p.clock.set_fixed_time(datetime.datetime(2026,12,6,5,10,tzinfo=datetime.timezone.utc)); await p.reload(); await p.wait_for_timeout(300)
    print('finish visible at preheat:', await p.locator('button[data-act="finishBake"]').count()); await shot('10-oven')
    await p.click('button[data-act="finishBake"]'); await p.wait_for_timeout(300)
    print('water tip before rating:', await p.locator('button[data-act="nextWater"]').count())
    await p.click('button[data-act="rate"][data-val="great"]'); print('water tip after great:', await p.locator('button[data-act="nextWater"]').count())
    await shot('11-done'); print('DONE:', await txt())
    await p.click('button[data-act="closeDone"]'); await p.wait_for_timeout(200)
    # make a second history entry
    await p.evaluate("""()=>{const h=JSON.parse(localStorage.getItem('sourdough:history')); h.push({...h[0], id:'bOLD', at:h[0].at-7*864e5}); localStorage.setItem('sourdough:history',JSON.stringify(h));}""")
    await p.reload(); await p.wait_for_timeout(300); print('history rows:', await p.locator('.row.hist').count())
    await shot('12-history')
    # swipe the first row with touch-like pointer drag
    box=await p.locator('.swipein').first.bounding_box()
    y=box['y']+box['height']/2; x0=box['x']+box['width']/2
    await p.mouse.move(x0,y); await p.mouse.down(); 
    for i in range(1,11): await p.mouse.move(x0+i*12,y)
    await p.mouse.up(); await p.wait_for_timeout(300)
    print('swipe x:', await p.locator('.swipein').first.get_attribute('data-x'), 'url still:', p.url.split('#')[1][:6])
    await shot('13-swiped')
    await p.locator('.histdel.l').first.click(force=True); await p.wait_for_timeout(400)
    print('history rows after delete:', await p.locator('.row.hist').count())
    # past screen delete
    await p.locator('.histlink').first.click(); await p.wait_for_timeout(200); print('past:', await txt())
    await p.click('button[data-act="delPast"]'); await p.click('button[data-act="delPast"]'); await p.wait_for_timeout(400)
    print('after past delete rows:', await p.locator('.row.hist').count(), p.url.split('#')[1][:6])
    await p.goto(U+'#/guides'); await shot('14-help'); print('HELP:', await txt())
    for r in ['equipment','starter','percent','seasons','water']:
      await p.goto(U+'#/'+r); await shot('15-'+r)
    print('PERCENT:', (await txt())[:900])
    print('season chips per route:')
    for r in ['welcome','mine','newbake','when','plan','recipe','guides','seasons']:
      await p.goto(U+'#/'+r); await p.wait_for_timeout(150); print(' ',r, await p.locator('.seasonchip').count())
    print('errors:', errs or 'none')
    await b.close()
asyncio.run(main())
