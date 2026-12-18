# Improve rounds: alternative B ("שיחה עם נועה")

Each round: the prototype used in Chromium (Playwright) at 1440×900 and 390×844, from a new conversation and from the sample thread, then critiqued as a first-time baker, a senior designer and a senior engineer. Screens from `alt-b/tools/shoot.mjs`; page errors and horizontal overflow are checked on every run.

## Round 1

Found:
- **First-time baker (big):** at a checkpoint on the phone, Noa's question scrolled out of view behind four tall picture cards (two rows, two-thirds of the screen). You saw pictures with no question.
- **First-time baker:** the plan listed stage names (רענון, האכלה…) that mean nothing yet; nothing said what happens at each.
- **First-time baker:** nothing showed that you can write to Noa; the composer looked decorative unless a prompt was open.
- **Designer:** the pinned card took three lines on the phone; the eat time sat on its own line.
- **Engineer:** the thread scrolled to the bottom before the reply dock was rendered, so the scroll position was computed against the old dock height. `?fast` did not skip the typing animation after the first render.
- **Engineer (found while building, fixed before this round):** the debrief stored the bulk change in minutes and the planner read it as milliseconds, so "longer bulk" never reached bake 2. Caught by reading the sample thread's times.

Changed:
- Scroll happens after the whole render; checkpoint cards are one row of four small cards on the phone.
- Each plan row has a one-line purpose ("מעירים את המחמצת", "ערבוב וקיפולים"…).
- When nothing is asked, a row of common questions ("שאלה לנועה?") sits above the composer.
- Compact pinned card on the phone; `?fast` now disables the typing animation throughout.

## Round 2

Walked the paths off the happy line: no starter (grow one from scratch, day by day), "מועד אחר" (pick a day and an hour), "לא בבית" and "עוד לא" on a fold, and free text Noa doesn't know.

Found:
- **Engineer / baker (big, wrong advice):** a late fold pushed the end of bulk fermentation, and with it shaping, by the same hour, and took the hour from the fridge. Dough keeps fermenting whatever the baker does, so this taught something false. Delays before mixing are different: there the whole chain really moves.
- **First-time baker (big):** asking to eat on Saturday at 08:00 from Thursday evening was refused as "too close", although a baker would do it with an overnight final feeding at a higher ratio. The planner only knew one feeding ratio, so any plan that needed a feeding at night failed.
- **First-time baker:** "נגדל מחמצת" at 04:30 sent day 1 immediately, in the middle of the night. Noa had promised never to write at night.
- **Designer:** the starter-growing days carried the "רענון" stage chip, which is a different thing (waking a mature starter).
- **Engineer:** postponed steps landed on odd minutes (16:36) because the new time was computed from the current second.

Changed:
- A late fold (or the salt) moves only the remaining folds, capped half an hour before the dough check; Noa says the check stays at its time. A late feeding or mixing still comes out of the fridge time. Tests cover both.
- The planner falls back to an overnight 1:5:5 final feeding (about 1.8 times slower to peak) when the usual one would fall at night; the feeding message says why the ratio is high. Test added.
- Starter day 1 waits until 08:00 at night, and Noa says when she will start.
- New "מחמצת" stage chip for the growing days; postponed steps round to five minutes.
- Engine tests: 12, all passing.

## Round 3

Ran the sample to the end of bake 2 with the opposite result of bake 1 (dough over-risen, flat loaf), started bake 3, reloaded the page, and checked 320 px.

Found:
- **Senior baker / engineer (big):** the debrief swung back and forth. Bake 1 (tunnels) added 45 minutes of bulk; bake 2 (over-risen, flat) took the same 45 away, so bake 3 would repeat bake 1. A mentor narrows in; the rules only reacted to the last loaf.
- **Engineer:** reloading a `?sample` or `?new` link threw the conversation away and rebuilt it, so the link given to Amir would lose progress on every refresh.
- **First-time baker:** after a finished bake the side panel said "the plan appears after Noa's four questions", which is wrong for a returning baker.
- **Designer:** the "flat loaf" drawing sat at the bottom of its frame, leaving a gap in the debrief card.
- Checked and fine: no horizontal overflow at 320 px, no page errors, the conversation and simulated clock survive a reload.

Changed:
- When a loaf asks for the opposite of the last bulk change, Noa goes half the way back (rounded to five minutes) and says so: "באמצע בין השניים". Test added (13 engine tests).
- `?sample` and `?new` act once and are removed from the address; reload continues.
- Panel text for the next bake; the flat-loaf drawing is centred.

## Round 4 (stop)

Used it without `?fast` (the real typing pauses), by keyboard, and re-shot every screen at both sizes for `alt-b/screenshots/`.

Found:
- **First-time baker (small):** a brand-new conversation appeared all at once; the typing pause only started after the first tap. Fixed: a new conversation now types out Noa's first messages; a saved one opens as it was.
- Checked and fine: quick replies wait until Noa has finished "typing"; Tab reaches the replies in order; no page errors or overflow at 320, 390 and 1440 px; 13 engine tests pass.

Nothing important left that the prototype itself can fix. What remains is structural and is listed in `README.md` under "What it needs to become real": messages that reach a locked phone, real photo reading, and texts Amir has approved.
