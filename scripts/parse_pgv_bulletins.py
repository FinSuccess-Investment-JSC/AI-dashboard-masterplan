#!/usr/bin/env python3
"""Đọc bảng "Kết quả sản xuất điện" trong Bản tin Nhà đầu tư của PGV (EVNGENCO3), 2024–2026.

Mỗi bản tin có bảng theo đơn vị: bản 2025–2026 có cả sản lượng tháng và lũy kế; bản 2024 chỉ có lũy kế từ đầu năm.
Trả về {(năm, tháng): {'fmt': 'mc'|'cum', 'rows': {mã: (tháng|None, lũy kế)}}} (triệu kWh).

    python scripts/parse_pgv_bulletins.py "<thư mục IR>"
"""
import re
import sys
from pathlib import Path

import pymupdf

KEYS = [  # (mã, mẫu nhãn, loại)
    ('phumy', r'Phú Mỹ'), ('buonkuop', r'Buôn Kuốp'), ('mongduong', r'Mông Dương'),
    ('vt2_nd', r'NMNĐ Vĩnh Tân'), ('dmt', r'ĐMT'), ('vt2', r'Vĩnh Tân'),
    ('baria', r'Bà Rịa'), ('ninhbinh', r'Ninh Bình'), ('lienket', r'liên\s*kết|VSH'), ('me', r'Công ty mẹ'), ('con', r'Công ty con'), ('tong', r'^Tổng|^TỔNG|Tổng\s*$'),
]


def val(tok):
    t = tok.strip()
    if re.fullmatch(r'\d{1,3}(?:\.\d{3})+', t):
        return float(t.replace('.', ''))
    if re.fullmatch(r'\d+,\d+', t):
        return float(t.replace(',', '.'))
    if re.fullmatch(r'\d+', t):
        return float(t)
    return None


def lines_of(page):
    words = page.get_text('words')  # x0,y0,x1,y1,text
    rows = []
    for w in sorted(words, key=lambda w: (round((w[1] + w[3]) / 2), w[0])):
        yc = (w[1] + w[3]) / 2
        if rows and abs(rows[-1][0] - yc) <= 3.2:
            rows[-1][1].append(w)
        else:
            rows.append([yc, [w]])
    return [(y, sorted(ws, key=lambda w: w[0])) for y, ws in rows]


def parse(path, drop2=False):
    d = pymupdf.open(path)
    for page in d:
        t = page.get_text()
        if 'Công ty mẹ' in t and 'Phú Mỹ' in t and re.search(r'liên\s+kết', t, re.I):
            ls = lines_of(page)
            txt = re.sub(r'\s+', ' ', t)
            mc = not re.search(r'TH\s*\d+T-\d{4}', txt)
            out, pending = {}, ''
            for y, ws in ls:
                toks = [w[4] for w in ws]
                label = ' '.join(x for x in toks if val(x) is None and '%' not in x and x not in ('-', '~'))
                raw = [x for x in toks if val(x) is not None and '%' not in x]
                if drop2 and raw and re.fullmatch(r'\d+,\d{2}', raw[-1]):
                    raw = raw[:-1]  # bản 2024 có cột % không kèm dấu %
                nums = [val(x) for x in raw]
                if any(x in ('MW', 'MWp') for x in toks) and 'ĐMT' not in label:
                    continue
                if not nums:
                    pending = label if label else pending
                    continue
                label = (label or pending).strip(); pending = ''
                for code, pat in KEYS:
                    if re.search(pat, label, re.I):
                        if code not in out:
                            out[code] = nums
                        break
            if 'phumy' in out and 'tong' in out:
                return mc, out
    return None, None


if __name__ == '__main__':
    root = Path(sys.argv[1])
    for y in ('2024', '2025', '2026'):
        for f in sorted((root / y).glob('*.pdf')):
            mc, rows = parse(f)
            print(f.name[:50], mc, {k: v[-3:] for k, v in (rows or {}).items()})
