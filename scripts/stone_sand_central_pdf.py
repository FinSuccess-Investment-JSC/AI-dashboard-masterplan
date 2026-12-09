#!/usr/bin/env python3
"""Trích dòng giá đá/cát từ bảng PDF công bố giá VLXD của Sở XD (lớp chữ, pdfplumber.extract_tables).

Bước 1 (script này): mỗi PDF -> các dòng ỨNG VIÊN (candidates.csv): trang, STT, tên vật liệu, đơn vị, ô nhà cung cấp/mỏ
đang hiệu lực (mang xuống khi ô ghi 'nt', '"', '-nt-'), ô điều kiện giao, giá. Dòng có nhiều số trong cùng một ô
(bảng gộp ô / lệch dòng) bị đánh dấu flag=multi và KHÔNG được dùng.
Bước 2 (stone_sand_central_build.py): chọn series theo mỏ/nhà cung cấp, chuẩn hóa tên, ghi obs_central.csv.

    python -I scripts/stone_sand_central_pdf.py --province quang_ngai --period 2024-08 --pdf <file.pdf> --url <url> --out cand.csv
Ghi chú: lớp chữ PDF có thể lệch dòng; các kỳ đưa vào chuỗi được đối chiếu ảnh trang theo mẫu (xem README_central.md).
"""
import argparse
import csv
import os
import re
import sys
import unicodedata

import pdfplumber

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

MAT = re.compile(r'(^|[\s(])(đá|cát|cấp phối|cp đá|base|subbase|sỏi|mi\b|bột đá)', re.I)
NUM = re.compile(r'^\d{1,3}([.,]\d{3})+$|^\d{5,7}$')
SAME = re.compile(r'^\s*(nt|-nt-|- nt -|"|”|“|\'\'|-|như trên|n\.t|\.\.)\s*$', re.I)
COMP = re.compile(r'(công ty|cty|ctcp|tnhh|htx|hợp tác xã|dntn|doanh nghiệp|chi nhánh|tổng công ty|xí nghiệp)', re.I)
DELIV = re.compile(r'(tại mỏ|giá bán|đơn giá|giao (tại|trên|hàng)|trên phương tiện|tại chân|tại bãi|tại cảng|tại công trình|giá tại|bến|bãi tập kết)', re.I)
UNIT = re.compile(r'^(m3|m³|m 3|tấn|t|tấn/m3|đ/m3|đồng/m3|m4|m5)$', re.I)
COLS = ['province', 'period', 'file', 'url', 'page', 'stt', 'name', 'unit', 'supplier', 'delivery', 'value', 'colhdr', 'flag',
        'cells']
HDR = re.compile(r'(giá|đơn giá|khu vực|đvt|đơn vị)', re.I)
LEAD = re.compile(r'^.*?(?=(đá|cát|cấp phối|cp đá|base|subbase|sỏi|bột đá|mi)\b)', re.I)


def clean(c):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', c or '').replace('\n', ' ')).strip()


def extract(path, maxpage=0):
    out = []
    pdf = pdfplumber.open(path)
    sup, deliv = '', ''
    hdr = []
    for pi, pg in enumerate(pdf.pages[:maxpage] if maxpage else pdf.pages):
        txt = pg.extract_text() or ''
        if not re.search(r'[Đđ]á |[Cc]át|ĐÁ|CÁT', txt):
            continue
        try:
            tables = pg.extract_tables()
        except Exception:
            continue
        for tb in tables:
            for r in tb:
                cells = [clean(c) for c in r]
                if not any(cells):
                    continue
                if sum(1 for c in cells if HDR.search(c)) >= 2 and not any(NUM.match(c) for c in cells):
                    prev = hdr if len(hdr) == len(cells) else [''] * len(cells)
                    hdr = [(p + ' ' + c).strip() if c else p for p, c in zip(prev, cells)] if prev != [''] * len(cells) else cells
                    continue
                if re.fullmatch(r'(\d+\s*)+', ' '.join(c for c in cells if c)) and len([c for c in cells if c]) >= 4:
                    continue  # hàng đánh số cột 1 2 3 ...
                comp = next((c for c in cells if COMP.search(c) and not NUM.match(c)), '')
                dl = next((c for c in cells if DELIV.search(c) and c != comp), '')
                if comp and not SAME.match(comp):
                    if comp != sup:
                        deliv = ''
                    sup = comp
                if dl:
                    deliv = dl
                name = next((c for c in cells if MAT.search(c) and not NUM.match(c) and c not in (comp, dl)), '')
                unit = next((c for c in cells if UNIT.match(c)), '')
                nums = [c for c in cells if NUM.match(c.replace(' ', ''))]
                multi = [c for c in cells if len(re.findall(r'\d{1,3}(?:[.,]\d{3})+', c)) > 1 and not COMP.search(c) and not DELIV.search(c)]
                if not name or not (nums or multi):
                    continue
                pairs = [(int(re.sub(r'[.,]', '', c.replace(' ', ''))), hdr[i] if i < len(hdr) else '')
                         for i, c in enumerate(cells) if NUM.match(c.replace(' ', ''))]
                vals = sorted(set(v for v, _ in pairs))
                flag = ''
                if multi:
                    flag = 'multi'
                elif len(vals) > 1:
                    flag = 'several'
                name = LEAD.sub('', name).strip()
                name = re.sub(r'(\s+[a-zđ/:-])+$', '', name)  # chữ ký số/ký tự rời dính vào ô
                name = re.sub(r'(\dx\d+)\s+\d$', r'\1', name)
                out.append({'page': pi + 1, 'stt': cells[0], 'name': name, 'unit': unit, 'supplier': sup, 'delivery': deliv,
                            'value': '|'.join(str(v) for v, _ in pairs), 'colhdr': '|'.join(h for _, h in pairs),
                            'flag': flag, 'cells': ' ¦ '.join(cells)})
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--province', required=True)
    ap.add_argument('--period', required=True)
    ap.add_argument('--pdf', required=True)
    ap.add_argument('--url', default='')
    ap.add_argument('--out', required=True)
    ap.add_argument('--maxpage', type=int, default=0, help='chỉ đọc N trang đầu')
    a = ap.parse_args()
    rows = extract(a.pdf, a.maxpage)
    new = not os.path.exists(a.out)
    with open(a.out, 'a', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        if new:
            w.writeheader()
        for r in rows:
            r.update(province=a.province, period=a.period, file=os.path.basename(a.pdf), url=a.url)
            w.writerow(r)
    print(a.pdf, len(rows))


if __name__ == '__main__':
    main()
