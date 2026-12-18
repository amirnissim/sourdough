// Drives whole conversations through the engine, the way the "skip to the next step" control does.
// Run: TZ=Asia/Jerusalem node --test alt-b/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, start, answer, tick, nextEvent, text, currentStep, visits } from '../js/chat.js';
import { planFor, busy, free, judgeRise, suggestEat, H, MIN } from '../js/plan.js';

const T0 = new Date(2026, 11, 17, 21, 40).getTime(); // Thursday 17.12.2026, 21:40

function tap(st, now, id) {
  const ok = answer(st, now, id);
  assert.notEqual(ok, false, `option ${id} on prompt ${st.prompt && st.prompt.key}`);
}

// Answers every step "done" and every checkpoint with the given answers, jumping the clock forward.
function runBake(st, now, checks) {
  let guard = 0;
  while (st.bake && guard++ < 200) {
    const ev = nextEvent(st);
    if (ev && !st.bake.awaiting) { now = Math.max(now, ev.at); tick(st, now); continue; }
    const key = st.prompt.key;
    now += 2 * MIN;
    if (key === 'step') tap(st, now, 'done');
    else if (key.startsWith('check:')) {
      const kind = key.slice(6);
      const list = checks[kind] || [];
      tap(st, now, list.length ? list.shift() : st.prompt.options[0].id);
    } else throw new Error(`unexpected prompt ${key}`);
  }
  return now;
}

function setup(st, now, answers) {
  start(st, now);
  for (const a of answers) tap(st, now, a);
}

test('busy: nights and work hours', () => {
  const thu10 = new Date(2026, 11, 17, 10, 0).getTime();
  const fri10 = new Date(2026, 11, 18, 10, 0).getTime();
  assert.equal(busy(thu10, 'work'), 'work');
  assert.equal(busy(thu10, 'home'), null);
  assert.equal(busy(fri10, 'work'), null, 'Friday is not a work day');
  assert.equal(busy(new Date(2026, 11, 17, 23, 30).getTime(), 'home'), 'night');
  assert.equal(free(thu10, thu10 + H, 'work'), false);
});

test('a plan keeps every step out of the night and the work day', () => {
  const eat = new Date(2026, 11, 19, 13, 0).getTime(); // Saturday 13:00
  const p = planFor({ eat, kitchen: 'mild', wakes: 1, away: 'work', now: T0 });
  assert.ok(p.ok);
  const a = p.anchors;
  for (const t of [...a.wakes, a.F, a.M, a.B, a.O]) assert.equal(busy(t, 'work'), null, new Date(t).toString());
  assert.ok(p.fridge >= 10 * H && p.fridge <= 36 * H, `fridge ${p.fridge / H}h`);
  assert.ok(a.M - a.F >= 3 * H, 'the final feeding comes hours before mixing');
});

test('suggested eating times are all feasible and in the future', () => {
  const list = suggestEat({ starter: 'fridge', fridgeAge: 'week', kitchen: 'mild', away: 'work' }, T0);
  assert.ok(list.length >= 2);
  for (const t of list) assert.ok(t > T0);
});

test('rise targets depend on the kitchen', () => {
  assert.equal(judgeRise('cold', 50).verdict, 'under');
  assert.equal(judgeRise('mild', 50).verdict, 'ready');
  assert.equal(judgeRise('warm', 90).verdict, 'over');
});

test('a whole first bake, from hello to debrief, and the next bake carries the change', () => {
  const st = newState();
  setup(st, T0, ['fridge', 'week', 'mild', 'work']);
  assert.equal(st.prompt.key, 'eat');
  const first = st.prompt.options[0].id;
  tap(st, T0, first);
  assert.equal(st.prompt.key, 'confirm');
  tap(st, T0, 'ok');
  assert.ok(st.bake, 'the bake started');
  assert.equal(st.bake.steps.length, 18); // wake, feed, starter, mix, salt, 4 folds, rise, preshape, shape, preheat, poke, bake, uncover, out, eat
  runBake(st, T0, { starter: ['flat', 'peak'], rise: ['30', '50'], poke: ['slow'], crumb: ['dense'] });
  assert.equal(st.bake, null);
  assert.equal(st.history.length, 1);
  const d = st.thread.find((m) => m.kind === 'debrief');
  assert.match(d.cause, /המחמצת/, 'a slow starter is the likely cause of a dense crumb');
  assert.equal(st.profile.extraWake, 1);
  // Bake 2: one more wake-up feeding.
  tap(st, T0 + 3 * 24 * H, 'yes');
  tap(st, T0 + 3 * 24 * H, 'week');
  tap(st, T0 + 3 * 24 * H, 'mild');
  assert.equal(st.prompt.key, 'eat');
  tap(st, T0 + 3 * 24 * H, st.prompt.options[0].id);
  tap(st, T0 + 3 * 24 * H, 'ok');
  assert.equal(st.bake.steps.filter((s) => s.stage === 'refresh').length, 2);
  assert.equal(st.bake.n, 2);
});

test('messages are in time order and checkpoints never mark steps on their own', () => {
  const st = newState();
  setup(st, T0, ['counter', 'warm', 'home']);
  tap(st, T0, st.prompt.options[0].id);
  tap(st, T0, 'ok');
  runBake(st, T0, { starter: ['peak'], rise: ['10', '30'], crumb: ['open'] });
  assert.equal(st.bake, null, 'the bake finished');
  for (let i = 1; i < st.thread.length; i++) assert.ok(st.thread[i].at >= st.thread[i - 1].at);
  assert.equal(st.profile.water, 72);
});

