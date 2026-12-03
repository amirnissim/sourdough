import * as E from './engine.js';
import * as C from './content.js';
import { buildIcs } from './ics.js';

const app = document.getElementById('app');
const STORE_KEY = 'sourdough:last';
const ACTIVE_KEY = 'sourdough:active';
const INSTALL_KEY = 'sourdough:install-dismissed';
const DAY_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

// ---------- icons (inline SVG, stroke only) ----------
const svg = (paths, size, label, color = 'currentColor') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${paths}</svg>`;
const ICON = {
  house: (label, color) => svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>', 18, label, color || 'var(--accent)'),
  hourglass: (label) => svg('<path d="M6 3h12"/><path d="M6 21h12"/><path d="M7 3c0 5 10 6 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 6-10 9s10 4 10 9"/>', 16, label, 'var(--muted)'),
  calendar: () => svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 20),
  share: () => svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', 20),
  chat: () => svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', 20),
  camera: () => svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 24),
  bag: () => svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 20, '', 'var(--accent)'),
  phone: () => svg('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>', 26, '', 'var(--accent)'),
};

// ---------- photos ----------
// A slot for an optional photo. Shows the image if images/<key>.jpg exists, otherwise a placeholder.
function photo(key, label, cls = '') {
  return `<figure class="photo missing ${cls}"><img src="${C.IMAGE_DIR}${key}.jpg" alt="${label}" loading="lazy" onload="this.parentNode.classList.remove('missing')"><figcaption>${ICON.camera()}<span>מקום לתמונה: ${label}</span></figcaption></figure>`;
}

// ---------- state ----------
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

function ovenDate(st) {
  const d = parseDay(st.day);
  const [h, mi] = st.time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi);
}

function toOpts(st) {
  return {
    ovenTime: ovenDate(st), season: st.season, loaves: st.n, flour: st.flour, method: st.method, starterAge: st.age, water: st.wl,
    schedule: { sleepStart: st.ss, sleepEnd: st.se, work: st.w, workDays: st.wd, workStart: st.ws, workEnd: st.we },
  };
}

function firstGoodDay(st) {
  const earliest = E.earliestOven(toOpts({ ...st, day: isoDay(new Date()) }));
  const d = new Date();
  for (let i = 0; i < 14; i++) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, 8, 0);
    if (t >= earliest) return isoDay(t);
  }
  return isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3));
}

function defaults() {
  const p = E.PRESETS.work;
  const st = {
    season: E.defaultSeason(), has: 'yes', age: 'week', method: 'pot', n: 2, flour: 'strong', wl: E.WATER_START, time: '08:00', preset: 'work',
    ss: p.sleepStart, se: p.sleepEnd, w: p.work, wd: [...p.workDays], ws: p.workStart, we: p.workEnd, fr: null, r: null,
  };
  st.day = firstGoodDay(st);
  return st;
}

const pick = (v, allowed, dflt) => (allowed.includes(v) ? v : dflt);

function fromQuery(qs, base) {
  const p = new URLSearchParams(qs);
  const st = { ...base };
  if (p.has('s')) st.season = pick(p.get('s'), ['winter', 'summer'], st.season);
  if (p.has('h')) st.has = pick(p.get('h'), ['yes', 'no'], st.has);
  if (p.has('a')) st.age = pick(p.get('a'), Object.keys(E.STARTER_AGE), st.age);
  if (p.has('m')) st.method = pick(p.get('m'), Object.keys(E.METHODS), st.method);
  if (p.has('n')) st.n = Math.min(4, Math.max(1, parseInt(p.get('n'), 10) || st.n));
  if (p.has('f')) st.flour = pick(p.get('f'), Object.keys(E.FLOURS), st.flour);
  if (p.has('wl')) st.wl = pick(parseInt(p.get('wl'), 10), E.WATER_LEVELS, st.wl);
  if (p.has('d') && DAY_RE.test(p.get('d'))) st.day = p.get('d');
  if (p.has('t') && TIME_RE.test(p.get('t'))) st.time = p.get('t');
  if (p.has('p')) st.preset = pick(p.get('p'), [...Object.keys(E.PRESETS), 'custom'], st.preset);
  for (const k of ['ss', 'se', 'ws', 'we']) if (p.has(k) && TIME_RE.test(p.get(k))) st[k] = p.get(k);
  if (p.has('w')) st.w = p.get('w') === '1';
  if (p.has('wd')) st.wd = [...new Set(p.get('wd').split('').map(Number).filter((x) => x >= 0 && x <= 6))];
  if (p.has('fr')) { const v = parseInt(p.get('fr'), 10); st.fr = Number.isFinite(v) ? v : null; }
  if (p.has('r')) { const v = parseInt(p.get('r'), 10); st.r = [1, 2, 4, 8, 12].includes(v) ? v : null; }
  st.wl = E.waterFor(st.flour, st.wl);
  return st;
}

function q(s = st) {
  const p = new URLSearchParams({
    s: s.season, h: s.has, a: s.age, m: s.method, n: s.n, f: s.flour, wl: s.wl, d: s.day, t: s.time, p: s.preset,
    ss: s.ss, se: s.se, w: s.w ? '1' : '0', wd: s.wd.join(''), ws: s.ws, we: s.we,
  });
  if (s.fr != null) p.set('fr', s.fr);
  if (s.r != null) p.set('r', s.r);
  return p.toString();
}

function readRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  const [r, qs = ''] = h.split('?');
  return { route: r === 'kitchen' ? 'bake' : (r || ''), qs };
}

// ---------- storage ----------
function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function store(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ } }

function getActive() {
  const a = load(ACTIVE_KEY);
  return a && Array.isArray(a.steps) && a.q ? a : null;
}
function setActive(a) { store(ACTIVE_KEY, a); }

function loadState() {
  const { qs } = readRoute();
  const base = defaults();
  if (qs) return fromQuery(qs, base);
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
      const st = fromQuery(saved, base);
      if (ovenDate(st) < new Date()) { st.day = base.day; st.time = base.time; st.fr = null; st.r = null; }
      return st;
    }
  } catch (e) { /* storage unavailable */ }
  return base;
}

let st = loadState();
let route = readRoute().route;
let lastAlt = null;
let lastEarliest = null;
let showWhy = false;
let confirmCancel = false;
let showInstallHelp = false;
let installPrompt = null;
let wakeLock = null;

// Opening the site with no address (for example from the home screen) during a bake goes straight to it.
if (!location.hash && getActive()) {
  const a = getActive();
  st = fromQuery(a.q, st);
  route = 'bake';
}

function save() {
  try { localStorage.setItem(STORE_KEY, q()); } catch (e) { /* ignore */ }
}

function update(changes, { keepTuning = false } = {}) {
  Object.assign(st, changes);
  st.wl = E.waterFor(st.flour, st.wl);
  if (!keepTuning) { st.fr = null; st.r = null; }
  save();
  history.replaceState(null, '', `#/${route}?${q()}`);
  render();
}

