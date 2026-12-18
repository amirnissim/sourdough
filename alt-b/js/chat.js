// The conversation engine: Noa's side of the thread as a state machine.
// Pure functions over a plain state object (no DOM), so node tests can drive a whole bake.
// Noa is simulated and rule-based: every reply comes from this file, content.js or diagnose.js.
import {
  MIN, H, KITCHENS, FRIDGE, WATER_MAX, planFor, planOpts, suggestEat, judgeRise, delay, wakeCount, sameDay,
} from './plan.js';
import { buildSteps, recipeFor, CHECKS, STAGES, TOPICS } from './content.js';
import { diagnose } from './diagnose.js';
import { when, hm, day, dur, hours, until } from './fmt.js';

export const VERSION = 1;

export function newState() {
  return {
    v: VERSION, seq: 0, thread: [], prompt: null, phase: 'intro',
    profile: { water: 70, bulkDelta: 0, focus: null, extraWake: 0 },
    bake: null, history: [], grow: null, draftEat: null,
  };
}

// ---- thread helpers ---------------------------------------------------------------------------

const lastAt = (st) => (st.thread.length ? st.thread[st.thread.length - 1].at : 0);
function push(st, at, msg) {
  const m = { id: ++st.seq, at: Math.max(at, lastAt(st)), ...msg };
  st.thread.push(m);
  return m;
}
const say = (st, at, lines, extra = {}) => push(st, at, { from: 'noa', kind: 'text', lines: [].concat(lines), ...extra });
const me = (st, at, text, extra = {}) => push(st, at, { from: 'me', kind: 'text', lines: [text], ...extra });
const ask = (st, key, options, extra = {}) => { st.prompt = { key, options, ...extra }; };
const opt = (id, label, extra = {}) => ({ id, label, ...extra });

// ---- setup ------------------------------------------------------------------------------------

export function start(st, now) {
  say(st, now, [
    'שלום, אני נועה.',
    'אלווה אתכם באפיית הלחם הראשון, מהמחמצת ועד הפרוסה. אכתוב כאן לפני כל צעד, ואתם עונים בלחיצה, במילים או בתמונה.',
  ]);
  say(st, now, 'נועה היא מנטורית מדומה: התשובות נכתבו מראש וניתנות לפי כללים, בלי בינה מלאכותית ובלי אדם מאחוריהן.', { kind: 'note' });
  say(st, now, 'ארבע שאלות קצרות, ואציע תוכנית. יש לכם מחמצת?');
  ask(st, 'starter', [opt('fridge', 'יש, במקרר'), opt('counter', 'יש, על השיש'), opt('none', 'אין עדיין')], { step: [1, 4] });
  st.phase = 'setup';
}

function askKitchen(st, now, again) {
  say(st, now, again ? 'כמה חם במטבח בימים האלה?' : 'כמה חם במטבח?');
  ask(st, 'kitchen', [opt('cold', 'קר', { sub: 'מתחת ל־20°' }), opt('mild', 'נעים', { sub: '20°–24°' }), opt('warm', 'חם', { sub: 'מעל 24°' })], { step: [2, 4] });
}

function askAway(st, now) {
  say(st, now, 'מתי אתם מחוץ לבית? לא אבקש מכם דבר בשעות האלה, וגם לא בין 23:00 ל־07:00.');
  ask(st, 'away', [opt('work', 'בימי חול', { sub: '08:00–18:00' }), opt('home', 'רוב היום בבית')], { step: [3, 4] });
}

function askEat(st, now, intro) {
  const list = suggestEat(st.profile, now);
  if (intro) say(st, now, intro);
  if (!list.length) {
    say(st, now, 'לא מצאתי מועד מתאים בעשרת הימים הקרובים. בחרו יום ושעה, ואבדוק.');
    return askEatDay(st, now);
  }
  say(st, now, 'מתי נוח לכם לאכול את הלחם? אלה המועדים הקרובים שמתאימים ללוח הזמנים שלכם:');
  ask(st, 'eat', list.map((t) => opt(`eat:${t}`, when(t, now), { sub: weekendNote(t) })).concat(opt('other', 'מועד אחר')), { step: [4, 4] });
}

