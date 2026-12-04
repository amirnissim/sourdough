// What the site keeps on the phone: the plan being prepared, the bake in progress (in app.js),
// previous bakes, and their photos. Nothing leaves the phone.

const DRAFT_KEY = 'sourdough:draft';
const HISTORY_KEY = 'sourdough:history';
const JUST_DONE_KEY = 'sourdough:just-done';
const HISTORY_MAX = 60;

export function load(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
export function store(key, val) {
  try { if (val == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full or off */ }
}

// ---------- the plan being prepared (approved recipe + chosen time, not started yet) ----------
export function getDraft() {
  const d = load(DRAFT_KEY);
  return d && d.q ? d : null;
}
export function setDraft(q) { store(DRAFT_KEY, q ? { q, savedAt: Date.now() } : null); }

// ---------- previous bakes ----------
export function getHistory() {
  const h = load(HISTORY_KEY);
  return Array.isArray(h) ? h : [];
}
function saveHistory(h) { store(HISTORY_KEY, h.slice(0, HISTORY_MAX)); }

export function addToHistory(entry) {
  const h = getHistory().filter((x) => x.id !== entry.id);
  h.unshift(entry);
  saveHistory(h);
  store(JUST_DONE_KEY, entry.id);
  return entry;
}

export function getEntry(id) { return getHistory().find((x) => x.id === id) || null; }

export function updateEntry(id, changes) {
  const h = getHistory();
  const e = h.find((x) => x.id === id);
  if (!e) return null;
  Object.assign(e, changes);
  saveHistory(h);
  return e;
}

// The bake just finished stays on the status screen until a new one starts.
export function getJustDone() { const id = load(JUST_DONE_KEY); return id ? getEntry(id) : null; }
export function clearJustDone() { store(JUST_DONE_KEY, null); }

// ---------- photos: IndexedDB, one small JPEG per bake ----------
const DB = 'sourdough';
const PHOTOS = 'photos';
let dbp = null;
function db() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('no indexedDB'));
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(PHOTOS);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  return dbp;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(PHOTOS, mode);
    const req = fn(t.objectStore(PHOTOS));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
  }));
}

// Shrinks a camera photo to at most `max` pixels on its long side.
export async function shrinkPhoto(file, max = 1200, quality = 0.82) {
  const bmp = await (window.createImageBitmap
    ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file))
    : new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = URL.createObjectURL(file); }));
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', quality));
}

const urls = new Map();
export async function savePhoto(id, file) {
  const blob = await shrinkPhoto(file);
  await tx('readwrite', (s) => s.put(blob, id));
  if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
  urls.set(id, URL.createObjectURL(blob));
  updateEntry(id, { photo: true });
  return urls.get(id);
}

// Removes a past bake, its photo, and the "just done" mark if it was that bake.
export function deleteEntry(id) {
  saveHistory(getHistory().filter((x) => x.id !== id));
  if (load(JUST_DONE_KEY) === id) clearJustDone();
  if (urls.get(id)) URL.revokeObjectURL(urls.get(id));
  urls.delete(id);
  return tx('readwrite', (s) => s.delete(id)).catch(() => {});
}

// Ready-made address for a saved photo, or null. Loads it in the background the first time.
export function photoUrl(id, onReady) {
  if (urls.has(id)) return urls.get(id);
  urls.set(id, null); // looked up once; filled in when found
  tx('readonly', (s) => s.get(id)).then((blob) => {
    if (blob) { urls.set(id, URL.createObjectURL(blob)); if (onReady) onReady(); }
  }).catch(() => {});
  return null;
}
