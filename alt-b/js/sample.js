// The sample thread: one finished bake and a second bake in progress, made by driving the real engine
// with a baker's answers at realistic times, so every message is one Noa would actually send.
import { newState, start, answer, tick, nextEvent, text, photo, currentStep } from './chat.js';
import { MIN } from './plan.js';

const T = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

export function buildSample() {
  const st = newState();
  let t = T(6, 20, 30); // Sunday 6.12, evening
  start(st, t);
  const tap = (id, after = 1) => { t += after * MIN; answer(st, t, id); };
  const pick = (pred) => tap(st.prompt.options.find(pred).id);
  // Advance to Noa's next message, wait `lag` minutes, then let `fn` answer.
  const step = (lag, fn) => {
    const ev = nextEvent(st);
    if (ev) { t = Math.max(t, ev.at); tick(st, t); }
    t += lag * MIN;
    fn();
  };

  tap('fridge'); tap('week'); tap('mild'); tap('work');
  pick((o) => o.id.startsWith('eat:') && new Date(Number(o.id.slice(4))).getDay() === 6);
  tap('ok', 2);

  // Bake 1: run to the end, with a few human moments on the way.
  let guard = 0;
  while (st.bake && guard++ < 60) {
    step(0, () => {});
    const s = currentStep(st);
    const key = st.prompt && st.prompt.key;
    if (!key) continue;
    if (s.id === 'feed' && !s.reminded) { tap('later', 4); tap('m30'); continue; }
    if (s.id === 'fold1' && key === 'step' && !st.thread.some((m) => m.topic === 'sticky')) {
      t += 3 * MIN; text(st, t, 'הבצק דביק לי לידיים'); tick(st, t); tap('done', 6); continue;
    }
    if (s.id === 'mix' && key === 'step' && !st.thread.some((m) => m.lines && m.lines[0] === 'למה?')) { tap('why', 2); tap('done', 9); continue; }
    if (key === 'check:starter') { tap('peak', 7); continue; }
    if (key === 'check:rise') { tap('50', 4); continue; }
    if (key === 'check:poke') { tap('slow', 3); continue; }
    if (key === 'check:crumb') {
      t += 6 * MIN;
      photo(st, t, '');
      const m = st.thread.filter((x) => x.from === 'me').pop();
      m.kind = 'artphoto';
      m.art = 'crumb:tunnel';
      st.bake.photos.pop();
      tap('tunnel', 1);
      continue;
    }
    tap('done', [3, 5, 8, 2, 6][guard % 5]);
  }

  // Bake 2: a few days later, the change from bake 1 is in the plan.
  t = T(14, 20, 15);
  tap('yes'); tap('week'); tap('mild');
  pick((o) => o.id.startsWith('eat:') && new Date(Number(o.id.slice(4))).getDay() === 6);
  tap('ok', 2);
  guard = 0;
  while (st.bake && guard++ < 60) {
    step(0, () => {});
    const key = st.prompt && st.prompt.key;
    if (!key) continue;
    if (key === 'check:starter') { tap('peak', 5); continue; }
    if (key === 'check:rise') { tap('30', 6); break; }
    tap('done', [4, 2, 7, 3][guard % 4]);
  }
  t += 12 * MIN;
  st.offset = t - Date.now();
  st.sample = true;
  return st;
}