const weekendNote = (t) => (new Date(t).getDay() === 5 && new Date(t).getHours() >= 18 ? 'ארוחת שישי' : '');

function askEatDay(st, now) {
  const opts = [];
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  for (let i = 1; i <= 7; i++) {
    const d = new Date(d0); d.setDate(d0.getDate() + i);
    opts.push(opt(`day:${d.getTime()}`, day(d.getTime(), now)));
  }
  ask(st, 'eatDay', opts, { step: [4, 4] });
}

function askEatHour(st, now, dayTs) {
  say(st, now, 'באיזו שעה?');
  const opts = [[8, 0], [10, 30], [13, 0], [16, 0], [19, 30]].map(([h, m]) => {
    const d = new Date(dayTs); d.setHours(h, m, 0, 0);
    return opt(`eat:${d.getTime()}`, hm(d.getTime()));
  });
  ask(st, 'eatHour', opts, { step: [4, 4] });
}

function proposePlan(st, now, eat) {
  const p = planFor({ ...planOpts(st.profile), eat, now });
  if (!p.ok) {
    const reason = {
      oven: 'בשעה הזאת התנור היה נופל בשעות שבהן אתם בחוץ או ישנים.',
      dough: 'לא מצאתי זמן רצוף של כשלוש שעות לבצק שמתאים ללוח הזמנים שלכם.',
      soon: 'זה קרוב מדי: המחמצת צריכה להתחיל מוקדם יותר.',
    }[p.why];
    return askEat(st, now, `${reason} הנה מועדים שעובדים:`);
  }
  const rec = recipeFor(st.profile);
  const steps = buildSteps(p.anchors, rec, st.profile.kitchen, st.profile.focus);
  st.draftEat = { eat, steps, fridge: p.fridge, rec };
  push(st, now, { from: 'noa', kind: 'plan', eat, fridge: p.fridge, steps: steps.map((s) => ({ id: s.id, stage: s.stage, at: s.at })), away: st.profile.away });
  ask(st, 'confirm', [opt('ok', 'מתאים'), opt('other', 'מועד אחר')]);
}

function beginBake(st, now) {
  const d = st.draftEat;
  const n = st.history.length + 1;
  st.bake = {
    n, eat: d.eat, steps: d.steps, cursor: 0, awaiting: null, fridge: d.fridge, recipe: d.rec,
    kitchen: st.profile.kitchen, checks: {}, photos: [], started: now, notes: [],
  };
  st.draftEat = null;
  st.phase = 'bake';
  push(st, now, { from: 'noa', kind: 'recipe', recipe: d.rec, n });
  const first = st.bake.steps[0];
  say(st, now, first.at - now < 5 * MIN
    ? 'מתחילים עכשיו.'
    : [`הצעד הראשון: ${first.title}, ${when(first.at, now)}.`, 'אכתוב לכם כאן כשיגיע הזמן. עד אז אין מה לעשות.']);
  st.prompt = null;
}

// ---- the bake ---------------------------------------------------------------------------------

const stepIdx = (b, id) => b.steps.findIndex((s) => s.id === id);
export const currentStep = (st) => (st.bake ? st.bake.steps[st.bake.cursor] : null);

function stepPrompt(st, s, askedWhy) {
  if (s.check) {
    const opts = CHECKS[s.check].map((c) => opt(c.id, c.label, { art: c.art }));
    if (!askedWhy) opts.push(opt('why', 'למה?'));
    return ask(st, `check:${s.check}`, opts, { photo: true, grid: true });
  }
  const opts = [opt('done', 'סיימתי'), opt('later', 'עוד לא'), opt('away', 'לא בבית')];
  if (!askedWhy) opts.push(opt('why', 'למה?'));
  ask(st, 'step', opts, { photo: true });
}

