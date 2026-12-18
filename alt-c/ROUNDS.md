# Improve rounds: alternative C, "מד הבצק"

Each round: use the prototype in Chromium (Playwright) at 390×844 (phone) and 1440×900 (desktop), walk the whole journey (sample bake in bulk → measure → shape → fridge → poke test → oven → result → log → new bake from feeding), and critique it as a first-time baker, a senior designer and a senior engineer. Fix the biggest issues, then repeat.

## Round 0: first build

Built the main journey with sample data, the rise model (`js/model.js`, 11 node tests) and the drawings. First look at desktop showed a broken layout: the `<main>` element carried the route name `gauge` as a class, so it picked up the gauge's grid. The chart's labels were unreadable on a phone (a 640-wide drawing scaled to 340 px), and the jar's `0%` label was cut off by RTL text direction inside the SVG. Fixed all three before round 1.

## Round 1

**First-time baker**
- I land in the middle of someone's bake and see a jar with a ruler. Nothing says why a jar, or what I am measuring. *(biggest)*
- Dragging a marker on a picture to a height of "5.6" with a finger is fiddly; my real ruler gives a number, and I'd rather type it.
- I dragged by mistake and saved. There is no way to take it back.
- Fold 3 was due an hour ago and the screen just says "ב־14:10".

**Senior designer**
- The readout stacks five lines (target, dough temperature, the nudge, pace); the nudge and "why" belong on one line with the temperature.
- The demo strip wraps to two lines on a phone and takes 70 px.
- The jar, the core metaphor, is narrower than the number on a phone.
- A "—" in the "free until" cell once the window has started reads as missing data.

**Senior engineer**
- The clock re-renders the screen every minute, which throws away values typed into the steppers on the mix and feed screens. *(bug)*
- No browser test of the journey: every screen change risks breaking a step nobody clicks.
- Stepper text was built by regex on `textContent`, and the units (cm, °) came out in the wrong order in RTL.

**Changed**
- A first-visit card, "איך המד עובד", three lines and "הבנתי", on the gauge and the empty screen, linking to the method page. "למה?" next to the target links there too.
- The measure sheet has a cm stepper (0.1 cm) next to the draggable jar, kept in sync both ways; the jar also answers arrow keys (role slider).
- The newest measurement has "מחיקה".
- Stepper values live in a `form` map, cleared when the phase changes, so the minute refresh no longer resets them. Units render with `<bdi>`.
- Due fold says "עכשיו"; empty "free until" cells are hidden; demo strip is one line on phones; jar column 46%.
- `tests/e2e.test.mjs`: the whole journey at phone and desktop size in Playwright, failing on any page error or horizontal overflow. 13 tests pass (11 model, 2 journey).

## Round 2

**First-time baker**
- The gauge tells me when the dough is ready, but not what that means for my evening and tomorrow. The promise was "planning falls out of the prediction", and on screen it doesn't. *(biggest)*
- On the starter gauge I can't see how far away the bread is at all.

**Senior designer**
- On a wide screen the jar is under 300 px tall next to a 120 px number; the instrument should lead.
- The log's six columns don't fit a phone; the last column ("הלחם הבא", the point of the log) scrolled out of view.
- A note under the new plan card picked up the dark pill style of `.small` buttons (class clash).

**Senior engineer**
- The first version of the plan put the oven window at 01:47 at night. The fridge is the buffer (8–16 hours), so the window has to skip the night.
- No new bugs from round 1; the journey test and the 11 model tests still pass.

**Changed**
- A "המשך האפייה" card on the gauge: ערבוב (starter phase only), עיצוב, תנור and לחם לפרוסה, each as a window derived from the current forecast, moving with every measurement. In the starter phase the bulk part comes from the prior at kitchen temperature + 1°. The oven window starts no earlier than 07:00.
- Jar up to 440 px tall on desktop.
- Log on phones: five columns, with the next-bake change shown under the result.
- Class clash fixed (`.muted.fine`).

## Round 3

**First-time baker**
- I can't stop a bake. With the sample bake running there was no way to start my own; "לחם חדש" only appears when nothing is in progress. *(biggest)*
- I forgot to measure for three hours and the dough went 15 points past the target. The screen said "ready to shape", the same as a dough right on target; it should tell me I'm late and what to do differently.
- The finish line "22° · 85% / 77% · אוורירי" read backwards in RTL (the two percentages swap places).

**Senior designer**
- The "slower than expected" pill stayed on the ready screen, where it no longer means anything.
- Confirmations all had "סיימתי" as the yes button, also for resetting the demo and abandoning a bake.

**Senior engineer**
- The journey test didn't cover abandoning a bake; added. 13 tests pass (11 model, 2 journey at phone and desktop size), no page errors, no horizontal overflow.

**Changed**
- "ביטול הלחם" under every in-progress screen, with a confirmation ("מחיקה" / "חזרה").
- Past the target by 15 points or more: "הבצק עבר את היעד", in the warm colour, with "מעצבים עכשיו" and a lesson for next time.
- Finish line written as a sentence: "בצק ב־22°. תפח 85%, היעד היה 77%. אוורירי."
- Pace pill hidden once ready; each confirmation names its own action.

## Round 4

Walked the whole journey again at both sizes after round 3, critiquing the same three ways. What I noticed was small: the intro card on desktop runs the full width; the poke test pictures are simple drawings; the jar marker's knob can cover the target label when they meet. None blocks the journey or misleads the baker, so I stopped here. The larger gaps are listed in the README under "What it needs to become real".
