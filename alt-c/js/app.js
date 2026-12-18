// The dough gauge: every screen is rendered here from the state.
import { T, fmtT } from './texts.js';
import { HOUR, MIN, predict, targetRise, risePct, priorRate, nextNudge, recipe, TARGET_POINTS } from './model.js';
import { load, save, reset, now as clock, simHeight, newBake } from './store.js';
import { jar, chart, pokeIcon, crumbIcon, fmtTime, cmOfY, yOfCm } from './draw.js';

let S = load();
save(S);
const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
let ui = { poke: null, result: null, confirm: null };
// Values typed into steppers, kept across re-renders (the clock re-renders every minute).
let form = {};

const NOW = () => clock(S);
let lastPhase = null;
const commit = () => { save(S); render(); };

function dayKey(t) { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }
function when(t) {
  const n = NOW();
  if (dayKey(t) === dayKey(n)) return fmtTime(t);
  if (dayKey(t) === dayKey(n + 24 * HOUR)) return `מחר ${fmtTime(t)}`;
  if (dayKey(t) === dayKey(n - 24 * HOUR)) return `אתמול ${fmtTime(t)}`;
  return `${DAYS[new Date(t).getDay()]} ${fmtTime(t)}`;
}
function range(a, b) {
  return dayKey(a) === dayKey(b) ? `${when(a)}–${fmtTime(b)}` : `${when(a)}–${when(b)}`;
}
function dateShort(t) { const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1}`; }
function duration(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(m / 60), r = m % 60;
  if (!h) return `${r} דקות`;
  const hs = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`;
  return r ? `${hs} ו־${r} דקות` : hs;
}

const PHASE_OF = { feed: 'starter', starter: 'starter', mix: 'bulk', bulk: 'bulk', shape: 'shape', fridge: 'fridge', oven: 'oven', result: 'oven' };

// ---------- shell ----------

function shell(body, route) {
  const n = NOW();
  return `
  <div class="demo" role="note">
    <span class="demo-tag">${T.demo}</span>
    <span class="demo-clock"><span class="dl">${T.demoClock}: </span><b>${when(n)}</b></span>
    <span class="demo-btns">
      <button data-act="plus15">${T.demoPlus15}</button>
      <button data-act="plus">${T.demoPlus}</button>
      <button data-act="reset" class="ghost">${T.demoReset}</button>
    </span>
  </div>
  <header class="top">
    <a href="#/" class="brand"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="3"/><path d="M6 13h12"/><path d="M9 9h3"/></svg>${T.appName}</a>
    <nav>
      <a href="#/" class="${route === 'gauge' ? 'on' : ''}">${T.navGauge}</a>
      <a href="#/log" class="${route === 'log' ? 'on' : ''}">${T.navLog}</a>
      <a href="#/how" class="${route === 'how' ? 'on' : ''}">${T.navHow}</a>
    </nav>
  </header>
  <main class="main route-${route}">${body}${route === 'gauge' && S.active && location.hash !== '#/new' ? `<p class="abandon"><button class="link quiet" data-act="abandon">${T.abandon}</button></p>` : ''}</main>
  ${sheet()}`;
}

function phaseBar(b) {
  const cur = PHASE_OF[b.phase];
  const keys = ['starter', 'bulk', 'shape', 'fridge', 'oven'];
  const ci = keys.indexOf(cur);
  return `<ol class="phases">${keys
    .map((k, i) => {
      const skipped = k === 'starter' && b.starter && b.starter.skipped;
      const cls = i < ci ? 'past' : i === ci ? 'now' : '';
      return `<li class="${cls}${skipped ? ' skipped' : ''}"${i === ci ? ' aria-current="step"' : ''}>${T.phases[k]}</li>`;
    })
    .join('')}</ol>`;
}

// ---------- the gauge ----------

function phaseData(b, phase) {
  const p = b[phase];
  const last = p.ms[p.ms.length - 1];
  const temp = last ? last.temp : p.temp;
  const target = phase === 'starter' ? 100 : targetRise(temp, p.nudge || 0);
  const pred = predict({ phase, tempC: p.temp, start: p.start, measurements: p.ms, target, now: NOW() });
  return { p, last, temp, target, pred };
}

