# Design board tools

These scripts put screenshots of the live app on the design board (a Claude Design canvas artifact; `CLAUDE.md` has its link and slug), as a new page Amir can comment on. Page `v611` was made this way, and `v611.json` is its spec.

## Steps for a new page

1. **Serve the repo root** on port 8766:

   ```sh
   python3 -m http.server 8766 --directory .
   ```

2. **Take the screenshots.** The script needs Playwright, the same setup as the browser tests. Update its steps first if screens or flows changed.

   ```sh
   python3 tools/board/shots.py /tmp/board/shots
   ```

   This writes `<key>.jpg` and `shots.json` to the folder.

3. **Look at the shots before uploading.** Check that no toast covers a screen and that every sheet is open where it should be.

4. **Download the board.** Read the artifact's `project/canvas.json` with the artifact tools, and note the version, which you need as `base_version` when you publish. Save it in a local `project/` folder.

5. **Upload the images.** Upload each `.jpg` with `upload_asset` and note the blob id it returns.

6. **Write the spec.** Copy `v611.json` and set:
   - the page id and name;
   - the label;
   - `shots`, the path to `shots.json`;
   - `assets`, each key's blob id;
   - `rows`, a title and the shot keys for each row;
   - optionally `note`, a sticky note.

7. **Build the artboards.**

   ```sh
   python3 tools/board/make_boards.py spec.json path/to/project
   ```

   This writes `<page>-<key>.dc.html` for each shot and updates `canvas.json`.

8. **Publish.** Send the new `.dc.html` files and `canvas.json` with `publish_files`: patch mode, with `base_version`, and each file `as` `project/<name>`.

## Board conventions

- The newest page goes first and the board opens on it. Older pages stay as they are.
- Each artboard is 390 px wide, the width of a phone screen. A tall screen gets an artboard as tall as the page.
- Rows read right to left, numbered in reading order, with a title above each row.
- Hebrew titles and notes are fine: they are what Amir reads on the board.
