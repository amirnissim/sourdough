// Bakes: several can run side by side. Each bake keeps its planned steps, and the clock decides
// where it stands. Marking a step is a confirmation, not a condition: a step whose time has passed
// is assumed done. Inside a time at home, the next step is timed from the one actually done.
import { MIN, homeBlocks, FRIDGE_MIN } from './engine.js';

const KEY = 'sourdough:bakes';
const OLD_ACTIVE = 'sourdough:active';
const EARLY = 15 * MIN; // a time at home opens this long before its first step
const GRACE = 60 * MIN; // ...and is assumed done this long after its last one

function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function save(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ } }

// Folds are numbered in Roman numerals; bakes saved before that are read the same way.
const ROMAN = { 1: 'I', 2: 'II', 3: 'III' };
export function getBakes() {
  const list = load(KEY);
  if (!Array.isArray(list)) return [];
  const bakes = list.filter((b) => b && b.id && Array.isArray(b.steps));
  bakes.forEach((b) => b.steps.forEach((s) => { if (s.type === 'fold' && s.title) s.title = s.title.replace(/[123]$/, (d) => ROMAN[d]); }));
  return bakes;
}
function saveBakes(list) { save(KEY, list); }
export function getBake(id) { return getBakes().find((b) => b.id === id) || null; }
export function putBake(b) {
  const list = getBakes();
  const i = list.findIndex((x) => x.id === b.id);
  if (i === -1) list.push(b); else list[i] = b;
  saveBakes(list);
  return b;
}
export function removeBake(id) { saveBakes(getBakes().filter((b) => b.id !== id)); }

export function newBake({ q, steps, summary }) {
  return { id: `b${Date.now()}${Math.random().toString(36).slice(2, 6)}`, q, steps, summary, created: Date.now(), marks: {}, ticks: {}, tickAt: {}, offs: {}, absorbed: 0 };
}

// 4.x kept one active bake under another key. Bring it over once, with its steps marked as done.
export function migrate() {
  const a = load(OLD_ACTIVE);
  if (!a || !Array.isArray(a.steps) || !a.q) return;
  const b = newBake({ q: a.q, steps: a.steps, summary: a.summary || {} });
  b.id = `b${a.startedAt || Date.now()}`;
  b.created = a.startedAt || Date.now();
  for (const id of a.done || []) { const s = a.steps.find((x) => x.id === id); if (s) b.marks[id] = s.at; }
  if (!getBake(b.id)) putBake(b);
  save(OLD_ACTIVE, null);
}

const off = (b, s) => (b.offs && b.offs[s.id]) || 0;

// Where a bake stands at `now`.
export function track(b, now = Date.now()) {
  const marks = b.marks || {};
  const steps = b.steps;
  const blocks = homeBlocks(steps).map((blk) => ({ ...blk, steps: blk.steps.slice() }));
  const eff = {};
  for (const blk of blocks) {
    let prev = null;
    for (const s of blk.steps) {
      if (!prev) eff[s.id] = s.at + off(b, s);
      else {
        const gap = (s.at + off(b, s)) - (prev.at + off(b, prev));
        eff[s.id] = (marks[prev.id] != null ? marks[prev.id] : eff[prev.id]) + gap;
      }
      prev = s;
    }
    const first = blk.steps[0]; const last = blk.steps[blk.steps.length - 1];
    blk.start = eff[first.id];
    blk.end = (marks[last.id] != null ? marks[last.id] : eff[last.id]) + (last.dur || 5) * MIN;
    blk.allMarked = blk.steps.every((s) => marks[s.id] != null);
  }
  for (const s of steps) if (eff[s.id] == null) eff[s.id] = s.at + off(b, s);
  const eat = steps.find((s) => s.type === 'eat');
  let current = -1;
  blocks.forEach((blk, i) => {
    // A step un-marked after its time at home ended opens that time again, for an hour.
    const reopened = b.reopen && b.reopen.id === blk.steps[0].id && now < b.reopen.at + GRACE;
    blk.done = blk.allMarked || (now > blk.end + GRACE && !reopened);
    // A stage opens a little before its time, or at once when the baker chose to start it early.
    blk.current = !blk.done && (now >= blk.start - EARLY || (!!b.early && b.early === blk.steps[0].id));
    if (blk.current && current === -1) current = i;
  });
  const nextIdx = blocks.findIndex((blk) => !blk.done && !blk.current);
  const anyMark = Object.keys(marks).length > 0;
  const lastBlock = blocks[blocks.length - 1];
  let state;
  if (current !== -1) state = 'home';
  else if (!anyMark && !b.early && blocks.length && now < blocks[0].start - EARLY) state = 'planned';
  else if (nextIdx !== -1) state = 'away';
  else state = 'ready';
  const blk = current !== -1 ? blocks[current] : null;
  const step = blk ? blk.steps.find((s) => marks[s.id] == null) : null;
  // Steps in times at home that are over but were never marked.
  const unmarked = blocks.filter((x) => x.done && !x.allMarked).flatMap((x) => x.steps.filter((s) => marks[s.id] == null));
  // What the bread is doing between times at home: the wait step that covers now.
  const untilOf = (s) => {
    const nx = steps.slice(steps.indexOf(s) + 1).find((x) => x.presence);
    return nx ? eff[nx.id] : s.until + off(b, s);
  };
  const wait = steps.find((s) => s.type === 'wait' && eff[s.id] <= now && now < untilOf(s));
  return {
    state, blocks, eff, current, block: blk, step,
    stepAt: step ? eff[step.id] : null,
    next: nextIdx !== -1 ? blocks[nextIdx] : null,
    doneBlocks: blocks.filter((x) => x.done).length,
    unmarked, wait, waitUntil: wait ? untilOf(wait) : null,
    ovenAt: (b.summary && b.summary.oven) || null,
    eatAt: eat ? eff[eat.id] : (lastBlock ? lastBlock.end : null),
    lastEnd: lastBlock ? lastBlock.end : null,
  };
}

