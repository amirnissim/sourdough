import * as E from './engine.js';
import * as C from './content.js';
import { buildIcs } from './ics.js';
import { APP_VERSION } from './version.js';
import { T, t as tx } from './texts.js';
import * as S from './store.js';

const app = document.getElementById('app');
const STORE_KEY = 'sourdough:last';
const ACTIVE_KEY = 'sourdough:active';
const INSTALL_KEY = 'sourdough:install-dismissed';
const SPEAK_KEY = 'sourdough:speak-auto';
const WELCOME_KEY = 'sourdough:welcomed';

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
  bread: (c) => svg('<path d="M4 11a8 5 0 0 1 16 0v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 9l1.5 2M13.5 8.5l1.5 2"/>', 22, '', c),
  plus: (c) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', 22, '', c),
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
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

function ovenDate(st) {
  const d = parseDay(st.day);
  const [h, mi] = st.time.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi);
}

function toOpts(st) {
  return {
    ovenTime: ovenDate(st), season: st.season, loaves: st.n, flour: st.flour, method: st.method, starterAge: st.age, water: st.wl,
    schedule: E.QUIET_NIGHT,
  };
}

// The first oven time to offer: the earliest that keeps every step out of the night.
function suggested(base) {
  const t = E.suggestOven(toOpts({ ...base, day: isoDay(new Date()), time: '08:00' }));
  return { day: isoDay(t), time: `${pad(t.getHours())}:${pad(t.getMinutes())}` };
}

function defaults() {
  const st = { season: E.defaultSeason(), age: 'week', method: 'pot', mx: 'hand', n: 2, flour: 'strong', wl: E.WATER_START, fr: null, r: null };
  return Object.assign(st, suggested(st));
}

const pick = (v, allowed, dflt) => (allowed.includes(v) ? v : dflt);

function fromQuery(qs, base) {
  const p = new URLSearchParams(qs);
  const st = { ...base };
  if (p.has('s')) st.season = pick(p.get('s'), ['winter', 'summer'], st.season);
  if (p.has('a')) st.age = pick(p.get('a'), Object.keys(E.STARTER_AGE), st.age);
  if (p.has('m')) st.method = pick(p.get('m'), Object.keys(E.METHODS), st.method);
  if (p.has('mx')) st.mx = pick(p.get('mx'), ['hand', 'mixer'], st.mx);
  if (p.has('n')) st.n = Math.min(4, Math.max(1, parseInt(p.get('n'), 10) || st.n));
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
    s: s.season, a: s.age, m: s.method, mx: s.mx, n: s.n, f: s.flour, wl: s.wl, d: s.day, t: s.time,
  });
  if (s.fr != null) p.set('fr', s.fr);
  if (s.r != null) p.set('r', s.r);
  return p.toString();
}

const ALIAS = { kitchen: 'bake', new: 'starter', home: '', wizard: 'newbake' };
const ROUTES = ['welcome', 'mine', 'past', 'newbake', 'when', 'glossary', 'plan', 'bake', 'recipe', 'guides', 'equipment', 'starter', 'care', 'technique', 'water', 'seasons', 'how', 'percent'];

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
      if (ovenDate(st) < new Date()) { Object.assign(st, suggested(st)); st.fr = null; st.r = null; }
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
let speaking = false;
let showShare = false;
let sec = readRoute().sec;

// Opening the site with no address (for example from the home screen) shows המאפייה, the status screen.
if (!location.hash && getActive()) {
  st = fromQuery(getActive().q, st);
} else if (!location.hash && !load(WELCOME_KEY)) {
  // First visit with no address: show the welcome page once. Shared plan links skip it.
  route = 'welcome';
}

function save() {
  try { localStorage.setItem(STORE_KEY, q()); } catch (e) { /* ignore */ }
}

function update(changes, { keepTuning = false } = {}) {
  Object.assign(st, changes);
  st.wl = E.waterFor(st.flour, st.wl);
  if (!keepTuning) { st.fr = null; st.r = null; }
  save();
  history.replaceState(null, '', `#/${route}?${q()}${extraQ()}`);
  render();
}

function extraQ() {
  if (sec) return `&sec=${sec}`;
  const id = route === 'past' && new URLSearchParams(readRoute().qs).get('id');
  return id ? `&id=${id}` : '';
}

function ovenPhrase(ms) {
  const d = E.fmtDay(ms);
  const near = d.startsWith(T['days.today']) || d.startsWith(T['days.tomorrow']);
  return tx(near ? 'when.near' : 'when.far', { day: d, time: E.fmtTime(ms) });
}

const loavesLabel = (n) => (n === 1 ? T['loaves.one'] : tx('loaves.many', { n }));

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

// Season only changes colors and texts, so it doesn't count when matching a plan to the active bake.
function coreQ(qs) {
  const p = new URLSearchParams(qs);
  return ['a', 'm', 'n', 'f', 'wl', 'd', 't'].map((k) => `${k}=${p.get(k)}`).join('&');
}

function isLocked() {
  const a = getActive();
  return a && coreQ(a.q) === coreQ(q()) ? a : null;
}

function startBake() {
  const res = computePlan();
  const a = {
    q: q(), startedAt: Date.now(), done: [],
    steps: res.steps.map(({ id, type, at, until, dur, presence, title, detail, conflict, ratio }) => ({ id, type, at, until, dur, presence, title, detail, conflict, ratio })),
    summary: { n: st.n, flour: st.flour, wl: st.wl, method: st.method, mx: st.mx, oven: ovenDate(st).getTime() },
  };
  setActive(a);
  S.setDraft(null);
  S.clearJustDone();
  return a;
}

// ---------- small pieces ----------
const link = (r, extra = '') => `#/${r}?${q()}${extra}`;

function seasonChip() {
  const w = st.season === 'winter';
  return `<button type="button" class="seasonchip" data-act="seasonToggle" aria-label="${tx('a11y.season', { now: T[w ? 'season.winter' : 'season.summer'], other: T[w ? 'season.summer' : 'season.winter'] })}">${w ? ICON.snow() : ICON.sun()}<span>${T[w ? 'season.winter' : 'season.summer']}</span></button>`;
}

function header({ title, back, season = false, badge = false }) {
  return `<header class="pagehead">
    ${back ? `<a class="back" href="${back.href}" data-act="goBack">→ ${back.label}</a>` : ''}
    <div class="titlerow"><h1>${title}${badge ? ` <span class="badge">${T['app.badge']}</span>` : ''}</h1>${season ? seasonChip() : ''}</div>
  </header>`;
}

function choice(key, val, label, sub = '', extra = '') {
  const on = String(st[key]) === String(val);
  return `<button type="button" class="choice" data-act="set" data-key="${key}" data-val="${val}" aria-pressed="${on}" ${extra}>${label}${sub ? `<span class="sub">${sub}</span>` : ''}</button>`;
}

function guideLink(r, s, text, dark = false) {
  return `<a class="guidelink${dark ? ' dark' : ''}" href="${link(r, s ? `&sec=${s}` : '')}">${ICON.book('currentColor', 18)}<span>${text}</span></a>`;
}

