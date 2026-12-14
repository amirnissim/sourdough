import asyncio
from playwright.async_api import async_playwright
U='http://localhost:8766/'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); p=await (await b.new_context(viewport={'width':390,'height':844}, service_workers='block')).new_page(); errs=[]
    p.on('pageerror', lambda e: errs.append(str(e)))
    for r in ['welcome','guides','glossary','equipment','starter','care','technique','water','seasons','how','percent','recipe','plan','newbake','when']:
      await p.goto(U+'#/'+r); await p.wait_for_timeout(150)
    await p.goto(U+'#/welcome'); print((await p.locator('#app').inner_text()).replace('\n',' | '))
    print('errors:', errs or 'none'); await b.close()
asyncio.run(main())
