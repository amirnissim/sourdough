import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':412,'height':915}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.click('button[data-act="remind"][data-val="no"]')
    await p.evaluate("""async () => { const B = await import('/js/bakes.js'); const b = B.getBakes()[0];
      const at = (d,h,m) => new Date(2026,11,d,h,m).getTime();
      const pres = b.steps.filter(s => s.presence);
      [at(4,22,22), at(5,7,39), at(5,12,58), at(5,12,58), at(5,14,15), at(5,14,30)].forEach((x,i) => B.mark(b, pres[i].id, x)); B.putBake(b); }""")
    show=lambda: p.evaluate("[...document.querySelectorAll('.tl.step')].map(l=>(l.querySelector('.undo')?'[U] ':'')+(l.classList.contains('done')?'✓':'')+l.innerText.split('\\n')[0]).slice(2,9).join(' / ')")
    for when in (D(5,15,10), D(5,18,8)):
      await p.clock.set_fixed_time(when); await p.goto(U+'#/mine'); await p.wait_for_timeout(200)
      await p.click('.rowitem a >> nth=0'); await p.wait_for_timeout(300)
      await p.click('.stages.sess li a >> nth=2'); await p.wait_for_timeout(400)
      print(when.strftime('%H:%M'), await show())
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
