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
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='autolyse')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    await p.clock.set_fixed_time(D(14,13,2)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    await p.click('#st-autolyse .cbx'); await p.wait_for_timeout(300)
    print('prep (mix):', await p.locator('.sheet .prepnext').inner_text())
    await p.click('.sheet [data-act=addNote]'); await p.wait_for_timeout(150)
    await p.fill('#stepnote', 'מים קרים <b>מעט</b>'); await p.wait_for_timeout(600)
    await p.locator('.sheet').evaluate("e=>e.scrollTop=9999"); await p.screenshot(path='/home/claude/out/v6/64-sheet.png')
    await p.click('.sheet [data-act=zoomDone]'); await p.wait_for_timeout(300)
    print('note saved:', await p.evaluate(M+".notes"), '| marked', await p.evaluate(M+".marks.autolyse!=null"))
    print('row:', (await p.locator('#st-autolyse').inner_text()).replace('\n',' | '))
    await p.click('#st-levain .cbx'); await p.wait_for_timeout(300)
    print('levain tip:', await p.locator('.sheet .tip').first.inner_text())
    print('prep (levain):', await p.locator('.sheet .prepnext').inner_text() if await p.locator('.sheet .prepnext').count() else 'none')
    await p.screenshot(path='/home/claude/out/v6/64-levain.png')
    await p.click('.sheet [data-act=zoomClose]'); await p.wait_for_timeout(200)
    await p.locator('#st-autolyse').scroll_into_view_if_needed(); await p.evaluate("window.scrollBy(0,-120)"); await p.screenshot(path='/home/claude/out/v6/64-list.png')
    # finish the bake: step notes go to the finished bake
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(s.presence)b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    await p.clock.set_fixed_time(D(16,12)); await p.goto(U+'#/mine'); await p.reload(); await p.wait_for_timeout(400)
    h=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:history'))")
    print('history notes:', h[0].get('stepNotes'))
    await p.goto(U+'#/past?id='+h[0]['id']); await p.wait_for_timeout(300)
    print('past:', (await p.locator('.stepnotes').inner_text()).replace('\n',' | ') if await p.locator('.stepnotes').count() else 'none')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
