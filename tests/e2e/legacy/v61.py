import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=datetime.datetime(2026,12,7,17,0,tzinfo=J)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    pressed=lambda: p.evaluate("[...document.querySelectorAll('[aria-pressed=true]')].map(b=>b.innerText.split('\\n')[0])")
    print('defaults:', await pressed())
    lev=lambda: p.evaluate("[...document.querySelectorAll('table tr')].map(r=>r.innerText).find(t=>t.includes('מחמצת'))")
    print('cool levain:', await lev())
    await p.click('[data-key=season][data-val=mild]'); await p.wait_for_timeout(150); print('mild levain:', await lev(), '| body season', await p.evaluate("document.body.dataset.season"))
    await p.click('[data-key=season][data-val=summer]'); await p.wait_for_timeout(150); print('warm levain:', await lev(), '| body season', await p.evaluate("document.body.dataset.season"))
    await p.click('[data-key=season][data-val=mild]'); await p.wait_for_timeout(150)
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    print('when:', (await p.locator('#app').inner_text())[:160].replace('\n',' | '))
    await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    print('bake url has s=mild:', 's=mild' in p.url)
    for r in ['#/seasons','#/starter']:
      await p.goto(U+r); await p.wait_for_timeout(250)
      print(r, (await p.locator('#app').inner_text())[:420].replace('\n',' | '))
    await p.screenshot(path='/home/claude/out/v6/seasons-guide.png', full_page=False)
    await p.goto(U+'#/seasons'); await p.wait_for_timeout(250); await p.screenshot(path='/home/claude/out/v6/seasons-guide.png', full_page=True)
    # old link with summer
    await p.goto(U+'#/newbake?s=summer&n=2'); await p.wait_for_timeout(250); print('old link:', await pressed())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
