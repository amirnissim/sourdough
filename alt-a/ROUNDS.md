# Improve rounds

Each round: use it in Chromium at 390×844 (phone) and 1440×900 (desktop) with a fixed clock
(17.12.2026 19:00, Asia/Jerusalem), critique it as a first-time user, a senior designer and a
senior engineer, fix the biggest weaknesses. Screenshots: `tools/shots.mjs`; the whole journey:
`tools/journey.mjs`; logic: `tests/coach.test.mjs`.

## Round 0: first build

The main journey works end to end: welcome → three questions → plan → today (now / waiting) →
three checkpoints → debrief → loaf 2 with its one change. Sample data and a labelled simulated
clock. No page errors, no horizontal overflow at either size.

## Round 1

Found:
- **First-time user:** at a checkpoint step the question ("איך נראה הבצק?") was the last thing on
  a long phone screen, under the why, the conditions, the change and the focus. The one decision
  of the moment was hidden.
- **First-time user:** the four meal times on question 3 all read "6 times at home, no nights";
  nothing told them apart. What a busy person needs to know is *when it starts*.
- **First-time user:** before the first step the waiting screen said only "free for 18 hours";
  a coach would say what to have ready.
- **Designer:** the change card showed twice on the same screen (inside the step and below it).
- **Engineer:** the sample bake, slid to "now", put the oven at 05:10. No tests for the new logic.

Changed:
- Checkpoint steps lead with the question; the why and "how do I know" fold into
  "למה, ואיך יודעים". The step drawing is dropped there (the answers are drawings).
- Meal choices say when the bake starts: "מתחילים מחר 13:45 · 6 פעמים בבית".
- A "לפני שמתחילים" list (flours and salt by weight, jar, box, bowl with towel, pot) until the
  first step is done.
- The change card shows once.
- The sample's fridge ends at 08:30 the next morning; meal at 12:00.
- `tests/coach.test.mjs`: 7 tests (meal choices out of the night, fridge absorbs a "not yet",
  oven moves past the fridge minimum, "bulk longer" adds an hour, water levels, the debrief
  rules, the sample's state). All 7 pass.

## Round 2

Found:
- **Engineer:** nothing proved the journey works past the first screens. Wrote
  `tools/journey.mjs`, which walks the whole bake at phone size: answers every checkpoint (one
  "not yet"), marks every step, does the debrief and checks loaf 2 carries the change. It passes
  (10 checks), no page errors. Its first run failed only on its own selector (a substring match),
  not on the app.
- **Designer / busy baker:** the plan was a long list; nothing showed *the days* at a glance, which
  is the question a busy person asks first ("which evenings does this take?"). The 1440 px screen
  used the space poorly for that.
- **First-time user:** mid-bake, the path of loaves sat between the step and the plan on the phone.

Changed:
- A day strip on the plan and beside the bake: one bar per day, the night shaded, each step at home
  as a mark (green once done), the meal as a dot, a line for now, and "9 צעדים" per day.
- On the phone the path moved below the plan while a bake is in progress.

## Round 3

Checked at 320 px too (no overflow, no page errors), and walked loaf 2 and the starter path.

Found:
- **First-time user:** before the bake starts, the waiting screen led with "עוד 18 שעות ו־35 דקות".
  The useful fact is *when it starts*.
- **First-time user (starter path):** right after "האכלתי" the screen asked "what do you see in the
  jar?", which can't be known yet. The question belongs to the next day, about the last feeding.
- **Designer:** after the debrief, the next-loaf screen showed the same change twice (in the result
  and in the next-loaf card).
- **Engineer:** the starter's "two days of doubling" rule wasn't exercised by anything; on a day with
  a feeding but no answer yet it broke the streak.

Changed:
- Before the first step: "האפייה מתחילה / מחר 13:45", with the free time under it.
- Starter path: each day first asks "מה קרה בצנצנת מאז ההאכלה הקודמת?" (from day 2), then
  "האכלתי"; the streak skips today until it's answered.
- The next-loaf card drops the change when the result above already shows it.
- `tools/journey.mjs` also walks the starter path: not ready after one day of doubling, ready after
  two. Passes (12 checks), no page errors. Logic tests: 7 of 7 pass.

## Round 4 (last)

Walked the "late" case (sample bake, clock +1 hour) at 1440 px, re-ran the screenshots at both
sizes, the journey script and the logic tests.

Found only one thing, a wording bug: "הזזת ההמשך ב־שעה ו־15 דקות" (a prefix glued to a word). The
late note and the log now read "דחיית ההמשך (שעה ו־15 דקות)" and "ההמשך נדחה: שעה ו־15 דקות, על
חשבון המקרר". Nothing important left at this level, so the rounds stop here.

Known and left as is: the sample bake is slid in time so its end-of-bulk check is due "now"; at the
default clock that puts its (already done) final feeding at 04:55. It is labelled "נתוני דוגמה".
