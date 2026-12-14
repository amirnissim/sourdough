import asyncio, datetime, json
from playwright.async_api import async_playwright
U='http://localhost:8766/'
J=datetime.timezone(datetime.timedelta(hours=2))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); c=await b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Jerusalem', service_workers='block')
    p=await c.new_page(); await p.clock.install(time=datetime.datetime(2026,12,4,15,0,tzinfo=J))
    await p.goto(U); await p.evaluate("localStorage.setItem('sourdough:welcomed','true')")
    await p.goto(U+'#/newbake'); await p.click('a.btn >> text=אישור המתכון'); await p.click('button[data-act="makeDraft"]'); await p.click('button[data-act="startDraft"]'); await p.wait_for_timeout(300)
    out=await p.evaluate("""async()=>{const C=await import('/js/content.js');const a=JSON.parse(localStorage.getItem('sourdough:active'));
      return a.steps.map(s=>{const t=C.STEP_TEXT[s.type]||{};return {at:new Date(s.at).toLocaleString('he-IL',{weekday:'short',hour:'2-digit',minute:'2-digit'}),type:s.type,home:!!s.presence,dur:s.dur,until:s.until?Math.round((s.until-s.at)/60000):null,title:s.title,detail:s.detail||'',signs:t.signs||'',why:(t.why||'')}})}""")
    for s in out:
      print(f"\n## {s['at']} [{s['type']}{', home' if s['home'] else ''}] dur={s['dur']} wait={s['until']}\nTITLE: {s['title']}\nDETAIL: {s['detail']}\nSIGNS: {s['signs']}\nWHY: {s['why'][:200]}")
    await b.close()
asyncio.run(main())
