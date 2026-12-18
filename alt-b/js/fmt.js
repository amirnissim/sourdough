// Hebrew dates, times and durations, per docs/style.md section 6.
import { MIN, H } from './plan.js';

export const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const pad = (n) => String(n).padStart(2, '0');

export function hm(t) {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dayDiff(t, now) {
  const a = new Date(t); a.setHours(0, 0, 0, 0);
  const b = new Date(now); b.setHours(0, 0, 0, 0);
  return Math.round((a - b) / (24 * H));
}

// "היום", "מחר", "יום שלישי", "שבת"; a date when more than six days away.
export function day(t, now) {
  const diff = dayDiff(t, now);
  const d = new Date(t);
  if (diff === 0) return 'היום';
  if (diff === 1) return 'מחר';
  if (diff === -1) return 'אתמול';
  const name = d.getDay() === 6 ? 'שבת' : `יום ${DAYS[d.getDay()]}`;
  if (diff > 1 && diff < 7) return name;
  return `${name} ${d.getDate()}.${d.getMonth() + 1}`;
}

export const when = (t, now) => `${day(t, now)} ${hm(t)}`;

// "40 דקות", "שעה", "שעתיים", "3 שעות ו־20 דקות"
export function dur(ms) {
  const total = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(total / 60);
  const m = total % 60;
  const hs = h === 0 ? '' : h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`;
  const ms_ = m === 0 ? '' : m === 1 ? 'דקה' : `${m} דקות`;
  if (hs && ms_) return `${hs} ו־${ms_}`;
  return hs || ms_ || '0 דקות';
}

// "בעוד 40 דקות", "עכשיו"
export function until(t, now) {
  if (t - now < MIN) return 'עכשיו';
  return `בעוד ${dur(roundTo(t - now, t - now > 3 * H ? 30 * MIN : 5 * MIN))}`;
}

const roundTo = (ms, step) => Math.max(step, Math.round(ms / step) * step);

// Hours as a short number with a fraction word: 13 → "13 שעות", 13.5 → "13 וחצי שעות" is awkward, so use dur().
export const hours = (ms) => dur(Math.round(ms / (30 * MIN)) * 30 * MIN);
