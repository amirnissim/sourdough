// Content structure for the screens. The words themselves live in texts.js
// (that's the file the writer edits through the Google Doc); this file only
// arranges them: which photo goes where, list order, links between guides.
import { T, t } from './texts.js';
import { APP_VERSION } from './version.js';

const list = (prefix) => Object.keys(T).filter((k) => new RegExp(`^${prefix.replace('.', '\\.')}\\.\\d+$`).test(k)).map((k) => T[k]);

// WhatsApp username (not a phone number), so no number is published on the site.
export const WHATSAPP_USERNAME = 'amirnissim';

export function whatsappLink(planUrl) {
  let text = `${T['wa.message']}\n\n`;
  if (planUrl) text += `\n\n${t('wa.planLine', { url: planUrl })}`;
  text += `\n\n${t('wa.versionLine', { v: APP_VERSION })}`;
  return `https://wa.me/${WHATSAPP_USERNAME}?text=${encodeURIComponent(text)}`;
}

// Shown under the button, for phones where username links don't open a chat yet.
export const WHATSAPP_FALLBACK = t('wa.fallback', { user: `‎@${WHATSAPP_USERNAME}` });

export const FIRST_VERSION_NOTE = T['app.firstVersion'];

const STEP_KEYS = ['wake', 'final', 'autolyse', 'levain', 'fold', 'check', 'divide', 'shape', 'preheat', 'bake', 'eat'];
// "Why?" and "how do I know?" for each step type.
export const STEP_TEXT = Object.fromEntries(STEP_KEYS.map((k) => [k, { why: T[`why.${k}`] || '', signs: T[`signs.${k}`] || '' }]));

export const WAIT_TEXT = Object.fromEntries(['wakeWait', 'finalWait', 'bulkWait', 'fridgeWait'].map((k) => [k, T[`wait.${k}`]]));

export const CONFLICT_KIND = { sleep: T['conflict.sleep'], work: T['conflict.work'] };

export const FRIDGE_NOTE = T['plan.fridgeNote'];

// ---------- Help pages (HTML built from texts.js) ----------
const ul = (items) => `<ul>\n${items.map((x) => `<li>${x}</li>`).join('\n')}\n</ul>`;

export const PAGE_PERCENT = `
<h1>${T['percent.title']}</h1>
<p>${T['percent.p1']}</p>
<p>${T['percent.p2']}</p>
<h2>${T['percent.recipeTitle']}</h2>
<div data-slot="recipe-table"></div>
<h2>${T['percent.howTitle']}</h2>
<p>${T['percent.how']}</p>
<h2>${T['percent.wordsTitle']}</h2>
${ul([1, 2, 3, 4].map((i) => `<b>${T[`percent.word.${i}`]}:</b> ${T[`percent.word.${i}.text`]}`))}
`;

export const PAGE_STARTER_CARE = `
<h1>${T['care.title']}</h1>
<p>${T['care.intro']}</p>
<h2>${T['care.afterTitle']}</h2>
<p>${T['care.after']}</p>
<h2>${T['care.wakeTitle']}</h2>
${ul(list('care.wake'))}
<p>${T['care.discard']}</p>
<h2>${T['care.ratioTitle']}</h2>
<p>${T['care.ratio']}</p>
<div data-slot="ratio-table"></div>
<p>${T['care.estimate']}</p>
<h2>${T['care.peakTitle']}</h2>
${ul(list('care.peak'))}
`;

// ---------- Photos ----------
// Every explanation can carry a photo. Drop a file named <key>.jpg into images/ and it shows up.
// Until then a neutral placeholder is shown. Set to false to hide the placeholders on the live site.
export const SHOW_PLACEHOLDERS = true;
export const IMAGE_DIR = 'images/';

// [file key, what the photo should show]
const STEP_FILE = { wake: 'wake', final: 'final-peak', autolyse: 'autolyse', levain: 'levain', fold: 'fold', check: 'check', divide: 'divide', shape: 'shape', preheat: 'preheat', bake: 'bake', eat: 'crumb' };
export const STEP_PHOTO = Object.fromEntries(STEP_KEYS.map((k) => [k, [STEP_FILE[k], T[`photo.${k}`]]]));
export const BAKE_PHOTO = {
  pot: ['bake-pot', T['photo.bakePot']],
  tray: ['bake-tray', T['photo.bakeTray']],
  stone: ['bake-stone', T['photo.bakeStone']],
};

// ---------- Water levels ----------
export const WATER_TEXT = Object.fromEntries([70, 72, 75, 78, 82].map((w) => [w, { name: T[`water.${w}.name`], tip: T[`water.${w}.tip`] }]));

