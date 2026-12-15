// Scheduling and recipe engine. Pure functions, no DOM, so it runs in the browser and in node tests.
// Words come from texts.js.
import { T, t as tx } from './texts.js';

export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;

export const DAY_NAMES = [0, 1, 2, 3, 4, 5, 6].map((i) => T[`days.${i}`]);

// Season settings (minutes). Single values are the middle of the ranges in the spec.
export const SEASONS = {
  winter: { autolyse: 60, firstFold: 50, foldGap: 50, checkAfter: 60, bulk: 330, levainPct: 0.25, levainRange: '20–30%' },
  summer: { autolyse: 50, firstFold: 30, foldGap: 40, checkAfter: 60, bulk: 210, levainPct: 0.20, levainRange: '15–20%' },
  // Between the two: a kitchen of 22°–25°.
  mild: { autolyse: 55, firstFold: 40, foldGap: 45, checkAfter: 60, bulk: 270, levainPct: 0.22, levainRange: '20–25%' },
};
// The kitchen's warmth, as the baker answers it: cool (winter), mild, warm (summer).
export const KITCHEN = ['winter', 'mild', 'summer'];

// Hours from feeding to peak, by ratio (1:r:r) and season.
export const RATIO_HOURS = {
  winter: { 1: 7, 2: 9, 4: 11, 8: 15 },
  summer: { 1: 3.5, 2: 5, 4: 7, 8: 9, 12: 11 },
  mild: { 1: 5, 2: 7, 4: 9, 8: 12 },
};

export const RATIO_RANGES = {
  winter: { 1: '6–8', 2: '8–10', 4: '10–12', 8: '14–16' },
  summer: { 1: '3–4', 2: '4–6', 4: '6–8', 8: '8–10', 12: '10–12' },
  mild: { 1: '4–6', 2: '6–8', 4: '8–10', 8: '11–13' },
};

export const FLOURS = {
  strong: { maxWater: 82, label: T['flour.strong'], whiteName: T['ing.whiteStrong'] },
  regular: { maxWater: 75, label: T['flour.regular'], whiteName: T['ing.whiteRegular'] },
};

// Water levels (% of flour). Beginners start at 70% and go up one level at a time.
export const WATER_LEVELS = [70, 72, 75, 78, 82];
export const WATER_START = 70;

export function waterFor(flour, level) {
  const max = (FLOURS[flour] || FLOURS.strong).maxWater;
  return Math.min(WATER_LEVELS.includes(level) ? level : WATER_START, max);
}

export function nextWaterLevel(flour, level) {
  const cur = waterFor(flour, level);
  const next = WATER_LEVELS.find((v) => v > cur);
  return next && next <= (FLOURS[flour] || FLOURS.strong).maxWater ? next : null;
}

export const WHOLE_SHARE = 500 / 1400; // 36%
export const FLOUR_PER_LOAF = 350;
// Loaf sizes: flour per loaf, the proofing basket it fits (round, cm), and the time without the
// lid (or after the steam) – the first 20 minutes are the same for every size.
export const SIZES = {
  small: { flour: 250, basket: 20, more: '10–15', moreMin: 10, extra: -10, each: '35–40' },
  medium: { flour: 350, basket: 22, more: '20–25', moreMin: 20, extra: 0, each: '45–50' },
  large: { flour: 500, basket: 25, more: '25–30', moreMin: 25, extra: 5, each: '50–55' },
};
export const sizeOf = (k) => SIZES[k] || SIZES.medium;
export const RESERVE = 100; // grams of starter that go back to the fridge

export const METHODS = {
  pot: { label: T['method.pot'], preheat: 45, bake: 45, reheat: 10 },
  tray: { label: T['method.tray'], preheat: 40, bake: 45, reheat: 5 },
  stone: { label: T['method.stone'], preheat: 50, bake: 45, reheat: 5 },
};