function sendStep(st, s, now, reminder) {
  s.status = 'sent';
  st.bake.awaiting = s.id;
  push(st, s.at, {
    from: 'noa', kind: 'step', step: s.id, stage: s.stage, title: reminder ? `שוב: ${s.title}` : s.title, lines: s.body,
  });
  stepPrompt(st, s, false);
}

// Delivers whatever is due. Called on every clock change.
export function tick(st, now) {
  let guard = 0;
  while (guard++ < 5) {
    if (st.bake && !st.bake.awaiting) {
      const s = currentStep(st);
      if (s && s.at <= now) { sendStep(st, s, now, s.reminded); continue; }
    }
    if (st.grow && !st.grow.done && !st.grow.awaiting && st.grow.next <= now) { sendGrow(st); continue; }
    break;
  }
}

// When the next thing happens, for the pinned card and the "skip ahead" control.
export function nextEvent(st) {
  if (st.bake && !st.bake.awaiting) {
    const s = currentStep(st);
    if (s) return { at: s.at, title: s.title, stage: s.stage };
  }
  if (st.grow && !st.grow.done && !st.grow.awaiting) return { at: st.grow.next, title: `מחמצת, יום ${st.grow.day}`, stage: 'grow' };
  return null;
}

function stepDone(st, now, s) {
  const b = st.bake;
  s.status = 'done';
  s.doneAt = now;
  b.awaiting = null;
  b.cursor++;
  st.prompt = null;
  const next = currentStep(st);
  if (!next) return;
  if (next.at <= now + 2 * MIN) return; // tick() sends it right away
  const gap = next.at - now;
  const lines = [];
  if (s.id === 'shape') {
    lines.push(`הבצק במקרר עד ${when(b.steps[stepIdx(b, 'bake')].at, now)}: ${hours(b.fridge)}.`);
    lines.push('המקרר הוא החלק הגמיש. אם הבוקר מסתבך, הבצק יחכה בו עוד כמה שעות.');
  } else if (s.id === 'fold4') {
    lines.push(`הבצק תופח לבד, ואתם פנויים. בודקים אותו ${when(next.at, now)}.`);
    return say(st, now, lines);
  }
  if (gap >= 20 * MIN) lines.push(`הצעד הבא: ${next.title}, ${when(next.at, now)}. עד אז אתם פנויים.`);
  else lines.push(`הצעד הבא ${until(next.at, now)}.`);
  say(st, now, lines);
}

function explainDelay(st, now, r) {
  const b = st.bake;
  const lines = [];
  if (r.foldsOnly) {
    lines.push(`בדיקת הבצק נשארת ${when(b.steps[stepIdx(b, 'rise')].at, now)}: הבצק תופח גם בלי הקיפולים.`);
    return lines;
  }
  if (r.eatMoved) lines.push(`שעת האכילה זזה ל־${when(b.eat, now)}.`);
  else if (b.steps[b.cursor].stage !== 'oven' && b.steps[b.cursor].stage !== 'eat') lines.push(`הזמן נלקח מהמקרר: הבצק יהיה בו ${hours(b.fridge)}. שעת האכילה לא משתנה.`);
  return lines;
}

function postpone(st, now, s, ms, lead) {
  const b = st.bake;
  const idx = stepIdx(b, s.id);
  // A step that was due earlier is postponed from now, not from its old time.
  const target = Math.round((Math.max(now, s.at) + ms) / (5 * MIN)) * 5 * MIN;
  const shift = target - s.at;
  const r = delay(b, idx, shift, st.profile.away);
  s.status = 'pending';
  s.reminded = true;
  b.awaiting = null;
  st.prompt = null;
  say(st, now, [].concat(lead || [], `אכתוב שוב ${when(s.at, now)}.`, explainDelay(st, now, r)));
}

