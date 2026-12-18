// The coach: lessons, plans built on the live app's engine, checkpoints that move the plan,
// and the debrief that picks the one change for the next loaf. Pure functions, no DOM,
// so they run in node tests too.
import * as E from '../../js/engine.js';
import { W, w } from './words.js';

const { MIN, HOUR } = E;

// ---------- The path of loaves ----------
// Each loaf is a lesson with one skill to focus on. The focus steps get a highlighted tip.
export const LESSONS = [
  { n: 1, key: 'dough', focus: ['check', 'divide'] },
  { n: 2, key: 'shape', focus: ['divide', 'shape'] },
  { n: 3, key: 'starter', focus: ['final', 'levain'] },
  { n: 4, key: 'water', focus: ['autolyse', 'fold'] },
  { n: 5, key: 'score', focus: ['preheat', 'bake'] },
].map((l) => ({ ...l, title: W[`lesson.${l.key}.title`], skill: W[`lesson.${l.key}.skill`], tip: W[`lesson.${l.key}.tip`] }));
export const lessonOf = (n) => LESSONS[Math.min(n, LESSONS.length) - 1];

// ---------- The one change ----------
// What the debrief can change in the next plan. Each has one adjustment and one step it shows on.
export const CHANGES = {
  bulkLonger: { adj: { bulk: 60 }, step: 'divide' },
  bulkShorter: { adj: { bulk: -45 }, step: 'divide' },
  tension: { adj: {}, step: 'shape' },
  score: { adj: {}, step: 'bake' },
  bakeLonger: { adj: { bakeMore: 10 }, step: 'bake' },
  bakeCooler: { adj: {}, step: 'bake' },
  starterSlower: { adj: { finalRatio: 2 }, step: 'final' },
  waterUp: { adj: { waterUp: true }, step: 'autolyse' },
};
Object.entries(CHANGES).forEach(([k, c]) => { c.key = k; c.title = W[`change.${k}.title`]; c.tip = W[`change.${k}.tip`]; });

// ---------- Checkpoints ----------
// Three moments where the dough (or the starter), not the clock, decides. Each answer either says
// "go on", or "not yet" (the plan waits, and the fridge absorbs the delay).
export const CHECKPOINTS = {
  levain: { key: 'peak', options: ['under', 'peak', 'past'], ok: 'peak', wait: 'under' },
  divide: { key: 'bulk', options: ['under', 'ready', 'over'], ok: 'ready', wait: 'under' },
  shape: { key: 'shape', options: ['slack', 'taut', 'torn'], ok: 'taut', wait: 'slack' },
};
export const checkpointFor = (stepId) => CHECKPOINTS[stepId] || null;

// ---------- Plans ----------
export const PROFILE_DEFAULT = { season: E.defaultSeason(), age: 'twoWeeks', flour: 'strong', method: 'pot' };

function baseOpts(profile, water) {
  return {
    season: profile.season, starterAge: profile.age, flour: profile.flour, method: profile.method || 'pot',
    loaves: 1, together: 1, size: 'medium', water, schedule: E.QUIET_NIGHT,
  };
}

// Water level for loaf n: 70% to start, one level up from lesson 4 or after a "waterUp" change.
export function waterFor(profile, n, change) {
  let lvl = E.WATER_START;
  if (n >= 4) lvl = E.nextWaterLevel(profile.flour, lvl) || lvl;
  if (change?.key === 'waterUp') lvl = E.nextWaterLevel(profile.flour, lvl) || lvl;
  return lvl;
}

// Minutes from the oven going in to eating: the bake, plus two hours to cool.
export function eatOffset(adj = {}) {
  const ov = E.ovenRounds({ loaves: 1, together: 1, method: 'pot', size: 'medium' });
  return (ov.total + (adj.bakeMore || 0) + 120) * MIN;
}