test('a late step before mixing comes out of the fridge; a late fold moves only the folds', () => {
  const st = newState();
  setup(st, T0, ['counter', 'mild', 'home']);
  tap(st, T0, st.prompt.options[0].id);
  tap(st, T0, 'ok');
  const eat = st.bake.eat;
  let now = T0;
  // Run to the first fold, then say "not yet" twice.
  while (currentStep(st).id !== 'fold1') {
    const ev = nextEvent(st);
    if (ev) { now = Math.max(now, ev.at); tick(st, now); continue; }
    now += MIN;
    tap(st, now, st.prompt.options[0].id === 'done' ? 'done' : st.prompt.options[1].id);
  }
  const fridge = st.bake.fridge;
  const rise = st.bake.steps.find((s) => s.id === 'rise').at;
  now = nextEvent(st).at; tick(st, now);
  tap(st, now, 'later'); tap(st, now, 'm60');
  assert.equal(st.bake.eat, eat);
  assert.equal(st.bake.fridge, fridge, 'a late fold does not move the end of bulk');
  assert.equal(st.bake.steps.find((s) => s.id === 'rise').at, rise);
  // A late final feeding does: the time comes out of the fridge.
  const st2 = newState();
  setup(st2, T0, ['counter', 'mild', 'home']);
  tap(st2, T0, st2.prompt.options[0].id);
  tap(st2, T0, 'ok');
  let t2 = nextEvent(st2).at; tick(st2, t2);
  const f2 = st2.bake.fridge;
  tap(st2, t2, 'later'); tap(st2, t2, 'm60');
  assert.equal(st2.bake.fridge, f2 - H);
  assert.equal(st2.bake.eat, st2.bake.steps[st2.bake.steps.length - 1].at);
});

test('the fold can be skipped when the baker is out', () => {
  const st = newState();
  setup(st, T0, ['counter', 'mild', 'home']);
  tap(st, T0, st.prompt.options[0].id);
  tap(st, T0, 'ok');
  let now = T0;
  while (!(st.bake.awaiting === 'fold2')) {
    const ev = nextEvent(st);
    if (ev) { now = Math.max(now, ev.at); tick(st, now); continue; }
    now += MIN;
    tap(st, now, st.prompt.key === 'step' ? 'done' : 'peak');
  }
  tap(st, now, 'away');
  assert.equal(st.prompt.options[0].id, 'skip');
  tap(st, now, 'skip');
  assert.ok(st.bake.steps.find((s) => s.id === 'fold2').skipped);
});

test('free text gets a topic answer or an honest fallback', () => {
  const st = newState();
  start(st, T0);
  text(st, T0, 'הבצק דביק לי מאוד');
  assert.equal(st.thread[st.thread.length - 1].topic, 'sticky');
  text(st, T0, 'מה מזג האוויר מחר');
  assert.ok(st.thread[st.thread.length - 1].chips.length > 3);
});

test('growing a starter ends in the bake setup after two doublings', () => {
  const st = newState();
  setup(st, T0, ['none', 'grow']);
  assert.equal(st.prompt.key, 'growDay1');
  tap(st, T0, 'done');
  let now = T0;
  const answers = ['none', 'double', 'some', 'some', 'double', 'double'];
  for (const a of answers) {
    now = nextEvent(st).at; tick(st, now);
    tap(st, now, a);
  }
  assert.equal(st.profile.starter, 'counter');
  assert.equal(st.prompt.key, 'kitchen');
});

test('visits group steps into times at home', () => {
  const st = newState();
  setup(st, T0, ['fridge', 'twoweeks', 'cold', 'work']);
  tap(st, T0, st.prompt.options[0].id);
  const v = visits(st.draftEat.steps);
  assert.deepEqual(v.map((x) => x.key), ['wake1', 'wake2', 'feed', 'dough', 'shape', 'oven', 'eat']);
});

test('an early meal uses an overnight feeding at a higher ratio instead of a night alarm', () => {
  const now = new Date(2026, 11, 24, 20, 0).getTime(); // Thursday 20:00
  const eat = new Date(2026, 11, 26, 8, 0).getTime(); // Saturday 08:00
  const p = planFor({ eat, kitchen: 'warm', wakes: 0, away: 'home', now });
  assert.ok(p.ok);
  assert.ok(p.anchors.slow);
  assert.equal(busy(p.anchors.F, 'home'), null);
  assert.equal(new Date(p.anchors.F).getMinutes() % 15, 0);
});

test('the debrief converges instead of swinging back and forth', async () => {
  const { diagnoseLoaf } = await import('../js/chat.js');
  const st = newState();
  setup(st, T0, ['counter', 'mild', 'home']);
  tap(st, T0, st.prompt.options[0].id);
  tap(st, T0, 'ok');
  let now = runBake(st, T0, { starter: ['peak'], rise: ['50'], poke: ['slow'], crumb: ['tunnel'] });
  assert.equal(st.profile.bulkDelta, 45);
  now += 24 * H;
  tap(st, now, 'yes'); tap(st, now, 'week'); tap(st, now, 'mild');
  tap(st, now, st.prompt.options[0].id); tap(st, now, 'ok');
  runBake(st, now, { starter: ['peak'], rise: ['90'], poke: ['stays'], crumb: ['flat'] });
  assert.equal(st.profile.bulkDelta, 45 - 25, 'half way back, rounded to five minutes');
  assert.match(st.history[1].change, /באמצע/);
  assert.ok(diagnoseLoaf);
});