// The oven takes `together` loaves at a time: the rest wait in the fridge for their round, and the pot
// (or the oven) heats up again between rounds. Returns the rounds and the minutes from the first loaf
// in to the last one out.
export function ovenRounds({ loaves = 1, together = 1, method = 'pot', size = 'medium' } = {}) {
  const m = METHODS[method] || METHODS.pot;
  const per = m.bake + sizeOf(size).extra;
  const k = Math.max(1, Math.min(together || 1, loaves));
  const rounds = Math.ceil(loaves / k);
  return { rounds, together: k, per, total: rounds * per + (rounds - 1) * m.reheat };
}

export const STARTER_AGE = {
  week: { label: T['age.week'], feeds: 1 },
  twoWeeks: { label: T['age.twoWeeks'], feeds: 2 },
  more: { label: T['age.more'], feeds: 3 },
};

export const PRESETS = {
  work: { label: T['preset.work'], sleepStart: '23:00', sleepEnd: '07:00', work: true, workDays: [0, 1, 2, 3, 4], workStart: '08:30', workEnd: '17:00' },
  weekend: { label: T['preset.weekend'], sleepStart: '23:00', sleepEnd: '08:00', work: false, workDays: [0, 1, 2, 3, 4], workStart: '08:30', workEnd: '17:00' },
  home: { label: T['preset.home'], sleepStart: '23:00', sleepEnd: '07:00', work: false, workDays: [0, 1, 2, 3, 4], workStart: '08:30', workEnd: '17:00' },
};

// No questions about work or sleep: the planner assumes a quiet night and nothing else.
// The calendar shows the plan, and people judge the rest themselves.
export const QUIET_NIGHT = { sleepStart: '23:00', sleepEnd: '07:00', work: false, workDays: [], workStart: '08:30', workEnd: '17:00' };

export const FRIDGE_MIN = 6 * 60;
export const FRIDGE_PREFERRED = 12 * 60;

export function fridgeMax(wholeShare = WHOLE_SHARE) {
  if (wholeShare <= 0.2) return 24 * 60;
  if (wholeShare <= 0.4) return 20 * 60;
  return 18 * 60;
}

// Winter from November to April, summer from May to October.
export function defaultSeason(date = new Date()) {
  const m = date.getMonth();
  // November–March cool, April, May and October mild, June–September warm.
  if (m >= 5 && m <= 8) return 'summer';
  if (m === 3 || m === 4 || m === 9) return 'mild';
  return 'winter';
}

export function ratiosFor(season) {
  return Object.keys(RATIO_HOURS[season]).map(Number);
}

export function ratioLabel(r) {
  return `1:${r}:${r}`;
}

// ---------- Recipe ----------

// Friendly numbers for new bakers: amounts of 50 g and up go to the nearest 5 g (92 → 90),
// small amounts (salt) stay to the gram so they don't drift too far.
export function nice(x) {
  return x >= 50 ? Math.round(x / 5) * 5 : Math.round(x);
}
const round10 = (x) => Math.round(x / 10) * 10;

export function computeRecipe({ loaves = 2, flour = 'strong', season = 'winter', water: level = WATER_START, size = 'medium' } = {}) {
  const F = sizeOf(size).flour * loaves;
  const fl = FLOURS[flour] || FLOURS.strong;
  const lvl = waterFor(flour, level);
  const hydration = lvl === 82 ? 1150 / 1400 : lvl / 100; // 82% is the original recipe: 1150 g water per 1400 g flour
  const s = SEASONS[season] || SEASONS.winter;
  const g = nice;
  const white = g(F * (1 - WHOLE_SHARE));
  const whole = F - white;
  const water = g(F * hydration);
  const levain = g(F * s.levainPct);
  const salt = g(F * 30 / 1400);
  const olives = g(F * 100 / 1400);
  const pct = (x) => `${Math.round(x * 1000) / 10}%`.replace('.0%', '%');
  const rows = [
    { key: 'white', name: fl.whiteName, pct: pct(1 - WHOLE_SHARE), grams: white },
    { key: 'whole', name: T['ing.whole'], pct: pct(WHOLE_SHARE), grams: whole },
    { key: 'water', name: T['ing.water'], pct: pct(hydration), grams: water },
    { key: 'levain', name: T['ing.levain'], pct: pct(s.levainPct), grams: levain },
    { key: 'salt', name: T['ing.salt'], pct: '2.1%', grams: salt },
    { key: 'olives', name: T['ing.olives'], pct: '7%', grams: olives, optional: true },
  ];
  const total = white + whole + water + levain + salt;
  return { flourTotal: F, hydration, rows, white, whole, water, levain, salt, olives, total, perLoaf: round10(total / loaves), levainRange: s.levainRange, levainPct: s.levainPct };
}