// ---------- Equipment ----------
export const EQUIPMENT_INTRO = T['equipment.intro'];
export const EQUIPMENT_MUST = { key: 'eq-scale', name: T['eq.scale.name'], note: T['eq.scale.note'], why: T['eq.scale.why'] };
export const EQUIPMENT = ['jar', 'box', 'bowl', 'pot', 'paper', 'thermo', 'knife', 'rack', 'mixer'].map((k) => {
  const item = { key: `eq-${k}`, name: T[`eq.${k}.name`] };
  if (T[`eq.${k}.size`]) item.size = T[`eq.${k}.size`];
  item.why = T[`eq.${k}.why`];
  item.alt = T[`eq.${k}.alt`];
  return item;
});
export const FRIDGE_SPACE = T['equipment.fridge'];
export const INGREDIENTS = T['equipment.ingredients'];
export const EQUIPMENT_OUTRO = T['equipment.outro'];
export const OVEN_NOTE = T['equipment.oven'];
export const MULTIPLY_NOTE = T['common.multiply'];

// ---------- Starter from scratch, day by day ----------
export const STARTER_INTRO = T['starter.intro'];
export const STARTER_BEFORE = list('starter.before');
const DAY_PHOTO = ['starter-day1', 'starter-day2', 'starter-day3', 'starter-day4', 'starter-day5', 'starter-ready'];
export const STARTER_DAYS = DAY_PHOTO.map((photo, i) => ({
  day: T[`starter.day.${i + 1}`], photo, do: T[`starter.day.${i + 1}.do`], expect: T[`starter.day.${i + 1}.expect`],
}));
export const STARTER_READY = list('starter.ready');
export const STARTER_NORMAL = list('starter.normal');
export const STARTER_NOT_NORMAL = T['starter.restart'];
export const STARTER_SEASON = { winter: T['starter.winter'], summer: T['starter.summer'] };

// ---------- Baking mode and active bake ----------
export const LOCKED_NOTE = T['mine.locked'];
export const INSTALL_TEXT = T['install.text'];
export const INSTALL_IOS = T['install.ios'];
export const INSTALL_ANDROID = T['install.android'];

// ---------- Guides (the "מדריכים" tab) ----------
export const GUIDES = ['welcome', 'glossary', 'equipment', 'starter', 'care', 'technique', 'water', 'seasons', 'how', 'percent', 'faq']
  .map((r) => ({ route: r === 'faq' ? null : r, title: T[`guide.${r}`], sub: T[`guide.${r}.sub`] }));

// Which guide to suggest next to each step: [route, section, link text]
export const STEP_GUIDE = {
  wake: ['care', '', T['guideLink.wake']],
  final: ['care', '', T['guideLink.final']],
  fold: ['technique', 'fold', T['guideLink.fold']],
  check: ['technique', 'ready', T['guideLink.ready']],
  divide: ['technique', 'ready', T['guideLink.ready']],
  shape: ['technique', 'shape', T['guideLink.shape']],
  preheat: ['technique', 'bake', T['guideLink.bake']],
  bake: ['technique', 'bake', T['guideLink.bake']],
};

const TECH_PHOTO = { fold: 'fold', ready: 'divide', shape: 'shape', bake: 'bake-pot', oven: 'eq-thermo' };
export const TECHNIQUE = Object.entries(TECH_PHOTO).map(([id, photo]) => ({
  id, title: T[`tech.${id}.title`], photo, photoLabel: T[`tech.${id}.photo`], text: T[`tech.${id}.text`], tip: T[`tech.${id}.tip`],
}));

export const WATER_GUIDE_INTRO = T['waterGuide.intro'];
export const SEASONS_GUIDE_INTRO = T['seasons.intro'];
export const HOW_GUIDE = [1, 2, 3, 4, 5, 6].map((i) => [T[`how.${i}.title`], T[`how.${i}.text`]]);
export const MINE_EMPTY = T['mine.empty'];

// ---------- Welcome page ----------
export const WELCOME_HOW = [1, 2, 3].map((i) => T[`welcome.how.${i}`]);
export const PRINCIPLES = [1, 2, 3, 4].map((i) => [T[`principle.${i}`], T[`principle.${i}.text`]]);

// ---------- Mixing: by hand or with a mixer ----------
export const MIX = {
  hand: { label: T['mix.hand'], text: T['mix.handText'] },
  mixer: { label: T['mix.mixer'], text: T['mix.mixerText'] },
};

// ---------- Glossary ----------
export const GLOSSARY = Object.keys(T).filter((k) => /^glossary\.\d+\.term$/.test(k)).map((k) => [T[k], T[k.replace('.term', '.text')]]);

export function ratioExplain(r) {
  const parts = r === 1 ? T['ratio.onePart'] : t('ratio.parts', { n: r });
  const and = r === 1 ? T['ratio.andOne'] : t('ratio.andParts', { n: r });
  return t('ratio.explain', { ratio: r === 1 ? '1:1:1' : `1:${r}:${r}`, parts, andParts: and });
}

export const READ_ALOUD = { on: T['bake.readAloud'], stop: T['bake.readStop'], auto: T['bake.readAuto'] };
