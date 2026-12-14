// Builds an .ics calendar file with one event (and a reminder) per hands-on step; each event links to the bake.
import { MIN } from './engine.js';
import { t as tx } from './texts.js';

function stamp(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

// Lines longer than 75 bytes must be folded (UTF-8 aware, Hebrew is 2 bytes a letter).
function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(steps, { url = '', why = {} } = {}) {
  const now = stamp(Date.now());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sourdough.amirnissim.com//he', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  steps.filter((s) => s.presence || s.type === 'eat').forEach((s, i) => {
    const desc = [s.detail, why[s.type]?.why, url ? tx('ics.plan', { url }) : ''].filter(Boolean).join('\n\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${s.id}-${s.at}-${i}@sourdough.amirnissim.com`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(s.at)}`,
      `DTEND:${stamp(s.at + Math.max(s.dur || 10, 10) * MIN)}`,
      fold(`SUMMARY:${esc(tx('ics.title', { title: s.title }))}`),
      fold(`DESCRIPTION:${esc(desc)}`),
      ...(url ? [fold(`URL:${url}`)] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', fold(`DESCRIPTION:${esc(s.title)}`), 'TRIGGER:-PT5M', 'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
