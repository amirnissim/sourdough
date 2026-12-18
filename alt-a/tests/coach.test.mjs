// Logic tests for alternative A. Run: TZ=Asia/Jerusalem node --test alt-a/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/coach.js';
import * as E from '../../js/engine.js';

const NOW = new Date(2026, 11, 17, 19, 0).getTime();
const P = { ...C.PROFILE_DEFAULT, season: 'winter', age: 'twoWeeks' };
const at = (steps, id) => steps.find((s) => s.id === id).at;

test('eat choices keep every step out of the night and start after now', () => {
  const picks = C.eatChoices(P, 1, null, NOW);
  assert.ok(picks.length >= 3);
  for (const t of picks) {
    const p = C.makePlan(P, 1, null, t, NOW);
    assert.equal(p.tooSoon, false);
    assert.deepEqual(C.nightSteps(p.steps), []);
    assert.equal(at(p.steps, 'eat'), t);
  }
});

test('a "not yet" at the end of bulk comes out of the fridge, and the meal stays', () => {
  const t = C.eatChoices(P, 1, null, NOW)[0];
  const p = C.makePlan(P, 1, null, t, NOW);
  const r = C.shiftFrom(p.steps, 'divide', 60);
  assert.equal(r.moved, 0);
  assert.equal(at(r.steps, 'divide') - at(p.steps, 'divide'), 60 * E.MIN);
  assert.equal(at(r.steps, 'eat'), t);
  const bw = r.steps.find((s) => s.id === 'bulkWait');
  assert.equal(bw.until, at(r.steps, 'divide'));
});

test('when the fridge is at its minimum, the oven and the meal move', () => {
  const t = C.eatChoices(P, 1, null, NOW)[0];
  const p = C.makePlan(P, 1, null, t, NOW);
  const fw = p.steps.find((s) => s.id === 'fridgeWait');
  const spare = (fw.until - fw.at) / E.MIN - E.FRIDGE_MIN;
  const r = C.shiftFrom(p.steps, 'shape', spare + 45);
  assert.equal(r.moved, 45);
  assert.equal(at(r.steps, 'eat') - t, 45 * E.MIN);
  const fw2 = r.steps.find((s) => s.id === 'fridgeWait');
  assert.equal((fw2.until - fw2.at) / E.MIN, E.FRIDGE_MIN);
});

test('the change "bulk longer" gives an hour more between the starter going in and dividing', () => {
  const t = C.eatChoices(P, 2, C.CHANGES.bulkLonger, NOW)[0];
  const a = C.makePlan(P, 2, null, t, NOW).steps;
  const b = C.makePlan(P, 2, C.CHANGES.bulkLonger, t, NOW).steps;
  assert.equal((at(b, 'divide') - at(b, 'levain')) - (at(a, 'divide') - at(a, 'levain')), 60 * E.MIN);
  assert.equal(at(b, 'eat'), t);
});

test('water goes up a level from loaf 4, and again after "waterUp"', () => {
  assert.equal(C.waterFor(P, 1, null), 70);
  assert.equal(C.waterFor(P, 4, null), 72);
  assert.equal(C.waterFor(P, 2, C.CHANGES.waterUp), 72);
});

test('the debrief picks one change from what the baker saw', () => {
  assert.equal(C.diagnose({ shape: 'flat', crumb: 'tight', crust: 'golden' }).change, 'bulkLonger');
  assert.equal(C.diagnose({ shape: 'flat', crumb: 'tight', crust: 'golden' }, { bulk: { answer: 'over' } }).change, 'bulkShorter');
  assert.equal(C.diagnose({ shape: 'flat', crumb: 'even', crust: 'golden' }).change, 'tension');
  assert.equal(C.diagnose({ shape: 'burst', crumb: 'even', crust: 'golden' }).change, 'score');
  assert.equal(C.diagnose({ shape: 'tall', crumb: 'even', crust: 'pale' }).change, 'bakeLonger');
  assert.equal(C.diagnose({ shape: 'tall', crumb: 'even', crust: 'golden' }).change, 'waterUp');
  assert.equal(C.diagnose({ shape: 'tall', crumb: 'tunnel', crust: 'golden' }, { peak: { answer: 'past' } }).change, 'starterSlower');
});

test('the sample stands at the end-of-bulk check, with loaf 1 finished', () => {
  const s = C.sampleState(NOW);
  const [b1, b2] = s.bakes;
  assert.equal(b1.status, 'done');
  assert.equal(b1.debrief.change, 'bulkLonger');
  const sd = C.standing(b2, NOW);
  assert.equal(sd.phase, 'now');
  assert.equal(sd.next.id, 'divide');
  assert.deepEqual(C.nightSteps(b2.steps.filter((x) => !b2.done[x.id])), []);
});