// Final feeding: enough starter for the dough plus the reserve, at ratio 1:r:r.
export function finalFeed(levain, r) {
  const need = levain + RESERVE;
  const starter = nice(need / (1 + 2 * r));
  const part = nice(starter * r);
  return { starter, flour: part, water: part, total: starter + 2 * part, need };
}

// Wake-up feedings: keep a little, feed a bit more flour than water. Amounts aren't critical;
// we only make sure each one leaves enough for the next.
export function wakeFeeds(ratios, nextKeep) {
  const out = new Array(ratios.length);
  let required = nextKeep;
  for (let i = ratios.length - 1; i >= 0; i--) {
    const r = ratios[i];
    const keep = Math.max(20, Math.ceil(required / (1 + 1.85 * r) / 5) * 5);
    const flour = keep * r;
    const water = Math.round(keep * r * 0.85 / 5) * 5;
    out[i] = { keep, flour, water };
    required = keep;
  }
  return out;
}

// ---------- Schedule / availability ----------

function hm(str) {
  const [h, m] = str.split(':').map(Number);
  return h * 60 + m;
}

// Busy intervals [start, end] (ms) overlapping [from, to], built from the weekly routine.
export function busyIntervals(schedule, from, to) {
  const out = [];
  const day0 = new Date(from);
  day0.setHours(0, 0, 0, 0);
  for (let d = new Date(day0.getTime() - 24 * HOUR); d.getTime() <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const base = d.getTime();
    const at = (mins) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(mins / 60), mins % 60).getTime();
    // sleep: starts this evening, ends next morning
    const ss = hm(schedule.sleepStart), se = hm(schedule.sleepEnd);
    if (ss > se) out.push({ start: at(ss), end: at(se + 24 * 60), kind: 'sleep' });
    else out.push({ start: at(ss), end: at(se), kind: 'sleep' });
    if (schedule.work && schedule.workDays.includes(d.getDay())) {
      out.push({ start: at(hm(schedule.workStart)), end: at(hm(schedule.workEnd)), kind: 'work' });
    }
    void base;
  }
  return out.filter((b) => b.end > from && b.start < to);
}

function overlap(a0, a1, busy) {
  return busy.find((b) => a0 < b.end && a1 > b.start) || null;
}

// ---------- Plan building ----------

