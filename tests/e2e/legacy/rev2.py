import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); await p.clock.install(time=datetime.datetime(2026,12,4,13,14,tzinfo=datetime.timezone.utc))
    await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/newbake'); await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="makeDraft"]')
    await p.click('a.btn >> text=לתוכנית ולהתחלה'); await p.click('button[data-act="start"]'); await p.click('a.exit')
    await p.click('text=המתכון'); await p.wait_for_timeout(300)
    print(p.url, 'buttons:', await p.locator('main button').count(), await p.locator('main button').all_inner_texts())
    await b.close()
asyncio.run(main())