function whatsappCard(withPlan = false) {
  return `<a class="linkcard big" href="${C.whatsappLink(withPlan ? shareUrl() : '')}" target="_blank" rel="noopener">${ICON.chat()}<span>${T['wa.button']}</span><span class="arrow">←</span></a>
  <p class="small muted center">${C.WHATSAPP_FALLBACK}</p>`;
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

function installCard() {
  if (isStandalone() || load(INSTALL_KEY)) return '';
  const action = installPrompt
    ? `<button type="button" class="btn small" data-act="install">${T['install.button']}</button>`
    : `<button type="button" class="btn outline small" data-act="installHelp" aria-expanded="${showInstallHelp}">${T['install.how']}</button>`;
  return `<section class="card install">
    ${ICON.phone()}
    <div class="grow">
      <div class="q">${T['install.title']}</div>
      <p class="small muted">${C.INSTALL_TEXT}</p>
      ${showInstallHelp ? `<p class="small">${C.INSTALL_IOS}</p><p class="small">${C.INSTALL_ANDROID}</p>` : ''}
      <div class="row-btns">${action}<button type="button" class="linkbtn" data-act="installDismiss">${T['install.dismiss']}</button></div>
    </div>
  </section>`;
}

function tabbar() {
  const a = getActive();
  const cur = route === 'welcome' ? 'welcome' : ['mine', 'bake', 'plan', 'recipe', 'newbake', 'when', 'past'].includes(route) ? 'mine' : 'guides';
  const tabs = [
    ['welcome', T['tabs.welcome'], ICON.sprout, link('welcome')],
    ['mine', T['tabs.mine'], ICON.bread, a ? `#/mine?${a.q}` : link('mine')],
    ['guides', T['tabs.guides'], ICON.book, link('guides')],
  ];
  return tabs.map(([k, label, icon, href]) => {
    const on = k === cur;
    return `<a href="${href}" class="tab${on ? ' on' : ''}" ${on ? 'aria-current="page"' : ''}><span class="pill">${icon('currentColor')}</span>${label}</a>`;
  }).join('');
}

// ---------- המאפייה: one status screen ----------
const STAGE_KEYS = E.STAGES;

function stagesBar(current, allDone = false) {
  const items = STAGE_KEYS.map((k, i) => {
    const done = allDone || (current >= 0 && i < current);
    const cur = !allDone && i === current;
    const cls = done ? 'done' : cur ? 'cur' : '';
    return `<li class="${cls}"${cur ? ' aria-current="step"' : ''}><span class="dot">${done ? ICON.check() : ''}</span><span>${T[`stage.${k}`]}</span></li>`;
  }).join('');
  const pct = allDone ? 100 : current < 0 ? 0 : (current / (STAGE_KEYS.length - 1)) * 100;
  return `<div class="stages"><div class="track" aria-hidden="true"><div style="width:${pct}%"></div></div><ol aria-label="${T['a11y.stages']}">${items}</ol></div>`;
}

// "15:40" today, "מחר 07:00", "ראשון 08:00".
function whenShort(ms) {
  const d = E.fmtDay(ms);
  if (d.startsWith(T['days.today'])) return E.fmtTime(ms);
  if (d.startsWith(T['days.tomorrow'])) return `${T['days.tomorrow']} ${E.fmtTime(ms)}`;
  return `${E.DAY_NAMES[new Date(ms).getDay()]} ${E.fmtTime(ms)}`;
}

function nextList(steps) {
  if (!steps.length) return '';
  return `<ul class="card list nextlist">${steps.map((s) => `<li class="row mini"><span class="time">${whenShort(s.at)}</span><span class="body"><span class="title">${s.title}</span></span>${s.presence ? ICON.house(T['common.house']) : ICON.hourglass(T['common.alone'])}</li>`).join('')}</ul>`;
}

const chip = (text, cls = '', icon = '') => `<span class="chip ${cls}">${icon}${text}</span>`;
const recipeLine = (n, flour, wl) => tx('hist.sub', { loaves: loavesLabel(n), water: wl, flour: E.FLOURS[flour].label });

function archive(a) {
  const sm = a.summary || {};
  const p = new URLSearchParams(a.q);
  return S.addToHistory({
    id: `b${a.startedAt}`, at: sm.oven || Date.now(), n: sm.n, flour: sm.flour, wl: sm.wl, method: sm.method, mx: sm.mx,
    season: p.get('s') || st.season, rating: null, tags: [], note: '', photo: false,
  });
}

function photoThumb(entry, cls = 'thumb') {
  const url = entry.photo ? S.photoUrl(entry.id, () => render()) : null;
  return url
    ? `<figure class="photo ${cls}"><img src="${url}" alt="${tx('past.title', { date: E.fmtDay(entry.at) })}"></figure>`
    : `<figure class="photo missing ${cls}"><figcaption>${ICON.camera()}</figcaption></figure>`;
}

function historySection() {
  const h = S.getHistory();
  if (!h.length) return '';
  const rows = h.slice(0, 12).map((e) => `<li class="row hist">
      <a class="histthumb" href="#/past?${q()}&id=${e.id}" tabindex="-1" aria-hidden="true">${photoThumb(e)}</a>
      <div class="body"><a class="histlink" href="#/past?${q()}&id=${e.id}"><span class="title">${E.fmtDay(e.at).replace(/^.*?, /, '')}${e.rating ? ` · <span class="accent">${T[`rate.${e.rating}`]}</span>` : ''}</span>
      <span class="detail">${recipeLine(e.n, e.flour, e.wl)}</span>${noteText(e) ? `<span class="detail note-line">${tx('hist.note', { note: noteText(e) })}</span>` : ''}</a>
      <button type="button" class="againbtn" data-act="again" data-val="${e.id}">${ICON.repeat()} ${T['hist.again']}</button></div></li>`).join('');
  return `<div class="spread"><h2>${T['hist.title']}</h2></div>
    <p class="small muted">${h.length === 1 ? T['hist.countOne'] : tx('hist.count', { n: h.length })}</p>
    <ul class="card list">${rows}</ul>
    ${isStandalone() ? '' : `<p class="small muted">${T['hist.keep']}</p>`}`;
}

const noteText = (e) => [...(e.tags || []).map((k) => T[`tag.${k}`]), e.note].filter(Boolean).join('. ');

function activeCard(a) {
  const p = E.progress(a.steps, a.done);
  const sm = a.summary || {};
  const meta = `<div class="small muted">${tx('status.meta', { loaves: loavesLabel(sm.n), when: sm.oven ? ovenPhrase(sm.oven) : '' })}</div>`;
  const next = p.next;
  const now = Date.now();
  const steps = a.steps.filter((s) => s.presence || s.type === 'eat');
  const i = steps.indexOf(steps.find((s) => s.id === next.id));
  if (now >= next.at - 15 * E.MIN) {
    const late = Math.round((now - next.at) / E.MIN);
    return {
      card: `<section class="card status">
        ${chip(T['status.now.chip'], 'strong')}
        <div><div class="big">${next.title}</div><div class="when">${E.fmtDay(next.at)}, ${E.fmtTime(next.at)}</div>
        ${late > 10 ? `<div class="small muted">${tx('bake.late', { d: durLabel(late * E.MIN, false) })}</div>` : ''}</div>
        ${stagesBar(p.stage)}${meta}
        <a class="btn" href="#/bake?${a.q}">${T['status.now.button']}</a>
      </section>`,
      next: steps.slice(i + 1, i + 4),
    };
  }
  const left = next.at - now;
  const h = Math.floor(left / E.HOUR);
  const m = Math.round((left % E.HOUR) / E.MIN);
  const count = h >= 1 ? `${h}:${pad(m)}` : `${Math.max(1, m)}`;
  return {
    card: `<section class="card status">
      ${chip(T['status.wait.chip'], '', ICON.hourglass('', 'currentColor'))}
      <div><div class="big">${p.waiting ? p.waiting.title : T['status.wait.soon']}</div>
      <div class="countdown"><span class="small muted">${T['status.wait.countdown']}</span><b>${count}</b><span class="small muted">${T[h >= 1 ? 'status.wait.hours' : 'status.wait.minutes']}</span></div></div>
      ${stagesBar(p.stage)}
      <p class="small">${tx('status.wait.next', { title: next.title, when: ovenPhrase(next.at) })}</p>${meta}
      <a class="btn outline" href="#/bake?${a.q}">${T['status.wait.button']}</a>
    </section>`,
    next: steps.slice(i, i + 3),
  };
}

function doneCard(e) {
  const h = S.getHistory();
  const n = h.length - h.findIndex((x) => x.id === e.id);
  const next = E.nextWaterLevel(e.flour, e.wl);
  const rate = ['great', 'ok', 'bad'].map((k) => `<button type="button" class="choice" data-act="rate" data-val="${k}" aria-pressed="${e.rating === k}">${T[`rate.${k}`]}</button>`).join('');
  const tags = ['dense', 'sour', 'pale', 'flat', 'perfect'].map((k) => `<button type="button" class="tag" data-act="tag" data-val="${k}" aria-pressed="${(e.tags || []).includes(k)}">${T[`tag.${k}`]}</button>`).join('');
  return `<section class="card status">
    ${chip(T['done.chip'], '', ICON.check())}
    <div><div class="big">${T['done.title']}</div><div class="small muted">${tx(n === 1 ? 'done.subFirst' : 'done.sub', { n, loaves: loavesLabel(e.n), date: E.fmtDay(e.at).replace(/^.*?, /, '') })}</div></div>
    ${stagesBar(STAGE_KEYS.length, true)}
    <div class="field-col"><div class="q" id="rq">${T['done.rateQ']}</div><div class="choices three-col" role="group" aria-labelledby="rq">${rate}</div></div>
    <div class="field-col"><div class="q">${T['done.photo']}</div>
      <div class="photo-row">${photoThumb(e, 'thumb lg')}<div class="field-col"><label class="btn outline small filebtn">${ICON.camera()} ${T[e.photo ? 'done.photoRetake' : 'done.photoAdd']}<input type="file" accept="image/*" capture="environment" data-photo="${e.id}"></label><span class="small muted">${T['done.photoNote']}</span></div></div></div>
    <div class="field-col"><label class="q" for="note">${T['done.notes']}</label><div class="tags" role="group">${tags}</div>
      <textarea id="note" rows="2" data-note="${e.id}" placeholder="${T['done.notesPlaceholder']}">${e.note || ''}</textarea></div>
    ${next && e.rating !== 'bad' ? `<div class="tip">${tx('done.nextWater', { n: next })} <button type="button" class="linkbtn" data-act="nextWater" data-val="${next}">${tx('done.nextWaterButton', { n: next })}</button></div>` : ''}
    <button type="button" class="btn" data-act="again" data-val="${e.id}">${T['done.newBake']}</button>
    <button type="button" class="linkbtn center" data-act="closeDone">${T['done.close']}</button>
  </section>`;
}

function draftCard(d) {
  const ds = fromQuery(d.q, defaults());
  const res = planFor(ds);
  const first = res.steps.find((s) => s.presence);
  const oven = ovenDate(ds).getTime();
  return {
    card: `<section class="card status">
      ${chip(T['status.draft.chip'])}
      <div><div class="big">${tx('status.draft.title', { when: ovenPhrase(oven) })}</div><div class="small muted">${recipeLine(ds.n, ds.flour, ds.wl)}</div></div>
      ${stagesBar(-1)}
      ${res.tooSoon
        ? `<div class="note"><span>${T['status.draft.late']}</span><a class="btn" href="#/when?${d.q}">${T['status.draft.lateButton']}</a></div>`
        : `<p class="small">${tx('status.draft.start', { when: ovenPhrase(first.at) })}</p>
           <a class="btn" href="#/plan?${d.q}">${T['status.draft.button']}</a>`}
      <a class="center small" href="#/newbake?${d.q}">${T['status.draft.change']}</a>
    </section>`,
    next: res.tooSoon ? [] : res.steps.filter((s) => s.presence).slice(0, 3),
  };
}

function viewMine() {
  let a = getActive();
  if (a && E.progress(a.steps, a.done).finished) { archive(a); setActive(null); a = null; }
  const done = a ? null : S.getJustDone();
  const draft = a || done ? null : S.getDraft();
  let card; let next = []; let nextTitle = T['status.nextUp']; let fullPlan = ''; let tail = '';
  if (a) {
    ({ card, next } = activeCard(a));
    fullPlan = `#/plan?${a.q}`;
    tail = `<nav class="actions" aria-label="${T['a11y.actions']}">
        <a href="#/recipe?${a.q}">${ICON.book('currentColor', 20)}<span>${T['status.recipe']}</span></a>
        <button type="button" data-act="ics">${ICON.calendar()}<span>${T['status.calendar']}</span></button>
        <button type="button" data-act="share">${ICON.share()}<span>${T['status.share']}</span></button>
      </nav>`;
  } else if (done) {
    card = doneCard(done);
  } else if (draft) {
    ({ card, next } = draftCard(draft));
    nextTitle = T['status.draft.firstSteps'];
    fullPlan = `#/plan?${draft.q}`;
  } else {
    card = `<section class="card status">
      ${chip(T['status.empty.chip'])}
      <div class="big">${T['status.empty.title']}</div>
      <p class="small muted">${T['status.empty.text']}</p>
      ${stagesBar(-1)}
      <a class="btn" href="${link('newbake')}">${T['status.empty.button']}</a>
      <a class="center small" href="${link('starter')}">${T['status.empty.noStarter']}</a>
    </section>`;
  }
  const list = next.length ? `<div class="spread"><h2>${nextTitle}</h2>${fullPlan ? `<a class="small" href="${fullPlan}">${T['status.fullPlan']}</a>` : ''}</div>${nextList(next)}` : '';
  const endLinks = a ? `<div class="endlinks"><button type="button" class="linkbtn" data-act="finishBake">${T['status.finish']}</button>
      <button type="button" class="linkbtn" data-act="cancelBake">${T[confirmCancel ? 'status.cancelConfirm' : 'status.cancel']}</button></div>` : '';
  return `${header({ title: T['bakery.title'], season: true })}
  ${card}
  ${list}
  ${tail}
  ${historySection()}
  ${endLinks}
  ${S.getHistory().length ? installCard() : ''}
  ${whatsappCard()}`;
}

function viewPast() {
  const id = new URLSearchParams(readRoute().qs).get('id');
  const e = S.getEntry(id);
  if (!e) return viewMine();
  const url = e.photo ? S.photoUrl(e.id, () => render()) : null;
  return `${header({ title: tx('past.title', { date: E.fmtDay(e.at).replace(/^.*?, /, '') }), back: { href: link('mine'), label: T['past.back'] } })}
  ${url ? `<figure class="photo"><img src="${url}" alt="${tx('past.title', { date: E.fmtDay(e.at) })}"></figure>` : ''}
  ${e.rating ? `<p class="q">${tx('past.rating', { rating: T[`rate.${e.rating}`] })}</p>` : ''}
  <section class="card"><div class="q">${T['past.recipe']}</div><p>${recipeLine(e.n, e.flour, e.wl)}</p></section>
  <section class="card"><div class="q">${T['past.notes']}</div><p>${noteText(e) || `<span class="muted">${T['past.noNotes']}</span>`}</p></section>
  <button type="button" class="btn" data-act="again" data-val="${e.id}">${ICON.repeat()} ${T['hist.again']}</button>`;
}

// ---------- new bake: recipe first, then the times ----------
function flowHead(step) {
  const one = (n, name) => {
    const done = n < step; const cur = n === step;
    return `<li class="${done ? 'done' : cur ? 'cur' : ''}"${cur ? ' aria-current="step"' : ''}><span class="dot">${done ? ICON.check() : n}</span>${name}</li>`;
  };
  return `<header class="pagehead flowhead">
    <div class="titlerow"><h1>${T['new.title']}</h1><span class="grow"></span>${seasonChip()}<a class="closex" href="${link('mine')}" aria-label="${T['new.close']}">${ICON.close()}</a></div>
    <ol class="flowsteps" aria-label="${T['new.title']}">${one(1, T['new.step1'])}<li class="line${step > 1 ? ' on' : ''}" aria-hidden="true"></li>${one(2, T['new.step2'])}</ol>
  </header>`;
}

function viewNewBake() {
  const last = S.getHistory()[0];
  return `${flowHead(1)}
  ${last ? `<a class="prevlink" href="#/past?${q()}&id=${last.id}">${ICON.history()}<span>${tx('new.prev', { date: E.fmtDay(last.at).replace(/^.*?, /, '') })}</span><span aria-hidden="true">←</span></a>` : ''}
  <section class="card"><div class="spread"><div class="q">${T['wizard.q2']}</div></div><div class="stepper">
    <button type="button" data-act="loaves" data-val="1" aria-label="${T['a11y.moreLoaves']}">+</button><div class="val" aria-live="polite">${st.n}</div><button type="button" data-act="loaves" data-val="-1" aria-label="${T['a11y.fewerLoaves']}">−</button>
  </div><p class="small muted">${T['wizard.loavesNote']}</p></section>
  <section class="card"><div class="q" id="rf">${T['wizard.q3']}</div><div class="choices one" role="group" aria-labelledby="rf">${choice('flour', 'strong', T['wizard.strong'], T['wizard.strongSub'])}${choice('flour', 'regular', T['wizard.regular'], T['wizard.regularSub'])}</div></section>
  ${waterLevels()}
  <div class="q">${T['new.step1']}</div>
  ${recipeTable()}
  <p class="small muted pad">${C.MULTIPLY_NOTE}</p>
  ${guideLink('percent', '', T['recipe.linkPercent'])}
  <div class="actionbar"><div class="inner one"><a class="btn" href="${link('when')}">${T['new.approve']}</a></div></div>`;
}

const PXH = 16; // calendar: pixels per hour

function calendar(steps) {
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
      const name = T[`cal.${STAGE_KEYS[b.stage]}`];
      const long = end - b.start > 40 * E.MIN;
      const h = Math.max(pc.h, 22);
      inner += `<span class="blk${isOven ? ' oven' : ''}" style="top:${pc.top}px;height:${h}px"><b>${name} ${E.fmtTime(b.start)}</b>${long && h >= 38 ? `<span>${tx('cal.until', { time: E.fmtTime(end) })}</span>` : ''}</span>`;
    }
    if (eat) {
      const pe = piece(eat.at, eat.at + 30 * E.MIN, ds);
      if (pe) inner += `<span class="blk eat" style="top:${pe.top}px;height:22px"><b>${T['cal.eat']} ${E.fmtTime(eat.at)}</b></span>`;
    }
    return `<div class="calcol">${inner}</div>`;
  }).join('');
  const heads = days.map((ds) => {
    const d = new Date(ds);
    const today = E.dayKey(ds) === E.dayKey(now);
    return `<div class="calhead${today ? ' today' : ''}"><span>${today ? T['days.today'] : E.DAY_NAMES[d.getDay()]}</span><b>${d.getDate()}.${d.getMonth() + 1}</b></div>`;
  }).join('');
  const hours = [0, 3, 6, 9, 12, 15, 18, 21].map((hh) => `<span style="top:${hh * PXH}px">${pad(hh)}:00</span>`).join('');
  return `<section class="card cal" aria-label="${T['a11y.calendar']}" style="--days:${days.length}">
    <div class="calgrid heads">${heads}<div></div></div>
    <div class="calgrid body" style="height:${24 * PXH}px">${cols}<div class="hours">${hours}</div></div>
  </section>
  <div class="legend"><span><i class="lg night"></i>${T['cal.night']}</span><span><i class="lg fridge"></i>${T['cal.fridge']}</span><span><i class="lg home"></i>${T['cal.home']}</span><span><i class="lg oven"></i>${T['cal.ovenLegend']}</span></div>`;
}

