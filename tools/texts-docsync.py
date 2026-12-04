#!/usr/bin/env python3
"""Bring the texts Google Doc up to date with js/texts.js, in place (same doc, same link).

Two passes, each producing the arguments for one Google Docs `update_doc` call:

  node tools/texts-dump.mjs > texts.json
  python3 tools/texts-docsync.py content doc.json texts.json > batch1.json   # text and structure
  (send batch1, read the doc again)
  python3 tools/texts-docsync.py style doc.json texts.json > batch2.json     # colors, sizes, widths, direction

`content`:
  - rows whose "where" or "text" differ from texts.js get the new words
  - IDs missing from a table that has the rest of their section get a new row in place
  - sections with no table yet get a heading and a table, before the next section's heading
  - rows whose ID is gone from texts.js are deleted
  - rows with a pending suggestion are left alone (listed on stderr): accept or reject first
`style` makes every row look like the export: gray "where", small gray ID, right-to-left text.

Positions are applied from the end of the document backwards, so one read is enough per pass,
and each batch is guarded with the read's revision ID.
"""
import json
import sys

GRAY_WHERE = {'red': 0.36078432, 'green': 0.30980393, 'blue': 0.27450982}  # #5C4F46
GRAY_ID = {'red': 0.5411765, 'green': 0.5019608, 'blue': 0.4745098}        # #8A8079
WIDTHS = [140, 243, 84]
HEADER = ['איפה זה מופיע', 'טקסט', 'מזהה']


def u16(s):
    return len(s.encode('utf-16-le')) // 2


def load(doc_path, texts_path):
    raw = json.load(open(doc_path, encoding='utf-8'))
    doc = raw.get('document') or raw.get('content') or raw
    if 'tabs' in doc:
        tab = doc['tabs'][0]
        body, tab_id = tab['documentTab']['body']['content'], tab['tabProperties']['tabId']
    else:
        body, tab_id = doc['body']['content'], None
    sections = json.load(open(texts_path, encoding='utf-8'))
    return doc, body, tab_id, sections


def cell_info(cell):
    """Text, first paragraph range, whether it has pending suggestions, first run's style."""
    text, sugg, style = '', False, None
    paras = [c['paragraph'] | {'_s': c['startIndex'], '_e': c['endIndex']} for c in cell['content'] if 'paragraph' in c]
    for p in paras:
        for e in p.get('elements', []):
            tr = e.get('textRun')
            if not tr:
                continue
            if tr.get('suggestedInsertionIds') or tr.get('suggestedDeletionIds'):
                sugg = True
            if style is None and tr['content'].strip():
                style = tr.get('textStyle', {})
            text += tr['content']
    return {
        'text': ' '.join(x for x in text.split('\n') if x.strip()).strip(),
        'start': paras[0]['_s'], 'end': paras[-1]['_e'], 'sugg': sugg, 'style': style or {},
        'pstyle': paras[0].get('paragraphStyle', {}), 'cell': cell,
    }


def tables(body):
    """[(table element, preceding heading text, heading start, rows)] with rows parsed."""
    out, heading, hstart = [], None, None
    for el in body:
        if 'paragraph' in el and el['paragraph'].get('paragraphStyle', {}).get('namedStyleType', '').startswith('HEADING'):
            heading = ''.join(e.get('textRun', {}).get('content', '') for e in el['paragraph']['elements']).strip()
            hstart = el['startIndex']
        if 'table' in el:
            rows = []
            for r in el['table']['tableRows']:
                cells = [cell_info(c) for c in r['tableCells']]
                rows.append({'row': r, 'cells': cells, 'id': cells[2]['text'] if len(cells) > 2 else ''})
            out.append({'el': el, 'heading': heading, 'hstart': hstart, 'rows': rows})
    return out


def loc(i, tab):
    d = {'index': i}
    if tab:
        d['tabId'] = tab
    return d


def rng(s, e, tab):
    d = {'startIndex': s, 'endIndex': e}
    if tab:
        d['tabId'] = tab
    return d


