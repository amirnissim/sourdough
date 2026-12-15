import * as E from './engine.js';
import * as C from './content.js';
import { buildIcs } from './ics.js';
import { APP_VERSION } from './version.js';
import { T, t as tx } from './texts.js';
import * as S from './store.js';
import * as B from './bakes.js';

const app = document.getElementById('app');
const STORE_KEY = 'sourdough:last';
const WELCOME_KEY = 'sourdough:welcomed';

// ---------- icons (inline SVG, stroke only) ----------
const svg = (paths, size, label, color = 'currentColor') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${paths}</svg>`;
const escHtml = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ICON = {
  house: (label, color) => svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>', 18, label, color || 'var(--accent)'),
  hourglass: (label) => svg('<path d="M6 3h12"/><path d="M6 21h12"/><path d="M7 3c0 5 10 6 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 6-10 9s10 4 10 9"/>', 16, label, 'var(--muted)'),
  calendar: () => svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 20),
  share: () => svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', 20),
  mail: () => svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', 20),
  chat: () => svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', 20),
  camera: () => svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 24),
  bag: () => svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 20, '', 'var(--accent)'),
  phone: () => svg('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>', 26, '', 'var(--accent)'),
  bread: (c) => svg('<path d="M4 11a8 5 0 0 1 16 0v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 9l1.5 2M13.5 8.5l1.5 2"/>', 22, '', c),
  plus: (c) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', 22, '', c),
  info: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.5"/>', 16, '', 'currentColor'),
  book: (c, size = 22) => svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>', size, '', c),
  snow: () => svg('<path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5L4.9 17.5"/>', 16),
  sun: () => svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>', 16),
  close: () => svg('<path d="M6 6l12 12M18 6L6 18"/>', 20),
  chevron: () => svg('<path d="M6 9l6 6 6-6"/>', 18),
  sprout: (c) => svg('<path d="M12 21V11"/><path d="M12 11C12 7 9 4 5 4c0 4 3 7 7 7z"/><path d="M12 13c0-3 2.5-5.5 6-5.5 0 3.5-2.5 5.5-6 5.5z"/>', 22, '', c),
  check: () => svg('<path d="M5 12l5 5 9-10"/>', 16),
  repeat: () => svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>', 16),
  history: () => svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>', 18),
  speaker: () => svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', 20),
  plusPlain: () => svg('<path d="M12 5v14M5 12h14"/>', 24),
  dots: () => svg('<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>', 22),
  list: () => svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', 20),
  pencil: () => svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 20),
  alarm: () => svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 4L3 6M19 4l2 2"/>', 16),
  help: () => svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><path d="M12 17v.5"/>', 18),
  clock: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 16),
  bell: () => svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>', 24, '', 'var(--accent)'),
  undo: () => svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 14),
  thermo: () => svg('<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 10v6"/>', 18),
  whatsapp: () => svg('<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7z"/><path d="M9.5 9.2c0 2.6 2.7 5.3 5.3 5.3l1-1.2-1.6-.8-.8.8c-1-.4-2-1.4-2.4-2.4l.8-.8-.8-1.6z"/>', 20),
  checkBig: () => svg('<path d="M5 12l5 5 9-10"/>', 24),
};

// ---------- photos ----------
// A slot for an optional photo. Shows the image if images/<key>.jpg exists, otherwise a placeholder.
function photo(key, label, cls = '') {
  return `<figure class="photo missing ${cls}"><img src="${C.IMAGE_DIR}${key}.jpg" alt="${label}" loading="lazy" onload="this.parentNode.classList.remove('missing')"><figcaption>${ICON.camera()}<span>${tx('app.photo', { label })}</span></figcaption></figure>`;
}

// ---------- state ----------
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// A day ('2026-12-18') and a time ('11:00') as one moment, on the wall clock.
const atDayTime = (day, t) => { const [y, mo, d] = day.split('-').map(Number); const [h, mi] = t.split(':').map(Number); return new Date(y, mo - 1, d, h, mi).getTime(); };
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

function ovenDate(st) {
  const d = parseDay(st.day);
  const [h, mi] = st.time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi);
}

function toOpts(st) {
  return {
    ovenTime: ovenDate(st), season: st.season, loaves: st.n, together: Math.min(st.k || 1, st.n), size: st.size, flour: st.flour, method: st.method, starterAge: st.age, water: st.wl,
    schedule: E.QUIET_NIGHT,
  };
}

// The baker picks when they eat; the plan runs back from it. Eating is two hours after the last loaf
// is out, so the oven goes in that long, plus the baking of every loaf, before. The oven's time is what
// the plan and its links keep; the time to eat is worked out from it, and set through it.
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const HALF = 30 * E.MIN;
function eatOffset(s) {
  const steps = E.plan(toOpts(s), { fridge: s.fr ?? undefined, finalRatio: s.r ?? undefined }).steps;
  const eat = steps.find((x) => x.type === 'eat');
  return eat.at - ovenDate(s).getTime();
}
const eatOf = (s) => ovenDate(s).getTime() + eatOffset(s);
function ovenFor(s, eat) {
  const o = new Date(eat - eatOffset(s));
  return { day: isoDay(o), time: hhmm(o) };
}
const roundUpHalf = (ms) => Math.ceil(ms / HALF) * HALF;

// The first time to offer: the earliest that keeps every step out of the night, eating on the half hour.
function suggested(base) {
  const t = E.suggestOven(toOpts({ ...base, day: isoDay(new Date()), time: '08:00' }));
  const s = { ...base, day: isoDay(t), time: hhmm(t) };
  return ovenFor(s, roundUpHalf(eatOf(s)));
}

function defaults() {
  const st = { season: E.defaultSeason(), age: 'twoWeeks', method: 'pot', mx: 'hand', n: 2, k: 1, size: 'medium', flour: 'regular', wl: E.WATER_START, fr: null, r: null };
  return Object.assign(st, suggested(st));
}

const MAX_LOAVES = 8;
const pick = (v, allowed, dflt) => (allowed.includes(v) ? v : dflt);

function fromQuery(qs, base) {
  const p = new URLSearchParams(qs);
  const st = { ...base };
  if (p.has('s')) st.season = pick(p.get('s'), E.KITCHEN, st.season);
  if (p.has('a')) st.age = pick(p.get('a'), Object.keys(E.STARTER_AGE), st.age);
  if (p.has('m')) st.method = pick(p.get('m'), Object.keys(E.METHODS), st.method);
  if (p.has('mx')) st.mx = pick(p.get('mx'), ['hand', 'mixer'], st.mx);
  if (p.has('n')) st.n = Math.min(MAX_LOAVES, Math.max(1, parseInt(p.get('n'), 10) || st.n));
  st.size = pick(p.get('sz'), Object.keys(E.SIZES), p.has('n') ? 'medium' : st.size);
  if (p.has('k')) st.k = Math.min(4, Math.max(1, parseInt(p.get('k'), 10) || 1));
  if (p.has('f')) st.flour = pick(p.get('f'), Object.keys(E.FLOURS), st.flour);
  if (p.has('wl')) st.wl = pick(parseInt(p.get('wl'), 10), E.WATER_LEVELS, st.wl);
  if (p.has('d') && DAY_RE.test(p.get('d'))) st.day = p.get('d');
  if (p.has('t') && TIME_RE.test(p.get('t'))) st.time = p.get('t');
  if (p.has('fr')) { const v = parseInt(p.get('fr'), 10); st.fr = Number.isFinite(v) ? v : null; }
  if (p.has('r')) { const v = parseInt(p.get('r'), 10); st.r = [1, 2, 4, 8, 12].includes(v) ? v : null; }
  st.wl = E.waterFor(st.flour, st.wl);
  return st;
}

function q(s = st) {
  const p = new URLSearchParams({
    s: s.season, a: s.age, m: s.method, mx: s.mx, n: s.n, sz: s.size || 'medium', k: Math.min(s.k || 1, s.n), f: s.flour, wl: s.wl, d: s.day, t: s.time,
  });
  if (s.fr != null) p.set('fr', s.fr);
  if (s.r != null) p.set('r', s.r);
  return p.toString();
}

const ALIAS = { kitchen: 'bake', new: 'starter', home: '', wizard: 'newbake' };
const ROUTES = ['welcome', 'mine', 'past', 'newbake', 'when', 'principles', 'glossary', 'plan', 'bake', 'recipe', 'guides', 'equipment', 'starter', 'care', 'technique', 'water', 'seasons', 'how', 'percent'];

function readRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  const [r, qs = ''] = h.split('?');
  let name = r in ALIAS ? ALIAS[r] : r;
  if (!ROUTES.includes(name)) name = 'mine';
  const sp = new URLSearchParams(qs);
  return { route: name, qs, sec: sp.get('sec'), step: Math.max(0, Math.min(4, parseInt(sp.get('step'), 10) || 0)) };
}

// ---------- storage ----------
function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function store(key, val) { try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ } }

const routeId = () => new URLSearchParams(readRoute().qs).get('id');

function loadState() {
  const { qs } = readRoute();
  const base = defaults();
  if (qs) return fromQuery(qs, base);
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
      const st = fromQuery(saved, base);
      if (ovenDate(st) < new Date()) { Object.assign(st, suggested(st)); st.fr = null; st.r = null; }
      return st;
    }
  } catch (e) { /* storage unavailable */ }
  return base;
}

let st = loadState();
let route = readRoute().route;
let lastEarliest = null;
let confirmCancel = false;
let confirmDelete = false;
let installPrompt = null;
let wakeLock = null;
let speaking = false;
let sec = readRoute().sec;
let planLanded = '';
let menuOpen = false;
let zoomId = null;
let notYet = false;
let notYetMins = 60;
let editId = null;
const alerted = new Set();

// 4.x kept one active bake and one saved plan. Both become bakes in the list.
B.migrate();
{
  const d = S.getDraft();
  if (d && d.q) {
    const ds = fromQuery(d.q, defaults());
    if (ovenDate(ds) > new Date()) B.putBake(makeBake(ds));
    S.setDraft(null);
  }
}

// Opening the site with no address (for example from the home screen) shows המאפייה.
if (!location.hash && B.getBakes().length) {
  route = 'mine';
} else if (!location.hash && !load(WELCOME_KEY)) {
  // First visit with no address: show the welcome page once. Shared plan links skip it.
  route = 'welcome';
}

// A new bake not saved yet: kept while its two screens are open, picked up again on the next "אפייה חדשה".
const DRAFT_KEY = 'sourdough:draft';
const keepDraft = () => { try { localStorage.setItem(DRAFT_KEY, q()); } catch (e) { /* ignore */ } };
const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } };
function loadDraft() {
  let d = null;
  try { d = localStorage.getItem(DRAFT_KEY); } catch (e) { /* ignore */ }
  if (!d) return false;
  Object.assign(st, fromQuery(d, st));
  return true;
}
function save() {
  try { localStorage.setItem(STORE_KEY, q()); } catch (e) { /* ignore */ }
}

function update(changes, { keepTuning = false } = {}) {
  // A change of recipe on the new-bake screen keeps the time to eat; the oven moves instead.
  const keepEat = ['newbake', 'when'].includes(route) && !('day' in changes) ? eatOf(st) : null;
  Object.assign(st, changes);
  st.wl = E.waterFor(st.flour, st.wl);
  if (!keepTuning) { st.fr = null; st.r = null; }
  if (keepEat != null) Object.assign(st, ovenFor(st, keepEat));
  save();
  history.replaceState(null, '', `#/${route}?${q()}${extraQ()}`);
  render();
}

function extraQ() {
  if (sec) return `&sec=${sec}`;
  const id = ['past', 'bake', 'plan', 'recipe'].includes(route) && routeId();
  return id ? `&id=${id}` : '';
}

function ovenPhrase(ms) {
  const d = E.fmtDay(ms);
  const near = d.startsWith(T['days.today']) || d.startsWith(T['days.tomorrow']);
  return tx(near ? 'when.near' : 'when.far', { day: d, time: E.fmtTime(ms) });
}

// "2 ככרות בינוניות", "ככר אחת גדולה": the size always shows.
const loavesLabel = (n, size = 'medium') => (n === 1 ? tx('loaves.one', { size: T[`size.${size}`] }) : tx('loaves.many', { n, size: T[`size.${size}.pl`] }));

const shareUrl = (qs = q()) => `${location.origin}${location.pathname}#/plan?${qs}`;

// ---------- plan source: locked (active bake) or computed ----------
function planFor(s) {
  let res = E.plan(toOpts(s), { fridge: s.fr ?? undefined, finalRatio: s.r ?? undefined });
  // Nothing tuned by hand: quietly take the arrangement that keeps steps out of the night.
  const alt = res.alternative;
  if (s.fr == null && s.r == null && alt && !alt.tooSoon && alt.conflicts < res.conflicts.length) {
    res = { ...E.plan(toOpts(s), { fridge: alt.choice.fridge, finalRatio: alt.choice.finalRatio }), arranged: true };
  }
  return res;
}
function computePlan() { return planFor(st); }

// A new bake from a plan. It stays "planned" until its first time at home.
function makeBake(s) {
  const res = planFor(s);
  return B.newBake({
    q: q(s),
    steps: res.steps.map(({ id, type, at, until, dur, presence, title, detail, conflict, ratio, amt, fridgeMin }) => ({ id, type, at, until, dur, presence, title, detail, conflict, ratio, amt, fridgeMin })),
    summary: { n: s.n, k: Math.min(s.k || 1, s.n), size: s.size || 'medium', flour: s.flour, wl: s.wl, method: s.method, mx: s.mx, oven: ovenDate(s).getTime() },
  });
}

// The bake a screen is about (plan, recipe), from the address.
const bakeOfRoute = () => { const id = routeId(); return id ? B.getBake(id) : null; };
// Its steps at the times they now have.
function effSteps(b) {
  const t = B.track(b);
  return b.steps.map((x) => ({ ...x, at: t.eff[x.id] ?? x.at }));
}

// ---------- small pieces ----------
const link = (r, extra = '') => `#/${r}?${q()}${extra}`;

function header({ title, back, badge = false, action = '' }) {
  return `<header class="pagehead">
    ${back ? `<a class="back" href="${back.href}" data-act="goBack">→ ${back.label}</a>` : ''}
    <div class="titlerow"><h1>${title}${badge ? ` <span class="badge">${T['app.badge']}</span>` : ''}</h1>${action}</div>
  </header>`;
}

function choice(key, val, label, sub = '', extra = '') {
  const on = String(st[key]) === String(val);
  return `<button type="button" class="choice" data-act="set" data-key="${key}" data-val="${val}" aria-pressed="${on}" ${extra}>${label}${sub ? `<span class="sub">${sub}</span>` : ''}</button>`;
}


// "שאלה או תקלה?" with a way to write: WhatsApp, and mail when an address is set.
function contactCard() {
  const mail = C.CONTACT_EMAIL ? `<a class="contactlink" href="${C.mailLink()}">${ICON.mail()}<span>${T['contact.mail']}</span></a>` : '';
  return `<section class="contact"><span class="q">${T['wa.button']}</span><div class="contactlinks">
    <a class="contactlink" href="${C.whatsappLink('')}" target="_blank" rel="noopener">${ICON.chat()}<span>${T['contact.wa']}</span></a>${mail}</div></section>`;
}

function durLabel(ms, about = true) {
  const mins = Math.round(ms / E.MIN);
  if (mins < 60) return tx('time.minutes', { n: mins });
  const h = Math.round(mins / 30) / 2;
  return tx(about ? 'time.hoursAbout' : 'time.hoursShort', { n: h });
}

function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}

// A compact note at the foot of עזרה: why, and how on each phone. The browser's own install button only where it offers one.
function installCard() {
  return `<section class="installmini">${ICON.phone()}<div class="grow">
      <div><b>${T['install.title']}</b> <span class="muted">· ${T['install.text']}</span></div>
      <div class="small">${C.INSTALL_IOS}</div><div class="small">${C.INSTALL_ANDROID}</div>
      ${installPrompt ? `<button type="button" class="linkbtn small" data-act="install">${T['install.button']}</button>` : ''}
    </div></section>`;
}

function tabbar() {
  const cur = route === 'welcome' ? 'welcome' : ['mine', 'bake', 'plan', 'recipe', 'newbake', 'when', 'past'].includes(route) ? 'mine' : 'guides';
  const tabs = [
    ['welcome', T['tabs.welcome'], ICON.sprout, link('welcome')],
    ['mine', T['tabs.mine'], ICON.bread, '#/mine'],
    ['guides', T['tabs.guides'], ICON.book, link('guides')],
  ];
  return tabs.map(([k, label, icon, href]) => {
    const on = k === cur;
    return `<a href="${href}" class="tab${on ? ' on' : ''}" ${on ? 'aria-current="page"' : ''}><span class="pill">${icon('currentColor')}</span>${label}</a>`;
  }).join('');
}