function answerStep(st, now, id, label) {
  const b = st.bake;
  const s = b.steps.find((x) => x.id === b.awaiting);
  if (id === 'why') {
    me(st, now, label);
    say(st, now, s.why);
    return stepPrompt(st, s, true);
  }
  if (id === 'done') { me(st, now, label); return stepDone(st, now, s); }
  if (id === 'later') {
    me(st, now, label);
    say(st, now, 'בעוד כמה זמן?');
    return ask(st, 'later', [opt('m15', '15 דקות'), opt('m30', '30 דקות'), opt('m60', 'שעה')]);
  }
  if (id === 'away') {
    me(st, now, label);
    const flex = STAGES[s.stage].flex;
    const opts = [opt('h1', 'בעוד שעה'), opt('h2', 'בעוד שעתיים')];
    if (flex) opts.push(opt('h3', 'בעוד 3 שעות'));
    if (s.skippable) opts.unshift(opt('skip', 'מדלגים עליו'));
    say(st, now, flex
      ? 'הצעד הזה גמיש. מתי תחזרו?'
      : s.skippable
        ? 'אפשר לדלג על הקיפול הזה; שלושה קיפולים מספיקים לבצק. או שמזיזים אותו:'
        : 'הבצק צמוד לזמן, אבל עד שעתיים זה בסדר: המקרר יספוג את העיכוב. מתי תחזרו?');
    return ask(st, 'awayFor', opts);
  }
}

function answerLater(st, now, id, label) {
  const s = st.bake.steps.find((x) => x.id === st.bake.awaiting);
  me(st, now, label);
  if (id === 'skip') {
    s.skipped = true;
    say(st, now, 'מדלגים. הבצק יסתדר.');
    return stepDone(st, now, s);
  }
  const ms = { m15: 15, m30: 30, m60: 60, h1: 60, h2: 120, h3: 180 }[id] * MIN;
  postpone(st, now, s, ms, 'בסדר.');
}

function answerCheck(st, now, kind, id, label, art) {
  const b = st.bake;
  const s = b.steps.find((x) => x.id === b.awaiting);
  if (id === 'why') { me(st, now, label); say(st, now, s.why); return stepPrompt(st, s, true); }
  me(st, now, label, { art });
  (b.checks[kind] = b.checks[kind] || []).push({ id, at: now });
  if (kind === 'starter') {
    if (id === 'flat') {
      const tries = b.checks.starter.length;
      return postpone(st, now, s, 60 * MIN, tries >= 2
        ? ['המחמצת איטית היום. מעבירים אותה למקום חמים, כ־26°, ונותנים לה עוד שעה.']
        : ['המחמצת עוד לא בשיא. נותנים לה עוד שעה.']);
    }
    say(st, now, id === 'peak' ? 'המחמצת בשיא. מערבבים.' : ['המחמצת עברה את השיא, וזה בסדר: מערבבים עכשיו.', 'נרשום את זה לסיכום.']);
    return stepDone(st, now, s);
  }
  if (kind === 'rise') {
    const j = judgeRise(b.kitchen, Number(id));
    if (j.verdict === 'under') {
      return postpone(st, now, s, j.wait, [`הבצק צריך עוד זמן. במטבח של כ־${KITCHENS[b.kitchen].temp}° מכוונים ל־${KITCHENS[b.kitchen].rise[0]}% לפחות.`]);
    }
    say(st, now, j.verdict === 'ready'
      ? 'הבצק מוכן. ממשיכים לעיצוב.'
      : ['הבצק תפח מעט יותר מדי. מעצבים עכשיו, בעדינות, ומכניסים למקרר מיד אחרי העיצוב השני.', 'נרשום את זה לסיכום.']);
    return stepDone(st, now, s);
  }
  if (kind === 'poke') {
    say(st, now, {
      fast: 'הבצק עוד חזק. אופים בכל זאת: אחרי לילה במקרר הוא יתפח בתנור.',
      slow: 'בדיוק כך צריך להיות. אופים.',
      stays: 'הבצק תפח עד הסוף. אופים מיד, והחריץ רדוד.',
    }[id]);
    return stepDone(st, now, s);
  }
  if (kind === 'crumb') {
    s.status = 'done';
    s.doneAt = now;
    b.awaiting = null;
    b.cursor++;
    return debrief(st, now, id);
  }
}

