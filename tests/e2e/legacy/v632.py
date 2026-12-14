import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.screenshot(path='/home/claude/out/v6/633-head.png', clip={'x':0,'y':0,'width':412,'height':260})
    print('recipe btn:', await p.locator('.recipelink').inner_text())
    steps=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.filter(s=>s.presence).map(s=>[s.id,s.type,new Date(s.at).toString().slice(0,21)])")
    print(steps[:6])
    wakes=[s for s in steps if s[1]=='wake']; w1,w2=wakes[0][0],wakes[-1][0]
    # mark the first refresh on time, then skip the second, and come back next morning
    at=await p.evaluate(f"JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.find(s=>s.id==='{w2}').at")
    await p.clock.set_fixed_time(datetime.datetime.fromtimestamp(at/1000,J)+datetime.timedelta(hours=10)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    stg=[await x.inner_text() for x in await p.locator('.stg').all()]
    print('stages:', [s.replace('\n',' ') for s in stg][:5])
    if not await p.locator(f'#st-{w2}').count(): await p.click(f'.stg[data-val="{w2}"]')
    print('row:', (await p.locator(f'#st-{w2}').inner_text()).replace('\n',' | '))
    await p.locator(f'#st-{w2}').scroll_into_view_if_needed(); await p.screenshot(path='/home/claude/out/v6/633-missed.png')
    await p.click(f'#st-{w2} .cbx'); await p.wait_for_timeout(400)
    print('picker:', (await p.locator('.sheet').inner_text()).replace('\n',' | '))
    await p.screenshot(path='/home/claude/out/v6/633-picker.png')
    # pick 21:30 the day before
    await p.evaluate("""()=>{const w=document.querySelector('.wheel[data-wheel=h]');w.scrollTop=21*44;const m=document.querySelector('.wheel[data-wheel=m]');m.scrollTop=30*44}""")
    await p.wait_for_timeout(200); await p.click('.sheet [data-act=pickOk]'); await p.wait_for_timeout(300)
    marks=await p.evaluate("Object.entries(JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks).map(([k,v])=>[k,new Date(v).toString().slice(0,21)])")
    print('marks:', marks)
    print('stages after:', [ (await x.inner_text()).replace('\n',' ') for x in await p.locator('.stg').all()][:5])
    await p.screenshot(path='/home/claude/out/v6/633-after.png')
    # edit the mark: day wheel there too
    if await p.locator('.stg[data-val=done]').count(): await p.click('.stg[data-val=done]')
    if not await p.locator(f'#st-{w2}').count(): await p.click(f'.stg[data-val="{w2}"]')
    await p.click(f'#st-{w2} .tm.edit'); await p.wait_for_timeout(300)
    print('edit picker wheels:', await p.locator('.sheet .wheel').count(), (await p.locator('.sheet').inner_text()).replace('\n',' | ')[:80])
    await p.click('.sheet [data-act=pickClose]')
    # ics
    await p.click('[data-act=menu]'); 
    async with p.expect_download() as dl: await p.click('[data-act=ics]')
    d=await dl.value; txt=open(await d.path(),encoding='utf-8').read()
    print('ics URL lines:', txt.count('URL:'), [l for l in txt.split('\r\n') if l.startswith('URL:')][:1])
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
