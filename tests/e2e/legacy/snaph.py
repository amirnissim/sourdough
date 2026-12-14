# Saves the visible text of every screen, to prove the refactor changes no words.
import asyncio, datetime, json, sys
from playwright.async_api import async_playwright
U='http://localhost:8766/'
ROUTES=['wizard','wizard?step=1','wizard?step=2','wizard?step=3','wizard?step=4','plan','recipe','guides','glossary','equipment','starter','care','technique','water','seasons','how','percent','mine']
async def main(out):
    res={}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block')
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.clock.set_fixed_time(datetime.datetime(2026,12,3,15,30,tzinfo=datetime.timezone.utc))
        await page.goto(U); await page.evaluate('localStorage.clear()')
        for r in ROUTES:
            sep = '&' if '?' in r else '?'
            await page.goto(U+'#/'+r+sep+'p=work&a=twoWeeks'); await page.wait_for_timeout(250)
            await page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
            res[r]=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        # interactive states
        await page.goto(U+'#/wizard?h=no'); await page.wait_for_timeout(200); res['wizard-no']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await page.goto(U+'#/wizard?step=3&d=2026-12-03'); await page.wait_for_timeout(200); res['wizard-soon']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await page.goto(U+'#/plan?p=work'); await page.wait_for_timeout(200)
        await page.click('button[data-act="shareMenu"]'); res['plan-share']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await page.click('button[data-act="start"]'); await page.wait_for_timeout(200)
        await page.click('button[data-act="why"]'); res['bake']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        for k in range(14):
            if await page.locator('button[data-act="next"]').count()==0: break
            await page.click('button[data-act="next"]'); await page.wait_for_timeout(60)
            res[f'bake{k}']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await page.goto(U+'#/mine'); await page.wait_for_timeout(200); res['mine-active']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await page.click('button[data-act="cancelBake"]'); res['mine-cancel']=(await page.evaluate('document.title')) + await page.evaluate('document.body.innerHTML')
        await b.close()
    json.dump(res, open(out,'w'), ensure_ascii=False, indent=1)
    print(len(res), 'screens saved; errors:', errs or 'none')
asyncio.run(main(sys.argv[1]))
