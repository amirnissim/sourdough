import asyncio, datetime
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block')
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.clock.set_fixed_time(datetime.datetime(2026,12,3,11,40,tzinfo=datetime.timezone.utc))
        await page.goto('http://localhost:8766/'); await page.evaluate('localStorage.clear()')
        await page.goto('http://localhost:8766/#/bake'); await page.wait_for_timeout(300)
        await page.click('button[data-act="why"]'); await page.wait_for_timeout(300)
        print('expanded:', await page.locator('.whylink').get_attribute('aria-expanded'), '| text shown:', await page.locator('.k .why p').count())
        await page.screenshot(path='/tmp/s2/why.png')
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
