import asyncio, datetime
from playwright.async_api import async_playwright
J=datetime.timezone(datetime.timedelta(hours=2))
OVER="""()=>{const out=[];document.querySelectorAll('.wtrack').forEach((t,ci)=>{const bs=[...t.querySelectorAll('.wb')].map(b=>b.getBoundingClientRect());const tr=t.getBoundingClientRect();bs.forEach((r,i)=>{if(r.bottom>tr.bottom+0.5||r.top<tr.top-0.5)out.push('col'+ci+' out');if(i&&r.top<bs[i-1].bottom-0.5)out.push('col'+ci+' overlap')})});return out}"""
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch()
    for name,vp in [('pixel10',{'width':412,'height':915}),('844',{'width':390,'height':844}),('667',{'width':375,'height':667})]:
      for hh in [9,11,15,20,23]:
        c=await br.new_context(viewport=vp, device_scale_factor=2, timezone_id='Asia/Jerusalem', service_workers='block'); p=await c.new_page(); errs=[]
        p.on('pageerror', lambda e: errs.append(str(e)))
        await p.clock.install(time=datetime.datetime(2026,12,6,hh,20,tzinfo=J))
        await p.goto('http://localhost:8766/#/welcome'); await p.wait_for_timeout(300)
        sh=await p.evaluate("document.documentElement.scrollHeight"); ov=await p.evaluate(OVER)
        link=await p.locator('.wlink').bounding_box(); tab=await p.locator('#tabbar').bounding_box()
        print(name,hh,'fits' if sh<=vp['height'] else f'SCROLL {sh}', '| gap link→tabs', round(tab['y']-link['y']-link['height']), '|', ov or 'no overlap', '|', await p.locator('.wcol .wh').all_inner_texts(), errs or '')
        if hh==11: await p.screenshot(path=f'/home/claude/out/rows/w2-{name}.png')
        await c.close()
    c=await br.new_context(viewport={'width':412,'height':915}, device_scale_factor=2, service_workers='block'); p=await c.new_page()
    await p.goto('http://localhost:8766/#/guides'); await p.wait_for_timeout(300)
    print('HELP:', [t.split('\n')[0] for t in await p.locator('.row.guide .title').all_inner_texts()][:3])
    await p.goto('http://localhost:8766/#/principles'); await p.wait_for_timeout(300); await p.screenshot(path='/home/claude/out/rows/principles-page.png', full_page=True)
    print('PRINCIPLES rows:', await p.locator('.card.list .row').count(), '| how has principles:', end=' ')
    await p.goto('http://localhost:8766/#/how'); await p.wait_for_timeout(300); print(await p.locator('.principles').count())
    await br.close()
asyncio.run(main())
