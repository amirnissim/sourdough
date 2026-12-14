import asyncio, datetime, sys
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
    await p.click('button[data-act="remind"][data-val="no"]')
    await p.clock.set_fixed_time(D(5,15,20))
    # mark like the user's bake: starter 22:22, feed 07:39, mix+levain 12:58, fold1 14:41
    await p.evaluate("""async () => { const B = await import('/js/bakes.js'); const b = B.getBakes()[0];
      const at = (d,h,m) => new Date(2026,11,d,h,m).getTime();
      const ids = b.steps.map(s => [s.id, s.type, s.title]); console.log(JSON.stringify(ids));
      const pres = b.steps.filter(s => s.presence);
      const times = [at(4,22,22), at(5,7,39), at(5,12,58), at(5,12,58), at(5,14,15)];
      pres.slice(0,5).forEach((s,i) => B.mark(b, s.id, times[i])); B.putBake(b); return pres.slice(0,6).map(s=>s.title); }""")
    await p.reload(); await p.wait_for_timeout(300)
    bid=await p.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.includes('bakes'))))[0].id")
    print('BAKE:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:260])
    await p.screenshot(path='/home/claude/out/v510/fix-bake.png')
    await p.click('.stages.sess li a >> nth=2'); await p.wait_for_timeout(500)
    await p.evaluate("document.querySelectorAll('.tl details[open]').forEach(d=>d.open=false)")
    await p.evaluate("document.querySelector('#stage-'+[...document.querySelectorAll('.tl.stage')][2].id.slice(6))?.scrollIntoView({block:'start'})")
    await p.screenshot(path='/home/claude/out/v510/fix-plan.png')
    print('PLAN:', await p.evaluate("[...document.querySelectorAll('.tl.stage, .tl.step, .tl.rest')].map(l=>(l.classList.contains('stage')?'## ':'')+(l.querySelector('.undo')?'[U] ':'')+l.innerText.split('\\n')[0]).slice(0,16).join(' / ')"))
    await p.click('.tl.step a.go'); await p.wait_for_timeout(400)
    await p.click('[data-act="zoom"]'); await p.wait_for_timeout(400)
    await p.screenshot(path='/home/claude/out/v510/sheet.png')
    print('SHEET:', (await p.locator('.sheet').inner_text()).replace('\n',' | '))
    print('links in sheet:', await p.evaluate("document.querySelectorAll('.sheet a').length"))
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