const STAGE_KEYS = E.STAGES;
const KITCHEN_ICON = { winter: () => ICON.snow(), mild: () => ICON.thermo(), summer: () => ICON.sun() };

// ---------- המאפייה: three lists (in progress, planned, finished) ----------
// How much a stage's time can move: a refresh, the feeding and the oven can (the dough waits in the
// fridge); the dough and shaping happen at home, on time.
const FLEX_OF = { wake: 'wake', final: 'final', autolyse: 'dough', levain: 'dough', fold: 'dough', check: 'dough', divide: 'shape', shape: 'shape', preheat: 'oven', bake: 'oven', eat: 'oven' };
const flexOf = (blk) => FLEX_OF[blk.steps[0].type] || 'dough';
const isFlex = (blk) => ['wake', 'final', 'oven'].includes(flexOf(blk));
const flexLine = (blk) => (isFlex(blk) ? `<p class="flexline">${ICON.clock()}<span>${T[`flex.card.${flexOf(blk)}`]}</span></p>` : '');
const sessName = (blk) => T[`sess.${blk.steps[0].type}`] || T[`cal.${STAGE_KEYS[blk.stage]}`];
const sessWhat = (blk) => T[`sessWhat.${blk.steps[0].type}`] || blk.steps.map((s) => s.title).join(', ');

// "היום 15:40", "מחר 07:00", "שבת 08:00".
function dayTime(ms) {
  const d = E.fmtDay(ms);
  const day = d.startsWith(T['days.today']) ? T['days.today'] : d.startsWith(T['days.tomorrow']) ? T['days.tomorrow'] : E.DAY_NAMES[new Date(ms).getDay()];
  return `${day} ${E.fmtTime(ms)}`;
}
// "15:40" today, otherwise like dayTime.
function whenShort(ms) {
  return E.dayKey(ms) === E.dayKey(Date.now()) ? E.fmtTime(ms) : dayTime(ms);
}
// "30 דקות", "שעה ו־20 דקות", "כ־6 שעות".
function inLabel(ms) {
  const mins = Math.max(1, Math.round(ms / E.MIN));
  if (mins < 60) return mins === 1 ? T['time.oneMinute'] : tx('time.minutes', { n: mins });
  const h = Math.floor(mins / 60); const m = mins % 60;
  const hw = h === 1 ? T['time.oneHour'] : h === 2 ? T['time.twoHours'] : tx('time.hours', { n: h });
  if (h >= 3 || m < 5) return h >= 3 ? tx('time.aboutHours', { n: Math.round(mins / 60) }) : hw;
  return tx('time.hoursAndMinutes', { h: hw, m });
}
function bakeName(b) {
  const eatStep = b.steps && b.steps.find((x) => x.type === 'eat');
  const oven = eatStep ? eatStep.at : (b.summary && b.summary.oven) || Date.now();
  const d = new Date(oven);
  const far = oven - Date.now() > 6 * 24 * E.HOUR;
  const date = `${d.getDate()}.${d.getMonth() + 1}`;
  const key = d.getDay() === 6 ? (far ? 'bake.nameSatFar' : 'bake.nameSat') : (far ? 'bake.nameFar' : 'bake.name');
  return tx(key, { day: E.DAY_NAMES[d.getDay()], date, time: E.fmtTime(oven) });
}
const bakeHref = (b) => `#/bake?${b.q}&id=${b.id}`;
const chip = (text, cls = '', icon = '') => `<span class="chip ${cls}">${icon}${text}</span>`;
const recipeLine = (n, flour, wl, size) => tx('hist.sub', { loaves: loavesLabel(n, size), water: wl, flour: E.FLOURS[flour].label });
const noteText = (e) => [...(e.tags || []).map((k) => T[`tag.${k}`]), e.note].filter(Boolean).join('. ');

function miniDots(t) {
  const n = t.blocks.length;
  const dots = t.blocks.map((blk) => `<i class="${blk.done ? 'done' : blk.current ? 'cur' : ''}"></i>`).join('');
  return `<span class="minidots" role="img" aria-label="${tx('a11y.homeTimes', { done: t.doneBlocks, n })}">${dots}</span>`;
}

// One line about where a bake stands: used in the lists and in the live bar.
function liveLine(b, t, now = Date.now()) {
  if (t.state === 'home' && t.step) {
    const left = t.stepAt - now;
    return {
      status: left > E.MIN ? tx('live.in', { title: t.step.title, d: inLabel(left) }) : tx('live.now', { title: t.step.title }),
      meta: tx('live.homeUntil', { time: E.fmtTime(t.block.end) }),
    };
  }
  if (t.state === 'ready') return { status: T['live.ready'], meta: '' };
  if (t.state === 'planned') return { status: tx('live.starts', { when: ovenPhrase(t.blocks[0].start) }), meta: recipeLine(b.summary.n, b.summary.flour, b.summary.wl, b.summary.size) };
  const what = t.wait ? (t.wait.id === 'fridgeWait' ? T['away.fridgeTitle'] : t.wait.title) : T['live.waiting'];
  return { status: what, meta: t.next ? tx('live.freeUntil', { when: whenShort(t.next.start) }) : '' };
}

function photoThumb(entry, cls = 'thumb') {
  const url = entry.photo ? S.photoUrl(entry.id, () => render()) : null;
  return url
    ? `<figure class="photo ${cls}"><img src="${url}" alt="${tx('past.title', { date: dayDate(entry.at) })}"></figure>`
    : `<figure class="photo missing ${cls}"><figcaption>${ICON.camera()}</figcaption></figure>`;
}
const dayDate = (ms) => { const d = new Date(ms); return `${E.DAY_NAMES[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`; };

// A row in any of the lists: tap to open, ⋮ for its menu (delete is there).
function listRow(id, href, inner) {
  return `<li class="rowitem"><div class="rowin">
    <a class="bakerow" href="${href}">${inner}</a>
    <button type="button" class="rowmenu" data-act="menu" data-val="${id}" aria-label="${T['menu.label']}" aria-haspopup="menu" aria-expanded="${menuOpen === id}">${ICON.dots()}</button></div></li>`;
}

function bakeRow(b, t) {
  const l = liveLine(b, t);
  const lead = t.state === 'planned'
    ? `<span class="lead soft">${ICON.calendar()}</span>`
    : `<span class="lead strong">${ICON.bread('#fff')}</span>`;
  return listRow(b.id, bakeHref(b), `${lead}
    <span class="body"><span class="title">${bakeName(b)}</span><span class="status${t.state === 'home' ? ' hot' : ''}">${l.status}</span>
    <span class="detail">${t.state === 'planned' ? '' : miniDots(t)}${l.meta}</span></span>`);
}

function pastRow(e) {
  const status = [e.rating ? T[`rate.${e.rating}`] : T['hist.noRating'], noteText(e)].filter(Boolean).join(' · ');
  return listRow(e.id, `#/past?${q()}&id=${e.id}`, `${photoThumb(e)}
    <span class="body"><span class="title">${dayDate(e.at)}</span><span class="status">${status}</span><span class="detail">${recipeLine(e.n, e.flour, e.wl, e.size)}</span></span>`);
}

// The ⋮ menu of a finished bake.
function pastMenu(e) {
  const item = (act, icon, text, cls = '') => `<button type="button" role="menuitem" class="${cls}" data-act="${act}" data-val="${e.id}">${icon}<span>${text}</span></button>`;
  return `<div class="scrim" data-act="menuClose"></div><div class="sheet" role="menu" aria-label="${T['menu.label']}">
    <a role="menuitem" href="#/past?${q()}&id=${e.id}">${ICON.book('currentColor', 20)}<span>${T['menu.details']}</span></a>
    ${item('again', ICON.plusPlain(), T['hist.again'])}
    ${item('menuDelHist', ICON.close(), T[confirmDelete ? 'hist.deleteConfirm' : 'hist.delete'], 'warn')}
  </div>`;
}

const group = (title, n, rows) => `<div class="grouphead"><h2>${title}</h2><span>${n}</span></div><ul class="card list">${rows}</ul>`;

// Files a bake among the finished ones.
function finish(b) {
  const sm = b.summary || {};
  const p = new URLSearchParams(b.q);
  S.addToHistory({
    id: b.id, at: sm.oven || Date.now(), n: sm.n, k: sm.k || 1, size: sm.size || 'medium', flour: sm.flour, wl: sm.wl, method: sm.method, mx: sm.mx,
    season: p.get('s') || st.season, rating: null, tags: [], note: '', photo: false,
    stepNotes: b.steps.filter((s) => b.notes && b.notes[s.id]).map((s) => ({ title: s.title, note: b.notes[s.id] })),
    extras: addedOf(b),
  });
  S.clearJustDone();
  B.removeBake(b.id);
}

function trackedBakes(now = Date.now()) {
  const out = [];
  for (const b of B.getBakes()) {
    const t = B.track(b, now);
    // A bake left "ready" for a day goes among the finished ones by itself.
    if (t.state === 'ready' && t.lastEnd && now > t.lastEnd + 24 * E.HOUR) { finish(b); continue; }
    out.push({ b, t });
  }
  const key = ({ t }) => (t.state === 'home' ? t.stepAt : t.next ? t.next.start : t.lastEnd || 0);
  return out.sort((x, y) => key(x) - key(y));
}

// Days since the last bake: its leftover starter went into the fridge then.
function starterDays() {
  const last = S.getHistory()[0];
  return last ? Math.max(0, Math.floor((Date.now() - last.at) / (24 * E.HOUR))) : null;
}
// The recipe of the last bake (with the water chosen for next time), to start the next one from.
function lastRecipe() {
  const en = S.getHistory()[0];
  return en ? { n: en.n || st.n, k: en.k || 1, size: en.size || 'medium', flour: en.flour || st.flour, wl: E.waterFor(en.flour || st.flour, en.nextWl || en.wl || st.wl), method: en.method || st.method, mx: en.mx || st.mx } : {};
}
const ageFor = (days) => (days == null ? null : days <= 7 ? 'week' : days <= 14 ? 'twoWeeks' : 'more');

// Nothing in progress or planned: offer the nearest convenient time, with last time's recipe.
// The bakery with no bake: when do we eat next? The nearest comfortable time to start from, moved
// on the same − [field] + as the new-bake screen; "תכנון הלחם" takes it there.
let heroEat = null;
function heroRecipe() {
  const days = starterDays();
  const base = { ...st, ...lastRecipe() };
  return { ...base, ...suggested(base), fr: null, r: null, age: ageFor(days) || st.age };
}
// The earliest time to eat that the plan allows, on the half hour.
function heroEarliest() {
  const s = heroRecipe();
  const res = planFor({ ...s, ...ovenFor(s, Date.now()) });
  return roundUpHalf((res.earliest ? res.earliest.getTime() : Date.now()) + eatOffset(s));
}
function nextBreadCard() {
  const s = heroRecipe();
  const eat = heroEat || eatOf(s);
  const plan = planFor({ ...s, ...ovenFor(s, eat) });
  const first = plan.steps.find((x) => x.presence);
  return `<section class="card hero">
    <span class="lead strong">${ICON.bread('#fff')}</span>
    <div class="big">${T['bakery.heroTitle']}</div>
    ${eatPick(eat, { act: 'heroShift', open: 'heroPick' })}
    <p class="small muted center-text">${tx('planned.starts', { when: dayTime(first.at) })}</p>
    <button type="button" class="btn" data-act="newBake">${T['bakery.heroButton']}</button>
    <a class="center small" href="${link('starter')}">${T['status.empty.noStarter']}</a>
  </section>${pickerOpen === 'hero' ? ovenPicker(eat) : ''}`;
}

function viewMine() {
  const all = trackedBakes();
  const live = all.filter(({ t }) => t.state !== 'planned');
  const planned = all.filter(({ t }) => t.state === 'planned');
  const past = S.getHistory();
  const parts = [];
  if (live.length) parts.push(group(T['bakery.now'], live.length, live.map(({ b, t }) => bakeRow(b, t)).join('')));
  if (planned.length) parts.push(group(T['bakery.planned'], planned.length, planned.map(({ b, t }) => bakeRow(b, t)).join('')));
  const empty = !live.length && !planned.length;
  if (empty) parts.push(nextBreadCard());
  if (past.length) parts.push(group(T['bakery.past'], past.length, past.slice(0, 30).map(pastRow).join('')));
  // The ⋮ of a row opens its menu here, over the list.
  const open = menuOpen && (all.find(({ b }) => b.id === menuOpen) || past.find((e) => e.id === menuOpen));
  if (open) parts.push(open.b ? menuSheet(open.b, open.t) : pastMenu(open));
  // The card already has the button; the floating one comes back once there is a bake.
  return `${header({ title: T['bakery.title'] })}
  ${parts.join('\n')}
  ${empty ? '' : `<button type="button" class="fab" data-act="newBake">${ICON.plusPlain()}<span>${T['bakery.new']}</span></button>`}`;
}

