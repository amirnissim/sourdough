// Run with: TZ=Asia/Jerusalem node --test tests/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';

const now = new Date(2026, 11, 2, 16, 50).getTime();
const base = {
  ovenTime: new Date(2026, 11, 4, 8, 0), season: 'winter', loaves: 4, flour: 'strong', water: 82,
  method: 'pot', starterAge: 'week', schedule: E.PRESETS.home,
};

test('recipe for 4 loaves matches the original recipe', () => {
  const r = E.computeRecipe(base);
  assert.equal(r.white, 900);
  assert.equal(r.whole, 500);
  assert.equal(r.water, 1150);
  assert.equal(r.levain, 350);
  assert.equal(r.salt, 30);
  assert.equal(r.olives, 100);
});

test('final feeding for 4 loaves in winter is 150/150/150', () => {
  const r = E.computeRecipe(base);
  const f = E.finalFeed(r.levain, 1);
  assert.deepEqual([f.starter, f.flour, f.water], [150, 150, 150]);
});

test('summer uses less starter', () => {
  assert.equal(E.computeRecipe({ ...base, season: 'summer' }).levain, 280);
});

test('beginners start at 70% water, regular flour stops at 75%', () => {
  assert.equal(E.computeRecipe({ loaves: 2 }).water, 490);
  assert.equal(E.computeRecipe({ ...base, flour: 'regular' }).water, 1050);
  assert.equal(E.waterFor('regular', 82), 75);
  assert.equal(E.nextWaterLevel('strong', 70), 72);
  assert.equal(E.nextWaterLevel('regular', 75), null);
  assert.equal(E.nextWaterLevel('strong', 82), null);
});

test('wake-up feedings leave enough for the next step', () => {
  const w = E.wakeFeeds([2, 4], 150);
  assert.ok(w[1].keep * (1 + 1.85 * 4) >= 150);
  assert.ok(w[0].keep >= 20);
  assert.ok(w.every((x) => x.flour > x.water));
});

test('plan ends at the oven time and keeps the fridge inside its window', () => {
  const p = E.plan(base, {}, now);
  const bake = p.steps.find((s) => s.id === 'bake');
  assert.equal(bake.at, base.ovenTime.getTime());
  assert.ok(p.choice.fridge >= E.FRIDGE_MIN && p.choice.fridge <= E.fridgeMax());
});

test('a day at home with a morning bake has no conflicts', () => {
  const p = E.plan(base, {}, now);
  assert.equal(p.conflicts.length, 0);
  assert.equal(p.tooSoon, false);
});

test('work hours create conflicts and an alternative is offered', () => {
  const p = E.plan({ ...base, schedule: E.PRESETS.work }, {}, now);
  assert.ok(p.conflicts.length > 0);
  assert.ok(p.alternative);
  assert.ok(p.alternative.conflicts < p.conflicts.length);
});

test('number of wake-up feedings follows how long the starter sat in the fridge', () => {
  for (const [age, n] of [['week', 1], ['twoWeeks', 2], ['more', 3]]) {
    const p = E.plan({ ...base, starterAge: age, ovenTime: new Date(2026, 11, 7, 8, 0) }, {}, now);
    assert.equal(p.steps.filter((s) => s.type === 'wake').length, n);
  }
});

test('a bake time too soon is flagged with an earliest time', () => {
  const p = E.plan({ ...base, ovenTime: new Date(2026, 11, 3, 8, 0) }, {}, now);
  assert.equal(p.tooSoon, true);
  assert.ok(p.earliest.getTime() > now);
});

test('fridge override is clamped to the window', () => {
  const p = E.plan(base, { fridge: 40 * 60 }, now);
  assert.equal(p.choice.fridge, E.fridgeMax());
});

test('season default: December is winter, July is summer', () => {
  assert.equal(E.defaultSeason(new Date(2026, 11, 2)), 'winter');
  assert.equal(E.defaultSeason(new Date(2026, 6, 2)), 'summer');
});

test('the earliest time really works with the shortest fridge and 1:1:1', () => {
  for (const season of ['winter', 'summer']) {
    for (const starterAge of ['week', 'more']) {
      const o = { ...base, season, starterAge, schedule: E.PRESETS.work };
      const earliest = E.earliestOven(o, now);
      const p = E.plan({ ...o, ovenTime: earliest }, { fridge: E.FRIDGE_MIN, finalRatio: 1 }, now);
      assert.equal(p.tooSoon, false, `${season} ${starterAge}`);
    }
  }
});

test('without a chosen fridge time, the earliest time works as is', () => {
  const o = { ...base, starterAge: 'more', schedule: E.PRESETS.work };
  const p = E.plan({ ...o, ovenTime: E.earliestOven(o, now) }, {}, now);
  assert.equal(p.tooSoon, false);
});

test('amounts are rounded to friendly numbers', () => {
  const r = E.computeRecipe({ loaves: 2, flour: 'strong', season: 'winter', water: 70 });
  for (const row of r.rows) if (row.grams >= 50) assert.equal(row.grams % 5, 0, row.name);
  const f = E.finalFeed(r.levain, 1);
  assert.deepEqual([f.starter, f.flour, f.water], [90, 90, 90]);
  assert.equal(E.computeRecipe({ loaves: 1 }).salt, 8);
});
