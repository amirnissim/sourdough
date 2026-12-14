import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; J=datetime.timezone(datetime.timedelta(hours=2))
D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(); c=await br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)))
    await p.clock.install(time=D(7,15)); await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await p.click('button[data-act="newBake"] >> nth=0'); await p.wait_for_timeout(200)
    await p.click('a.btn >> text=אישור המתכון'); await p.wait_for_timeout(200)
    print('before:', await p.locator('.ovenfield b').inner_text())
    await p.click('.ovenfield'); await p.wait_for_timeout(300)
    print('sel:', await p.evaluate("[...document.querySelectorAll('.wi.sel')].map(x=>x.textContent)"))
    await p.screenshot(path='/home/claude/out/v6/20-picker.png')
    # turn the day wheel two down, hour to 09
    await p.evaluate("()=>{const w=document.querySelector('.wheel[data-wheel=day]'); w.scrollTop+=88; const h=document.querySelector('.wheel[data-wheel=h]'); h.scrollTop=9*44;}")
    await p.wait_for_timeout(300)
    print('sel2:', await p.evaluate("[...document.querySelectorAll('.wi.sel')].map(x=>x.textContent)"))
    await p.click('[data-act=pickOk]'); await p.wait_for_timeout(300)
    print('after:', await p.locator('.ovenfield b').inner_text(), '| sheet gone:', await p.locator('.sheet.picker').count()==0)
    await p.click('button[data-act="save"]'); await p.wait_for_timeout(300)
    # mark a first step, then edit its time
    bake=p.url
    first=await p.evaluate("JSON.parse(localStorage.getItem('sourdough:bakes'))[0].steps.find(s=>s.presence)")
    t0=datetime.datetime.fromtimestamp(first['at']/1000, J)
    await p.clock.set_fixed_time(t0+datetime.timedelta(minutes=3)); await p.goto(bake); await p.reload(); await p.wait_for_timeout(300)
    await p.click(f'.cbx[data-val="{first["id"]}"]'); await p.wait_for_timeout(200)
    await p.click(f'.stg[data-val="{first["id"]}"]'); await p.wait_for_timeout(200)
    await p.click('.srow .tm.edit'); await p.wait_for_timeout(300)
    print('mark sel:', await p.evaluate("[...document.querySelectorAll('.wi.sel')].map(x=>x.textContent)"))
    await p.screenshot(path='/home/claude/out/v6/21-markpicker.png')
    await p.evaluate("()=>{const m=document.querySelector('.wheel[data-wheel=m]'); m.scrollTop-=2*44;}"); await p.wait_for_timeout(250)
    await p.click('[data-act=pickOk]'); await p.wait_for_timeout(300)
    print('tag now:', await p.locator('.srow .tm.edit').inner_text(), '(was', t0.strftime('%H:%M'), '+3)')
    print('ERRORS:', errs or 'none'); await br.close()
asyncio.run(main())
