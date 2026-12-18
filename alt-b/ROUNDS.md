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