// Shift the step `fromId` and everything after it by `mins`, up to the fridge. The fridge absorbs the
// delay while it can (never under E.FRIDGE_MIN); past that, the oven and eating move too.
// Returns { steps, absorbed, moved } with `moved` the minutes the oven moved.
export function shiftFrom(steps, fromId, mins) {
  const out = steps.map((s) => ({ ...s }));
  const i = out.findIndex((s) => s.id === fromId);
  if (i < 0 || !mins) return { steps: out, absorbed: 0, moved: 0 };
  const fwI = out.findIndex((s) => s.id === 'fridgeWait');
  const d = mins * MIN;
  const oldAt = out[i].at;
  // The wait that ends at this step ends later (or earlier) too.
  out.forEach((s) => { if (s.type === 'wait' && s.until === oldAt) s.until += d; });
  if (fwI < 0 || i > fwI) {
    for (let j = i; j < out.length; j++) { out[j].at += d; if (out[j].until) out[j].until += d; }
    return { steps: out, absorbed: 0, moved: mins };
  }
  for (let j = i; j < fwI; j++) { out[j].at += d; if (out[j].until && out[j].type !== 'wait') out[j].until += d; }
  const fw = out[fwI];
  fw.at += d;
  let moved = 0;
  const len = (fw.until - fw.at) / MIN;
  if (len < E.FRIDGE_MIN) {
    moved = E.FRIDGE_MIN - len;
    fw.until += moved * MIN;
    for (let j = fwI + 1; j < out.length; j++) { out[j].at += moved * MIN; if (out[j].until) out[j].until += moved * MIN; }
  }
  fw.title = fridgeTitle(fw);
  return { steps: out, absorbed: mins - moved, moved };
}

const fridgeTitle = (fw) => w('plan.fridgeHours', { n: Math.round((fw.until - fw.at) / HOUR) });

// A length of time in words: "40 דקות", "שעה ו־20 דקות", "שעתיים", "3 שעות".
export function dur(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(m / 60), r = m % 60;
  const hs = h === 1 ? w('time.oneHour') : h === 2 ? w('time.twoHours') : w('time.hoursShort', { n: h });
  const ms_ = r === 1 ? w('time.oneMinute') : w('time.minutes', { n: r });
  if (!h) return ms_;
  if (!r) return hs;
  return w('time.hoursAndMinutes', { h: hs, m: r });
}

// The plan for loaf n, eating at `eatAt`, with the change the last debrief chose (or none).
export function makePlan(profile, n, change, eatAt, now = Date.now()) {
  const adj = { ...(change?.adj || {}) };
  const water = waterFor(profile, n, change);
  const ovenAt = eatAt - eatOffset(adj);
  const opts = { ...baseOpts(profile, water), ovenTime: new Date(ovenAt) };
  let res = E.plan(opts, { finalRatio: adj.finalRatio }, now);
  // A step in the night: take the engine's better arrangement (another fridge time or feeding ratio).
  if (res.conflicts.length && res.alternative && !res.alternative.tooSoon) {
    const c = res.alternative.choice;
    res = E.plan(opts, { fridge: c.fridge, finalRatio: adj.finalRatio ?? c.finalRatio }, now);
  }
  let steps = res.steps;
  if (adj.bulk) steps = shiftFrom(steps, 'divide', adj.bulk).steps;
  if (adj.bakeMore) {
    steps = steps.map((s) => (s.id === 'bake' ? { ...s, dur: s.dur + adj.bakeMore } : s.id === 'eat' ? { ...s, at: s.at + adj.bakeMore * MIN } : s));
  }
  const fw = steps.find((s) => s.id === 'fridgeWait');
  if (fw) fw.title = fridgeTitle(fw);
  return { steps, water, opts, tooSoon: steps[0].at < now, recipe: E.computeRecipe({ ...opts }) };
}

// Times to offer for eating: the earliest with every step out of the night, then lunch and dinner
// over the next days. Eating on the half hour.
export function eatChoices(profile, n, change, now = Date.now(), count = 4) {
  const out = [];
  const base = new Date(now);
  const hours = [[19, 0], [13, 0], [10, 0], [20, 0], [12, 0], [14, 0]];
  for (let d = 0; d < 8 && out.length < count; d++) {
    for (const [h, m] of hours) {
      const t = new Date(base.getFullYear(), base.getMonth(), base.getDate() + d, h, m).getTime();
      if (t <= now) continue;
      const p = makePlan(profile, n, change, t, now);
      if (p.tooSoon) continue;
      if (nightSteps(p.steps).length) continue;
      out.push(t);
      break; // one time a day
    }
  }
  return out.sort((a, b) => a - b);
}

