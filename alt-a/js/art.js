// Drawn illustrations of what the starter, the dough and the loaf should look like.
// They stand in for photos that haven't been taken yet, and the screens say so.

const INK = '#3b2a1d';
const DOUGH = '#f3e3c3';
const DOUGH_DARK = '#e6cfa3';
const GLASS = '#fbf8f2';
const CRUST = { pale: '#e9c98f', golden: '#b0662c', dark: '#4a2a16' };

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const svg = (body, label, vb = '0 0 160 120') => `<svg viewBox="${vb}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

function bubbles(x0, y0, x1, y1, n, seed, rMax = 3) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), rr = 0.8 + r() * rMax;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${GLASS}" stroke="${INK}" stroke-width=".7" opacity=".85"/>`;
  }
  return out;
}

// Starter in a jar. level: 0..1 of the jar's height; top: flat, dome or sunk; band: the rubber band.
export function jar({ level = 0.35, top = 'flat', n = 6, band = 0.35, streak = false, label = '' } = {}) {
  const x0 = 50, x1 = 110, yb = 108, yt = 22;
  const y = yb - level * (yb - yt);
  const by = yb - band * (yb - yt);
  const surf = top === 'dome' ? `Q80 ${y - 10} ${x1 - 3} ${y}` : top === 'sunk' ? `Q80 ${y + 7} ${x1 - 3} ${y}` : `L${x1 - 3} ${y}`;
  const body = `
    <rect x="${x0 - 4}" y="14" width="${x1 - x0 + 8}" height="9" rx="2" fill="#d9c3a0" stroke="${INK}" stroke-width="2"/>
    <path d="M${x0} 23 L${x0} ${yb - 6} Q${x0} ${yb} ${x0 + 6} ${yb} L${x1 - 6} ${yb} Q${x1} ${yb} ${x1} ${yb - 6} L${x1} 23" fill="${GLASS}" stroke="${INK}" stroke-width="2"/>
    ${streak ? `<path d="M${x0 + 3} ${y - 14} Q80 ${y - 18} ${x1 - 3} ${y - 14}" stroke="${DOUGH_DARK}" stroke-width="4" fill="none" opacity=".9"/>` : ''}
    <path d="M${x0 + 3} ${yb - 3} L${x0 + 3} ${y} ${surf} L${x1 - 3} ${yb - 3} Z" fill="${DOUGH}" stroke="${INK}" stroke-width="1.2"/>
    ${bubbles(x0 + 6, y + 4, x1 - 6, yb - 6, n, 7)}
    <rect x="${x0 - 2}" y="${by - 2}" width="${x1 - x0 + 4}" height="4" rx="2" fill="#c2562b"/>`;
  return svg(body, label);
}

// Dough in a straight-sided box, seen from the side. rise: 0..1; top: flat, dome or sunk.
export function tub({ rise = 0.3, top = 'flat', n = 4, big = false, label = '' } = {}) {
  const x0 = 24, x1 = 136, yb = 104, yt = 24;
  const y = yb - (0.3 + rise * 0.55) * (yb - yt);
  const surf = top === 'dome' ? `Q80 ${y - 12} ${x1 - 3} ${y + 2}` : top === 'sunk' ? `Q80 ${y + 6} ${x1 - 3} ${y - 2}` : `L${x1 - 3} ${y}`;
  const big_ = big ? bubbles(x0 + 20, y - 4, x1 - 20, y + 2, 3, 11, 5) : '';
  const body = `
    <path d="M${x0} ${yt} L${x0} ${yb - 4} Q${x0} ${yb} ${x0 + 4} ${yb} L${x1 - 4} ${yb} Q${x1} ${yb} ${x1} ${yb - 4} L${x1} ${yt}" fill="${GLASS}" stroke="${INK}" stroke-width="2"/>
    <path d="M${x0 + 3} ${yb - 3} L${x0 + 3} ${y + 2} ${surf} L${x1 - 3} ${yb - 3} Z" fill="${DOUGH}" stroke="${INK}" stroke-width="1.2"/>
    ${bubbles(x0 + 6, y + 6, x1 - 6, yb - 6, n, 3)}${big_}
    <path d="M${x1 + 4} ${y0Line(yb, yt)} l8 0" stroke="#c2562b" stroke-width="2"/>`;
  return svg(body, label);
}
const y0Line = (yb, yt) => (yb - 0.3 * (yb - yt)).toFixed(1);

