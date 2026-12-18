// Screenshots of alternative A at phone and desktop size, with a fixed clock.
// Usage: serve the repo root on :8766, then `node alt-a/tools/shots.mjs [outdir] [names...]`.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'alt-a/screenshots';
const only = process.argv.slice(3);
const BASE = 'http://localhost:8766/alt-a/';
const T0 = new Date('2026-12-17T19:00:00+02:00');
const sizes = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };

// Each scene: a name and the clicks that lead to it from a clean state.
const scenes = [
  ['01-welcome', async (p) => {}],
  ['02-q1-starter', async (p) => { await p.click('text=מתחילים'); }],
  ['03-q2-kitchen', async (p) => { await p.click('text=מתחילים'); await p.click('text=כן, נחה במקרר שבוע עד שבועיים'); await p.click('text=המשך'); }],
  ['04-q3-eat', async (p) => { await p.click('text=מתחילים'); await p.click('text=כן, נחה במקרר שבוע עד שבועיים'); await p.click('text=המשך'); await p.click('text=קריר'); await p.click('text=המשך'); }],
  ['05-plan', async (p) => { await p.click('text=מתחילים'); await p.click('text=כן, נחה במקרר שבוע עד שבועיים'); await p.click('text=המשך'); await p.click('text=קריר'); await p.click('text=המשך'); await p.click('text=המשך'); }],
  ['06-today-waiting', async (p) => { await p.click('text=מתחילים'); await p.click('text=כן, נחה במקרר שבוע עד שבועיים'); await p.click('text=המשך'); await p.click('text=קריר'); await p.click('text=המשך'); await p.click('text=המשך'); await p.click('text=זו התוכנית'); }],
  ['07-sample-checkpoint', async (p) => { await p.click('text=צפייה בדוגמה'); }],
  ['08-sample-not-yet', async (p) => { await p.click('text=צפייה בדוגמה'); await p.click('.checkpoint >> text=כמעט לא גדל'); }],
  ['09-sample-ready', async (p) => { await p.click('text=צפייה בדוגמה'); await p.click('.checkpoint >> text=גדל ורוטט'); }],
  ['10-debrief', async (p) => { await p.click('text=צפייה בדוגמה'); await p.evaluate(() => { location.hash = '#/debrief'; }); for (const t of ['שטוחה ומתפשטת', 'אחידה ואוורירית', 'חום עמוק']) await p.click(`text=${t}`); }],
  ['11-result-loaf1', async (p) => { await p.click('text=צפייה בדוגמה'); await p.evaluate(() => { location.hash = '#/result/sample-1'; }); }],
  ['12-starter', async (p) => { await p.click('text=מתחילים'); await p.click('text=עוד אין לי'); await p.click('text=המשך'); await p.click('text=האכלתי'); }],
];

const browser = await chromium.launch();
let errors = 0;
for (const [sz, opts] of Object.entries(sizes)) {
  for (const [name, go] of scenes) {
    if (only.length && !only.some((o) => name.includes(o))) continue;
    const ctx = await browser.newContext({ ...opts, locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
    const p = await ctx.newPage();
    await p.clock.install({ time: T0 });
    p.on('pageerror', (e) => { errors++; console.log(`[${sz} ${name}] page error: ${e.message}`); });
    p.on('console', (m) => { if (m.type() === 'error') console.log(`[${sz} ${name}] console: ${m.text()}`); });
    await p.goto(BASE);
    await p.waitForSelector('#app header');
    try { await go(p); } catch (e) { errors++; console.log(`[${sz} ${name}] step failed: ${e.message.split('\n')[0]}`); }
    await p.waitForTimeout(250);
    await p.addStyleTag({ content: '.top{position:static !important}' });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 0) console.log(`[${sz} ${name}] horizontal overflow ${over}px`);
    await p.screenshot({ path: `${out}/${sz}-${name}.png`, fullPage: true });
    await ctx.close();
  }
}
await browser.close();
console.log(errors ? `${errors} errors` : 'no page errors');
