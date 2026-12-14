import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,18)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    # a finished bake in history, so "new bake" would load its recipe
    await p.evaluate("localStorage.setItem('sourdough:history', JSON.stringify([{id:'h1',at:Date.now()-86400000,n:3,size:'small',flour:'strong',wl:72,method:'pot',mx:'hand',season:'winter',rating:null,tags:[],note:'',photo:false}]))")
    pressed=lambda: p.evaluate("[...document.querySelectorAll('[aria-pressed=true]')].map(b=>b.innerText.split('\\n')[0]).join(', ')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    print('start (last bake):', await pressed(), '| n=', await p.locator('.stepper .val, .count b, .loaves b').first.inner_text() if await p.locator('.stepper .val').count() else '')
    await p.click('[data-key=size][data-val=large]'); await p.click('[data-act=water][data-val="75"]'); await p.click('[data-key=flour][data-val=regular]')
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    await p.click('.closex'); await p.wait_for_timeout(200)
    await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(300)
    print('after X + new    :', await pressed())
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    print('draft cleared:', await p.evaluate("localStorage.getItem('sourdough:draft')") is None)
    print('recipe link:', await p.locator('.recipelink').inner_text())
    # open the second refresh from the list, at a time it is not "now"
    steps=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.filter(s=>s.type==='wake').map(s=>[s.id,s.at])")
    print('wakes:', [s[0] for s in steps])
    w2=steps[-1]
    await p.clock.set_fixed_time(datetime.datetime.fromtimestamp(w2[1]/1000,J)+datetime.timedelta(hours=3)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    stg=await p.evaluate(f"document.getElementById('st-{w2[0]}') ? 'visible' : 'closed'")
    if stg=='closed':
      blk=await p.evaluate(f"[...document.querySelectorAll('.stg')].map(b=>b.dataset.val)")
      if 'done' in blk: await p.click('.stg[data-val=done]')
      await p.click(f'.stg[data-val="{w2[0]}"]'); await p.wait_for_timeout(150)
    print('row:', (await p.locator(f'#st-{w2[0]}').inner_text()).replace('\n',' | '))
    await p.click(f'#st-{w2[0]} .stt'); await p.wait_for_timeout(300)
    print('sheet:', (await p.locator('.sheet').inner_text()).replace('\n',' | ')[:300])
    await p.screenshot(path='/home/claude/out/v6/wake-sheet.png')
    await p.click('.sheet [data-act=zoomClose]'); await p.click('.recipelink'); await p.wait_for_timeout(300)
    print('recipe page:', p.url.split('#')[1][:10], (await p.locator('#app').inner_text())[:90].replace('\n',' | '))
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
