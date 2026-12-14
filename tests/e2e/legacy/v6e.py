import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.clock.set_fixed_time(D(4,16)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    # first step, hours ahead: no question
    await p.click('.stg[data-val="wake1"]'); await p.click('.cbx[data-val="wake1"]'); await p.wait_for_timeout(200)
    print('first step sheet:', await p.locator('.sheet').count(), '| marked:', await p.locator('.srow.on').count())
    # a fold with open steps before it: asks
    await p.click('.stg[data-val="autolyse"]'); await p.click('.cbx[data-val="fold1"]'); await p.wait_for_timeout(200)
    print('sheet:', (await p.locator('.sheet').inner_text()).replace('\n',' | '))
    await p.screenshot(path='/home/claude/out/v6/ahead2.png')
    await p.click('[data-act=aheadNo]'); await p.wait_for_timeout(150)
    print('after cancel, marks:', await p.evaluate("Object.keys(JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks)"))
    await p.click('.cbx[data-val="fold1"]'); await p.click('[data-act=aheadYes]'); await p.wait_for_timeout(200)
    print('after yes, marks:', await p.evaluate("Object.keys(JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks)"))
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