// Presence steps between 23:00 and 07:00.
export function nightSteps(steps) {
  return steps.filter((s) => s.presence && s.type !== 'eat' && (() => { const h = new Date(s.at).getHours(); return h >= 23 || h < 7; })());
}

// ---------- Stages, for the plan view ----------
// The five stages the baker knows: רענון, האכלה, בצק, עיצוב, תנור.
export const STAGE_ORDER = ['wake', 'final', 'dough', 'shape', 'oven'];
export function stageKey(step) {
  if (step.id.startsWith('wake')) return 'wake';
  if (step.id.startsWith('final')) return 'final';
  if (['autolyse', 'levain', 'fold', 'check'].includes(step.type) || step.id === 'bulkWait') return 'dough';
  if (['divide', 'shape'].includes(step.type) || step.id === 'fridgeWait') return 'shape';
  return 'oven';
}
export const FLEX = { wake: true, final: true, dough: false, shape: false, oven: true };

export function stages(steps) {
  const map = new Map();
  for (const s of steps) {
    const k = stageKey(s);
    if (!map.has(k)) map.set(k, { key: k, steps: [], start: Infinity, end: -Infinity, home: 0 });
    const g = map.get(k);
    g.steps.push(s);
    if (s.presence) { g.start = Math.min(g.start, s.at); g.end = Math.max(g.end, s.at + (s.dur || 5) * MIN); g.home++; }
  }
  return STAGE_ORDER.filter((k) => map.has(k)).map((k) => map.get(k));
}

// ---------- Where a bake stands ----------
export const isTask = (s) => s.presence;
// The next step to do, whether it's due, the wait we're in, and how long the baker is free.
export function standing(bake, now) {
  const tasks = bake.steps.filter(isTask);
  const next = tasks.find((s) => !bake.done[s.id]) || null;
  const eat = bake.steps.find((s) => s.type === 'eat');
  if (!next) return { phase: now < eat.at ? 'cooling' : 'eat', next: null, eat };
  const due = now >= next.at - 10 * MIN;
  const late = Math.max(0, Math.round((now - next.at) / MIN));
  const waiting = bake.steps.find((s) => s.type === 'wait' && s.at <= now && now < s.until) || null;
  const doneCount = tasks.filter((s) => bake.done[s.id]).length;
  return { phase: due ? 'now' : 'wait', next, waiting, late, freeFor: Math.max(0, next.at - now), eat, doneCount, total: tasks.length };
}

// ---------- Debrief ----------
export const DEBRIEF = {
  shape: ['tall', 'flat', 'burst'],
  crumb: ['tight', 'even', 'tunnel'],
  crust: ['pale', 'golden', 'dark'],
};

// From what the baker saw (and what they answered at the checkpoints), the likely cause and the
// one change for the next loaf. Rules of thumb, not a diagnosis; the screen says so.
export function diagnose(answers, checks = {}) {
  const { shape, crumb, crust } = answers;
  const bulk = checks.bulk?.answer;
  const peak = checks.peak?.answer;
  const shaped = checks.shape?.answer;
  let cause;
  if (crumb === 'tight' || crumb === 'tunnel') cause = bulk === 'over' ? 'over' : 'under';
  else if (shape === 'flat') cause = bulk === 'over' ? 'over' : 'weak';
  else if (shape === 'burst') cause = 'burst';
  else if (crust === 'pale') cause = 'pale';
  else if (crust === 'dark') cause = 'dark';
  else cause = 'good';
  const CHANGE_OF = { under: 'bulkLonger', over: 'bulkShorter', weak: 'tension', burst: 'score', pale: 'bakeLonger', dark: 'bakeCooler', good: 'waterUp' };
  let change = CHANGE_OF[cause];
  // A starter that was past its peak explains a weak rise better than the bulk does.
  if (cause === 'under' && peak === 'past') change = 'starterSlower';
  const notes = [];
  if (peak === 'under' || peak === 'past') notes.push(`peak.${peak}`);
  if (shaped === 'slack' && cause !== 'weak') notes.push('shape.slack');
  return { cause, change, notes };
}