// Sharing a finished bake with friends: its photo and a word about the app, through the phone's own
// share sheet (WhatsApp among them); with no photo, or no sheet, straight to WhatsApp with the words.
async function shareBake(id) {
  const e = S.getEntry(id);
  if (!e) return;
  const text = tx('share.bake', { url: `${location.origin}${location.pathname}` });
  const url = e.photo ? S.photoUrl(id) : null;
  if (url && navigator.canShare) {
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], 'sourdough.jpg', { type: blob.type || 'image/jpeg' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
    } catch (err) {
      if (err && err.name === 'AbortError') return; // the baker closed the sheet
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}

// ---------- a past bake: how it came out, photo and notes ----------
function viewPast() {
  const id = routeId();
  const e = S.getEntry(id);
  if (!e) return viewMine();
  const next = E.nextWaterLevel(e.flour, e.wl);
  const rate = ['great', 'ok', 'bad'].map((k) => `<button type="button" class="choice" data-act="rate" data-id="${e.id}" data-val="${k}" aria-pressed="${e.rating === k}">${T[`rate.${k}`]}</button>`).join('');
  const tags = ['dense', 'sour', 'pale', 'flat', 'perfect'].map((k) => `<button type="button" class="tag" data-act="tag" data-id="${e.id}" data-val="${k}" aria-pressed="${(e.tags || []).includes(k)}">${T[`tag.${k}`]}</button>`).join('');
  return `${header({ title: tx('past.title', { date: dayDate(e.at) }), back: { href: '#/mine', label: T['bakery.title'] } })}
  <p class="summary">${recipeLine(e.n, e.flour, e.wl, e.size)}</p>
  <section class="card status">
    <div class="field-col"><div class="q" id="rq">${T['done.rateQ']}</div><div class="choices three-col" role="group" aria-labelledby="rq">${rate}</div></div>
    ${next && e.rating === 'great' ? `<div class="tip">${tx('done.nextWater', { n: next })} <button type="button" class="linkbtn" data-act="nextWater" data-id="${e.id}" data-val="${next}">${tx('done.nextWaterButton', { n: next })}</button></div>` : ''}
    <div class="field-col"><div class="photo-row">${photoThumb(e, 'thumb lg')}<label class="btn outline small filebtn">${ICON.camera()} ${T['done.photoPick']}<input type="file" accept="image/*" data-photo="${e.id}"></label></div></div>
    <div class="field-col"><label class="q" for="note">${T['done.notes']}</label><div class="tags" role="group">${tags}</div>
      <textarea id="note" rows="2" data-note="${e.id}" placeholder="${T['done.notesPlaceholder']}">${e.note || ''}</textarea></div>
    ${e.extras ? `<p class="small muted">${tx('past.extras', { g: e.extras })}</p>` : ''}
    ${(e.stepNotes || []).length ? `<div class="field-col"><div class="q">${T['past.stepNotes']}</div><ul class="stepnotes">${e.stepNotes.map((x) => `<li><b>${escHtml(x.title)}</b> ${escHtml(x.note)}</li>`).join('')}</ul></div>` : ''}
  </section>
  <button type="button" class="btn" data-act="shareBake" data-val="${e.id}">${ICON.whatsapp()} ${T['share.whatsapp']}</button>`;
}

// ---------- the bake page ----------
// Every stage leads to itself in "כל הצעדים", as the rows under "השלבים הבאים" do.
// A short list of what the hands do in a step, with amounts and timers.
// Olives (or another addition) as added: none until marked, then their weight, which can be changed.
const addedOf = (b) => (b && b.extras && b.extras.olives) || 0;
// A loaf's weight with what was added: the recipe's dough plus the additions, shared by the loaves.
const loafWeight = (b, a) => Math.round((a.weight * a.n + addedOf(b)) / a.n / 10) * 10;
function extraPill(b, x) {
  if (x.extra !== 'olives' || !b) return '';
  const g = addedOf(b);
  return g ? `<button type="button" class="ghostpill xpill on" data-act="extraPick">${ICON.pencil()} ${tx('act.grams', { g, name: '' }).trim()}</button>`
    : `<button type="button" class="ghostpill xpill" data-act="extraAdd">${T['extras.add']}</button>`;
}
let extraPick = false;
function extraPicker(b) {
  const g = addedOf(b);
  const vals = Array.from({ length: 31 }, (_, i) => i * 10);
  return `<div class="scrim" data-act="pickClose"></div><div class="sheet picker" role="dialog" aria-label="${T['extras.title']}">
    <h2>${T['extras.title']}</h2>
    <div class="wheels one"><div class="wheel" data-wheel="g" data-sel="${Math.max(0, vals.indexOf(Math.round(g / 10) * 10))}" role="listbox" aria-label="${T['extras.title']}" tabindex="0">${vals.map((v) => `<div class="wi" role="option" data-v="${v}">${tx('act.grams', { g: v, name: '' }).trim()}</div>`).join('')}</div></div>
    <div class="row2"><button type="button" class="btn outline" data-act="pickClose">${T['common.cancel']}</button><button type="button" class="btn" data-act="pickOk">${T['picker.ok']}</button></div>
  </div>`;
}
function stepActions(s, b) {
  const a = s.amt;
  const L = (key, vars) => ({ text: tx(key, vars || {}) });
  const timer = (min, key) => ({ text: T[key], timer: min });
  if (!a) return [{ text: s.detail || s.title }];
  switch (s.type) {
    case 'wake': return [L('act.wake.keep', a), L('act.wake.feed', a), L('act.cover')];
    case 'final': return [L('act.final.weigh', a), L('act.final.feed', a), L('act.cover')];
    case 'autolyse': return [
      { text: tx('act.grams', { g: a.water, name: T['act.water'] }), weigh: true },
      { text: tx('act.grams', { g: a.white, name: T[a.flour === 'regular' ? 'step.whiteRegular' : 'step.whiteStrong'] }), weigh: true },
      { text: tx('act.grams', { g: a.whole, name: T['act.whole'] }), weigh: true },
      L(b.summary.mx === 'mixer' ? 'act.autolyse.mixer' : 'act.autolyse.mix'),
    ];
    case 'levain': return [L('act.levain.add', a), L('act.levain.salt', a), L('act.levain.reserve', a)];
    case 'fold': return a.olives ? [{ ...L('act.fold.olives', a), extra: 'olives' }, L('act.fold')] : [L('act.fold')];
    case 'check': return [L('act.check')];
    case 'divide': return a.n > 1 ? [L('act.divide.many', { ...a, weight: loafWeight(b, a) }), L('act.divide.balls'), L('act.divide.fridgeMany', a)] : [L('act.divide.one'), L('act.divide.ball'), L('act.divide.fridgeOne')];
    case 'shape': return [L('act.shape.wrap'), L('act.shape.bowl'), L('act.shape.fridge')];
    case 'preheat': return [L(`act.preheat.${a.method || 'pot'}`)];
    case 'bake': {
      const z = E.sizeOf(a.size);
      const more = { text: tx('act.bake.more', { range: z.more }), timer: z.moreMin };
      const start = [L('act.bake.out'), L('act.bake.paper'), L('act.bake.score')];
      const end = [L('act.bake.check'), L('act.bake.rack')];
      if (a.method === 'tray') return [...start, L('act.bake.trayIn'), timer(20, 'act.bake.t240'), L('act.bake.trayOut'), more, ...end];
      if (a.method === 'stone') return [...start, L('act.bake.stoneIn'), timer(20, 'act.bake.t240'), L('act.bake.stoneDown'), more, ...end];
      return [...start, L('act.bake.potIn'), timer(20, 'act.bake.tLid'), L('act.bake.lidOff'), more, ...end];
    }
    default: return [{ text: s.detail || s.title }];
  }
}

function ring(value, unit, pct) {
  const r = 46; const c = 2 * Math.PI * r; const offv = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" role="timer" aria-label="${value} ${unit}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="bg"/><circle cx="60" cy="60" r="${r}" class="fg" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offv.toFixed(1)}"/></svg><div><b>${value}</b><span>${unit}</span></div></div>`;
}
function ringFor(ms, total) {
  const mins = Math.max(0, Math.ceil(ms / E.MIN));
  const pct = total > 0 ? 1 - ms / total : 1;
  if (mins >= 60) return ring(`${Math.floor(mins / 60)}:${pad(mins % 60)}`, T['time.hoursUnit'], pct);
  return ring(String(mins), T['time.minutesUnit'], pct);
}

function actionList(b, s, acts, curIdx) {
  return `<ul class="card list ticks big">${acts.map((x, i) => {
    const done = i < curIdx;
    const cls = done ? 'done' : i === curIdx ? 'cur' : '';
    const mark = x.timer ? `<span class="tick timer${done ? ' on' : ''}" aria-hidden="true">${ICON.clock()}</span>`
      : `<button type="button" class="tick" data-act="tick" data-val="${s.id}:${i}" aria-pressed="${done}" aria-label="${x.text}">${done ? ICON.check() : ''}</button>`;
    return `<li class="${cls}">${mark}<span class="txt">${x.text}${extraPill(b, x)}</span></li>`;
  }).join('')}</ul>`;
}