def content(doc, body, tab, sections):
    groups = []  # (position, [requests]); applied from the highest position down
    warn = []
    tbls = tables(body)
    by_id = {}
    for t in tbls:
        for i, r in enumerate(t['rows']):
            if r['id']:
                by_id[r['id']] = (t, i)

    new_sections = []
    for sec in sections:
        items = sec['items']
        ids = [k for k, _, _ in items]
        present = [k for k in ids if k in by_id]
        # 1. changed rows
        for k, where, text in items:
            if k not in by_id:
                continue
            t, i = by_id[k]
            cells = t['rows'][i]['cells']
            for c, new in ((0, where), (1, text)):
                cur = cells[c]
                if cur['text'] == new:
                    continue
                if cur['sugg']:
                    warn.append(f'{k}: pending suggestion in the doc, left as is')
                    continue
                s, e = cur['start'], cur['end'] - 1  # keep the cell's final newline
                reqs = []
                if e > s:
                    reqs.append({'deleteContentRange': {'range': rng(s, e, tab)}})
                reqs.append({'insertText': {'location': loc(s, tab), 'text': new}})
                groups.append((s, reqs))
        # 2. missing rows in a table that already holds this section
        if present:
            t = by_id[present[0]][0]
            tstart = t['el']['startIndex']
            # Walk backwards: new rows that share a reference row are each inserted right under it,
            # so the last one goes in first and they end up in order.
            for n in range(len(items) - 1, -1, -1):
                k, where, text = items[n]
                if k in by_id:
                    continue
                prev = next((ids[j] for j in range(n - 1, -1, -1) if ids[j] in by_id and by_id[ids[j]][0] is t), None)
                ri = by_id[prev][1] if prev else 0  # after the previous ID, or right under the header
                ref = t['rows'][ri]['row']
                s = ref['endIndex']  # the new row starts where the reference row ended; its cell c text goes at s + 2 + 2c
                reqs = [{'insertTableRow': {'tableCellLocation': {'tableStartLocation': loc(tstart, tab), 'rowIndex': ri, 'columnIndex': 0}, 'insertBelow': True}}]
                for c, val in sorted(enumerate([where, text, k]), reverse=True):
                    reqs.append({'insertText': {'location': loc(s + 2 + 2 * c, tab), 'text': val}})
                groups.append((s, reqs))
        # 3. a whole new section (built after the loop, so several at one spot keep their order)
        else:
            new_sections.append(sec)
    for sec in reversed(new_sections):
        items = sec['items']
        if True:
            nxt = None
            for later in sections[sections.index(sec) + 1:]:
                hit = next((by_id[k][0] for k, _, _ in later['items'] if k in by_id), None)
                if hit:
                    nxt = hit
                    break
            if nxt is None or nxt['hstart'] is None:
                warn.append(f'section {sec["id"]}: no later section found to place it before; skipped')
                continue
            h = nxt['hstart']
            title = sec['title']
            rows = [HEADER] + [[w, x, k] for k, w, x in items]
            R, C = len(rows), 3
            reqs = [{'insertText': {'location': loc(h, tab), 'text': title + '\n'}}]
            i = h + u16(title)  # the new heading's newline: the table goes after it
            reqs.append({'insertTable': {'rows': R, 'columns': C, 'location': loc(i, tab)}})
            cells = [(r, c) for r in range(R) for c in range(C)]
            for r, c in reversed(cells):
                reqs.append({'insertText': {'location': loc(i + 4 + r * (2 * C + 1) + 2 * c, tab), 'text': rows[r][c]}})
            groups.append((h, reqs))

    # 4. rows whose ID no longer exists on the site
    known = {k for sec in sections for k, _, _ in sec['items']}
    for t in tbls:
        for i, r in enumerate(t['rows']):
            if i == 0 or not r['id'] or r['id'] in known:
                continue
            if any(c['sugg'] for c in r['cells']):
                warn.append(f"{r['id']}: no longer on the site, but has a pending suggestion; left as is")
                continue
            groups.append((r['row']['startIndex'], [{'deleteTableRow': {'tableCellLocation': {
                'tableStartLocation': loc(t['el']['startIndex'], tab), 'rowIndex': i, 'columnIndex': 0}}}]))

    groups.sort(key=lambda g: g[0], reverse=True)
    content.groups = [g for _, g in groups]
    requests = [r for _, g in groups for r in g]
    return requests, warn