function gauge(b, phase) {
  const { p, last, temp, target, pred } = phaseData(b, phase);
  const n = NOW();
  const h = last ? last.h : p.h0;
  const rise = last ? last.rise : 0;
  const isS = phase === 'starter';
  const ratio = pred.rate / priorRate(phase, p.temp);
  let pace = '';
  if (pred.used >= 2) {
    const pct = Math.round(Math.abs(1 - ratio) * 100);
    pace = pct < 8 ? T.onPace : ratio < 1 ? T.slower(pct) : T.faster(pct);
    if (isS) pace = pace.replace('הבצק איטי', 'המחמצת איטית').replace('הבצק מהיר', 'המחמצת מהירה').replace('הבצק בקצב', 'המחמצת בקצב');
  }

  let state;
  const over = !isS && rise >= target + 15;
  if (pred.reached) {
    state = `<div class="forecast ready${over ? ' over' : ''}">
      <div class="f-kicker">${isS ? T.readyStarter : over ? T.overTitle : T.readyDough}</div>
      <p>${isS ? T.readyStarterBody : over ? T.overBody : T.readyDoughBody}</p>
      <button class="primary big" data-act="${isS ? 'toMix' : 'toShape'}">${isS ? T.toMix : T.toShape}</button>
    </div>`;
  } else {
    const interval = pred.near ? 20 : pred.early - n < 2 * HOUR ? 30 : 60;
    const next = Math.max(n, (last ? last.at : p.start) + interval * MIN);
    state = `<div class="forecast${pred.near ? ' near' : ''}">
      ${pred.near ? `<div class="f-kicker">${T.nearTitle}</div><p class="f-near">${T.nearBody}</p>` : ''}
      <div class="f-row">
        <div class="f-cell main"><span class="f-l">${isS ? T.starterBand : T.readyBand}</span><span class="f-v">${range(pred.early, pred.late)}</span></div>
        ${pred.freeUntil <= n ? '' : `<div class="f-cell"><span class="f-l">${T.freeUntil}</span><span class="f-v sm">${when(pred.freeUntil)}</span></div>`}
      </div>
      <p class="f-note"><span class="est">≈</span> ${T.estimateN(pred.used)}</p>
      <button class="primary big" data-act="measure">${T.measure}</button>
      <p class="f-next">${T.nextMeasure}: <b>${next <= n ? 'עכשיו' : when(next)}</b></p>
    </div>`;
  }

  const folds = !isS ? `<section class="card folds"><h3>${T.folds}</h3><ol>${p.folds
    .map((f, i) => {
      const due = p.start + (i + 1) * 30 * MIN;
      const firstOpen = p.folds.findIndex((x) => !x) === i;
      return `<li class="${f ? 'done' : ''}"><span class="fold-n">${T.foldN(i + 1)}</span><span class="fold-t">${f ? fmtTime(f) : firstOpen && due <= n ? `<b class="due">${T.foldNow}</b>` : T.foldDue(fmtTime(due))}</span>${f ? '<span class="check" aria-label="סומן">✓</span>' : firstOpen ? `<button class="small" data-act="fold" data-i="${i}">${T.done}</button>` : ''}</li>`;
    })
    .join('')}</ol></section>` : '';

  const pts = [{ at: p.start, rise: 0 }, ...p.ms];
  const ch = `<section class="card chart"><h3>${T.chartTitle}</h3>${chart({ start: p.start, pts, pred, now: n, target, labels: { target: T.chartTarget, now: T.chartNow, aria: T.chartTitle }, narrow: window.innerWidth < 600 })}
    <ul class="mlist">${p.ms.slice().reverse().map((m, i) => `<li><span>${when(m.at)}</span><span>${m.h.toFixed(1)} ${T.cm}</span><span>${fmtT(m.temp)}</span><b>${m.rise}%</b>${i === 0 ? `<button class="link undo" data-act="undoMeasure">${T.undo}</button>` : '<span></span>'}</li>`).join('') || `<li class="none">${T.noMeasureYet}</li>`}</ul></section>`;

  return `${phaseBar(b)}${intro()}
  <section class="gauge">
    <div class="gauge-face">
      <h1 class="g-title">${isS ? T.starterTitle : T.bulkTitle}</h1>
      <div class="g-body">
        <div class="jar-wrap">${jar({ h0: p.h0, h, targetPct: target, label: `${rise}%`, phase })}</div>
        <div class="readout">
          <div class="big"><span class="num">${rise}</span><span class="pct">%</span></div>
          <div class="lbl">${isS ? T.riseNow : T.riseNowDough}</div>
          <div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (rise / target) * 100)}%"></i></div>
          <div class="tgt"><span class="tgt-l">${T.target}</span> <b>${isS ? `${T.targetStarter} · 100%` : `${target}%`}</b></div>
          ${isS ? '' : `<div class="tgt-sub">${T.targetFor(temp)}${p.nudge ? ` · <a class="nudge" href="#/log">${T.targetNudged(p.nudge)}</a>` : ''} · <a class="nudge" href="#/how">${T.whyTarget}</a></div>`}
          ${pace && !pred.reached ? `<div class="pace ${ratio < 1 ? 'slow' : 'fast'}">${pace}</div>` : ''}
        </div>
      </div>
      ${state}
      ${pred.reached ? '' : `<button class="link quiet" data-act="early">${T.readyEarly}</button>`}
    </div>
    <div class="gauge-side">${pred.reached ? '' : planCard(b, phase, pred)}${folds}${ch}</div>
  </section>`;
}

