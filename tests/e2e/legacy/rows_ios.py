import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/rows/'
J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
SETUP="""async()=>{const E=await import('/js/engine.js');const o={ovenTime:new Date(2026,11,6,8,0),season:'winter',loaves:2,flour:'strong',method:'pot',starterAge:'week',water:70,schedule:E.QUIET_NIGHT};
const steps=E.plan(o,{},Date.now()).steps.map(({id,type,at,until,dur,presence,title,detail})=>({id,type,at,until,dur,presence,title,detail}));
localStorage.clear();localStorage.setItem('sourdough:welcomed','true');
localStorage.setItem('sourdough:active',JSON.stringify({q:'s=winter&a=week&m=pot&mx=hand&n=2&f=strong&wl=70&d=2026-12-06&t=08:00',steps,done:['wake1'],startedAt:111,summary:{n:2,flour:'strong',wl:70,method:'pot',mx:'hand',oven:new Date(2026,11,6,8,0).getTime()}}));
localStorage.setItem('sourdough:draft',JSON.stringify({q:'s=winter&a=week&m=pot&mx=hand&n=1&f=regular&wl=70&d=2026-12-12&t=10:00'}));
localStorage.setItem('sourdough:history', JSON.stringify([{id:'h1',at:Date.now()-864e5,n:2,flour:'strong',wl:70,method:'pot',mx:'hand',season:'winter',rating:'great',tags:[],note:'',photo:false},{id:'h2',at:Date.now()-8*864e5,n:2,flour:'strong',wl:72,method:'pot',mx:'hand',season:'winter',rating:null,tags:[],note:'',photo:false}]));}"""
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    c=await br.new_context(**pw.devices['iPhone 13'], service_workers='block', timezone_id='Asia/Jerusalem'); p=await c.new_page(); errs=[]
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type=='error' and errs.append(m.text))
    await p.clock.install(time=D(5,15,10)); await p.goto(U+'#/welcome'); await p.wait_for_timeout(200)
    await p.evaluate(SETUP); await p.goto(U+'#/mine'); await p.reload(); await p.wait_for_timeout(400)
    txt=lambda: p.locator('#app').inner_text()
    print('LIST:', (await txt()).replace('\n',' | '))
    print('rows', await p.locator('li.swipe').count(), 'menus', await p.locator('.rowmenu').count())
    await p.screenshot(path=OUT+'1-list.png', full_page=True)
    for i in range(4):
      await p.locator('.rowmenu').nth(i).click(); await p.wait_for_timeout(150)
      print(f'MENU {i}:', (await p.locator('.sheet').inner_text()).replace('\n',' | '), '| url', p.url.split('#')[1][:6])
      if i==0: await p.screenshot(path=OUT+'2-menu-live.png')
      if i==3: await p.screenshot(path=OUT+'3-menu-past.png')
      await p.click('.scrim', position={'x':10,'y':10}); await p.wait_for_timeout(100)
    # cancel the planned bake from its menu, without leaving the list
    await p.locator('.rowmenu').nth(1).click(); await p.click('.sheet [data-act="cancelBake"]'); await p.click('.sheet [data-act="cancelBake"]'); await p.wait_for_timeout(300)
    print('AFTER CANCEL:', p.url.split('#')[1][:6], 'rows', await p.locator('li.swipe').count())
    # delete a past bake from its menu
    await p.locator('.rowmenu').nth(2).click(); await p.click('.sheet [data-act="menuDelHist"]'); print('confirm label:', await p.locator('.sheet [data-act="menuDelHist"]').inner_text()); await p.click('.sheet [data-act="menuDelHist"]'); await p.wait_for_timeout(400)
    print('AFTER MENU DELETE: rows', await p.locator('li.swipe').count())
    # real touch swipe on every remaining row: in progress first, then past
    cdp=await c.new_cdp_session(p)
    while await p.locator('li.swipe').count():
      n=await p.locator('li.swipe').count()
      await p.locator('.swipein').first.evaluate("e=>e.scrollIntoView({block:'center'})"); await p.wait_for_timeout(200); box=await p.locator('.swipein').first.bounding_box(); y=box['y']+box['height']/2; x0=box['x']+box['width']*0.6
      async def touch(t,x): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
      await touch('touchStart',x0)
      for i in range(1,13): await touch('touchMove',x0-i*10); await p.wait_for_timeout(16)
      await touch('touchEnd',x0-120); await p.wait_for_timeout(400)
      x=await p.locator('.swipein').first.get_attribute('data-x')
      if n==2: await p.screenshot(path=OUT+'4-swiped.png')
      side='r' if x and int(x)<0 else 'l'
      bb=await p.locator(f'li.swipe >> nth=0 >> .histdel.{side}').bounding_box()
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bb['x']+bb['width']/2,'y':bb['y']+bb['height']/2}]}); await p.wait_for_timeout(130)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await p.wait_for_timeout(500)
      print('swipe x', x, '-> url', p.url.split('#')[1][:6], 'rows', n, '->', await p.locator('li.swipe').count())
      if await p.locator('li.swipe').count()==n: break
    print('END:', (await txt()).replace('\n',' | ')[:200])
    # the bake page still has its own ⋮
    print('ERRORS:', errs or 'none')
    await br.close()
asyncio.run(main())
