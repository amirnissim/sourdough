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
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='autolyse')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    await p.clock.set_fixed_time(D(14,12,20)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    if not await p.locator('#st-autolyse').count(): await p.click('.stg[data-val=autolyse]'); await p.wait_for_timeout(150)
    await p.click('#st-autolyse .cbx'); await p.wait_for_timeout(300)
    print('sheet open:', await p.locator('.sheet').count(), '| marked:', await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks.autolyse!=null"))
    await p.click('.sheet [data-act=zoomDone]'); await p.wait_for_timeout(300)
    print('after סיימתי marked:', await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks.autolyse!=null"), '| sheet:', await p.locator('.sheet').count())
    await p.click('#st-levain .cbx'); await p.wait_for_timeout(300)
    print('next step (levain): sheet', await p.locator('.sheet .huge').count(), 'marked', await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks.levain!=null"))
    await p.click('.sheet [data-act=zoomClose]'); await p.wait_for_timeout(200)
    await p.click('#st-fold1 .cbx'); await p.wait_for_timeout(300)
    print('later step (fold1):', (await p.locator('.sheet h2').first.inner_text()))
    await p.click('.sheet [data-act=aheadNo]'); await p.wait_for_timeout(200)
    await p.click('#st-autolyse .cbx'); await p.wait_for_timeout(300)
    print('undo last:', await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].marks.autolyse==null"))
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
