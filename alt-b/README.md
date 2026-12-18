# Alternative B: "שיחה עם נועה" (a mentor thread)

**Promise:** your first sourdough loaf, baked with a mentor who writes to you at each step, answers what you see, and changes your next loaf from how this one came out.

A prototype for the overnight "three alternatives" exercise (spec: `docs/directions.md`, section B, on branch `claude/project-thread-7zen2d`). It lives only in this folder on branch `alt-b` and does not touch the live app.

## How to open it

```sh
git checkout alt-b
python3 -m http.server 8766        # from the repo root
```

- New conversation: http://localhost:8766/alt-b/?new
- Sample thread (bake 1 finished, bake 2 at the dough check): http://localhost:8766/alt-b/?sample
- The "⋯" menu switches between the two at any time. Add `&fast` to skip the typing pauses.

The **"לצעד הבא"** button in the striped demo bar moves the simulated clock to Noa's next message; **"+ שעה"** moves it an hour.

## What's in it

- **Setup as conversation:** four questions (starter, kitchen warmth, when you are out of the house, when you want to eat), answered by tapping. Noa offers eating times that fit, or any day and hour.
- **A plan that respects a busy week:** nothing at night (23:00–07:00) and, if you work outside the home, nothing Sunday to Thursday 08:00–18:00. The loaf may cool overnight so you can bake in the evening and eat in the morning; an overnight 1:5:5 feeding is used when the usual feeding would fall at night.
- **Steps as messages on time,** each with "סיימתי / עוד לא / לא בבית / למה?". The app never marks a step for you.
- **Delays handled like a mentor:** a late feeding comes out of the fridge time and eating stays put; a late fold moves only the folds, not the end of bulk; a fold can be skipped.
- **Three checkpoints with drawn picture choices:** the starter at peak, the dough's rise against a target for the kitchen's warmth (30–50% warm, 50–75% mild, 75–100% cold), and the poke test. "Not yet" postpones and says what it costs.
- **Debrief and the next loaf:** pick the slice that looks like yours (or send a photo, which is kept but not analysed); Noa gives one likely cause and one change, which the next plan applies (more water, longer or shorter bulk, an extra wake-up feeding, a focus on shaping). Opposite results converge instead of swinging.
- **Growing a starter from scratch:** a daily check-in until it doubles twice in a row, then straight into the first bake.
- **Free text:** a small rule-based tree for the common problems (sticky dough, no rise, sleepy starter, forgot the salt, not at home, why it takes two days, burnt bottom, scoring, flour, no pot); anything else gets an honest "I only know these topics".
- **Desktop:** the thread beside a panel with the plan, recipe, what Noa knows and past loaves. **Phone:** the panel is a sheet behind "התוכנית".

## What is simulated (labelled on screen)

- **Noa** is not AI and not a person: every reply is written in advance and chosen by rules (`js/chat.js`, `js/content.js`, `js/diagnose.js`). Badge "מנטורית מדומה", a note in the thread, and "על אב־הטיפוס" in the menu.
- **The clock** is simulated (striped "הדגמה" bar). In a real product the messages would arrive as notifications.
- **Pictures** are drawings ("איורים, לא צילומים"); photos you send are stored in the browser and not analysed.
- **Times** are rules of thumb for one 350 g loaf, not measurements.
- All data stays in this browser (localStorage).

## Files

| File | What |
| --- | --- |
| `index.html`, `css/app.css` | the page |
| `js/main.js` | rendering and events |
| `js/chat.js` | the conversation engine (pure, testable) |
| `js/plan.js` | scheduling: work hours and nights, fridge as buffer, delays |
| `js/content.js` | Noa's step texts, checkpoint answers, stages |
| `js/diagnose.js` | free-text topics |
| `js/art.js` | SVG drawings |
| `js/sample.js` | the sample thread, made by driving the real engine |
| `tests/journey.test.mjs` | 13 engine tests: `TZ=Asia/Jerusalem node --test alt-b/tests/` |
| `tools/shoot.mjs` | screenshots at 1440×900 and 390×844, fails loudly on page errors |
| `ROUNDS.md` | the improve rounds |

## Strongest point, weakest point

- **Strongest:** the loop. The checkpoints ask what you see, a delay is explained in terms of what it costs, and the debrief's one change is visibly carried into the next loaf's plan ("בפעם הקודמת… הפעם משנים דבר אחד…"). It feels like being taught, not scheduled.
- **Weakest:** a chat is only as good as its timing, and a web page cannot write to a locked phone. Without push notifications (a native shell, or web push with a server) Noa only "writes" while the page is open, which is the opposite of what a busy baker needs. Second: rule-based answers break quickly once people type freely.

## What it needs to become real

1. Delivery: notifications at step times (native wrapper, or web push plus a small server).
2. Real photos of each stage in place of the drawings (`images/README.md` has the shot list), and later a photo check for the three checkpoints.
3. Amir's approval of every Hebrew text here; all of them are proposals (`docs/style.md` was followed).
4. A decision on free text: keep it as rules with tappable topics, or put a language model behind Noa with the rules as guard rails (and a human mentor as an option).
5. Reuse the live app's tested engine (`js/engine.js`) for amounts and timings instead of this prototype's simpler rules.

## Unverified

- Not tried on a real phone; only Chromium at phone size.
- The fermentation times and rise targets are published rules of thumb, not tested in a kitchen.
- No user has seen it.
