#!/usr/bin/env python3
"""Parse stone (group IV "Đá xây dựng") and sand (group V "Cát xây dựng") rows from the 2026 monthly price notices
of the Ninh Bình Department of Construction (new Ninh Bình = old Ninh Bình + Hà Nam + Nam Định, after 07/2025).

The PDFs (mirror media.vatlieuxaydung.org.vn) have a text layer for the price appendix. The table has one block per
supplier (STT column), a supplier/mine cell, a delivery cell, a price-type cell and six price columns KV1..KV6
(areas defined in the notice's own footnote). A mine price is printed only in the column of the area where the mine
or yard is; a market-survey sand price is printed in all six columns. The parser works on text positions: block
boundaries are the horizontal rules that cross the STT column, row boundaries are rules that cross the item column.

    python scripts/stone_sand_north_nb2026.py --pdf-dir DIR [--out data/raw/stone-sand/parsed_north_nb2026.csv]

DIR must hold nb26-MM.pdf (MM = month). Output: one row per printed price cell (doc, month, page, block, supplier
text, item, unit, KV column, value). Mapping to series is done in scripts/stone_sand_north_emit.py.
"""
import argparse
import csv
import ctypes
import hashlib
import re
import sys
from pathlib import Path

import pypdfium2 as pdfium
import pypdfium2.raw as raw

NUM = re.compile(r'^\d{1,3}(?:\.\d{3})+$')


def runs(page):
    """Words from single characters (pdfium's text rects merge neighbouring cells)."""
    tp = page.get_textpage()
    n = tp.count_chars()
    words, cur = [], None
    for i in range(n):
        ch = tp.get_text_range(i, 1)
        if not ch or ch.isspace() or ch == '￾':
            cur = None
            continue
        l, b, r, t = tp.get_charbox(i)
        if cur and cur[1] - 3 < (b + t) / 2 < cur[3] + 3 and -1.5 < l - cur[2] < 2.5:
            cur[2] = max(cur[2], r); cur[4] += ch
        else:
            cur = [l, b, r, t, ch]
            words.append(cur)
    return [tuple(w) for w in words]


def hlines(page):
    """Horizontal segments of the table rules, from path segment points."""
    out = []
    for obj in page.get_objects(filter=[raw.FPDF_PAGEOBJ_PATH]):
        m = obj.get_matrix()
        pts = []
        for k in range(raw.FPDFPath_CountSegments(obj.raw)):
            seg = raw.FPDFPath_GetPathSegment(obj.raw, k)
            x, y = ctypes.c_float(), ctypes.c_float()
            raw.FPDFPathSegment_GetPoint(seg, ctypes.byref(x), ctypes.byref(y))
            typ = raw.FPDFPathSegment_GetType(seg)
            X = m.a * x.value + m.c * y.value + m.e
            Y = m.b * x.value + m.d * y.value + m.f
            pts.append((typ, X, Y))
        for (t0, x0, y0), (t1, x1, y1) in zip(pts, pts[1:]):
            if t1 == raw.FPDF_SEGMENT_LINETO and abs(y1 - y0) < 0.6 and abs(x1 - x0) > 5:
                out.append((min(x0, x1), max(x0, x1), y0))
        # rectangles drawn as thin filled boxes
        l, b, r, t = obj.get_bounds()
        if t - b < 2.5 and r - l > 5:
            out.append((l, r, (b + t) / 2))
    return out


def text_in(rs, x0, x1, y0, y1):
    sel = [r for r in rs if x0 <= (r[0] + r[2]) / 2 <= x1 and y0 <= (r[1] + r[3]) / 2 <= y1]
    sel.sort(key=lambda r: -(r[1] + r[3]) / 2)
    lines = []
    for r in sel:
        yc = (r[1] + r[3]) / 2
        if lines and abs(lines[-1][0] - yc) < 3.5:
            lines[-1][1].append(r)
        else:
            lines.append([yc, [r]])
    return ' '.join(' '.join(w[4] for w in sorted(ws, key=lambda w: w[0])) for _, ws in lines)