function viewWhen() {
  const res = computePlan();
  lastEarliest = res.tooSoon ? res.earliest : null;
  const first = res.steps.find((s) => s.presence);
  const visits = E.homeBlocks(res.steps).length;
  const night = res.conflicts.length;
  const dt = `${st.day}T${st.time}`;
  return `${flowHead(2)}
  <a class="prevlink approved" href="${link('newbake')}">${ICON.check()}<span><b>${T['when.approved']}</b> ${recipeLine(st.n, st.flour, st.wl)}</span><span class="accent">${T['when.change']}</span></a>
  <div><h2 class="q-lg">${T['when.q']}</h2><p class="small muted">${T['when.sub']}</p></div>
  <div class="ovenpick">
    <button type="button" data-act="oven" data-val="-30" aria-label="${T['a11y.earlier']}">−</button>
    <label class="ovenfield">${ICON.bread('var(--accent-text)')}<input type="datetime-local" step="1800" data-key="oven" value="${dt}" aria-label="${T['when.pick']}"><b>${E.fmtDay(ovenDate(st).getTime()).replace(/^.*?, /, '')}, ${st.time}</b></label>
    <button type="button" data-act="oven" data-val="30" aria-label="${T['a11y.later']}">+</button>
  </div>
  ${res.tooSoon ? `<div class="note"><b>${T['wizard.tooSoonTitle']}</b><span>${tx('wizard.tooSoonText', { when: ovenPhrase(res.earliest.getTime()) })}</span><button type="button" class="btn" data-act="earliest">${T['common.takeTime']}</button></div>` : ''}
  ${calendar(res.steps)}
  ${res.tooSoon ? '' : `<p class="small">${tx('when.summary', { when: ovenPhrase(first.at), n: visits })}</p>`}
  ${night ? `<p class="small accent">${night === 1 ? T['when.nightOne'] : tx('when.nightMany', { n: night })}</p>` : res.arranged ? `<p class="small muted">${T['when.arranged']}</p>` : ''}
  <section class="card"><div class="q" id="ageq">${T['wizard.ageQ']}</div><div class="choices three-col" role="group" aria-labelledby="ageq">${Object.entries(E.STARTER_AGE).map(([k, v]) => choice('age', k, v.label)).join('')}</div></section>
  <div class="actionbar"><div class="inner one"><button type="button" class="btn" data-act="makeDraft" ${res.tooSoon ? 'aria-disabled="true"' : ''}>${T['when.plan']}</button></div></div>`;
}