function intro() {
  if (S.introSeen) return '';
  return `<section class="intro" aria-labelledby="introT">
    <h2 id="introT">${T.introTitle}</h2>
    <ol>${T.introSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
    <div class="row start"><button class="primary" data-act="introOk">${T.introOk}</button><a class="link" href="#/how">${T.introMore}</a></div>
  </section>`;
}

// The rest of the bake falls out of the forecast: shape when bulk ends, 8–16 hours in the fridge,
// about an hour of oven, two hours of cooling before slicing.
function planCard(b, phase, pred) {
  let shapeA = pred.early, shapeZ = pred.late;
  const rows = [];
  if (phase === 'starter') {
    rows.push(['mix', pred.early, pred.late]);
    // Bulk from the prior alone, at the kitchen temperature plus one degree.
    const t = (b.starter.temp || 21) + 1;
    const bp = predict({ phase: 'bulk', tempC: t, start: pred.eta, measurements: [], target: targetRise(t, S.nudge || 0) });
    shapeA = bp.early; shapeZ = bp.late;
  }
  rows.push(['shape', shapeA, shapeZ]);
  // The fridge absorbs the night: the oven window starts no earlier than 07:00.
  let ovenA = shapeA + 8 * HOUR;
  const ovenZ = shapeZ + 16 * HOUR;
  const hA = new Date(ovenA).getHours();
  if (hA >= 23 || hA < 7) {
    const d = new Date(ovenA);
    if (hA >= 23) d.setDate(d.getDate() + 1);
    d.setHours(7, 0, 0, 0);
    ovenA = Math.min(d.getTime(), ovenZ);
  }
  rows.push(['oven', ovenA, ovenZ]);
  rows.push(['bread', ovenA + 3 * HOUR, null]);
  return `<section class="card plan"><h3>${T.planTitle}</h3><ol>${rows
    .map(([k, a, z]) => `<li class="${k}"><span class="pl">${T.planRows[k]}</span><span class="pv">${z ? range(a, z) : when(a)}</span></li>`)
    .join('')}</ol><p class="muted fine">${T.planNote}</p></section>`;
}

// ---------- other phases ----------

const fmtNum = (v, step) => (step < 0.5 ? Number(v).toFixed(1) : String(Math.round(v * 10) / 10));

function stepper(id, value, step, unit) {
  if (form[id] != null) value = form[id];
  return `<div class="stepper" data-id="${id}" data-step="${step}">
    <button type="button" data-act="dec" aria-label="פחות">−</button>
    <output id="${id}" data-v="${value}"><bdi dir="ltr" class="n">${fmtNum(value, step)}${unit === '°' ? '°' : ''}</bdi>${unit === '°' ? '' : `<span class="u">${unit}</span>`}</output>
    <button type="button" data-act="inc" aria-label="יותר">+</button>
  </div>`;
}

