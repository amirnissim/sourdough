// The page: renders the thread, the pinned card, the quick replies and the side panel from the state.
import { newState, start, answer, tick, nextEvent, text, photo, currentStep, visits } from './chat.js';
import { STAGES, CHECKS, TOPICS } from './content.js';
import { KITCHENS, H, MIN } from './plan.js';
import { art, AVATAR } from './art.js';
import { when, hm, day, dur, until, hours, DAYS } from './fmt.js';
import { load, save, clear, shrink } from './store.js';
import { buildSample } from './sample.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const params = new URLSearchParams(location.search);
const FAST = params.has('fast') || matchMedia('(prefers-reduced-motion: reduce)').matches;

let st = load();
let fresh = false;
if (params.has('sample')) st = buildSample();
if (params.has('new') || !st) { st = newState(); st.offset = 0; start(st, Date.now()); fresh = true; }
const now = () => Date.now() + (st.offset || 0);
// ?sample and ?new act once; a reload continues the conversation.
if (params.has('sample') || params.has('new')) {
  params.delete('sample'); params.delete('new');
  history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}`);
}

// A new conversation types out Noa's first messages; an existing one opens as it was.
let shown = FAST || !fresh ? st.thread.length : 0;
let revealTimer = null;
let lastShown = -1;

$('avatar').innerHTML = AVATAR;

// ---- actions ------------------------------------------------------------------------------------

function commit() {
  tick(st, now());
  save(st);
  render();
}

function onQuick(id) {
  if (revealing()) return;
  answer(st, now(), id);
  commit();
}

function onSend(e) {
  e.preventDefault();
  const v = $('input').value;
  if (!v.trim()) return;
  $('input').value = '';
  text(st, now(), v);
  commit();
}

async function onFile() {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  try {
    const src = await shrink(f, 720);
    photo(st, now(), src);
    commit();
  } catch {
    text(st, now(), 'תמונה');
    commit();
  }
}

function skip() {
  const ev = nextEvent(st);
  if (!ev) return;
  st.offset += Math.max(0, ev.at - now());
  commit();
}

function plusHour() {
  st.offset += H;
  commit();
}

// ---- rendering ------------------------------------------------------------------------------------

const revealing = () => shown < st.thread.length;

function render() {
  // Messages from the baker appear at once; Noa's appear one by one, with a short "typing" pause.
  if (FAST) shown = st.thread.length;
  while (shown < st.thread.length && st.thread[shown].from !== 'noa') shown++;
  const el = $('thread');
  const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 80 || shown !== lastShown || revealing();
  renderThread();
  renderPinned();
  renderQuick();
  renderPanel();
  renderSim();
  // Scroll after the dock has its final height, so the newest message is never hidden behind the replies.
  if (stick) el.scrollTop = el.scrollHeight;
  lastShown = shown;
  if (revealing() && !revealTimer) {
    revealTimer = setTimeout(() => { revealTimer = null; shown++; render(); }, 650);
  }
}

function stageChip(stage) {
  const s = STAGES[stage];
  if (!s) return '';
  return `<span class="chip ${s.flex ? 'flex' : 'fixed'}" title="${s.flex ? 'גמיש' : 'צמוד לזמן'}">${s.name}</span>`;
}

function bubble(m, first) {
  const t = `<time class="ts" datetime="${new Date(m.at).toISOString()}">${hm(m.at)}</time>`;
  const p = (lines) => lines.map((l) => `<p>${esc(l)}</p>`).join('');
  if (m.kind === 'divider') return `<div class="divider"><span>${esc(m.lines[0])}</span></div>`;
  if (m.from === 'me') {
    if (m.kind === 'photo') {
      return `<div class="row me"><div class="bubble me photo"><img src="${m.src}" alt="התמונה ששלחתם">${t}</div></div>`;
    }
    if (m.kind === 'artphoto') {
      return `<div class="row me"><div class="bubble me photo"><figure class="art">${art(m.art)}<figcaption>איור במקום תמונה</figcaption></figure>${t}</div></div>`;
    }
    const a = m.art ? `<span class="me-art">${art(m.art)}</span>` : '';
    return `<div class="row me"><div class="bubble me">${a}${p(m.lines)}${t}</div></div>`;
  }
  const av = first ? `<span class="avatar sm">${AVATAR}</span>` : '<span class="avatar sm ghost"></span>';
  let inner = '';
  let cls = '';
  if (m.kind === 'note') {
    return `<div class="note" role="note">${p(m.lines)}</div>`;
  } else if (m.kind === 'step') {
    cls = 'step';
    inner = `<div class="step-head">${stageChip(m.stage)}<b>${esc(m.title)}</b></div>${p(m.lines)}`;
  } else if (m.kind === 'plan') {
    cls = 'card';
    inner = planCard(m);
  } else if (m.kind === 'recipe') {
    cls = 'card';
    inner = recipeCard(m.recipe, m.n);
  } else if (m.kind === 'debrief') {
    cls = 'card debrief';
    inner = debriefCard(m);
  } else {
    inner = p(m.lines);
    if (m.chips) inner += `<div class="chips">${m.chips.map((c) => `<button type="button" class="pill small" data-topic="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  }
  return `<div class="row noa">${av}<div class="bubble noa ${cls}">${inner}${t}</div></div>`;
}

function planCard(m) {
  const n0 = now();
  const v = visits(m.steps).filter((x) => x.stage !== 'eat');
  const rows = v.map((x) => `
    <li class="${x.flex ? 'flex' : 'fixed'}">
      <span class="v-name">${esc(x.name)}<small>${esc(PURPOSE[x.stage])}</small></span>
      <span class="v-when">${esc(when(x.from, m.at))}</span>
      <span class="v-span">${esc(spanText(x))}</span>
    </li>`).join('');
  const away = m.away === 'work' ? 'אף פעם לא בלילה, ולא בשעות העבודה.' : 'אף פעם לא בלילה.';
  return `
    <b class="card-title">התוכנית</b>
    <p class="eat-line">אוכלים <b>${esc(when(m.eat, m.at))}</b></p>
    <ol class="visits">${rows}</ol>
    <p>בבית ${v.length} פעמים. ${away}</p>
    <p class="muted">הבצק נח במקרר ${esc(hours(m.fridge))}: זה החלק הגמיש. מקווקו: אפשר להזיז בשעה־שעתיים.</p>`;
}

const PURPOSE = {
  refresh: 'מעירים את המחמצת', feed: 'מחמצת לבצק', dough: 'ערבוב וקיפולים',
  shape: 'עיצוב ולמקרר', oven: 'אופים', eat: '',
};

function spanText(x) {
  if (x.stage === 'refresh' || x.stage === 'feed') return '5 דקות';
  if (x.stage === 'dough') return `${dur(x.span)}, ברובן פנויים`;
  if (x.stage === 'shape') return '40 דקות';
  if (x.stage === 'oven') return dur(x.span + 35 * MIN);
  return '';
}

function recipeCard(r, n) {
  const row = (a, b) => `<tr><td>${esc(a)}</td><td class="num">${esc(b)}</td></tr>`;
  return `
    <b class="card-title">המתכון${n ? ` ללחם ${n}` : ''}: כיכר אחת</b>
    <table class="recipe">
      ${row('קמח לחם', `${r.bread} גרם`)}
      ${row('קמח מלא', `${r.whole} גרם`)}
      ${row(`מים (${r.water}%)`, `${r.total} גרם`)}
      ${row('מחמצת', `${r.starter} גרם`)}
      ${row('מלח', `${r.salt} גרם`)}
    </table>
    <p class="muted">ציוד: קערה גדולה, מגרדת, קערה עם מגבת מקומחת, סיר עם מכסה.</p>`;
}

function debriefCard(m) {
  const photos = (m.photos || []).slice(-2).map((src) => `<img src="${src}" alt="">`).join('');
  return `
    <b class="card-title">סיכום לחם ${m.n}</b>
    <div class="debrief-art">${art(`crumb:${m.crumb}`)}${photos}</div>
    <dl class="debrief-rows">
      <dt>מה יצא</dt><dd>${esc(m.crumbLabel)}</dd>
      <dt>הסיבה הסבירה</dt><dd>${esc(m.cause)}</dd>
      <dt>משנים דבר אחד</dt><dd><b>${esc(m.change)}</b></dd>
    </dl>`;
}

function renderThread() {
  const el = $('thread');
  let html = '';
  let prevFrom = null;
  let prevDay = null;
  for (let i = 0; i < shown; i++) {
    const m = st.thread[i];
    const d = new Date(m.at).toDateString();
    if (d !== prevDay) {
      html += `<div class="daymark"><span>${esc(dayTitle(m.at))}</span></div>`;
      prevDay = d;
      prevFrom = null;
    }
    html += bubble(m, m.from !== prevFrom);
    prevFrom = m.kind === 'note' ? null : m.from;
  }
  if (revealing()) html += `<div class="row noa"><span class="avatar sm">${AVATAR}</span><div class="bubble noa typing" aria-label="נועה כותבת"><i></i><i></i><i></i></div></div>`;
  el.innerHTML = html;
}

function dayTitle(t) {
  const d = new Date(t);
  const rel = day(t, now());
  const name = d.getDay() === 6 ? 'שבת' : `יום ${DAYS[d.getDay()]}`;
  const date = `${d.getDate()}.${d.getMonth() + 1}`;
  return rel === 'היום' || rel === 'אתמול' || rel === 'מחר' ? `${rel}, ${date}` : `${name}, ${date}`;
}

function renderPinned() {
  const el = $('pinned');
  const n0 = now();
  const b = st.bake;
  const p = st.prompt;
  let html = '';
  if (b && b.awaiting) {
    const s = b.steps.find((x) => x.id === b.awaiting);
    html = `<div class="pin now"><span class="pin-k">עכשיו</span>${stageChip(s.stage)}<b>${esc(s.title)}</b><span class="pin-sub">נועה ממתינה לתשובה</span></div>`;
  } else if (st.grow && !st.grow.done && st.grow.awaiting) {
    html = `<div class="pin now"><span class="pin-k">עכשיו</span><b>מחמצת, יום ${st.grow.day}</b><span class="pin-sub">נועה ממתינה לתשובה</span></div>`;
  } else {
    const ev = nextEvent(st);
    if (ev) {
      html = `<div class="pin"><span class="pin-k">הצעד הבא</span>${stageChip(ev.stage)}<b>${esc(ev.title)}</b>
        <span class="pin-sub">${esc(when(ev.at, n0))} · ${esc(until(ev.at, n0))}</span></div>`;
      if (ev.at - n0 > 30 * MIN) html = html.replace('</div>', `<span class="pin-free">פנויים עד ${esc(hm(ev.at))}</span></div>`);
    } else if (p && p.step) {
      html = `<div class="pin"><span class="pin-k">היכרות</span><b>שאלה ${p.step[0]} מתוך ${p.step[1]}</b><span class="pin-sub">ואחריהן תוכנית</span></div>`;
    } else if (p && p.key === 'confirm') {
      html = '<div class="pin"><span class="pin-k">התוכנית</span><b>ממתינה לאישור</b></div>';
    } else if (st.history.length) {
      const last = st.history[st.history.length - 1];
      html = `<div class="pin"><span class="pin-k">לחם ${last.n} הסתיים</span><b>${esc(last.crumbLabel)}</b><span class="pin-sub">בלחם הבא: שינוי אחד</span></div>`;
    }
  }
  if (b && html) html = html.replace(/<\/div>$/, `<span class="pin-eat">אוכלים ${esc(when(b.eat, n0))}</span></div>`);
  el.innerHTML = html;
  el.hidden = !html;
}

function renderQuick() {
  const el = $('quick');
  const p = st.prompt;
  if (revealing()) { el.innerHTML = ''; el.className = 'quick'; return; }
  if (!p) {
    // Nothing to answer: offer the questions Noa knows, so typing is discoverable.
    el.innerHTML = st.bake || st.grow
      ? `<div class="topics"><span class="topics-k">שאלה לנועה?</span>${TOPICS.slice(0, 4).map((t) => `<button type="button" class="pill small" data-topic="${esc(t)}">${esc(t)}</button>`).join('')}</div>`
      : '';
    el.className = 'quick';
    return;
  }
  const big = p.options.filter((o) => o.art);
  const small = p.options.filter((o) => !o.art);
  let html = '';
  if (big.length) {
    html += `<div class="cards n${big.length}">${big.map((o) => `
      <button type="button" class="pick" data-id="${esc(o.id)}">
        <span class="pick-art">${art(o.art)}</span>
        <span class="pick-label">${esc(o.label)}</span>
      </button>`).join('')}</div><p class="art-note">איורים, לא צילומים</p>`;
  }
  html += `<div class="pills">${small.map((o, i) => `
    <button type="button" class="pill ${i === 0 && !big.length && ['done', 'ok', 'yes'].includes(o.id) ? 'primary' : ''}" data-id="${esc(o.id)}">
      ${esc(o.label)}${o.sub ? ` <small>${esc(o.sub)}</small>` : ''}
    </button>`).join('')}</div>`;
  el.innerHTML = html;
  el.className = `quick${big.length ? ' has-cards' : ''}`;
}

function renderSim() {
  const n0 = now();
  $('clock').textContent = `${dayTitle(n0).replace(/^(היום|מחר|אתמול), /, '')} ${hm(n0)}`;
  const ev = nextEvent(st);
  const waiting = (st.bake && st.bake.awaiting) || (st.grow && st.grow.awaiting && !st.grow.done);
  const skip = $('skip');
  skip.disabled = !ev;
  skip.textContent = ev ? `לצעד הבא · ${hm(ev.at)}` : waiting ? 'ממתינה לתשובה' : 'לצעד הבא';
  $('status').textContent = waiting ? 'ממתינה לתשובה שלכם' : ev ? `תכתוב ${when(ev.at, n0)}` : 'כותבת לפני כל צעד';
}

const PROFILE = {
  starter: { fridge: 'במקרר', counter: 'על השיש', none: 'אין עדיין' },
  fridgeAge: { week: 'הואכלה לפני עד שבוע', twoweeks: 'הואכלה לפני שבוע עד שבועיים', more: 'הואכלה לפני יותר משבועיים' },
  kitchen: { cold: 'קר, מתחת ל־20°', mild: 'נעים, 20°–24°', warm: 'חם, מעל 24°' },
  away: { work: 'בחוץ בימי חול 08:00–18:00', home: 'רוב היום בבית' },
};

function renderPanel() {
  const n0 = now();
  const b = st.bake;
  const steps = b ? b.steps : st.draftEat ? st.draftEat.steps : null;
  let html = '';
  if (steps) {
    const v = visits(steps);
    html += `<section><h3>${b ? `לחם ${b.n}` : 'הצעה'}${b ? ` · אוכלים ${esc(when(b.eat, n0))}` : ''}</h3><ol class="timeline">`;
    for (const x of v) {
      const done = x.steps.every((s) => s.status === 'done');
      const active = !done && x.steps.some((s) => s.status === 'sent' || s.status === 'done');
      const isNext = !done && !active && b && x.steps.includes(currentStep(st));
      html += `<li class="${x.flex ? 'flex' : 'fixed'} ${done ? 'done' : ''} ${active || isNext ? 'current' : ''}">
        <span class="t-dot" aria-hidden="true"></span>
        <span class="t-name">${esc(x.name)}${x.key.startsWith('wake') && v.filter((y) => y.stage === 'refresh').length > 1 ? ` ${x.key.slice(4)}` : ''}</span>
        <span class="t-when">${esc(when(x.from, n0))}</span>
        ${done ? '<span class="t-done">✓ בוצע</span>' : ''}
        ${active || isNext ? `<ul class="t-steps">${x.steps.filter((s) => s.id !== 'starter' || true).map((s) => `<li class="${s.status}">${esc(s.title)} <span>${hm(s.at)}</span></li>`).join('')}</ul>` : ''}
      </li>`;
    }
    html += '</ol><p class="legend"><span class="lg flex"></span> גמיש <span class="lg fixed"></span> צמוד לזמן</p></section>';
    if (b) html += `<section class="recipe-sec">${recipeCard(b.recipe)}</section>`;
  } else if (st.grow && !st.grow.done) {
    html += `<section><h3>מגדלים מחמצת</h3><p>יום ${st.grow.day}. מוכנה אחרי שתי הכפלות ברצף, בדרך כלל בימים 7–14.</p></section>`;
  } else {
    html += st.history.length
      ? '<section><h3>הלחם הבא</h3><p class="muted">התוכנית תופיע כאן אחרי שתבחרו מתי לאכול.</p></section>'
      : '<section><h3>עוד אין תוכנית</h3><p class="muted">התוכנית תופיע כאן אחרי ארבע השאלות של נועה.</p></section>';
  }
  const pr = st.profile;
  const known = [
    pr.starter && `מחמצת: ${PROFILE.starter[pr.starter]}${pr.starter === 'fridge' && pr.fridgeAge ? `, ${PROFILE.fridgeAge[pr.fridgeAge]}` : ''}`,
    pr.kitchen && `מטבח: ${PROFILE.kitchen[pr.kitchen]}`,
    pr.away && PROFILE.away[pr.away],
    st.history.length && `מים: ${pr.water}%`,
    pr.bulkDelta ? `תפיחה: ${pr.bulkDelta > 0 ? 'ארוכה' : 'קצרה'} ב־${dur(Math.abs(pr.bulkDelta) * MIN)}` : null,
    pr.extraWake ? 'האכלת התעוררות נוספת' : null,
    pr.focus === 'shape' ? 'מתמקדים בעיצוב' : null,
  ].filter(Boolean);
  if (known.length) html += `<section><h3>מה נועה יודעת עליכם</h3><ul class="known">${known.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></section>`;
  if (st.history.length) {
    html += `<section><h3>לחמים קודמים</h3><ul class="history">${st.history.slice().reverse().map((h) => `
      <li><span class="h-art">${art(`crumb:${h.crumb}`)}</span><span><b>לחם ${h.n}</b> · ${esc(day(h.eat, n0))}<br>${esc(h.crumbLabel)}<br><small>${esc(h.change)}</small></span></li>`).join('')}</ul></section>`;
  }
  html += '<section class="about-sec"><p class="muted small">נועה היא מנטורית מדומה, לפי כללים. השעון מדומה, והאיורים מחליפים צילומים.</p></section>';
  $('panelBody').innerHTML = html;
}

// ---- events -------------------------------------------------------------------------------------

$('quick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (b) onQuick(b.dataset.id);
});
$('quick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-topic]');
  if (b) { text(st, now(), b.dataset.topic); commit(); }
});
$('thread').addEventListener('click', (e) => {
  const b = e.target.closest('[data-topic]');
  if (b) { text(st, now(), b.dataset.topic); commit(); }
});
$('compose').addEventListener('submit', onSend);
$('photoBtn').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', onFile);
$('skip').addEventListener('click', skip);
$('plus').addEventListener('click', plusHour);

function setPanel(open) {
  document.body.classList.toggle('panel-open', open);
  $('planBtn').setAttribute('aria-expanded', String(open));
  $('scrim').hidden = !open;
}
$('planBtn').addEventListener('click', () => setPanel(!document.body.classList.contains('panel-open')));
$('panelClose').addEventListener('click', () => setPanel(false));

function setMenu(open) {
  $('menu').hidden = !open;
  $('scrim').hidden = !open && !document.body.classList.contains('panel-open');
}
$('menuBtn').addEventListener('click', () => setMenu($('menu').hidden));
$('scrim').addEventListener('click', () => { setMenu(false); setPanel(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); setPanel(false); } });
$('menu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  setMenu(false);
  if (b.dataset.act === 'about') return $('about').showModal();
  if (b.dataset.act === 'new') { clear(); st = newState(); st.offset = 0; start(st, Date.now()); }
  if (b.dataset.act === 'sample') { st = buildSample(); }
  shown = FAST ? st.thread.length : Math.max(0, st.thread.length - (b.dataset.act === 'new' ? st.thread.length : 0));
  lastShown = -1;
  commit();
});

// Real time moves too: check for due messages every 20 seconds.
setInterval(() => { tick(st, now()); save(st); render(); }, 20000);
commit();
window.__altb = { get state() { return st; }, now };