// ---------- plan ----------
function stepRow(s, { locked }) {
  const time = E.fmtTime(s.at);
  if (s.type === 'wait') {
    const text = C.WAIT_TEXT[s.id.replace(/\d+$/, '')] || '';
    return `<div class="row wait"><div class="time">${durLabel(s.until - s.at)}</div>${ICON.hourglass(T['common.alone'])}<div class="body"><div>${s.title}</div><div class="small">${text}</div></div></div>`;
  }
  const t = C.STEP_TEXT[s.type] || {};
  const cls = s.conflict ? 'conflict' : s.type === 'eat' ? 'eat' : '';
  const icon = s.presence ? ICON.house(T['common.house'], s.conflict ? 'var(--warn-fg)' : undefined) : '';
  const conflictLine = s.conflict ? `<div class="detail">${tx('plan.fallsIn', { when: C.CONFLICT_KIND[s.conflict] })}</div>` : '';
  const nudged = s.nudged ? `<div class="detail small">${tx('plan.nudged', { n: Math.abs(s.nudged) })}</div>` : '';
  const isBake = s.type === 'bake';
  const ph = isBake ? C.BAKE_PHOTO[st.method] : C.STEP_PHOTO[s.type];
  const g = C.STEP_GUIDE[s.type];
  const mixing = s.type === 'autolyse'
    ? `${locked ? '' : `<div class="small muted" id="mxq">${T['plan.mixQ']}</div><div class="choices" role="group" aria-labelledby="mxq">${Object.entries(C.MIX).map(([k, v]) => `<button type="button" class="choice" data-act="mix" data-val="${k}" aria-pressed="${st.mx === k}">${v.label}</button>`).join('')}</div>`}<div>${C.MIX[st.mx].text}</div>`
    : '';
  const ratioLine = s.ratio ? `<div class="small muted">${C.ratioExplain(s.ratio)}</div>` : '';
  const methods = isBake
    ? (locked
      ? `<div class="small muted">${tx('plan.bakingIn', { method: E.METHODS[st.method].label })}</div>`
      : `<div class="small muted" id="mq">${T['plan.methodQ']}</div><div class="choices three-col" role="group" aria-labelledby="mq">${Object.entries(E.METHODS).map(([k, v]) => `<button type="button" class="choice" data-act="method" data-val="${k}" aria-pressed="${st.method === k}">${v.label}</button>`).join('')}</div>`)
    : '';
  return `<details class="step" ${isBake ? 'open' : ''}><summary><div class="row ${cls}">
      <div class="time">${time}</div>
      <div class="body"><div class="title">${s.title}</div>${s.detail && !isBake ? `<div class="detail">${s.detail}</div>` : ''}${conflictLine}${nudged}${isBake ? '' : `<span class="whyhint">${T['plan.whyHint']}</span>`}</div>
      ${icon}</div></summary>
    <div class="more">
      ${methods}${mixing}${ratioLine}
      ${isBake && s.detail ? `<div>${s.detail}</div>` : ''}
      ${ph ? photo(ph[0], ph[1]) : ''}
      ${t.why ? `<div><b>${T['plan.why']}</b> ${t.why}</div>` : ''}${t.signs ? `<div><b>${T['plan.signs']}</b> ${t.signs}</div>` : ''}
      ${g ? guideLink(g[0], g[1], g[2]) : ''}
    </div>
  </details>`;
}

