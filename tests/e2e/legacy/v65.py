import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    for ua in [None, 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36']:
      kw={'user_agent':ua} if ua else {}
      c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block', **kw)
      p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
      await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
      await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
      await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
      bake=p.url
      await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='autolyse')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
      for when in [D(14,12,20), D(14,8,30)]:
        await p.clock.set_fixed_time(when); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
        print(when.strftime('%H:%M'), 'button:', await p.locator('.timerbtn').inner_text() if await p.locator('.timerbtn').count() else 'none')
      if not ua:
        await p.clock.set_fixed_time(D(14,12,20)); await p.reload(); await p.wait_for_timeout(300)
        await p.locator('.status').screenshot(path='/home/claude/out/v6/65-card.png')
        async with p.expect_download() as dl: await p.click('.timerbtn')
        d=await dl.value; txt=open(await d.path(),encoding='utf-8').read()
        print(txt[:900])
      else:
        await p.evaluate("""()=>{window.__nav=null;const d=Object.getOwnPropertyDescriptor(Location.prototype,'href');}""")
        reqs=[]; p.on('request', lambda r: reqs.append(r.url))
        try: await p.click('.timerbtn'); await p.wait_for_timeout(500)
        except Exception as e: print('click err', e)
        print('android nav:', p.url[:60], reqs[-1:] )
      print('ERRORS:', errs or 'none'); await c.close()
    await br.close()
asyncio.run(main())