// ---------- Sample data (labelled on screen) ----------
// One finished loaf with its debrief, and loaf 2 in progress, standing at the end of bulk.
export function sampleState(now = Date.now()) {
  const profile = { ...PROFILE_DEFAULT, season: 'winter', age: 'twoWeeks' };
  const shiftAll = (steps, d) => steps.map((s) => ({ ...s, at: s.at + d, ...(s.until ? { until: s.until + d } : {}) }));
  // Loaf 1: eaten six days ago at 13:00.
  const day = new Date(now);
  const eat1 = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 6, 13, 0).getTime();
  const p1 = makePlan(profile, 1, null, eat1, eat1 - 4 * 24 * HOUR);
  const done1 = Object.fromEntries(p1.steps.filter(isTask).map((s) => [s.id, s.at + 3 * MIN]));
  const checks1 = {
    peak: { answer: 'peak', at: p1.steps.find((s) => s.id === 'levain').at },
    bulk: { answer: 'ready', at: p1.steps.find((s) => s.id === 'divide').at },
    shape: { answer: 'taut', at: p1.steps.find((s) => s.id === 'shape').at },
  };
  const answers1 = { shape: 'flat', crumb: 'tight', crust: 'golden' };
  const dx1 = diagnose(answers1, checks1);
  const bake1 = {
    id: 'sample-1', n: 1, sample: true, profile, water: p1.water, change: null, eatAt: eat1, steps: p1.steps, done: done1, checks: checks1,
    log: [], debrief: { ...answers1, ...dx1, at: eat1 + 3 * HOUR }, status: 'done', createdAt: eat1 - 3 * 24 * HOUR,
  };
  // Loaf 2: with the change from loaf 1 (a longer bulk). Built for tomorrow, then slid so that the
  // end-of-bulk check is due five minutes ago.
  const change = CHANGES[dx1.change];
  const eat2 = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 13, 0).getTime();
  let steps = makePlan(profile, 2, change, eat2, now - 3 * 24 * HOUR).steps;
  const divAt = steps.find((s) => s.id === 'divide').at;
  steps = shiftAll(steps, now - 5 * MIN - divAt);
  // The starter wasn't at its peak: the baker waited 30 minutes, and the fridge took the delay.
  const levainAt = steps.find((s) => s.id === 'levain').at;
  const done2 = {};
  for (const s of steps.filter(isTask)) { if (s.at < levainAt) done2[s.id] = s.at + 4 * MIN; }
  const r = shiftFrom(steps, 'levain', 30);
  // Keep "now" at the end-of-bulk check: slide the whole bake back by the 30 minutes.
  steps = shiftAll(r.steps, -30 * MIN);
  for (const s of steps.filter(isTask)) { if (s.at < now - 10 * MIN && !done2[s.id]) done2[s.id] = s.at + 5 * MIN; }
  // Sliding the bake put the oven at an odd hour: the fridge ends at 08:30 the next morning instead.
  const fw = steps.find((s) => s.id === 'fridgeWait');
  const morning = new Date(fw.at); morning.setDate(morning.getDate() + 1); morning.setHours(8, 30, 0, 0);
  const len = (morning.getTime() - fw.at) / MIN;
  if (len >= E.FRIDGE_MIN && len <= E.fridgeMax()) {
    const d = morning.getTime() - fw.until;
    fw.until += d;
    steps.forEach((s) => { if (s.at > fw.at) { s.at += d; if (s.until) s.until += d; } });
    fw.title = fridgeTitle(fw);
  }
  const peakAt = steps.find((s) => s.id === 'levain').at;
  const bake2 = {
    id: 'sample-2', n: 2, sample: true, profile, water: waterFor(profile, 2, change), change, eatAt: steps.find((s) => s.type === 'eat').at,
    steps, done: done2,
    checks: { peak: { answer: 'under', at: peakAt - 30 * MIN, wait: 30 } },
    log: [{ at: peakAt - 30 * MIN, key: 'log.waited', mins: 30, absorbed: r.absorbed, moved: r.moved }],
    debrief: null, status: 'active', createdAt: now - 2 * 24 * HOUR,
  };
  return { v: 1, profile, bakes: [bake1, bake2], starter: null, sample: true, clock: 0 };
}