function ovenPhrase(ms) {
  const d = E.fmtDay(ms);
  return /^(היום|מחר)/.test(d) ? `${d}, ב-${E.fmtTime(ms)}` : `ב${d} ב-${E.fmtTime(ms)}`;
}

const shareUrl = (qs = q()) => `${location.origin}${location.pathname}#/plan?${qs}`;

// ---------- plan source: locked (active bake) or computed ----------
function computePlan() {
  return E.plan(toOpts(st), { fridge: st.fr ?? undefined, finalRatio: st.r ?? undefined });
}

// Season only changes colors and texts, so it doesn't count when matching a plan to the active bake.
function coreQ(qs) {
  const p = new URLSearchParams(qs);
  p.delete('s');
  return p.toString();
}

function isLocked() {
  const a = getActive();
  return a && coreQ(a.q) === coreQ(q()) ? a : null;
}

function startBake() {
  const res = computePlan();
  const a = {
    q: q(), startedAt: Date.now(), done: [],
    steps: res.steps.map(({ id, type, at, until, dur, presence, title, detail, conflict }) => ({ id, type, at, until, dur, presence, title, detail, conflict })),
    summary: { n: st.n, flour: st.flour, wl: st.wl, method: st.method, oven: ovenDate(st).getTime() },
  };
  setActive(a);
  return a;
}

// ---------- small pieces ----------
function seasonToggle() {
  return `<div class="seg" role="group" aria-label="עונה">
      <button type="button" data-act="season" data-val="winter" aria-pressed="${st.season === 'winter'}">חורף</button>
      <button type="button" data-act="season" data-val="summer" aria-pressed="${st.season === 'summer'}">קיץ</button>
    </div>`;
}

function header({ back } = {}) {
  const left = back
    ? `<a class="back" href="${back.href}">→ ${back.label}</a>`
    : `<a class="brand" href="#/?${q()}"><b>מחשבון מחמצת</b><span class="badge">גרסה ראשונה</span></a>`;
  return `<header class="top">${left}${seasonToggle()}</header>`;
}

function choice(key, val, label, sub = '', extra = '') {
  const on = String(st[key]) === String(val);
  return `<button type="button" class="choice" data-act="set" data-key="${key}" data-val="${val}" aria-pressed="${on}" ${extra}>${label}${sub ? `<span class="sub">${sub}</span>` : ''}</button>`;
}

function helpLinks() {
  return `<nav class="links" aria-label="עמודי עזר">
    <a href="#/equipment?${q()}">ציוד</a>
    <a href="#/new?${q()}">מחמצת מאפס</a>
    <a href="#/care?${q()}">תחזוקת מחמצת</a>
    <a href="#/percent?${q()}">אחוזי אופה</a>
  </nav>`;
}

function footer(withPlan = false) {
  return `<footer>
    <p>${C.FIRST_VERSION_NOTE}</p>
    <a class="btn outline small" href="${C.whatsappLink(withPlan ? shareUrl() : '')}" target="_blank" rel="noopener">${ICON.chat()} שאלה? כתבו לי בוואטסאפ</a>
    ${helpLinks()}
  </footer>`;
}

function durLabel(ms) {
  const mins = Math.round(ms / E.MIN);
  if (mins < 60) return `${mins} דק׳`;
  const h = Math.round(mins / 30) / 2;
  return `כ-${h} שע׳`;
}

function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}

function installCard() {
  if (isStandalone() || load(INSTALL_KEY)) return '';
  const action = installPrompt
    ? `<button type="button" class="btn small" data-act="install">התקנה</button>`
    : `<button type="button" class="btn outline small" data-act="installHelp" aria-expanded="${showInstallHelp}">איך מוסיפים?</button>`;
  return `<section class="card install">
    ${ICON.phone()}
    <div class="grow">
      <div class="q">הוסיפו למסך הבית</div>
      <p class="small muted">${C.INSTALL_TEXT}</p>
      ${showInstallHelp ? `<p class="small">${C.INSTALL_IOS}</p><p class="small">${C.INSTALL_ANDROID}</p>` : ''}
      <div class="row-btns">${action}<button type="button" class="linkbtn" data-act="installDismiss">לא עכשיו</button></div>
    </div>
  </section>`;
}

