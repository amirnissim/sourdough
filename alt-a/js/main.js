// Alternative A, "the coach": screens and events. Every screen is rendered from here.
import * as E from '../../js/engine.js';
import * as C from './coach.js';
import * as A from './art.js';
import * as S from './store.js';
import { W, w, T } from './words.js';

let st = S.load();
const ui = { draft: null, open: {}, peek: null, cp: {}, db: {}, sim: false, waitPick: {} };
const now = () => Date.now() + (st.clock || 0);
const commit = () => { S.save(st); render(); };
const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- helpers ----------
const time = (ms) => E.fmtTime(ms);
function when(ms) {
  const d = E.fmtDay(ms, now());
  return `${d} ${time(ms)}`;
}
const active = () => st.bakes.find((b) => b.status === 'active') || null;
const doneBakes = () => st.bakes.filter((b) => b.status === 'done');
const lastDone = () => doneBakes().slice(-1)[0] || null;
const nextN = () => doneBakes().length + 1;
function lessonOf(n) {
  if (n <= C.LESSONS.length) return C.lessonOf(n);
  return { n, key: 'practice', title: `לחם ${n}`, skill: '', tip: '', focus: [] };
}
const nextChange = () => { const b = lastDone(); return b?.debrief ? C.CHANGES[b.debrief.change] : null; };
const stepWhy = (s) => T[`why.${s.type}`] || '';
const stepStart = (s) => T[`cond.${s.type}.start`] || '';
const stepDone = (s) => T[`cond.${s.type}.done`] || '';
const fig = (svg, cap = W['today.illus']) => `<figure class="art">${svg}<figcaption>${cap}</figcaption></figure>`;

// ---------- shell ----------
function header() {
  const b = active();
  const n = b ? b.n : nextN();
  const showChip = st.profile && (b || doneBakes().length);
  return `<header class="top">
    <a class="brand" href="#/"><span class="mark" aria-hidden="true">${A.loaf({ shape: 'tall' })}</span><span>${W['app.name']}</span></a>
    ${showChip ? `<a class="chip lesson-chip" href="#/path">${esc(lessonOf(n).title)}</a>` : ''}
    <button class="sim-btn" data-act="sim" aria-expanded="${ui.sim}">${W['sim.badge']}${st.clock ? ` · ${time(now())}` : ''}</button>
  </header>`;
}

function simSheet() {
  if (!ui.sim) return '';
  return `<div class="sheet-back" data-act="sim"></div><section class="sheet" role="dialog" aria-label="${W['sim.title']}">
    <h2>${W['sim.title']}</h2>
    <p class="muted small">${W['sim.note']}</p>
    <p><strong>${w('sim.now', { when: when(now()) })}</strong></p>
    <div class="row wrap">
      <button class="btn" data-act="clock" data-mins="60">${W['sim.hour']}</button>
      <button class="btn" data-act="clock" data-mins="1440">+ יום</button>
      ${active() ? `<button class="btn" data-act="clock-next">${W['sim.next']}</button>` : ''}
      ${st.clock ? `<button class="btn ghost" data-act="clock-real">${W['sim.real']}</button>` : ''}
    </div>
    <hr>
    <div class="row wrap">
      <button class="btn ghost" data-act="sample">${W['sim.sample']}</button>
      <button class="btn ghost danger" data-act="reset">${W['sim.reset']}</button>
    </div>
  </section>`;
}

// ---------- welcome ----------
function welcome() {
  return `<main class="welcome">
    <section class="hero">
      <div class="hero-art">${A.loaf({ shape: 'tall' })}</div>
      <h1>${W['welcome.title']}</h1>
      <p class="lead">${W['welcome.lead']}</p>
      <ol class="promise">
        <li><span class="num">1</span>${W['welcome.p1']}</li>
        <li><span class="num">2</span>${W['welcome.p2']}</li>
        <li><span class="num">3</span>${W['welcome.p3']}</li>
      </ol>
      <div class="cta">
        <a class="btn primary big" href="#/q/1">${W['welcome.start']}</a>
        <button class="btn ghost" data-act="sample">${W['welcome.sample']}</button>
      </div>
      <p class="small muted center">${W['welcome.sampleNote']}</p>
    </section>
    ${pathCard()}
  </main>`;
}

