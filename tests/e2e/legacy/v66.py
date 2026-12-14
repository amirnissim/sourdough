import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    await c.add_init_script("window.__vib=0; navigator.vibrate=()=>{window.__vib++;return true;}")
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='fold')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    await p.clock.set_fixed_time(D(14,14,10)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    card=p.locator('section.status')
    print('before:', await card.locator('.timerbtn').inner_text())
    await card.locator('.timerbtn').click(); await p.wait_for_timeout(300)
    print('armed:', (await card.inner_text()).replace('\n',' | '), '| alarm', await p.evaluate("localStorage.getItem('sourdough:alarm')"))
    await card.screenshot(path='/home/claude/out/v6/66-armed.png')
    # cancel and arm again
    await card.locator('.timerbtn').click(); await p.wait_for_timeout(200)
    print('cancelled:', await card.locator('.timerbtn').inner_text(), await p.evaluate("localStorage.getItem('sourdough:alarm')"))
    await card.locator('.timerbtn').click(); await p.wait_for_timeout(200)
    # time passes: reload at 14:50:30, the alarm rings
    await p.clock.set_fixed_time(datetime.datetime(2026,12,14,14,50,30,tzinfo=J)); await p.reload(); await p.wait_for_timeout(7000)
    print('rang (vibrations):', await p.evaluate("window.__vib"), '| alarm left:', await p.evaluate("localStorage.getItem('sourdough:alarm')"))
    # away between stages, a long wait: no button
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
