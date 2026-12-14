import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.click('button[data-act="remind"][data-val="no"]')
    # simulate an old saved bake: fold titles with digits
    await p.evaluate("""() => { const l = JSON.parse(localStorage.getItem('sourdough:bakes')); l[0].steps.forEach(s => { if (s.type==='fold') s.title = s.title.replace('III','3').replace('II','2').replace('I','1'); }); localStorage.setItem('sourdough:bakes', JSON.stringify(l)); }""")
    await p.clock.set_fixed_time(D(5,15,5))
    await p.evaluate("""async () => { const B = await import('/js/bakes.js'); const b = B.getBakes()[0];
      const at = (d,h,m) => new Date(2026,11,d,h,m).getTime();
      const pres = b.steps.filter(s => s.presence);
      const times = [at(4,22,22), at(5,7,39), at(5,12,58), at(5,12,58), at(5,14,41)];
      pres.slice(0,5).forEach((s,i) => B.mark(b, s.id, times[i])); B.putBake(b); }""")
    await p.reload(); await p.wait_for_timeout(300)
    print('BAKE:', (await p.locator('#app').inner_text()).replace('\n',' | ')[40:260]); await p.screenshot(path='/home/claude/out/v510/bake-ring.png')
    await p.click('.stages.sess li a >> nth=2'); await p.wait_for_timeout(500)
    await p.evaluate("document.querySelectorAll('.tl details[open]').forEach(d=>d.open=false)")
    await p.evaluate("[...document.querySelectorAll('.tl.stage')][2].scrollIntoView({block:'start'})")
    await p.screenshot(path='/home/claude/out/v510/tag-plan.png')
    show=lambda: p.evaluate("[...document.querySelectorAll('.tl.step')].map(l=>(l.querySelector('.tm.edit')?'*':'')+l.innerText.split('\\n')[0]).slice(0,8).join(' / ')")
    print('PLAN:', await show())
    # alignment: x of titles
    print('TITLE X:', await p.evaluate("[...document.querySelectorAll('.tl.step .tt')].slice(0,7).map(e=>Math.round(e.getBoundingClientRect().right))"))
    # edit fold I time to 14:30 via the picker input
    await p.click('.tl .tm.edit >> nth=4'); await p.wait_for_timeout(200)
    print('open details after tag tap:', await p.evaluate("[...document.querySelectorAll('.tl details[open]')].length"))
    await p.evaluate("()=>{const i=document.getElementById('markTime'); i.value='14:30'; i.dispatchEvent(new Event('change',{bubbles:true}));}")
    await p.wait_for_timeout(300)
    print('AFTER 14:30:', await show())
    await p.click('.tl .tm.edit >> nth=4'); await p.evaluate("()=>{const i=document.getElementById('markTime'); i.value='16:00'; i.dispatchEvent(new Event('change',{bubbles:true}));}"); await p.wait_for_timeout(300)
    print('AFTER 16:00 (future, clamps to now):', await show())
    await p.click('.tl .tm.edit >> nth=4'); await p.evaluate("()=>{const i=document.getElementById('markTime'); i.value='12:00'; i.dispatchEvent(new Event('change',{bubbles:true}));}"); await p.wait_for_timeout(300)
    print('AFTER 12:00 (before previous, clamps):', await show())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