// ---- the debrief: one likely cause, one change for the next loaf -------------------------------

export function diagnoseLoaf(bake, crumb, profile) {
  const c = bake.checks;
  const last = (k) => (c[k] && c[k].length ? c[k][c[k].length - 1].id : null);
  const starterSlow = (c.starter || []).some((x) => x.id === 'flat');
  const over = Number(last('rise')) > KITCHENS[bake.kitchen].rise[1] || last('poke') === 'stays';
  if (crumb === 'open') {
    if ((profile.water || 70) + 2 <= WATER_MAX) {
      return { cause: 'התפיחה הסתיימה בזמן והעיצוב החזיק.', change: { water: 2 }, changeText: `מוסיפים 2% מים: ${Math.round(350 * ((profile.water || 70) + 2) / 100)} גרם במקום ${Math.round(350 * (profile.water || 70) / 100)}. בצק רטוב יותר נותן פנים אווריריים יותר.` };
    }
    return { cause: 'התפיחה הסתיימה בזמן והעיצוב החזיק.', change: {}, changeText: 'לא משנים דבר. הפעם מתמקדים בחריץ אחד עמוק וישר.' };
  }
  if ((crumb === 'dense' || crumb === 'tunnel') && starterSlow) {
    return { cause: 'המחמצת לא הגיעה לשיא בזמן, ולכן לבצק לא היה מספיק כוח.', change: { extraWake: 1 }, changeText: 'מוסיפים האכלת התעוררות אחת לפני ההאכלה הסופית, כדי שהמחמצת תגיע חזקה.' };
  }
  if (crumb === 'dense') {
    return { cause: 'התפיחה הייתה קצרה מדי: לבצק לא היה מספיק גז.', change: { bulkDelta: 60 }, changeText: 'התפיחה ארוכה בשעה, ובבדיקה מחכים לגידול הגבוה בטווח.' };
  }
  if (crumb === 'tunnel') {
    return { cause: 'חורים גדולים למעלה ופנים דחוסים למטה: סימן לתפיחה קצרה מעט.', change: { bulkDelta: 45 }, changeText: 'התפיחה ארוכה ב־45 דקות.' };
  }
  if (over) {
    return { cause: 'הבצק תפח יותר מדי, ואיבד את הכוח להחזיק צורה.', change: { bulkDelta: -45 }, changeText: 'התפיחה קצרה ב־45 דקות, ובודקים את הבצק מוקדם יותר.' };
  }
  return { cause: 'לכיכר חסר מתח בעיצוב השני, ולכן התפשטה.', change: { focus: 'shape' }, changeText: 'מתמקדים בעיצוב: לפני העיצוב השני אשלח הסבר מפורט על מתח.' };
}

const CRUMB_LABEL = Object.fromEntries(CHECKS.crumb.map((c) => [c.id, c.label]));