// ---------- the bake: one screen – a calendar of its days, what is on now, and every step to mark ----------
const ORD = (n) => T[`ord.${n}`] || String(n);
// A stage's name in the list: refresh feedings are counted when there are several.
function stageName(t, blk) {
  if (blk.steps[0].type !== 'wake') return sessName(blk);
  const wakes = t.blocks.filter((x) => x.steps[0].type === 'wake');
  return wakes.length > 1 ? tx('sess.wakeN', { n: ORD(wakes.indexOf(blk) + 1) }) : sessName(blk);
}
// "כ־9 שעות", "כשעתיים", "40 דקות".
function aboutDur(ms) {
  const mins = Math.round(ms / E.MIN);
  if (mins < 60) return tx('time.minutes', { n: mins });
  const h = Math.round(mins / 60);
  return h === 1 ? T['time.aboutOneHour'] : h === 2 ? T['time.aboutTwoHours'] : tx('time.aboutHours', { n: h });
}
const CAL_FROM = 5;
const calY = (ms, ds) => Math.max(0, Math.min(100, (((ms - ds) / E.HOUR - CAL_FROM) / (24 - CAL_FROM)) * 100));
// A strip of days, each stage a block on its day; a line for now on today.
// Shared by the bake (blocks can be tapped) and the welcome page (an illustration).
function calStrip(blocks, now, days, { act = true, label = '', trackPx = 92 } = {}) {
  const today = E.dayKey(now);
  const H = (16 / trackPx) * 100; const GAP = 2; // a block is one line tall
  const cols = days.map((d) => {
    const ds = d.getTime(); const key = E.dayKey(ds);
    const lab = key === today ? T['days.today'] : E.dayKey(now + 24 * E.HOUR) === key ? T['days.tomorrow'] : E.dayKey(now - 24 * E.HOUR) === key ? T['days.yesterday'] : E.DAY_NAMES[d.getDay()];
    // Blocks of one day never overlap: each starts below the one before it, and the last ones
    // are pushed up if the day runs out.
    const mine = blocks.filter((blk) => E.dayKey(blk.start) === key);
    const pos = mine.map((blk) => ({ blk, top: calY(blk.start, ds), h: Math.max(H, calY(blk.end, ds) - calY(blk.start, ds)) }));
    pos.forEach((p, i) => { if (i) p.top = Math.max(p.top, pos[i - 1].top + pos[i - 1].h + GAP); });
    for (let i = pos.length - 1; i >= 0; i -= 1) {
      const limit = i === pos.length - 1 ? 100 : pos[i + 1].top - GAP;
      if (pos[i].top + pos[i].h > limit) pos[i].top = Math.max(0, limit - pos[i].h);
    }
    const inner = pos.map(({ blk, top, h }) => {
      const cls = `${blk.done ? 'd' : blk.current ? 'c' : blk.past ? 'p' : 'f'}${isFlex(blk) ? ' x' : ''}`;
      const st = `style="top:${top.toFixed(1)}%;height:${h.toFixed(1)}%"`;
      return act ? `<button type="button" class="cb6 ${cls}" ${st} data-act="toStage" data-val="${blk.steps[0].id}">${sessName(blk)}</button>`
        : `<span class="cb6 ${cls}" ${st}>${sessName(blk)}</span>`;
    }).join('');
    const nl = key === today ? `<i class="nowl" style="top:${calY(now, ds).toFixed(1)}%"></i>` : '';
    return `<div><div class="calhead${key === today ? ' today' : ''}"><span>${lab}</span><b>${d.getDate()}.${d.getMonth() + 1}</b></div><div class="trk" style="height:${trackPx}px">${inner}${nl}</div></div>`;
  }).join('');
  return `<section class="bcal"${act ? ` aria-label="${label}"` : ` role="img" aria-label="${label}"`}><div class="cols" style="grid-template-columns:repeat(${days.length},minmax(0,1fr))">${cols}</div></section>`;
}
function bakeCal(b, t, now) {
  const first = new Date(t.blocks[0].start); first.setHours(0, 0, 0, 0);
  const lastMs = t.blocks[t.blocks.length - 1].start;
  const days = [];
  for (let d = new Date(first); d.getTime() <= lastMs && days.length < 4; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  return calStrip(t.blocks, now, days, { label: T['bake.calLabel'] });
}
// Which stages are open in the list: the one on now and any left part-marked, unless the baker folded them.
let openStages = {};
const stageOpen = (b, key, dflt) => { const k = `${b.id}:${key}`; return k in openStages ? openStages[k] : dflt; };
const NOWPILL = () => `<span class="nowpill">${T['home.now']}</span>`;
// A step's amounts, short, for its row in the list and the card before its stage.
function feedAmt(s) {
  const a = s.amt;
  if (!a) return '';
  if (s.type === 'wake') return tx('row.wakeAmt', a);
  if (s.type === 'final') return tx('row.finalAmt', a);
  if (s.type === 'autolyse') return tx('row.mixAmt', { ...a, whiteName: T[a.flour === 'regular' ? 'step.whiteRegular' : 'step.whiteStrong'] });
  if (s.type === 'levain') return tx('row.levainAmt', a);
  return '';
}
// The same amounts, each item kept whole when the line wraps.
const amtHtml = (s) => feedAmt(s).split(' · ').map((x) => `<span class="nw">${x}</span>`).join(' · ');
// The step on now: its time has come (or it opened early), in the stage on now.
const isNowStep = (b, t, s, now = Date.now()) => t.state === 'home' && t.step === s && (B.opening(b, t, s, now) || t.stepAt <= now);
function stepRow(b, t, s, now, missed = false) {
  const at = b.marks[s.id];
  const on = at != null;
  const isNow = isNowStep(b, t, s, now);
  const time = on ? `<button type="button" class="tm edit" data-act="editMark" data-val="${s.id}" aria-label="${tx('plan.editTime', { title: s.title, time: E.fmtTime(at) })}">${E.fmtTime(at)}</button>`
    : missed ? `<span class="tm miss">${T['bake.missed']}</span>` : `<span class="tm">${E.fmtTime(t.eff[s.id])}</span>`;
  return `<div class="srow${on ? ' on' : ''}${isNow ? ' now' : ''}" id="st-${s.id}"><button type="button" class="cbx" data-act="check" data-val="${s.id}" aria-pressed="${on}" aria-label="${s.title}">${on ? ICON.check() : ''}</button>
    <button type="button" class="stt" data-act="zoom" data-val="${s.id}"><span class="stn">${s.title}<i class="sinfo">${ICON.info()}</i></span>${feedAmt(s) ? `<span class="samt">${amtHtml(s)}</span>` : ''}${b.notes && b.notes[s.id] ? `<span class="snote">${ICON.pencil()}<span>${escHtml(b.notes[s.id])}</span></span>` : ''}</button>${isNow ? NOWPILL() : time}</div>`;
}
// The line between two stages: what the bread does meanwhile, and for how long.
function waitLine(b, t, from, to, now, after) {
  const ws = b.steps.slice(from, to).filter((x) => x.type === 'wait' || x.type === 'eat');
  if (!ws.length) return '';
  const w = ws[0];
  const live = t.wait && ws.includes(t.wait);
  const until = w.type === 'eat' ? t.eff[w.id] : t.untilOf(w);
  const name = T[`line.${w.id.replace(/\d+$/, '')}`] || w.title;
  const since = w.type === 'eat' ? after : t.eff[w.id];
  const tail = live ? tx('plan.left', { d: inLabel(t.waitUntil - now) }) : aboutDur(until - since);
  const icon = w.id === 'fridgeWait' ? ICON.snow() : ICON.clock();
  return `<div class="wline${live ? ' live' : ''}">${icon}<span>${name} · ${tail}</span>${live ? NOWPILL() : ''}</div>`;
}
function stepsList(b, t, now) {
  const idx = (s) => b.steps.indexOf(s);
  const blocks = t.blocks;
  let lead = 0;
  while (lead < blocks.length && blocks[lead].done) lead += 1;
  const out = [];
  const grouped = lead >= 2 && !stageOpen(b, 'done', false);
  blocks.forEach((blk, i) => {
    const first = blk.steps[0]; const last = blk.steps[blk.steps.length - 1];
    const nextFirst = blocks[i + 1] ? blocks[i + 1].steps[0] : null;
    const line = waitLine(b, t, idx(last) + 1, nextFirst ? idx(nextFirst) : b.steps.length, now, blk.end);
    if (grouped && i < lead) {
      if (i === lead - 1) out.push(`<button type="button" class="stg dn" data-act="stg" data-val="done" aria-expanded="false"><span class="ico">${ICON.check()}</span><span class="nm">${T['bake.doneStages']}</span><span class="meta">${lead}</span>${ICON.chevron()}</button>${line}`);
      return;
    }
    const multi = blk.steps.length > 1;
    const range = multi ? `${whenShort(blk.start)}–${E.fmtTime(blk.end)}` : whenShort(blk.start);
    const lastAt = b.marks[last.id];
    const meta = blk.done ? whenShort(lastAt) : blk.past ? (blk.marked ? tx('bake.ofN', { k: blk.marked, n: blk.steps.length }) : T['bake.missed']) : range;
    const open = stageOpen(b, first.id, blk.current || blk.past);
    const cls = blk.done ? 'dn' : blk.current ? 'cur' : blk.past ? 'pa' : 'fu';
    const icon = blk.done ? ICON.check() : blk.current ? ICON.house('', 'currentColor') : '';
    const head = `<button type="button" class="stg ${cls}" data-act="stg" data-val="${first.id}" aria-expanded="${open}" id="stage-${first.id}"><span class="ico">${icon}</span><span class="nm">${stageName(t, blk)}</span><span class="meta">${meta}</span>${ICON.chevron()}</button>`;
    if (!open) { out.push(head + line); return; }
    const rows = blk.steps.map((s) => {
      const resting = t.state === 'home' && t.step === s && t.stepAt > now && !B.opening(b, t, s, now) && s !== first;
      const rest = resting ? `<div class="rline"><i></i><span>${(T[`rest.${s.type}`] || '').replace(/\.$/, '')} · ${tx('plan.left', { d: inLabel(t.stepAt - now) })}</span></div>` : '';
      return rest + stepRow(b, t, s, now, blk.past);
    }).join('');
    out.push(`<div class="stgbox ${cls}">${head}<div class="srows">${rows}</div></div>${line}`);
  });
  return `<div class="spread allhead"><h2>${T['bake.allSteps']}</h2><a class="recipelink" href="#/recipe?${b.q}&id=${b.id}">${ICON.book('currentColor', 16)}<span>${T['bake.recipe']}</span></a></div><div class="steps6">${out.join('')}</div>`;
}
// Marking a step that would also mark earlier open steps asks first.
let confirmAhead = null;
function aheadSheet(b) {
  const s = b.steps.find((x) => x.id === confirmAhead);
  if (!s) return '';
  return `<div class="scrim" data-act="aheadNo"></div><div class="sheet" role="dialog" aria-label="${T['ahead.title']}">
    <h2>${T['ahead.title']}</h2><p class="muted">${T['ahead.text']}</p>
    <div class="row2"><button type="button" class="btn outline" data-act="aheadNo">${T['common.cancel']}</button><button type="button" class="btn" data-act="aheadYes" data-val="${s.id}">${T['ahead.yes']}</button></div></div>`;
}

// How to mix, and what to bake in: chosen where it matters – on the first dough step and on
// heating the oven. The choice changes the instructions, is kept for the next bake, and leaves the times as they are.
function toolChoice(b, s) {
  const row = (label, opts, cur) => `<div class="choices${opts.length > 2 ? ' three-col' : ''}" role="group" aria-label="${label}">${opts.map(([k, txt]) => `<button type="button" class="choice" data-act="bakeTool" data-val="${k}" aria-pressed="${k.split(':')[1] === cur}">${txt}</button>`).join('')}</div>`;
  if (s.type === 'autolyse') return row(T['plan.mixQ'], Object.entries(C.MIX).map(([k, v]) => [`mx:${k}`, v.label]), b.summary.mx || 'hand');
  if (s.type === 'preheat') return row(T['plan.methodQ'], Object.entries(E.METHODS).map(([k, v]) => [`method:${k}`, v.label]), (s.amt && s.amt.method) || 'pot');
  return '';
}

const HOW = { fold: 'tech.fold', shape: 'tech.shape', divide: 'tech.shape', bake: 'tech.bake', check: 'tech.ready' };

function viewBake() {
  const b = B.getBake(routeId());
  if (!b) return viewMine();
  const now = Date.now();
  const t = B.track(b, now);
  const name = bakeName(b);
  const head = `<header class="pagehead"><a class="back" href="#/mine" data-act="goBack">→ ${T['bakery.title']}</a>
    <div class="titlerow"><h1>${name}</h1><button type="button" class="iconbtn" data-act="menu" data-val="${b.id}" aria-label="${T['menu.label']}" aria-haspopup="menu" aria-expanded="${menuOpen === b.id}">${ICON.dots()}</button></div>
</header>`;
  let body = '';
  if (t.state === 'home' && t.step) {
    const s = t.step;
    const acts = stepActions(s, b);
    const curIdx = Math.min((b.ticks && b.ticks[s.id]) || 0, acts.length);
    const left = t.stepAt - now;
    // A finished time at home, opened again to look at it, isn't late.
    const look = false;
    // While resting there is nothing to do, so no instructions; while a step is on, "הוראות" sits at the top.
    const how = HOW[s.type] ? `<div class="spread end"><button type="button" class="ghostpill" data-act="zoom" data-val="${s.id}">${ICON.book('currentColor', 18)} ${T['home.how']}</button></div>` : '';
    const top = '';
    // The first step of a time at home is shown as "now" as soon as the time at home opens.
    const opening = B.opening(b, t, s, now);
    if (left > E.MIN && !opening) {
      // Resting until the next step: count down from the step actually done before it.
      const i = t.block.steps.indexOf(s);
      const prev = i > 0 ? t.block.steps[i - 1] : null;
      const since = prev && b.marks[prev.id] != null ? b.marks[prev.id] : null;
      const total = since ? t.stepAt - since : 60 * E.MIN;
      body = `<section class="card status">${top}
        <div class="timerrow">${ringFor(left, total)}<div><div class="q">${(T[`rest.${s.type}`] || '').replace(/\.$/, '')}</div><p class="small muted">${tx('home.nextAt', { title: s.title, time: E.fmtTime(t.stepAt) })}</p>${timerButton(b, t.stepAt, now)}</div></div>
      </section>`;
    } else if (s.type === 'divide' && !(b.ready && b.ready.divide)) {
      // The dough decides: is the rise over?
      const late = Math.round(-left / E.MIN);
      const opts = [30, 60, 90].map((m) => {
        const pv = B.previewDelay(b, s.id, m);
        return { m, oven: pv.oven, fridge: pv.fridge };
      });
      const pick = notYet ? opts.find((o) => o.m === notYetMins) || opts[1] : null;
      const pv = pick && B.previewDelay(b, s.id, pick.m);
      const pt = pv && B.track(pv.bake, now);
      body = `<section class="card status">${how}${top}
        <div><div class="label">${T['home.now']}</div><div class="big">${T['ready.q']}</div>${late > 15 && !look ? `<p class="small muted">${tx('home.late', { d: inLabel(late * E.MIN) })}</p>` : ''}</div>
        <div class="box soft"><b>${T['cond.startWhen']}</b><p>${T['cond.divide.start']}</p></div>
        <div class="row2"><button type="button" class="btn" data-act="ready" data-val="${s.id}">${T['ready.yes']}</button><button type="button" class="btn outline" data-act="notYet" aria-expanded="${notYet}">${T['ready.no']}</button></div>
        ${pick ? `<div class="box soft"><b>${T['ready.howLong']}</b>
          <div class="choices three-col">${opts.map((o) => `<button type="button" class="choice" data-act="notYetMins" data-val="${o.m}" aria-pressed="${o.m === pick.m}">${tx('ready.mins', { d: inLabel(o.m * E.MIN) })}</button>`).join('')}</div>
          <dl class="changes"><div><dt>${T['ready.shape']}</dt><dd>${E.fmtTime(pt.eff[s.id])}</dd></div>
          <div><dt>${T['ready.fridge']}</dt><dd>${E.fmtHours(Math.round(pv.fridge / E.MIN / 30) * 30)}</dd></div>
          <div><dt>${T['ready.oven']}</dt><dd>${pv.oven === b.summary.oven ? tx('ready.ovenSame', { when: dayTime(pv.oven) }) : dayTime(pv.oven)}</dd></div></dl>
          <p class="small muted">${pv.oven === b.summary.oven ? T['ready.absorbed'] : T['ready.moved']}</p>
          <button type="button" class="btn" data-act="delay" data-val="${s.id}:${pick.m}">${tx('ready.apply', { d: inLabel(pick.m * E.MIN) })}</button></div>` : ''}
      </section>`;
    } else {
      const cur = acts[curIdx];
      const late = Math.round(-left / E.MIN);
      const tStart = (b.tickAt && b.tickAt[s.id]) || null;
      const timerOn = cur && cur.timer && tStart;
      const tLeft = timerOn ? tStart + cur.timer * E.MIN - now : 0;
      let bar = '';
      const st = C.STEP_TEXT[s.type] || {};
      // The main action sits in the card, where reading the step ends; it no longer floats over the page.
      bar = cur && cur.timer ? (timerOn ? (tLeft > 0 ? T['home.skipTimer'] : T['home.continue']) : T['home.startTimer']) : T['home.done'];
      body = `<section class="card status">${how}${top}
        ${timerOn ? `<div class="timerrow">${ringFor(Math.max(0, tLeft), cur.timer * E.MIN)}<div><div class="q">${tLeft > 0 ? tx('home.timerUntil', { what: cur.text, time: E.fmtTime(tStart + cur.timer * E.MIN) }) : T['home.timerDone']}</div></div></div>` : ''}
        <div><div class="label">${T['home.now']} · ${stageName(t, t.block)}</div><div class="big">${s.title}</div>${late > 15 && curIdx === 0 && !look ? `<p class="small muted">${tx('home.late', { d: inLabel(late * E.MIN) })}</p>` : t.stepAt > now ? `<p class="small muted">${t.block.steps[0] === s ? E.fmtTime(t.stepAt) : tx('home.restEnds', { time: E.fmtTime(t.stepAt) })}</p>` : ''}</div>
        ${curIdx === 0 && t.block.steps[0] === s ? flexLine(t.block) : ''}
        ${curIdx === 0 ? toolChoice(b, s) : ''}
        ${st.start && curIdx === 0 ? `<div class="box soft"><b>${T['cond.startWhen']}</b><p>${st.start}</p></div>` : ''}
        ${acts.some((x) => x.weigh) ? `<p class="small muted">${T['act.tare']}</p>` : ''}
        ${actionList(b, s, acts, curIdx)}
        ${s.type === 'levain' ? `<div class="tip">${T['act.levain.stretch']}</div>` : ''}
        ${s.type === 'bake' ? roundsLine(s) : ''}
        ${st.done ? `<div class="box soft"><b>${T['cond.doneWhen']}</b><p>${st.done}</p></div>` : ''}
        ${stepExtras(b, t, s, 'card')}
        <button type="button" class="donebar inline" data-act="doneNow" data-val="${b.id}">${ICON.checkBig()}<span>${bar}</span></button>
      </section>`;
    }
  } else if (t.state === 'ready') {
    body = `<section class="card status celebrate">
      <span class="cbadge" aria-hidden="true">${ICON.checkBig()}</span>
      <div class="big">${T['ready.title']}</div><p class="muted">${T['when.sliceNote']}</p>
      <button type="button" class="btn" data-act="finishBake" data-val="${b.id}">${T['done.rateQ']}</button></section>`;
  } else {
    // Planned, or between stages: until when you are free, and what comes then.
    const nb = t.next || t.blocks[0];
    const planned = t.state === 'planned';
    const since = t.wait ? t.eff[t.wait.id] : now;
    const ringHtml = planned ? '' : ringFor(nb.start - now, Math.max(nb.start - since, nb.start - now));
    body = `<section class="card status">
      ${planned ? `<div><div class="label">${T['planned.label']}</div><div class="big">${tx('planned.starts', { when: dayTime(nb.start) })}</div><p class="muted">${nb.steps[0].title}.</p>${feedAmt(nb.steps[0]) ? `<p class="small muted">${amtHtml(nb.steps[0])}</p>` : ''}${flexLine(nb)}</div>
        <button type="button" class="btn outline" data-act="edit" data-val="${b.id}">${T['planned.change']}</button>`
    : `<div class="timerrow">${ringHtml}<div><div class="q">${tx('away.free', { when: whenShort(nb.start) })}</div><p class="small muted">${tx('planned.then', { title: nb.steps[0].title })}</p>${feedAmt(nb.steps[0]) ? `<p class="small muted amtline">${amtHtml(nb.steps[0])}</p>` : ''}${flexLine(nb)}${timerButton(b, nb.start, now)}</div></div>`}
    </section>
    ${planned && !b.reminded ? `<section class="card tipcard">${ICON.bell()}<div class="grow"><div class="q">${T['remind.title']}</div><p class="small muted">${T['remind.text']}</p>
      <div class="row2"><button type="button" class="btn small" data-act="remind" data-val="yes">${T['remind.yes']}</button><button type="button" class="btn outline small" data-act="remind" data-val="no">${T['remind.no']}</button></div></div></section>` : ''}`;
  }
  return `${head}${bakeCal(b, t, now)}${body}${stepsList(b, t, now)}${menuOpen === b.id ? menuSheet(b, t) : ''}${zoomId ? zoomSheet(b, t) : ''}${confirmAhead ? aheadSheet(b) : ''}${markPick ? markPicker(b) : ''}${timerSheet === b.id ? timerInfo() : ''}${extraPick ? extraPicker(b) : ''}`;
}

function menuSheet(b, t) {
  const editable = t.state === 'planned';
  const item = (act, icon, text, cls = '') => `<button type="button" role="menuitem" class="${cls}" data-act="${act}" data-val="${b.id}">${icon}<span>${text}</span></button>`;
  return `<div class="scrim" data-act="menuClose"></div><div class="sheet" role="menu" aria-label="${T['menu.label']}">
    <a role="menuitem" href="#/recipe?${b.q}&id=${b.id}">${ICON.book('currentColor', 20)}<span>${T['menu.recipe']}</span></a>
    ${item('ics', ICON.calendar(), T['menu.calendar'])}
    ${item('share', ICON.share(), T['menu.share'])}
    ${editable ? item('edit', ICON.pencil(), T['menu.edit']) : ''}
    ${item('cancelBake', ICON.close(), T[confirmCancel ? 'menu.cancelConfirm' : 'menu.cancel'], 'warn')}
  </div>`;
}

// What to weigh now for the next step of the same stage, so the hands are free then: the starter
// and salt before they go in, the olives before the first fold. Steps that open a stage have the card.
function prepNext(t, s) {
  const blk = t.blocks.find((x) => x.steps.includes(s));
  const nx = blk && blk.steps[blk.steps.indexOf(s) + 1];
  if (!nx || !nx.amt) return '';
  if (nx.type === 'levain') return amtHtml(nx);
  if (nx.type === 'fold' && nx.amt.olives) return tx('row.olivesAmt', nx.amt);
  return '';
}
// A note of the baker's own on a step: a button until there is one, then the field.
let noteOpen = null;
function noteField(b, s, where = 'sheet') {
  const note = (b.notes && b.notes[s.id]) || '';
  if (!note && noteOpen !== `${where}:${s.id}`) return `<button type="button" class="ghostpill notebtn" data-act="addNote" data-val="${where}:${s.id}">${ICON.pencil()} ${T['note.add']}</button>`;
  return `<div class="field-col stepnote"><label class="q small" for="note-${where}">${T['note.label']}</label>
    <textarea id="note-${where}" rows="2" data-stepnote="${s.id}" placeholder="${T[`note.placeholder.${s.type}`] || T['note.placeholder']}">${escHtml(note)}</textarea></div>`;
}
// The extras at the end of a step's instructions, the same in the card on now and in the sheet:
// the stretching tip, the baker's note, and what to weigh for the next step.
function stepExtras(b, t, s, where) {
  const prep = b.marks[s.id] == null ? prepNext(t, s) : '';
  return `${noteField(b, s, where)}${prep ? `<p class="small muted prepnext">${tx('prep.next', { what: prep })}</p>` : ''}`;
}
function zoomSheet(b, t) {
  const s = b.steps.find((x) => x.id === zoomId);
  if (!s) return '';
  const key = HOW[s.type];
  const how = key ? T[`${key}.text`] : '';
  const parts = how.split(/(?<=\.)\s+/).filter(Boolean);
  const ph = s.type === 'bake' ? C.BAKE_PHOTO[(s.amt && s.amt.method) || 'pot'] : C.STEP_PHOTO[s.type];
  const why = (C.STEP_TEXT[s.type] || {}).why;
  return `<div class="scrim" data-act="zoomClose"></div><div class="sheet tall" role="dialog" aria-label="${s.title}">
    <div class="spread"><span class="small muted">${E.fmtTime(t.eff[s.id])} · ${bakeName(b)}</span><button type="button" class="iconbtn" data-act="zoomClose" aria-label="${T['common.close']}">${ICON.close()}</button></div>
    <h2 class="huge">${s.title}</h2>
    ${'speechSynthesis' in window ? `<button type="button" class="ghostpill" data-act="readNow">${ICON.speaker()} ${T['speak.read']}</button>` : ''}
    ${ph ? photo(ph[0], ph[1]) : ''}
    ${s.amt ? `<ul class="zacts">${stepActions(s, b).map((x) => `<li>${x.text}${extraPill(b, x)}</li>`).join('')}</ul>` : ''}
    ${s.type === 'levain' ? `<div class="tip">${T['act.levain.stretch']}</div>` : ''}
    ${parts.length ? `<ol class="howto">${parts.map((p) => `<li>${p}</li>`).join('')}</ol>` : ''}
    ${key && T[`${key}.tip`] ? `<div class="tip">${T[`${key}.tip`]}</div>` : ''}
    ${why ? `<div class="whyblock"><b>${T['plan.why']}</b> ${why}</div>` : ''}
    ${stepExtras(b, t, s, 'sheet')}
    ${b.marks[s.id] == null ? `<button type="button" class="donebar inline" data-act="zoomDone" data-val="${s.id}">${ICON.checkBig()}<span>${T['home.done']}</span></button>` : ''}
  </div>`;
}

// The bar above the tabs: the nearest thing any bake needs, from every screen.
// The strip on top of the tabs, on every screen: what comes next and when.
// Quiet while the bread waits; full colour only when it is time to act.
// Not on the pages of the bake it would show (the bake, its steps, its recipe): they say it already.
function liveBar() {
  const here = ['bake', 'plan', 'recipe'].includes(route) ? routeId() : null;
  const live = trackedBakes().filter(({ b, t }) => t.state !== 'planned' && b.id !== here);
  if (!live.length) return '';
  const { b, t } = live[0];
  const now = Date.now();
  let text; let icon; let aside = ''; let hot = true;
  // How far along the current wait is: the ring around the icon fills toward the next thing to do.
  let from = now; let to = now;
  if (t.state === 'home' && t.step) {
    const left = t.stepAt - now;
    const opening = B.opening(b, t, t.step, now);
    if (left > E.MIN && !opening) {
      text = tx('live.in', { title: t.step.title, d: inLabel(left) }); icon = ICON.clock();
      const i = t.block.steps.indexOf(t.step);
      const prev = i > 0 ? t.block.steps[i - 1] : null;
      from = prev && b.marks[prev.id] != null ? b.marks[prev.id] : t.stepAt - 60 * E.MIN; to = t.stepAt;
    } else {
      text = tx('live.nowTitle', { title: t.step.title }); icon = ICON.house('', 'currentColor');
      if (t.block.end > now) aside = tx('cal.until', { time: E.fmtTime(t.block.end) });
    }
  } else if (t.state === 'ready') {
    text = T['live.ready']; icon = ICON.check();
  } else {
    hot = false;
    text = t.next ? tx('live.next', { title: sessWhatShort(t.next) }) : T['live.waiting'];
    icon = ICON.hourglass();
    if (t.next) {
      const prev = t.blocks[t.blocks.indexOf(t.next) - 1];
      from = prev ? prev.end : (b.created || now); to = t.next.start;
      aside = tx('live.inShort', { d: inLabel(Math.max(0, to - now)) });
    }
  }
  const p = to > from ? Math.max(0, Math.min(1, (now - from) / (to - from))) : 1;
  const C = 69.1; // 2πr, r = 11
  const ring = `<span class="lring${hot ? '' : ' wait'}"><svg class="arc" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" class="track"/><circle cx="14" cy="14" r="11" class="fill" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - p)).toFixed(1)}" transform="rotate(-90 14 14)"/></svg>${icon}</span>`;
  const more = live.length > 1 ? `<span class="more">+${live.length - 1}</span>` : '';
  return `<a class="livebar${hot ? ' hot' : ''}" href="${bakeHref(b)}" aria-label="${bakeName(b)}: ${text}${aside ? ` · ${aside}` : ''}">${ring}<span class="grow">${text}</span>${aside ? `<span class="aside">${aside}</span>` : ''}${more}<span aria-hidden="true">←</span></a>`;
}
// A short name for a time at home, by its first step: "האכלה סופית", "חלוקה ועיצוב".
const sessWhatShort = (blk) => T[`live.what.${blk.steps[0].type}`] || blk.steps[0].title;

// ---------- new bake: recipe first, then the times ----------
// A new bake (or a change to one), on one screen: when you eat, the plan that makes it, the recipe.
// A change of recipe keeps the time to eat and moves the plan.
function newHead() {
  return `<header class="pagehead flowhead">
    <div class="titlerow"><h1>${T[editId ? 'new.editTitle' : 'new.title']}</h1><span class="grow"></span><a class="closex" href="${editId ? `#/bake?id=${editId}` : '#/mine'}" aria-label="${T['new.close']}">${ICON.close()}</a></div>
  </header>`;
}

// − [day, time] + : the time to eat, half an hour a tap; the field opens the wheels.
function eatPick(eat, { act = 'oven', open = 'pickOven' } = {}) {
  return `<div class="ovenpick">
    <button type="button" data-act="${act}" data-val="-30" aria-label="${T['a11y.earlier']}">−</button>
    <button type="button" class="ovenfield" data-act="${open}" aria-label="${T['when.pick']}" aria-haspopup="dialog"><b>${E.fmtDay(eat).replace(/^.*?, /, '')}, ${E.fmtTime(eat)}</b></button>
    <button type="button" data-act="${act}" data-val="30" aria-label="${T['a11y.later']}">+</button>
  </div>`;
}

function viewNewBake() {
  const res = computePlan();
  lastEarliest = res.tooSoon ? res.earliest : null;
  const night = res.conflicts.length;
  const eat = eatOf(st);
  const first = res.steps.find((x) => x.presence);
  return `${newHead()}
  <h2 class="q-lg">${T['when.q']}</h2>
  ${eatPick(eat)}
  <p class="small muted center-text">${T['when.sliceNote']}</p>
  ${res.tooSoon
    ? `<div class="note"><b>${T['wizard.tooSoonTitle']}</b><span>${tx('wizard.tooSoonText', { when: ovenPhrase(roundUpHalf(res.earliest.getTime() + eatOffset(st))) })}</span><button type="button" class="btn" data-act="earliest">${T['common.takeTime']}</button></div>`
    : `<p class="small center-text startsline">${tx('when.startsOven', { when: dayTime(first.at), time: E.fmtTime(ovenDate(st).getTime()) })}</p>`}
  ${calendar(res.steps, otherBlocks())}
  <button type="button" class="linkbtn flexask" data-act="flexInfo">${ICON.help()}<span>${T['flex.title']}</span></button>
  ${night ? `<p class="small accent">${night === 1 ? T['when.nightOne'] : tx('when.nightMany', { n: night })}</p>` : ''}
  <section class="card"><div class="spread"><div class="q">${T['wizard.q2']}</div></div><div class="stepper">
    <button type="button" data-act="loaves" data-val="1" aria-label="${T['a11y.moreLoaves']}">+</button><div class="val" aria-live="polite">${st.n}</div><button type="button" data-act="loaves" data-val="-1" aria-label="${T['a11y.fewerLoaves']}">−</button>
  </div>
  <div class="q sub-q" id="szq">${T['wizard.sizeTitle']}</div>
  <div class="choices three-col sizes" role="group" aria-labelledby="szq">${Object.entries(E.SIZES).map(([k, z]) => choice('size', k, T[`size.${k}`], `${tx('size.weight', { w: E.computeRecipe({ loaves: 1, size: k, flour: st.flour, season: st.season, water: st.wl }).perLoaf })}<br>${tx('size.basket', { cm: z.basket })}`)).join('')}</div>${togetherPick()}</section>
  <section class="card"><div class="q" id="rf">${T['wizard.q3']}</div><div class="choices one" role="group" aria-labelledby="rf">${choice('flour', 'regular', T['wizard.regular'], `${T['wizard.regularSub']} ${T['wizard.regularProtein']}`)}${choice('flour', 'strong', T['wizard.strong'], `${T['wizard.strongSub']} ${T['wizard.strongProtein']}`)}</div></section>
  ${waterLevels()}
  <section class="card"><div class="q" id="ageq">${T['wizard.ageQ']}</div><div class="choices three-col" role="group" aria-labelledby="ageq">${Object.entries(E.STARTER_AGE).map(([k, v]) => choice('age', k, v.label)).join('')}</div><div class="tip">${T['wizard.ageNote']}</div></section>
  <section class="card"><div class="q" id="kq">${T['wizard.kitchenQ']}</div><div class="choices three-col" role="group" aria-labelledby="kq">${E.KITCHEN.map((k) => choice('season', k, `<span class="kic" aria-hidden="true">${KITCHEN_ICON[k]()}</span>${T[`kitchen.${k}`]}`, T[`kitchen.${k}.range`])).join('')}</div><div class="tip">${T['wizard.kitchenNote']}</div></section>
  <div class="q">${T['new.step1']}</div>
  ${recipeTable()}
  <div class="actionbar"><div class="inner one"><button type="button" class="btn" data-act="save" ${res.tooSoon ? 'aria-disabled="true"' : ''}>${T['when.plan']}</button></div></div>
  ${pickerOpen ? ovenPicker(eat) : ''}${flexOpen ? flexSheet(res.steps) : ''}`;
}

// The oven step of a bake with more rounds than one: how many, and that the rest wait in the fridge.
// (Bakes planned before rounds were counted baked one loaf at a time in a pot.)
function roundsLine(s) {
  const a = s.amt || {};
  const r = a.rounds || ((a.method || 'pot') === 'pot' ? a.n : 1);
  const k = a.together || 1;
  if (!a.n || a.n < 2 || r < 2) return '';
  return `<p class="small muted">${k === 1 ? tx('act.bake.roundsOne', { r }) : tx('act.bake.roundsMany', { r, k })}</p>`;
}
// How many loaves go in the oven together: asked once there is more than one; up to four, or the loaves.
// Under it, what that does to the time in the oven.
function togetherPick() {
  if (st.n < 2) return '';
  const k = Math.min(st.k || 1, st.n);
  const ov = E.ovenRounds({ loaves: st.n, together: k, method: st.method, size: st.size });
  const opts = Array.from({ length: Math.min(4, st.n) }, (_, i) => i + 1);
  const d = ovenDur(ov.total);
  return `<div class="q sub-q" id="kq2">${T['wizard.togetherQ']}</div>
  <div class="choices four-col" role="group" aria-labelledby="kq2">${opts.map((v) => `<button type="button" class="choice" data-act="set" data-key="k" data-val="${v}" aria-pressed="${v === k}">${v}</button>`).join('')}</div>
  <p class="small accent center-text">${ov.rounds === 1 ? tx('wizard.roundOne', { d }) : tx('wizard.rounds', { n: ov.rounds, d })}</p>`;
}
// Minutes in the oven, exact: "45 דקות", "שעה ו־40 דקות", "3 שעות ו־30 דקות".
function ovenDur(mins) {
  if (mins < 60) return tx('time.minutes', { n: mins });
  const h = Math.floor(mins / 60); const m = mins % 60;
  const hw = h === 1 ? T['time.oneHour'] : h === 2 ? T['time.twoHours'] : tx('time.hours', { n: h });
  return m ? tx('time.hoursAndMinutes', { h: hw, m }) : hw;
}

const PXH = 16; // calendar: pixels per hour

function calendar(steps, others = []) {
  const oven = steps.find((s) => s.type === 'bake');
  const eat = steps.find((s) => s.type === 'eat');
  const first = steps[0].at;
  const days = [];
  for (let d = new Date(first); ; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    days.push(start);
    if (start + 24 * E.HOUR > (eat || oven).at || days.length > 5) break;
  }
  const blocks = E.homeBlocks(steps);
  const fridge = steps.find((s) => s.id === 'fridgeWait');
  const now = Date.now();
  const piece = (a, b, dayStart) => {
    const s = Math.max(a, dayStart); const e = Math.min(b, dayStart + 24 * E.HOUR);
    return e > s ? { top: ((s - dayStart) / E.HOUR) * PXH, h: ((e - s) / E.HOUR) * PXH } : null;
  };
  const cols = days.map((ds) => {
    let inner = `<span class="night" style="top:0;height:${7 * PXH}px"></span><span class="night" style="top:${23 * PXH}px;height:${PXH}px"></span>`;
    if (now > ds) {
      const past = piece(ds, Math.min(now, ds + 24 * E.HOUR), ds);
      if (past) inner += `<span class="past" style="top:0;height:${past.h}px"></span>`;
      if (now < ds + 24 * E.HOUR) inner += `<span class="nowline" style="top:${((now - ds) / E.HOUR) * PXH}px"></span>`;
    }
    if (fridge) {
      const f = piece(fridge.at, fridge.until, ds);
      if (f) inner += `<span class="fridge" style="top:${f.top}px;height:${f.h}px">${f.h > 30 ? T['cal.fridge'] : ''}</span>`;
    }
    for (const b of blocks) {
      const isOven = b.stage === 4;
      const end = isOven && oven ? Math.max(b.end, oven.at + (oven.dur || 45) * E.MIN) : b.end;
      const pc = piece(b.start, end, ds);
      if (!pc) continue;
      const name = sessName(b); // the stage's name, as on the bake page
      const long = end - b.start > 40 * E.MIN;
      const h = Math.max(pc.h, 22);
      inner += `<span class="blk${isFlex(b) ? ' flex' : ''}" style="top:${pc.top}px;height:${h}px"><b>${name} ${E.fmtTime(b.start)}</b>${long && h >= 38 ? `<span>${tx('cal.until', { time: E.fmtTime(end) })}</span>` : ''}</span>`;
    }
    for (const o of others) {
      const po = piece(o.start, o.end, ds);
      if (po) inner += `<span class="blk other" style="top:${po.top}px;height:${Math.max(po.h, 18)}px"><b>${o.name}</b></span>`;
    }
    return `<div class="calcol">${inner}</div>`;
  }).join('');
  const heads = days.map((ds) => {
    const d = new Date(ds);
    const today = E.dayKey(ds) === E.dayKey(now);
    const tomorrow = E.dayKey(ds) === E.dayKey(now + 24 * E.HOUR);
    return `<div class="calhead${today ? ' today' : ''}"><span>${today ? T['days.today'] : tomorrow ? T['days.tomorrow'] : E.DAY_NAMES[d.getDay()]}</span><b>${d.getDate()}.${d.getMonth() + 1}</b></div>`;
  }).join('');
  const hours = [0, 3, 6, 9, 12, 15, 18, 21].map((hh) => `<span style="top:${hh * PXH}px">${pad(hh)}:00</span>`).join('');
  return `<section class="card cal" aria-label="${T['a11y.calendar']}" style="--days:${days.length}">
    <div class="calgrid heads">${heads}<div></div></div>
    <div class="calgrid body" style="height:${24 * PXH}px">${cols}<div class="hours">${hours}</div></div>
  </section>
  <div class="legend"><span><i class="lg flex"></i>${T['flex.legendFlex']}</span><span><i class="lg home"></i>${T['flex.legendHome']}</span><span><i class="lg night"></i>${T['cal.night']}</span><span><i class="lg fridge"></i>${T['cal.fridge']}</span>${others.length ? `<span><i class="lg other"></i>${T['cal.other']}</span>` : ''}</div>`;
}

// The times have no screen of their own any more: an old link to them opens the new-bake screen.
const viewWhen = () => viewNewBake();

// Not home at one of the times? How much each stage can move, and what to do when the dough can't.
let flexOpen = false;
function flexSheet(steps) {
  const dough = E.homeBlocks(steps).find((blk) => flexOf(blk) === 'dough');
  const h = dough ? Math.max(1, Math.round((dough.end - dough.start) / E.HOUR)) : 5;
  const v = { h, gap: E.SEASONS[st.season].foldGap, min: E.FRIDGE_MIN / 60, max: E.fridgeMax() / 60 };
  const row = (k) => `<div class="flexrow"><span class="ftag${['dough', 'shape'].includes(k) ? ' home' : ''}">${tx(`flex.${k}.tag`, v)}</span><b>${T[`sess.${{ wake: 'wake', final: 'final', dough: 'autolyse', shape: 'divide', oven: 'preheat' }[k]}`]}</b><p>${tx(`flex.${k}.text`, v)}</p></div>`;
  return `<div class="scrim" data-act="flexClose"></div><div class="sheet" role="dialog" aria-label="${T['flex.title']}">
    <h2>${T['flex.title']}</h2>
    ${['wake', 'final', 'dough', 'shape', 'oven'].map(row).join('')}
    <p class="small muted">${T['flex.foot']}</p>
    <button type="button" class="btn" data-act="flexClose">${T['flex.ok']}</button>
  </div>`;
}

// The oven's day and time, picked on wheels like the time a step was done: day, hour, minutes.
let pickerOpen = false;
const WHEEL_H = 44;
function ovenPicker(sel) {
  const at = new Date(sel); const selDay = isoDay(at); const selTime = hhmm(at);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 21 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() + i); return d; });
  const dayLabel = (d, i) => (i === 0 ? T['days.today'] : i === 1 ? T['days.tomorrow'] : `${E.DAY_NAMES[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`);
  const col = (name, items, sel, label) => `<div class="wheel" data-wheel="${name}" data-sel="${sel}" role="listbox" aria-label="${label}" tabindex="0">${items.map(([v, txt]) => `<div class="wi" role="option" data-v="${v}">${txt}</div>`).join('')}</div>`;
  const times = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);
  return `<div class="scrim" data-act="pickClose"></div><div class="sheet picker" role="dialog" aria-label="${T['when.pick']}">
    <h2>${T['when.q']}</h2>
    <div class="wheels dt">
      ${col('day', days.map((d, i) => [isoDay(d), dayLabel(d, i)]), Math.max(0, days.findIndex((d) => isoDay(d) === selDay)), T['picker.day'])}
      ${col('t', times.map((x) => [x, x]), Math.max(0, times.indexOf(selTime)), T['picker.time'])}
    </div>
    <div class="row2"><button type="button" class="btn outline" data-act="pickClose">${T['common.cancel']}</button><button type="button" class="btn" data-act="pickOk">${T['picker.ok']}</button></div>
  </div>`;
}
// Scroll each wheel to its choice, and keep the centred item marked as the wheel turns.
function initWheels() {
  app.querySelectorAll('.wheel').forEach((w) => {
    const mark = () => {
      const i = Math.round(w.scrollTop / WHEEL_H);
      w.querySelectorAll('.wi').forEach((x, k) => x.classList.toggle('sel', k === i));
    };
    w.scrollTop = Number(w.dataset.sel) * WHEEL_H;
    mark();
    w.addEventListener('scroll', mark, { passive: true });
    w.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      w.scrollTop += (e.key === 'ArrowDown' ? 1 : -1) * WHEEL_H;
    });
    w.addEventListener('click', (e) => {
      const it = e.target.closest('.wi');
      if (it) w.scrollTo({ top: [...w.children].indexOf(it) * WHEEL_H, behavior: 'smooth' });
    });
  });
}
// The time a step was done, on the same wheels: day (when the choice spans days), hour and minutes.
// `late`: a step not marked yet whose time is long past – it asks when it was done before marking.
let markPick = null;
const LATE = 30 * E.MIN;
const isLate = (b, id) => b.marks[id] == null && Date.now() - B.track(b).eff[id] > LATE;
function markDays(b, from) {
  const day0 = new Date(from); day0.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const out = [];
  for (let d = new Date(day0); d <= today && out.length < 14; d.setDate(d.getDate() + 1)) out.push(new Date(d));
  return out.length ? out : [today];
}
function markPicker(b) {
  const mp = markPick;
  const s = b.steps.find((x) => x.id === mp.id);
  if (!s || (!mp.late && b.marks[s.id] == null) || (mp.late && b.marks[s.id] != null)) return '';
  const t = B.track(b);
  const at = mp.late ? Math.min(t.eff[s.id], Date.now()) : b.marks[s.id];
  const marked = b.steps.filter((x) => b.marks[x.id] != null);
  const prev = mp.late ? marked[marked.length - 1] : marked[marked.findIndex((x) => x.id === s.id) - 1];
  const from = Math.min(at, prev ? b.marks[prev.id] : at);
  const days = markDays(b, from);
  const d = new Date(at);
  const today = isoDay(new Date()); const yest = isoDay(new Date(Date.now() - 24 * E.HOUR));
  const dayLabel = (x) => { const k = isoDay(x); return k === today ? T['days.today'] : k === yest ? T['days.yesterday'] : `${E.DAY_NAMES[x.getDay()]} ${x.getDate()}.${x.getMonth() + 1}`; };
  const num = (name, n, sel, label) => `<div class="wheel" data-wheel="${name}" data-sel="${sel}" role="listbox" aria-label="${label}" tabindex="0">${Array.from({ length: n }, (_, i) => `<div class="wi" role="option" data-v="${pad(i)}">${pad(i)}</div>`).join('')}</div>`;
  const dayCol = days.length > 1 ? `<div class="wheel" data-wheel="day" data-sel="${Math.max(0, days.findIndex((x) => isoDay(x) === isoDay(d)))}" role="listbox" aria-label="${T['picker.day']}" tabindex="0">${days.map((x) => `<div class="wi" role="option" data-v="${isoDay(x)}">${dayLabel(x)}</div>`).join('')}</div>` : '';
  const more = mp.late && B.needsConfirm(b, s.id);
  return `<div class="scrim" data-act="pickClose"></div><div class="sheet picker" role="dialog" aria-label="${s.title}">
    <h2>${s.title}</h2><p class="muted">${T['picker.whenDone']}</p>
    <div class="wheels ${dayCol ? 'three' : 'two'}">${dayCol}${num('m', 60, d.getMinutes(), T['picker.minute'])}${num('h', 24, d.getHours(), T['picker.hour'])}</div>
    ${more ? `<p class="small muted pickmore">${T['picker.alsoEarlier']}</p>` : ''}
    <div class="row2"><button type="button" class="btn outline" data-act="pickClose">${T['common.cancel']}</button><button type="button" class="btn" data-act="pickOk">${more ? T['ahead.yes'] : T['picker.ok']}</button></div>
  </div>`;
}
const wheelVal = (name) => {
  const w = app.querySelector(`.wheel[data-wheel="${name}"]`);
  if (!w) return null;
  const items = [...w.querySelectorAll('.wi')];
  const i = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / WHEEL_H)));
  return items[i] ? items[i].dataset.v : null;
};

// The times at home of the other bakes, to keep clear of them.
function otherBlocks() {
  return B.getBakes().filter((b) => b.id !== editId).flatMap((b) => {
    const t = B.track(b);
    return t.blocks.filter((blk) => !blk.done).map((blk) => ({ start: blk.start, end: Math.max(blk.end, blk.start + 20 * E.MIN), name: bakeName(b) }));
  });
}

// "עוד אפשרויות" on the times screen: how you bake, how you mix, and the two timing knobs.
// ---------- plan: the whole list of steps, to read ----------

// One point on the line: a step (opens for its details), a wait, or the end.
// state: { done, at (when it was marked), cur, left (time left in a wait now on), filled (line to the next point) }
// A step on the plan's line: its time, and its details to open.
function tlStep(s) {
  if (s.type === 'wait') {
    return `<li class="tl wait" id="st-${s.id}"><span class="node"><span class="dot"></span></span><div class="tb"><span>${s.title} · ${durLabel(s.until - s.at)}</span></div></li>`;
  }
  const time = E.fmtTime(s.at);
  const t = C.STEP_TEXT[s.type] || {};
  const conflictLine = s.conflict ? `<span class="warnline">${tx('plan.fallsIn', { when: C.CONFLICT_KIND[s.conflict] })}</span>` : '';
  const nudged = s.nudged ? `<span class="sub">${tx('plan.nudged', { n: Math.abs(s.nudged) })}</span>` : '';
  const isBake = s.type === 'bake';
  const ph = isBake ? C.BAKE_PHOTO[st.method] : C.STEP_PHOTO[s.type];
  const mixing = s.type === 'autolyse' ? `<div>${C.MIX[st.mx].text}</div>` : '';
  const methods = isBake ? `<div class="small muted">${tx('plan.bakingIn', { method: E.METHODS[st.method].label })}</div>` : '';
  return `<li class="tl step${s.type === 'eat' ? ' end' : ''}${s.conflict ? ' conflict' : ''}"><span class="node"><span class="dot"></span></span><div class="tb">
    <details id="st-${s.id}"><summary><span class="tm">${time}</span><span class="tt">${s.title}</span>${conflictLine}${nudged}</summary>
    <div class="more">
      ${s.detail ? `<div>${s.detail}</div>` : ''}${methods}${mixing}
      ${ph ? photo(ph[0], ph[1]) : ''}
      ${t.start ? `<div><b>${T['cond.startWhen']}</b> ${t.start}</div>` : ''}${t.done ? `<div><b>${T['cond.doneWhen']}</b> ${t.done}</div>` : ''}${t.why ? `<div><b>${T['plan.why']}</b> ${t.why}</div>` : ''}
    </div></details></div></li>`;
}

// A plan not yet saved (a shared link, or a bake's link opened elsewhere): one line through it –
// days mark where they begin, stages stand as stations, steps and waits are points between them.
// A saved bake's link opens the bake page itself.
function viewPlan() {
  const res = computePlan();
  const steps = res.steps;
  lastEarliest = res.earliest || null;
  const summary = tx('plan.summary', { loaves: loavesLabel(st.n, st.size), flour: E.FLOURS[st.flour].label, water: st.wl, when: ovenPhrase(ovenDate(st).getTime()) });
  const late = res.tooSoon;
  const firsts = new Set(E.homeBlocks(steps).map((blk) => blk.steps[0].id));
  const dayLabel = (ms) => {
    const f = E.fmtDay(ms);
    return f === T['days.todayFull'] || f === T['days.tomorrowFull'] ? `${f}, ${E.DAY_NAMES[new Date(ms).getDay()]}` : f;
  };
  const items = [];
  let day = null;
  for (const x of steps) {
    const k = E.dayKey(x.at);
    if (k !== day) { day = k; items.push(`<li class="tl day"><span class="node"></span><span class="lb">${dayLabel(x.at)}</span></li>`); }
    if (firsts.has(x.id)) items.push(`<li class="tl stage" id="stage-${x.id}"><span class="node"><span class="dot"></span></span><div class="tb"><span class="sn">${T[`sess.${x.type}`] || x.title}</span></div></li>`);
    items.push(tlStep(x));
  }
  return `${header({ title: T['plan.title'], back: { href: '#/mine', label: T['bakery.title'] } })}
  <p class="summary">${summary}</p>
  ${late ? `<div class="note"><b>${T['plan.tooLateTitle']}</b><span>${tx('plan.tooLateText', { when: ovenPhrase(res.earliest.getTime()) })}</span><a class="btn" href="${link('when')}">${T['plan.pickTime']}</a></div>` : ''}
  <div class="legend"><span><i class="lgring" aria-hidden="true"></i> ${T['common.house']}</span><span><i class="lgdash" aria-hidden="true"></i> ${T['common.alone']}</span></div>
  <ol class="timeline">${items.join('')}</ol>
  ${late ? '' : `<div class="actionbar"><div class="inner one"><button type="button" class="btn" data-act="save">${T['plan.save']}</button></div></div>`}`;
}

// The day and time picked for a step: a late step is marked then (with the open steps before it,
// at their planned times); a marked step moves there. Kept in order between the marks around it, never after now.
function setMarkAt(mp, day, h, m) {
  const b = bakeOfRoute();
  if (!b) return;
  let base;
  if (day) { const [Y, M, D] = day.split('-').map(Number); base = new Date(Y, M - 1, D); } else base = new Date(mp.late ? Math.min(B.track(b).eff[mp.id], Date.now()) : b.marks[mp.id]);
  base.setHours(Number(h), Number(m), 0, 0);
  let at = Math.min(Date.now(), base.getTime());
  const marked = b.steps.filter((x) => b.marks[x.id] != null);
  if (mp.late) {
    const last = marked[marked.length - 1];
    if (last) at = Math.max(at, b.marks[last.id]);
    B.markThrough(b, mp.id, at);
  } else {
    if (b.marks[mp.id] == null) return;
    const i = marked.findIndex((x) => x.id === mp.id);
    const lo = i > 0 ? b.marks[marked[i - 1].id] : -Infinity;
    const hi = i < marked.length - 1 ? b.marks[marked[i + 1].id] : Infinity;
    b.marks[mp.id] = Math.min(hi, Math.max(lo, at));
  }
  B.putBake(b); render();
}

// ---------- recipe ----------
function recipeTable({ pct = false } = {}) {
  const r = E.computeRecipe({ loaves: st.n, size: st.size, flour: st.flour, season: st.season, water: st.wl });
  return `<div class="card list"><table>
    <thead><tr><th scope="col">${T['recipe.thIngredient']}</th>${pct ? `<th scope="col">${T['recipe.thPct']}</th>` : ''}<th scope="col" class="num">${T['recipe.thGrams']}</th></tr></thead>
    <tbody>${r.rows.map((x) => `<tr><td>${x.name}</td>${pct ? `<td class="muted">${x.pct}</td>` : ''}<td class="num g">${x.grams}</td></tr>`).join('')}</tbody>
  </table><div class="row small muted">${tx('recipe.weight', { total: (Math.round(r.total / 10) * 10).toLocaleString('he-IL'), perLoaf: r.perLoaf })}</div></div>`;
}

function waterLevels() {
  const max = E.FLOURS[st.flour].maxWater;
  const txt = C.WATER_TEXT[st.wl];
  return `<section class="card">
    <div class="spread"><div class="q" id="wq">${T['recipe.waterQ']}</div><div class="small muted">${txt.name}</div></div>
    <div class="levels" role="group" aria-labelledby="wq">${E.WATER_LEVELS.map((v) => {
      const off = v > max;
      return `<button type="button" class="choice${off ? ' off' : ''}" data-act="water" data-val="${v}" aria-pressed="${st.wl === v}" ${off ? 'aria-disabled="true"' : ''}>${v}%${off ? `<span class="sub">${T['recipe.strongOnly']}</span>` : ''}</button>`;
    }).join('')}</div>
    <div class="tip">${txt.tip}</div>
  </section>`;
}

function viewRecipe() {
  const r = E.computeRecipe({ loaves: st.n, size: st.size, flour: st.flour, season: st.season, water: st.wl });
  const bk = bakeOfRoute();
  const steps = bk ? bk.steps : computePlan().steps;
  const fin = steps.find((x) => x.type === 'final');
  const ratio = (fin && fin.ratio) || 1;
  const ff = E.finalFeed(r.levain, ratio);
  return `${header({ title: T['recipe.title'], back: bk ? { href: bakeHref(bk), label: T['plan.backBake'] } : { href: '#/mine', label: T['bakery.title'] } })}
  <p class="summary">${recipeLine(st.n, st.flour, st.wl, st.size)}</p>
  ${recipeTable()}
  <section class="card">
    <div class="q">${tx('recipe.feedTitle', { ratio: E.ratioLabel(ratio) })}</div>
    <div class="feed"><div><b>${ff.starter}</b><span>${T['recipe.feedStarter']}</span></div><div><b>${ff.flour}</b><span>${T['recipe.feedFlour']}</span></div><div><b>${ff.water}</b><span>${T['recipe.feedWater']}</span></div></div>
    <p class="small">${tx('recipe.feedSplit', { starter: ff.starter, flour: ff.flour, water: ff.water, total: ff.total, levain: r.levain, reserve: E.RESERVE })}</p>
    <p class="small muted">${C.ratioExplain(ratio)}</p>
  </section>`;
}

// ---------- guides ----------
const guideTitle = (r) => (C.GUIDES.find((g) => g.route === r) || {}).title || '';
const guideHeader = (r) => header({ title: guideTitle(r), back: { href: link('guides'), label: T['guides.back'] } });

function viewGuides() {
  const share = `<button type="button" class="iconbtn" data-act="shareApp" aria-label="${T['share.appLabel']}">${ICON.share()}</button>`;
  return `${header({ title: T['guides.title'], action: share })}
  <div class="card list">${C.GUIDES.map((g) => `<a class="row guide" href="${link(g.route)}"><span class="gicon">${ICON.book('var(--accent)', 20)}</span><span class="body"><span class="title">${g.title}</span><span class="detail">${g.sub}</span></span></a>`).join('')}</div>
  ${contactCard()}
  ${installCard()}
  <p class="version">${tx('app.version', { v: APP_VERSION })}</p>`;
}

function viewPrinciples() {
  return `${guideHeader('principles')}
  <p class="muted">${T['principles.intro']}</p>
  <div class="card list">${C.PRINCIPLES.map(([w, d]) => `<div class="row"><div class="body"><div class="title">${w}</div><div class="detail">${d}</div></div></div>`).join('')}</div>`;
}

function viewGlossary() {
  return `${guideHeader('glossary')}
  <p class="muted">${T['glossary.intro']}</p>
  <div class="card list">${C.GLOSSARY.map(([w, d]) => `<div class="row"><div class="body"><div class="title">${w}</div><div class="detail">${d}</div></div></div>`).join('')}</div>`;
}

function viewEquipment() {
  const m = C.EQUIPMENT_MUST;
  return `${guideHeader('equipment')}
  <p class="muted">${C.EQUIPMENT_INTRO}</p>
  <section class="card must">
    <div class="item">${photo(m.key, m.name, 'thumb')}<div><div class="q">${m.name}</div><div class="small accent">${m.note}</div><div class="small muted">${m.why}</div></div></div>
  </section>
  <div class="daylabel">${T['equipment.atHome']}</div>
  <div class="card list">${C.EQUIPMENT.map((it) => `<div class="row item">${photo(it.key, it.name, 'thumb')}<div class="body"><div class="title">${it.name}</div><div class="detail">${it.why}</div><div class="small accent">${tx('equipment.alt', { alt: it.alt })}</div></div></div>`).join('')}</div>
  <div class="info">${C.FRIDGE_SPACE}</div>
  <div class="daylabel">${T['equipment.ingredientsTitle']}</div>
  <div class="card"><p>${C.INGREDIENTS}</p></div>
  <p class="small muted pad">${C.EQUIPMENT_OUTRO}</p>`;
}

function viewStarter() {
  const ready = { ...st, age: 'week' };
  return `${guideHeader('starter')}
  <p class="muted">${C.STARTER_INTRO}</p>
  <h2>${T['starter.beforeTitle']}</h2>
  <ul class="plain">${C.STARTER_BEFORE.map((x) => `<li>${x}</li>`).join('')}</ul>
  <h2>${T['starter.daysTitle']}</h2>
  <div class="card list">${C.STARTER_DAYS.map((d) => `<details class="step"><summary><div class="row">
      <div class="time">${d.day}</div><div class="body"><div class="title">${d.do}</div><span class="whyhint">${T['starter.expectHint']}</span></div></div></summary>
      <div class="more"><div><b>${T['starter.expect']}</b> ${d.expect}</div>${photo(d.photo, tx('photo.starterDay', { day: d.day }))}</div></details>`).join('')}</div>
  <div class="info">${C.STARTER_SEASON[st.season]}</div>
  <h2>${T['starter.readyTitle']}</h2>
  <ul class="plain">${C.STARTER_READY.map((x) => `<li>${x}</li>`).join('')}</ul>
  <h2>${T['starter.normalTitle']}</h2>
  <ul class="plain">${C.STARTER_NORMAL.map((x) => `<li>${x}</li>`).join('')}</ul>
  <div class="note"><b>${T['starter.restartTitle']}</b><span>${C.STARTER_NOT_NORMAL}</span></div>
  <a class="btn" href="#/newbake?${q(ready)}">${T['starter.cta']}</a>`;
}

function viewTechnique() {
  return `${guideHeader('technique')}
  ${C.TECHNIQUE.map((tq) => `<section class="card" id="sec-${tq.id}">
    <h2>${tq.title}</h2>
    ${photo(tq.photo, tq.photoLabel)}
    <p>${tq.text}</p>
    <div class="tip">${tq.tip}</div>
    ${tq.id === 'bake' ? `<p class="small muted">${E.bakeDetail(st.method, 1, st.size)}</p>` : ''}
  </section>`).join('')}`;
}

function viewWater() {
  return `${guideHeader('water')}
  <p>${C.WATER_GUIDE_INTRO}</p>
  <div class="card list">${E.WATER_LEVELS.map((v) => `<div class="row"><div class="time">${v}%</div><div class="body"><div class="title">${C.WATER_TEXT[v].name}</div><div class="detail">${C.WATER_TEXT[v].tip}</div></div></div>`).join('')}</div>
  ${photo('water-compare', T['photo.waterCompare'])}
  <a class="btn outline" href="${link('newbake')}">${T['waterGuide.button']}</a>`;
}

function viewSeasons() {
  const rows = [
    ...[1, 2, 3, 4, 5].map((i) => [T[`seasons.row${i}`], T[`seasons.row${i}.winter`], T[`seasons.row${i}.mild`], T[`seasons.row${i}.summer`]]),
  ];
  return `${guideHeader('seasons')}
  <p>${C.SEASONS_GUIDE_INTRO}</p>
  <div class="card list"><table>
    <thead><tr><th scope="col"></th><th scope="col">${T['table.winter']}</th><th scope="col">${T['table.mild']}</th><th scope="col">${T['table.summer']}</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody>
  </table></div>
  <h2>${T['seasons.ratiosTitle']}</h2>
  ${ratioTable()}`;
}

// The bake the welcome page shows and "מתחילים" opens: the next convenient one,
// kept within today, tomorrow and the day after so the calendar always holds it.
function welcomeBake() {
  const base = { ...st, ...lastRecipe() };
  const s = { ...base, ...suggested(base), fr: null, r: null, age: ageFor(starterDays()) || st.age };
  const last = new Date(); last.setHours(0, 0, 0, 0); last.setDate(last.getDate() + 2);
  if (ovenDate(s) >= new Date(last.getTime() + 24 * E.HOUR)) s.day = isoDay(last);
  return s;
}

// A bake in the middle, as an illustration in the bake's own calendar: yesterday, today and
// tomorrow, today in the middle with its real date. Fixed example hours, not a real plan:
// the stages before the dough done, the dough on now, the rest ahead.
const WELCOME_STAGES = [[-1, 'wake', '13:00', '13:15'], [-1, 'wake', '22:00', '22:15'], [0, 'final', '07:00', '07:15'],
  [0, 'autolyse', '13:00', '17:35'], [0, 'divide', '19:30', '20:00'], [1, 'preheat', '07:10', '08:45']];
function welcomeCal() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const at = (k, hm) => { const [h, m] = hm.split(':').map(Number); const d = new Date(today); d.setDate(d.getDate() + k); d.setHours(h, m, 0, 0); return d.getTime(); };
  const now = at(0, '16:30');
  const blocks = WELCOME_STAGES.map(([k, type, a, z]) => {
    const x = { steps: [{ type }], start: at(k, a), end: at(k, z) };
    x.done = x.end <= now; x.current = !x.done && x.start <= now;
    return x;
  });
  const days = [-1, 0, 1].map((k) => { const d = new Date(today); d.setDate(d.getDate() + k); return d; });
  return calStrip(blocks, now, days, { act: false, trackPx: 150, label: T['welcome.calLabelDemo'] });
}

function viewWelcome() {
  return `<div class="wpage">
  ${header({ title: T['welcome.title'], badge: true })}
  <p class="wsub">${T['welcome.lead']}</p>
  <ol class="wsteps">${C.WELCOME_HOW.map((x, i) => `<li><b aria-hidden="true">${i + 1}</b><span>${x}</span></li>`).join('')}</ol>
  ${welcomeCal()}
  <div class="wsp"></div>
  <button type="button" class="btn" data-act="newBake" data-val="welcome">${T['welcome.hasStarter']}</button>
  <a class="wlink" href="${link('starter')}">${T['welcome.noStarter']}</a>
  </div>`;
}

function viewHow() {
  return `${guideHeader('how')}
  ${C.HOW_GUIDE.map(([h, p]) => `<section class="card"><div class="q">${h}</div><p>${p}</p></section>`).join('')}
  <div class="legend"><span>${ICON.house()} ${T['common.house']}</span><span>${ICON.hourglass()} ${T['common.alone']}</span></div>`;
}

function ratioTable() {
  const all = [1, 2, 4, 8, 12];
  return `<div class="card list"><table>
    <thead><tr><th scope="col">${T['table.ratio']}</th>${E.KITCHEN.map((k) => `<th scope="col">${T[`table.${k}`]}</th>`).join('')}</tr></thead>
    <tbody>${all.map((r) => `<tr><td>${E.ratioLabel(r)}</td>${E.KITCHEN.map((k) => `<td>${E.RATIO_RANGES[k][r] ? tx('table.hours', { range: E.RATIO_RANGES[k][r] }) : T['table.notRecommended']}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function viewPage(r, html) {
  const filled = html
    .replace(/<h1>.*?<\/h1>/, '')
    .replace('<div data-slot="recipe-table-pct"></div>', recipeTable({ pct: true }))
    .replace('<div data-slot="ratio-table"></div>', ratioTable());
  return `${guideHeader(r)}<article class="prose">${filled}</article>`;
}

// ---------- render ----------
function focusKey(el) {
  if (!el || el === document.body) return null;
  const a = (n) => el.getAttribute(n);
  if (a('data-act')) return `[data-act="${a('data-act')}"]${a('data-key') ? `[data-key="${a('data-key')}"]` : ''}${a('data-val') ? `[data-val="${a('data-val')}"]` : ''}`;
  if (a('data-key')) return `[data-key="${a('data-key')}"]`;
  return null;
}

const TITLES = { welcome: T['welcome.title'], mine: T['bakery.title'], newbake: T['new.title'], when: T['new.title'], plan: T['plan.title'], bake: T['bake.title'], recipe: T['recipe.title'], guides: T['guides.title'] };

function render(prevRoute) {
  const fk = focusKey(document.activeElement);
  document.body.dataset.season = 'winter'; // one palette all year
  document.body.dataset.route = route;
  document.body.classList.toggle('has-actions', ['newbake', 'when', 'plan'].includes(route) && !(route === 'plan' && routeId()));
  document.body.classList.toggle('no-ph', !C.SHOW_PLACEHOLDERS);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = '#F2ECE6';
  let html;
  switch (route) {
    case 'welcome': html = viewWelcome(); store(WELCOME_KEY, true); break;
    case 'mine': html = viewMine(); break;
    case 'past': html = viewPast(); break;
    case 'newbake': html = viewNewBake(); if (!editId) keepDraft(); break;
    case 'when': html = viewWhen(); if (!editId) keepDraft(); break;
    case 'plan': html = routeId() && B.getBake(routeId()) ? viewBake() : viewPlan(); break;
    case 'bake': html = viewBake(); break;
    case 'recipe': html = viewRecipe(); break;
    case 'guides': html = viewGuides(); break;
    case 'equipment': html = viewEquipment(); break;
    case 'glossary': html = viewGlossary(); break;
    case 'principles': html = viewPrinciples(); break;
    case 'starter': html = viewStarter(); break;
    case 'technique': html = viewTechnique(); break;
    case 'water': html = viewWater(); break;
    case 'seasons': html = viewSeasons(); break;
    case 'how': html = viewHow(); break;
    case 'percent': html = viewPage('percent', C.PAGE_PERCENT); break;
    case 'care': html = viewPage('care', C.PAGE_STARTER_CARE); break;
    default: html = viewMine();
  }
  // Keep number ranges like 6–8 in reading order inside right-to-left text.
  const fix = (x) => x.replace(/(\d[\d.,:]*)–(\d[\d.,:]*%?)/g, '⁦$1–$2⁩');
  const keepOpen = route === 'plan' ? [...app.querySelectorAll('.tl details[open]')].map((d) => d.id) : [];
  app.innerHTML = fix(html);
  if (route === 'plan' && prevRoute === route) keepOpen.forEach((id) => { const d = document.getElementById(id); if (d) d.open = true; });
  document.getElementById('tabbar').innerHTML = tabbar();
  let lb = document.getElementById('livebar');
  if (!lb) { lb = document.createElement('div'); lb.id = 'livebar'; document.body.insertBefore(lb, document.getElementById('tabbar')); }
  // A screen with its own action bar at the bottom (the new-bake flow) keeps that place for its button.
  const live = app.querySelector('.actionbar') ? '' : liveBar();
  lb.innerHTML = fix(live);
  lb.hidden = !live;
  document.body.classList.toggle('has-live', !!live);
  document.body.classList.toggle('has-donebar', !!app.querySelector('.donebar:not(.inline)'));
  document.body.classList.toggle('sheet-open', menuOpen || !!zoomId);

  const title = route === 'bake' && bakeOfRoute() ? bakeName(bakeOfRoute()) : TITLES[route] || guideTitle(route);
  document.title = title ? `${title} · ${T['app.name']}` : T['app.name'];
  if (route === 'plan' && location.hash !== planLanded) {
    planLanded = location.hash;
    const at = new URLSearchParams(readRoute().qs).get('at');
    const el = at ? document.getElementById(`stage-${at}`) : app.querySelector('.cur');
    if (el) {
      if (at) { el.classList.add('flash'); const d = document.getElementById(`st-${at}`); if (d && d.tagName === 'DETAILS') d.open = true; }
      el.scrollIntoView({ block: at ? 'start' : 'center' });
    } else window.scrollTo(0, 0);
  } else if (prevRoute !== undefined && prevRoute !== route) {
    const target = sec && document.getElementById(`sec-${sec}`);
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  } else if (fk) { const el = app.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
  // On a bake's page while you are at home: keep the screen on.
  const bk = route === 'bake' && bakeOfRoute();
  const home = bk && B.track(bk).state === 'home';
  if (home) requestWakeLock(); else releaseWakeLock();
}

async function requestWakeLock() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* not supported */ }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') render();
});

// ---------- read aloud, and a sound when a timer ends ----------
// What to say on a bake's page: the current action, or what comes next and when.
function speakText(text) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'he-IL';
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('he'));
  if (voice) u.voice = voice;
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

let audio = null;
function chime() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((d) => {
      const o = audio.createOscillator(); const g = audio.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, audio.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.4, audio.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d + 0.25);
      o.start(audio.currentTime + d); o.stop(audio.currentTime + d + 0.3);
    });
  } catch (e) { /* no sound */ }
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}

