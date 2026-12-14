import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block', storage_state='/tmp/v6state.json')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=datetime.datetime(2026,12,5,15,10,tzinfo=J))
    for r in ['#/mine','#/guides','#/welcome']:
      await p.goto(U+r); await p.wait_for_timeout(300)
      print(r, (await p.locator('#app').inner_text())[:90].replace('\n',' | '))
    print('live:', (await p.locator('.livebar').all_inner_texts())[:1])
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
