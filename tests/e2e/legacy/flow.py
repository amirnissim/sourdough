import asyncio, datetime
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', accept_downloads=True)
        page = await ctx.new_page()
        errs=[]
        page.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await page.clock.set_fixed_time(datetime.datetime(2026,12,2,14,50,tzinfo=datetime.timezone.utc))
        await page.goto('http://localhost:8765/')
        await page.evaluate('localStorage.clear()')
        await page.goto('http://localhost:8765/#/')
        await page.wait_for_timeout(300)
        # choose tomorrow 08:00 -> too soon
        await page.click('button[data-key="day"][data-val="2026-12-03"]')
        print('too soon shown:', await page.locator('text=זה קרוב מדי').count())
        await page.click('button[data-act="earliest"]')
        print('time now:', await page.locator('.stepper .val').nth(1).inner_text())
        # go to plan and apply alternative
        await page.click('button[data-act="preset"][data-val="home"]')
        await page.click('a.btn:has-text("תכנן לי את הלחם")')
        await page.wait_for_timeout(300)
        print('banner:', (await page.locator('.note, .info').first.inner_text())[:120].replace('\n',' | '))
        await page.goto('http://localhost:8765/#/')
        await page.click('button[data-act="preset"][data-val="work"]')
        await page.click('button[data-key="day"][data-val="2026-12-04"]')
        await page.click('button[data-key="time"][data-val="19:00"]')
        await page.click('a.btn:has-text("תכנן לי את הלחם")')
        await page.wait_for_timeout(300)
        print('before:', (await page.locator('.note, .info').first.inner_text())[:200].replace('\n',' | '))
        if await page.locator('button[data-act="applyAlt"]').count():
            await page.click('button[data-act="applyAlt"]')
            await page.wait_for_timeout(300)
            print('after:', (await page.locator('.note, .info').first.inner_text())[:200].replace('\n',' | '))
        # ics download
        async with page.expect_download() as d:
            await page.click('button[data-act="ics"]')
        dl = await d.value
        path = await dl.path()
        txt = open(path, encoding='utf-8').read()
        print('ics events:', txt.count('BEGIN:VEVENT'), 'max line bytes:', max(len(l.encode()) for l in txt.split('\r\n')))
        # whatsapp link
        print('wa:', (await page.locator('a[href*="wa.me"]').first.get_attribute('href'))[:80])
        # kitchen flow
        await page.click('a:has-text("מצב מטבח")')
        await page.wait_for_timeout(200)
        t1 = await page.locator('.k h1').inner_text()
        await page.click('button[data-act="done"]')
        t2 = await page.locator('.k h1').inner_text()
        await page.click('button[data-act="why"]')
        why = await page.locator('.k .box').count()
        print('kitchen:', t1, '->', t2, '| boxes after why:', why)
        # summer toggle & recipe
        await page.click('button[data-act="season"][data-val="summer"]')
        print('season:', await page.evaluate('document.body.dataset.season'))
        await page.goto(page.url.replace('#/kitchen','#/recipe'))
        await page.wait_for_timeout(200)
        print('levain row:', await page.locator('tr:has-text("מחמצת פעילה")').inner_text())
        await page.screenshot(path='/tmp/shots/recipe_summer.png', full_page=True)
        await page.goto(page.url.replace('#/recipe','#/care'))
        await page.wait_for_timeout(200)
        await page.screenshot(path='/tmp/shots/care2.png')
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