// Something a bake needs has come due: the next step, or the end of a timer inside a step.
function dueKey(b, now = Date.now()) {
  const t = B.track(b, now);
  if (t.state !== 'home' || !t.step) return null;
  const s = t.step;
  const acts = stepActions(s, b);
  const i = (b.ticks && b.ticks[s.id]) || 0;
  const cur = acts[i];
  if (cur && cur.timer && b.tickAt && b.tickAt[s.id] && now >= b.tickAt[s.id] + cur.timer * E.MIN) return `${b.id}:${s.id}:${i}`;
  if (i === 0 && now >= t.stepAt && now < t.stepAt + 10 * E.MIN) return `${b.id}:${s.id}`;
  return null;
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

function go(r) {
  const h = `#/${r}?${q()}`;
  if (location.hash === h) render(); else location.hash = h;
}
function goBake(b) {
  const h = bakeHref(b);
  if (location.hash === h) render(); else location.hash = h;
}

// The timer button, for a rest of up to three hours. A site can't ring while the phone is locked,
// nor open the phone's clock app, so it tells of the full app to come, and meanwhile offers
// a calendar reminder for the next step: Google Calendar on Android, a calendar file elsewhere.
const TIMER_MAX = 3 * E.HOUR;
const prefixL = (x) => (/^\d/.test(x) ? `־${x}` : x);
let timerSheet = null;
function timerButton(b, at, now) {
  const left = at - now;
  if (left < 2 * E.MIN || left > TIMER_MAX) return '';
  return `<button type="button" class="timerbtn" data-act="timerInfo" data-val="${b.id}">${ICON.alarm()}<span>${tx('timer.for', { d: prefixL(inLabel(left)) })}</span></button>`;
}
function timerInfo() {
  return `<div class="scrim" data-act="timerClose"></div><div class="sheet" role="dialog" aria-label="${T['timer.title']}">
    <h2>${T['timer.title']}</h2><p>${T['timer.soon']}</p><p class="muted">${T['timer.meanwhile']}</p><p class="small muted">${T['timer.calHint']}</p>
    <div class="row2"><button type="button" class="btn outline" data-act="timerClose">${T['common.close']}</button><button type="button" class="btn" data-act="timerCal">${T['timer.toCal']}</button></div>
  </div>`;
}
// The next step's time: the one on now within a stage, or the start of the next stage.
function nextAt(b) {
  const t = B.track(b);
  if (t.state === 'home' && t.step) return { at: t.stepAt, step: t.step };
  const nb = t.next || t.blocks[0];
  return nb ? { at: nb.start, step: nb.steps[0] } : null;
}
function calReminder(b) {
  const n = nextAt(b);
  if (!n || n.at <= Date.now()) return;
  const step = { ...n.step, at: n.at };
  const msg = tx('ics.title', { title: step.title });
  const url = `${location.origin}${location.pathname}#/plan?${b.q}&id=${b.id}`;
  if (/Android/i.test(navigator.userAgent)) {
    const g = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(msg)}&dates=${g(n.at)}/${g(n.at + 15 * E.MIN)}&details=${encodeURIComponent(url)}`, '_blank');
    return;
  }
  const ics = buildIcs([step], { url, why: {} });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'sourdough-reminder.ics';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

function downloadIcs(b) {
  const ics = buildIcs(effSteps(b), { url: `${location.origin}${location.pathname}#/plan?${b.q}&id=${b.id}`, why: C.STEP_TEXT });
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sourdough-plan.ics';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(T['toast.calendar']);
}

// "סיימתי": the next action of the step on now, or the whole step when it was the last one.
// Whether this press of "סיימתי" marks the step: resting toward it, or on its last action.
function marksNow(b, t) {
  const s = t.step;
  if (t.stepAt - Date.now() > E.MIN && !B.opening(b, t, s)) return true;
  const acts = stepActions(s, b);
  const i = (b.ticks && b.ticks[s.id]) || 0;
  const cur = acts[i];
  if (cur && cur.timer && !(b.tickAt && b.tickAt[s.id])) return false;
  return i + 1 >= acts.length;
}
function doneNow(b) {
  const t = B.track(b);
  const s = t.step;
  if (!s) return;
  const acts = stepActions(s, b);
  b.ticks = b.ticks || {}; b.tickAt = b.tickAt || {};
  const opening = B.opening(b, t, s);
  if (t.stepAt - Date.now() > E.MIN && !opening) { B.mark(b, s.id); delete b.ticks[s.id]; B.putBake(b); return; }
  const i = b.ticks[s.id] || 0;
  const cur = acts[i];
  if (cur && cur.timer && !b.tickAt[s.id]) { b.tickAt[s.id] = Date.now(); B.putBake(b); return; }
  b.ticks[s.id] = i + 1;
  b.tickAt[s.id] = Date.now();
  if (i + 1 >= acts.length) { B.mark(b, s.id); delete b.ticks[s.id]; delete b.tickAt[s.id]; }
  B.putBake(b);
}

app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const val = el.dataset.val;
  saveStepNote();
  if (act !== 'cancelBake') confirmCancel = false;
  if (act !== 'delPast' && act !== 'menuDelHist') confirmDelete = false;
  const bk = () => B.getBake(val) || bakeOfRoute();
  switch (act) {
    case 'set': {
      const key = el.dataset.key;
      update({ [key]: key === 'n' || key === 'k' ? Number(val) : val }, { keepTuning: key === 'k' });
      break;
    }
    case 'loaves': update({ n: Math.min(MAX_LOAVES, Math.max(1, st.n + Number(val))) }, { keepTuning: true }); break;
    case 'method': update({ method: val }, { keepTuning: true }); break;
    case 'water':
      if (el.getAttribute('aria-disabled') === 'true') { toast(T['toast.regularMax']); break; }
      update({ wl: Number(val) }, { keepTuning: true });
      break;
    case 'pickOven': pickerOpen = true; render(); initWheels(); break;
    case 'heroPick': pickerOpen = 'hero'; render(); initWheels(); break;
    case 'heroShift': {
      const s0 = heroRecipe();
      const next = (heroEat || eatOf(s0)) + Number(val) * E.MIN;
      if (next < heroEarliest()) { toast(T['wizard.tooSoonTitle']); break; }
      heroEat = next; render();
      break;
    }
    case 'pickClose': pickerOpen = false; markPick = null; extraPick = false; render(); break;
    case 'extraAdd': {
      const b = bakeOfRoute();
      const f1 = b && b.steps.find((x) => x.amt && x.amt.olives);
      if (f1) { b.extras = { ...(b.extras || {}), olives: f1.amt.olives }; B.putBake(b); }
      render();
      break;
    }
    case 'extraPick': extraPick = true; render(); initWheels(); break;
    case 'pickOk': {
      const day = wheelVal('day'); const h = wheelVal('h'); const m = wheelVal('m'); const tm = wheelVal('t');
      if (markPick) { const mp = markPick; markPick = null; if (h && m) setMarkAt(mp, day, h, m); else render(); break; }
      if (extraPick) {
        extraPick = false;
        const b = bakeOfRoute(); const g = Number(wheelVal('g'));
        if (b && !Number.isNaN(g)) { b.extras = { ...(b.extras || {}), olives: g }; B.putBake(b); }
        render(); break;
      }
      if (pickerOpen === 'hero') {
        pickerOpen = false;
        if (day && tm) heroEat = Math.max(atDayTime(day, tm), heroEarliest());
        render(); break;
      }
      pickerOpen = false;
      if (day && tm) update(ovenFor(st, atDayTime(day, tm))); else render();
      break;
    }
    case 'oven': {
      const t = new Date(ovenDate(st).getTime() + Number(val) * E.MIN);
      update({ day: isoDay(t), time: `${pad(t.getHours())}:${pad(t.getMinutes())}` });
      break;
    }
    case 'newBake':
      editId = null;
      if (val !== 'welcome' && loadDraft()) { if (heroEat) Object.assign(st, ovenFor(st, heroEat)); heroEat = null; save(); go('newbake'); break; }
      st.season = E.defaultSeason();
      if (val === 'welcome') Object.assign(st, welcomeBake());
      else {
        Object.assign(st, lastRecipe());
        Object.assign(st, suggested(st)); st.fr = null; st.r = null;
        if (ageFor(starterDays())) st.age = ageFor(starterDays());
        if (heroEat) Object.assign(st, ovenFor(st, heroEat));
      }
      heroEat = null;
      save(); go('newbake');
      break;
    case 'save': {
      if (el.getAttribute('aria-disabled') === 'true') break;
      const nb = makeBake(st);
      clearDraft();
      const old = editId && B.getBake(editId);
      if (old) { nb.id = old.id; nb.created = old.created; nb.reminded = old.reminded; }
      B.putBake(nb);
      editId = null;
      toast(T[old ? 'toast.updated' : 'toast.saved']);
      goBake(nb);
      break;
    }
    case 'edit': {
      const b = bk();
      if (!b) break;
      editId = b.id; menuOpen = false;
      st = fromQuery(b.q, st); save(); go('newbake');
      break;
    }
    case 'again': {
      const en = S.getEntry(val);
      if (en) Object.assign(st, { n: en.n || st.n, flour: en.flour || st.flour, wl: en.nextWl || en.wl || st.wl, method: en.method || st.method, mx: en.mx || st.mx, fr: null, r: null });
      Object.assign(st, suggested(st));
      editId = null; menuOpen = false;
      save(); go('newbake');
      break;
    }
    case 'rate': {
      const en = S.getEntry(el.dataset.id);
      if (en) { S.updateEntry(en.id, { rating: en.rating === val ? null : val }); render(); }
      break;
    }
    case 'tag': {
      const en = S.getEntry(el.dataset.id);
      if (en) { const tags = en.tags || []; S.updateEntry(en.id, { tags: tags.includes(val) ? tags.filter((x) => x !== val) : [...tags, val] }); render(); }
      break;
    }
    case 'nextWater':
      S.updateEntry(el.dataset.id, { nextWl: Number(val) });
      update({ wl: Number(val) }, { keepTuning: true }); toast(tx('toast.nextWater', { n: val }));
      break;
    case 'goBack':
      if (navStack.length > 1) { e.preventDefault(); history.back(); }
      break;
    case 'mix': update({ mx: val }, { keepTuning: true }); break;
    // Read out what the instructions sheet shows, once.
    case 'readNow': {
      const sh = app.querySelector('.sheet.tall');
      if (sh) speakText([...sh.querySelectorAll('h2, .zacts li, .howto li, .tip, .whyblock')].map((x) => x.textContent.trim()).filter(Boolean).map((x) => (/[.!?:]$/.test(x) ? x : `${x}.`)).join(' '));
      break;
    }
    // Starting the next stage before its time (out of the house later, say): it opens now, and its steps count from what you mark.
    case 'menu': menuOpen = menuOpen ? false : (val || routeId()); confirmCancel = false; confirmDelete = false; render(); break;
    case 'menuClose': menuOpen = false; confirmCancel = false; confirmDelete = false; render(); break;
    case 'menuDelHist':
      if (!confirmDelete) { confirmDelete = true; render(); break; }
      confirmDelete = false; menuOpen = false;
      S.deleteEntry(val).then(() => { toast(T['toast.deleted']); render(); });
      break;
    case 'zoom': stopSpeaking(); zoomId = val; noteOpen = null; render(); break;
    case 'timerInfo': timerSheet = val; render(); break;
    case 'flexInfo': flexOpen = true; render(); break;
    case 'flexClose': flexOpen = false; render(); break;
    case 'timerClose': timerSheet = null; render(); break;
    case 'timerCal': { const b = B.getBake(timerSheet); timerSheet = null; if (b) calReminder(b); render(); break; }
    case 'zoomClose': stopSpeaking(); zoomId = null; noteOpen = null; render(); break;
    case 'addNote': {
      noteOpen = val; render();
      const f = document.getElementById(`note-${val.split(':')[0]}`);
      if (f) f.focus();
      break;
    }
    case 'bakeTool': {
      const b = bakeOfRoute();
      if (!b) break;
      const [kind, v] = val.split(':');
      if (kind === 'mx') { b.summary.mx = v; st.mx = v; }
      if (kind === 'method') {
        b.steps.filter((x) => x.type === 'preheat' || x.type === 'bake').forEach((x) => { x.amt = { ...(x.amt || {}), method: v }; });
        b.summary.method = v; st.method = v;
      }
      B.putBake(b); save(); render();
      break;
    }
    case 'zoomDone': {
      stopSpeaking();
      const b = bakeOfRoute();
      zoomId = null; noteOpen = null;
      if (b && isLate(b, val)) { markPick = { id: val, late: true }; render(); initWheels(); break; }
      if (b && B.needsConfirm(b, val)) { confirmAhead = val; render(); break; }
      if (b) { B.markThrough(b, val); B.putBake(b); }
      render(); window.scrollTo(0, 0);
      break;
    }
    // A box in the list: the next step to do opens its instructions, at any hour (marked there with "סיימתי");
    // a step long past asks when it was done; another step is marked with the ones before it;
    // a marked one is un-marked if it is the last.
    case 'check': {
      const b = bakeOfRoute();
      if (!b) break;
      const next = B.track(b).blocks.flatMap((x) => x.steps).find((x) => b.marks[x.id] == null);
      if (b.marks[val] == null && !isLate(b, val) && next && next.id === val) { zoomId = val; render(); break; }
      if (b.marks[val] != null) {
        if (!B.unmark(b, val)) { toast(T['toast.undoLast']); break; }
      } else if (isLate(b, val)) { markPick = { id: val, late: true }; render(); initWheels(); break; } else if (B.needsConfirm(b, val)) { confirmAhead = val; render(); break; } else B.markThrough(b, val);
      B.putBake(b); render();
      break;
    }
    case 'aheadYes': {
      const b = bakeOfRoute();
      if (b) { B.markThrough(b, val); B.putBake(b); }
      confirmAhead = null; render();
      break;
    }
    case 'aheadNo': confirmAhead = null; render(); break;
    case 'stg': {
      const b = bakeOfRoute();
      if (b) { openStages[`${b.id}:${val}`] = el.getAttribute('aria-expanded') !== 'true'; render(); }
      break;
    }
    // A block in the calendar: open its stage in the list and bring it into view.
    case 'toStage': {
      const b = bakeOfRoute();
      if (!b) break;
      const t = B.track(b);
      const blk = t.blocks.find((x) => x.steps[0].id === val);
      if (blk && blk.done) openStages[`${b.id}:done`] = true;
      openStages[`${b.id}:${val}`] = true;
      render();
      const target = document.getElementById(`stage-${val}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'doneNow': {
      const b = bk();
      if (!b) break;
      const t = B.track(b);
      if (t.step && marksNow(b, t) && B.needsConfirm(b, t.step.id)) { confirmAhead = t.step.id; render(); break; }
      doneNow(b); render();
      break;
    }
    case 'tick': {
      const b = bakeOfRoute();
      if (!b) break;
      const [sid, idx] = val.split(':');
      const cur = (b.ticks && b.ticks[sid]) || 0;
      const i = Number(idx);
      if (i === cur) { doneNow(b); } else if (i < cur) { b.ticks[sid] = i; B.putBake(b); }
      render();
      break;
    }
    case 'editMark': {
      e.preventDefault();
      const b = bakeOfRoute();
      if (!b || b.marks[val] == null) break;
      markPick = { id: val }; render(); initWheels();
      break;
    }
    case 'ready': {
      const b = bakeOfRoute();
      if (b) { b.ready = { ...(b.ready || {}), divide: true }; B.putBake(b); }
      notYet = false; render();
      break;
    }
    case 'notYet': notYet = !notYet; render(); break;
    case 'notYetMins': notYetMins = Number(val); render(); break;
    case 'delay': {
      const b = bakeOfRoute();
      const [sid, m] = val.split(':');
      if (b) { B.delay(b, sid, Number(m)); B.putBake(b); toast(tx('toast.delayed', { d: inLabel(Number(m) * E.MIN) })); }
      notYet = false; render();
      break;
    }
    case 'confirmShape': {
      const b = bakeOfRoute();
      if (!b) break;
      const t = B.track(b);
      const s = t.unmarked.find((x) => x.type === 'shape');
      if (!s) break;
      if (val === 'yes') B.mark(b, s.id, t.eff[s.id]);
      else B.delay(b, s.id, Math.max(15, Math.round((Date.now() - t.eff[s.id]) / E.MIN) + 15));
      B.putBake(b); render();
      break;
    }
    case 'remind': {
      const b = bakeOfRoute();
      if (!b) break;
      b.reminded = true; B.putBake(b);
      if (val === 'yes') downloadIcs(b);
      render();
      break;
    }
    case 'delPast':
      if (!confirmDelete) { confirmDelete = true; render(); break; }
      confirmDelete = false;
      S.deleteEntry(val).then(() => { toast(T['toast.deleted']); location.hash = '#/mine'; });
      break;
    case 'fridge': {
      const cur = computePlan().choice.fridge;
      update({ fr: Math.max(E.FRIDGE_MIN, Math.min(E.fridgeMax(), cur + Number(val))) }, { keepTuning: true });
      break;
    }
    case 'ratio': update({ r: Number(val) }, { keepTuning: true }); break;
    case 'earliest':
      if (lastEarliest) update(ovenFor(st, roundUpHalf(lastEarliest.getTime() + eatOffset(st))));
      break;
    case 'shareBake': { shareBake(val); break; }
    case 'finishBake': {
      const b = bk();
      if (!b) break;
      finish(b); stopSpeaking(); toast(T['toast.finished']);
      location.hash = `#/past?${q()}&id=${b.id}`;
      break;
    }
    case 'cancelBake': {
      if (!confirmCancel) { confirmCancel = true; render(); break; }
      confirmCancel = false; menuOpen = false;
      const b = bk();
      if (b) B.removeBake(b.id);
      toast(T['toast.cancelled']);
      if (route === 'mine') render(); else location.hash = '#/mine';
      break;
    }
    case 'install':
      if (installPrompt) { installPrompt.prompt(); try { await installPrompt.userChoice; } catch (err) { /* ignore */ } installPrompt = null; render(); }
      break;
    case 'ics': {
      const b = bk();
      menuOpen = false;
      if (b) downloadIcs(b);
      render();
      break;
    }
    // The app itself, to a friend: the same share sheet as a plan, with the site's address.
    case 'shareApp': {
      const url = `${location.origin}${location.pathname}`;
      if (navigator.share) navigator.share({ title: T['app.name'], text: T['share.appText'], url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast(T['toast.copied']), () => toast(T['toast.copyFailed']));
      break;
    }
    case 'share': {
      const b = bk();
      menuOpen = false;
      const url = shareUrl(b ? b.q : q());
      const text = tx('share.text', { when: ovenPhrase(b ? b.summary.oven : ovenDate(st).getTime()) });
      if (navigator.share) navigator.share({ title: T['app.name'], text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast(T['toast.copied']), () => toast(T['toast.copyFailed']));
      render();
      break;
    }
    default: break;
  }
});

app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.photo) {
    const file = el.files && el.files[0];
    if (file) S.savePhoto(el.dataset.photo, file).then(() => { toast(T['toast.photoSaved']); render(); }, () => toast(T['toast.photoFailed']));
    return;
  }
  if (el.dataset && el.dataset.note) { S.updateEntry(el.dataset.note, { note: el.value.trim() }); return; }
  const key = el.dataset && el.dataset.key;
  if (key === 'oven') {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(el.value);
    if (m) update({ day: m[1], time: `${m[2]}:${Number(m[3]) < 30 ? '00' : '30'}` });
  }
});