// A shaped loaf on the bench: taut, slack or torn.
export function shaped({ state = 'taut', label = '' } = {}) {
  const shapes = {
    taut: `<path d="M38 92 Q36 44 80 40 Q124 44 122 92 Z" fill="${DOUGH}" stroke="${INK}" stroke-width="2"/><path d="M58 56 Q80 46 102 56" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>`,
    slack: `<path d="M18 94 Q24 66 80 62 Q136 66 142 94 Z" fill="${DOUGH}" stroke="${INK}" stroke-width="2"/>`,
    torn: `<path d="M38 92 Q36 44 80 40 Q124 44 122 92 Z" fill="${DOUGH}" stroke="${INK}" stroke-width="2"/><path d="M62 54 l6 6 l-4 4 M90 50 l-5 8 l6 3 M74 70 l8 2" stroke="${INK}" stroke-width="1.6" fill="none"/>`,
  };
  return svg(`<path d="M8 96 L152 96" stroke="${INK}" stroke-width="2"/>${shapes[state]}`, label);
}

// The baked loaf from the side.
export function loaf({ shape = 'tall', crust = 'golden', label = '' } = {}) {
  const c = CRUST[crust] || CRUST.golden;
  const shapes = {
    tall: `<path d="M30 96 Q26 40 80 34 Q134 40 130 96 Z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M62 42 Q86 36 104 50" stroke="${DOUGH}" stroke-width="5" fill="none"/>`,
    flat: `<path d="M14 96 Q18 66 80 62 Q142 66 146 96 Z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M60 66 Q80 62 100 67" stroke="${DOUGH}" stroke-width="3" fill="none"/>`,
    burst: `<path d="M30 96 Q26 44 80 38 Q134 44 130 96 Z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M118 62 Q128 70 126 84 Q120 76 112 74 Z" fill="${DOUGH}" stroke="${INK}" stroke-width="1.4"/>`,
  };
  return svg(`<path d="M6 97 L154 97" stroke="${INK}" stroke-width="2"/>${shapes[shape]}`, label);
}

// A slice: tight, even or with a tunnel under the crust.
export function crumb({ kind = 'even', label = '' } = {}) {
  const outline = 'M22 100 Q16 38 80 30 Q144 38 138 100 Z';
  let holes = '';
  if (kind === 'tight') holes = bubbles(34, 50, 126, 94, 26, 5, 1.1);
  if (kind === 'even') holes = bubbles(34, 46, 126, 94, 24, 9, 3.6);
  if (kind === 'tunnel') holes = `<path d="M40 54 Q80 36 120 54 Q80 50 40 54 Z" fill="${GLASS}" stroke="${INK}" stroke-width="1"/>${bubbles(36, 66, 124, 96, 20, 2, 1)}`;
  const body = `<path d="${outline}" fill="${DOUGH}" stroke="${CRUST.golden}" stroke-width="7"/><path d="${outline}" fill="none" stroke="${INK}" stroke-width="1.5"/>${holes}`;
  return svg(body, label);
}

export function crust({ kind = 'golden', label = '' } = {}) {
  const c = CRUST[kind];
  const body = `<path d="M30 96 Q26 40 80 34 Q134 40 130 96 Z" fill="${c}" stroke="${INK}" stroke-width="2"/>
    <path d="M56 46 Q84 30 108 52" stroke="${kind === 'dark' ? '#2a160b' : DOUGH}" stroke-width="5" fill="none"/>
    ${kind === 'dark' ? `<path d="M34 90 Q30 70 40 54 M126 90 Q130 70 120 54" stroke="#1a0d06" stroke-width="6" fill="none"/>` : ''}
    <path d="M6 97 L154 97" stroke="${INK}" stroke-width="2"/>`;
  return svg(body, label);
}

function bowl(inner) {
  return `<path d="M22 56 Q26 104 80 104 Q134 104 138 56 Z" fill="#e7ddd0" stroke="${INK}" stroke-width="2"/>${inner}<path d="M18 56 L142 56" stroke="${INK}" stroke-width="2"/>`;
}

