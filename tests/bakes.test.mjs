// Clock-driven tracking of a bake: run with TZ=Asia/Jerusalem node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const E = await import('../js/engine.js');
const B = await import('../js/bakes.js');

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
function makeBake() {
  const opts = { ovenTime: new Date(2026, 11, 6, 8, 0), season: 'winter', loaves: 2, flour: 'strong', method: 'pot', starterAge: 'week', water: 70, schedule: E.QUIET_NIGHT };
  const res = E.plan(opts, {}, at(4, 15));
  return B.newBake({ q: 'x', steps: res.steps, summary: { oven: opts.ovenTime.getTime() } });
}
const id = (b, type) => b.steps.find((s) => s.type === type).id;

test('before the first time at home the bake is planned', () => {
  const b = makeBake();
  assert.equal(B.track(b, at(4, 15)).state, 'planned');
});

test('the clock moves the bake on, but never marks anything', () => {
  const b = makeBake();
  const t = B.track(b, at(5, 2));
  assert.equal(t.state, 'away');
  assert.equal(t.doneBlocks, 0);
  assert.ok(t.blocks[0].past);
  assert.ok(t.unmarked.length >= 1);
  assert.equal(Object.keys(b.marks).length, 0);
});

test('inside a time at home the next fold is timed from the fold actually done', () => {
  const b = makeBake();
  const f1 = b.steps.find((s) => s.id === 'fold1'); const f2 = b.steps.find((s) => s.id === 'fold2');
  B.mark(b, 'fold1', f1.at + 15 * E.MIN);
  const t = B.track(b, f1.at + 20 * E.MIN);
  assert.equal(t.state, 'home');
  assert.equal(t.eff.fold2, f2.at + 15 * E.MIN);
});

test('"not yet" before dividing comes out of the fridge time, and the oven keeps its time', () => {
  const b = makeBake();
  const oven = b.summary.oven;
  const div = id(b, 'divide');
  const before = B.track(b, at(5, 19)).eff[div];
  B.delay(b, div, 60);
  const t = B.track(b, at(5, 19));
  assert.equal(t.eff[div], before + 60 * E.MIN);
  assert.equal(b.summary.oven, oven);
  assert.equal(t.eff[id(b, 'bake')], b.steps.find((s) => s.type === 'bake').at);
});

test('a delay longer than the fridge can take moves the oven', () => {
  const b = makeBake();
  const f = b.steps.find((s) => s.id === 'fridgeWait');
  const slack = (f.until - f.at) / E.MIN - E.FRIDGE_MIN;
  B.delay(b, id(b, 'divide'), slack + 60);
  assert.equal(b.summary.oven, new Date(2026, 11, 6, 8, 0).getTime() + 60 * E.MIN);
});

test('after the oven the bake is ready', () => {
  const b = makeBake();
  assert.equal(B.track(b, at(6, 12)).state, 'ready');
});

test('an old active bake is brought over once', () => {
  const b = makeBake();
  mem['sourdough:active'] = JSON.stringify({ q: 'x', steps: b.steps, done: ['wake1'], startedAt: 123, summary: {} });
  B.migrate();
  assert.equal(B.getBakes().length, 1);
  assert.ok(B.getBake('b123').marks.wake1);
  assert.equal(mem['sourdough:active'], undefined);
});

test('only the last step marked can be un-marked, back to its planned time', () => {
  const b = makeBake();
  const blk = E.homeBlocks(b.steps)[0];
  for (const x of blk.steps) B.mark(b, x.id, x.at);
  const first = blk.steps[0]; const last = blk.steps[blk.steps.length - 1];
  if (first !== last) assert.equal(B.unmark(b, first.id), false);
  assert.equal(B.unmark(b, last.id), true);
  assert.equal(b.marks[last.id], undefined);
  assert.equal(B.track(b, last.at - E.MIN).eff[last.id], last.at);
});

