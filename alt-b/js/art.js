// Drawn illustrations for the checkpoints (SVG strings). They stand in for real photos and are labelled "איור".
const CRUST = '#8B5A2B';
const CRUMB = '#F4E6CB';
const DOUGH = '#EFDDBF';
const LINE = '#6B4A2E';
const GLASS = '#9FB3BC';

const svg = (body, vb = '0 0 120 90') =>
  `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;

// Deterministic pseudo-random, so drawings don't change between renders.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function bubbles(seed, n, x0, x1, y0, y1, rmin, rmax, fill = '#fff', stroke = LINE) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const cx = x0 + r() * (x1 - x0);
    const cy = y0 + r() * (y1 - y0);
    const rad = rmin + r() * (rmax - rmin);
    out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width=".6" opacity=".85"/>`;
  }
  return out;
}

function jar(state) {
  // Jar from x 38–82, bottom y 84. The band marks the level after feeding (y 62).
  const level = { none: 64, flat: 60, peak: 30, fallen: 46 }[state] ?? 60;
  const dome = state === 'peak' ? `<path d="M40 ${level} Q60 ${level - 9} 80 ${level}" fill="${DOUGH}" stroke="${LINE}" stroke-width="1"/>` : '';
  const streak = state === 'fallen' ? `<path d="M40 30 Q50 33 60 29 T80 31" fill="none" stroke="${LINE}" stroke-width=".8" stroke-dasharray="2 2"/>` : '';
  const nb = { none: 0, flat: 5, peak: 22, fallen: 10 }[state] ?? 5;
  return svg(`
    <rect x="36" y="10" width="48" height="76" rx="8" fill="#FBFDFE" stroke="${GLASS}" stroke-width="2"/>
    <rect x="38" y="${level}" width="44" height="${84 - level}" rx="5" fill="${DOUGH}"/>
    ${dome}${streak}
    ${bubbles(state.length * 7, nb, 42, 78, level + 4, 80, 0.8, state === 'peak' ? 2.4 : 1.6)}
    <rect x="34" y="61" width="52" height="3" rx="1.5" fill="#C9653A"/>
    <rect x="40" y="6" width="40" height="6" rx="2" fill="${GLASS}"/>
  `);
}

function bowl(pct) {
  // A straight-sided container, side view. Start level y 66, height grows with the rise.
  const start = 66;
  const top = start - (pct / 100) * 34;
  return svg(`
    <path d="M22 18 V82 Q22 86 26 86 H94 Q98 86 98 82 V18" fill="#FBFDFE" stroke="${GLASS}" stroke-width="2"/>
    <path d="M24 ${top + 4} Q60 ${top - 6} 96 ${top + 4} V82 Q96 84 94 84 H26 Q24 84 24 82 Z" fill="${DOUGH}" stroke="${LINE}" stroke-width="1"/>
    ${bubbles(pct + 3, Math.round(pct / 6) + 2, 28, 92, top + 6, 80, 0.8, 2.2)}
    <line x1="14" y1="${start}" x2="106" y2="${start}" stroke="#C9653A" stroke-width="1.4" stroke-dasharray="4 3"/>
  `);
}

function poke(state) {
  const depth = { fast: 1, slow: 6, stays: 12 }[state] ?? 6;
  const finger = state === 'fast' ? '' : '';
  return svg(`
    <path d="M8 60 Q60 ${30} 112 60 V84 H8 Z" fill="${DOUGH}" stroke="${LINE}" stroke-width="1"/>
    <path d="M48 ${44 - 0} Q60 ${44 + depth * 1.6} 72 44" fill="#E4CDA6" stroke="${LINE}" stroke-width="1"/>
    <path d="M54 6 Q54 0 60 0 Q66 0 66 6 V${30 - (state === 'fast' ? 6 : 0)} Q60 ${34 - (state === 'fast' ? 6 : 0)} 54 ${30 - (state === 'fast' ? 6 : 0)} Z" fill="#F3D2B8" stroke="${LINE}" stroke-width="1" opacity=".55"/>
    ${finger}
    ${bubbles(11, 6, 20, 100, 60, 80, 0.8, 1.8)}
  `);
}

function crumb(type) {
  if (type === 'flat') {
    return svg(`
      <path d="M6 54 Q8 34 60 30 Q112 34 114 54 Q114 64 104 64 H16 Q6 64 6 54 Z" fill="${CRUMB}" stroke="${CRUST}" stroke-width="4"/>
      ${bubbles(5, 16, 16, 104, 38, 58, 0.8, 2.2, '#fff', '#C9A877')}
    `);
  }
  const outline = '<path d="M14 78 Q8 40 40 22 Q60 12 80 22 Q112 40 106 78 Q106 84 98 84 H22 Q14 84 14 78 Z" fill="' + CRUMB + '" stroke="' + CRUST + '" stroke-width="4"/>';
  if (type === 'open') {
    return svg(outline + bubbles(21, 26, 22, 98, 30, 78, 1.2, 4.2, '#fff', '#C9A877'));
  }
  if (type === 'dense') {
    return svg(outline + bubbles(8, 40, 22, 98, 32, 76, 0.5, 1.1, '#fff', '#C9A877') +
      '<path d="M18 70 Q60 64 102 70 V80 H18 Z" fill="#E2CBA0" opacity=".9"/>');
  }
  // tunnel: big holes under the crust, dense below
  return svg(outline +
    '<ellipse cx="50" cy="34" rx="14" ry="6" fill="#fff" stroke="#C9A877"/><ellipse cx="76" cy="38" rx="9" ry="5" fill="#fff" stroke="#C9A877"/>' +
    bubbles(4, 30, 22, 98, 52, 78, 0.5, 1, '#fff', '#C9A877'));
}

export function art(key) {
  const [kind, arg] = key.split(':');
  if (kind === 'jar') return jar(arg);
  if (kind === 'bowl') return bowl(Number(arg));
  if (kind === 'poke') return poke(arg);
  if (kind === 'crumb') return crumb(arg);
  return '';
}

// Noa's avatar: a loaf with a score, not a face (she is not a real person).
export const AVATAR = svg(`
  <circle cx="20" cy="20" r="20" fill="#F4E6CB"/>
  <path d="M7 26 Q6 13 20 11 Q34 13 33 26 Q33 29 30 29 H10 Q7 29 7 26 Z" fill="${CRUST}"/>
  <path d="M13 19 Q20 15 27 19" fill="none" stroke="#F4E6CB" stroke-width="2" stroke-linecap="round"/>
`, '0 0 40 40');