// Returns the ordered steps for a given choice. Times are ms timestamps.
export function buildSteps(opts, choice) {
  const s = SEASONS[opts.season];
  const method = METHODS[opts.method] || METHODS.pot;
  const recipe = computeRecipe(opts);
  const oven = opts.ovenTime.getTime();
  const fridgeIn = oven - choice.fridge * MIN;
  const divide = fridgeIn - 30 * MIN;
  const peak = divide - s.bulk * MIN;
  const autolyse = peak - s.autolyse * MIN;
  const finalAt = peak - RATIO_HOURS[opts.season][choice.finalRatio] * HOUR;
  const ff = finalFeed(recipe.levain, choice.finalRatio);
  const steps = [];
  const nWake = choice.wakeRatios.length;

  let t = finalAt;
  const wakeTimes = new Array(nWake);
  for (let i = nWake - 1; i >= 0; i--) {
    t -= RATIO_HOURS[opts.season][choice.wakeRatios[i]] * HOUR;
    wakeTimes[i] = t;
  }
  const wf = wakeFeeds(choice.wakeRatios, ff.starter);
  for (let i = 0; i < nWake; i++) {
    const r = choice.wakeRatios[i];
    steps.push({
      id: `wake${i + 1}`, type: 'wake', at: wakeTimes[i], dur: 10, presence: true,
      title: tx(i === 0 ? 'step.wakeFirst' : 'step.wakeN', { ratio: ratioLabel(r) }),
      detail: tx('step.wakeDetail', { keep: wf[i].keep, flour: wf[i].flour, water: wf[i].water, ratio: ratioLabel(r) }),
      ratio: r, hours: RATIO_RANGES[opts.season][r], amt: { keep: wf[i].keep, flour: wf[i].flour, water: wf[i].water },
    });
    const next = i + 1 < nWake ? wakeTimes[i + 1] : finalAt;
    steps.push({ id: `wakeWait${i + 1}`, type: 'wait', at: wakeTimes[i] + 10 * MIN, until: next, presence: false, title: T['step.wakeWait'] });
  }
  steps.push({
    id: 'final', type: 'final', at: finalAt, dur: 10, presence: true,
    title: tx('step.final', { ratio: ratioLabel(choice.finalRatio) }),
    detail: tx('step.finalDetail', { starter: ff.starter, flour: ff.flour, water: ff.water, total: ff.total, levain: recipe.levain, reserve: RESERVE }),
    ratio: choice.finalRatio, hours: RATIO_RANGES[opts.season][choice.finalRatio], amt: { starter: ff.starter, flour: ff.flour, water: ff.water },
  });
  steps.push({ id: 'finalWait', type: 'wait', at: finalAt + 10 * MIN, until: autolyse, presence: false, title: T['step.finalWait'] });
  steps.push({
    id: 'autolyse', type: 'autolyse', at: autolyse, dur: 15, presence: true,
    title: T['step.autolyse'],
    detail: tx('step.autolyseDetail', { water: recipe.water, white: recipe.white, whiteName: T[opts.flour === 'regular' ? 'step.whiteRegular' : 'step.whiteStrong'], whole: recipe.whole }),
    amt: { water: recipe.water, white: recipe.white, whole: recipe.whole, flour: opts.flour },
  });
  steps.push({
    id: 'levain', type: 'levain', at: peak, dur: 20, presence: true,
    title: T['step.levain'],
    detail: tx('step.levainDetail', { levain: recipe.levain, salt: recipe.salt, reserve: RESERVE }),
    amt: { levain: recipe.levain, salt: recipe.salt, reserve: RESERVE },
  });
  const f1 = peak + s.firstFold * MIN;
  const f2 = f1 + s.foldGap * MIN;
  const f3 = f2 + s.foldGap * MIN;
  steps.push({ id: 'fold1', type: 'fold', at: f1, dur: 5, tol: 15, presence: true, title: T['step.fold.1'], detail: tx('step.fold1Detail', { olives: recipe.olives }), amt: { olives: recipe.olives } });
  steps.push({ id: 'fold2', type: 'fold', at: f2, dur: 5, tol: 15, presence: true, title: T['step.fold.2'] });
  steps.push({ id: 'fold3', type: 'fold', at: f3, dur: 5, tol: 15, presence: true, title: T['step.fold.3'] });
  const check = f3 + s.checkAfter * MIN;
  steps.push({ id: 'check', type: 'check', at: check, dur: 5, tol: 30, presence: true, title: T['step.check'], detail: T['step.checkDetail'] });
  steps.push({ id: 'bulkWait', type: 'wait', at: check + 5 * MIN, until: divide, presence: false, title: T['step.bulkWait'] });
  steps.push({
    id: 'divide', type: 'divide', at: divide, dur: 15, presence: true, title: T['step.divide'],
    detail: tx(opts.loaves > 1 ? 'step.divideMany' : 'step.divideOne', { n: opts.loaves, weight: recipe.perLoaf }),
    amt: { n: opts.loaves, weight: recipe.perLoaf },
  });
  steps.push({ id: 'shape', type: 'shape', at: divide + 15 * MIN, dur: 15, presence: true, title: T['step.shape'], detail: T['step.shapeDetail'] });
  steps.push({ id: 'fridgeWait', type: 'wait', at: fridgeIn, fridgeMin: FRIDGE_MIN, until: oven - method.preheat * MIN, presence: false, title: tx('step.fridgeWait', { hours: fmtHours(choice.fridge) }) });
  steps.push({ id: 'preheat', type: 'preheat', at: oven - method.preheat * MIN, dur: 5, presence: true, title: T['step.preheat'], detail: preheatDetail(opts.method), amt: { method: opts.method } });
  const ov = ovenRounds({ loaves: opts.loaves, together: opts.together, method: opts.method, size: opts.size });
  steps.push({ id: 'bake', type: 'bake', at: oven, dur: ov.total, presence: true, title: T['step.bake'], detail: bakeDetail(opts.method, opts.loaves, opts.size), amt: { method: opts.method, n: opts.loaves, size: opts.size || 'medium', rounds: ov.rounds, together: ov.together } });
  const out = oven + ov.total * MIN;
  steps.push({ id: 'eat', type: 'eat', at: out + 120 * MIN, presence: false, title: T['step.eat'], detail: T['step.eatDetail'] });
  return steps;
}

