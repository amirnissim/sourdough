import asyncio, datetime
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/bake/'
J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); await p.clock.install(time=datetime.datetime(2026,12,4,15,0,tzinfo=J))
    await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/newbake'); await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="makeDraft"]'); await p.click('button[data-act="startDraft"]'); await p.wait_for_timeout(300)
    async def at(t, done_ids, name):
      await p.evaluate("ids=>{const a=JSON.parse(localStorage.getItem('sourdough:active'));a.done=ids;localStorage.setItem('sourdough:active',JSON.stringify(a));}", done_ids)
      await p.clock.set_fixed_time(t); await p.goto(U+'#/bake'); await p.reload(); await p.wait_for_timeout(300)
      await p.screenshot(path=OUT+name+'.png', full_page=True)
      print(name, '|', (await p.locator('.k').inner_text()).replace('\n',' | ')[:260])
    D=lambda d,h,m=0: datetime.datetime(2026,12,d,h,m,tzinfo=J)
    await at(D(4,22,3),['wake1'],'1-after-wake')          # pressed "הבא" after feeding at night
    await at(D(5,14,52),['wake1','final','autolyse','levain'],'2-fold1')
    await at(D(5,19,31),['wake1','final','autolyse','levain','fold1','fold2','fold3','check'],'3-divide')
    await at(D(6,8,1),['wake1','final','autolyse','levain','fold1','fold2','fold3','check','divide','shape','preheat'],'4-bake')
    await b.close()
asyncio.run(main())
