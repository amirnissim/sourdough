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
    await p.click('button[data-act="remind"][data-val="no"]')
    bake=p.url
    t=D(4,15); folds=0
    for i in range(400):
      t+=datetime.timedelta(minutes=10); await p.clock.set_fixed_time(t); await p.goto(bake); await p.reload(); await p.wait_for_timeout(120)
      while await p.locator('.donebar').count():
        title=await p.locator('#app').inner_text()
        await p.click('.donebar'); await p.wait_for_timeout(120)
        if 'קיפול' in title: folds+=1
        if folds>=2: break
      if folds>=2: break
    print('time', t)
    await p.wait_for_timeout(200)
    print('BAKE:', (await p.locator('#app').inner_text()).replace('\n',' | ')[:200])
    await p.click('.stages.sess li.here a, .stages.sess li a >> nth=2'); await p.wait_for_timeout(500)
    await p.screenshot(path='/home/claude/out/v510/1-plan.png')
    show=lambda: p.evaluate("[...document.querySelectorAll('.tl.step, .tl.rest')].map(l=>(l.querySelector('.undo')?'[U] ':'')+l.innerText.split('\\n')[0]).slice(0,14).join(' / ')")
    print('PLAN:', await show())
    for k in range(3):
      await p.click('.tl .undo'); await p.wait_for_timeout(300)
      print('UNDO', k+1, ':', await show())
      o=await p.evaluate("[...document.querySelectorAll('.tl details[open]')].length"); print(' open details:', o)
    await p.screenshot(path='/home/claude/out/v510/2-after-undo.png')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