function describeAlt(cur, alt) {
  const parts = [];
  if (alt.choice.fridge !== cur.fridge) parts.push(tx('plan.altFridge', { new: E.fmtHours(alt.choice.fridge), old: E.fmtHours(cur.fridge) }));
  if (alt.choice.finalRatio !== cur.finalRatio) parts.push(tx('plan.altRatio', { ratio: E.ratioLabel(alt.choice.finalRatio) }));
  const end = alt.conflicts ? (alt.conflicts === 1 ? T['plan.altOneLeft'] : tx('plan.altManyLeft', { n: alt.conflicts })) : T['plan.altAllGood'];
  return tx('plan.altSentence', { parts: parts.join(T['plan.altAnd']), end });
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
  const summary = tx('plan.summary', { loaves: loavesLabel(st.n), flour: E.FLOURS[st.flour].label, water: st.wl, when: ovenPhrase(oven) });

  let banner = '';
  if (locked) {
    banner = `<div class="info">${C.LOCKED_NOTE}</div>`;
  } else if (res.tooSoon) {
    banner = `<div class="note"><b>${T['plan.tooLateTitle']}</b><span>${tx('plan.tooLateText', { when: ovenPhrase(res.earliest.getTime()) })}</span><button type="button" class="btn" data-act="earliest">${T['common.takeTime']}</button></div>`;
  } else if (res.conflicts.length) {
    const n = res.conflicts.length;
    const head = n === 1 ? T['plan.conflictOne'] : tx('plan.conflictMany', { n });
    banner = res.alternative
      ? `<div class="note"><b>${head}</b><span>${describeAlt(res.choice, res.alternative)}</span><button type="button" class="btn" data-act="applyAlt">${T['plan.applyAlt']}</button></div>`
      : `<div class="note"><b>${head}</b><span>${T['plan.noAlt']}</span><button type="button" class="btn" data-act="editPlan">${T['plan.edit']}</button></div>`;
  }

  const groups = [];
  for (const s of steps) {
    const k = E.dayKey(s.at);
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) { g = { k, label: E.fmtDay(s.at), steps: [] }; groups.push(g); }
    g.steps.push(s);
  }
  const timeline = groups.map((g, gi) => {
    const n = g.steps.filter((s) => s.presence).length;
    return `<details class="day" ${gi === 0 ? 'open' : ''}><summary><span class="daylabel">${g.label}</span><span class="small muted">${n === 1 ? T['plan.stepsOne'] : tx('plan.stepsMany', { n })}</span>${ICON.chevron()}</summary>
      <div class="card list">${g.steps.map((s) => stepRow(s, { locked: !!locked })).join('')}</div></details>`;
  }).join('');

  let tune = '';
  if (!locked) {
    const ratios = E.ratiosFor(st.season);
    tune = `<details class="card tune"><summary><span class="q">${T['plan.tune']}</span>${ICON.chevron()}</summary>
    <div class="small muted">${tx('plan.fridgeRange', { min: E.fmtHours(res.fridgeMin), max: E.fmtHours(res.fridgeMax) })}</div>
    <div class="stepper">
      <button type="button" data-act="fridge" data-val="30" aria-label="${T['a11y.moreFridge']}">+</button>
      <div class="val">${E.fmtHours(res.choice.fridge)}</div>
      <button type="button" data-act="fridge" data-val="-30" aria-label="${T['a11y.lessFridge']}">−</button>
    </div>
    <div class="small muted">${C.FRIDGE_NOTE}</div>
    <div class="small muted" id="rt">${T['plan.ratioQ']}</div>
    <div class="choices" role="group" aria-labelledby="rt">${ratios.map((r) => `<button type="button" class="choice" data-act="ratio" data-val="${r}" aria-pressed="${res.choice.finalRatio === r}">${E.ratioLabel(r)}<span class="sub">${tx('plan.ratioHours', { range: E.RATIO_RANGES[st.season][r] })}</span></button>`).join('')}</div>
  </details>`;
  }

  const other = getActive();
  const main = locked
    ? `<a class="btn" href="#/bake?${q()}">${T['mine.continue']}</a>`
    : `<button type="button" class="btn" data-act="start">${T['plan.start']}</button>`;
  return `${header({ title: T['plan.title'], back: locked ? { href: `#/mine?${locked.q}`, label: T['bakery.title'] } : { href: link('when'), label: T['when.back'] }, season: !locked })}
  <div class="pgrid">
  <div class="p-side">
  <p class="summary">${summary}</p>
  <a class="linkcard" href="${link('recipe')}">${ICON.book('var(--accent)', 20)}<span>${T['plan.recipeLink']}</span><span class="arrow">←</span></a>
  ${banner}
  <div class="legend"><span>${ICON.house()} ${T['common.house']}</span><span>${ICON.hourglass()} ${T['common.alone']}</span></div>
  </div>
  <div class="p-main">${timeline}</div>
  <div class="p-tune">${tune}</div>
  </div>
  ${!locked ? `<p class="small muted center">${other ? `${T['plan.replaceNote']} ` : ''}${T['plan.startNote']}</p>` : ''}
  <div class="actionbar"><div class="inner">
    <button type="button" class="btn outline" data-act="shareMenu" aria-expanded="${showShare}">${T['plan.shareMenu']}</button>
    ${main}
  </div>
  ${showShare ? `<div class="sharemenu">
    <button type="button" class="btn outline" data-act="ics">${ICON.calendar()} ${T['plan.ics']}</button>
    <button type="button" class="btn outline" data-act="share">${ICON.share()} ${T['plan.share']}</button>
  </div>` : ''}</div>`;
}

// ---------- baking mode ----------
function viewBake() {
  // Baking mode always shows the active bake. Opening it without one starts (and locks) the current plan.
  const a = getActive() || startBake();
  const sm = a.summary || {};
  const top = (label) => `<div class="top"><a class="back exit" href="#/mine?${a.q}">${ICON.close()} ${T['bake.exit']}</a><span class="meta">${label}</span></div>`;
  const steps = a.steps.filter((s) => s.presence || s.type === 'eat');
  const i = steps.findIndex((s) => !a.done.includes(s.id));
  if (i === -1) {
    return `<div class="k">${top('')}
      <h1>${T['bake.done']}</h1>
      <p class="detail">${T['bake.doneText']}</p>
      <div class="bottom">
        <a class="ghost center-link" href="${C.whatsappLink(shareUrl(a.q))}" target="_blank" rel="noopener">${T['bake.tellMe']}</a>
        <div class="row2">
          <button type="button" class="ghost" data-act="back">${T['nav.back']}</button>
          <button type="button" class="done" data-act="finishBake">${T['mine.finish']}</button>
        </div>
      </div></div>`;
  }
  const s = steps[i];
  const t = C.STEP_TEXT[s.type] || {};
  const g = C.STEP_GUIDE[s.type];
  const nextStep = steps[i + 1];
  const pct = Math.round((i / steps.length) * 100);
  const late = Math.round((Date.now() - s.at) / E.MIN);
  const timing = late > 10
    ? `<div class="late">${tx('bake.late', { d: durLabel(late * E.MIN, false) })}</div>`
    : late < -15 ? `<div class="late">${tx('bake.early', { time: E.fmtTime(s.at) })}</div>` : '';
  const ph = s.type === 'bake' ? C.BAKE_PHOTO[sm.method || 'pot'] : C.STEP_PHOTO[s.type];
  const mixText = s.type === 'autolyse' ? `<p class="detail">${C.MIX[sm.mx || 'hand'].text}</p>` : '';
  const ratioText = s.ratio ? `<p class="small kmuted">${C.ratioExplain(s.ratio)}</p>` : '';
  const auto = !!load(SPEAK_KEY);
  const speech = 'speechSynthesis' in window
    ? `<div class="speak"><button type="button" class="ghost small" data-act="speak" aria-pressed="${speaking}">${ICON.speaker()} ${speaking ? C.READ_ALOUD.stop : C.READ_ALOUD.on}</button>
       <label class="check kcheck"><input type="checkbox" data-act="autoSpeak" ${auto ? 'checked' : ''}> ${C.READ_ALOUD.auto}</label></div>`
    : '';
  return `<div class="k">${top(tx('common.stepOf', { i: i + 1, n: steps.length }))}
    <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${T['a11y.progress']}"><div style="width:${pct}%"></div></div>
    <div class="meta">${E.fmtDay(s.at)} · ${E.fmtTime(s.at)}</div>
    ${timing}
    <div class="kcols"><div class="kmain">
    <h1>${s.title}</h1>
    ${s.detail ? `<p class="detail">${s.detail}</p>` : ''}
    ${mixText}${ratioText}
    ${s.conflict ? `<p class="conflict">${tx('bake.conflict', { when: C.CONFLICT_KIND[s.conflict] })}</p>` : ''}
    ${speech}
    </div><div class="kside">
    ${ph ? photo(ph[0], ph[1], 'dark') : ''}
    ${t.signs ? `<div class="box"><small>${T['bake.continueWhen']}</small>${t.signs}</div>` : ''}
    <div class="why">
      ${t.why ? `<button type="button" class="whylink" data-act="why" aria-expanded="${showWhy}"><span>${T['bake.whyLink']}</span>${ICON.chevron()}</button>
      ${showWhy ? `<p>${t.why}</p>` : ''}` : ''}
      ${g ? guideLink(g[0], g[1], tx('guideLink.full', { name: g[2].slice(g[2].indexOf(':') + 1).trim() }), true) : ''}
    </div>
    </div></div>
    <div class="bottom">
      ${nextStep ? `<div class="next">${tx('bake.nextStep', { title: nextStep.title, time: E.fmtTime(nextStep.at) })}</div>` : ''}
      <div class="row2">
        <button type="button" class="ghost" data-act="back" ${i === 0 ? 'aria-disabled="true"' : ''}>${T['nav.back']}</button>
        <button type="button" class="done" data-act="next" data-val="${s.id}">${T['nav.next']}</button>
      </div>
    </div></div>`;
}

// ---------- recipe ----------
function recipeTable() {
  const r = E.computeRecipe({ loaves: st.n, flour: st.flour, season: st.season, water: st.wl });
  return `<div class="card list"><table>
    <thead><tr><th scope="col">${T['recipe.thIngredient']}</th><th scope="col">${T['recipe.thPct']}</th><th scope="col" class="num">${T['recipe.thGrams']}</th></tr></thead>
    <tbody>${r.rows.map((x) => `<tr><td>${x.name}</td><td class="muted">${x.pct}</td><td class="num g">${x.grams}</td></tr>`).join('')}</tbody>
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
  const r = E.computeRecipe({ loaves: st.n, flour: st.flour, season: st.season, water: st.wl });
  const ratio = st.r || 1;
  const ff = E.finalFeed(r.levain, ratio);
  const seasonNote = st.season === 'winter'
    ? tx('recipe.winterNote', { pct: Math.round(r.levainPct * 100), range: r.levainRange })
    : tx('recipe.summerNote', { pct: Math.round(r.levainPct * 100), range: r.levainRange });
  return `${header({ title: T['recipe.title'], back: { href: link('plan'), label: T['recipe.back'] }, season: true })}
  <div class="two">
    <section class="card"><div class="q">${T['recipe.loaves']}</div><div class="stepper">
      <button type="button" data-act="loaves" data-val="1" aria-label="${T['a11y.moreLoaves']}">+</button><div class="val">${st.n}</div><button type="button" data-act="loaves" data-val="-1" aria-label="${T['a11y.fewerLoaves']}">−</button>
    </div></section>
    <section class="card"><div class="q" id="rf">${T['recipe.flour']}</div><div class="choices one" role="group" aria-labelledby="rf">${choice('flour', 'strong', T['recipe.strong'])}${choice('flour', 'regular', T['recipe.regular'])}</div></section>
  </div>
  ${waterLevels()}
  ${recipeTable()}
  <p class="small muted pad">${C.MULTIPLY_NOTE}</p>
  <div class="info">${seasonNote}</div>
  <section class="card">
    <div class="q">${tx('recipe.feedTitle', { ratio: E.ratioLabel(ratio) })}</div>
    <div class="feed"><div><b>${ff.starter}</b><span>${T['recipe.feedStarter']}</span></div><div><b>${ff.flour}</b><span>${T['recipe.feedFlour']}</span></div><div><b>${ff.water}</b><span>${T['recipe.feedWater']}</span></div></div>
    <p class="small">${tx('recipe.feedSplit', { starter: ff.starter, flour: ff.flour, water: ff.water, total: ff.total, levain: r.levain, reserve: E.RESERVE })}</p>
    <p class="small muted">${C.ratioExplain(ratio)}</p>
  </section>
  ${photo('water-compare', T['photo.waterCompare'])}
  ${guideLink('percent', '', T['recipe.linkPercent'])}`;
}

