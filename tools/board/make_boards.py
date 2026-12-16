"""Build a design board page from screenshots: one artboard per shot, laid out in rows, right to left,
numbered in reading order.

Usage: python3 tools/board/make_boards.py SPEC.json PROJECT_DIR

PROJECT_DIR is a local copy of the board's project/ folder, with canvas.json read from the artifact
just before. The script writes <page>-<key>.dc.html files there and updates canvas.json in place.

SPEC.json:
{
  "page": "v612", "pageName": "גרסה 6.12 (20.12)",
  "label": "צילום מסך מגרסה 6.12",
  "shots": "path/to/shots.json",          # from shots.py: [{key, title, h}]
  "assets": {"01-welcome": "<blob id>"},  # from upload_asset, one per shot
  "rows": [["תכנון: ...", ["01-welcome", "02-bakery"]], ...],
  "note": "optional sticky note text, shown at the right of the first row"
}

The new page goes first in the page list and becomes the page the board opens on. Older pages stay.
"""
import json, os, sys

W, PHONE_H, GAP_X, GAP_Y, TITLE_ABOVE = 390, 844, 80, 420, 300

ARTBOARD = '''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
a{{color:#6A5040}}a:hover{{color:#4B3E36}}
</style>
</helmet>
<main style="width: {w}px; height: {h}px; overflow: hidden; background: #F2ECE6"><img src="/_blob/{blob}" alt="{title}: {label}" style="display: block; width: {w}px; height: {h}px"></main>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
'''


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def main(spec_path, project):
    spec = json.load(open(spec_path, encoding='utf-8'))
    shots = {s['key']: s for s in json.load(open(spec['shots'], encoding='utf-8'))}
    canvas_path = os.path.join(project, 'canvas.json')
    canvas = json.load(open(canvas_path, encoding='utf-8'))
    page = spec['page']
    per_row = max(len(keys) for _, keys in spec['rows'])
    width = per_row * W + (per_row - 1) * GAP_X
    right = width - W

    canvas['pages'] = [{'id': page, 'name': spec['pageName']}] + [p for p in canvas['pages'] if p['id'] != page]
    canvas['boards'] = {k: v for k, v in canvas['boards'].items() if v.get('page') != page}
    canvas['notes'] = {k: n for k, n in canvas.get('notes', {}).items() if n.get('page') != page}
    canvas['order'] = [k for k in canvas.get('order', []) if k in canvas['boards']]

    y, number = 0, 0
    for r, (title, keys) in enumerate(spec['rows'], 1):
        canvas['notes'][f'{page}r{r}'] = ({'x': 0, 'y': y - TITLE_ABOVE, 'text': title, 'kind': 'title1', 'maxW': width, 'page': page})
        tallest = PHONE_H
        for i, key in enumerate(keys):
            shot = shots[key]
            h = max(PHONE_H, shot['h'])
            name = f'{page}-{key}.dc.html'
            with open(os.path.join(project, name), 'w', encoding='utf-8') as f:
                f.write(ARTBOARD.format(title=esc(shot['title']), label=esc(spec['label']), blob=spec['assets'][key], w=W, h=h))
            number += 1
            canvas['boards'][name] = {'x': right - i * (W + GAP_X), 'y': y, 'w': W, 'h': h,
                                      'title': f"{number} · {shot['title']}", 'page': page}
            canvas['order'].append(name)
            tallest = max(tallest, h)
        y += tallest + GAP_Y

    if spec.get('note'):
        canvas['notes'][f'{page}about'] = ({'x': -560, 'y': 0, 'w': 460, 'size': 's', 'fill': 'orange', 'page': page, 'text': spec['note']})
    canvas['launch'] = {'view': 'canvas', 'page': page}
    with open(canvas_path, 'w', encoding='utf-8') as f:
        json.dump(canvas, f, ensure_ascii=False, indent=1)
    print(f'{page}: {sum(len(k) for _, k in spec["rows"])} artboards in {len(spec["rows"])} rows')


if __name__ == '__main__':
    main(*sys.argv[1:3])