export function preheatDetail(method) {
  if (method === 'tray') return T['step.preheatTray'];
  if (method === 'stone') return T['step.preheatStone'];
  return T['step.preheatPot'];
}

export function bakeDetail(method, loaves, size) {
  const more = sizeOf(size).more;
  if (method === 'tray') return tx('step.bakeTray', { more });
  if (method === 'stone') return tx('step.bakeStone', { more });
  return loaves > 1 ? `${tx('step.bakePot', { more })} ${tx('step.bakePotMore', { each: sizeOf(size).each })}` : tx('step.bakePot', { more });
}

export function fmtHours(mins) {
  const h = mins / 60;
  return tx('time.hours', { n: Number.isInteger(h) ? h : h.toFixed(1).replace('.0', '') });
}

// Checks presence steps against the routine. Folds and the check may slide within their tolerance.
export function evaluate(steps, schedule, now = Date.now()) {
  const from = Math.min(...steps.map((s) => s.at)) - HOUR;
  const to = Math.max(...steps.map((s) => s.at)) + 2 * HOUR;
  const busy = busyIntervals(schedule, from, to);
  const conflicts = [];
  const out = steps.map((st) => {
    if (!st.presence) return { ...st };
    const len = (st.dur || 5) * MIN;
    const hit = overlap(st.at, st.at + len, busy);
    if (!hit) return { ...st };
    if (st.tol) {
      for (let d = 5; d <= st.tol; d += 5) {
        for (const sign of [-1, 1]) {
          const t = st.at + sign * d * MIN;
          if (!overlap(t, t + len, busy)) return { ...st, at: t, nudged: sign * d };
        }
      }
    }
    conflicts.push({ id: st.id, kind: hit.kind });
    return { ...st, conflict: hit.kind };
  });
  const start = Math.min(...out.map((s) => s.at));
  return { steps: out, conflicts, tooSoon: start < now, start };
}

