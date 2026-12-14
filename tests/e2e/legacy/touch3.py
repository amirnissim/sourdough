import asyncio
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch()
    for dev in ['Pixel 7','iPhone 13']:
      d=pw.devices[dev]; c=await b.new_context(**d, service_workers='block', timezone_id='Asia/Jerusalem'); p=await c.new_page(); errs=[]
      p.on('pageerror', lambda e: errs.append(str(e)))
      await p.goto(U+'#/mine'); await p.evaluate("""()=>{localStorage.setItem('sourdough:welcomed','true');
        localStorage.setItem('sourdough:history', JSON.stringify([{id:'b1',at:Date.now()-864e5,n:2,flour:'strong',wl:70,method:'pot',mx:'hand',season:'winter',rating:'great',tags:[],note:'',photo:false},{id:'b2',at:Date.now()-8*864e5,n:2,flour:'strong',wl:70,method:'pot',mx:'hand',season:'winter',rating:null,tags:[],note:'',photo:false}]));}""")
      await p.reload(); await p.wait_for_timeout(300)
      cdp=await c.new_cdp_session(p)
      await p.locator('.swipein').first.evaluate("e=>e.scrollIntoView({block:'center'})"); await p.wait_for_timeout(200); box=await p.locator('.swipein').first.bounding_box(); y=box['y']+box['height']/2; x0=box['x']+box['width']*0.6
      async def touch(t,x): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
      await touch('touchStart',x0)
      for i in range(1,13): await touch('touchMove',x0-i*10); await p.wait_for_timeout(16)
      await touch('touchEnd',x0-120); await p.wait_for_timeout(400)
      x=await p.locator('.swipein').first.get_attribute('data-x'); print(dev,'after swipe left: data-x =',x, 'url', p.url.split('#')[1][:6])
      side='r' if x and int(x)<0 else 'l'
      bb=await p.locator(f'.histdel.{side}').first.bounding_box()
      tx_,ty_=bb['x']+bb['width']/2, bb['y']+bb['height']/2
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':tx_,'y':ty_}]}); await p.wait_for_timeout(130)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await p.wait_for_timeout(500)
      print(dev,'url after real tap:', p.url.split('#')[1][:6])
      print(dev,'rows after tapping delete:', await p.locator('li.swipe').count(), errs or '')
      await c.close()
    await b.close()
asyncio.run(main())
