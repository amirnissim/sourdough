import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.click('button[data-act="remind"][data-val="no"]')
    for t,n in [(D(4,22,0),'wake (1 step)'),(D(5,13,30),'dough (many steps)')]:
      await p.clock.set_fixed_time(t); await p.reload(); await p.wait_for_timeout(300)
      print(n, '| list shown:', await p.locator('text=הפעם הזו בבית').count(), '| rows:', await p.locator('.blocklist li, ul.ticks li').count())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