// Notes are saved as they are typed, without redrawing the screen.
let noteTimer;
// A step's note, kept on its bake (read afresh, so marks made meanwhile stay): the field typed in
// last, saved as it is typed, on leaving it, and before any tap.
let noteEl = null;
function saveStepNote(f = noteEl) {
  clearTimeout(stepNoteTimer);
  noteEl = null;
  const id = routeId();
  if (!f || !id) return;
  const b = B.getBake(id);
  if (!b) return;
  const v = f.value.trim();
  b.notes = b.notes || {};
  if (v) b.notes[f.dataset.stepnote] = v; else delete b.notes[f.dataset.stepnote];
  B.putBake(b);
}
let stepNoteTimer;
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.stepnote) { noteEl = el; clearTimeout(stepNoteTimer); stepNoteTimer = setTimeout(() => saveStepNote(el), 400); return; }
  if (!el.dataset || !el.dataset.note) return;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => S.updateEntry(el.dataset.note, { note: el.value.trim() }), 400);
});

// The status screen counts down: redraw it every minute while a bake is on.
// Bakes move with the clock: redraw while one is on, and sound when something comes due.
setInterval(() => {
  if (document.visibilityState !== 'visible' || !B.getBakes().length) return;
  let due = false;
  for (const b of B.getBakes()) {
    const k = dueKey(b);
    if (k && !alerted.has(k)) { alerted.add(k); due = true; }
  }
  if (due) chime();
  if (sheetBusy()) return;
  if (due || route === 'bake' || Date.now() - lastTick > 60 * 1000) { lastTick = Date.now(); render(); }
}, 15 * 1000);
let lastTick = Date.now();
// Don't redraw under a finger that is typing or under an open menu.
const sheetBusy = () => menuOpen || zoomId || confirmAhead || pickerOpen || markPick || timerSheet || extraPick || flexOpen || (document.activeElement && document.activeElement.tagName === 'TEXTAREA');

