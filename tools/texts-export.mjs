// Builds the editing document from js/texts.js, as HTML that Google Drive converts to a Google Doc.
// Usage: node tools/texts-export.mjs > texts.html
import { loadTexts } from './texts-lib.mjs';

const { SECTIONS } = await loadTexts();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const count = SECTIONS.reduce((n, s) => n + s.items.length, 0);
const R = 'dir="rtl" style="direction:rtl;text-align:right"';

const intro = `
<h1 ${R}>הטקסטים של מחשבון מחמצת</h1>
<p ${R}>במסמך הזה נמצאים כל ${count} הטקסטים שמופיעים באתר, מסודרים לפי מסכים. כל שורה בטבלה היא טקסט אחד.</p>
<h2 ${R}>איך עורכים</h2>
<ol ${R}>
<li ${R}>עובדים במצב <b>הצעות</b>: בפינה העליונה של המסך לוחצים על "עריכה" ובוחרים "הצעה". ככה אמיר רואה כל שינוי ומאשר אותו.</li>
<li ${R}>משנים רק את העמודה <b>טקסט</b>. העמודה "איפה זה מופיע" היא רק הסבר.</li>
<li ${R}>מילים באנגלית בסוגריים מסולסלים, כמו {n} או {time}, הן מקומות שהאתר ממלא לבד: מספר, שעה או שם. משאירים אותן בדיוק כמו שהן. אפשר להזיז אותן בתוך המשפט.</li>
<li ${R}>לא נוגעים בעמודה <b>מזהה</b>, ולא מוחקים או מוסיפים שורות.</li>
<li ${R}>כל טקסט נשאר בשורה אחת, בלי Enter בתוך התא.</li>
<li ${R}>שאלה או רעיון שהם לא תיקון טקסט? משאירים הערה (Comment) על השורה.</li>
</ol>
<p ${R}>כשסיימתם, אמיר מאשר את ההצעות, והאתר מתעדכן.</p>
`;

const head = `<tr><th ${R}>איפה זה מופיע</th><th ${R}>טקסט</th><th dir="ltr" style="text-align:left">מזהה</th></tr>`;
const body = SECTIONS.map((s) => `
<h2 ${R}>${esc(s.title)}</h2>
<table border="1" style="border-collapse:collapse;width:100%" dir="rtl">
${head}
${s.items.map(([k, where, text]) => `<tr><td ${R}><span style="color:#5C4F46">${esc(where)}</span></td><td ${R}>${esc(text)}</td><td dir="ltr" style="text-align:left"><span style="color:#8A8079;font-size:8pt">${esc(k)}</span></td></tr>`).join('\n')}
</table>`).join('\n');

process.stdout.write(`<html><head><meta charset="utf-8"></head><body dir="rtl">${intro}${body}</body></html>\n`);
