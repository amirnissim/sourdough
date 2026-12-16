# מחשבון מחמצת

A small static site that plans a sourdough bake **backwards**: you choose when you eat the bread, and it builds the whole schedule (starter wake-up feedings, final feeding, mixing, folds, shaping, fridge, bake) around your sleep and work hours.

Live at **https://sourdough.amirnissim.com** (GitHub Pages). Working on it, by hand or with Claude: start with `CLAUDE.md`; open work is in `docs/backlog.md`. Version 2: aimed at first-time bakers, with a path for people who already have a starter.

## Run locally

No build step. Any static server works:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Tests

Two kinds, both run by GitHub Actions on every push (`.github/workflows/tests.yml`):

**Engine** – the recipe, the schedule and how a bake is tracked (`js/engine.js`, `js/bakes.js`), plain JavaScript with no DOM, on Node's built-in runner:

```sh
TZ=Asia/Jerusalem node --test tests/*.test.mjs
```

**Browser** – the site itself in Chromium, on a phone-sized screen with a fake clock, from a first visit through a whole bake (`tests/e2e/`). Each test starts its own local server and fails on any page error:

```sh
pip install pytest playwright && python3 -m playwright install chromium
python3 -m pytest tests/e2e -q
```

`tests/e2e/INVENTORY.md` maps every earlier one-off browser script to the test that now covers it, or to why it no longer applies.

## Where things are

| File | What's in it |
| --- | --- |
| `index.html` | Page shell |
| `css/style.css` | Styles. Clay & linen palette; the season toggle switches colors via `body[data-season]` |
| `js/engine.js` | Recipe (baker's percentages), feeding ratios and times, backward scheduling, conflict check against the weekly routine, alternative suggestions |
| `js/texts.js` | **Every word on the site**, in sections by screen: `[ID, where it appears, text]`. `{n}`, `{time}` and the like are filled in by the site |
| `js/store.js` | What stays on the phone: the plan being prepared, previous bakes (local storage) and their photos (IndexedDB, shrunk to 1200 px) |
| `js/content.js` | How the texts are arranged: photos, lists, guide links, WhatsApp username. `SHOW_PLACEHOLDERS` hides the empty photo slots |
| `js/bakes.js` | Bakes side by side: storage, where each bake stands by the clock (times at home, times counted from what was done), delays that come out of the fridge time first |
| `js/app.js` | Screens and navigation: bottom tabs (welcome, המאפייה lists, help), a page per bake that follows the clock (actions, timers, ⋮ menu), live bar, new bake (when we eat, the plan and the recipe on one screen), plan, full-screen baking mode, recipe, guide pages; share link, calendar export |
| `js/ics.js` | Calendar (.ics) export with a reminder for each hands-on step |
| `tests/engine.test.mjs` | Engine tests |
| `images/` | Photos. Drop `<name>.jpg` here and it shows up; see `images/README.md` for the shot list |
| `tools/` | `tedit.py` edits `js/texts.js` by key; `board/` puts screenshots on the design board; `texts-export.mjs`, `texts-import.mjs` and `texts-docsync.py` sync the texts Google Doc (on hold) |
| `js/version.js` | The version shown at the bottom of the help screen |
| `sw.js`, `manifest.webmanifest`, `icons/` | Add to home screen and offline support |
| `CHANGELOG.md` | What changed in each version |
| `CNAME` | Custom domain for GitHub Pages |

## How the plan is built

- Times come from the spec: one value per range (the middle) for each season. See `SEASONS` and `RATIO_HOURS` in `js/engine.js`.
- The baker picks when they eat; the oven time is two hours plus the baking (all rounds) before that. The plan is anchored to the oven time and built backwards. The fridge window (6 hours up to 18–24, depending on whole-wheat share) and the final feeding ratio are the two flexible parts.
- Hands-on steps are checked against sleep and work hours. Folds may slide ±15 minutes. If something clashes, the plan page offers the closest alternative (fridge time and/or feeding ratio).
- Wake-up feedings: 1, 2 or 3, depending on how long the starter sat in the fridge.
- The whole plan lives in the URL, so a shared link opens the same plan. The last plan is also kept in the browser.
- "Start baking" freezes the plan's times on the phone (the active bake). Reloading, going back or opening the site later never recalculates them; opening the site with no address goes straight to the current step.
- Water starts at 70% and goes up one level at a time (70 → 72 → 75 → 78 → 82%; regular flour stops at 75%).

## Editing the texts

On hold for now: texts are edited directly in `js/texts.js` (with `tools/tedit.py`). The flow below is kept for when the Google Doc is used again.

The texts are edited in a Google Doc, one table per screen (where it appears | text | ID).

1. Export: `node tools/texts-export.mjs > /tmp/texts.html`, then upload it to Google Drive as a Google Doc.
2. The writer edits in Suggesting mode. Amir accepts or rejects the suggestions.
3. Import: save the doc's Google Docs API JSON (`documents.get`) to a file and run `node tools/texts-import.mjs doc.json --dry` to see the changes, then without `--dry` to write them. Rows whose `{placeholders}` changed are refused and listed; pending suggestions are ignored. `index.html` and the manifest are updated too.
4. Bump the version (below), run the tests, commit.

When the site's texts change in code (new screen, reworded label), bring the doc up to date in place, so the link stays the same: `node tools/texts-dump.mjs > texts.json`, then `python3 tools/texts-docsync.py content doc.json texts.json` (new words, new rows, new sections) and, after reading the doc again, `python3 tools/texts-docsync.py style doc.json texts.json` (colors, widths, direction). Each prints the arguments for one `update_doc` call. Rows with a pending suggestion are skipped.

## Versions

On every change: bump `APP_VERSION` in `js/version.js`, set `VERSION` in `sw.js` to the same number (so phones load the new files), and add a line to `CHANGELOG.md`.

## Deploy (GitHub Pages)

1. Push to `main`.
2. Repo **Settings → Pages**: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Custom domain `sourdough.amirnissim.com` (already in `CNAME`), then turn on **Enforce HTTPS** once the certificate is ready.
4. DNS: `CNAME sourdough → amirnissim.github.io`.

## Writing texts

Every text follows `docs/style.md`: written Hebrew, plural address, short buttons, maqaf after prefixes, one term per concept.