// "Not yet": push a step and everything after it. Time before the fridge comes out of the fridge
// time first, so the oven keeps its time while the fridge stays at least at its minimum.
export function delay(b, stepId, mins) {
  const d = mins * MIN;
  const steps = b.steps;
  const i = steps.findIndex((s) => s.id === stepId);
  if (i === -1) return b;
  const fw = steps.findIndex((s) => s.id === 'fridgeWait');
  b.offs = b.offs || {};
  const add = (s, ms) => { b.offs[s.id] = (b.offs[s.id] || 0) + ms; };
  if (fw === -1 || i > fw) {
    for (const s of steps.slice(i)) add(s, d);
    if (b.summary && b.summary.oven) b.summary.oven += d;
    return b;
  }
  const f = steps[fw];
  const planned = f.until - f.at;
  const min = (f.fridgeMin || FRIDGE_MIN) * MIN;
  const slack = Math.max(0, planned - min - (b.absorbed || 0));
  const absorbed = Math.min(d, slack);
  const extra = d - absorbed;
  for (const s of steps.slice(i, fw + 1)) add(s, d); // up to and including the start of the fridge
  b.offs[`${f.id}:until`] = (b.offs[`${f.id}:until`] || 0) + extra;
  for (const s of steps.slice(fw + 1)) add(s, extra);
  b.absorbed = (b.absorbed || 0) + absorbed;
  if (extra && b.summary && b.summary.oven) b.summary.oven += extra;
  return b;
}

// What a delay would do, without saving it: new times for the shaping and the oven, and the fridge time.
export function previewDelay(b, stepId, mins) {
  const copy = JSON.parse(JSON.stringify(b));
  delay(copy, stepId, mins);
  const f = copy.steps.find((s) => s.id === 'fridgeWait');
  const fridge = f ? (f.until + (copy.offs[`${f.id}:until`] || 0)) - (f.at + (copy.offs[f.id] || 0)) : null;
  return { bake: copy, fridge, oven: copy.summary && copy.summary.oven };
}

// Un-marks a step, so its actions show again. A time at home already over opens again for an hour.
// Un-marked after its time at home ended, the step is only being looked at again:
// marking it once more keeps the time it was first done.
export function unmark(b, stepId, now = Date.now()) {
  const blk = track(b, now).blocks.find((x) => x.steps.some((s) => s.id === stepId));
  const was = b.marks ? b.marks[stepId] : null;
  if (blk && now > blk.end && was != null) b.reopen = { id: blk.steps[0].id, at: now, keep: { [stepId]: was } };
  if (b.marks) delete b.marks[stepId];
  if (b.ticks) delete b.ticks[stepId];
  return b;
}

// A time at home opened again only to look back at it.
export const reviewing = (b, blk, now = Date.now()) => !!(blk && b.reopen && b.reopen.id === blk.steps[0].id && now < b.reopen.at + GRACE && b.reopen.keep);

export function mark(b, stepId, at) {
  b.marks = b.marks || {};
  const kept = b.reopen && b.reopen.keep && b.reopen.keep[stepId];
  if (kept != null) delete b.reopen.keep[stepId];
  b.marks[stepId] = at != null ? at : kept != null ? kept : Date.now();
  return b;
}

// A step counts as "now" before its time when it opens a stage (a quarter of an hour ahead),
// or when it was started early – a stage from כל הצעדים, or a step rested toward.
export const opening = (b, t, s, now = Date.now()) => (!!t.block && t.block.steps[0] === s && t.stepAt - now <= 15 * MIN) || (!!s && b.early === s.id);