function feedScreen(b) {
  return `${phaseBar(b)}<section class="paper">
    <h1>${T.feedTitle}</h1>
    <ul class="ing">${T.feedItems(20, 40, 40).map((x) => `<li>${x}</li>`).join('')}</ul>
    <ol class="steps">${T.feedSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
    <div class="field"><label>${T.feedHeight}</label>${stepper('h0', 3, 0.1, ` ${T.cm}`)}</div>
    <div class="field"><label>${T.kitchenTemp}</label>${stepper('temp', 21, 0.5, '°')}</div>
    <button class="primary big" data-act="feedDone">${T.feedDone}</button>
  </section>`;
}

function mixScreen(b) {
  const r = recipe(b.flour, b.water);
  const temp = b.starter && b.starter.temp ? b.starter.temp + 1 : 22;
  return `${phaseBar(b)}<section class="paper two">
    <div>
      <h1>${T.mixTitle}</h1>
      <h2>${T.recipeTitle}</h2>
      <table class="recipe">${T.ing(r).map(([a, v]) => `<tr><th>${a}</th><td>${v}</td></tr>`).join('')}</table>
      <ol class="steps">${T.mixSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
    </div>
    <div>
      <h2>${T.jarTitle}</h2>
      <ol class="steps">${T.jarSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
      <div class="field"><label>${T.jarHeight}</label>${stepper('h0', 4, 0.1, ` ${T.cm}`)}</div>
      <div class="field"><label>${T.doughTemp}</label>${stepper('temp', temp, 0.5, '°')}<small>${T.tempHint}</small></div>
      <p class="preview" id="tprev">${T.targetPreview(temp, targetRise(temp, S.nudge))}</p>
      ${S.nudge ? `<p class="tgt-sub">${T.newNudge(S.nudge)}</p>` : ''}
      <button class="primary big" data-act="mixDone">${T.mixDone}</button>
    </div>
  </section>`;
}

function shapeScreen(b) {
  const p = b.bulk;
  const last = p.ms[p.ms.length - 1];
  return `${phaseBar(b)}<section class="paper">
    <h1>${T.shapeTitle}</h1>
    <p class="summary">${T.bulkSummary(last ? last.rise : 0, p.target, last ? last.temp : p.temp)}</p>
    <ol class="steps">${T.shapeSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
    <button class="primary big" data-act="shapeDone">${T.shapeDone}</button>
  </section>`;
}

function fridgeScreen(b) {
  const n = NOW();
  const a = b.shapeAt + 8 * HOUR, z = b.shapeAt + 16 * HOUR;
  const pk = ui.poke;
  const picks = Object.keys(T.poke).map((k) => `<button class="pick${pk === k ? ' on' : ''}" data-act="poke" data-k="${k}" aria-pressed="${pk === k}">${pokeIcon(k)}<span>${T.poke[k][0]}</span></button>`).join('');
  const verdict = pk ? `<div class="verdict ${pk}"><p>${T.poke[pk][1]}</p>${pk === 'fast' ? `<button class="secondary" data-act="pokeAgain">${T.pokeAgain}</button>` : `<button class="primary big" data-act="toOven">${T.toOven}</button>`}</div>` : '';
  return `${phaseBar(b)}<section class="paper">
    <h1>${T.fridgeTitle}</h1>
    <p class="kicker">${T.sinceFridge(duration(n - b.shapeAt))}</p>
    <div class="f-row solo"><div class="f-cell main"><span class="f-l">${T.fridgeWindow}</span><span class="f-v">${range(a, z)}</span></div>
    ${a <= n ? '' : `<div class="f-cell"><span class="f-l">${T.freeUntil}</span><span class="f-v sm">${when(a)}</span></div>`}</div>
    <p class="muted">${T.fridgeBody}</p>
    <h2>${T.pokeTitle}</h2>
    <p>${T.pokeHelp}</p>
    <div class="picks">${picks}</div>
    ${verdict}
  </section>`;
}

function ovenScreen(b) {
  return `${phaseBar(b)}<section class="paper">
    <h1>${T.ovenTitle}</h1>
    <ol class="steps">${T.ovenSteps.map((x) => `<li>${x}</li>`).join('')}</ol>
    <button class="primary big" data-act="ovenDone">${T.ovenDone}</button>
  </section>`;
}