function wakeRatiosFor(opts, finalAt, schedule, now) {
  // Greedy, backwards: for each wake-up feeding pick a ratio whose feeding time is free.
  const n = (STARTER_AGE[opts.starterAge] || STARTER_AGE.week).feeds;
  const prefs = opts.season === 'summer' ? [2, 4, 1, 8, 12] : [2, 4, 1, 8];
  const busy = busyIntervals(schedule, finalAt - 7 * 24 * HOUR, finalAt + HOUR);
  const ratios = new Array(n);
  let t = finalAt;
  const H = RATIO_HOURS[opts.season];
  for (let i = n - 1; i >= 0; i--) {
    // free and in the future; else just in the future; else the fastest ratio
    // leave room for the earlier feedings at the fastest ratio
    const minAt = now + i * H[1] * HOUR;
    const free = prefs.find((r) => { const at = t - H[r] * HOUR; return at >= minAt && !overlap(at, at + 10 * MIN, busy); });
    const future = prefs.find((r) => t - H[r] * HOUR >= minAt);
    const pick = free ?? future ?? 1;
    ratios[i] = pick;
    t -= H[pick] * HOUR;
  }
  return ratios;
}

function finalAtFor(opts, fridge, finalRatio) {
  const s = SEASONS[opts.season];
  const oven = opts.ovenTime.getTime();
  const peak = oven - fridge * MIN - 30 * MIN - s.bulk * MIN;
  return peak - RATIO_HOURS[opts.season][finalRatio] * HOUR;
}

export function makeChoice(opts, fridge, finalRatio, now) {
  const fAt = finalAtFor(opts, fridge, finalRatio);
  return { fridge, finalRatio, wakeRatios: wakeRatiosFor(opts, fAt, opts.schedule, now) };
}

function score(ev, choice) {
  const ratioIdx = [1, 2, 4, 8, 12].indexOf(choice.finalRatio);
  return (ev.tooSoon ? 1e6 : 0) + ev.conflicts.length * 1000 + Math.abs(choice.fridge - FRIDGE_PREFERRED) / 30 + ratioIdx * 4;
}

// Main entry. Returns the plan for the user's current choice, plus a better alternative if one exists.
export function plan(opts, override = {}, now = Date.now()) {
  const max = fridgeMax();
  const clampF = (m) => Math.max(FRIDGE_MIN, Math.min(max, m));
  const fridge = clampF(override.fridge ?? FRIDGE_PREFERRED);
  const finalRatio = ratiosFor(opts.season).includes(override.finalRatio) ? override.finalRatio : 1;
  let choice = makeChoice(opts, fridge, finalRatio, now);
  let current = evaluate(buildSteps(opts, choice), opts.schedule, now);
  // No fridge chosen and the plan would start in the past: shorten the fridge time until it fits.
  if (current.tooSoon && override.fridge == null) {
    for (let f = fridge - 30; f >= FRIDGE_MIN; f -= 30) {
      const c = makeChoice(opts, f, finalRatio, now);
      const ev = evaluate(buildSteps(opts, c), opts.schedule, now);
      if (!ev.tooSoon) { choice = c; current = ev; break; }
    }
  }
  const result = { choice, ...current, fridgeMin: FRIDGE_MIN, fridgeMax: max, alternative: null };

  if (current.conflicts.length || current.tooSoon) {
    let best = null;
    for (const r of ratiosFor(opts.season)) {
      for (let f = FRIDGE_MIN; f <= max; f += 30) {
        const c = makeChoice(opts, f, r, now);
        const ev = evaluate(buildSteps(opts, c), opts.schedule, now);
        const sc = score(ev, c);
        if (!best || sc < best.sc) best = { sc, choice: c, ev };
      }
    }
    const curScore = score(current, choice);
    if (best && best.sc < curScore && (best.ev.conflicts.length < current.conflicts.length || (current.tooSoon && !best.ev.tooSoon))) {
      result.alternative = { choice: best.choice, conflicts: best.ev.conflicts.length, tooSoon: best.ev.tooSoon };
    }
  }
  if (current.tooSoon) result.earliest = earliestOven(opts, now);
  return result;
}