function debrief(st, now, crumb) {
  const b = st.bake;
  const p = st.profile;
  const d = diagnoseLoaf(b, crumb, p);
  if (d.change.water) p.water = (p.water || 70) + d.change.water;
  if (d.change.bulkDelta) {
    // A mentor converges: when this loaf asks for the opposite of the last change, go half the way back.
    const prev = p.lastBulk || 0;
    let delta = d.change.bulkDelta;
    if (prev && Math.sign(prev) !== Math.sign(delta)) {
      delta = Math.sign(delta) * Math.max(15, Math.round(Math.abs(prev) / 2 / 5) * 5);
      d.changeText = `בלחם הקודם הארכנו את התפיחה, והפעם היא הייתה ארוכה מדי. מקצרים ב־${delta === -15 ? '15' : -delta} דקות: באמצע בין השניים.`;
      if (delta > 0) d.changeText = `בלחם הקודם קיצרנו את התפיחה, והפעם היא הייתה קצרה מדי. מאריכים ב־${delta} דקות: באמצע בין השניים.`;
    }
    p.bulkDelta = Math.max(-90, Math.min(120, (p.bulkDelta || 0) + delta));
    p.lastBulk = delta;
  } else {
    p.lastBulk = 0;
  }
  if (d.change.extraWake) p.extraWake = 1;
  p.focus = d.change.focus || null;
  const entry = { n: b.n, eat: b.eat, crumb, crumbLabel: CRUMB_LABEL[crumb], cause: d.cause, change: d.changeText, photos: b.photos.slice(), water: b.recipe.water, kitchen: b.kitchen };
  st.history.push(entry);
  push(st, now, { from: 'noa', kind: 'debrief', ...entry });
  st.bake = null;
  st.phase = 'idle';
  say(st, now, `נאפה את לחם ${b.n + 1}? השינוי כבר בתוכנית.`);
  ask(st, 'again', [opt('yes', 'נאפה שוב'), opt('no', 'לא עכשיו')]);
}

function nextBake(st, now) {
  const last = st.history[st.history.length - 1];
  const n = st.history.length + 1;
  push(st, now, { from: 'sys', kind: 'divider', lines: [`לחם ${n}`] });
  say(st, now, [`לחם ${n}.`, `בפעם הקודמת: ${last.cause}`, `הפעם משנים דבר אחד: ${last.change}`]);
  if (st.profile.starter === 'fridge' || st.profile.starter === 'counter') {
    st.profile.starter = 'fridge';
    say(st, now, 'המחמצת חזרה למקרר אחרי ההאכלה הסופית. מתי האכלתם אותה לאחרונה?');
    return ask(st, 'fridgeAge', [opt('week', 'עד שבוע'), opt('twoweeks', 'שבוע עד שבועיים'), opt('more', 'יותר משבועיים')]);
  }
  return askKitchen(st, now, true);
}

// ---- growing a starter from scratch ----------------------------------------------------------

function startGrow(st, now) {
  // Day 1 starts now, unless it is night: then at 08:00.
  const h = new Date(now).getHours();
  const first = new Date(now);
  if (h >= 23) first.setDate(first.getDate() + 1);
  if (h >= 23 || h < 7) first.setHours(8, 0, 0, 0);
  st.grow = { day: 1, next: first.getTime(), doubles: 0, awaiting: null, done: false, started: now };
  st.phase = 'grow';
  say(st, now, [
    'מגדלים מחמצת בשבוע עד שבועיים, כמה דקות ביום. אכתוב לכם כל ערב.',
    'צריך צנצנת זכוכית, קמח מלא, קמח לבן ומים.',
  ]);
}

function sendGrow(st) {
  const g = st.grow;
  g.awaiting = true;
  if (g.day === 1) {
    push(st, g.next, { from: 'noa', kind: 'step', stage: 'grow', title: 'מחמצת, יום 1', lines: [
      'בצנצנת נקייה מערבבים 50 גרם קמח מלא ו־50 גרם מים פושרים.',
      'מכסים בחופשיות ומשאירים במקום חמים, 24°–26° אם אפשר.',
    ] });
    return ask(st, 'growDay1', [opt('done', 'סיימתי')]);
  }
  push(st, g.next, { from: 'noa', kind: 'step', stage: 'grow', title: `מחמצת, יום ${g.day}`, lines: ['מה רואים בצנצנת מאז האתמול?'] });
  ask(st, 'grow', CHECKS.grow.map((c) => opt(c.id, c.label, { art: c.art })), { photo: true, grid: true });
}

const FEED_DAILY = 'מאכילים: משליכים את רוב המחמצת ומשאירים 50 גרם. מוסיפים 25 גרם קמח מלא, 25 גרם קמח לבן ו־50 גרם מים.';

function nextGrowDay(st, now) {
  const g = st.grow;
  g.awaiting = null;
  g.day++;
  const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(20, 0, 0, 0);
  g.next = d.getTime();
  st.prompt = null;
}

