import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2)); OUT='/home/claude/out/rows/'
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(4,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    await p.click('button[data-act="remind"][data-val="no"]')
    async def look(t, name, route='#/welcome'):
      await p.clock.set_fixed_time(t); await p.goto(U+route); await p.reload(); await p.wait_for_timeout(300)
      lb=p.locator('#livebar')
      vis=await lb.is_visible()
      txt=(await lb.inner_text()).replace('\n',' ') if vis else '-'
      geo=await p.evaluate("()=>{const a=document.getElementById('livebar').getBoundingClientRect(),b=document.getElementById('tabbar').getBoundingClientRect();return [Math.round(a.bottom),Math.round(b.top),Math.round(a.height)]}")
      print(name, route, '|', txt, '| strip bottom/tab top/height', geo)
      await p.screenshot(path=OUT+f'strip-{name}.png')
    await look(D(4,22,0),'now')
    await look(D(4,23,20),'away1')
    await look(D(5,5,0),'away2')
    for r in ['#/guides','#/mine','#/newbake']:
      await look(D(4,23,20),'r'+r.replace('#/','').replace('/','-'),r)
    await p.goto(U+'#/mine'); await p.wait_for_timeout(200); await p.click('.bakerow'); await p.wait_for_timeout(300)
    print('own bake page strip visible:', await p.locator('#livebar').is_visible(), p.url.split('#')[1][:5])
    fab=await p.evaluate("()=>{const f=document.querySelector('.fab');return f?Math.round(f.getBoundingClientRect().bottom):null}")
    await p.goto(U+'#/mine'); await p.wait_for_timeout(300)
    print('fab bottom vs strip top:', await p.evaluate("()=>[Math.round(document.querySelector('.fab').getBoundingClientRect().bottom),Math.round(document.getElementById('livebar').getBoundingClientRect().top)]"))
    await p.screenshot(path=OUT+'strip-mine.png')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
