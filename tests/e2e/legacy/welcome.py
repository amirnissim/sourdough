import asyncio, datetime
from playwright.async_api import async_playwright
J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    for name,vp in [('844',{'width':390,'height':844}),('667',{'width':375,'height':667})]:
      c=await br.new_context(viewport=vp, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block'); p=await c.new_page(); errs=[]
      p.on('pageerror', lambda e: errs.append(str(e)))
      await p.clock.install(time=datetime.datetime(2026,12,6,11,20,tzinfo=J))
      await p.goto('http://localhost:8766/#/welcome'); await p.wait_for_timeout(400)
      h=await p.evaluate("document.documentElement.scrollHeight"); 
      link=await p.locator('.wlink').bounding_box(); tab=await p.locator('#tabbar').bounding_box()
      print(name,'scrollH',h,'| link bottom',round(link['y']+link['height']),'tab top',round(tab['y']),'| cols',await p.locator('.wcol .wh').all_inner_texts(),'| blocks',await p.locator('.wb').all_inner_texts(), errs or 'ok')
      await p.screenshot(path=f'/home/claude/out/rows/welcome-{name}.png')
      if name=='844':
        await p.click('button[data-act="newBake"]'); await p.wait_for_timeout(300); print('  start ->', p.url.split('#')[1][:60])
        await p.goto('http://localhost:8766/#/how'); await p.wait_for_timeout(300); print('  how has principles:', await p.locator('.principles li').count())
      await c.close()
    await br.close()
asyncio.run(main())
