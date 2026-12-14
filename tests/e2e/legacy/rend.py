import asyncio
from playwright.async_api import async_playwright
N=['DoMix','ModelSession','ZoomFold','DoOven','SessionEnd','CalendarParallel']
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); p=await b.new_page(viewport={'width':390,'height':1320})
    for n in N:
      await p.goto(f'file:///home/claude/canvas/project/{n}.dc.html'); await p.wait_for_timeout(200)
      el=p.locator('div[dir=rtl]').first
      await el.screenshot(path=f'/home/claude/out/{n}.png')
    await b.close()
asyncio.run(main())
