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

test('kitchen default by month: cool in winter, mild in spring and October, warm in summer', () => {
  assert.equal(E.defaultSeason(new Date(2026, 11, 2)), 'winter');
  assert.equal(E.defaultSeason(new Date(2026, 2, 20)), 'winter');
  assert.equal(E.defaultSeason(new Date(2026, 3, 2)), 'mild');
  assert.equal(E.defaultSeason(new Date(2026, 9, 2)), 'mild');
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

// ---------- 4.0: quiet night, stages, calendar blocks ----------
const NOW = new Date('2026-12-04T15:14:00').getTime();
const BASE = { loaves: 2, flour: 'strong', season: 'winter', water: 72, method: 'pot', starterAge: 'week', schedule: E.QUIET_NIGHT };

test('suggested oven time keeps every step out of the night', () => {
  const t = E.suggestOven(BASE, NOW);
  assert.equal(t.getDate(), 6);
  assert.equal(t.getHours(), 8);
  const r = E.plan({ ...BASE, ovenTime: t }, {}, NOW);
  assert.equal(r.conflicts.length, 0);
  assert.equal(r.tooSoon, false);
});

test('a plan that falls in the night is flagged against the quiet night', () => {
  const r = E.plan({ ...BASE, ovenTime: new Date('2026-12-05T18:00:00') }, {}, NOW);
  assert.ok(r.conflicts.length > 0);
  assert.ok(r.conflicts.every((c) => c.kind === 'sleep'));
});

test('home blocks merge steps less than an hour apart, per stage', () => {
  const r = E.plan({ ...BASE, ovenTime: new Date('2026-12-06T08:00:00') }, {}, NOW);
  const b = E.homeBlocks(r.steps);
  assert.deepEqual(b.map((x) => E.STAGES[x.stage]), ['starter', 'starter', 'dough', 'rise', 'oven']);
  assert.equal(b[2].steps.length, 6);
  assert.equal(new Date(b[2].start).getHours(), 13);
});

test('progress follows done steps and waits', () => {
  const r = E.plan({ ...BASE, ovenTime: new Date('2026-12-06T08:00:00') }, {}, NOW);
  const done = ['wake1', 'final', 'autolyse', 'levain', 'fold1', 'fold2', 'fold3', 'check', 'divide', 'shape'];
  const p = E.progress(r.steps, done, new Date('2026-12-06T01:00:00').getTime());
  assert.equal(p.next.id, 'preheat');
  assert.equal(p.waiting.id, 'fridgeWait');
  assert.equal(E.STAGES[p.stage], 'fridge');
  const all = r.steps.filter((s) => s.presence || s.type === 'eat').map((s) => s.id);
  assert.equal(E.progress(r.steps, all, NOW).finished, true);
});

test('a mild kitchen sits between cool and warm', () => {
  const r = (season) => E.computeRecipe({ loaves: 2, flour: 'regular', season, water: 70 });
  const w = r('winter'); const m = r('mild'); const h = r('summer');
  assert.ok(m.levain < w.levain && m.levain > h.levain);
  for (const k of [1, 2, 4, 8]) assert.ok(E.RATIO_HOURS.mild[k] < E.RATIO_HOURS.winter[k] && E.RATIO_HOURS.mild[k] > E.RATIO_HOURS.summer[k]);
  assert.ok(E.SEASONS.mild.bulk < E.SEASONS.winter.bulk && E.SEASONS.mild.bulk > E.SEASONS.summer.bulk);
});

test('loaf size: flour per loaf, and a longer bake for a larger loaf with the oven time kept', () => {
  const r = (size) => E.computeRecipe({ loaves: 2, flour: 'regular', season: 'winter', water: 70, size });
  assert.equal(r('small').flourTotal, 500);
  assert.equal(r('medium').flourTotal, 700);
  assert.equal(r('large').flourTotal, 1000);
  assert.equal(r(undefined).flourTotal, 700);
  const base = { ovenTime: new Date(2026, 11, 20, 8, 0), season: 'winter', loaves: 2, flour: 'regular', method: 'pot', starterAge: 'week', water: 70, schedule: E.QUIET_NIGHT };
  const bake = (size) => E.plan({ ...base, size }).steps.find((x) => x.type === 'bake');
  assert.equal(bake('small').at, bake('large').at);
  assert.ok(bake('small').dur < bake('medium').dur && bake('medium').dur < bake('large').dur);
  assert.match(bake('large').detail, /25–30/);
});

test('loaves baked in rounds: the oven takes some together, the rest wait', () => {
  assert.deepEqual(E.ovenRounds({ loaves: 4, together: 1, method: 'pot' }), { rounds: 4, together: 1, per: 45, total: 4 * 45 + 3 * 10 });
  assert.deepEqual(E.ovenRounds({ loaves: 4, together: 2, method: 'tray' }), { rounds: 2, together: 2, per: 45, total: 2 * 45 + 5 });
  assert.equal(E.ovenRounds({ loaves: 3, together: 2, method: 'pot', size: 'large' }).total, 2 * 50 + 10);
  assert.equal(E.ovenRounds({ loaves: 2, together: 5 }).together, 2, 'never more together than there are loaves');
  const base = { ovenTime: new Date(2026, 11, 20, 8, 0), season: 'winter', loaves: 4, size: 'medium', flour: 'regular', method: 'pot', starterAge: 'twoWeeks', water: 70, schedule: E.QUIET_NIGHT };
  const eatOf = (o) => E.plan(o, {}).steps.find((s) => s.type === 'eat').at - o.ovenTime.getTime();
  assert.equal(eatOf({ ...base, together: 1 }), (210 + 120) * 60000, 'four rounds, then two hours to cool');
  assert.equal(eatOf({ ...base, together: 4 }), (45 + 120) * 60000);
  assert.equal(eatOf({ ...base, together: undefined }), (210 + 120) * 60000, 'one at a time unless told');
});
