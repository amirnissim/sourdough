import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
bake=open('/tmp/v6bake.txt').read()
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block', storage_state='/tmp/v6state.json')
    p=await c.new_page()
    await p.clock.install(time=datetime.datetime(2026,12,5,15,0,tzinfo=J)); await p.goto(bake); await p.wait_for_timeout(300)
    await p.click('.cbx[data-val="levain"]'); await p.click('.cbx[data-val="autolyse"]'); await p.wait_for_timeout(300)
    r=await p.evaluate("[document.getElementById('toast').getBoundingClientRect().bottom, document.getElementById('tabbar').getBoundingClientRect().top, document.getElementById('toast').textContent]")
    print('toast bottom', r[0], 'tabbar top', r[1], r[2])
    await p.screenshot(path='/home/claude/out/v6/toast.png'); await br.close()
asyncio.run(main())
