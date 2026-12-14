import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    for (w,h,name) in [(412,915,'pixel'),(360,740,'small')]:
      c=await br.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
      p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
      await p.clock.install(time=datetime.datetime(2026,12,7,16,30,tzinfo=J)); await p.goto(U+'#/welcome'); await p.wait_for_timeout(400)
      print(name, 'scroll needed:', await p.evaluate("document.documentElement.scrollHeight - innerHeight"), errs or '')
      await p.screenshot(path=f'/home/claude/out/v6/welcome-{name}.png')
      await c.close()
    await br.close()
asyncio.run(main())
