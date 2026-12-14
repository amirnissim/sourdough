import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,18)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    sizes=lambda: p.evaluate("[...document.querySelectorAll('[data-key=size]')].map(b=>b.innerText.replace(/\\n/g,' ')+(b.getAttribute('aria-pressed')=='true'?'*':''))")
    flour=lambda: p.evaluate("[...document.querySelectorAll('table tr')].map(r=>r.innerText.replace(/\\t/g,' ')).slice(0,3).join(' / ')")
    print('sizes:', await sizes()); print('medium:', await flour())
    await p.locator('[data-key=size]').first.scroll_into_view_if_needed()
    await p.screenshot(path='/home/claude/out/v6/size-card.png')
    await p.click('[data-key=size][data-val=large]'); await p.wait_for_timeout(150); print('large:', await flour())
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url; print('url has sz=large:', 'sz=large' in bake)
    print('header:', (await p.locator('#app').inner_text())[:120].replace('\n',' | '))
    steps=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.map(s=>[s.id,s.at,s.dur||0,s.detail||''])")
    at={s[0]:s for s in steps}
    print('divide:', at['divide'][3]); print('bake detail:', at['bake'][3], 'dur', at['bake'][2])
    async def go(ms):
      t=datetime.datetime.fromtimestamp(ms/1000,J); await p.clock.set_fixed_time(t); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    await go(at['shape'][1]+60_000); print('shape card:', [x for x in (await p.locator('.card.status').inner_text()).split('\n') if 'סלסל' in x])
    await go(at['bake'][1]+60_000); print('bake card:', [x for x in (await p.locator('.card.status').inner_text()).split('\n') if 'סלסל' in x or 'נוספות' in x or 'דקות' in x][:4])
    await p.goto(U+'#/mine'); await p.wait_for_timeout(250); print('mine:', (await p.locator('#app').inner_text())[:200].replace('\n',' | '))
    await p.goto(U+'#/equipment'); await p.wait_for_timeout(250); print('eq:', [x for x in (await p.locator('#app').inner_text()).split('\n') if 'סלסל' in x][:4])
    await p.goto(U+'#/newbake?n=2&f=regular&wl=70'); await p.wait_for_timeout(250); print('old link size:', [x for x in await sizes() if '*' in x])
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
