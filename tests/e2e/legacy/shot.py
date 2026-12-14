import asyncio, datetime
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=1, timezone_id='Asia/Jerusalem', locale='he-IL')
        page = await ctx.new_page()
        errs=[]
        page.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        page.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        try:
            await page.clock.set_fixed_time(datetime.datetime(2026,12,2,14,50,tzinfo=datetime.timezone.utc))
        except Exception as e: print('clock', e)
        for name, h in [('wizard','#/'),('plan','#/plan'),('kitchen','#/kitchen'),('recipe','#/recipe'),('care','#/care'),('new','#/new'),('percent','#/percent')]:
            await page.goto('http://localhost:8765/'+h)
            await page.wait_for_timeout(400)
            await page.screenshot(path=f'/tmp/shots/{name}.png', full_page=True)
        print('\n'.join(errs) or 'no errors')
        await b.close()
asyncio.run(main())