def parse_doc(path, month):
    doc = pdfium.PdfDocument(str(path))
    rows = []
    group = None
    for pno in range(len(doc)):
        page = doc[pno]
        rs = runs(page)
        full = ' '.join(r[4] for r in rs)
        if not re.search(r'(Đá|Cát) xây dựng', full):
            continue
        # column x positions from the price rows: KV columns are where numbers sit; take header-free geometry
        hl = hlines(page)
        if not hl:
            continue
        left = min(l for l, _, _ in hl)
        right = max(r for _, r, _ in hl)
        W = right - left
        # fixed relative grid of this appendix (checked on images of 2026-01..09):
        # STT | group | item | unit | standard | spec | supplier | delivery | price type | KV1..KV6
        fr = [0, .0384, .0835, .184, .221, .275, .326, .390, .441, .497, .581, .665, .748, .832, .916, 1.0]
        X = [left + f * W for f in fr]
        # section headings (roman numerals) switch group
        for r in sorted(rs, key=lambda r: -r[3]):
            pass
        block_y = sorted({round(y, 1) for l, rr, y in hl if l < X[1] - 2}, reverse=True)
        item_y = sorted({round(y, 1) for l, rr, y in hl if l < X[2] + 3 and rr > X[3] - 4}, reverse=True)
        row_y = sorted({round(y, 1) for l, rr, y in hl if l < X[3] + 3 and rr > X[4] - 4}, reverse=True)
        # walk rows top-down
        heads = [(r[3], r[4]) for r in rs if X[1] + 2 < (r[0] + r[2]) / 2 < X[-1] and r[4] in
                 ('Đá xây dựng', 'Cát xây dựng', 'Vữa xây dựng', 'Gạch xây dựng', 'Gạch', 'Bê tông thương phẩm')]
        for i in range(len(row_y) - 1):
            y1, y0 = row_y[i], row_y[i + 1]
            for hy, ht in heads:
                if y0 < hy <= y1 + 1:
                    group = ht
            iu = [y for y in item_y if y >= y1 - 0.5]
            idn = [y for y in item_y if y <= y0 + 0.5]
            item = text_in(rs, X[2], X[3], max(idn) if idn else -1e9, min(iu) if iu else 1e9)
            unit = text_in(rs, X[3], X[4], y0, y1)
            stt = text_in(rs, X[0], X[1], y0, y1)
            prices = [(k, text_in(rs, X[9 + k], X[10 + k], y0, y1)) for k in range(6)]
            if not item:
                continue
            # block = between block rules enclosing this row
            ups = [y for y in block_y if y >= y1 - 0.5]
            dns = [y for y in block_y if y <= y0 + 0.5]
            by1 = min(ups) if ups else 1e9
            by0 = max(dns) if dns else -1e9
            sup = text_in(rs, X[6], X[7], by0, by1)
            dlv = text_in(rs, X[7], X[8], by0, by1)
            ptype = text_in(rs, X[8], X[9], by0, by1)
            bstt = text_in(rs, X[0], X[1], by0, by1)
            group = text_in(rs, X[1], X[2], by0, by1)
            if group not in ('Đá xây dựng', 'Cát xây dựng'):
                continue
            for k, v in prices:
                v = v.strip()
                if NUM.match(v):
                    rows.append(dict(month=month, page=pno + 1, block=bstt, group=group, supplier=sup, delivery=dlv,
                                     price_type=ptype, item=item, unit=unit, kv=f'KV{k + 1}',
                                     value=int(v.replace('.', ''))))
                elif v:
                    rows.append(dict(month=month, page=pno + 1, block=bstt, group=group, supplier=sup, delivery=dlv,
                                     price_type=ptype, item=item, unit=unit, kv=f'KV{k + 1}', value='?' + v))
        if group and re.search(r'^\s*VI\b', full) is None and 'Vữa xây dựng' in full and pno > 5:
            pass
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--pdf-dir', required=True)
    ap.add_argument('--out', default=str(Path(__file__).resolve().parents[1] / 'data/raw/stone-sand/parsed_north_nb2026.csv'))
    a = ap.parse_args()
    allr = []
    for f in sorted(Path(a.pdf_dir).glob('nb26-*.pdf')):
        m = '2026-' + f.stem.split('-')[1]
        rs = parse_doc(f, m)
        sha = hashlib.sha256(f.read_bytes()).hexdigest()
        for r in rs:
            r['sha256'] = sha
        print(f.name, len(rs), file=sys.stderr)
        allr += rs
    with open(a.out, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=['month', 'page', 'block', 'group', 'supplier', 'delivery', 'price_type',
                                           'item', 'unit', 'kv', 'value', 'sha256'])
        w.writeheader()
        w.writerows(allr)


if __name__ == '__main__':
    main()
