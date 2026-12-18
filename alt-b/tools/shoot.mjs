// Screenshots of alternative B at desktop and phone size, with page errors reported.
// Run from the repo root with a server on 8767: node alt-b/tools/shoot.mjs <outdir> [scenario...]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || '/tmp/altb';
const BASE = 'http://localhost:8767/alt-b/index.html';
const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const browser = await chromium.launch();
const errors = [];
async function page(size, query) {
  const ctx = await browser.newContext({ viewport: sizes[size], deviceScaleFactor: size === 'phone' ? 2 : 1, locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${size} ${query}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${size} ${query} console: ${m.text()}`); });
  await p.goto(`${BASE}?fast&${query}`);
  await p.waitForTimeout(400);
  return p;
}
const shots = {
  async sample(size) { const p = await page(size, 'sample'); await p.screenshot({ path: `${out}/${size}-sample.png` }); return p; },
  async start(size) { const p = await page(size, 'new'); await p.screenshot({ path: `${out}/${size}-start.png` }); return p; },
  async plan(size) {
    const p = await page(size, 'new');
    for (const id of ['fridge', 'week', 'mild', 'work']) { await p.click(`[data-id="${id}"]`); await p.waitForTimeout(80); }
    await p.locator('#quick [data-id^="eat:"]').first().click();
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/${size}-plan.png` });
    return p;
  },
  async check(size) {
    const p = await page(size, 'sample');
    await p.click('#skip'); await p.waitForTimeout(300);
    console.log('quick', size, (await p.$eval('#quick', (e) => e.getBoundingClientRect().y + ' ' + e.innerHTML.length)));
    await p.screenshot({ path: `${out}/${size}-check.png` });
    return p;
  },
  async debrief(size) {
    const p = await page(size, 'sample');
    let guard = 0;
    while (guard++ < 40) {
      const q = await p.$('#quick [data-id]');
      if (!q) { const s = await p.$('#skip:not([disabled])'); if (!s) break; await s.click(); await p.waitForTimeout(60); continue; }
      const ids = await p.$$eval('#quick [data-id]', (els) => els.map((e) => e.dataset.id));
      const pickId = ids.includes('open') ? 'open' : ids.includes('slow') ? 'slow' : ids.includes('50') ? '50' : ids.includes('done') ? 'done' : ids[0];
      if (pickId === 'yes' || pickId === 'no') break;
      await p.click(`#quick [data-id="${pickId}"]`); await p.waitForTimeout(60);
      if (pickId === 'open') break;
    }
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${size}-debrief.png` });
    return p;
  },
  async panel(size) {
    const p = await page(size, 'sample');
    if (size === 'phone') { await p.click('#planBtn'); await p.waitForTimeout(300); }
    await p.screenshot({ path: `${out}/${size}-panel.png` });
    return p;
  },
};
const which = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(shots);
for (const name of which) for (const size of Object.keys(sizes)) {
  const p = await shots[name](size);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (overflow) errors.push(`${size} ${name}: horizontal overflow`);
  await p.context().close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');
