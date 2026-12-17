// Everything is kept in this browser only (localStorage). No account, no server.
const KEY = 'coach-a.v1';

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1) return s;
  } catch { /* fall through to a fresh state */ }
  return fresh();
}
export const fresh = () => ({ v: 1, profile: null, bakes: [], starter: null, sample: false, clock: 0 });
export function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
export function clear() { localStorage.removeItem(KEY); }
