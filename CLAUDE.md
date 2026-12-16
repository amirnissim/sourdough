# Working on this repo

Read this first. It holds the working rules Amir (the owner) set over many sessions, and what you need to know to pick up the work. `README.md` describes the code; `docs/backlog.md` lists what is open.

## Language

- **Chat with Amir in Hebrew.**
- **Everything in the repo is in English**: code, comments, commit messages, `CHANGELOG.md`, `README.md`, this file, test names.
- The exceptions are the site's own Hebrew texts (`js/texts.js`, `index.html`, the manifest) and `docs/style.md`, the Hebrew writing guide for those texts.

## How Amir works

- **Ask, don't build, when he asks.** A question ("אפשרי?", "מה אתה חושב?", "ברור?") gets an answer, then wait. "אל תבנה" means design or propose only. When he asks for a design or a plan, wait for his approval before building. "תבנה ותעלה" means build and publish.
- **Mocks** go inline in the chat (visualize widgets) or on the design board (below).
- **Texts**
  - Every text follows `docs/style.md`: written, high-register Hebrew, concise, plural impersonal address ("מערבבים"), no filler words.
  - Don't reword existing texts he didn't ask about.
  - Any new wording is a proposal. List it for his approval; the content must be his.
  - Terminology is fixed. Stages (שלב): רענון, האכלה, בצק, עיצוב, תנור. Steps (צעד) sit inside stages. See the terms table in `docs/style.md`.
- **The app never marks a step on the user's behalf.** Only the user marks steps done.
- **Links have no underline.**
- **Privacy:** never put Amir's phone number anywhere. Contact is WhatsApp username `amirnissim` and amir@amirnissim.com.
- **The texts Google Doc** (README, "Editing the texts") is on hold. Ignore it until Amir says otherwise; edit `js/texts.js` directly.

## Publishing

Every change is published as a new version, unless Amir says not to publish:

1. Bump `APP_VERSION` in `js/version.js` and `VERSION` in `sw.js` to the same number (`'vX.Y.Z'` in sw.js), so phones load the new files.
2. Add an entry at the top of `CHANGELOG.md`, under `# Versions`, in the existing style: what changed for the user, the new Hebrew texts quoted, and the test counts.
3. Run both test suites (below). All must pass.
4. Commit to `main` with a message starting with the version (`6.11.0: loaves baked in rounds; ...`) and push. GitHub Pages serves `main` at https://sourdough.amirnissim.com within a minute or two.

Versioning: a new feature bumps the minor version; a fix, a text change or a change with nothing new on screen bumps the patch.

## Tests

```sh
# Engine: 36 tests, Node's built-in runner
TZ=Asia/Jerusalem node --test tests/*.test.mjs

# Browser: 97 tests, pytest + Playwright (phone viewport, fake clock, fails on any page error)
pip install pytest playwright && python3 -m playwright install chromium
python3 -m pytest tests/e2e -q -p no:cacheprovider
```

- `tests/e2e/conftest.py` has an `App` helper: `start`, `go`, `at` (set the fake clock), `new_bake`, `mark_before`, `mark_all`, `open_stage_of`, `store`, `bake`, `steps`, `step`.
- `tests/e2e/legacy/` holds the 73 archived one-off scripts. They are not run (`collect_ignore`). `tests/e2e/INVENTORY.md` maps each one to the test that covers it now.
- GitHub Actions (`.github/workflows/tests.yml`) runs both suites on every push.
- When a change moves times or texts, update the expected values in the tests, and add a test for each new feature.
- For a quick look at the site: `python3 -m http.server 8766` in the repo root, then open http://localhost:8766.

## Code notes

The README's file table has the layout. Things that are easy to miss:

- **No build step.** The site is static ES modules with hash routes (`#/mine`, `#/newbake`, `#/bake`, the guide pages; see `ROUTES` in app.js), and every screen is rendered from `js/app.js`.
- **Every word on screen lives in `js/texts.js`**, as `[ID, where, text]`. `tools/tedit.py` edits it by key from a JSON list of operations: `["set", key, text]`, `["del", key]`, `["add", afterKey, key, where, text]`.
- **The plan being prepared** (`st`) is kept in localStorage as a query string. Its keys: `s` kitchen season, `a` starter age, `m` baking method, `mx` hand or mixer, `n` loaves, `sz` size, `k` loaves in the oven together, `f` flour, `wl` water level, `d`/`t` oven day and time, and the optional tuning `fr` fridge time and `r` final feeding ratio (see `fromQuery`). Shared links carry the same keys.
- **Eating time and oven time.** Internally the plan is anchored to the oven time (`st.day`/`st.time`). The user picks when they eat: eat = oven + total baking time (all rounds) + 120 minutes (`eatOffset`, `eatOf`, `ovenFor` in app.js). Suggested times round up to the half hour.
- **Oven rounds.** `ovenRounds()` in `js/engine.js` splits the loaves into rounds of `k`. Between rounds the oven heats again for 10 minutes for a pot and 5 for a tray or a stone (`METHODS[].reheat`).
- **Started bakes are frozen.** Once a bake starts, its times are stored on the phone and never recalculated. `js/bakes.js` works out where a bake stands from the clock and the marks.
- **Flexibility.** Stages that can move (רענון, האכלה, תנור) are dashed in the calendars; בצק and עיצוב are solid. See `FLEX_OF` and `flexSheet` in app.js.
- **The timer button** (for waits of three hours or less) can't set a phone alarm from a web page. It explains that a full app is coming and offers a calendar reminder: a Google Calendar template link on Android, and an .ics download elsewhere. This was researched in depth; see `docs/backlog.md` before reopening it.
- **Photos** are kept in IndexedDB, shrunk to 1200 px. There is one file input without `capture`, so the phone offers both camera and gallery. With `capture`, Android Chrome may kill the page while the camera is open.

## Design board

Amir reviews screens and leaves comments on a design board, a Claude Design canvas artifact:

- URL: https://claude.ai/artifact/EDy9n39rr5xio2siTAGdkL
- Slug: `6b165511-9809-47ac-a335-49f170430949`
- Pages: `v611` "גרסה 6.11 (15.12)", 23 screenshots of version 6.11 in four rows. `v60` "עיצוב 6.0 (7.12)", the earlier mocks.

How it works:

- **Comments.** When Amir says his comments are ready, read them (`read_all_comments` on the slug). Then summarize them and propose fixes before building anything.
- **Files.** The board's files are under `project/`, and `project/canvas.json` is the index (pages, boards, order, notes). Images are uploaded as assets and referenced as `/_blob/<id>`.
- **Publishing.** Publish with `publish_files` in patch mode, with the current `base_version`.
- **Updating for a new version.** `tools/board/README.md` explains how to make the screenshots and the artboards for a new page.

## Open work

See `docs/backlog.md`.
