// Prints js/texts.js as JSON (sections with [ID, where, text] rows), for tools/texts-docsync.py.
import { loadTexts } from './texts-lib.mjs';

const { SECTIONS } = await loadTexts();
process.stdout.write(JSON.stringify(SECTIONS));
