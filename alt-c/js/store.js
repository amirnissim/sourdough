// State in localStorage, the simulated clock, and the sample data.
import { HOUR, MIN, risePct, targetRise, priorRate, lagHours } from './model.js';

const KEY = 'doughGauge.v1';

// The demo clock: the app's "now" is real time plus an offset, so it keeps moving on its own,
// and "+1 hour" adds to the offset. On first load the clock is set to today 15:10.
export function now(s) {
  return Date.now() + (s.offset || 0);
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.v === 1) return s;
    }
  } catch {}
  return sample();
}

export function save(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function reset() {
  localStorage.removeItem(KEY);
  return load();
}

// Simulated dough: the "true" height in the jar, which the picture in the measure sheet shows.
// It follows the same shape as the model, at a pace the model doesn't know (sim.pace).
export function simHeight(b, phase, t) {
  const p = b[phase];
  if (!p) return 0;
  const pace = (b.sim && b.sim[phase]) || 1;
  const x = (t - p.start) / HOUR - lagHours(phase, p.temp);
  const rise = Math.max(0, priorRate(phase, p.temp) * pace * x);
  // A starter peaks at about 2.2× and then falls back; dough keeps rising slowly past 120%.
  let r = rise;
  if (phase === 'starter') r = rise <= 120 ? rise : Math.max(60, 120 - (rise - 120) * 0.6);
  else if (rise > 120) r = 120 + (rise - 120) * 0.3;
  return +(p.h0 * (1 + r / 100)).toFixed(2);
}

function at(base, h, m) {
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function ms(phase, p, list) {
  return list.map(([t, h]) => ({ at: t, h, rise: risePct(p.h0, h), temp: p.temp }));
}

export function sample() {
  const real = Date.now();
  const today = new Date(real);
  const demoNow = at(today, 15, 10);
  const day = 24 * HOUR;

  // A finished bake a week ago: 21.5°, target 71%, stopped at 66%: dense. The next target goes up 10.
  const wk = demoNow - 7 * day;
  const past = {
    id: 'sample-1',
    sample: true,
    flour: 350,
    water: 70,
    phase: 'done',
    starter: { start: at(wk, 6, 0), temp: 21, h0: 3, ms: [], doneAt: at(wk, 12, 30), skipped: false },
    bulk: { start: at(wk, 13, 0), temp: 21.5, h0: 4, nudge: 0, target: targetRise(21.5, 0), ms: [], folds: [at(wk, 13, 30), at(wk, 14, 0), at(wk, 14, 30)], doneAt: at(wk, 18, 45) },
    shapeAt: at(wk, 19, 0),
    poke: { at: at(wk + day, 8, 0), choice: 'fast' },
    bakeAt: at(wk + day, 9, 30),
    result: { choice: 'under', at: at(wk + day, 12, 0) },
    nextNudge: 10,
  };
  past.starter.ms = ms('starter', past.starter, [[at(wk, 9, 0), 4.2], [at(wk, 12, 20), 6.1]]);
  past.bulk.ms = ms('bulk', past.bulk, [[at(wk, 15, 0), 4.6], [at(wk, 16, 30), 5.5], [at(wk, 18, 0), 6.3], [at(wk, 18, 40), 6.64]]);

  // Today's bake, in bulk: fed 05:30, peak 12:20, mixed 12:40 at 22°; two folds done; measured 13:40 and 14:40.
  const active = {
    id: 'sample-2',
    sample: true,
    flour: 350,
    water: 70,
    phase: 'bulk',
    starter: { start: at(today, 5, 30), temp: 21, h0: 3, ms: [], doneAt: at(today, 12, 20), skipped: false },
    bulk: { start: at(today, 12, 40), temp: 22, h0: 4, nudge: 10, target: targetRise(22, 10), ms: [], folds: [at(today, 13, 12), at(today, 13, 44), null], doneAt: null },
    // The simulated dough is 15% slower than the model's first guess: the kitchen is cooler than the thermometer said.
    sim: { starter: 1.25, bulk: 0.85 },
  };
  active.starter.ms = ms('starter', active.starter, [[at(today, 9, 0), 4.4], [at(today, 11, 0), 5.5], [at(today, 12, 15), 6.2]]);
  active.bulk.ms = ms('bulk', active.bulk, [[at(today, 13, 40), 4.05], [at(today, 14, 40), 4.55]]);

  return { v: 1, offset: demoNow - real, nudge: 10, active, history: [past] };
}

export function newBake(s, withStarter) {
  const t = now(s);
  return {
    id: 'b' + t,
    flour: 350,
    water: 70,
    phase: withStarter ? 'feed' : 'mix',
    starter: withStarter ? null : { skipped: true },
    bulk: null,
    sim: { starter: 0.9 + Math.random() * 0.3, bulk: 0.8 + Math.random() * 0.35 },
  };
}

export const MINUTE = MIN;