function resumeCard(a) {
  const steps = a.steps.filter((s) => s.presence || s.type === 'eat');
  const i = steps.findIndex((s) => !a.done.includes(s.id));
  const next = steps[i];
  const pct = Math.round((Math.max(i, 0) / steps.length) * 100);
  const sm = a.summary || {};
  return `<section class="card active">
    <div class="spread"><span class="label">אפייה פעילה</span><span class="small muted">${sm.n === 1 ? 'ככר אחת' : `${sm.n} ככרות`} · לתנור ${sm.oven ? ovenPhrase(sm.oven) : ''}</span></div>
    ${next
      ? `<div><div class="small muted">הצעד הבא</div><div class="big">${next.title}</div><div class="when">${E.fmtDay(next.at)}, ${E.fmtTime(next.at)}</div></div>`
      : `<div class="big">כל הצעדים הושלמו</div>`}
    <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="התקדמות"><div style="width:${pct}%"></div></div>
    <div class="small muted">${next ? `צעד ${i + 1} מתוך ${steps.length}` : ''}</div>
    <a class="btn" href="#/bake?${a.q}">המשך לאפות</a>
    <div class="three">
      <a class="btn outline small" href="#/plan?${a.q}">כל התוכנית</a>
      <button type="button" class="btn outline small" data-act="finishBake">סיימתי לאפות</button>
      <button type="button" class="btn outline small" data-act="cancelBake">${confirmCancel ? 'לבטל? לחצו שוב' : 'ביטול אפייה'}</button>
    </div>
  </section>
  <p class="small muted pad">${C.LOCKED_NOTE}</p>`;
}

// ---------- views ----------
function viewHome() {
  const a = getActive();
  const res = E.plan(toOpts(st));
  const today = new Date();
  const days = [];
  for (let i = 0; i < 8; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const name = i === 0 ? 'היום' : i === 1 ? 'מחר' : E.DAY_NAMES[d.getDay()];
    days.push(choice('day', isoDay(d), name, `${d.getDate()}.${d.getMonth() + 1}`));
  }
  if (!days.some((x) => x.includes(`data-val="${st.day}"`))) {
    const d = parseDay(st.day);
    days.push(choice('day', st.day, E.DAY_NAMES[d.getDay()], `${d.getDate()}.${d.getMonth() + 1}`));
  }
  lastEarliest = res.tooSoon ? res.earliest : null;
  const tooSoon = res.tooSoon
    ? `<div class="note"><b>זה קרוב מדי</b><span>המחמצת צריכה זמן. הכי מוקדם אפשר להכניס לתנור ${ovenPhrase(res.earliest.getTime())}.</span><button type="button" class="btn" data-act="earliest">קח את הזמן הזה</button></div>`
    : '';

  const rest = `
  <div class="two">
    <section class="card">
      <div class="q">2. כמה ככרות?</div>
      <div class="stepper">
        <button type="button" data-act="loaves" data-val="1" aria-label="יותר ככרות">+</button>
        <div class="val" aria-live="polite">${st.n}</div>
        <button type="button" data-act="loaves" data-val="-1" aria-label="פחות ככרות">−</button>
      </div>
      <div class="small muted">מומלץ להתחיל ב-2. עד 4, כולן נאפות במקביל.</div>
    </section>
    <section class="card">
      <div class="q" id="q3">3. איזה קמח?</div>
      <div class="choices one" role="group" aria-labelledby="q3">${choice('flour', 'strong', 'חזק', 'מניטובה, פיצה, לחם')}${choice('flour', 'regular', 'רגיל', 'קמח לבן מהבית')}</div>
    </section>
  </div>
  <p class="small muted pad">בשני הקמחים מתחילים ב-70% מים. במתכון אפשר לעלות בהדרגה.</p>
  <section class="card">
    <div class="q" id="q4">4. מתי הלחם נכנס לתנור?</div>
    <div class="small muted">יום</div>
    <div class="choices days" role="group" aria-labelledby="q4">${days.join('')}</div>
    <div class="small muted">שעה</div>
    <div class="stepper">
      <button type="button" data-act="time" data-val="30" aria-label="חצי שעה מאוחר יותר">+</button>
      <div class="val">${st.time}</div>
      <button type="button" data-act="time" data-val="-30" aria-label="חצי שעה מוקדם יותר">−</button>
    </div>
    <div class="choices three-col" role="group" aria-label="שעות מהירות">${choice('time', '08:00', 'בוקר', '08:00')}${choice('time', '13:00', 'צהריים', '13:00')}${choice('time', '19:00', 'ערב', '19:00')}</div>
    <div class="small muted">התוכנית נבנית אחורה מהרגע הזה</div>
  </section>
  ${tooSoon}
  <section class="card">
    <div class="q" id="q5">5. הלוז שלך</div>
    <div class="choices" role="group" aria-labelledby="q5">${Object.entries(E.PRESETS).map(([k, v]) => `<button type="button" class="choice" data-act="preset" data-val="${k}" aria-pressed="${st.preset === k}">${v.label}</button>`).join('')}</div>
    <div class="field"><span>שינה</span><span><input id="ss" type="time" aria-label="תחילת שינה" data-key="ss" value="${st.ss}"> עד <input id="se" type="time" aria-label="סוף שינה" data-key="se" value="${st.se}"></span></div>
    <label class="check"><input type="checkbox" data-key="w" ${st.w ? 'checked' : ''}> אני בעבודה מחוץ לבית</label>
    ${st.w ? `
      <div class="daychips" role="group" aria-label="ימי עבודה">${DAY_LETTERS.map((l, i) => `<button type="button" data-act="wd" data-val="${i}" aria-pressed="${st.wd.includes(i)}" aria-label="יום ${E.DAY_NAMES[i]}">${l}</button>`).join('')}</div>
      <div class="field"><span>שעות עבודה</span><span><input id="ws" type="time" aria-label="תחילת עבודה" data-key="ws" value="${st.ws}"> עד <input id="we" type="time" aria-label="סוף עבודה" data-key="we" value="${st.we}"></span></div>` : ''}
  </section>
  <p class="small muted pad">איך אופים, בסיר או בתבנית, בוחרים בהמשך, בצעד התנור.</p>
  <a class="btn" href="#/plan?${q()}">תכנן לי את הלחם</a>`;

  return `${header()}
  ${a ? resumeCard(a) : ''}
  ${installCard()}
  ${a ? '<h1>אפייה חדשה</h1>' : '<h1>הלחם הראשון שלך</h1>'}
  <p class="muted">${C.INTRO}</p>
  <section class="card">
    <div class="q" id="q1">1. יש לך מחמצת?</div>
    <div class="choices" role="group" aria-labelledby="q1">${choice('has', 'yes', 'כן')}${choice('has', 'no', 'עוד לא')}</div>
    ${st.has === 'yes'
      ? `<div class="small" id="q1b">מתי האכלת אותה לאחרונה?</div><div class="choices three-col" role="group" aria-labelledby="q1b">${Object.entries(E.STARTER_AGE).map(([k, v]) => choice('age', k, v.label)).join('')}</div>`
      : `<div class="info">קודם מכינים מחמצת. זה לוקח שבוע עד שבועיים, ואז חוזרים לכאן ומתכננים. <a href="#/new?${q()}">ככה מכינים מחמצת מאפס</a></div>`}
    <a class="linkcard" href="#/equipment?${q()}">${ICON.bag()}<span>מה צריך כדי להתחיל? רשימת ציוד מהבית</span><span class="arrow">←</span></a>
  </section>
  ${st.has === 'yes' ? rest : ''}
  ${footer()}`;
}

