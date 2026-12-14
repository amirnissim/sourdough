import asyncio, datetime, sys
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
bake=open('/tmp/v6bake.txt').read()
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block', storage_state='/tmp/v6state.json')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(bake)
    async def at(t):
      await p.clock.set_fixed_time(t); await p.goto(bake); await p.reload(); await p.wait_for_timeout(250)
    async def show(name, shot=True):
      card=(await p.locator('.card.status').first.inner_text()).replace('\n',' | ')
      lst=await p.evaluate("[...document.querySelectorAll('.steps6 > *')].map(e=>e.innerText.replace(/\\n/g,' ')).join(' // ')")
      print(f'\n== {name}\nCARD: {card[:170]}\nLIST: {lst[:520]}')
      if shot: await p.screenshot(path=f'/home/claude/out/v6/{name}.png', full_page=True)
    async def check(sid):
      await p.click(f'.cbx[data-val="{sid}"]'); await p.wait_for_timeout(200)
      if await p.locator('[data-act=aheadYes]').count(): await p.click('[data-act=aheadYes]'); await p.wait_for_timeout(200)
    async def done(): await p.click('[data-act=doneNow]'); await p.wait_for_timeout(200)
    await at(D(4,21,50)); await show('02-opening')
    await check('wake1'); await show('02b-after-check', False)
    await at(D(5,7,5)); await show('03-final-late')
    await check('final')
    await at(D(5,13,2)); await show('04-dough-step')
    # finish the autolyse via the card's done button (steps through its actions)
    for i in range(6):
      if await p.locator('.srow[id="st-autolyse"].on').count(): break
      await done()
    await show('05-after-done', False)
    await at(D(5,14,3)); await check('levain'); await show('06-rest')
    await at(D(5,14,44)); await show('07-window')
    # tap a later box in the same stage: cascades
    await check('fold2'); await show('08-cascade', False)
    print('marks', await p.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks)"))
    # undo a non-last: toast
    await check('fold1'); print('toast:', await p.locator('#toast.show').all_inner_texts())
    await check('fold2'); await show('09-undo-last', False)
    await check('fold2')
    # leave dough unfinished past its end (+30 min grace)
    await at(D(5,17,25)); await show('10-past-unmarked')
    # mark the check (cascades fold3), then during the rise tap a shaping box: asks first
    await check('check'); await at(D(5,17,35)); await p.click('.stg[data-val="divide"]'); await check('divide'); await show('11-ahead-confirm')
    await show('12-ahead-yes', False)
    await check('shape')
    await at(D(5,23,30)); await show('13-fridge')
    await at(D(6,8,20)); await show('14-oven')
    await check('bake'); await at(D(6,10,50)); await show('15-ready')
    # calendar tap
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
