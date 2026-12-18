# Alternative A: "המאמן" (the coach)

**Promise:** your first sourdough loaves with a coach beside you: a plan built back from when you
eat, every step taught, three moments where the app asks what you see in the dough and adjusts the
plan, and after each loaf one change for the next.

Spec: `docs/directions.md`, section A, on branch `claude/project-thread-7zen2d`.
This folder doesn't change any of the live app's files. It imports the live engine
(`../js/engine.js`) and reuses existing texts from `../js/texts.js`.

## Open it

```sh
git checkout alt-a
python3 -m http.server 8766      # in the repo root
# open http://localhost:8766/alt-a/
```

"מתחילים" runs the real journey from scratch. "צפייה בדוגמה" loads sample data: loaf 1 finished
with a debrief, loaf 2 standing at the end-of-bulk check. The dashed "הדמיה" button opens the
simulated clock (+ hour, + day, to the next step, back to real time), sample data and reset.

## The journey

1. Three questions, one per screen: a starter? (or "עוד אין לי" → the starter path), how warm is the
   kitchen, when do you want to eat (choices that keep every step out of the night, each with its
   start time).
2. The plan: when you eat, how many times you're needed, a day strip (one bar per day, night
   shaded), the five stages with one sentence each, this loaf's focus, the recipe.
3. Today: one card. Either the step to do now (amounts, a drawing of what it should look like, why,
   how you know you're done, the loaf's focus, the change from last time, "סיימתי"), or how long
   you're free and what comes next. Late by more than 20 minutes: one tap moves the rest.
4. Three checkpoints with picture answers: the starter before it goes in (under / at peak / past),
   the end of bulk (under / ready / over), the shaped loaf (slack / taut / torn). "Not yet" waits
   30–90 minutes and says whether the fridge absorbs it or the meal moves.
5. Debrief: three picture questions (the loaf from the side, the slice, the crust) → the likely
   cause, what was also seen at the checkpoints, and one change. The next plan applies it by itself
   (for example the bulk gets an hour more out of the fridge time).
6. The path: five loaves, each teaching one thing; done loaves show cause → change.

## Files

| File | What |
| --- | --- |
| `index.html`, `css/coach.css` | the page and its design |
| `js/main.js` | screens and events |
| `js/coach.js` | lessons, plans on top of the engine, checkpoints, `shiftFrom` (delays absorbed by the fridge), debrief rules, sample data |
| `js/art.js` | drawn SVG illustrations (stand-ins for photos) |
| `js/words.js` | every new Hebrew text (all proposals for Amir) |
| `js/store.js` | localStorage |
| `tests/coach.test.mjs` | 7 logic tests: `TZ=Asia/Jerusalem node --test alt-a/tests/*.test.mjs` |
| `tools/journey.mjs` | the whole journey in Chromium at phone size, plus the starter path |
| `tools/shots.mjs` | screenshots at 390×844 and 1440×900 into `screenshots/` |
| `ROUNDS.md` | what each improve round found and changed |

## Simulated or unverified

- The clock can be fast-forwarded (labelled "הדמיה"). Reminders don't ring: like the live app, a web
  page can't wake a locked phone.
- Drawings stand in for photos ("איור במקום תמונה").
- The debrief is a handful of bakers' rules of thumb, not a diagnosis, and says so. Its rules and the
  change sizes (bulk +60 / −45 minutes, +10 minutes uncovered) are my choices, not tested on real
  loaves.
- All new Hebrew texts are proposals and haven't been reviewed by Amir.
- Not tried on a real phone or the live site; Chromium only.
