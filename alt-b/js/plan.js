// Scheduling for alternative B. Pure functions, no DOM, so node tests can run them.
// Written for this prototype on purpose: it does not import the live app's js/engine.js.
// All durations are rules of thumb for a medium loaf (350 g flour) and are labelled as estimates on screen.

export const MIN = 60 * 1000;
export const H = 60 * MIN;

// Kitchen warmth, as the baker answers it. peak: hours from the final feeding (1:2.5:2.5) to the starter's peak.
// bulk: from mixing to the end of bulk fermentation. rise: the target growth of the dough at the end of bulk, in %.
// Warmer dough needs less rise (about 30% at 27°, 75–100% at 21°; The Sourdough Journey).
export const KITCHENS = {
  cold: { temp: 19, peak: 7 * H, bulk: 7 * H, rise: [75, 100] },
  mild: { temp: 22, peak: 5 * H, bulk: 5.5 * H, rise: [50, 75] },
  warm: { temp: 26, peak: 4 * H, bulk: 4 * H, rise: [30, 50] },
};

export const FRIDGE = { min: 8 * H, planMin: 10 * H, ideal: 14 * H, max: 36 * H };
export const COOL = 2 * H; // from out of the oven to slicing
export const BAKE = 45 * MIN; // 20 covered + 25 uncovered
export const PREHEAT = 45 * MIN;
export const DOUGH_SPAN = 160 * MIN; // mixing to the end of the last fold
export const SHAPE_SPAN = 40 * MIN; // pre-shape, rest, shape, into the fridge
export const WAKE_GAP = 12 * H;
export const SLOW = 1.8; // a 1:5:5 final feeding peaks about 1.8 times later than 1:2.5:2.5

export const FLOUR = 350;
export const WATER_MIN = 68;
export const WATER_MAX = 76;

export function recipe(water = 70) {
  const w = Math.max(WATER_MIN, Math.min(WATER_MAX, water));
  const total = Math.round((FLOUR * w) / 100);
  return { water: w, bread: 300, whole: 50, flour: FLOUR, total, mixWater: total - 20, saltWater: 20, starter: 70, salt: 7 };
}

// Why the baker can't be in the kitchen at time t: 'night' (23:00–07:00) or 'work'
// (Sunday to Thursday, 08:00–18:00, when they said they work outside the home). null when free.
export function busy(t, away) {
  const d = new Date(t);
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 23 || h < 7) return 'night';
  if (away === 'work' && d.getDay() <= 4 && h >= 8 && h < 18) return 'work';
  return null;
}

export function free(a, b, away) {
  for (let t = a; t < b; t += 10 * MIN) if (busy(t, away)) return false;
  return !busy(b, away);
}

const roundUp = (t, step) => Math.ceil(t / step) * step;
const roundDown = (t, step) => Math.floor(t / step) * step;

// The first free 10-minute slot at or around `ideal`, searching offsets in the given order.
function slotNear(ideal, offsets, away) {
  for (const o of offsets) {
    const t = ideal + o;
    if (free(t, t + 10 * MIN, away)) return t;
  }
  return null;
}
const range = (from, to, step) => {
  const out = [];
  for (let v = from; step > 0 ? v <= to : v >= to; v += step) out.push(v);
  return out;
};
// Order offsets by distance from zero, so the closest slot wins.
const byDistance = (list) => list.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);

// Builds the times of one bake that ends with eating at `eat`.
// opts: { eat, kitchen, wakes (number of wake-up feedings), away, now, bulkDelta }
// Returns { ok: true, anchors, fridge, score } or { ok: false, why }.
export function planFor({ eat, kitchen = 'mild', wakes = 1, away = 'home', now = 0, bulkDelta = 0 }) {
  const k = KITCHENS[kitchen] || KITCHENS.mild;
  const bulk = k.bulk + bulkDelta;
  let best = null;
  let why = 'oven';
  // The oven: as close to eating as possible, but the loaf may also cool overnight (up to 14 hours).
  const latestOven = roundDown(eat - COOL - BAKE, 15 * MIN);
  for (let O = latestOven; O >= eat - 14 * H; O -= 15 * MIN) {
    if (!free(O - PREHEAT, O + BAKE, away)) continue;
    why = why === 'oven' ? 'dough' : why;
    const top = roundDown(O - FRIDGE.planMin - SHAPE_SPAN - bulk, 30 * MIN);
    for (let M = top; M >= O - FRIDGE.max - SHAPE_SPAN - bulk; M -= 30 * MIN) {
      const B = M + bulk;
      const fridge = O - (B + SHAPE_SPAN);
      if (!free(M, M + DOUGH_SPAN, away) || !free(B, B + SHAPE_SPAN, away)) continue;
      // The starter holds its peak for an hour or two, so the final feeding may come up to 2 hours early.
      let F = slotNear(M - k.peak, range(0, -2 * H, -30 * MIN), away);
      // Otherwise an overnight feeding at a higher ratio (1:5:5), which takes about 1.8 times as long to peak.
      const slow = F == null;
      if (slow) F = slotNear(Math.round((M - k.peak * SLOW) / (15 * MIN)) * 15 * MIN, byDistance(range(-90 * MIN, 90 * MIN, 30 * MIN)), away);
      if (F == null) continue;
      const wakeTimes = [];
      let prev = F;
      let ok = true;
      for (let i = 0; i < wakes; i++) {
        const w = slotNear(prev - WAKE_GAP, byDistance(range(-3 * H, 4 * H, 30 * MIN)), away);
        if (w == null) { ok = false; break; }
        wakeTimes.unshift(w);
        prev = w;
      }
      if (!ok) continue;
      const first = wakeTimes[0] ?? F;
      if (first < now) { why = 'soon'; continue; }
      // Score: a fridge near 14 hours, a loaf eaten fresh, and fewer hours of waiting overall.
      const score = Math.abs(fridge - FRIDGE.ideal) / H + (eat - O - COOL - BAKE) / H * 0.6 + (slow ? 1.5 : 0);
      if (!best || score < best.score) {
        best = { ok: true, score, fridge, anchors: { wakes: wakeTimes, F, M, B, O, eat, slow }, bulk };
      }
    }
    if (best && best.score < 1) break;
  }
  return best || { ok: false, why };
}

