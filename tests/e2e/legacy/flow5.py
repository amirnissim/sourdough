import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block')
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.clock.set_fixed_time(datetime.datetime(2026,12,3,15,30,tzinfo=datetime.timezone.utc))
        await page.goto(U); await page.evaluate('localStorage.clear()')
        for r in ['wizard','recipe','guides','mine']:
            await page.goto(U+'#/'+r); await page.wait_for_timeout(250)
            print(r, '| version:', await page.locator('.version').inner_text())
        await page.goto(U+'#/recipe'); await page.wait_for_timeout(250)
        print('table:', ' / '.join([t.replace('\t',' ') for t in await page.locator('tbody tr').all_inner_texts()]))
        print('feed:', await page.locator('.feed').inner_text().__await__() if False else (await page.locator('.feed').inner_text()).replace('\n',' '))
        await page.goto(U+'#/bake'); await page.wait_for_timeout(250)
        print('version in baking mode:', await page.locator('.version').count())
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