// Earliest oven time (rounded to the next half hour) for which the plan starts after now, ignoring the routine.
export function earliestOven(opts, now = Date.now()) {
  const s = SEASONS[opts.season];
  const n = (STARTER_AGE[opts.starterAge] || STARTER_AGE.week).feeds;
  const fastest = Math.min(...Object.values(RATIO_HOURS[opts.season]));
  const total = n * fastest * 60 + fastest * 60 + s.bulk + 30 + FRIDGE_MIN + 10;
  const t = new Date(now + total * MIN);
  t.setMinutes(t.getMinutes() <= 30 ? 30 : 60, 0, 0);
  return t;
}

// ---------- Formatting ----------

export function fmtTime(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtDay(ms, now = Date.now()) {
  const d = new Date(ms);
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const that = new Date(d); that.setHours(0, 0, 0, 0);
  const diff = Math.round((that - today) / (24 * HOUR));
  const date = `${d.getDate()}.${d.getMonth() + 1}`;
  const name = DAY_NAMES[d.getDay()];
  if (diff === 0) return tx('days.todayFull', { name, date });
  if (diff === 1) return tx('days.tomorrowFull', { name, date });
  // Within a week either way the day's name is enough; a date only further out.
  if (Math.abs(diff) < 7) return name;
  return `${name} ${date}`;
}

export function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// ---------- Status and calendar helpers ----------

// The five stages shown on the status screen.
export const STAGES = ['starter', 'dough', 'rise', 'fridge', 'oven'];
const STAGE_OF = { wake: 0, final: 0, autolyse: 1, levain: 1, fold: 1, check: 1, divide: 2, shape: 2, preheat: 4, bake: 4, eat: 4 };
export function stageOf(step) {
  if (step.type !== 'wait') return STAGE_OF[step.type] ?? 0;
  if (step.id.startsWith('wake') || step.id.startsWith('final')) return 0;
  if (step.id.startsWith('bulk')) return 2;
  return 3; // fridgeWait
}

// Where the bake stands at a moment: the next step that needs you, and the stage now.
export function progress(steps, done = [], now = Date.now()) {
  const todo = steps.filter((s) => (s.presence || s.type === 'eat') && !done.includes(s.id));
  const next = todo[0] || null;
  const waiting = next ? steps.find((s) => s.type === 'wait' && s.at <= now && now < s.until && s.until <= next.at + MIN) : null;
  const ref = waiting || next;
  return { next, waiting, stage: ref ? stageOf(ref) : STAGES.length, finished: !next };
}

// Steps that need you, merged into blocks of time at home (steps less than an hour apart join).
export function homeBlocks(steps, gap = 60) {
  const blocks = [];
  for (const s of steps) {
    if (!s.presence) continue;
    const end = s.at + (s.dur || 5) * MIN;
    const last = blocks[blocks.length - 1];
    if (last && s.at - last.end <= gap * MIN && stageOf(s) === last.stage) {
      last.end = Math.max(last.end, end);
      last.steps.push(s);
    } else {
      blocks.push({ start: s.at, end, stage: stageOf(s), steps: [s] });
    }
  }
  return blocks;
}

// A first oven time to offer: the earliest that keeps every step out of the night.
export function suggestOven(opts, now = Date.now()) {
  const hours = [8, 9, 10, 12, 14, 16, 18, 19, 20];
  const today = new Date(now);
  for (let d = 0; d < 14; d++) {
    for (const h of hours) {
      const t = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d, h, 0);
      if (t.getTime() <= now) continue;
      const o = { ...opts, ovenTime: t };
      const ev = evaluate(buildSteps(o, makeChoice(o, FRIDGE_PREFERRED, 1, now)), o.schedule, now);
      if (!ev.tooSoon && !ev.conflicts.length) return t;
    }
  }
  return earliestOven(opts, now);
}
