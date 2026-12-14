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
    line=lambda: p.locator('.stepline').inner_text() if True else None
    await p.clock.set_fixed_time(D(4,22,0)); await p.reload(); await p.wait_for_timeout(300)
    print('wake: stepline count', await p.locator('.stepline').count(), '| list', await p.locator('text=הפעם הזו בבית').count())
    await p.clock.set_fixed_time(D(5,13,30)); await p.reload(); await p.wait_for_timeout(300)
    print('dough start:', await p.locator('.stepline').inner_text())
    while (await p.locator('.stepline').inner_text()).startswith('צעד 1'): await p.click('.donebar'); await p.wait_for_timeout(120)
    print('after step 1:', await p.locator('.stepline').inner_text(), '| title:', await p.locator('.card.status .big, .card.status h2, .card.status .q').first.inner_text())
    await p.screenshot(path='/home/claude/out/rows/stepline.png')
    await p.click('.stepline button'); await p.wait_for_timeout(300)
    print('after undo:', await p.locator('.stepline').inner_text())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