// ---------- guides ----------
const guideTitle = (r) => (C.GUIDES.find((g) => g.route === r) || {}).title || '';
const guideHeader = (r) => header({ title: guideTitle(r), back: { href: link('guides'), label: T['guides.back'] } });

function viewGuides() {
  return `${header({ title: T['guides.title'] })}
  <p class="muted">${T['guides.intro']}</p>
  <div class="card list">${C.GUIDES.map((g) => g.route
    ? `<a class="row guide" href="${link(g.route)}"><span class="gicon">${ICON.book('var(--accent)', 20)}</span><span class="body"><span class="title">${g.title}</span><span class="detail">${g.sub}</span></span><span class="arrow">←</span></a>`
    : `<div class="row guide soon"><span class="gicon">${ICON.book('var(--muted)', 20)}</span><span class="body"><span class="title">${g.title}</span><span class="detail">${g.sub}</span></span></div>`).join('')}</div>
  ${installCard()}
  ${whatsappCard()}`;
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
  <div class="card list">${C.EQUIPMENT.map((it) => `<div class="row item">${photo(it.key, it.name, 'thumb')}<div class="body"><div class="title">${it.name}</div>${it.size ? `<div class="size">${tx('equipment.size', { size: it.size })}</div>` : ''}<div class="detail">${it.why}</div><div class="small accent">${tx('equipment.alt', { alt: it.alt })}</div></div></div>`).join('')}</div>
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
    ${tq.id === 'bake' ? `<p class="small muted">${E.bakeDetail(st.method, 1)}</p>` : ''}
  </section>`).join('')}`;
}

