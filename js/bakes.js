// Bakes: several can run side by side. Each bake keeps its planned steps; what the baker marks
// moves the times after it. Nothing is ever marked for the baker: "now" follows the plan and the
// clock, and a step whose time has passed without a mark simply stays unmarked.
// Inside a stage, the next step is timed from the one actually done; a wait is timed from the
// end of the stage before it. The fridge takes up any change, so the oven keeps its time.
import { MIN, homeBlocks, FRIDGE_MIN, ratioLabel } from './engine.js';
import { T, t as tx } from './texts.js';

const KEY = 'sourdough:bakes';
const OLD_ACTIVE = 'sourdough:active';
const EARLY = 15 * MIN; // a stage opens this long before its first step
const WINDOW = 10 * MIN; // a step inside a stage opens this long before its time
const GRACE = 30 * MIN; // a stage stays on now this long after its planned end

function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function save(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ } }

// Folds are named in words (קיפול ראשון…); bakes saved with numbers are read the same way.
export function getBakes() {
  const list = load(KEY);
  if (!Array.isArray(list)) return [];
  const bakes = list.filter((b) => b && b.id && Array.isArray(b.steps));
  bakes.forEach((b) => b.steps.forEach((s) => {
    if (s.type === 'fold' && /^fold[123]$/.test(s.id)) s.title = T[`step.fold.${s.id.slice(4)}`];
    // 6.3.3: a refresh is named "רענון" with its ratio, as its stage is.
    if (s.type === 'wake' && s.ratio) s.title = tx(s.id === 'wake1' ? 'step.wakeFirst' : 'step.wakeN', { ratio: ratioLabel(s.ratio) });
  }));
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
  const blockOf = new Map();
  blocks.forEach((blk) => blk.steps.forEach((s) => blockOf.set(s.id, blk)));
  const fridgeAt = steps.findIndex((s) => s.id === 'fridgeWait');
  const eff = {};
  // `carry`: how far the stages so far ran ahead of (or behind) the plan. It moves the waits
  // and stages after them, up to the fridge; after the fridge the plan holds again.
  let carry = 0;
  steps.forEach((s, i) => {
    const planned = s.at + off(b, s);
    if (fridgeAt !== -1 && i > fridgeAt) carry = 0;
    const blk = blockOf.get(s.id);
    if (!blk) { eff[s.id] = planned + carry; return; }
    const k = blk.steps.indexOf(s);
    if (k === 0) eff[s.id] = planned + carry;
    else {
      const prev = blk.steps[k - 1];
      const gap = planned - (prev.at + off(b, prev));
      eff[s.id] = (marks[prev.id] != null ? marks[prev.id] : eff[prev.id]) + gap;
    }
    if (k === blk.steps.length - 1) carry = (marks[s.id] != null ? marks[s.id] : eff[s.id]) - planned;
  });
  for (const blk of blocks) {
    const first = blk.steps[0]; const last = blk.steps[blk.steps.length - 1];
    blk.start = marks[first.id] != null ? Math.min(marks[first.id], eff[first.id]) : eff[first.id];
    blk.end = (marks[last.id] != null ? marks[last.id] : eff[last.id]) + (last.dur || 5) * MIN;
    blk.marked = blk.steps.filter((s) => marks[s.id] != null).length;
    blk.allMarked = blk.marked === blk.steps.length;
  }
  const eat = steps.find((s) => s.type === 'eat');
  let current = -1;
  blocks.forEach((blk, i) => {
    blk.done = blk.allMarked;
    // On now: its time (from a quarter of an hour ahead) until its end, or begun ahead of time.
    const begun = blk.marked > 0 || (!!b.early && b.early === blk.steps[0].id);
    blk.current = !blk.done && (now >= blk.start - EARLY || begun) && now < blk.end + GRACE;
    // Its time is over, and some of its steps were never marked.
    blk.past = !blk.done && !blk.current && now >= blk.end + GRACE;
    if (blk.current && current === -1) current = i;
  });
  if (current !== -1) blocks.forEach((blk, i) => { if (i !== current) blk.current = false; });
  const nextIdx = blocks.findIndex((blk, i) => !blk.done && !blk.current && !blk.past && (current === -1 || i > current));
  const anyMark = Object.keys(marks).length > 0;
  const lastBlock = blocks[blocks.length - 1];
  let state;
  if (current !== -1) state = 'home';
  else if (!anyMark && !b.early && blocks.length && now < blocks[0].start - EARLY) state = 'planned';
  else if (nextIdx !== -1) state = 'away';
  else state = 'ready';
  const blk = current !== -1 ? blocks[current] : null;
  const step = blk ? blk.steps.find((s) => marks[s.id] == null) : null;
  const unmarked = blocks.filter((x) => x.past).flatMap((x) => x.steps.filter((s) => marks[s.id] == null));
  // What the bread is doing between stages: the wait step that covers now.
  // A wait ends when the step after it comes due – or when it was done, if that was earlier
  // (shaping marked ahead of time ends the rise then).
  const untilOf = (s) => {
    const nx = steps.slice(steps.indexOf(s) + 1).find((x) => x.presence);
    if (!nx) return s.until + off(b, s);
    return marks[nx.id] != null ? Math.min(eff[nx.id], marks[nx.id]) : eff[nx.id];
  };
  const wait = state === 'home' ? null : steps.find((s) => s.type === 'wait' && eff[s.id] <= now && now < untilOf(s));
  return {
    state, blocks, eff, current, block: blk, step,
    stepAt: step ? eff[step.id] : null,
    next: nextIdx !== -1 ? blocks[nextIdx] : null,
    doneBlocks: blocks.filter((x) => x.done).length,
    unmarked, wait, waitUntil: wait ? untilOf(wait) : null, untilOf,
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

// The steps the baker marks: everything with hands on it, in order.
const handSteps = (b) => b.steps.filter((s) => s.presence);

// The last step marked: the only one that can be un-marked.
export function lastMarked(b) {
  const m = b.marks || {};
  return [...handSteps(b)].reverse().find((s) => m[s.id] != null) || null;
}

// Un-marks the last step marked, back to its planned time. Any other step: nothing.
export function unmark(b, stepId) {
  const last = lastMarked(b);
  if (!last || last.id !== stepId) return false;
  delete b.marks[stepId];
  if (b.ticks) delete b.ticks[stepId];
  if (b.early && !Object.keys(b.marks).length) delete b.early;
  return true;
}

// Marks a step, and every step before it not yet marked. The step itself takes the time it was
// marked; one before it takes its planned time if that has passed, else the time it was marked.
export function markThrough(b, stepId, now = Date.now()) {
  b.marks = b.marks || {};
  const list = handSteps(b);
  const i = list.findIndex((s) => s.id === stepId);
  if (i === -1) return b;
  let floor = 0;
  for (const s of list.slice(0, i)) {
    if (b.marks[s.id] != null) { floor = b.marks[s.id]; continue; }
    const due = track(b, now).eff[s.id];
    b.marks[s.id] = Math.max(floor, due <= now ? due : now);
    floor = b.marks[s.id];
    if (b.ticks) delete b.ticks[s.id];
  }
  if (b.marks[stepId] == null) b.marks[stepId] = Math.max(floor, now);
  if (b.ticks) delete b.ticks[stepId];
  return b;
}

export function mark(b, stepId, at) { return markThrough(b, stepId, at != null ? at : Date.now()); }

// Marking this step would also mark steps before it that are not marked yet: that asks first.
export function needsConfirm(b, stepId) {
  const m = b.marks || {};
  const list = handSteps(b);
  const i = list.findIndex((s) => s.id === stepId);
  return i > 0 && list.slice(0, i).some((s) => m[s.id] == null);
}

// A step counts as "now" before its time: a stage's first step a quarter of an hour ahead,
// any other step ten minutes ahead, or any step started early.
export const opening = (b, t, s, now = Date.now()) => !!s && !!t.block && ((t.stepAt - now <= (t.block.steps[0] === s ? EARLY : WINDOW)) || b.early === s.id);
