import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
M="JSON.parse(localStorage.getItem('sourdough:bakes'))[0]"
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(13,9)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    bake=p.url
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='autolyse')break;b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    # 13:02 the mix is on now: the card has the note button and the prep line
    await p.clock.set_fixed_time(D(14,13,2)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    card=p.locator('section.status')
    print('now card note btn:', await card.locator('[data-act=addNote]').count(), '| prep:', await card.locator('.prepnext').inner_text() if await card.locator('.prepnext').count() else 'none')
    await card.locator('[data-act=addNote]').click(); await p.wait_for_timeout(150)
    await p.fill('#note-card', 'מים פושרים'); await p.click('section.status [data-act=doneNow]'); await p.wait_for_timeout(300)
    print('saved:', await p.evaluate(M+".notes"))
    # mark the starter too, then rest until the first fold: the rest card has the timer
    await p.evaluate("""()=>{const L=JSON.parse(localStorage.getItem('sourdough:bakes'));const b=L[0];for(const s of b.steps){if(!s.presence)continue;if(s.type==='fold')break;if(b.marks[s.id]==null)b.marks[s.id]=s.at;}localStorage.setItem('sourdough:bakes',JSON.stringify(L));}""")
    await p.clock.set_fixed_time(D(14,14,10)); await p.reload(); await p.wait_for_timeout(300)
    print('rest card:', (await card.inner_text()).replace('\n',' | '))
    await card.screenshot(path='/home/claude/out/v6/651-rest.png')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
