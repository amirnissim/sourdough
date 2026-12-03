// Brings approved edits from the Google Doc back into js/texts.js.
// Input: the Google Docs API JSON of the doc (documents.get), saved to a file.
// Usage: node tools/texts-import.mjs doc.json [--dry]
//
// Rows are matched by their ID column. A row is only taken when its {placeholders} are unchanged,
// so a typo there can't break the site. Pending (not yet accepted) suggestions are ignored:
// the doc's current text is what counts, and the script warns that suggestions are still open.
import { readFileSync } from 'node:fs';
import { loadTexts, placeholders, rewriteTexts, syncStatic } from './texts-lib.mjs';

const [file, flag] = process.argv.slice(2);
if (!file) { console.error('usage: node tools/texts-import.mjs doc.json [--dry]'); process.exit(1); }
const raw = JSON.parse(readFileSync(file, 'utf8'));
const doc = raw.document || raw.content || raw;

let pending = 0;
// Text of a list of structural elements, skipping suggested insertions (not accepted yet)
// and keeping suggested deletions (also not accepted yet).
function textOf(content = []) {
  const paras = [];
  for (const el of content) {
    if (!el.paragraph) continue;
    let p = '';
    for (const e of el.paragraph.elements || []) {
      const tr = e.textRun;
      if (!tr) continue;
      if (tr.suggestedInsertionIds?.length) { pending++; continue; }
      if (tr.suggestedDeletionIds?.length) pending++;
      p += tr.content;
    }
    paras.push(p.replace(/\n$/, ''));
  }
  return paras.filter((x) => x.trim() !== '').join(' ').replace(/\u000b/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

function* tablesIn(content = []) {
  for (const el of content) {
    if (el.table) yield el.table;
  }
}
const bodies = [];
const walkTabs = (tabs = []) => tabs.forEach((t) => { bodies.push(t.documentTab?.body?.content); walkTabs(t.childTabs); });
if (doc.tabs) walkTabs(doc.tabs); else bodies.push(doc.body?.content);

const fromDoc = {};
for (const content of bodies) {
  for (const table of tablesIn(content)) {
    for (const row of table.tableRows || []) {
      const cells = (row.tableCells || []).map((c) => textOf(c.content));
      if (cells.length < 3) continue;
      const id = cells[2].trim();
      if (!/^[\w.]+$/.test(id) || id === 'מזהה') continue;
      fromDoc[id] = cells[1];
    }
  }
}

const { T } = await loadTexts();
const changes = {};
const problems = [];
for (const [id, text] of Object.entries(fromDoc)) {
  if (!(id in T)) { problems.push(`${id}: unknown ID in the doc, skipped`); continue; }
  if (text === T[id]) continue;
  if (!text) { problems.push(`${id}: empty in the doc, kept the old text`); continue; }
  const a = placeholders(T[id]).join(','), b = placeholders(text).join(',');
  if (a !== b) { problems.push(`${id}: placeholders changed ({${a}} → {${b}}), kept the old text. Doc text: ${text}`); continue; }
  if (id === 'days.letters' && text.split(',').length !== 7) { problems.push(`${id}: needs 7 letters separated by commas, kept the old text`); continue; }
  changes[id] = text;
}
const missing = Object.keys(T).filter((k) => !(k in fromDoc));

for (const [id, text] of Object.entries(changes)) console.log(`~ ${id}\n    old: ${T[id]}\n    new: ${text}`);
console.log(`\n${Object.keys(changes).length} changed, ${Object.keys(fromDoc).length} rows read, ${missing.length} IDs not in the doc.`);
if (missing.length) console.log(`Not in the doc (kept as is): ${missing.join(', ')}`);
if (pending) console.log(`Note: ${pending} pending suggestion pieces were ignored. Accept or reject them in the doc to include them.`);
if (problems.length) console.log(`\nProblems:\n  ${problems.join('\n  ')}`);

if (flag !== '--dry' && Object.keys(changes).length) {
  rewriteTexts(changes);
  const { T: T2 } = await loadTexts();
  for (const [id, text] of Object.entries(changes)) if (T2[id] !== text) throw new Error(`write check failed for ${id}`);
  syncStatic(T2);
  console.log('\njs/texts.js updated (and index.html / manifest if their texts changed).');
}
