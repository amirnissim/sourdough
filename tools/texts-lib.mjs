// Shared helpers for exporting the site texts to the editing doc and bringing edits back.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TEXTS = join(ROOT, 'js/texts.js');

export async function loadTexts() {
  // Cache-bust so a freshly written texts.js is re-read in the same process.
  const m = await import(`${pathToFileURL(TEXTS).href}?t=${Date.now()}`);
  return m;
}

export const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const jsString = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;

// Rewrites only the text (third item) of each changed row, leaving the file's layout alone.
export function rewriteTexts(changes) {
  let src = readFileSync(TEXTS, 'utf8');
  for (const [key, text] of Object.entries(changes)) {
    const re = new RegExp(`(\\[\\s*'${key.replace(/\./g, '\\.')}'\\s*,\\s*'(?:[^'\\\\]|\\\\.)*'\\s*,\\s*)'(?:[^'\\\\]|\\\\.)*'(\\s*\\])`);
    if (!re.test(src)) throw new Error(`Could not find ${key} in texts.js`);
    src = src.replace(re, (m, a, b) => `${a}${jsString(text)}${b}`);
  }
  writeFileSync(TEXTS, src);
}

// index.html and the manifest are read by link previews and phones before any script runs,
// so their few texts are copied in here rather than filled in by the page.
export function syncStatic(T) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const idx = join(ROOT, 'index.html');
  let h = readFileSync(idx, 'utf8');
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(T['app.name'])}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(T['meta.description'])}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(T['app.name'])}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(T['meta.share'])}`)
    .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*/, `$1${esc(T['app.shortName'])}`)
    .replace(/(<nav id="tabbar" aria-label=")[^"]*/, `$1${esc(T['a11y.mainNav'])}`)
    .replace(/(<noscript><p[^>]*>)[^<]*/, `$1${esc(T['app.noscript'])}`);
  writeFileSync(idx, h);
  const mf = join(ROOT, 'manifest.webmanifest');
  const m = JSON.parse(readFileSync(mf, 'utf8'));
  m.name = T['app.name']; m.short_name = T['app.shortName']; m.description = T['meta.share'];
  writeFileSync(mf, `${JSON.stringify(m, null, 2).replace(/\{\n\s+"src": ("[^"]+"),\n\s+"sizes": ("[^"]+"),\n\s+"type": ("[^"]+")(,\n\s+"purpose": ("[^"]+"))?\n\s+\}/g,
    (x, src, sizes, type, _p, purpose) => `{ "src": ${src}, "sizes": ${sizes}, "type": ${type}${purpose ? `, "purpose": ${purpose}` : ''} }`)}\n`);
}
