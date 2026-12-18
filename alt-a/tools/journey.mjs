// End-to-end walk through the main journey at phone size, with a fixed start clock.
// Fresh start → three questions → plan → every step (sim clock "to the next step", then "סיימתי"),
// answering the three checkpoints (one "not yet") → debrief → loaf 2 plan carries the one change.
// Usage: serve the repo root on :8766, then `node alt-a/tools/journey.mjs [shotdir]`.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
const p = await ctx.newPage();
await p.clock.install({ time: new Date('2026-12-17T19:00:00+02:00') });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('dialog', (d) => d.dismiss());
const log = (...a) => console.log(...a);
const seen = (sel) => p.waitForSelector(sel, { timeout: 3000 }).then(() => true, () => false);
const ok = (c, m) => { if (!c) { errs.push(m); log('FAIL', m); } else log('ok  ', m); };
await p.goto('http://localhost:8766/alt-a/');
await p.click('text=מתחילים');
await p.click('text=כן, נחה במקרר שבוע עד שבועיים');
await p.click('text=המשך');
await p.click('text=קריר');
await p.click('text=המשך');
await p.click('text=המשך');
ok(await seen('text=זו התוכנית'), 'plan preview shows');
await p.click('text=זו התוכנית');
ok(await seen('text=לפני שמתחילים'), 'waiting screen with the prep list');
let guard = 0, cps = 0, waited = false;
while (guard++ < 40) {
  if (await p.isVisible('text=איך יצא הלחם?')) break;
  if (await p.isVisible('.cooling')) { await p.click('[data-act=sim]'); await p.click('[data-act=clock-next]'); continue; }
  if (await p.isVisible('.checkpoint .choice')) {
    cps++;
    const q = await p.textContent('.checkpoint h2');
    if (q.includes('הבצק') && !waited) {
      await p.click('.checkpoint >> text=כמעט לא גדל');
      await p.click('[data-act=wait-apply]');
      waited = true;
      ok(await seen('text=מה השתנה'), 'a "not yet" is logged');
      continue;
    }
    const good = q.includes('המחמצת') ? 'הכפילה את נפחה' : q.includes('הבצק') ? 'גדל ורוטט' : 'מתוחה ושומרת על צורתה';
    await p.click(`.checkpoint >> text=${good}`);
  }
  if (await p.isVisible('[data-act=done]')) { await p.click('[data-act=done]'); continue; }
  if (await p.isVisible('[data-act=sim]')) { await p.click('[data-act=sim]'); await p.click('[data-act=clock-next]'); }
}
ok(cps >= 4, `checkpoints asked: ${cps}`);
ok(await seen('text=איך יצא הלחם?'), 'bake finished, debrief offered');
await p.click('a[href="#/debrief"]');
for (const t of ['שטוחה ומתפשטת', 'אחידה ואוורירית', 'בהיר']) await p.click(`text=${t}`);
ok(await seen('text=לככר חסר מתח'), 'diagnosis: weak shaping');
if (shots) await p.screenshot({ path: `${shots}/journey-debrief.png`, fullPage: true });
await p.click('[data-act=db-save]');
if (shots) await p.screenshot({ path: `${shots}/journey-after.png`, fullPage: true });
ok(await seen('text=לחם 2: עיצוב עם מתח'), 'next loaf is loaf 2');
ok(await seen('text=עיצוב שני מתוח יותר'), 'the one change is carried to loaf 2');
await p.click('text=תוכנית לככר הבאה');
await p.click('text=המשך');
ok(await seen('text=השינוי מהככר הקודמת'), 'loaf 2 plan shows the change');
await p.click('text=זו התוכנית');
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('coach-a.v1')));
ok(st.bakes.length === 2 && st.bakes[1].change?.key === 'tension', 'loaf 2 stored with the change');
if (shots) await p.screenshot({ path: `${shots}/journey-loaf2.png`, fullPage: true });
// The starter path: no starter → daily feedings → ready after two days of doubling.
const p2 = await ctx.newPage();
await p2.evaluate(() => localStorage.clear()).catch(() => {});
await p2.goto('http://localhost:8766/alt-a/');
await p2.evaluate(() => { localStorage.clear(); location.reload(); });
await p2.waitForSelector('text=מתחילים');
await p2.click('text=מתחילים');
await p2.click('text=עוד אין לי');
await p2.click('text=המשך');
await p2.click('[data-act=st-fed]');
const day = async (seen) => {
  await p2.click('[data-act=sim]'); await p2.click('[data-act=clock][data-mins="1440"]'); await p2.click('.sheet-back');
  await p2.click(`.checkpoint >> text=${seen}`);
  if (await p2.isVisible('[data-act=st-fed]')) await p2.click('[data-act=st-fed]');
};
await day('יש בועות'); await day('הכפילה את נפחה');
ok(!(await p2.isVisible('text="המחמצת מוכנה"')), 'one day of doubling is not enough');
await day('הכפילה את נפחה');
ok(await p2.waitForSelector('text="המחמצת מוכנה"', { timeout: 3000 }).then(() => true, () => false), 'starter ready after two days of doubling');
await b.close();
log(errs.length ? `${errs.length} problems: ${errs.join(' | ')}` : 'journey passed, no page errors');
process.exit(errs.length ? 1 : 0);