function resultScreen(b) {
  const r = ui.result;
  const picks = Object.keys(T.result).map((k) => `<button class="pick${r === k ? ' on' : ''}" data-act="result" data-k="${k}" aria-pressed="${r === k}">${crumbIcon(k)}<span>${T.result[k][0]}</span></button>`).join('');
  return `${phaseBar(b)}<section class="paper">
    <h1>${T.resultTitle}</h1>
    <p>${T.resultHelp}</p>
    <div class="picks">${picks}</div>
    ${r ? `<div class="verdict ${r}"><p>${T.result[r][1]}</p><button class="primary big" data-act="resultSave">${T.resultSave}</button></div>` : ''}
  </section>`;
}

function doneScreen(b) {
  return `<section class="paper center">
    <h1>${T.doneTitle}</h1>
    <p class="summary">${logLine(b)}</p>
    <p class="big-line">${T.nextBakeLine(b.nextNudge)}</p>
    <div class="row"><button class="primary big" data-act="new">${T.newBake}</button><a class="secondary" href="#/log">${T.navLog}</a></div>
  </section>`;
}

function logLine(b) {
  const last = b.bulk.ms[b.bulk.ms.length - 1];
  return T.doneLine(fmtT(last ? last.temp : b.bulk.temp), last ? last.rise : 0, b.bulk.target, T.resultShort[b.result.choice]);
}

function emptyScreen() {
  return `<section class="paper center empty">
    ${intro()}<div class="empty-jar">${jar({ h0: 4, h: 4, targetPct: null, label: '' })}</div>
    <h1>${T.emptyTitle}</h1>
    <p>${T.emptyBody}</p>
    <button class="primary big" data-act="new">${T.newBake}</button>
  </section>`;
}

function newScreen() {
  return `<section class="paper">
    <h1>${T.newTitle}</h1>
    <h2>${T.newAsk}</h2>
    <div class="choices">
      <button class="choice" data-act="startFeed"><b>${T.newFeed}</b><span>${T.newFeedSub}</span></button>
      <button class="choice" data-act="startMix"><b>${T.newPeak}</b><span>${T.newPeakSub}</span></button>
    </div>
    ${S.nudge ? `<p class="tgt-sub">${T.newNudge(S.nudge)}</p>` : ''}
    <button class="link" data-act="cancelNew">${T.cancel}</button>
  </section>`;
}

// ---------- log & how ----------

function logScreen() {
  const rows = S.history.slice().reverse();
  const a = S.active && S.active.bulk ? S.active : null;
  const bar = (b) => {
    const last = b.bulk.ms[b.bulk.ms.length - 1];
    const rise = last ? last.rise : 0;
    const max = Math.max(120, b.bulk.target + 20, rise + 10);
    return `<div class="lbar" aria-hidden="true"><i style="width:${(rise / max) * 100}%"></i><u style="inset-inline-start:${(b.bulk.target / max) * 100}%"></u></div>`;
  };
  const nx = (b) => (b.nextNudge ? `${b.nextNudge > 0 ? '+' : '−'}${Math.abs(b.nextNudge)}%` : '0');
  const tr = (b, live) => {
    const last = b.bulk.ms[b.bulk.ms.length - 1];
    return `<tr${live ? ' class="live"' : ''}>
      <td>${dateShort(b.bulk.start)}${b.sample ? ` <span class="tag">${T.sample}</span>` : ''}</td>
      <td>${fmtT(last ? last.temp : b.bulk.temp)}</td>
      <td>${b.bulk.target}%</td>
      <td class="rise">${last ? last.rise : 0}%${bar(b)}</td>
      <td>${live ? `<span class="tag live">${T.logInProgress}</span>` : `${T.resultShort[b.result.choice]}<span class="nx">${nx(b)}</span>`}</td>
      <td class="next">${live ? '' : nx(b)}</td>
    </tr>`;
  };
  return `<section class="paper wide">
    <h1>${T.logTitle}</h1>
    <p>${T.logBody}</p>
    <p class="big-line">${T.nudgeNow(S.nudge)}</p>
    ${rows.length || a ? `<div class="table-wrap"><table class="log"><thead><tr>${T.logCols.map((c, i) => `<th${i === 5 ? ' class="next"' : ''}>${c}</th>`).join('')}</tr></thead><tbody>
      ${a ? tr(a, true) : ''}${rows.map((b) => tr(b, false)).join('')}</tbody></table></div>` : `<p class="muted">${T.logEmpty}</p>`}
  </section>`;
}

