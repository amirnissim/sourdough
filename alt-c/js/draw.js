// SVG drawings: the jar, the rise chart, and the picture choices. Strings, so they render anywhere.
import { HOUR } from './model.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const fmtTime = (t) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// The jar. Heights in cm; the jar is 14 cm tall inside.
export const JAR = { top: 24, bottom: 304, cm: 14, x0: 62, x1: 158 };
export const yOfCm = (cm) => JAR.bottom - (cm / JAR.cm) * (JAR.bottom - JAR.top);
export const cmOfY = (y) => Math.max(0, Math.min(JAR.cm, ((JAR.bottom - y) / (JAR.bottom - JAR.top)) * JAR.cm));

export function jar({ h0, h, targetPct, sim, marker, label, ghost, phase = 'bulk' }) {
  const { x0, x1, top, bottom } = JAR;
  const ticks = [];
  for (let c = 0; c <= JAR.cm; c++) {
    const y = yOfCm(c);
    const big = c % 2 === 0;
    ticks.push(`<line x1="${x0 - (big ? 16 : 9)}" x2="${x0 - 2}" y1="${y}" y2="${y}" class="tick"/>`);
    if (big && c > 0) ticks.push(`<text x="${x0 - 20}" y="${y + 4}" class="tick-l" text-anchor="end">${c}</text>`);
  }
  const fillTo = sim != null ? sim : h;
  const yf = yOfCm(fillTo);
  const dome = Math.min(10, (bottom - yf) * 0.08);
  const dough = fillTo > 0
    ? `<path class="dough${phase === 'starter' ? ' starter' : ''}${sim != null ? ' sim' : ''}" d="M${x0 + 3},${bottom - 2} L${x0 + 3},${yf + dome} Q${(x0 + x1) / 2},${yf - dome} ${x1 - 3},${yf + dome} L${x1 - 3},${bottom - 2} Z"/>
       ${bubbles(x0, x1, yf + dome + 6, bottom - 6, fillTo)}`
    : '';
  const yb = yOfCm(h0);
  const band = `<line x1="${x0 - 4}" x2="${x1 + 4}" y1="${yb}" y2="${yb}" class="band"/><text x="${x1 + 10}" y="${yb + 4}" class="band-l">0%</text>`;
  let tgt = '';
  if (targetPct != null) {
    const yt = yOfCm(h0 * (1 + targetPct / 100));
    tgt = `<line x1="${x0 - 6}" x2="${x1 + 6}" y1="${yt}" y2="${yt}" class="tline"/><text x="${x1 + 10}" y="${yt + 4}" class="t-l">${targetPct}%</text>`;
  }
  let gh = '';
  if (ghost != null && ghost > h0) {
    const yg = yOfCm(ghost);
    gh = `<line x1="${x0 + 4}" x2="${x1 - 4}" y1="${yg}" y2="${yg}" class="ghost"/>`;
  }
  let mk = '';
  if (marker != null) {
    const ym = yOfCm(marker);
    mk = `<g class="marker"><line x1="${x0 - 8}" x2="${x1 + 8}" y1="${ym}" y2="${ym}"/><rect x="${x1 + 8}" y="${ym - 13}" width="34" height="26" rx="13"/><path d="M${x1 + 19},${ym - 3} l6,-6 l6,6 M${x1 + 19},${ym + 3} l6,6 l6,-6" class="grip"/></g>`;
  }
  return `<svg viewBox="0 0 210 320" class="jar-svg" direction="ltr" role="img" aria-label="${esc(label || '')}">
    <defs><clipPath id="jarclip"><rect x="${x0}" y="${top}" width="${x1 - x0}" height="${bottom - top}" rx="10"/></clipPath></defs>
    <rect x="${x0}" y="${top - 10}" width="${x1 - x0}" height="${bottom - top + 10}" rx="12" class="glass"/>
    <g clip-path="url(#jarclip)">${dough}</g>
    <rect x="${x0 - 3}" y="${top - 16}" width="${x1 - x0 + 6}" height="10" rx="3" class="rim"/>
    ${ticks.join('')}${band}${gh}${tgt}${mk}
  </svg>`;
}

function bubbles(x0, x1, y0, y1, seed) {
  if (y1 - y0 < 12) return '';
  let s = Math.floor(seed * 1000) % 997 || 7;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const out = [];
  const n = Math.min(26, Math.floor((y1 - y0) / 7));
  for (let i = 0; i < n; i++) {
    const x = x0 + 10 + rnd() * (x1 - x0 - 20);
    const y = y0 + rnd() * (y1 - y0);
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2 + rnd() * 2.6).toFixed(1)}" class="bubble"/>`);
  }
  return out.join('');
}