function answerGrow(st, now, id, label, art) {
  const g = st.grow;
  me(st, now, label, { art });
  if (st.prompt.key === 'growDay1') {
    nextGrowDay(st, now);
    return say(st, now, `מחר ${hm(g.next)} אשאל מה קורה בצנצנת.`);
  }
  const lines = [];
  if (id === 'double' && g.day <= 4) {
    lines.push('תפיחה בימים הראשונים מטעה: אלה חיידקים ראשונים, עוד לא שמרים. ממשיכים כרגיל.');
    g.doubles = 0;
  } else if (id === 'double') {
    g.doubles++;
    if (g.doubles >= 2) {
      g.done = true;
      g.awaiting = null;
      st.prompt = null;
      st.profile.starter = 'counter';
      say(st, now, ['המחמצת מוכנה: הכפילה את עצמה פעמיים ברצף.', FEED_DAILY, 'מכאן מתכננים את הלחם הראשון.']);
      st.phase = 'setup';
      return askKitchen(st, now);
    }
    lines.push('יפה. עוד יום אחד כזה, והמחמצת מוכנה.');
  } else {
    g.doubles = 0;
    if (id === 'none' && g.day >= 4 && g.day < 8) lines.push('בימים 3–5 מחמצת חדשה נרגעת לפעמים. זה שלב רגיל.');
    else if (id === 'none' && g.day >= 8) lines.push('המחמצת איטית. מעבירים אותה למקום חמים יותר, ומאכילים בקמח מלא בלבד ליומיים.');
    else lines.push('זה צפוי בשלב הזה.');
  }
  lines.push(FEED_DAILY);
  nextGrowDay(st, now);
  lines.push(`מחר ${hm(g.next)} אשאל שוב.`);
  say(st, now, lines);
}

// ---- input -----------------------------------------------------------------------------------

// The baker tapped a quick reply.
export function answer(st, now, id) {
  const p = st.prompt;
  if (!p) return false;
  const o = p.options.find((x) => x.id === id);
  if (!o) return false;
  const label = o.sub && !p.grid ? `${o.label} (${o.sub})` : o.label;
  const key = p.key;
  if (key === 'starter') {
    me(st, now, label);
    st.profile.starter = id;
    if (id === 'fridge') {
      say(st, now, 'מתי האכלתם אותה לאחרונה?');
      return ask(st, 'fridgeAge', [opt('week', 'עד שבוע'), opt('twoweeks', 'שבוע עד שבועיים'), opt('more', 'יותר משבועיים')], { step: [1, 4] });
    }
    if (id === 'none') {
      say(st, now, 'אפשר לגדל מחמצת בבית, או לבקש כף מחמצת פעילה מחבר או ממאפייה.');
      return ask(st, 'noStarter', [opt('grow', 'נגדל מחמצת'), opt('friend', 'אבקש מחבר')]);
    }
    return askKitchen(st, now);
  }
  if (key === 'fridgeAge') {
    me(st, now, label);
    st.profile.fridgeAge = id;
    const w = wakeCount(st.profile) + (st.profile.extraWake || 0);
    say(st, now, w === 1 ? 'אז נתחיל בהאכלת התעוררות אחת.' : `אז נתחיל ב־${w === 2 ? 'שתי' : w} האכלות התעוררות.`);
    if (st.history.length) return askKitchen(st, now, true);
    return askKitchen(st, now);
  }
  if (key === 'noStarter') {
    me(st, now, label);
    if (id === 'grow') {
      startGrow(st, now);
      st.prompt = null;
      tick(st, now);
      if (!st.grow.awaiting) say(st, now, `נתחיל ${when(st.grow.next, now)}.`);
      return;
    }
    say(st, now, 'מבקשים כ־2 כפות מחמצת פעילה, שהואכלה ביממה האחרונה. כשתהיה אצלכם, לחצו כאן.');
    return ask(st, 'friendWait', [opt('have', 'יש לי מחמצת')]);
  }
  if (key === 'friendWait') {
    me(st, now, label);
    st.profile.starter = 'counter';
    return askKitchen(st, now);
  }
  if (key === 'kitchen') {
    me(st, now, label);
    st.profile.kitchen = id;
    if (st.history.length && st.profile.away) return askEat(st, now);
    return askAway(st, now);
  }
  if (key === 'away') {
    me(st, now, label);
    st.profile.away = id;
    return askEat(st, now);
  }
  if (key === 'eat' || key === 'eatHour') {
    me(st, now, label);
    if (id === 'other') { say(st, now, 'באיזה יום?'); return askEatDay(st, now); }
    return proposePlan(st, now, Number(id.split(':')[1]));
  }
  if (key === 'eatDay') {
    me(st, now, label);
    return askEatHour(st, now, Number(id.split(':')[1]));
  }
  if (key === 'confirm') {
    me(st, now, label);
    if (id === 'other') { say(st, now, 'באיזה יום?'); return askEatDay(st, now); }
    beginBake(st, now);
    return tick(st, now);
  }
  if (key === 'step') { answerStep(st, now, id, o.label); return tick(st, now); }
  if (key === 'later' || key === 'awayFor') { answerLater(st, now, id, o.label); return tick(st, now); }
  if (key.startsWith('check:')) { answerCheck(st, now, key.slice(6), id, o.label, o.art); return tick(st, now); }
  if (key === 'grow' || key === 'growDay1') { answerGrow(st, now, id, o.label, o.art); return tick(st, now); }
  if (key === 'again') {
    me(st, now, label);
    if (id === 'yes') return nextBake(st, now);
    say(st, now, 'כשתרצו, כתבו כאן או לחצו "נאפה שוב".');
    return ask(st, 'again', [opt('yes', 'נאפה שוב')]);
  }
  return false;
}