function howScreen() {
  return `<section class="paper wide how">
    <h1>${T.howTitle}</h1>
    ${T.howParas.map((p) => `<p>${p}</p>`).join('')}
    <h2>${T.howTable}</h2>
    <table class="recipe narrow"><thead><tr>${T.howTableCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>
    ${TARGET_POINTS.map(([t, r]) => `<tr><td>${t}°</td><td>${r}%</td></tr>`).join('')}</tbody></table>
    <p class="muted">${T.howSource} <a href="https://thesourdoughjourney.com/the-mystery-of-percentage-rise-in-bulk-fermentation/" target="_blank" rel="noopener">The Sourdough Journey</a></p>
    <p class="muted">${T.howSim}</p>
  </section>`;
}

// ---------- sheet (measure, confirm) ----------

let M = null; // measure sheet state: { phase, h, temp }

function sheet() {
  if (ui.confirm) {
    return `<div class="scrim" data-act="closeSheet"></div><div class="sheet small" role="dialog" aria-modal="true" aria-label="${esc(ui.confirm.text)}">
      <p>${ui.confirm.text}</p><div class="row"><button class="primary" data-act="confirmYes">${ui.confirm.ok}</button><button class="secondary" data-act="closeSheet">${T.back}</button></div></div>`;
  }
  if (!M) return '';
  const b = S.active;
  const p = b[M.phase];
  const sim = simHeight(b, M.phase, NOW());
  const target = M.phase === 'starter' ? 100 : targetRise(M.temp, p.nudge || 0);
  return `<div class="scrim" data-act="closeSheet"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="sheet-head"><h2 id="mt">${T.measureTitle} · ${fmtTime(NOW())}</h2><button class="x" data-act="closeSheet" aria-label="${T.close}">×</button></div>
    <p>${M.phase === 'starter' ? T.measureHelpStarter : T.measureHelp}</p>
    <div class="m-body">
      <div class="m-jar" id="mjar" role="slider" tabindex="0" aria-label="${T.height}" aria-valuemin="0" aria-valuemax="14" aria-valuenow="${M.h.toFixed(1)}" aria-valuetext="${M.h.toFixed(1)} ${T.cm}, ${risePct(p.h0, M.h)}%">
        ${jar({ h0: p.h0, h: M.h, sim, marker: M.h, targetPct: target, label: '', phase: M.phase })}
      </div>
      <div class="m-side">
        <div class="m-read"><span class="num" id="mpct">${risePct(p.h0, M.h)}%</span></div>
        <div class="field"><label>${T.heightCm}</label>${stepper('mh', M.h, 0.1, ` ${T.cm}`)}</div>
        <p class="sim-note">${T.simNote} <button class="link" data-act="snap">${T.simSnap}</button></p>
        <div class="field"><label>${M.phase === 'starter' ? T.kitchenTemp : T.doughTemp}</label>${stepper('mtemp', M.temp, 0.5, '°')}</div>
        <button class="primary big" data-act="saveMeasure">${T.save}</button>
      </div>
    </div>
  </div>`;
}