// Our own record of visited screens, so "→ back" links go one step back when they can.
let lastId = routeId();
const navStack = [location.hash.split('?')[0] + (readRoute().step ? `:${readRoute().step}` : '')];
window.addEventListener('hashchange', () => {
  const prev = route;
  const r = readRoute();
  const key = location.hash.split('?')[0] + (r.step ? `:${r.step}` : '');
  if (navStack.length > 1 && navStack[navStack.length - 2] === key) navStack.pop(); else navStack.push(key);
  if (r.route !== 'bake') stopSpeaking();
  if (r.route !== route || routeId() !== lastId) { menuOpen = false; zoomId = null; notYet = false; confirmAhead = null; pickerOpen = false; markPick = null; timerSheet = null; extraPick = false; flexOpen = false; }
  lastId = routeId();
  route = r.route;
  sec = r.sec;
  if (r.qs) st = fromQuery(r.qs, st);
  save();
  render(prev);
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (route === 'guides') render();
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // When a new version takes over, reload once so it shows right away. Everything lives in the
  // address and in local storage, so nothing is lost. Not on the very first install.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // An installed app can stay open in the background for days: look for a new version
    // every time it comes back to the screen.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
}

history.replaceState(null, '', `#/${route}?${q()}${extraQ()}`);
render();