// What Noa knows about where the bake stands, for diagnose().
function context(st) {
  const s = currentStep(st);
  const b = st.bake;
  return {
    stage: s ? s.stage : null,
    awaiting: !!(b && b.awaiting),
    growing: !!(st.grow && !st.grow.done),
    after: (id) => !!(b && b.steps.find((x) => x.id === id && x.status === 'done')),
  };
}

// The baker typed something.
export function text(st, now, raw) {
  const t = raw.trim();
  if (!t) return;
  me(st, now, t);
  const r = diagnose(t, context(st));
  if (r) say(st, now, r.lines, { topic: r.topic });
  else say(st, now, ['אני מנטורית מדומה ומבינה רק נושאים שנכתבו מראש. אולי אחד מאלה?'], { chips: TOPICS });
}

// The baker sent a photo (a data URL, already shrunk).
export function photo(st, now, src) {
  me(st, now, '', { kind: 'photo', src });
  if (st.bake) st.bake.photos.push(src);
  const p = st.prompt;
  if (p && (p.key.startsWith('check:') || p.key === 'grow')) {
    say(st, now, 'קיבלתי. אני מנטורית מדומה ואיני מנתחת תמונות. בחרו למטה מה הכי דומה למה שרואים.');
  } else {
    say(st, now, 'שמרתי את התמונה. היא תופיע בסיכום של הלחם.');
  }
}

// Rows of the plan: one per time at home, for the plan message and the side panel.
export function visits(steps) {
  const out = [];
  for (const s of steps) {
    const key = s.id.startsWith('wake') ? s.id : s.stage;
    let v = out.find((x) => x.key === key);
    if (!v) { v = { key, stage: s.stage, from: s.at, to: s.at, steps: [] }; out.push(v); }
    v.to = Math.max(v.to, s.at);
    v.steps.push(s);
  }
  return out.map((v) => ({ ...v, name: STAGES[v.stage].name, flex: STAGES[v.stage].flex, span: v.to - v.from + 10 * MIN }));
}

export { FRIDGE, sameDay };