// ---------- onboarding ----------
function draft() {
  if (!ui.draft) ui.draft = { ...(st.profile || C.PROFILE_DEFAULT) };
  return ui.draft;
}
function qShell(n, title, note, body, nextHref, canNext = true) {
  return `<main class="q-screen">
    <p class="eyebrow">${w('q.step', { n })}</p>
    <div class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>
    <h1>${title}</h1>
    <p class="muted">${note}</p>
    ${body}
    <div class="row q-nav">
      ${n > 1 ? `<a class="btn ghost" href="#/q/${n - 1}">${W['q.back']}</a>` : '<span></span>'}
      ${nextHref ? `<a class="btn primary ${canNext ? '' : 'disabled'}" href="${nextHref}" ${canNext ? '' : 'aria-disabled="true"'}>${W['q.next']}</a>` : ''}
    </div>
  </main>`;
}
function choice(act, val, label, sub, on, art = '') {
  return `<button class="choice ${art ? 'with-art' : ''}" data-act="${act}" data-val="${val}" aria-pressed="${on}">${art ? `<span class="c-art">${art}</span>` : ''}<span class="c-label">${label}</span>${sub ? `<span class="c-sub">${sub}</span>` : ''}</button>`;
}
function q1() {
  const d = draft();
  const opts = ['week', 'twoWeeks', 'more'].map((k) => choice('age', k, W[`q.starter.${k}`], '', d.has !== false && d.age === k && d.picked1));
  opts.push(choice('age', 'none', W['q.starter.none'], '', d.has === false));
  return qShell(1, W['q.starter'], W['q.starter.note'], `<div class="choices col">${opts.join('')}</div>`, d.has === false ? '#/starter-start' : '#/q/2', !!d.picked1);
}
function q2() {
  const d = draft();
  const opts = E.KITCHEN.map((k) => choice('season', k, T[`kitchen.${k}`], T[`kitchen.${k}.range`], d.season === k));
  return qShell(2, W['q.kitchen'], W['q.kitchen.note'], `<div class="choices three">${opts.join('')}</div>`, '#/q/3');
}
function q3() {
  const d = draft();
  const n = active() ? active().n : nextN();
  const change = nextChange();
  const t = now();
  const picks = C.eatChoices(d, n, change, t, 4);
  if (!d.eatAt || d.eatAt <= t) d.eatAt = picks[0];
  const cards = picks.map((p) => {
    const pl = C.makePlan(d, n, change, p, t);
    return choice('eat', p, `${E.fmtDay(p, t)} ${time(p)}`, w('q.eat.sub', { start: when(pl.steps[0].at), n: homeCount(pl.steps) }), d.eatAt === p);
  });
  // Another time: a day and an hour.
  const days = Array.from({ length: 10 }, (_, i) => { const x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + i + 1); return x.getTime(); });
  const sel = new Date(d.eatAt);
  const selDay = new Date(sel); selDay.setHours(0, 0, 0, 0);
  const hrs = []; for (let h = 7; h <= 22; h++) { hrs.push(`${String(h).padStart(2, '0')}:00`); hrs.push(`${String(h).padStart(2, '0')}:30`); }
  const custom = !picks.includes(d.eatAt);
  const pl = C.makePlan(d, n, change, d.eatAt, t);
  const night = C.nightSteps(pl.steps);
  const warn = pl.tooSoon ? W['q.eat.tooSoon'] : night.length ? w('q.eat.night', { steps: night.map((s) => `${s.title} ${time(s.at)}`).join(', ') }) : '';
  const kitchenLine = st.profile ? `<p class="small muted">${T['wizard.kitchenQ']} <strong>${T[`kitchen.${d.season}`]}</strong> · <a href="#/q/2">${T['common.change'] || 'שינוי'}</a></p>` : '';
  const body = `${kitchenLine}<div class="choices col">${cards.join('')}</div>
    <details class="other" ${custom ? 'open' : ''}><summary>${W['q.eat.other']}</summary>
      <div class="row">
        <label>${W['q.eat.day']} <select data-act="eat-day">${days.map((x) => `<option value="${x}" ${x === selDay.getTime() ? 'selected' : ''}>${E.fmtDay(x, t)} ${new Date(x).getDate()}.${new Date(x).getMonth() + 1}</option>`).join('')}</select></label>
        <label>${W['q.eat.time']} <select data-act="eat-time">${hrs.map((h) => `<option ${h === time(d.eatAt) ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
      </div>
    </details>
    ${warn ? `<p class="warn">${esc(warn)}</p>` : ''}`;
  return qShell(3, W['q.eat'], W['q.eat.note'], body, pl.tooSoon ? '' : '#/plan', !pl.tooSoon);
}
function homeCount(steps) {
  return E.homeBlocks(steps.filter((s) => s.type !== 'eat')).length;
}

// ---------- plan preview ----------
function planPreview() {
  const d = draft();
  if (!d.eatAt) { location.hash = '#/q/3'; return ''; }
  const n = nextN();
  const lesson = lessonOf(n);
  const change = nextChange();
  const pl = C.makePlan(d, n, change, d.eatAt, now());
  const r = pl.recipe;
  const recipe = `<section class="card recipe"><h3>${W['plan.recipe']}</h3>
    <table>${r.rows.filter((x) => !x.optional).map((x) => `<tr><td>${esc(x.name)}</td><td class="num">${x.grams} גרם</td></tr>`).join('')}</table>
    <p class="small muted">${w('plan.water', { n: pl.water })} · ${T['method.pot']} · ${T[`kitchen.${d.season}`]}</p></section>`;
  return `<main class="plan-screen">
    <section class="card plan-head">
      <p class="eyebrow">${esc(lesson.title)}</p>
      <h1>${w('plan.eat', { when: when(d.eatAt) })}</h1>
      <p class="muted">${w('plan.home', { n: homeCount(pl.steps) })}</p>
      ${dayStrip(pl.steps)}
      ${change ? changeNote(change) : ''}
      ${lesson.tip ? `<div class="focus"><span class="tag">${W['plan.focus']}</span> <strong>${esc(lesson.skill)}</strong><p>${esc(lesson.tip)}</p></div>` : ''}
      <div class="row">
        <button class="btn primary big" data-act="start">${W['plan.start']}</button>
        <a class="btn ghost" href="#/q/3">${W['plan.other']}</a>
      </div>
    </section>
    <div class="plan-grid">
      ${timeline({ steps: pl.steps, done: {}, n }, true)}
      ${recipe}
    </div>
  </main>`;
}
function changeNote(change) {
  return `<div class="change"><span class="tag accent">${W['plan.change']}</span> <strong>${esc(change.title)}</strong><p>${esc(change.tip)}</p></div>`;
}

// The plan as days: when you're needed (dark marks) and when you're free, night shaded. Time runs
// from right to left, as the text does.
function dayStrip(steps, done = {}) {
  const t = now();
  const first = new Date(steps[0].at); first.setHours(0, 0, 0, 0);
  const eat = steps.find((s) => s.type === 'eat');
  const last = new Date(eat.at); last.setHours(0, 0, 0, 0);
  const DAYMS = 24 * E.HOUR;
  const pct = (ms, d0) => Math.max(0, Math.min(100, ((ms - d0) / DAYMS) * 100));
  const rows = [];
  for (let d0 = first.getTime(); d0 <= last.getTime(); d0 = new Date(new Date(d0).setDate(new Date(d0).getDate() + 1)).getTime()) {
    const d1 = d0 + DAYMS;
    const marks = steps.filter((s) => s.presence && s.at < d1 && s.at + (s.dur || 5) * E.MIN > d0).map((s) => {
      const a = pct(s.at, d0), b = pct(s.at + Math.max(s.dur || 5, 15) * E.MIN, d0);
      return `<i class="m ${done[s.id] ? 'done' : ''}" style="inset-inline-start:${a}%;width:${Math.max(b - a, 1.2)}%" title="${time(s.at)} ${esc(s.title)}"></i>`;
    }).join('');
    const eatMark = eat.at >= d0 && eat.at < d1 ? `<i class="eat" style="inset-inline-start:${pct(eat.at, d0)}%" title="${time(eat.at)}"></i>` : '';
    const nowMark = t >= d0 && t < d1 ? `<i class="nowline" style="inset-inline-start:${pct(t, d0)}%"></i>` : '';
    const homeN = steps.filter((s) => s.presence && s.at >= d0 && s.at < d1).length;
    rows.push(`<div class="ds-row"><span class="ds-day">${E.fmtDay(d0 + 12 * E.HOUR, t)}</span>
      <div class="ds-bar"><i class="night" style="inset-inline-start:0;width:${700 / 24}%"></i><i class="night" style="inset-inline-start:${2300 / 24}%;width:${100 / 24}%"></i>${marks}${eatMark}${nowMark}</div>
      <span class="ds-n">${homeN ? w('ds.steps', { n: homeN }) : ''}</span></div>`);
  }
  return `<div class="daystrip" aria-hidden="true">${rows.join('')}
    <div class="ds-row ds-axis"><span class="ds-day"></span><div class="ds-ticks">${[6, 12, 18].map((h) => `<span style="inset-inline-start:${h / 24 * 100}%">${String(h).padStart(2, '0')}:00</span>`).join('')}</div><span class="ds-n"></span></div>
    <p class="ds-key small muted"><i class="k m"></i>${W['ds.home']} <i class="k night"></i>${W['ds.night']} <i class="k eat"></i>${W['ds.eat']}</p></div>`;
}

// The plan as five stages, each with one sentence and its steps.
function timeline(bake, preview = false) {
  const t = now();
  const sd = preview ? null : C.standing(bake, t);
  const cur = sd?.next?.id;
  const groups = C.stages(bake.steps);
  return `<section class="card timeline" aria-label="${W['today.plan.title']}">
    <h2>${W['today.plan.title']}</h2>
    ${preview ? '' : dayStrip(bake.steps, bake.done)}
    <ol class="stages">${groups.map((g) => {
      const tasks = g.steps.filter((s) => s.presence);
      const allDone = tasks.length && tasks.every((s) => bake.done[s.id]);
      const isCur = tasks.some((s) => s.id === cur);
      const open = preview ? false : (ui.open[g.key] ?? isCur);
      return `<li class="stage ${C.FLEX[g.key] ? 'flex' : 'fixed'} ${allDone ? 'done' : ''} ${isCur ? 'cur' : ''}">
        <button class="stage-head" data-act="stage" data-key="${g.key}" aria-expanded="${open}">
          <span class="s-dot" aria-hidden="true"></span>
          <span class="s-name">${W[`stage.${g.key}`]}</span>
          <span class="s-when">${g.start < Infinity ? `${E.fmtDay(g.start, t)} ${time(g.start)}` : ''}</span>
        </button>
        <p class="s-why">${W[`plan.stageWhy.${g.key}`]} <span class="s-flex">${C.FLEX[g.key] ? W['plan.flex'] : W['plan.fixed']}</span></p>
        ${open || preview ? `<ul class="steps">${g.steps.filter((s) => s.presence || s.type === 'wait').map((s) => {
          if (s.type === 'wait') return `<li class="wait"><span>${esc(s.title)}</span></li>`;
          const done = bake.done[s.id];
          return `<li class="${done ? 'done' : ''} ${s.id === cur ? 'cur' : ''}"><span class="t">${time(s.at)}</span><span>${esc(s.title)}</span>${done ? '<span class="ok" aria-label="בוצע">✓</span>' : ''}</li>`;
        }).join('')}</ul>` : ''}
      </li>`;
    }).join('')}</ol>
  </section>`;
}

// ---------- today ----------
function today() {
  const b = active();
  if (!b) return nextLoafScreen();
  const t = now();
  const sd = C.standing(b, t);
  let card;
  if (sd.phase === 'now' || (sd.next && ui.peek === sd.next.id)) card = nowCard(b, sd);
  else if (sd.phase === 'wait') card = waitCard(b, sd);
  else if (sd.phase === 'cooling') card = `<section class="card now-card cooling"><p class="eyebrow">${W['today.cooling']}</p><h1>${w('today.slice', { time: time(sd.eat.at) })}</h1>${fig(A.stepArt({ type: 'bake' }))}<p>${esc(stepWhy({ type: 'eat' }))}</p></section>`;
  else card = `<section class="card now-card eat"><p class="eyebrow">${W['today.sliceNow']}</p><h1>${W['today.debrief']}</h1><p>${W['today.debriefNote']}</p>${fig(A.crumb({ kind: 'even' }))}<a class="btn primary big" href="#/debrief">${W['db.title']}</a></section>`;
  const lesson = lessonOf(b.n);
  return `<main class="today">
    <div class="col-main">
      ${b.sample ? `<p class="sample-note">${W['sample.badge']}</p>` : ''}
      ${card}
      ${b.change && !(sd.next && (sd.phase === 'now' || ui.peek === sd.next.id) && (b.change.step === sd.next.id || b.change.step === sd.next.type)) ? `<section class="card slim">${changeNote(b.change)}</section>` : ''}
      ${logCard(b)}
    </div>
    <aside class="col-side">
      <section class="card slim lesson"><p class="eyebrow">${esc(lesson.title)}</p><p><strong>${esc(lesson.skill)}</strong></p><p class="small">${esc(lesson.tip)}</p>
        <p class="small muted">${w('plan.eat', { when: when(sd.eat.at) })}</p></section>
      ${timeline(b)}
      ${pathCard()}
      <button class="link danger small" data-act="cancel">${T['common.cancel'] || 'ביטול'} האפייה</button>
    </aside>
  </main>`;
}

function logCard(b) {
  if (!b.log?.length) return '';
  return `<section class="card slim log"><h3>${W['today.log']}</h3><ul>${b.log.map((l) => `<li><span class="t">${time(l.at)}</span> ${esc(logText(l))}</li>`).join('')}</ul></section>`;
}
function logText(l) {
  if (l.key === 'log.waited') {
    const where = l.moved ? w('log.where.moved', { d: C.dur(l.moved * E.MIN) }) : W['log.where.absorbed'];
    return w('log.waited', { d: C.dur(l.mins * E.MIN), where });
  }
  if (l.key === 'log.reshape') return W['log.reshape'];
  if (l.key === 'log.moved') return w('log.moved', { d: C.dur(l.mins * E.MIN), where: l.moved ? w('log.where.moved', { d: C.dur(l.moved * E.MIN) }) : W['log.where.absorbed'] });
  return '';
}

function tips(b, s) {
  const out = [];
  const ch = b.change;
  if (ch && (ch.step === s.id || ch.step === s.type)) out.push(`<div class="change"><span class="tag accent">${W['today.yourChange']}</span> <strong>${esc(ch.title)}</strong><p>${esc(ch.tip)}</p></div>`);
  const l = lessonOf(b.n);
  if (l.focus?.includes(s.id) || l.focus?.includes(s.type)) out.push(`<div class="focus"><span class="tag">${W['today.focusTip']}</span> <strong>${esc(l.skill)}</strong><p>${esc(l.tip)}</p></div>`);
  return out.join('');
}

function nowCard(b, sd) {
  const s = sd.next;
  const t = now();
  const stage = W[`stage.${C.stageKey(s)}`];
  const cp = C.checkpointFor(s.id);
  const ans = cp ? b.checks[cp.key] : null;
  // The question is open if never answered, or the last answer was "not yet" and the wait is over.
  const ask = cp && (!ans || (ans.answer === cp.wait && t >= s.at - 10 * E.MIN && !ui.cp[s.id]));
  const picked = ui.cp[s.id];
  let cpHtml = '';
  if (cp && (ask || picked)) cpHtml = checkpoint(b, s, cp, picked);
  else if (cp && ans) cpHtml = `<p class="answered">${w('cp.answered', { a: W[`cp.${cp.key}.${ans.answer}`] })} · ${W[`cp.reply.${cp.key}.${ans.answer}`]}</p>`;
  const blocked = cp && (ask && (!picked || picked === cp.wait));
  const late = sd.late > 20 ? `<p class="late">${w('today.late', { d: C.dur(sd.late * E.MIN) })} <button class="link" data-act="move-rest" data-mins="${Math.ceil(sd.late / 15) * 15}">${w('today.moveRest', { d: C.dur(Math.ceil(sd.late / 15) * 15 * E.MIN) })}</button></p>` : '';
  const start = stepStart(s), done = stepDone(s);
  const whyBox = `<div class="why-box">
        <h3>${W['today.why']}</h3><p>${esc(stepWhy(s))}</p>
        ${start ? `<h3>${W['today.startWhen']}</h3><p>${esc(start)}</p>` : ''}
        ${done ? `<h3>${W['today.doneWhen']}</h3><p>${esc(done)}</p>` : ''}
      </div>`;
  return `<section class="card now-card">
    <div class="now-top"><span class="tag now">${W['today.now']} · ${stage}</span><span class="small muted">${w('today.progress', { a: sd.doneCount + 1, b: sd.total })}</span></div>
    <h1>${esc(s.title)}</h1>
    <p class="when">${when(s.at)}</p>
    ${late}
    ${s.detail ? `<p class="detail">${esc(s.detail)}</p>` : ''}
    ${cp ? `${cpHtml}${tips(b, s)}<details class="why-more"><summary>${W['today.whyMore']}</summary>${whyBox}</details>`
      : `<div class="now-body">${fig(A.stepArt(s), `${W['today.look']} · ${W['today.illus']}`)}${whyBox}</div>${tips(b, s)}`}
    ${blocked ? '' : `<button class="btn primary big done-btn" data-act="done" data-id="${s.id}">${W['today.done']}</button>`}
  </section>`;
}

function checkpoint(b, s, cp, picked) {
  const opts = cp.options.map((o) => choice('cp', o, W[`cp.${cp.key}.${o}`], W[`cp.${cp.key}.${o}.sub`], picked === o, A.CHOICE_ART[`${cp.key}.${o}`]())).join('');
  let reply = '';
  if (picked) {
    reply = `<p class="reply">${W[`cp.reply.${cp.key}.${picked}`]}</p>`;
    if (picked === cp.wait && cp.key !== 'shape') {
      const mins = ui.waitPick[s.id] || 30;
      const pv = C.shiftFrom(b.steps, s.id, mins);
      const eat = pv.steps.find((x) => x.type === 'eat').at;
      reply += `<div class="wait-pick"><p><strong>${W['cp.howLong']}</strong></p>
        <div class="seg">${[30, 60, 90].map((m) => `<button class="seg-b" data-act="wait-pick" data-mins="${m}" aria-pressed="${m === mins}">${C.dur(m * E.MIN)}</button>`).join('')}</div>
        <p class="small">${pv.moved ? w('cp.moved', { time: when(eat) }) : w('cp.absorbed', { time: when(eat) })}</p>
        <button class="btn primary" data-act="wait-apply" data-mins="${mins}">${w('cp.apply', { d: C.dur(mins * E.MIN) })}</button></div>`;
    }
    if (picked === cp.wait && cp.key === 'shape') {
      reply += `<button class="btn primary" data-act="reshape">${W['log.reshape']}</button>`;
    }
  }
  return `<div class="checkpoint"><span class="tag accent">${W['cp.tag']}</span><h2>${W[`cp.q.${cp.key}`]}</h2><div class="choices three pics">${opts}</div>${reply}</div>`;
}

function waitCard(b, sd) {
  const s = sd.next;
  const t = now();
  const wt = sd.waiting;
  const freeUntil = s.at - 10 * E.MIN;
  const waitText = wt ? (T[`wait.${wt.id.replace(/\d+$/, '')}`] || '') : '';
  const waitArt = wt ? (wt.id.startsWith('bulk') ? A.tub({ rise: 0.45, top: 'dome', n: 8 }) : wt.id.startsWith('fridge') ? A.shaped({ state: 'taut' }) : A.jar({ level: 0.55, top: 'dome', n: 10, band: 0.3 })) : '';
  const head = sd.doneCount === 0
    ? `<p class="eyebrow">${W['today.startsAt']}</p><h1 class="free">${when(s.at)}</h1><p class="muted">${w('today.freeFor', { d: C.dur(freeUntil - t) })}</p>`
    : `<p class="eyebrow">${w('today.free', { time: time(freeUntil) })}</p><h1 class="free">${w('today.freeFor', { d: C.dur(freeUntil - t) })}</h1>`;
  return `<section class="card now-card waiting">
    ${head}
    <div class="next-box">
      <span class="tag">${W['today.next']} · ${W[`stage.${C.stageKey(s)}`]}</span>
      <h2>${esc(s.title)}</h2>
      <p class="when">${when(s.at)}</p>
      ${s.detail ? `<p class="detail small">${esc(s.detail)}</p>` : ''}
      <p class="small">${esc(stepWhy(s))}</p>
      <button class="link" data-act="peek" data-id="${s.id}">${W['today.early']}</button>
    </div>
    ${sd.doneCount === 0 ? prepBox(b) : ''}
    ${wt ? `<div class="meanwhile"><div><h3>${W['today.meanwhile']}: ${esc(wt.title)}</h3><p>${esc(waitText)}</p></div>${fig(waitArt)}</div>` : ''}
  </section>`;
}

// Before the first step: what to have at home.
function prepBox(b) {
  const r = C.makePlan(b.profile, b.n, b.change, b.eatAt, b.createdAt).recipe;
  const g = (k) => r.rows.find((x) => x.key === k);
  const need = [g('white'), g('whole'), g('salt')].map((x) => `${esc(x.name)}: ${x.grams} גרם`);
  return `<div class="prep"><h3>${W['prep.title']}</h3>
    <ul>${[...need, W['prep.jar'], W['prep.box'], W['prep.basket'], W['prep.pot']].map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
}

// No bake in progress: the next loaf, with its one change.
function nextLoafScreen() {
  const n = nextN();
  const lesson = lessonOf(n);
  const change = nextChange();
  const last = lastDone();
  return `<main class="today">
    <div class="col-main">
      ${last?.debrief ? resultCard(last, true) : ''}
      <section class="card now-card next-loaf">
        <p class="eyebrow">${W['today.noBake']}</p>
        <h1>${w('today.nextLoaf', { lesson: lesson.title })}</h1>
        <p><strong>${esc(lesson.skill)}</strong></p><p class="muted">${esc(lesson.tip)}</p>
        ${change && !last?.debrief ? changeNote(change) : ''}
        <a class="btn primary big" href="#/q/3" data-act="new-loaf">${W['today.plan']}</a>
      </section>
    </div>
    <aside class="col-side">${pathCard()}</aside>
  </main>`;
}

// ---------- path ----------
function pathCard() {
  const items = [];
  const b = active();
  if (st.starter || st.profile?.has === false) {
    const ready = st.starter?.ready;
    items.push(`<li class="${ready ? 'done' : 'now'}"><a href="#/starter"><span class="p-dot"></span><span class="p-title">${W['path.starter']}</span><span class="p-state">${ready ? W['path.done'] : W['path.now']}</span></a></li>`);
  }
  const count = Math.max(C.LESSONS.length, nextN());
  for (let n = 1; n <= count; n++) {
    const l = lessonOf(n);
    const done = st.bakes.find((x) => x.n === n && x.status === 'done');
    const cur = b && b.n === n;
    const state = done ? 'done' : cur ? 'now' : n === nextN() && !b ? 'next' : 'later';
    const sub = done?.debrief ? `<span class="p-sub">${W[`cause.${done.debrief.cause}`]} → ${C.CHANGES[done.debrief.change].title}</span>` : `<span class="p-sub">${esc(l.skill)}</span>`;
    const href = done ? `#/result/${done.id}` : cur ? '#/' : '#/path';
    items.push(`<li class="${state}"><a href="${href}"><span class="p-dot">${done ? '✓' : n}</span><span class="p-body"><span class="p-title">${esc(l.title)}</span>${sub}</span><span class="p-state">${W[`path.${state}`]}</span></a></li>`);
  }
  return `<section class="card path"><h2>${W['path.title']}</h2><p class="small muted">${W['path.sub']}</p><ol>${items.join('')}</ol></section>`;
}

// ---------- debrief ----------
function debrief() {
  const b = active();
  if (!b) { location.hash = '#/'; return ''; }
  const a = ui.db;
  const qs = Object.entries(C.DEBRIEF).map(([q, opts]) => `<div class="db-q"><h2>${W[`db.q.${q}`]}</h2>
    <div class="choices three pics">${opts.map((o) => choice('db', `${q}:${o}`, W[`db.${q}.${o}`], '', a[q] === o, A.CHOICE_ART[`db.${q}.${o}`]())).join('')}</div></div>`).join('');
  const all = Object.keys(C.DEBRIEF).every((q) => a[q]);
  let res = '';
  if (all) {
    const dx = C.diagnose(a, b.checks);
    res = resultBody({ ...a, ...dx }, b) + `<button class="btn primary big" data-act="db-save">${W['db.save']}</button>`;
  }
  return `<main class="debrief"><section class="card"><p class="eyebrow">${esc(lessonOf(b.n).title)}</p><h1>${W['db.title']}</h1><p class="muted">${W['db.lead']}</p>${qs}</section>
    ${all ? `<section class="card result" id="result">${res}</section>` : ''}</main>`;
}
function resultBody(d) {
  const ch = C.CHANGES[d.change];
  return `<h2>${W['db.result']}</h2>
    <div class="result-pics">${A.CHOICE_ART[`db.shape.${d.shape}`]()}${A.CHOICE_ART[`db.crumb.${d.crumb}`]()}</div>
    <p class="eyebrow">${W['db.cause']}</p><h3 class="cause">${W[`cause.${d.cause}`]}</h3><p>${W[`cause.${d.cause}.why`]}</p>
    ${d.notes?.length ? `<p class="small"><strong>${W['db.seen']}:</strong> ${d.notes.map((n) => W[`note.${n}`]).join(' ')}</p>` : ''}
    <div class="change big-change"><span class="tag accent">${W['db.change']}</span> <strong>${esc(ch.title)}</strong><p>${esc(ch.tip)}</p></div>
    <p class="small muted">${W['db.note']}</p>`;
}
function resultCard(b, compact = false) {
  return `<section class="card result ${compact ? 'compact' : ''}"><p class="eyebrow">${esc(lessonOf(b.n).title)}${b.sample ? ` · ${W['sample.badge']}` : ''}</p>${resultBody(b.debrief, b)}</section>`;
}
function resultScreen(id) {
  const b = st.bakes.find((x) => x.id === id);
  if (!b?.debrief) { location.hash = '#/'; return ''; }
  return `<main class="debrief">${resultCard(b)}<a class="btn ghost" href="#/">${T['common.close'] || 'סגירה'}</a></main>`;
}

// ---------- starter path ----------
const DAY = 24 * E.HOUR;
function dayIndex(t) {
  const s0 = new Date(st.starter.start); s0.setHours(0, 0, 0, 0);
  const d0 = new Date(t); d0.setHours(0, 0, 0, 0);
  return Math.round((d0 - s0) / DAY) + 1;
}
function starterScreen() {
  if (!st.starter) { location.hash = '#/'; return ''; }
  const t = now();
  const n = dayIndex(t);
  const log = st.starter.log || {};
  const todayLog = log[n];
  const part = n === 1 ? 1 : n <= 5 ? 2 : 3;
  const run = streak(log, n);
  const dots = Array.from({ length: Math.max(n, 10) }, (_, i) => {
    const e = log[i + 1];
    return `<li class="${e ? `seen-${e.seen || 'fed'}` : ''} ${i + 1 === n ? 'cur' : ''}"><span>${i + 1}</span></li>`;
  }).join('');
  let body;
  if (st.starter.ready) {
    body = `<h2>${W['st.ready']}</h2><p>${W['st.readyNote']}</p>${fig(A.jar({ level: 0.75, top: 'dome', n: 14, band: 0.35 }))}<a class="btn primary big" href="#/q/2" data-act="starter-bread">${W['st.toBread']}</a>`;
  } else {
    const pics = ['none', 'bubbles', 'doubled'].map((k) => choice('st-seen', k, W[`st.a.${k}`], '', todayLog?.seen === k, A.jar(k === 'none' ? { level: 0.3, n: 0, band: 0.3 } : k === 'bubbles' ? { level: 0.38, n: 7, band: 0.3 } : { level: 0.64, top: 'dome', n: 14, band: 0.3 }))).join('');
    body = `<span class="tag now">${w('st.today', { n })}</span>
      <h2>${esc(T[`starter.day.${part}`])}</h2>
      <p class="detail">${esc(T[`starter.day.${part}.do`])}</p>
      <p><strong>${T['starter.expect']}</strong> ${esc(T[`starter.day.${part}.expect`])}</p>
      ${n > 1 && !todayLog?.seen ? `<div class="checkpoint"><span class="tag accent">${W['cp.tag']}</span><h2>${W['st.q']}</h2><div class="choices three pics">${pics}</div></div>`
        : todayLog?.fed ? `<p class="reply">${W['st.wait']}${n > 1 ? ` · ${w('st.progress', { n: Math.max(0, 2 - run) })}` : ''}</p>`
        : `<button class="btn primary big" data-act="st-fed">${W['st.fed']}</button>`}`;
  }
  return `<main class="starter"><section class="card"><p class="eyebrow">${W['path.starter']}</p><h1>${W['st.title']}</h1><p class="muted">${W['st.lead']}</p>
    <ol class="days">${dots}</ol></section>
    <section class="card now-card">${body}</section>
    <section class="card slim"><p class="small">${esc(T[`starter.${st.profile?.season || 'winter'}`] || '')}</p></section></main>`;
}
function streak(log, n) {
  let c = 0;
  for (let i = n; i >= 1; i--) {
    if (log[i]?.seen === 'doubled') c++;
    else if (i === n && !log[i]?.seen) continue; // today not answered yet
    else break;
  }
  return c;
}

// ---------- render & routes ----------
function render() {
  const h = location.hash || '#/';
  let body;
  const m = h.match(/^#\/(\w[\w-]*)?\/?(.*)$/) || [];
  const route = m[1] || '';
  const arg = m[2] || '';
  if (!route && !st.profile && !st.bakes.length) body = welcome();
  else if (route === 'q') body = arg === '1' ? q1() : arg === '2' ? q2() : q3();
  else if (route === 'plan') body = planPreview();
  else if (route === 'debrief') body = debrief();
  else if (route === 'result') body = resultScreen(arg);
  else if (route === 'path') body = `<main class="narrow">${pathCard()}</main>`;
  else if (route === 'starter') body = starterScreen();
  else if (route === 'starter-start') { startStarter(); return; }
  else if (!st.profile) body = welcome();
  else body = today();
  $app.innerHTML = header() + body + simSheet();
  $app.dataset.route = route || 'today';
}

function startStarter() {
  const d = draft();
  st.profile = { ...d, has: false, age: 'week' };
  const t = new Date(now()); t.setHours(0, 0, 0, 0);
  st.starter = { start: t.getTime(), log: {}, ready: false };
  S.save(st);
  location.hash = '#/starter';
}

function startBake() {
  const d = draft();
  const n = nextN();
  const change = nextChange();
  const pl = C.makePlan(d, n, change, d.eatAt, now());
  st.profile = { season: d.season, age: d.age, flour: d.flour, method: d.method || 'pot', has: d.has };
  st.bakes.push({ id: `b${Date.now()}`, n, profile: st.profile, water: pl.water, change, eatAt: d.eatAt, steps: pl.steps, done: {}, checks: {}, log: [], debrief: null, status: 'active', createdAt: now() });
  ui.draft = null;
  S.save(st);
  location.hash = '#/';
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT') return;
  const act = el.dataset.act;
  const val = el.dataset.val;
  const b = active();
  switch (act) {
    case 'sim': ui.sim = !ui.sim; render(); break;
    case 'clock': st.clock = (st.clock || 0) + Number(el.dataset.mins) * E.MIN; commit(); break;
    case 'clock-real': st.clock = 0; commit(); break;
    case 'clock-next': {
      if (!b) break;
      const sd = C.standing(b, now());
      const target = sd.next ? sd.next.at : sd.eat.at;
      if (target > now()) st.clock += target - now();
      ui.sim = false; commit(); break;
    }
    case 'sample': st = C.sampleState(Date.now()); ui.sim = false; ui.cp = {}; ui.db = {}; S.save(st); location.hash = '#/'; render(); break;
    case 'reset': S.clear(); st = S.fresh(); ui.sim = false; ui.draft = null; ui.cp = {}; ui.db = {}; location.hash = '#/'; render(); break;
    case 'age': {
      const d = draft();
      if (val === 'none') d.has = false; else { d.has = true; d.age = val; }
      d.picked1 = true; render(); break;
    }
    case 'season': draft().season = val; render(); break;
    case 'eat': draft().eatAt = Number(val); render(); break;
    case 'start': startBake(); break;
    case 'stage': ui.open[el.dataset.key] = el.getAttribute('aria-expanded') !== 'true'; render(); break;
    case 'peek': ui.peek = el.dataset.id; render(); break;
    case 'done': {
      b.done[el.dataset.id] = now();
      ui.peek = null;
      const cp = C.checkpointFor(el.dataset.id);
      const picked = ui.cp[el.dataset.id];
      if (cp && picked) b.checks[cp.key] = { answer: picked, at: now() };
      delete ui.cp[el.dataset.id];
      commit(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    }
    case 'cp': {
      const s = C.standing(b, now()).next;
      ui.cp[s.id] = val; render(); break;
    }
    case 'wait-pick': { const s = C.standing(b, now()).next; ui.waitPick[s.id] = Number(el.dataset.mins); render(); break; }
    case 'wait-apply': {
      const s = C.standing(b, now()).next;
      const mins = Number(el.dataset.mins);
      const cp = C.checkpointFor(s.id);
      // The wait counts from now, not from the step's planned time.
      const r = C.shiftFrom(b.steps, s.id, Math.max(mins, Math.round((now() + mins * E.MIN - s.at) / E.MIN)));
      b.steps = r.steps;
      b.checks[cp.key] = { answer: cp.wait, at: now(), wait: mins };
      b.log.push({ at: now(), key: 'log.waited', mins, absorbed: r.absorbed, moved: r.moved });
      delete ui.cp[s.id]; ui.peek = null;
      commit(); break;
    }
    case 'reshape': {
      const s = C.standing(b, now()).next;
      const r = C.shiftFrom(b.steps, s.id, Math.max(10, Math.round((now() + 10 * E.MIN - s.at) / E.MIN)));
      b.steps = r.steps;
      b.checks.shape = { answer: 'slack', at: now() };
      b.log.push({ at: now(), key: 'log.reshape' });
      delete ui.cp[s.id];
      commit(); break;
    }
    case 'move-rest': {
      const s = C.standing(b, now()).next;
      const mins = Number(el.dataset.mins);
      const r = C.shiftFrom(b.steps, s.id, mins);
      b.steps = r.steps;
      b.log.push({ at: now(), key: 'log.moved', mins, absorbed: r.absorbed, moved: r.moved });
      commit(); break;
    }
    case 'db': { const [q, o] = val.split(':'); ui.db[q] = o; render(); if (Object.keys(C.DEBRIEF).every((k) => ui.db[k])) document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }); break; }
    case 'db-save': {
      const dx = C.diagnose(ui.db, b.checks);
      b.debrief = { ...ui.db, ...dx, at: now() };
      b.status = 'done';
      ui.db = {};
      S.save(st); location.hash = '#/'; render(); window.scrollTo(0, 0); break;
    }
    case 'cancel': if (confirm('לבטל את האפייה?')) { st.bakes = st.bakes.filter((x) => x !== b); commit(); } break;
    case 'new-loaf': ui.draft = { ...st.profile }; break;
    case 'st-fed': { const n = dayIndex(now()); st.starter.log[n] = { ...(st.starter.log[n] || {}), fed: now() }; commit(); break; }
    case 'st-seen': {
      const n = dayIndex(now());
      st.starter.log[n] = { ...(st.starter.log[n] || {}), seen: val };
      if (streak(st.starter.log, n) >= 2) st.starter.ready = true;
      commit(); break;
    }
    case 'starter-bread': ui.draft = { ...st.profile, age: 'week', has: true }; break;
    default: break;
  }
});
document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset.act === 'eat-day' || el.dataset.act === 'eat-time') {
    const root = el.closest('.other');
    const day = Number(root.querySelector('[data-act=eat-day]').value);
    const [h, m] = root.querySelector('[data-act=eat-time]').value.split(':').map(Number);
    const d = new Date(day); d.setHours(h, m, 0, 0);
    draft().eatAt = d.getTime();
    render();
  }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ui.sim) { ui.sim = false; render(); } });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
// The clock moves on its own too: refresh once a minute.
setInterval(() => { if (!document.activeElement?.matches('select, input') && !ui.sim) render(); }, 60 * 1000);
render();