function stepRow(s, { locked }) {
  const time = E.fmtTime(s.at);
  if (s.type === 'wait') {
    const text = C.WAIT_TEXT[s.id.replace(/\d+$/, '')] || '';
    return `<div class="row wait"><div class="time">${durLabel(s.until - s.at)}</div>${ICON.hourglass('הלחם עובד לבד')}<div class="body"><div>${s.title}</div><div class="small">${text}</div></div></div>`;
  }
  const t = C.STEP_TEXT[s.type] || {};
  const cls = s.conflict ? 'conflict' : s.type === 'eat' ? 'eat' : '';
  const icon = s.presence ? ICON.house('צריך להיות בבית', s.conflict ? 'var(--warn-fg)' : undefined) : '';
  const conflictLine = s.conflict ? `<div class="detail">נופל ב${C.CONFLICT_KIND[s.conflict]}</div>` : '';
  const nudged = s.nudged ? `<div class="detail small">הוזז ב-${Math.abs(s.nudged)} דקות כדי להתאים ללוז</div>` : '';
  const isBake = s.type === 'bake';
  const ph = isBake ? C.BAKE_PHOTO[st.method] : C.STEP_PHOTO[s.type];
  const methods = isBake
    ? (locked
      ? `<div class="small muted">אופים ב${E.METHODS[st.method].label}</div>`
      : `<div class="small muted" id="mq">איך אתה אופה?</div><div class="choices three-col" role="group" aria-labelledby="mq">${Object.entries(E.METHODS).map(([k, v]) => `<button type="button" class="choice" data-act="method" data-val="${k}" aria-pressed="${st.method === k}">${v.label}</button>`).join('')}</div>`)
    : '';
  return `<details class="step" ${isBake ? 'open' : ''}><summary><div class="row ${cls}">
      <div class="time">${time}</div>
      <div class="body"><div class="title">${s.title}</div>${s.detail && !isBake ? `<div class="detail">${s.detail}</div>` : ''}${conflictLine}${nudged}${isBake ? '' : '<span class="whyhint">למה? ואיך יודעים?</span>'}</div>
      ${icon}</div></summary>
    <div class="more">
      ${methods}
      ${isBake && s.detail ? `<div>${s.detail}</div>` : ''}
      ${ph ? photo(ph[0], ph[1]) : ''}
      ${t.why ? `<div><b>למה:</b> ${t.why}</div>` : ''}${t.signs ? `<div><b>איך יודעים:</b> ${t.signs}</div>` : ''}
    </div>
  </details>`;
}

function describeAlt(cur, alt) {
  const parts = [];
  if (alt.choice.fridge !== cur.fridge) parts.push(`להשאיר את הבצק ${E.fmtHours(alt.choice.fridge)} במקרר במקום ${E.fmtHours(cur.fridge)}`);
  if (alt.choice.finalRatio !== cur.finalRatio) parts.push(`להאכיל בהאכלה הסופית ביחס ${E.ratioLabel(alt.choice.finalRatio)}`);
  const end = alt.conflicts ? (alt.conflicts === 1 ? 'נשאר צעד אחד שמתנגש.' : `נשארים ${alt.conflicts} צעדים שמתנגשים.`) : 'ככה הכול מסתדר.';
  return `אפשר ${parts.join(', ו')}. ${end}`;
}