// The rise chart. Time runs left to right (a chart convention kept in RTL, like a thermometer's log).
export function chart({ start, pts, pred, now, target, labels, narrow }) {
  // On a phone the chart is drawn narrower, so its labels stay readable when scaled down.
  const W = narrow ? 360 : 640, H = narrow ? 230 : 260, L = 38, R = 12, Tp = 18, B = 28;
  const end = Math.max(pred.late + 0.4 * HOUR, now + 0.5 * HOUR, start + 4 * HOUR);
  const maxY = Math.max(target * 1.3, ...pts.map((p) => p.rise + 10), 40);
  const x = (t) => L + ((t - start) / (end - start)) * (W - L - R);
  const y = (r) => H - B - (r / maxY) * (H - B - Tp);
  const g = [];
  // Hour grid
  const span = (end - start) / HOUR;
  const stepH = narrow ? (span > 10 ? 3 : 2) : span > 12 ? 2 : 1;
  const first = new Date(start);
  first.setMinutes(0, 0, 0);
  for (let t = first.getTime() + HOUR; t < end; t += HOUR) {
    const hr = new Date(t).getHours();
    if (hr % stepH) continue;
    g.push(`<line x1="${x(t)}" x2="${x(t)}" y1="${Tp}" y2="${H - B}" class="grid"/><text x="${x(t)}" y="${H - 10}" class="ax" text-anchor="middle">${fmtTime(t)}</text>`);
  }
  for (let r = 0; r <= maxY; r += maxY > 100 ? 50 : 25) {
    g.push(`<line x1="${L}" x2="${W - R}" y1="${y(r)}" y2="${y(r)}" class="grid"/><text x="${L - 6}" y="${y(r) + 4}" class="ax" text-anchor="end">${r}%</text>`);
  }
  // Ready band
  const bx0 = x(pred.early), bx1 = x(pred.late);
  g.push(`<rect x="${bx0}" y="${Tp}" width="${Math.max(2, bx1 - bx0)}" height="${H - B - Tp}" class="cband"/>`);
  // Target
  g.push(`<line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" class="ctarget"/><text x="${W - R - 4}" y="${y(target) - 6}" class="ctarget-l" text-anchor="end">${esc(labels.target)} ${target}%</text>`);
  // Forecast line from the lag to the late edge
  const t0 = start + pred.lag * HOUR;
  const tEnd = Math.max(pred.eta, now) + 0.3 * HOUR;
  g.push(`<path d="M${x(t0)},${y(0)} L${x(tEnd)},${y(pred.expectedAt(tEnd))}" class="cfit"/>`);
  // Now
  g.push(`<line x1="${x(now)}" x2="${x(now)}" y1="${Tp - 6}" y2="${H - B}" class="cnow"/><text x="${x(now)}" y="${Tp - 8 < 8 ? 10 : Tp - 8}" class="cnow-l" text-anchor="middle">${esc(labels.now)}</text>`);
  // Points
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.at).toFixed(1)},${y(p.rise).toFixed(1)}`).join(' ');
  if (pts.length > 1) g.push(`<path d="${line}" class="cline"/>`);
  pts.forEach((p) => g.push(`<circle cx="${x(p.at)}" cy="${y(p.rise)}" r="5" class="cpt"><title>${fmtTime(p.at)} · ${p.rise}%</title></circle>`));
  return `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" direction="ltr" role="img" aria-label="${esc(labels.aria)}">${g.join('')}</svg>`;
}

// Poke test pictures: a cross-section of the dough surface with the dent left by a finger.
export function pokeIcon(kind) {
  const depth = { fast: 2, slow: 12, none: 26 }[kind];
  const w = { fast: 10, slow: 16, none: 20 }[kind];
  return `<svg viewBox="0 0 120 70" class="pick-svg" aria-hidden="true">
    <path d="M4,66 L4,30 Q30,22 60,24 Q90,22 116,30 L116,66 Z" class="dough"/>
    <path d="M${60 - w},24 Q60,${24 + depth * 2} ${60 + w},24" class="dent"/>
    ${kind === 'fast' ? '<path d="M60,6 L60,16 M55,11 L60,16 L65,11" class="arrow up"/>' : ''}
    ${kind === 'slow' ? '<path d="M60,4 L60,12" class="arrow"/>' : ''}
  </svg>`;
}

// Crumb pictures: a slice, by result.
export function crumbIcon(kind) {
  if (kind === 'under') {
    return `<svg viewBox="0 0 120 80" class="pick-svg" aria-hidden="true">
      <path d="M10,74 L10,40 Q10,8 60,8 Q110,8 110,40 L110,74 Z" class="crust"/>
      <path d="M16,70 L16,42 Q16,14 60,14 Q104,14 104,42 L104,70 Z" class="crumb"/>
      <ellipse cx="45" cy="26" rx="11" ry="6" class="hole"/><ellipse cx="74" cy="24" rx="9" ry="5" class="hole"/>
      <circle cx="40" cy="52" r="1.4" class="hole"/><circle cx="62" cy="58" r="1.2" class="hole"/><circle cx="80" cy="50" r="1.3" class="hole"/>
    </svg>`;
  }
  if (kind === 'good') {
    const holes = [[34, 32, 4], [52, 26, 5], [72, 30, 4], [86, 44, 4], [44, 46, 5], [64, 48, 4], [30, 58, 3], [56, 62, 4], [80, 60, 3], [70, 40, 3]];
    return `<svg viewBox="0 0 120 80" class="pick-svg" aria-hidden="true">
      <path d="M8,74 L8,42 Q8,6 60,6 Q112,6 112,42 L112,74 Z" class="crust"/>
      <path d="M14,70 L14,44 Q14,12 60,12 Q106,12 106,44 L106,70 Z" class="crumb"/>
      ${holes.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" class="hole"/>`).join('')}
    </svg>`;
  }
  const holes = [[30, 56], [44, 60], [58, 55], [72, 61], [86, 57], [38, 66], [66, 67], [92, 65]];
  return `<svg viewBox="0 0 120 80" class="pick-svg" aria-hidden="true">
    <path d="M4,74 L4,56 Q4,40 60,40 Q116,40 116,56 L116,74 Z" class="crust"/>
    <path d="M9,70 L9,58 Q9,46 60,46 Q111,46 111,58 L111,70 Z" class="crumb"/>
    ${holes.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="1.3" class="hole"/>`).join('')}
  </svg>`;
}
