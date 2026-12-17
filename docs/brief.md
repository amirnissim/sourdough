# Brief: what this app could become

Written 17 December 2026, from version 6.11.1, for the overnight "three alternatives" exercise. One page by intent.

**Who:** busy home bakers in Israel, many baking their first loaf, many who tried before and failed.
**Ambition (Amir):** the best app for learning to bake at home; remote, asynchronous baking mentoring.

## The real problem

A first sourdough loaf fails for reasons a clock can't see: the starter wasn't at its peak, the dough fermented too little or too much for the kitchen's warmth, the shaping had no tension. Recipes and timers give *times*; a mentor watches the *dough* and says "not yet" or "now", and afterwards says why the loaf came out flat and what to change once. The busy baker has a second problem layered on top: a sourdough bake runs over two or three days, and has to fit around work and sleep.

Today's app solves the second problem very well and the first only partly. It knows when you need to be home. It doesn't yet know whether your bake is going well, and it doesn't learn anything from how the last one went.

## What to keep

- **Backward planning from when you eat.** No competitor we found plans from the meal; most plan from a "bake time" (Sourdough Timer, Android) or just run step timers (Sourdough Sanity, iOS). It is the strongest idea in the app.
- **The engine.** `js/engine.js` holds real knowledge: kitchen warmth changes every time, starter wake-up feedings by how long it slept, feeding ratios as the flexible part, the fridge as a buffer that absorbs delays, oven rounds. Tested (36 engine tests).
- **Flexibility made visible.** Dashed stages can move, solid ones can't ("not home?" sheet). This is exactly what a busy person needs to know.
- **Frozen bakes, marked only by the user.** The app never pretends something happened.
- **"Is the dough ready?" with "not yet → how long".** The one place today where the dough, not the clock, decides; the delay comes out of the fridge time.
- **Hebrew written with care** (`docs/style.md`), one term per concept, and a beginner path: water starts at 70% and goes up after a good loaf.
- **No account, no server, works offline.** Low friction, private.

## What holds it back

1. **It is a planner that also teaches, not a teacher that also plans.** The teaching lives in nine guide pages under "help" (`#/guides`). During the bake, a step says *what* to do; the *why*, and what it should look like, are a tap or two away, and without a single photo: `images/` holds only the shot list (`images/README.md`), so every step shows a placeholder instead of what the dough should look like.
2. **Time is the only signal.** Apart from the end of bulk, steps become due by the clock. The starter's peak, the dough's rise and the shaped loaf's proof are never asked about, so the plan can't notice a cold kitchen or a sluggish starter until the loaf is already flat.
3. **No loop after the bake.** The finish asks "how did it come out?" (great / ok / bad). "Great" offers more water next time; "bad" does nothing. There is no "what went wrong", so the next bake repeats the same mistake. This is the heart of mentoring and it is missing.
4. **No sense of progress.** Bakes are a list (המאפייה). Nothing says "this is your third loaf; this time we work on shaping."
5. **Set-up before understanding.** The new-bake screen shows the plan first and the questions that change it (kitchen warmth, starter age, flour, water) below it, already answered with defaults. A first-timer sees a 3-day calendar before knowing why it takes 3 days.
6. **No starter path inside the app.** "I have no starter" leads to a guide page (`#/starter`, one to two weeks of daily feedings) but nothing tracks those days, though that is where many first attempts end.
7. **Reminders can't ring.** A web page can't set an alarm on a locked phone (researched; `docs/backlog.md`). The app offers calendar reminders instead. Any direction that leans on reaching the baker at the right moment needs a native shell or web push, which needs a server.
8. **Phone-only layout.** On a 1440 px screen it is a phone column in the middle; nothing uses the space (planning a week, reading a guide).

## Live bugs and rough edges (checked 17.12 on `main`, 6.11.1)

Both suites pass here: 36 engine tests and 97 browser tests. In my own walk-through at 320, 360, 390 and 1440 px (clock 17.12 at 19:00 and 23:40) there were no page errors and no horizontal overflow. What I did find:

- **Stale promise on the welcome screen.** Step 1 says "בוחרים מתי הלחם נכנס לתנור." (`welcome.how.1`, `js/texts.js:98`), and `index.html`'s description says the same, but since 6.10 the baker picks when they *eat*, not when the oven goes in.
- **The plan shows before the questions that shape it** (point 5 above): the defaults (kitchen warmth by month, starter "a week to two weeks") silently drive the first calendar the baker sees.
- **Bottom chrome takes 17% of a phone screen** on the new-bake screen: the save bar (73 px) plus the tab bar (67 px) on an 844 px screen.
- **Timer limit** (known, by design): no alarm when the phone is locked; covered by calendar reminders.

I did not test the live site itself (sourdough.amirnissim.com is outside this session's network) or on a real phone; all of the above is from the repository served locally in Chromium.

## What the field looks like (December 2026)

- **Step timers and planners:** Sourdough Sanity (iOS, free; guided flow with loud step alarms and a cold-proof path), Sourdough Timer (Android; plans backward from a bake time around sleep hours), FoolProof Bread (iOS; calculator, journal, video tutorials).
- **AI "crumb reading":** Crumb: AI Sourdough Coach (photo feedback on fermentation and crumb, starter health check, a five-chapter beginner course with quizzes; paid scans), Sourdo (crumb and starter photo analysis, chat), SourdoughGuru, Sourdough AI, Crumb Coach. Photo diagnosis after the fact is now common; nobody we saw closes the loop by changing the *next* plan.
- **The method serious home bakers use to read bulk fermentation:** dough temperature plus percentage rise, measured in a small "aliquot" jar; warmer dough needs less rise (about 30% at 27°C, 75–100% at 21°C, per The Sourdough Journey). No app we found is built around it.

The opening, then: **the only app that plans around your life *and* reads your dough *and* changes your next bake from how this one came out.** That is what a mentor does.

Sources: [Sourdough Sanity](https://apps.apple.com/us/app/id6769946306) · [Sourdough Timer](https://play.google.com/store/apps/details?id=com.sdtimer.free) · [FoolProof Bread](https://apps.apple.com/us/app/id6748894621) · [Crumb: AI Sourdough Coach](https://apps.apple.com/app/id6777581829) · [Sourdo](https://apps.apple.com/qa/app/sourdo-sourdough-crumb-reads/id6745407871?l=en-GB) · [The Sourdough Journey: percentage rise](https://thesourdoughjourney.com/the-mystery-of-percentage-rise-in-bulk-fermentation/)
