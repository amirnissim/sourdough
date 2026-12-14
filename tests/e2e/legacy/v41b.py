import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.goto(U+'#/mine'); await p.evaluate("""()=>{localStorage.setItem('sourdough:welcomed','true');
      localStorage.setItem('sourdough:history', JSON.stringify([{id:'b1',at:Date.now()-864e5,n:2,flour:'strong',wl:70,method:'pot',mx:'hand',season:'winter',rating:'great',tags:[],note:'',photo:false},{id:'b2',at:Date.now()-8*864e5,n:2,flour:'strong',wl:70,method:'pot',mx:'hand',season:'winter',rating:null,tags:[],note:'',photo:false}]));}""")
    await p.reload(); await p.wait_for_timeout(300); print('rows', await p.locator('.row.hist').count())
    box=await p.locator('.swipein').first.bounding_box(); y=box['y']+30; x0=box['x']+box['width']/2
    await p.mouse.move(x0,y); await p.mouse.down()
    for i in range(1,11): await p.mouse.move(x0+i*12,y)
    await p.mouse.up(); await p.wait_for_timeout(300)
    print('x', await p.locator('.swipein').first.get_attribute('data-x'), p.url.split('#')[1][:8])
    await p.screenshot(path='/home/claude/out/v41/13-swiped.png')
    await p.locator('.histdel.l').first.click(); await p.wait_for_timeout(400)
    print('rows after', await p.locator('.row.hist').count(), await p.evaluate("localStorage.getItem('sourdough:history')")[:60] if False else await p.evaluate("JSON.parse(localStorage.getItem('sourdough:history')).map(x=>x.id)"))
    # swipe the other way and tap the row to close it
    box=await p.locator('.swipein').first.bounding_box(); y=box['y']+30; x0=box['x']+box['width']/2
    await p.mouse.move(x0,y); await p.mouse.down()
    for i in range(1,11): await p.mouse.move(x0-i*12,y)
    await p.mouse.up(); await p.wait_for_timeout(300); print('x other way', await p.locator('.swipein').first.get_attribute('data-x'))
    await p.locator('.histlink').first.click(); await p.wait_for_timeout(300); print('tap closes:', await p.locator('.swipein').first.get_attribute('data-x'), p.url.split('#')[1][:8])
    await p.locator('.histlink').first.click(); await p.wait_for_timeout(300); print('tap opens past:', p.url.split('#')[1][:8])
    await p.click('button[data-act="delPast"]'); print('confirm text:', await p.locator('button[data-act="delPast"]').inner_text())
    await p.click('button[data-act="delPast"]'); await p.wait_for_timeout(400); print('after:', p.url.split('#')[1][:8], await p.evaluate("JSON.parse(localStorage.getItem('sourdough:history')).length"))
    print('errors', errs or 'none'); await b.close()
asyncio.run(main())
