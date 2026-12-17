import { test } from 'node:test';
import assert from 'node:assert/strict';
import { targetRise, predict, fitRate, risePct, nextNudge, recipe, HOUR, priorRate } from '../js/model.js';

const T0 = Date.UTC(2026, 11, 17, 11, 0);

test('target rise follows the published points and interpolates between them', () => {
  assert.equal(targetRise(21), 75);
  assert.equal(targetRise(27), 30);
  assert.equal(targetRise(22.5), 63);
  assert.equal(targetRise(15), 100);
  assert.equal(targetRise(32), 25);
});

test('the nudge moves the target, but never below 15%', () => {
  assert.equal(targetRise(21, 10), 85);
  assert.equal(targetRise(29, -30), 15);
});

test('rise from jar heights', () => {
  assert.equal(risePct(4, 6), 50);
  assert.equal(risePct(4, 4), 0);
  assert.equal(risePct(0, 3), 0);
});

test('warmer dough has a faster prior rate', () => {
  assert.ok(priorRate('bulk', 25) > priorRate('bulk', 21));
  assert.equal(Math.round(priorRate('bulk', 31)), 28);
});

test('with no measurements the prediction comes from the prior, with a wide band', () => {
  const p = predict({ phase: 'bulk', tempC: 21, start: T0, measurements: [], target: 75 });
  const hours = (p.eta - T0) / HOUR;
  assert.ok(hours > 5.5 && hours < 7, `eta ${hours}`);
  assert.ok(p.late - p.early > 2.5 * HOUR);
  assert.equal(p.used, 0);
});

test('measurements that show a slow dough push the prediction later, and narrow the band', () => {
  const none = predict({ phase: 'bulk', tempC: 21, start: T0, measurements: [], target: 75 });
  const slow = [
    { at: T0 + 2 * HOUR, rise: 7 },
    { at: T0 + 3 * HOUR, rise: 15 },
    { at: T0 + 4 * HOUR, rise: 24 },
  ];
  const p = predict({ phase: 'bulk', tempC: 21, start: T0, measurements: slow, target: 75 });
  assert.ok(p.eta > none.eta + HOUR, 'later');
  assert.ok(p.late - p.early < none.late - none.early, 'narrower');
  assert.equal(p.used, 3);
});

test('measurements still inside the lag are ignored for the rate', () => {
  const r = fitRate({ phase: 'bulk', tempC: 21, start: T0, measurements: [{ at: T0 + 0.5 * HOUR, rise: 2 }] });
  assert.equal(r.used, 0);
});

test('reached, near, and a band that never sits in the past', () => {
  const ms = [{ at: T0 + 5 * HOUR, rise: 72 }];
  const now = T0 + 9 * HOUR;
  const p = predict({ phase: 'bulk', tempC: 21, start: T0, measurements: ms, target: 75, now });
  assert.equal(p.near, true);
  assert.equal(p.reached, false);
  assert.ok(p.early >= now);
  const q = predict({ phase: 'bulk', tempC: 21, start: T0, measurements: [{ at: T0 + 5 * HOUR, rise: 80 }], target: 75, now });
  assert.equal(q.reached, true);
});

test('free-until is 20 minutes before the early edge, on a 5-minute mark', () => {
  const p = predict({ phase: 'bulk', tempC: 22, start: T0, measurements: [], target: 68 });
  assert.ok(p.early - p.freeUntil >= 20 * 60000);
  assert.equal(p.freeUntil % (5 * 60000), 0);
});

test('the next bake is nudged by the result, within ±30', () => {
  assert.equal(nextNudge(0, 'under'), 10);
  assert.equal(nextNudge(10, 'over'), 0);
  assert.equal(nextNudge(30, 'under'), 30);
  assert.equal(nextNudge(undefined, 'good'), 0);
});

test('recipe for a medium loaf', () => {
  assert.deepEqual(recipe(350), { flour: 350, white: 245, whole: 105, water: 245, starter: 70, salt: 7, waterPct: 70 });
});
