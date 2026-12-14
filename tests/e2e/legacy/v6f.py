import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(7,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.clock.set_fixed_time(D(7,16,4)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    ids=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.filter(s=>s.presence).map(s=>s.id)")
    # mark the first two refresh steps now, like the screenshot
    await p.evaluate("async (ids)=>{const B=await import('/js/bakes.js'); const b=B.getBakes()[0]; B.markThrough(b, ids[1], Date.now()); B.putBake(b);}", ids)
    await p.reload(); await p.wait_for_timeout(300)
    await p.click('.stg[data-val="done"]'); await p.click(f'.stg[data-val="{ids[0]}"]'); await p.click(f'.cbx[data-val="{ids[0]}"]'); await p.wait_for_timeout(300)
    r=await p.evaluate("(()=>{const t=document.getElementById('toast').getBoundingClientRect(); return [Math.round(t.width), Math.round(t.height)]})()")
    print('toast w,h:', r)
    blocks=await p.evaluate("[...document.querySelectorAll('.cb6')].map(b=>{const r=b.getBoundingClientRect(); return [b.textContent, Math.round(r.top), Math.round(r.bottom), Math.round(r.left)]})")
    print(blocks)
    await p.screenshot(path='/home/claude/out/v6/toast1.png')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
