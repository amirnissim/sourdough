import asyncio, datetime, sys
from playwright.async_api import async_playwright
U='http://localhost:8766/'
OUT='/home/claude/out/v4/'
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block', device_scale_factor=2)
        p=await c.new_page(); errs=[]
        p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type=='error' and errs.append(m.text))
        await p.clock.install(time=datetime.datetime(2026,12,4,13,14,tzinfo=datetime.timezone.utc))
        async def shot(name, full=True):
            await p.wait_for_timeout(250); await p.screenshot(path=OUT+name+'.png', full_page=full)
        async def h1(): return (await p.locator('h1').first.inner_text()).replace('\n',' ')
        await p.goto(U); await p.wait_for_timeout(300); print('first visit:', await h1())
        await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
        await p.goto(U+'?'); await p.wait_for_timeout(300); print('second visit:', await h1(), '| tabs:', await p.locator('.tab').all_inner_texts())
        await shot('1-empty')
        await p.click('a.btn >> text=תכנון אפייה'); await p.wait_for_timeout(300); print('newbake:', await h1()); await shot('2-recipe')
        await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(300); print('when:', await h1()); await shot('3-when')
        print('  summary:', await p.locator('main p.small').first.inner_text())
        await p.click('button[data-act="oven"][data-val="30"]'); await p.wait_for_timeout(200)
        print('  after +30:', await p.locator('.ovenfield b').inner_text())
        # move to Sunday 18:00 to see the night
        await p.evaluate("""()=>{const i=document.querySelector('input[data-key=oven]'); i.value='2026-12-06T18:00'; i.dispatchEvent(new Event('change',{bubbles:true}));}""")
        await p.wait_for_timeout(300); print('  sun 18:00:', await p.locator('.ovenfield b').inner_text(), '|', ' / '.join(await p.locator('main p.small').all_inner_texts()))
        await shot('3b-when-sun18')
        await p.evaluate("""()=>{const i=document.querySelector('input[data-key=oven]'); i.value='2026-12-06T08:00'; i.dispatchEvent(new Event('change',{bubbles:true}));}""")
        await p.wait_for_timeout(200)
        await p.click('button[data-act="makeDraft"]'); await p.wait_for_timeout(300); print('draft:', await h1(), '|', await p.locator('.card.status .big').inner_text()); await shot('4-draft')
        await p.click('a.btn >> text=לתוכנית ולהתחלה'); await p.wait_for_timeout(300); print('plan:', await h1())
        await p.click('button[data-act="start"]'); await p.wait_for_timeout(300); print('bake mode:', await p.locator('.k h1').inner_text())
        await p.click('a.exit'); await p.wait_for_timeout(300); print('status now/wait:', await p.locator('.card.status .chip').first.inner_text(), '|', await p.locator('.card.status .big').inner_text()); await shot('5-active')
        # jump time: tomorrow 15:00 (folds), with first steps done
        await p.evaluate("""()=>{const a=JSON.parse(localStorage.getItem('sourdough:active')); a.done=['wake1','final','autolyse','levain','fold1']; localStorage.setItem('sourdough:active',JSON.stringify(a));}""")
        await p.clock.set_fixed_time(datetime.datetime(2026,12,5,13,40,tzinfo=datetime.timezone.utc)); await p.reload(); await p.wait_for_timeout(300)
        print('status now:', await p.locator('.card.status .chip').first.inner_text(), '|', await p.locator('.card.status .big').inner_text()); await shot('6-now')
        await p.evaluate("""()=>{const a=JSON.parse(localStorage.getItem('sourdough:active')); a.done=['wake1','final','autolyse','levain','fold1','fold2','fold3','check','divide','shape']; localStorage.setItem('sourdough:active',JSON.stringify(a));}""")
        await p.clock.set_fixed_time(datetime.datetime(2026,12,5,21,0,tzinfo=datetime.timezone.utc)); await p.reload(); await p.wait_for_timeout(300)
        print('status waiting:', await p.locator('.card.status .chip').first.inner_text(), '|', await p.locator('.card.status .big').inner_text(), '|', await p.locator('.countdown').inner_text()); await shot('7-waiting')
        # finish
        await p.click('button[data-act="finishBake"]'); await p.wait_for_timeout(300)
        print('done:', await p.locator('.card.status div.big').inner_text())
        await p.click('button[data-act="rate"][data-val="great"]'); await p.click('button[data-act="tag"][data-val="dense"]')
        await p.fill('textarea#note', 'עוד חצי שעה תפיחה'); await p.wait_for_timeout(600)
        await p.set_input_files('input[data-photo]', '/home/claude/out/v4/1-empty.png'); await p.wait_for_timeout(1200)
        await shot('8-done')
        print('  history rows:', await p.locator('.row.hist').count(), '| note:', await p.locator('.note-line').first.inner_text(), '| photo img:', await p.locator('.row.hist img').count())
        await p.click('button[data-act="again"] >> nth=0'); await p.wait_for_timeout(300); print('again ->', await h1(), '| prev link:', await p.locator('.prevlink').count()); await shot('9-again')
        await p.click('.prevlink'); await p.wait_for_timeout(300); print('past:', await h1()); await shot('10-past')
        await p.goto(U+'#/mine'); await p.wait_for_timeout(300)
        await p.click('button[data-act="closeDone"]'); await p.wait_for_timeout(300); print('after close:', await p.locator('.card.status .chip').first.inner_text())
        await p.goto(U+'#/wizard'); await p.wait_for_timeout(300); print('old wizard link ->', await h1())
        print('errors:', errs or 'none'); await b.close()
asyncio.run(main())
