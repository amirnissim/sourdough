import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2)); OUT='/home/claude/out/rows/'
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון')
    await p.goto(U+'#/plan?'+p.url.split('?',1)[1] if '?' in p.url else U+'#/plan'); await p.wait_for_timeout(300)
    print('PREVIEW: stages', await p.locator('.tl.stage').count(), '| open', await p.locator('details.tb[open]').count(), '| days', await p.locator('.tl.day').count(), '| filled', await p.locator('.tl.filled').count())
    await p.goto(U+'#/when'); await p.wait_for_timeout(200); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.click('button[data-act="remind"][data-val="no"]')
    # do wake at 22:00 and final at 07:00
    await p.clock.set_fixed_time(D(4,22,2)); await p.reload(); await p.wait_for_timeout(200)
    while await p.locator('.donebar').count(): await p.click('.donebar'); await p.wait_for_timeout(100)
    await p.clock.set_fixed_time(D(5,7,3)); await p.reload(); await p.wait_for_timeout(200)
    while await p.locator('.donebar').count(): await p.click('.donebar'); await p.wait_for_timeout(100)
    await p.clock.set_fixed_time(D(5,8,30)); await p.reload(); await p.wait_for_timeout(300)
    bake=p.url
    await p.click('text=כל הצעדים'); await p.wait_for_timeout(500)
    print('ALL: stages', await p.locator('.tl.stage').count(), '| done stages', await p.locator('.tl.stage.done').count(), '| done rows', await p.locator('.tl.done').count(), '| days', await p.locator('.tl.day').all_inner_texts(), '| cur', await p.locator('.cur').count(), await p.locator('.cur').first.inner_text())
    print('  scrollY', await p.evaluate('scrollY'), '| cur top', await p.evaluate("Math.round(document.querySelector('.cur').getBoundingClientRect().top)"))
    await p.screenshot(path=OUT+'plan-cur.png')
    await p.evaluate('scrollTo(0,0)'); await p.screenshot(path=OUT+'plan-top.png')
    await p.goto(bake); await p.wait_for_timeout(300)
    await p.locator('.hometimes a').nth(1).click(); await p.wait_for_timeout(500)
    print('STAGE LINK:', p.url.split('&at=')[-1], '| flash', await p.locator('.tl.stage.flash').count(), '| head top', await p.evaluate("Math.round(document.querySelector('.tl.stage.flash').getBoundingClientRect().top)"), '| open', await p.locator('details.tb[open]').evaluate_all("l=>l.map(d=>d.id)"))
    await p.screenshot(path=OUT+'plan-stage.png')
    # at home: current step highlighted and open
    await p.clock.set_fixed_time(D(5,13,5)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(200)
    await p.click('.donebar'); await p.click('.donebar'); await p.click('.donebar'); await p.wait_for_timeout(200)
    await p.click('button[aria-label]>> nth=0') if False else None
    await p.goto(bake.replace('#/bake','#/plan')); await p.wait_for_timeout(400)
    print('AT HOME: cur', (await p.locator('.cur').first.inner_text()).replace('\n',' ')[:80], '| done rows', await p.locator('.tl.step.done').count())
    await p.screenshot(path=OUT+'plan-home.png')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