function viewWater() {
  return `${guideHeader('water')}
  <p>${C.WATER_GUIDE_INTRO}</p>
  <div class="card list">${E.WATER_LEVELS.map((v) => `<div class="row"><div class="time">${v}%</div><div class="body"><div class="title">${C.WATER_TEXT[v].name}</div><div class="detail">${C.WATER_TEXT[v].tip}</div></div></div>`).join('')}</div>
  ${photo('water-compare', T['photo.waterCompare'])}
  <a class="btn outline" href="${link('recipe')}">${T['waterGuide.button']}</a>`;
}

function viewSeasons() {
  const rows = [
    ...[1, 2, 3, 4, 5].map((i) => [T[`seasons.row${i}`], T[`seasons.row${i}.winter`], T[`seasons.row${i}.summer`]]),
  ];
  return `${header({ title: guideTitle('seasons'), back: { href: link('guides'), label: T['guides.back'] }, season: true })}
  <p>${C.SEASONS_GUIDE_INTRO}</p>
  <div class="card list"><table>
    <thead><tr><th scope="col"></th><th scope="col">${T['table.winter']}</th><th scope="col">${T['table.summer']}</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody>
  </table></div>
  <h2>${T['seasons.ratiosTitle']}</h2>
  ${ratioTable()}`;
}

function viewWelcome() {
  return `${header({ title: T['welcome.title'], badge: true, })}
  <p class="lead">${T['welcome.lead']}</p>
  ${photo('welcome', T['welcome.photo'])}
  <p>${T['welcome.intro']}</p>
  <h2>${T['welcome.howTitle']}</h2>
  <ol class="card list howsteps">${C.WELCOME_HOW.map((x, i) => `<li class="row"><span class="num" aria-hidden="true">${i + 1}</span><span class="body">${x}</span></li>`).join('')}</ol>
  <h2>${T['welcome.principlesTitle']}</h2>
  ${C.PRINCIPLES.map(([h, p]) => `<section class="card"><div class="q">${h}</div><p>${p}</p></section>`).join('')}
  <a class="btn" href="${link('newbake')}">${T['welcome.hasStarter']}</a>
  <a class="btn outline" href="${link('starter')}">${T['welcome.noStarter']}</a>
  ${installCard()}
  ${whatsappCard()}
  <p class="small muted center">${C.FIRST_VERSION_NOTE}</p>
  <p class="version">${tx('app.version', { v: APP_VERSION })}</p>`;
}

function viewHow() {
  return `${guideHeader('how')}
  ${C.HOW_GUIDE.map(([h, p]) => `<section class="card"><div class="q">${h}</div><p>${p}</p></section>`).join('')}
  <div class="legend"><span>${ICON.house()} ${T['common.house']}</span><span>${ICON.hourglass()} ${T['common.alone']}</span></div>`;
}

function ratioTable() {
  const all = [1, 2, 4, 8, 12];
  return `<div class="card list"><table>
    <thead><tr><th scope="col">${T['table.ratio']}</th><th scope="col">${T['table.winter']}</th><th scope="col">${T['table.summer']}</th></tr></thead>
    <tbody>${all.map((r) => `<tr><td>${E.ratioLabel(r)}</td><td>${E.RATIO_RANGES.winter[r] ? tx('table.hours', { range: E.RATIO_RANGES.winter[r] }) : T['table.notRecommended']}</td><td>${tx('table.hours', { range: E.RATIO_RANGES.summer[r] })}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function viewPage(r, html) {
  const filled = html
    .replace(/<h1>.*?<\/h1>/, '')
    .replace('<div data-slot="recipe-table"></div>', recipeTable())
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
  const bake = route === 'bake';
  document.body.dataset.season = st.season;
  document.body.dataset.route = route;
  document.body.classList.toggle('kitchen', bake);
  document.body.classList.toggle('has-actions', ['newbake', 'when', 'plan'].includes(route));
  document.body.classList.toggle('no-ph', !C.SHOW_PLACEHOLDERS);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = bake ? '#3E3430' : st.season === 'winter' ? '#F2ECE6' : '#F8E9DD';
  let html;
  switch (route) {
    case 'welcome': html = viewWelcome(); store(WELCOME_KEY, true); break;
    case 'mine': html = viewMine(); break;
    case 'past': html = viewPast(); break;
    case 'newbake': html = viewNewBake(); break;
    case 'when': html = viewWhen(); break;
    case 'plan': html = viewPlan(); break;
    case 'bake': html = viewBake(); break;
    case 'recipe': html = viewRecipe(); break;
    case 'guides': html = viewGuides(); break;
    case 'equipment': html = viewEquipment(); break;
    case 'glossary': html = viewGlossary(); break;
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
  const fix = (x) => x.replace(/(\d[\d.,]*)–(\d[\d.,]*%?)/g, '⁦$1–$2⁩');
  app.innerHTML = fix(html);
  const tabs = document.getElementById('tabbar');
  tabs.innerHTML = bake ? '' : tabbar();
  tabs.hidden = bake;
  const title = TITLES[route] || guideTitle(route);
  document.title = title ? `${title} · ${T['app.name']}` : T['app.name'];
  if (prevRoute !== undefined && prevRoute !== route) {
    const target = sec && document.getElementById(`sec-${sec}`);
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  } else if (fk) { const el = app.querySelector(fk); if (el) el.focus({ preventScroll: true }); }
  if (bake) requestWakeLock(); else releaseWakeLock();
}

async function requestWakeLock() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { /* not supported */ }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { if (route === 'bake') requestWakeLock(); render(); }
});

// ---------- read aloud (baking mode) ----------
function currentStepText() {
  const a = getActive();
  if (!a) return '';
  const steps = a.steps.filter((x) => x.presence || x.type === 'eat');
  const s = steps.find((x) => !a.done.includes(x.id));
  if (!s) return T['bake.readDone'];
  const t = C.STEP_TEXT[s.type] || {};
  const mix = s.type === 'autolyse' ? C.MIX[(a.summary || {}).mx || 'hand'].text : '';
  return [s.title, s.detail, mix, t.signs ? tx('bake.readSigns', { signs: t.signs }) : ''].filter(Boolean).join('. ');
}

