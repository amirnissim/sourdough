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

test('the clock moves the bake on even when nothing is marked', () => {
  const b = makeBake();
  const t = B.track(b, at(5, 2));
  assert.equal(t.state, 'away');
  assert.ok(t.doneBlocks >= 1);
  assert.ok(t.unmarked.length >= 1);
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

test('un-marking a done step brings its time at home back, even after the time is over', () => {
  const b = makeBake();
  const blk = E.homeBlocks(b.steps)[0];
  const s = blk.steps[blk.steps.length - 1];
  for (const x of blk.steps) B.mark(b, x.id, x.at);
  const later = s.at + 2 * E.HOUR;
  assert.notEqual(B.track(b, later).state, 'home');
  B.unmark(b, s.id, later);
  const t = B.track(b, later);
  assert.equal(t.state, 'home');
  assert.equal(t.step.id, s.id);
  assert.ok(B.reviewing(b, t.block, later));
  // Marked again, it keeps the time it was first done.
  const b2 = JSON.parse(JSON.stringify(b));
  B.mark(b2, s.id);
  assert.equal(b2.marks[s.id], s.at);
  // The reopened time closes again an hour later if the step is left alone.
  assert.notEqual(B.track(b, later + 61 * E.MIN).state, 'home');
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
