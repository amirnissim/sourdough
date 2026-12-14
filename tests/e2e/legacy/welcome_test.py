import asyncio, datetime, urllib.parse
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def ctx(b):
    c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block', device_scale_factor=2)
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.set_fixed_time(datetime.datetime(2026,12,3,16,30,tzinfo=datetime.timezone.utc))
    return c,p,errs
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        c,p,errs=await ctx(b)
        await p.goto(U); await p.wait_for_timeout(300)
        h1=await p.locator('h1').inner_text(); print('1 first visit:', h1, '| back links:', await p.locator('a.back').count())
        await p.screenshot(path='/home/claude/out/welcome-top.png')
        await p.screenshot(path='/home/claude/out/welcome-full.png', full_page=True)
        print('  version on welcome:', await p.locator('.version').count(), await p.locator('.version').inner_text())
        wa=await p.locator('a.linkcard.big').get_attribute('href'); print('  whatsapp msg:', urllib.parse.unquote(wa.split('text=')[1]).replace('\n',' | '))
        print('  tab highlighted:', await p.locator('.tab.on').count())
        await p.goto(U+'?x=1'); await p.wait_for_timeout(300); print('2 second visit:', await p.locator('h1').inner_text())
        for r in ['mine','guides','wizard','plan?p=work','recipe','glossary']:
            await p.goto(U+'#/'+r); await p.wait_for_timeout(150)
            print(f'  {r}: version={await p.locator(".version").count()} badge={await p.locator(".badge").count()}')
        await p.goto(U+'#/guides'); await p.wait_for_timeout(150)
        print('3 guides first item:', (await p.locator('.row.guide .title').first.inner_text()))
        await p.locator('.row.guide').first.click(); await p.wait_for_timeout(200)
        print('  from guides:', await p.locator('h1').inner_text(), '| back:', await p.locator('a.back').inner_text(), '| tab on:', await p.locator('.tab.on').inner_text())
        await c.close()
        c,p,_=await ctx(b)
        await p.goto(U+'#/plan?p=work'); await p.wait_for_timeout(200); print('4 first visit via shared plan link:', await p.locator('h1').inner_text()); await c.close()
        c,p,_=await ctx(b)
        await p.goto(U+'#/plan?p=work'); await p.wait_for_timeout(200); await p.click('button[data-act="start"]'); await p.wait_for_timeout(200)
        await p.goto('about:blank'); await p.goto(U); await p.wait_for_timeout(300)
        print('5 active bake, no address:', 'kitchen' in (await p.evaluate('document.body.className')), (await p.locator('.k .meta').first.inner_text()))
        await c.close()
        print('page errors:', errs or 'none')
        await b.close()
asyncio.run(main())
