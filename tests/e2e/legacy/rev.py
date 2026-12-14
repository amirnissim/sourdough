import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'; OUT='/home/claude/out/rev/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch()
    c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', locale='he-IL', service_workers='block', device_scale_factor=1)
    p=await c.new_page()
    await p.clock.install(time=datetime.datetime(2026,12,4,13,14,tzinfo=datetime.timezone.utc))
    texts={}
    async def grab(name):
      await p.wait_for_timeout(300)
      await p.screenshot(path=OUT+name+'.png', full_page=True)
      texts[name]=await p.evaluate("document.body.innerText")
    await p.goto(U); await grab('00-welcome')
    await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/mine'); await grab('01-mine-empty')
    await p.goto(U+'#/newbake'); await grab('02-newbake-recipe')
    await p.click('a.btn >> text=אישור המתכון'); await grab('03-when')
    await p.click('button[data-act="makeDraft"]'); await grab('04-mine-draft')
    await p.click('a.btn >> text=לתוכנית ולהתחלה'); await grab('05-plan')
    await p.click('button[data-act="start"]'); await grab('06-bakemode')
    await p.click('a.exit'); await grab('07-mine-active')
    await p.evaluate("""()=>{const a=JSON.parse(localStorage.getItem('sourdough:active')); a.done=['wake1','final','autolyse','levain','fold1','fold2','fold3','check','divide','shape']; localStorage.setItem('sourdough:active',JSON.stringify(a));}""")
    await p.clock.set_fixed_time(datetime.datetime(2026,12,5,21,0,tzinfo=datetime.timezone.utc)); await p.reload(); await grab('08-mine-waiting')
    await p.click('button[data-act="finishBake"]'); await grab('09-mine-done')
    for r in ['guides','recipe','glossary','equipment','starter','care','technique','water','seasons','how','percent']:
      await p.goto(U+'#/'+r); await grab('1x-'+r)
    json.dump(texts,open(OUT+'texts.json','w'),ensure_ascii=False,indent=1)
    for k,v in texts.items(): print(k, len(v.split()), 'words', (await p.evaluate('0')) )
    await b.close()
asyncio.run(main())