function bindJar() {
  const el = $('#mjar');
  if (!el) return;
  const svg = el.querySelector('svg');
  const set = (cm) => {
    M.h = Math.round(Math.max(0.5, Math.min(14, cm)) * 10) / 10;
    const p = S.active[M.phase];
    const m = svg.querySelector('.marker');
    const y = yOfCm(M.h);
    m.querySelector('line').setAttribute('y1', y);
    m.querySelector('line').setAttribute('y2', y);
    m.querySelector('rect').setAttribute('y', y - 13);
    const x = +m.querySelector('rect').getAttribute('x') + 11;
    m.querySelector('path').setAttribute('d', `M${x},${y - 3} l6,-6 l6,6 M${x},${y + 3} l6,6 l6,-6`);
    $('#mpct').textContent = `${risePct(p.h0, M.h)}%`;
    const o = $('#mh');
    if (o) { o.dataset.v = String(M.h); o.querySelector('.n').textContent = M.h.toFixed(1); }
    form.mh = M.h;
    el.setAttribute('aria-valuenow', M.h.toFixed(1));
    el.setAttribute('aria-valuetext', `${M.h.toFixed(1)} ${T.cm}, ${risePct(p.h0, M.h)}%`);
  };
  const fromEvent = (e) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
    set(cmOfY(loc.y));
  };
  let drag = false;
  el.addEventListener('pointerdown', (e) => { drag = true; el.setPointerCapture(e.pointerId); fromEvent(e); e.preventDefault(); });
  el.addEventListener('pointermove', (e) => { if (drag) fromEvent(e); });
  el.addEventListener('pointerup', () => { drag = false; });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowUp: 0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[e.key];
    if (d) { set(M.h + d); e.preventDefault(); }
  });
  M.set = set;
}

// ---------- render & actions ----------