def style(doc, body, tab, sections):
    known = {k for s in sections for k, _, _ in s['items']}
    reqs = []
    # The empty paragraph Google adds after a table inserted under a heading takes the heading style.
    for n, el in enumerate(body[1:], 1):
        if 'paragraph' in el and 'table' in body[n - 1]:
            txt = ''.join(e.get('textRun', {}).get('content', '') for e in el['paragraph']['elements']).strip()
            if not txt and el['paragraph'].get('paragraphStyle', {}).get('namedStyleType', '').startswith('HEADING'):
                reqs.append({'updateParagraphStyle': {'range': rng(el['startIndex'], el['endIndex'], tab), 'paragraphStyle': {'namedStyleType': 'NORMAL_TEXT'}, 'fields': 'namedStyleType'}})
    all_tables = [t for t in tables(body) if any(r['id'] in known for r in t['rows'])]
    # Cell padding: match the first table (the doc's original look). New tables come with 5 pt.
    pad_keys = ('paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight')
    pad = lambda t: {k: t['el']['table']['tableRows'][0]['tableCells'][0].get('tableCellStyle', {}).get(k, {}).get('magnitude', 0) for k in pad_keys}
    want_pad = pad(all_tables[0]) if all_tables else None
    for t in all_tables:
        tstart = t['el']['startIndex']
        if pad(t) != want_pad:
            reqs.append({'updateTableCellStyle': {'tableStartLocation': loc(tstart, tab),
                         'tableCellStyle': {k: {'magnitude': v, 'unit': 'PT'} for k, v in want_pad.items()}, 'fields': ','.join(pad_keys)}})
        props = t['el']['table'].get('tableStyle', {}).get('tableColumnProperties', [])
        for c, w in enumerate(WIDTHS):
            cur = props[c] if c < len(props) else {}
            if cur.get('widthType') != 'FIXED_WIDTH' or cur.get('width', {}).get('magnitude') != w:
                reqs.append({'updateTableColumnProperties': {'tableStartLocation': loc(tstart, tab), 'columnIndices': [c],
                             'tableColumnProperties': {'widthType': 'FIXED_WIDTH', 'width': {'magnitude': w, 'unit': 'PT'}}, 'fields': 'widthType,width'}})
        for r in t['rows']:
            is_row = r['id'] in known
            for c, cell in enumerate(r['cells'][:3]):
                s, e = cell['start'], cell['end']
                want_dir = 'LEFT_TO_RIGHT' if c == 2 else 'RIGHT_TO_LEFT'
                ps = cell['pstyle']
                if ps.get('direction') != want_dir or ps.get('namedStyleType') != 'NORMAL_TEXT':
                    reqs.append({'updateParagraphStyle': {'range': rng(s, e, tab), 'paragraphStyle': {'direction': want_dir, 'namedStyleType': 'NORMAL_TEXT'}, 'fields': 'direction,namedStyleType'}})
                if not is_row or e - 1 <= s:
                    continue
                st = cell['style']
                if c == 0 and st.get('foregroundColor', {}).get('color', {}).get('rgbColor') != GRAY_WHERE:
                    reqs.append({'updateTextStyle': {'range': rng(s, e - 1, tab), 'textStyle': {'foregroundColor': {'color': {'rgbColor': GRAY_WHERE}}}, 'fields': 'foregroundColor'}})
                if c == 1 and (st.get('foregroundColor') or st.get('fontSize')):
                    reqs.append({'updateTextStyle': {'range': rng(s, e - 1, tab), 'textStyle': {}, 'fields': 'foregroundColor,fontSize'}})
                if c == 2 and (st.get('foregroundColor', {}).get('color', {}).get('rgbColor') != GRAY_ID or st.get('fontSize', {}).get('magnitude') != 8):
                    reqs.append({'updateTextStyle': {'range': rng(s, e - 1, tab), 'textStyle': {'foregroundColor': {'color': {'rgbColor': GRAY_ID}}, 'fontSize': {'magnitude': 8, 'unit': 'PT'}}, 'fields': 'foregroundColor,fontSize'}})
    return reqs, []


def main():
    mode, doc_path, texts_path = sys.argv[1:4]
    limit = int(sys.argv[4]) if len(sys.argv) > 4 else 0  # optional: max characters per batch, whole changes only
    doc, body, tab, sections = load(doc_path, texts_path)
    reqs, warn = (content if mode == 'content' else style)(doc, body, tab, sections)
    if limit and mode == 'content':
        out, size = [], 0
        for g in content.groups:
            n = len(json.dumps(g, ensure_ascii=False))
            if out and size + n > limit:
                break
            out += g; size += n
        print(f'sending {len(out)} of {len(reqs)} requests', file=sys.stderr)
        reqs = out
    elif limit:
        out, size = [], 0
        for r in reqs:
            n = len(json.dumps(r, separators=(',', ':')))
            if out and size + n > limit:
                break
            out.append(r); size += n
        print(f'sending {len(out)} of {len(reqs)} requests', file=sys.stderr)
        reqs = out
    for w in warn:
        print('warning:', w, file=sys.stderr)
    print(f'{len(reqs)} requests', file=sys.stderr)
    json.dump({'requests': reqs, 'writeControl': {'requiredRevisionId': doc['revisionId']}}, sys.stdout, ensure_ascii=False)


if __name__ == '__main__':
    main()
