import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    for ua in [None,'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36']:
      c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block', **({'user_agent':ua} if ua else {}))
      p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
      await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
      await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
      await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
      bake=p.url
      await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='fold')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
      await p.clock.set_fixed_time(D(14,14,10)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
      await p.click('.timerbtn'); await p.wait_for_timeout(300)
      if not ua:
        print('sheet:', (await p.locator('.sheet').inner_text()).replace('\n',' | '))
        await p.screenshot(path='/home/claude/out/v6/68-sheet.png')
        async with p.expect_download() as dl: await p.click('.sheet [data-act=timerCal]')
        txt=open(await (await dl.value).path(),encoding='utf-8').read()
        print('ics:', [l for l in txt.splitlines() if 'DTSTART' in l or 'SUMMARY' in l])
      else:
        async with c.expect_page() as np: await p.click('.sheet [data-act=timerCal]')
        print('android opens:', (await np.value).url[:150])
      print('sheet closed:', await p.locator('.sheet').count()==0, 'ERRORS:', errs or 'none'); await c.close()
    await br.close()
asyncio.run(main())
