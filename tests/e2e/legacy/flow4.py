import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block')
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        await page.clock.set_fixed_time(datetime.datetime(2026,12,3,14,50,tzinfo=datetime.timezone.utc))
        await page.goto(U); await page.evaluate('localStorage.clear()'); await page.goto(U); await page.wait_for_timeout(300)
        q = lambda: page.locator('h2.qbig').inner_text()
        await page.click('button[data-act="wnext"]'); await page.click('button[data-act="wnext"]'); await page.wait_for_timeout(200)
        print('at:', await q())
        await page.go_back(); await page.wait_for_timeout(200)
        print('browser back ->', await q())
        await page.click('button[data-act="wback"]'); await page.wait_for_timeout(200)
        print('wizard back ->', await q())
        # guide link then header back returns to the same question
        await page.click('button[data-act="wnext"]'); await page.wait_for_timeout(150)
        await page.click('button[data-act="wnext"]'); await page.wait_for_timeout(150)
        await page.click('a.guidelink'); await page.wait_for_timeout(200)
        print('guide:', await page.locator('h1').inner_text())
        await page.click('a.back[data-act="goBack"]'); await page.wait_for_timeout(200)
        print('header back ->', await q())
        await page.click('button[data-act="wnext"]'); await page.click('button[data-act="wnext"]'); await page.wait_for_timeout(150)
        await page.click('button[data-act="preset"][data-val="home"]')
        await page.click('a.btn:has-text("תכנן לי את הלחם")'); await page.wait_for_timeout(300)
        # mixing choice on the mixing step
        await page.click('details.day >> nth=1'); await page.wait_for_timeout(100)
        await page.click('details.step:has-text("מערבבים קמח ומים") summary'); await page.wait_for_timeout(100)
        await page.click('button[data-act="mix"][data-val="mixer"]'); await page.wait_for_timeout(200)
        print('mixer text:', 'מהירות נמוכה' in await page.locator('details.step:has-text("מערבבים קמח ומים") .more').inner_text())
        fin = await page.locator('details.step:has-text("האכלה סופית") .detail').first.inner_text()
        print('final detail:', fin)
        await page.click('button[data-act="start"]'); await page.wait_for_timeout(300)
        print('speak button:', await page.locator('button[data-act="speak"]').count(), '| ratio line:', await page.locator('.k p.small').count())
        await page.screenshot(path='/tmp/s4/bake_phone.png', full_page=True)
        for r in ['glossary','equipment','recipe']:
            await page.goto(U+'#/'+r); await page.wait_for_timeout(250)
            await page.screenshot(path=f'/tmp/s4/{r}.png', full_page=True)
        print('sizes shown:', await page.goto(U+'#/equipment') or '', await page.locator('.size').count() if True else '')
        await page.wait_for_timeout(200); print('sizes:', await page.locator('.size').count())
        # tablet
        await page.set_viewport_size({'width':1024,'height':1366})
        await page.goto(U+'#/bake'); await page.wait_for_timeout(300); await page.screenshot(path='/tmp/s4/bake_tablet.png')
        await page.evaluate('localStorage.removeItem("sourdough:active")')
        await page.goto(U+'#/plan'); await page.wait_for_timeout(300); await page.screenshot(path='/tmp/s4/plan_tablet.png')
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
