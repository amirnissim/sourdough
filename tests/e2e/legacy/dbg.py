import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block')
        page = await ctx.new_page()
        await page.clock.set_fixed_time(datetime.datetime(2026,12,3,14,50,tzinfo=datetime.timezone.utc))
        await page.goto(U); await page.evaluate('localStorage.clear()')
        await page.goto(U+'#/plan?p=home&ss=23:00&se=07:00&w=0'); await page.wait_for_timeout(300)
        await page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        t = await page.locator('details.step:has-text("האכלה סופית")').first.inner_text()
        print(t[:300].replace('\n',' | '))
        await page.click('button[data-act="mix"][data-val="mixer"]'); await page.wait_for_timeout(200)
        await page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        print('mixer text present:', 'מהירות נמוכה' in await page.locator('main').inner_text())
        await page.screenshot(path='/tmp/s4/plan_phone.png', full_page=True)
        await b.close()
asyncio.run(main())
