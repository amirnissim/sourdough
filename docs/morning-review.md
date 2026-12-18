# Morning review: three alternatives for the sourdough app

Written 18 December 2026 from branches `alt-a`, `alt-b`, `alt-c`, `docs/brief.md` and `docs/directions.md` (branch `claude/project-thread-7zen2d`). Screenshots are in `docs/morning-review/`.

## Recommendation

Build on **A, the coach**: it is the only alternative that keeps the live app's tested engine and its best idea (a plan built back from when you eat), and it adds what the brief found missing (checkpoints that ask what you see, a debrief that changes the next loaf, a path of first loaves), all without a server. Take two things from the others: **B's voice and judgment** (steps written as a mentor's sentences, delays explained by what they cost, a debrief that narrows in instead of swinging) and **C's jar measurement** as an optional, better end-of-bulk check for bakers willing to measure. Keep B's chat form for later: it is the closest to "remote mentoring", but it only works once messages can reach a locked phone, which needs a native shell or web push with a server.

## The three alternatives

### A. "המאמן" (the coach): the best version of today's idea

**Promise.** Your first sourdough loaves with a coach beside you: a plan built back from when you eat, every step taught, three moments where the app asks what you see in the dough and adjusts the plan, and after each loaf one change for the next.

**Open it.** `git checkout alt-a`, then `python3 -m http.server 8766` in the repo root and open http://localhost:8766/alt-a/. "מתחילים" starts from scratch; "צפייה בדוגמה" loads loaf 1 finished and loaf 2 at the end-of-bulk check. The dashed "הדמיה" button moves the simulated clock.

| Desktop | Phone |
| --- | --- |
| ![A desktop](morning-review/a-desktop.jpg) | ![A phone](morning-review/a-phone.jpg) |

- **Strongest point.** The loop closes inside a real plan: a "not yet" at a checkpoint says whether the fridge absorbs it or the meal moves, and the debrief's one change is applied to loaf 2's plan by itself (for example an hour more bulk, out of the fridge time). It sits on the live engine (`js/engine.js`), so the timings are the tested ones.
- **Biggest weakness.** It is the least new of the three and the densest: on a phone, a bake screen stacks the step, the change, the focus, the plan and the path of five loaves into one long scroll. Drawings stand in for every "what it should look like".
- **To become real.** Real photos for the steps and checkpoints (`images/README.md` has the shot list); the debrief rules and change sizes checked on real loaves (bulk +60 / −45 minutes are the builder's choices); a shorter phone screen during a bake; Amir's approval of every new text; merging into the live app's routes and tests instead of a separate folder.

### B. "שיחה עם נועה" (a mentor thread): a different way to solve the same problem

**Promise.** Your first sourdough loaf, baked with a mentor who writes to you at each step, answers what you see, and changes your next loaf from how this one came out.

**Open it.** `git checkout alt-b`, then `python3 -m http.server 8766` in the repo root and open http://localhost:8766/alt-b/?sample (bake 1 finished, bake 2 at the dough check) or http://localhost:8766/alt-b/?new. Add `&fast` to skip typing pauses. "לצעד הבא" in the striped bar jumps to the next message.

| Desktop | Phone |
| --- | --- |
| ![B desktop](morning-review/b-desktop.jpg) | ![B phone](morning-review/b-phone.jpg) |

- **Strongest point.** It feels like being taught, not scheduled. The mentor (labelled "מנטורית מדומה", rule-based) reasons like a baker: a late fold moves only the folds, not the end of bulk; a plan for a busy week avoids nights and work hours (Sunday to Thursday 08:00–18:00) and falls back to an overnight 1:5:5 feeding; when loaf 2 asks for the opposite of loaf 1's change, it goes half the way back.
- **Biggest weakness.** A chat is only as good as its timing, and a web page cannot write to a locked phone, so today Noa only "writes" while the page is open. Free text is a small decision tree; it answers about ten common problems and says so for anything else. It has its own simpler scheduling, not the live engine.
- **To become real.** Notifications at step times (native shell, or web push plus a server); real photos; a decision on free text (tappable topics only, or a language model behind Noa with the rules as guard rails, or a human mentor option); the live engine for amounts and timings; text approval.

### C. "מד הבצק" (the dough gauge): what someone would build if this app had never existed

**Promise.** The dough, not the clock, says when it's ready: a jar of dough, a ruler and the dough's temperature give a target rise and a "ready between" window that narrows with every measurement, and the rest of the bake is planned from that window.

**Open it.** `git checkout alt-c`, then `cd alt-c && python3 -m http.server 8790` and open http://localhost:8790. It opens on a sample bake in bulk fermentation at a simulated 15:10; "+15 דקות", "+1 שעה" and "איפוס" are in the demo strip.

| Desktop | Phone |
| --- | --- |
| ![C desktop](morning-review/c-desktop.jpg) | ![C phone](morning-review/c-phone.jpg) |

- **Strongest point.** It is the only one that knows how the dough is doing. A cold kitchen or a slow starter shows up as "slower than expected" hours before the loaf comes out flat, and moves the shaping and oven windows and "פנויים עד" (free until) with each measurement. Its main screen is a real instrument, and it is the most distinct design of the three.
- **Biggest weakness.** It asks for discipline a first-timer may not have: a second jar, a ruler, a thermometer and a measurement about every hour. And the model is not validated: the target rise comes from a published rule of thumb, but the rates, lags and band width are the builder's assumptions. It teaches less than A or B outside bulk fermentation, and offers one recipe only.
- **To become real.** Validate the model on real bakes at different kitchen temperatures and flours; read the rise from a photo of the jar next to a printed scale; reminders for the next measurement (native shell or web push); real photos for the poke test and crumb; recipe choice.

## Side by side

| | Today (6.11.1, `main`) | A. Coach | B. Mentor thread | C. Dough gauge |
| --- | --- | --- | --- | --- |
| Core idea | A planner from when you eat | The planner as a teacher, with a path of loaves | The whole bake as a conversation | An instrument that reads the dough |
| Main screen | New bake: eat time and a 3-day calendar | "Today": one card, the thing to do now | The thread, with a pinned "next" card | A jar gauge: rise now, target, ready window |
| What decides the next step | The clock (plus "is the dough ready?" at the end of bulk) | The clock and three picture checkpoints | Messages on time and three picture checkpoints | Measured rise against a target for the dough's temperature |
| Teaching | Nine guide pages under help | Each step: what, why, how you know; one focus per loaf | The mentor explains in the message; "למה?" on every step | A method page and "why?" by the target |
| After the bake | Great / ok / bad; "great" offers more water | Picture debrief, one cause, one change applied to the next plan | Picture or photo debrief, one change, converges over loaves | Crumb picture; next target ±10% |
| Busy schedule | Strong: backward plan, flexible vs fixed stages | Strong: same engine, a day strip, choices that keep nights free | Strongest: work hours and nights avoided, overnight feeding | Windows and "free until" from the forecast; fridge absorbs the night |
| No starter yet | A guide page | A tracked starter path | Daily check-ins until it doubles twice | Not covered (starts from a ready starter) |
| Engine | `js/engine.js` | Live engine, imported | Its own, simpler | Its own rise model |
| Tests (run 18.12, this review) | Not re-run; the brief reports 36 + 97 passing | 7 logic tests pass; journey script passes (12 checks) | 13 engine tests pass | 13 pass (11 model, 2 Playwright journeys) |
| Desktop | Phone column in the middle | Two panes: plan and step | Thread beside a plan panel | Gauge beside chart and plan |
| Needs a server to fulfil its promise | No | No (reminders would help) | Yes, for messages that arrive on time | No (reminders would help) |

## Good ideas worth combining

1. **A's path of five loaves, each teaching one skill**, as the sense of progress the brief found missing.
2. **A's three questions, one per screen, before the plan**: fixes the brief's "plan before the questions that shape it".
3. **The debrief's one change, carried into the next plan** (all three), with **B's rule of going half the way back** when results flip.
4. **C's target rise by dough temperature, measured in a jar**, as an optional upgrade of the end-of-bulk checkpoint, with C's "ready between" window replacing a fixed "not yet, 30 minutes".
5. **B's busy-week rules**: no steps in work hours, an overnight feeding at a higher ratio when the usual one would fall at night.
6. **B's delay logic**: a late fold doesn't move the end of bulk; every delay says what it costs and whether the meal moves.
7. **A's day strip**: one bar per day, nights shaded, answers "which evenings does this take?" at a glance.
8. **B's tappable common problems** ("הבצק דביק", "הבצק לא תופח"…) as a help entry point, without free text.

## Assumptions, what doesn't work, what couldn't be verified

- **Verified here:** every alternative's own tests pass (counts above); each opens at 390×844 and 1440×900 in Chromium with no page errors and no horizontal overflow on its first screen; A's whole-journey script passes. I did not change the alternatives.
- **Not verified:** none was tried on a real phone or in a real kitchen, no baker has used any of them, and none of the live site was checked (sourdough.amirnissim.com is outside this session's network; the brief has the same limit). The fermentation numbers, debrief rules and C's rise model are rules of thumb or the builders' choices, not measurements.
- **Doesn't work in any of them:** reminders that ring on a locked phone; reading a photo (photos are stored, not analysed); real pictures (all are labelled drawings). B's mentor is rule-based and labelled so. Clocks are simulated and labelled.
- **Assumptions:** one 350 g loaf at 70% water in a 21–22°C December kitchen for the sample data; Hebrew screens following `docs/style.md`; every new Hebrew text is a proposal awaiting Amir. C uses "תפיחה" as the stage name, following the style guide rather than the directions doc. The three were built without looking at each other, so they repeat some ideas independently (picture checkpoints, one change per loaf).
- **Noticed in review:** C's time ranges read "20:33–17:47" on screen because of right-to-left order; worth checking with a Hebrew reader whether that reads naturally.

## Decisions for Amir

1. **Which direction is the base?** Recommended: A, with B's voice and delay rules and C's jar as an option.
2. **Reminders that ring:** stay a web page with calendar reminders, or add a native shell or web push (which means a small server and breaks "no server")? B depends on it; A and C would gain from it.
3. **Photos:** shoot the list in `images/README.md` (all three use drawings in place of every "what it should look like").
4. **The voice:** a named mentor ("נועה") or the app speaking in the plural impersonal of `docs/style.md`? And free text: topics only, or a language model later?
5. **Measuring the dough:** ask every baker for a jar and a thermometer (C), offer it as an option, or keep pictures only?