function speakStep() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(currentStepText());
  u.lang = 'he-IL';
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('he'));
  if (voice) u.voice = voice;
  u.rate = 0.95;
  u.onend = () => { speaking = false; if (route === 'bake') render(); };
  u.onerror = u.onend;
  speaking = true;
  window.speechSynthesis.speak(u);
  render();
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (speaking) { speaking = false; }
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

app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const val = b.dataset.val;
  if (act !== 'cancelBake') confirmCancel = false;
  if (act !== 'shareMenu' && act !== 'ics' && act !== 'share') showShare = false;
  switch (act) {
    case 'seasonToggle': update({ season: st.season === 'winter' ? 'summer' : 'winter' }, { keepTuning: true }); break;
    case 'set': {
      const key = b.dataset.key;
      update({ [key]: key === 'n' ? Number(val) : val });
      break;
    }
    case 'loaves': update({ n: Math.min(4, Math.max(1, st.n + Number(val))) }, { keepTuning: true }); break;
    case 'method': update({ method: val }, { keepTuning: true }); break;
    case 'water':
      if (b.getAttribute('aria-disabled') === 'true') { toast(T['toast.regularMax']); break; }
      update({ wl: Number(val) }, { keepTuning: true });
      break;
    case 'editPlan': location.hash = `#/when?${q()}`; break;
    case 'oven': {
      const t = new Date(ovenDate(st).getTime() + Number(val) * E.MIN);
      update({ day: isoDay(t), time: `${pad(t.getHours())}:${pad(t.getMinutes())}` });
      break;
    }
    case 'makeDraft':
      if (b.getAttribute('aria-disabled') === 'true') break;
      S.setDraft(q()); S.clearJustDone(); go('mine');
      break;
    case 'again': {
      const en = S.getEntry(val);
      if (en) Object.assign(st, { n: en.n || st.n, flour: en.flour || st.flour, wl: en.nextWl || en.wl || st.wl, method: en.method || st.method, mx: en.mx || st.mx, fr: null, r: null });
      if (ovenDate(st) < new Date(Date.now() + E.HOUR)) Object.assign(st, suggested(st));
      save(); go('newbake');
      break;
    }
    case 'rate': {
      const en = S.getJustDone();
      if (en) { S.updateEntry(en.id, { rating: en.rating === val ? null : val }); render(); }
      break;
    }
    case 'tag': {
      const en = S.getJustDone();
      if (en) { const tags = en.tags || []; S.updateEntry(en.id, { tags: tags.includes(val) ? tags.filter((x) => x !== val) : [...tags, val] }); render(); }
      break;
    }
    case 'closeDone': S.clearJustDone(); render(); break;
    case 'goBack':
      if (navStack.length > 1) { e.preventDefault(); history.back(); }
      break;
    case 'mix': update({ mx: val }, { keepTuning: true }); break;
    case 'speak': if (speaking) stopSpeaking(); else speakStep(); break;
    case 'autoSpeak': store(SPEAK_KEY, !load(SPEAK_KEY)); render(); if (load(SPEAK_KEY)) speakStep(); break;
    case 'fridge': {
      const cur = computePlan().choice.fridge;
      update({ fr: Math.max(E.FRIDGE_MIN, Math.min(E.fridgeMax(), cur + Number(val))) }, { keepTuning: true });
      break;
    }
    case 'ratio': update({ r: Number(val) }, { keepTuning: true }); break;
    case 'applyAlt':
      if (lastAlt) { update({ fr: lastAlt.choice.fridge, r: lastAlt.choice.finalRatio }, { keepTuning: true }); toast(T['toast.updated']); }
      break;
    case 'earliest':
      if (lastEarliest) update({ day: isoDay(lastEarliest), time: `${pad(lastEarliest.getHours())}:${pad(lastEarliest.getMinutes())}` });
      break;
    case 'start': startBake(); go('bake'); break;
    case 'next': {
      const a = getActive();
      if (a && !a.done.includes(val)) { a.done.push(val); setActive(a); }
      showWhy = false; stopSpeaking(); render(); window.scrollTo(0, 0);
      if (load(SPEAK_KEY)) speakStep();
      break;
    }
    case 'back': {
      if (b.getAttribute('aria-disabled') === 'true') break;
      const a = getActive();
      if (a && a.done.length) { a.done.pop(); setActive(a); }
      showWhy = false; stopSpeaking(); render(); window.scrollTo(0, 0);
      if (load(SPEAK_KEY)) speakStep();
      break;
    }
    case 'why': showWhy = !showWhy; render(); break;
    case 'nextWater': {
      const en = S.getJustDone();
      if (en) S.updateEntry(en.id, { nextWl: Number(val) });
      update({ wl: Number(val) }, { keepTuning: true }); toast(tx('toast.nextWater', { n: val }));
      break;
    }
    case 'finishBake': {
      const a = getActive();
      if (a) archive(a);
      setActive(null); stopSpeaking(); toast(T['toast.finished']); go('mine');
      break;
    }
    case 'cancelBake':
      if (!confirmCancel) { confirmCancel = true; render(); break; }
      confirmCancel = false; setActive(null); toast(T['toast.cancelled']); render();
      break;
    case 'install':
      if (installPrompt) { installPrompt.prompt(); try { await installPrompt.userChoice; } catch (err) { /* ignore */ } installPrompt = null; render(); }
      break;
    case 'installHelp': showInstallHelp = !showInstallHelp; render(); break;
    case 'installDismiss': store(INSTALL_KEY, true); render(); break;
    case 'shareMenu': showShare = !showShare; render(); break;
    case 'ics': {
      const locked = route === 'mine' ? getActive() : isLocked();
      const steps = locked ? locked.steps : computePlan().steps;
      const ics = buildIcs(steps, { url: shareUrl(locked ? locked.q : q()), why: C.STEP_TEXT });
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sourdough-plan.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast(T['toast.calendar']);
      break;
    }
    case 'share': {
      const a = route === 'mine' ? getActive() : null;
      const url = shareUrl(a ? a.q : q());
      const text = tx('share.text', { when: ovenPhrase(a && a.summary ? a.summary.oven : ovenDate(st).getTime()) });
      if (navigator.share) navigator.share({ title: T['app.name'], text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast(T['toast.copied']), () => toast(T['toast.copyFailed']));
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
app.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.note) return;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => S.updateEntry(el.dataset.note, { note: el.value.trim() }), 400);
});

// The status screen counts down: redraw it every minute while a bake is on.
setInterval(() => { if (route === 'mine' && getActive() && document.visibilityState === 'visible') render(); }, 60 * 1000);

// Our own record of visited screens, so "→ back" links go one step back when they can.
const navStack = [location.hash.split('?')[0] + (readRoute().step ? `:${readRoute().step}` : '')];
window.addEventListener('hashchange', () => {
  const prev = route;
  const r = readRoute();
  const key = location.hash.split('?')[0] + (r.step ? `:${r.step}` : '');
  if (navStack.length > 1 && navStack[navStack.length - 2] === key) navStack.pop(); else navStack.push(key);
  if (r.route !== 'bake') stopSpeaking();
  route = r.route;
  sec = r.sec;
  if (r.qs) st = fromQuery(r.qs, st);
  showShare = false;
  save();
  render(prev);
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (route === 'welcome' || route === 'mine' || route === 'guides') render();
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