// One picture per kind of step.
export function stepArt(step, label = '') {
  switch (step.type) {
    case 'wake': return jar({ level: 0.25, top: 'flat', n: 3, band: 0.25, label });
    case 'final': return jar({ level: 0.3, top: 'flat', n: 4, band: 0.3, label });
    case 'autolyse': return svg(bowl(`<path d="M32 60 Q80 82 128 60 Q80 70 32 60" fill="${DOUGH}" stroke="${INK}" stroke-width="1.2"/><path d="M96 20 L110 50" stroke="${INK}" stroke-width="3"/>`), label);
    case 'levain': return svg(bowl(`<path d="M32 60 Q80 82 128 60 Q80 70 32 60" fill="${DOUGH}" stroke="${INK}" stroke-width="1.2"/><path d="M70 16 Q80 40 76 58" stroke="${DOUGH_DARK}" stroke-width="10" fill="none"/><circle cx="104" cy="40" r="1.4" fill="${INK}"/><circle cx="110" cy="34" r="1.4" fill="${INK}"/><circle cx="100" cy="30" r="1.4" fill="${INK}"/>`), label);
    case 'fold': return svg(`${tubBody(0.25)}<path d="M100 22 Q120 8 132 30" stroke="#c2562b" stroke-width="3" fill="none"/><path d="M132 30 l-8 -2 M132 30 l2 -8" stroke="#c2562b" stroke-width="3"/>`, label);
    case 'check': return tub({ rise: 0.45, top: 'dome', n: 7, label });
    case 'divide': return tub({ rise: 0.7, top: 'dome', n: 12, label });
    case 'shape': return shaped({ state: 'taut', label });
    case 'preheat': return svg(`<rect x="20" y="14" width="120" height="96" rx="8" fill="#e7ddd0" stroke="${INK}" stroke-width="2"/><rect x="32" y="34" width="96" height="64" rx="4" fill="#3b2a1d"/><path d="M50 84 L110 84 L106 66 L54 66 Z" fill="#555" stroke="#888"/><path d="M48 92 l64 0" stroke="#f28c38" stroke-width="3"/><circle cx="40" cy="24" r="3" fill="${INK}"/><circle cx="52" cy="24" r="3" fill="${INK}"/>`, label);
    case 'bake': return loaf({ shape: 'tall', crust: 'golden', label });
    case 'eat': return crumb({ kind: 'even', label });
    default: return '';
  }
}
function tubBody(rise) {
  return tub({ rise, top: 'flat', n: 3 }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
}

// Pictures for the checkpoint answers and the debrief answers.
export const CHOICE_ART = {
  'peak.under': () => jar({ level: 0.42, top: 'flat', n: 4, band: 0.32 }),
  'peak.peak': () => jar({ level: 0.72, top: 'dome', n: 14, band: 0.32 }),
  'peak.past': () => jar({ level: 0.56, top: 'sunk', n: 8, band: 0.32, streak: true }),
  'bulk.under': () => tub({ rise: 0.1, top: 'flat', n: 2 }),
  'bulk.ready': () => tub({ rise: 0.65, top: 'dome', n: 12 }),
  'bulk.over': () => tub({ rise: 0.55, top: 'sunk', n: 16, big: true }),
  'shape.slack': () => shaped({ state: 'slack' }),
  'shape.taut': () => shaped({ state: 'taut' }),
  'shape.torn': () => shaped({ state: 'torn' }),
  'db.shape.tall': () => loaf({ shape: 'tall' }),
  'db.shape.flat': () => loaf({ shape: 'flat' }),
  'db.shape.burst': () => loaf({ shape: 'burst' }),
  'db.crumb.tight': () => crumb({ kind: 'tight' }),
  'db.crumb.even': () => crumb({ kind: 'even' }),
  'db.crumb.tunnel': () => crumb({ kind: 'tunnel' }),
  'db.crust.pale': () => crust({ kind: 'pale' }),
  'db.crust.golden': () => crust({ kind: 'golden' }),
  'db.crust.dark': () => crust({ kind: 'dark' }),
};
