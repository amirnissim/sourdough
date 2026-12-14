import asyncio, datetime
from playwright.async_api import async_playwright
J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':412,'height':915}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=datetime.datetime(2026,12,5,22,4,tzinfo=J))
    await p.goto('http://localhost:8766/'); await p.evaluate("localStorage.clear();localStorage.setItem('sourdough:welcomed','true')")
    await p.goto('http://localhost:8766/#/mine'); await p.reload(); await p.wait_for_timeout(300)
    print('NEW USER:', (await p.locator('#app').inner_text()).replace('\n',' | '), '| fab:', await p.locator('.fab').count())
    await p.screenshot(path='/home/claude/out/hero-new.png', full_page=True)
    await p.evaluate("localStorage.setItem('sourdough:history', JSON.stringify([{id:'b1',at:Date.now()-9*864e5,n:2,flour:'strong',wl:72,method:'pot',mx:'hand',season:'winter',rating:'great',tags:['dense'],note:'',photo:false}]))")
    await p.reload(); await p.wait_for_timeout(300)
    print('RETURNING:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:420])
    await p.screenshot(path='/home/claude/out/hero-back.png', full_page=True)
    await p.click('button[data-act="newBake"]'); await p.wait_for_timeout(300)
    print('AGE picked:', await p.locator('button[data-key="age"][aria-pressed="true"]').inner_text(), '| water:', await p.locator('.levels [aria-pressed="true"]').first.inner_text())
    print('errors:', errs or 'none'); await b.close()
asyncio.run(main())