function viewPlan() {
  const locked = isLocked();
  const opts = toOpts(st);
  let steps; let res = null;
  if (locked) {
    steps = locked.steps;
  } else {
    res = computePlan();
    steps = res.steps;
    lastAlt = res.alternative;
    lastEarliest = res.earliest || null;
  }
  const oven = locked?.summary?.oven ?? opts.ovenTime.getTime();
  const summary = `${st.n === 1 ? 'ככר אחת' : `${st.n} ככרות`} · ${E.FLOURS[st.flour].label} · ${st.wl}% מים · לתנור ${ovenPhrase(oven)}`;

  let banner = '';
  if (locked) {
    banner = `<div class="info">${C.LOCKED_NOTE}</div>`;
  } else if (res.tooSoon) {
    banner = `<div class="note"><b>התוכנית הייתה צריכה להתחיל כבר</b><span>הכי מוקדם אפשר להכניס לתנור ${ovenPhrase(res.earliest.getTime())}.</span><button type="button" class="btn" data-act="earliest">קח את הזמן הזה</button></div>`;
  } else if (res.conflicts.length) {
    const n = res.conflicts.length;
    const head = n === 1 ? 'צעד אחד נופל בזמן שאתה לא זמין' : `${n} צעדים נופלים בזמן שאתה לא זמין`;
    banner = res.alternative
      ? `<div class="note"><b>${head}</b><span>${describeAlt(res.choice, res.alternative)}</span><button type="button" class="btn" data-act="applyAlt">החל את ההצעה</button></div>`
      : `<div class="note"><b>${head}</b><span>לא מצאתי סידור שמסתדר לגמרי. אפשר לבחור שעת אפייה אחרת או לשנות את הלוז.</span><a class="btn" href="#/?${q()}">שינוי פרטים</a></div>`;
  } else {
    banner = `<div class="info">הכול מסתדר עם הלוז שלך.</div>`;
  }

  const groups = [];
  for (const s of steps) {
    const k = E.dayKey(s.at);
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) { g = { k, label: E.fmtDay(s.at), steps: [] }; groups.push(g); }
    g.steps.push(s);
  }
  const timeline = groups.map((g) => `<div class="daylabel">${g.label}</div><div class="card list">${g.steps.map((s) => stepRow(s, { locked: !!locked })).join('')}</div>`).join('');

  let tune = '';
  if (!locked) {
    const ratios = E.ratiosFor(st.season);
    tune = `<section class="card tune">
    <div class="q">כוונון</div>
    <div class="small muted">זמן במקרר (אפשר בין ${E.fmtHours(res.fridgeMin)} ל-${E.fmtHours(res.fridgeMax)})</div>
    <div class="stepper">
      <button type="button" data-act="fridge" data-val="30" aria-label="חצי שעה יותר במקרר">+</button>
      <div class="val">${E.fmtHours(res.choice.fridge)}</div>
      <button type="button" data-act="fridge" data-val="-30" aria-label="חצי שעה פחות במקרר">−</button>
    </div>
    <div class="small muted">${C.FRIDGE_NOTE}</div>
    <div class="small muted" id="rt">יחס בהאכלה הסופית: יחס גבוה יותר נותן למחמצת יותר זמן</div>
    <div class="choices" role="group" aria-labelledby="rt">${ratios.map((r) => `<button type="button" class="choice" data-act="ratio" data-val="${r}" aria-pressed="${res.choice.finalRatio === r}">${E.ratioLabel(r)}<span class="sub">${E.RATIO_RANGES[st.season][r]} שע׳</span></button>`).join('')}</div>
  </section>`;
  }

  const other = getActive();
  const startBtn = locked
    ? `<a class="btn" href="#/bake?${q()}">המשך לאפות</a>`
    : `<button type="button" class="btn" data-act="start">מתחילים לאפות</button>
       <p class="small muted center">${other ? 'האפייה הפעילה הקודמת תוחלף בזו. ' : ''}הזמנים יינעלו, ותוכל לחזור לאותו צעד בכל רגע.</p>`;

  return `${header({ back: { href: `#/?${q()}`, label: locked ? 'בית' : 'שינוי פרטים' } })}
  <div><h1>התוכנית שלך</h1><p class="summary">${summary}</p></div>
  ${banner}
  <div class="legend"><span>${ICON.house()} צריך להיות בבית</span><span>${ICON.hourglass()} הלחם עובד לבד</span><span class="small">לחיצה על צעד: למה ואיך יודעים</span></div>
  ${timeline}
  ${startBtn}
  <div class="btns">
    <button type="button" class="btn outline" data-act="ics">${ICON.calendar()} הוסף ליומן</button>
    <button type="button" class="btn outline" data-act="share">${ICON.share()} שתף קישור</button>
  </div>
  <a class="btn outline" href="#/recipe?${q()}">המתכון</a>
  ${tune}
  ${footer(true)}`;
}

function bakeTop(a) {
  return `<div class="top"><a class="back" href="#/plan?${a.q}">→ לכל התוכנית</a>${seasonToggle()}</div>`;
}

function viewBake() {
  // Baking mode always shows the active bake. Opening it without one starts (and locks) the current plan.
  const a = getActive() || startBake();
  const sm = a.summary || {};
  const steps = a.steps.filter((s) => s.presence || s.type === 'eat');
  const i = steps.findIndex((s) => !a.done.includes(s.id));
  if (i === -1) {
    const next = E.nextWaterLevel(sm.flour || st.flour, sm.wl || st.wl);
    return `<div class="k">${bakeTop(a)}
      <h1>בתיאבון!</h1>
      <p class="detail">סיימת את כל הצעדים. כל לחם מלמד משהו, והבא יהיה עוד יותר טוב.</p>
      ${next ? `<div class="box"><small>בפעם הבאה</small>יצא טוב? אפשר לנסות ${next}% מים. <button type="button" class="ghost small" data-act="nextWater" data-val="${next}">כן, בפעם הבאה ${next}%</button></div>` : ''}
      <div class="bottom">
        <a class="ghost center-link" href="${C.whatsappLink(shareUrl(a.q))}" target="_blank" rel="noopener">ספרו לי איך יצא</a>
        <div class="row2">
          <button type="button" class="ghost" data-act="back">→ הקודם</button>
          <button type="button" class="done" data-act="finishBake">סיימתי לאפות</button>
        </div>
      </div></div>`;
  }
  const s = steps[i];
  const t = C.STEP_TEXT[s.type] || {};
  const nextStep = steps[i + 1];
  const pct = Math.round((i / steps.length) * 100);
  const late = Math.round((Date.now() - s.at) / E.MIN);
  const timing = late > 10
    ? `<div class="late">איחור של ${durLabel(late * E.MIN).replace('כ-', '')}, זה בסדר. הזמנים הבאים לא משתנים.</div>`
    : late < -15 ? `<div class="late">הצעד הזה ב-${E.fmtTime(s.at)}. עד אז הלחם עובד לבד.</div>` : '';
  const ph = s.type === 'bake' ? C.BAKE_PHOTO[sm.method || 'pot'] : C.STEP_PHOTO[s.type];
  return `<div class="k">${bakeTop(a)}
    <div><div class="meta"><span>${E.fmtDay(s.at)} · ${E.fmtTime(s.at)}</span><span>צעד ${i + 1} מתוך ${steps.length}</span></div>
    <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="התקדמות"><div style="width:${pct}%"></div></div></div>
    ${timing}
    <h1>${s.title}</h1>
    ${s.detail ? `<p class="detail">${s.detail}</p>` : ''}
    ${s.conflict ? `<p class="conflict">שים לב: הצעד הזה נופל ב${C.CONFLICT_KIND[s.conflict]}</p>` : ''}
    ${ph ? photo(ph[0], ph[1], 'dark') : ''}
    ${t.signs ? `<div class="box"><small>ממשיכים כש</small>${t.signs}</div>` : ''}
    ${t.why ? `<div class="why">
      <button type="button" class="whytoggle" data-act="why" aria-expanded="${showWhy}"><span>למה?</span><span class="switch" aria-hidden="true"><span></span></span></button>
      ${showWhy ? `<p>${t.why}</p>` : ''}
    </div>` : ''}
    <div class="bottom">
      ${nextStep ? `<div class="next">הבא: ${nextStep.title} ב-${E.fmtTime(nextStep.at)}</div>` : ''}
      <div class="row2">
        <button type="button" class="ghost" data-act="back" ${i === 0 ? 'aria-disabled="true"' : ''}>→ הקודם</button>
        <button type="button" class="done" data-act="next" data-val="${s.id}">הבא ←</button>
      </div>
    </div></div>`;
}

function recipeTable() {
  const r = E.computeRecipe({ loaves: st.n, flour: st.flour, season: st.season, water: st.wl });
  return `<div class="card list"><table>
    <thead><tr><th scope="col">רכיב</th><th scope="col">אחוז אופה</th><th scope="col" class="num">גרם</th></tr></thead>
    <tbody>${r.rows.map((x) => `<tr><td>${x.name}</td><td class="muted">${x.pct}</td><td class="num g">${x.grams}</td></tr>`).join('')}</tbody>
  </table><div class="row small muted">משקל בצק כ-${r.total.toLocaleString('he-IL')} גרם, כ-${r.perLoaf} גרם לככר</div></div>`;
}

function waterLevels() {
  const max = E.FLOURS[st.flour].maxWater;
  const txt = C.WATER_TEXT[st.wl];
  return `<section class="card">
    <div class="spread"><div class="q" id="wq">כמה מים?</div><div class="small muted">${txt.name}</div></div>
    <div class="levels" role="group" aria-labelledby="wq">${E.WATER_LEVELS.map((v) => {
      const off = v > max;
      return `<button type="button" class="choice${off ? ' off' : ''}" data-act="water" data-val="${v}" aria-pressed="${st.wl === v}" ${off ? 'aria-disabled="true"' : ''}>${v}%${off ? '<span class="sub">קמח חזק</span>' : ''}</button>`;
    }).join('')}</div>
    <div class="tip">${txt.tip}</div>
  </section>`;
}

function viewRecipe() {
  const r = E.computeRecipe({ loaves: st.n, flour: st.flour, season: st.season, water: st.wl });
  const ratio = st.r || 1;
  const ff = E.finalFeed(r.levain, ratio);
  const seasonNote = st.season === 'winter'
    ? `מצב חורף: מחמצת ${Math.round(r.levainPct * 100)}% (טווח ${r.levainRange}). בקור היא עובדת לאט, אז שמים יותר.`
    : `מצב קיץ: מחמצת ${Math.round(r.levainPct * 100)}% (טווח ${r.levainRange}). בחום היא עובדת מהר, אז שמים פחות.`;
  return `${header({ back: { href: `#/plan?${q()}`, label: 'לתוכנית' } })}
  <h1>המתכון</h1>
  <div class="two">
    <section class="card"><div class="q">ככרות</div><div class="stepper">
      <button type="button" data-act="loaves" data-val="1" aria-label="יותר ככרות">+</button><div class="val">${st.n}</div><button type="button" data-act="loaves" data-val="-1" aria-label="פחות ככרות">−</button>
    </div></section>
    <section class="card"><div class="q" id="rf">קמח</div><div class="choices one" role="group" aria-labelledby="rf">${choice('flour', 'strong', 'חזק')}${choice('flour', 'regular', 'רגיל')}</div></section>
  </div>
  ${waterLevels()}
  ${recipeTable()}
  <div class="info">${seasonNote}</div>
  <section class="card">
    <div class="q">ההאכלה הסופית, ${E.ratioLabel(ratio)}</div>
    <div class="feed"><div><b>${ff.starter}</b><span>מחמצת</span></div><div><b>${ff.flour}</b><span>קמח</span></div><div><b>${ff.water}</b><span>מים</span></div></div>
    <p class="small muted">${r.levain} גרם לבצק, ו-${E.RESERVE} גרם חוזרים למקרר לפעם הבאה.</p>
  </section>
  ${photo('water-compare', 'בצק ב-70% מול בצק ב-82%')}
  <div class="card"><div class="q">מתכון הוא אחוזים, לא כמויות</div><p class="small">הקמח הוא תמיד 100%, וכל השאר נמדד ביחס אליו. ככה אותו מתכון עובד לככר אחת או לארבע. <a href="#/percent?${q()}">עוד על אחוזי אופה</a></p></div>
  ${footer()}`;
}

function viewEquipment() {
  const m = C.EQUIPMENT_MUST;
  return `${header({ back: { href: `#/?${q()}`, label: 'לתכנון' } })}
  <h1>מה צריך כדי להתחיל</h1>
  <p class="muted">${C.EQUIPMENT_INTRO}</p>
  <section class="card must">
    <div class="item">${photo(m.key, m.name, 'thumb')}<div><div class="q">${m.name}</div><div class="small accent">${m.note}</div><div class="small muted">${m.why}</div></div></div>
  </section>
  <div class="daylabel">יש בבית</div>
  <div class="card list">${C.EQUIPMENT.map((it) => `<div class="row item">${photo(it.key, it.name, 'thumb')}<div class="body"><div class="title">${it.name}</div><div class="detail">${it.why}</div><div class="small accent">אין? ${it.alt}</div></div></div>`).join('')}</div>
  <div class="daylabel">מצרכים</div>
  <div class="card"><p>${C.INGREDIENTS}</p></div>
  <p class="small muted pad">${C.EQUIPMENT_OUTRO}</p>
  ${footer()}`;
}

function viewStarterNew() {
  const ready = { ...st, has: 'yes', age: 'week' };
  return `${header({ back: { href: `#/?${q()}`, label: 'לתכנון' } })}
  <h1>מחמצת מאפס</h1>
  <p class="muted">${C.STARTER_INTRO}</p>
  <h2>לפני שמתחילים</h2>
  <ul class="plain">${C.STARTER_BEFORE.map((x) => `<li>${x}</li>`).join('')}</ul>
  <h2>יום אחרי יום</h2>
  <div class="card list">${C.STARTER_DAYS.map((d) => `<details class="step"><summary><div class="row">
      <div class="time">${d.day}</div><div class="body"><div class="title">${d.do}</div><span class="whyhint">מה לצפות</span></div></div></summary>
      <div class="more"><div><b>מה לצפות:</b> ${d.expect}</div>${photo(d.photo, `הצנצנת ב${d.day}`)}</div></details>`).join('')}</div>
  <div class="info">${C.STARTER_SEASON[st.season]}</div>
  <h2>היא מוכנה כש</h2>
  <ul class="plain">${C.STARTER_READY.map((x) => `<li>${x}</li>`).join('')}</ul>
  <h2>מה נורמלי</h2>
  <ul class="plain">${C.STARTER_NORMAL.map((x) => `<li>${x}</li>`).join('')}</ul>
  <div class="note"><b>מתי מתחילים מחדש</b><span>${C.STARTER_NOT_NORMAL}</span></div>
  <a class="btn" href="#/?${q(ready)}">המחמצת מוכנה? בואו נתכנן לחם</a>
  ${footer()}`;
}

function ratioTable() {
  const all = [1, 2, 4, 8, 12];
  return `<div class="card list"><table>
    <thead><tr><th scope="col">יחס</th><th scope="col">חורף</th><th scope="col">קיץ</th></tr></thead>
    <tbody>${all.map((r) => `<tr><td>${E.ratioLabel(r)}</td><td>${E.RATIO_RANGES.winter[r] ? `${E.RATIO_RANGES.winter[r]} שעות` : 'לא מומלץ, איטי מדי'}</td><td>${E.RATIO_RANGES.summer[r]} שעות</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function viewPage(html) {
  const filled = html
    .replace('<div data-slot="recipe-table"></div>', recipeTable())
    .replace('<div data-slot="ratio-table"></div>', ratioTable());
  return `${header({ back: { href: `#/?${q()}`, label: 'לתכנון' } })}<article class="prose">${filled}</article>${footer()}`;
}

// ---------- render ----------
function focusKey(el) {
  if (!el || el === document.body) return null;
  const a = (n) => el.getAttribute(n);
  if (a('data-act')) return `[data-act="${a('data-act')}"]${a('data-key') ? `[data-key="${a('data-key')}"]` : ''}${a('data-val') ? `[data-val="${a('data-val')}"]` : ''}`;
  if (a('data-key')) return `[data-key="${a('data-key')}"]`;
  return null;
}

function render(prevRoute) {
  const fk = focusKey(document.activeElement);
  document.body.dataset.season = st.season;
  document.body.classList.toggle('kitchen', route === 'bake');
  document.body.classList.toggle('no-ph', !C.SHOW_PLACEHOLDERS);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = route === 'bake' ? '#3E3430' : st.season === 'winter' ? '#F2ECE6' : '#F8E9DD';
  let html;
  switch (route) {
    case 'plan': html = viewPlan(); break;
    case 'bake': html = viewBake(); break;
    case 'recipe': html = viewRecipe(); break;
    case 'equipment': html = viewEquipment(); break;
    case 'percent': html = viewPage(C.PAGE_PERCENT); break;
    case 'care': html = viewPage(C.PAGE_STARTER_CARE); break;
    case 'new': html = viewStarterNew(); break;
    default: html = viewHome();
  }
  // Keep number ranges like 6–8 in reading order inside right-to-left text.
  app.innerHTML = html.replace(/(\d[\d.,]*)–(\d[\d.,]*%?)/g, '⁦$1–$2⁩');
  const titles = { plan: 'התוכנית שלך', bake: 'מצב אפייה', recipe: 'המתכון', equipment: 'ציוד', percent: 'אחוזי אופה', care: 'תחזוקת מחמצת', new: 'מחמצת מאפס' };
  document.title = titles[route] ? `${titles[route]} · מחשבון מחמצת` : 'מחשבון מחמצת';
  if (prevRoute !== undefined && prevRoute !== route) window.scrollTo(0, 0);
  else if (fk) { const el = app.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
  if (route === 'bake') requestWakeLock(); else releaseWakeLock();
}

async function requestWakeLock() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* not supported */ }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { if (route === 'bake') requestWakeLock(); render(); }
});

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

function shiftTime(delta) {
  const [h, m] = st.time.split(':').map(Number);
  let mins = h * 60 + m + delta;
  mins = Math.max(0, Math.min(23 * 60 + 30, mins));
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

function go(r) {
  location.hash = `#/${r}?${q()}`;
}

app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const val = b.dataset.val;
  if (act !== 'cancelBake') confirmCancel = false;
  switch (act) {
    case 'season': {
      // A locked bake keeps its times; the switch only changes the colors and texts there.
      update({ season: val }, { keepTuning: true });
      break;
    }
    case 'set': {
      const key = b.dataset.key;
      update({ [key]: key === 'n' ? Number(val) : val });
      break;
    }
    case 'loaves': update({ n: Math.min(4, Math.max(1, st.n + Number(val))) }, { keepTuning: true }); break;
    case 'time': update({ time: shiftTime(Number(val)) }); break;
    case 'method': update({ method: val }, { keepTuning: true }); break;
    case 'water':
      if (b.getAttribute('aria-disabled') === 'true') { toast('בקמח רגיל עוצרים ב-75% מים'); break; }
      update({ wl: Number(val) }, { keepTuning: true });
      break;
    case 'preset': {
      const p = E.PRESETS[val];
      update({ preset: val, ss: p.sleepStart, se: p.sleepEnd, w: p.work, wd: [...p.workDays], ws: p.workStart, we: p.workEnd });
      break;
    }
    case 'wd': {
      const d = Number(val);
      const wd = st.wd.includes(d) ? st.wd.filter((x) => x !== d) : [...st.wd, d].sort();
      update({ wd, preset: 'custom' });
      break;
    }
    case 'fridge': {
      const cur = computePlan().choice.fridge;
      update({ fr: Math.max(E.FRIDGE_MIN, Math.min(E.fridgeMax(), cur + Number(val))) }, { keepTuning: true });
      break;
    }
    case 'ratio': update({ r: Number(val) }, { keepTuning: true }); break;
    case 'applyAlt':
      if (lastAlt) { update({ fr: lastAlt.choice.fridge, r: lastAlt.choice.finalRatio }, { keepTuning: true }); toast('עדכנתי את התוכנית'); }
      break;
    case 'earliest':
      if (lastEarliest) update({ day: isoDay(lastEarliest), time: `${pad(lastEarliest.getHours())}:${pad(lastEarliest.getMinutes())}` });
      break;
    case 'start': startBake(); go('bake'); break;
    case 'next': {
      const a = getActive();
      if (a && !a.done.includes(val)) { a.done.push(val); setActive(a); }
      showWhy = false; render(); window.scrollTo(0, 0);
      break;
    }
    case 'back': {
      if (b.getAttribute('aria-disabled') === 'true') break;
      const a = getActive();
      if (a && a.done.length) { a.done.pop(); setActive(a); }
      showWhy = false; render(); window.scrollTo(0, 0);
      break;
    }
    case 'why': showWhy = !showWhy; render(); break;
    case 'nextWater': update({ wl: Number(val) }, { keepTuning: true }); toast(`בפעם הבאה: ${val}% מים`); break;
    case 'finishBake': setActive(null); toast('כל הכבוד! האפייה הסתיימה'); go(''); break;
    case 'cancelBake':
      if (!confirmCancel) { confirmCancel = true; render(); break; }
      confirmCancel = false; setActive(null); toast('האפייה בוטלה'); render();
      break;
    case 'install':
      if (installPrompt) { installPrompt.prompt(); try { await installPrompt.userChoice; } catch (err) { /* ignore */ } installPrompt = null; render(); }
      break;
    case 'installHelp': showInstallHelp = !showInstallHelp; render(); break;
    case 'installDismiss': store(INSTALL_KEY, true); render(); break;
    case 'ics': {
      const locked = isLocked();
      const steps = locked ? locked.steps : computePlan().steps;
      const ics = buildIcs(steps, { url: shareUrl(), why: C.STEP_TEXT });
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sourdough-plan.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('קובץ היומן ירד. פותחים אותו כדי להוסיף את הצעדים ליומן');
      break;
    }
    case 'share': {
      const url = shareUrl();
      const text = `התוכנית שלי ללחם מחמצת: לתנור ${ovenPhrase(ovenDate(st).getTime())}`;
      if (navigator.share) navigator.share({ title: 'מחשבון מחמצת', text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('הקישור הועתק'), () => toast('לא הצלחתי להעתיק את הקישור'));
      break;
    }
    default: break;
  }
});

app.addEventListener('change', (e) => {
  const el = e.target;
  const key = el.dataset && el.dataset.key;
  if (!key) return;
  if (key === 'w') update({ w: el.checked, preset: 'custom' });
  else if (TIME_RE.test(el.value)) update({ [key]: el.value, preset: 'custom' });
});

window.addEventListener('hashchange', () => {
  const prev = route;
  const r = readRoute();
  route = r.route;
  if (r.qs) st = fromQuery(r.qs, st);
  save();
  render(prev);
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (route === '') render();
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

history.replaceState(null, '', `#/${route}?${q()}`);
render();
