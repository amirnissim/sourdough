# Alternative C: "מד הבצק" (the dough gauge)

A prototype built overnight on 17–18 December 2026 for the "three alternatives" exercise (spec: `docs/directions.md`, section C, on branch `claude/project-thread-7zen2d`). It shares no code with the live app or the other alternatives.

**The promise:** the dough, not the clock, says when it's ready: a jar of dough, a ruler and the dough's temperature give a target rise and a "ready between" window that narrows with every measurement, and the rest of the bake is planned from that window.

## How to open it

```sh
git checkout alt-c
cd alt-c && python3 -m http.server 8790
# open http://localhost:8790 (desktop or a phone-sized window)
```

It opens on a sample bake already in bulk fermentation, at a simulated 15:10. "+15 דקות" / "+1 שעה" move the simulated clock; "איפוס" restores the sample data. Data stays in the browser's localStorage.

## The journey

Feed the starter → starter gauge (target: doubled) → mix (recipe card for one 350 g loaf, set up the jar, dough temperature) → bulk gauge (folds, measurements, forecast, "the rest of the bake") → shape → fridge window and the poke test (three pictures) → oven → "how did it come out?" (three crumb pictures) → one line in the log, and the next bake's target moves by ±10%.

## What's simulated or estimated (also labelled on screen)

- **The clock** (demo strip at the top).
- **The dough in the measure sheet's jar picture.** It follows a hidden pace the model doesn't know (the sample bake is 15% slower than the model's first guess), so you can see the forecast learn. "לסמן לפי הציור" snaps the marker to it. In real use the baker reads a ruler on a real jar.
- **The rise model** (`js/model.js`). Target by dough temperature from a published rule of thumb (The Sourdough Journey: about 30% at 27°C, 75–100% at 21°C; ±10% after an over- or under-fermented loaf). The rates, lags, "twice as fast per 10°C" and the band width are my own assumptions, not measured. Labelled "הערכה".
- **The sample bakes** (labelled "דוגמה" in the log). The drawings stand in for photos.

## Tests

```sh
node --test tests/*.test.mjs   # 11 model tests + the journey in Playwright at 390 px and 1440 px
```

13 of 13 pass (last run 18.12). The journey test fails on any page error or horizontal overflow.

## Files

| File | What |
| --- | --- |
| `js/model.js` | Target rise, rate fit, forecast band, next-bake nudge, recipe. Pure, tested. |
| `js/app.js` | Every screen, rendered from the state; hash routes `#/`, `#/log`, `#/how`, `#/new`. |
| `js/store.js` | localStorage, the simulated clock, sample data, the simulated dough. |
| `js/draw.js` | SVG: the jar, the chart, poke and crumb pictures. |
| `js/texts.js` | Every Hebrew word on screen. All are proposals for Amir. |
| `ROUNDS.md` | The improve rounds: critique and what changed. |
| `screenshots/` | Phone (390×844) and desktop (1440×900) at 2×. |

## Strongest point, biggest weakness

- **Strongest:** it is the only direction where the app knows how the dough is doing. A cold kitchen or a slow starter shows up as "15% slower than expected" and moves the shaping and oven windows hours before the loaf comes out flat, and the result changes the next bake's target.
- **Biggest weakness:** it asks the baker for discipline: a second jar, a ruler, a thermometer, and a measurement every hour. A first-timer who won't do that gets only a forecast from temperature. And the model is not validated: nobody has baked with these numbers yet.

## What it needs to become real

1. Validate the model on real bakes (a few dozen jars at different kitchen temperatures and flours) and tune the rates and band.
2. Measuring from a photo of the jar next to a printed scale, instead of reading a ruler.
3. A reminder at "המדידה הבאה" and "פנויים עד": needs web push or a native shell (see `docs/backlog.md` on alarms).
4. Real photos for the poke test and crumb choices.
5. Choice of recipe (flour, water, loaf size); the prototype has one loaf at 70% water.

## Decisions and assumptions

- Stage names follow `docs/style.md` (תפיחה, not "התפחה" as in the directions doc): מחמצת, תפיחה, עיצוב, מקרר, תנור.
- Time on the chart runs left to right, a chart convention kept in RTL.
- The oven window never starts before 07:00; the fridge (8–16 hours) absorbs the night.
- Pushed to branch `alt-c` as asked.
