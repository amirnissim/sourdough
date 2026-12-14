import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    steps=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.filter(s=>s.presence).map(s=>[s.id,s.title,new Date(s.at).toString().slice(0,21)])")
    print(json.dumps(steps, ensure_ascii=False))
    async def snap(name, t):
      await p.clock.set_fixed_time(t); await p.goto(bake); await p.reload(); await p.wait_for_timeout(250)
      card=(await p.locator('.card.status').first.inner_text()).replace('\n',' | ')
      lst=await p.evaluate("[...document.querySelectorAll('.steps6 > *')].map(e=>e.innerText.replace(/\\n/g,' ')).join(' // ')")
      print(f'\n== {name} {t:%a %H:%M}\nCARD: {card[:160]}\nLIST: {lst[:420]}')
      await p.screenshot(path=f'/home/claude/out/v6/{name}.png', full_page=True)
    await snap('01-planned', D(4,15,5))
    print('remind?', await p.locator('[data-act=remind]').count())
    if await p.locator('[data-act=remind][data-val=no]').count(): await p.click('[data-act=remind][data-val=no]')
    return_steps = {s[0]:s for s in steps}
    print('ERRORS:', errs or 'none')
    await c.storage_state(path='/tmp/v6state.json')
    open('/tmp/v6bake.txt','w').write(bake)
    await br.close()
asyncio.run(main())