// Meal times offered when the baker picks when to eat.
export const MEALS = [
  { h: 8, m: 0 }, { h: 13, m: 0 }, { h: 19, m: 30 },
];

// Up to three suggested times to eat: the earliest, the first Friday or Saturday meal, and one more day.
export function suggestEat(profile, now, days = 10) {
  const found = [];
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  for (let d = 0; d <= days; d++) {
    for (const meal of MEALS) {
      const t = new Date(start);
      t.setDate(start.getDate() + d);
      t.setHours(meal.h, meal.m, 0, 0);
      if (t.getTime() <= now) continue;
      const p = planFor({ ...planOpts(profile), eat: t.getTime(), now });
      if (p.ok) found.push(t.getTime());
    }
  }
  if (!found.length) return [];
  const out = [found[0]];
  const weekend = found.find((t) => [5, 6].includes(new Date(t).getDay()) && !sameDay(t, found[0]));
  const other = found.find((t) => !sameDay(t, found[0]) && (!weekend || !sameDay(t, weekend)));
  if (other) out.push(other);
  if (weekend) out.push(weekend);
  return out.sort((a, b) => a - b);
}

export function sameDay(a, b) {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export function planOpts(profile) {
  return {
    kitchen: profile.kitchen || 'mild',
    wakes: wakeCount(profile) + (profile.extraWake || 0),
    away: profile.away || 'home',
    bulkDelta: (profile.bulkDelta || 0) * MIN, // stored in minutes
  };
}

// Wake-up feedings by how long the starter slept in the fridge.
export function wakeCount(profile) {
  if (profile.starter === 'counter') return 0;
  return { week: 1, twoweeks: 2, more: 2 }[profile.fridgeAge] ?? 1;
}

// The rise checkpoint: the baker's answer (in %) against the target for the kitchen.
export function judgeRise(kitchen, pct) {
  const [lo, hi] = (KITCHENS[kitchen] || KITCHENS.mild).rise;
  if (pct < lo) return { verdict: 'under', wait: pct <= 15 ? 90 * MIN : pct < lo - 20 ? 60 * MIN : 30 * MIN };
  if (pct > hi) return { verdict: 'over' };
  return { verdict: 'ready' };
}

// Moves step `idx` and the steps after it by `ms`. Delays before the fridge are absorbed by the fridge time;
// if the fridge would drop under 8 hours, the oven (and eating) move to the next free time after that.
// Returns { fridge, eatMoved } describing the consequence.
export function delay(bake, idx, ms, away) {
  const steps = bake.steps;
  const fridgeIdx = steps.findIndex((s) => s.id === 'shape');
  const ovenIdx = steps.findIndex((s) => s.stage === 'oven');
  const oldEat = bake.eat;
  const mixIdx = steps.findIndex((x) => x.id === 'mix');
  if (steps[idx].stage === 'dough' && idx > mixIdx) {
    // After mixing the dough ferments whatever the baker does: a late fold moves the folds, not the end of bulk.
    const riseAt = steps.find((x) => x.id === 'rise').at;
    for (let i = idx; i < steps.length && steps[i].stage === 'dough'; i++) {
      steps[i].at = Math.min(steps[i].at + ms, riseAt - 30 * MIN);
    }
    return { fridge: bake.fridge, eatMoved: 0, foldsOnly: true };
  }
  if (idx <= fridgeIdx) {
    for (let i = idx; i <= fridgeIdx; i++) steps[i].at += ms;
    const fridgeIn = steps[fridgeIdx].at + 10 * MIN;
    let O = steps.find((s) => s.id === 'bake').at;
    if (O - fridgeIn < FRIDGE.min) {
      let target = roundUp(fridgeIn + FRIDGE.min, 15 * MIN);
      while (!free(target - PREHEAT, target + BAKE, away)) target += 15 * MIN;
      shiftOven(bake, ovenIdx, target - O);
      O = target;
    }
    bake.fridge = O - fridgeIn;
  } else {
    let target = steps[idx].at + ms;
    shiftOven(bake, idx, target - steps[idx].at);
  }
  return { fridge: bake.fridge, eatMoved: bake.eat !== oldEat ? bake.eat - oldEat : 0 };
}

function shiftOven(bake, fromIdx, ms) {
  for (let i = fromIdx; i < bake.steps.length; i++) bake.steps[i].at += ms;
  bake.eat += ms;
}
