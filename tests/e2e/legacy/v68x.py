import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
M="JSON.parse(localStorage.getItem('sourdough:bakes'))[0]"
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='fold')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    f1=await p.evaluate(M+".steps.find(s=>s.id==='fold1').at")
    await p.clock.set_fixed_time(datetime.datetime.fromtimestamp(f1/1000,J)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    card=p.locator('section.status')
    print('olives line:', (await card.locator('ul.ticks li').first.inner_text()).replace('\n',' '))
    await card.locator('[data-act=extraAdd]').click(); await p.wait_for_timeout(200)
    print('after add:', (await card.locator('ul.ticks li').first.inner_text()).replace('\n',' '), await p.evaluate(M+".extras"))
    await card.locator('[data-act=extraPick]').click(); await p.wait_for_timeout(300)
    await p.evaluate("document.querySelector('.wheel[data-wheel=g]').scrollTop=8*44"); await p.wait_for_timeout(200)
    await p.screenshot(path='/home/claude/out/v6/68x-picker.png')
    await p.click('.sheet [data-act=pickOk]'); await p.wait_for_timeout(200)
    print('picked:', await p.evaluate(M+".extras"))
    await card.screenshot(path='/home/claude/out/v6/68x-card.png')
    print('stages:', await p.eval_on_selector_all('.stg','els=>els.map(e=>e.dataset.val)'))
    for v in await p.eval_on_selector_all('.stg','els=>els.map(e=>e.dataset.val)'):
      if not await p.locator('#st-divide').count(): await p.click(f'.stg[data-val="{v}"]'); await p.wait_for_timeout(100)
    await p.click('#st-divide .stt'); await p.wait_for_timeout(200)
    print('divide:', await p.locator('.sheet .zacts li').first.inner_text())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
