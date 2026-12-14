import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page()
    await p.clock.install(time=datetime.datetime(2026,12,13,18,0,tzinfo=J)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    pressed=lambda: p.evaluate("[...document.querySelectorAll('[aria-pressed=true]')].map(b=>b.innerText.split('\\n')[0]).join(', ')")
    await p.click('[data-key=size][data-val=large]'); await p.click('[data-act=water][data-val="75"]'); await p.click('[data-key=season][data-val=mild]')
    print('chosen  :', await pressed())
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    await p.go_back(); await p.wait_for_timeout(300); print('back btn:', await pressed())
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    await p.click('.flowsteps a'); await p.wait_for_timeout(300); print('step link:', await pressed())
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    await p.click('.closex'); await p.wait_for_timeout(300)
    await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(300); print('X + new :', await pressed())
    await br.close()
asyncio.run(main())