function route() {
  const h = location.hash.replace(/^#\/?/, '');
  return ['log', 'how', 'new'].includes(h) ? h : 'gauge';
}

function render() {
  const r = route();
  const ph = S.active ? S.active.phase : null;
  if (ph !== lastPhase) { form = {}; lastPhase = ph; }
  let body;
  if (r === 'log') body = logScreen();
  else if (r === 'how') body = howScreen();
  else if (r === 'new' && !S.active) body = newScreen();
  else {
    const b = S.active;
    if (!b) body = S.justDone ? doneScreen(S.history.find((x) => x.id === S.justDone)) : emptyScreen();
    else body = ({ feed: feedScreen, starter: (x) => gauge(x, 'starter'), mix: mixScreen, bulk: (x) => gauge(x, 'bulk'), shape: shapeScreen, fridge: fridgeScreen, oven: ovenScreen, result: resultScreen })[b.phase](b);
  }
  const y = window.scrollY;
  app.innerHTML = shell(body, r === 'new' ? 'gauge' : r);
  window.scrollTo(0, y);
  bindJar();
  document.body.classList.toggle('has-sheet', !!(M || ui.confirm));
}

function stepVal(id) { const o = document.getElementById(id); return o ? parseFloat(o.dataset.v) : null; }

function go(path) { if (location.hash !== path) location.hash = path; else render(); }

const actions = {
  plus15() { S.offset += 15 * MIN; commit(); },
  plus() { S.offset += HOUR; commit(); },
  reset() { ui.confirm = { text: T.demoResetAsk, ok: T.demoReset, yes: () => { S = reset(); save(S); M = null; ui = { poke: null, result: null, confirm: null }; go('#/'); } }; render(); },
  confirmYes() { const f = ui.confirm.yes; ui.confirm = null; f(); },
  closeSheet() { M = null; ui.confirm = null; delete form.mh; delete form.mtemp; render(); },
  new() { S.justDone = null; save(S); go('#/new'); },
  cancelNew() { go('#/'); },
  startFeed() { S.active = newBake(S, true); S.justDone = null; save(S); go('#/'); },
  startMix() { S.active = newBake(S, false); S.justDone = null; save(S); go('#/'); },
  feedDone() {
    const b = S.active;
    b.starter = { start: NOW(), temp: stepVal('temp'), h0: stepVal('h0'), ms: [], doneAt: null, skipped: false };
    b.phase = 'starter';
    commit();
  },
  toMix() { S.active.starter.doneAt = NOW(); S.active.phase = 'mix'; commit(); window.scrollTo(0, 0); },
  mixDone() {
    const b = S.active;
    const temp = stepVal('temp');
    b.bulk = { start: NOW(), temp, h0: stepVal('h0'), nudge: S.nudge || 0, target: targetRise(temp, S.nudge || 0), ms: [], folds: [null, null, null], doneAt: null };
    b.phase = 'bulk';
    commit();
    window.scrollTo(0, 0);
  },
  fold(el) { S.active.bulk.folds[+el.dataset.i] = NOW(); commit(); },
  measure() {
    const b = S.active;
    const phase = b.phase;
    const p = b[phase];
    const last = p.ms[p.ms.length - 1];
    M = { phase, h: last ? last.h : p.h0, temp: last ? last.temp : p.temp };
    form.mh = M.h; form.mtemp = M.temp;
    render();
    $('#mjar')?.focus();
  },
  snap() { M.set(simHeight(S.active, M.phase, NOW())); },
  saveMeasure() {
    const b = S.active;
    const p = b[M.phase];
    const temp = stepVal('mtemp');
    p.ms.push({ at: NOW(), h: M.h, rise: risePct(p.h0, M.h), temp });
    if (M.phase === 'bulk') p.target = targetRise(temp, p.nudge || 0);
    M = null;
    delete form.mh; delete form.mtemp;
    commit();
  },
  undoMeasure() {
    const p = S.active[S.active.phase];
    p.ms.pop();
    const last = p.ms[p.ms.length - 1];
    if (S.active.phase === 'bulk') p.target = targetRise(last ? last.temp : p.temp, p.nudge || 0);
    commit();
  },
  abandon() { ui.confirm = { text: T.abandonAsk, ok: T.undo, yes: () => { S.active = null; save(S); go('#/'); } }; render(); },
  introOk() { S.introSeen = true; commit(); },
  early() {
    const isS = S.active.phase === 'starter';
    ui.confirm = { text: isS ? T.starterEarlyAsk : T.readyEarlyAsk, ok: isS ? T.toMix : T.toShape, yes: () => (isS ? actions.toMix() : actions.toShape()) };
    render();
  },
  toShape() { S.active.bulk.doneAt = NOW(); S.active.phase = 'shape'; commit(); window.scrollTo(0, 0); },
  shapeDone() { S.active.shapeAt = NOW(); S.active.phase = 'fridge'; ui.poke = null; commit(); window.scrollTo(0, 0); },
  poke(el) { ui.poke = el.dataset.k; render(); },
  pokeAgain() { S.active.poke = { at: NOW(), choice: 'fast' }; ui.poke = null; S.offset += 0; commit(); },
  toOven() { S.active.poke = { at: NOW(), choice: ui.poke }; S.active.phase = 'oven'; ui.poke = null; commit(); window.scrollTo(0, 0); },
  ovenDone() { S.active.bakeAt = NOW(); S.active.phase = 'result'; ui.result = null; commit(); window.scrollTo(0, 0); },
  result(el) { ui.result = el.dataset.k; render(); },
  resultSave() {
    const b = S.active;
    b.result = { choice: ui.result, at: NOW() };
    b.nextNudge = nextNudge(b.bulk.nudge, ui.result);
    b.phase = 'done';
    S.nudge = b.nextNudge;
    S.history.push(b);
    S.active = null;
    S.justDone = b.id;
    ui.result = null;
    commit();
    window.scrollTo(0, 0);
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'inc' || act === 'dec') {
    const st = el.closest('.stepper');
    const out = st.querySelector('output');
    const step = parseFloat(st.dataset.step);
    let v = parseFloat(out.dataset.v) + (act === 'inc' ? step : -step);
    v = Math.round(v * 10) / 10;
    const isH = st.dataset.id === 'h0' || st.dataset.id === 'mh';
    const min = isH ? 0.5 : 10, max = isH ? 14 : 35;
    v = Math.max(min, Math.min(max, v));
    out.dataset.v = String(v);
    form[st.dataset.id] = v;
    if (st.dataset.id === 'mh' && M) { M.set(v); return; }
    out.querySelector('.n').textContent = fmtNum(v, step) + (st.dataset.id.includes('temp') ? '°' : '');
    if (st.dataset.id === 'temp' && $('#tprev')) $('#tprev').textContent = T.targetPreview(v, targetRise(v, S.nudge));
    if (st.dataset.id === 'mtemp' && M) M.temp = v;
    return;
  }
  if (actions[act]) { e.preventDefault(); actions[act](el); }
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (M || ui.confirm)) actions.closeSheet(); });
window.addEventListener('hashchange', () => { M = null; render(); window.scrollTo(0, 0); });
// The clock moves on its own: refresh once a minute unless a sheet is open.
setInterval(() => { if (!M && !ui.confirm) render(); }, 60 * 1000);
render();