test('marking a step marks the ones before it: past ones at their time, the rest now', () => {
  const b = makeBake();
  const steps = b.steps.filter((s) => s.presence);
  const k = steps.findIndex((s) => s.type === 'fold');
  const fold = steps[k];
  const now = steps[k - 1].at + 5 * E.MIN; // the step before the fold is due, the fold is not
  B.markThrough(b, fold.id, now);
  for (const s of steps.slice(0, k)) assert.ok(b.marks[s.id] != null, s.id);
  assert.equal(b.marks[steps[k - 1].id], steps[k - 1].at);
  assert.equal(b.marks[fold.id], now);
  assert.equal(b.marks[steps[k + 1].id], undefined);
});

test('a stage done early moves the waits after it, and the fridge keeps the oven in place', () => {
  const b = makeBake();
  const blocks = E.homeBlocks(b.steps);
  const dough = blocks.find((x) => x.steps.some((s) => s.type === 'fold'));
  const last = dough.steps[dough.steps.length - 1];
  const next = blocks[blocks.indexOf(dough) + 1].steps[0];
  B.markThrough(b, last.id, last.at - E.HOUR);
  const t = B.track(b, last.at - E.HOUR + E.MIN);
  assert.equal(t.eff[next.id], next.at - E.HOUR);
  const oven = b.steps.find((s) => s.type === 'bake');
  assert.equal(t.eff[oven.id], oven.at);
});

test('"now" follows the plan: a stage whose time is over is past, not done', () => {
  const b = makeBake();
  const blocks = E.homeBlocks(b.steps);
  const dough = blocks.find((x) => x.steps.some((s) => s.type === 'fold'));
  B.markThrough(b, dough.steps[1].id, dough.steps[1].at);
  const end = dough.steps[dough.steps.length - 1].at + 45 * E.MIN;
  const t = B.track(b, end);
  const d = t.blocks.find((x) => x.steps[0].id === dough.steps[0].id);
  assert.ok(d.past && !d.done);
  assert.notEqual(t.state, 'home');
});

test('a stage started early opens now, and its first step counts as now', () => {
  const b = makeBake();
  const blocks = E.homeBlocks(b.steps);
  for (const x of blocks[0].steps) B.mark(b, x.id, x.at);
  for (const x of blocks[1].steps) B.mark(b, x.id, x.at);
  const now = blocks[2].steps[0].at - 3 * E.HOUR;
  assert.equal(B.track(b, now).state, 'away');
  b.early = blocks[2].steps[0].id;
  const t = B.track(b, now);
  assert.equal(t.state, 'home');
  assert.equal(t.step.id, blocks[2].steps[0].id);
  assert.ok(B.opening(b, t, t.step, now));
  // Marked now, the next step counts from that mark, not from the plan.
  B.mark(b, t.step.id, now);
  const t2 = B.track(b, now);
  assert.ok(t2.stepAt < blocks[2].steps[1].at);
});

test('marking asks first only when steps before it are not marked yet', () => {
  const b = makeBake();
  const steps = b.steps.filter((s) => s.presence);
  assert.equal(B.needsConfirm(b, steps[0].id), false);
  assert.equal(B.needsConfirm(b, steps[2].id), true);
  B.markThrough(b, steps[1].id, steps[1].at);
  assert.equal(B.needsConfirm(b, steps[2].id), false);
});

test('shaping done ahead of time ends the rise: the wait on now is the fridge', () => {
  const b = makeBake();
  const shapeBlk = B.track(b).blocks.find((x) => x.steps.some((s) => s.type === 'shape'));
  const early = shapeBlk.start - 80 * E.MIN;
  // Everything up to shaping marked on time; dividing and shaping marked 80 minutes early.
  for (const s of b.steps) {
    if (!s.presence) continue;
    if (shapeBlk.steps.includes(s)) break;
    B.markThrough(b, s.id, B.track(b).eff[s.id]);
  }
  shapeBlk.steps.forEach((s, i) => { B.markThrough(b, s.id, early + i * 15 * E.MIN); });
  const t = B.track(b, early + 40 * E.MIN);
  assert.equal(t.state, 'away');
  assert.equal(t.wait.id, 'fridgeWait');
});
