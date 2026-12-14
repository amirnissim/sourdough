import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    for sid in ['wake1','autolyse','fold2','bake']:
      if not await p.locator(f'#st-{sid}').count(): await p.click(f'.stg[data-val={sid}]') if await p.locator(f'.stg[data-val={sid}]').count() else None
      await p.click(f'#st-{sid} .stt'); await p.wait_for_timeout(150)
      await p.click('.sheet [data-act=addNote]'); await p.wait_for_timeout(150)
      print(sid, await p.get_attribute('#note-sheet','placeholder'))
      await p.click('.sheet [data-act=zoomClose] >> nth=-1'); await p.wait_for_timeout(150)
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
