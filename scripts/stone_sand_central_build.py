#!/usr/bin/env python3
"""Bước 2: từ candidates (stone_sand_central_pdf.py) -> observation đá/cát vào data/raw/stone-sand/obs_central.csv.

    python -I scripts/stone_sand_central_build.py --cand data/raw/stone-sand/central_candidates_da_nang.csv --province da_nang

Quy tắc: chỉ giữ dòng phân loại được (đá 1x2, 2x4, 4x6, 0x4, mi sàng, mi bụi/bột đá, cấp phối loại 1/2, đá hộc, các loại cát);
bỏ đá ốp lát/granite, sỏi, đất. Dòng flag=multi (ô gộp nhiều số do lệch bảng) và dòng nhiều giá theo khu vực bị bỏ.
series_key thành phần đầu = <material_type>.<slug tên in trong văn bản> để tách quy cách (sàng 16/19, loại I/II...).
Kỳ công bố chung nhiều tháng chỉ ghi ở tháng đầu (không nhân bản). Không nội suy, không forward-fill.
"""
import argparse
import csv
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stone_sand_central_common import make_row, save_obs, slug  # noqa: E402

CFG = {
    'da_nang': dict(province='Đà Nẵng', publisher='sxd_da_nang', source='Sở Xây dựng Đà Nẵng - Công bố giá VLXD'),
    'quang_ngai': dict(province='Quảng Ngãi', publisher='sxd_quang_ngai', source='Sở Xây dựng Quảng Ngãi - Công bố giá VLXD'),
    'quang_tri': dict(province='Quảng Trị', publisher='sxd_quang_tri', source='Sở Xây dựng Quảng Trị - Công bố giá VLXD (bản sao vatlieuxaydung.org.vn)'),
}
# Trang đã đối chiếu ảnh (render pypdfium2, đọc bằng mắt) -> verification=image
IMAGE_CHECKED = {('da_nang', '2020Q1', '1')}
NOTES = {'2025-01': 'văn bản công bố chung tháng 01, 02 và đầu tháng 3/2025; chỉ ghi ở tháng 01',
         '2024-05': 'văn bản công bố chung tháng 5 và đầu tháng 6/2024; chỉ ghi ở tháng 5',
         '2022-08': 'văn bản công bố chung tháng 8 và 9/2022; chỉ ghi ở tháng 8',
         '2022-01': 'văn bản công bố chung tháng 01 và 02/2022; chỉ ghi ở tháng 01',
         '2021-11': 'văn bản công bố chung tháng 11 và 12/2021; chỉ ghi ở tháng 11',
         '2020-01': 'văn bản công bố chung tháng 01-02/2020; chỉ ghi ở tháng 01'}


def classify(name):
    n = ' ' + slug(name).replace('_', ' ') + ' '
    if re.search(r' (granite|granit|op|lat|kt|soi|cuoi|dat|gach|marble|tu nhien op) ', n) or 'x30 ' in n:
        return None
    if ' cat ' in n:
        if 'nghien' in n:
            return 'SAND', 'cat_nghien'
        if 'san lap' in n or ' dap ' in n or ' nen ' in n:
            return 'SAND', 'cat_san_lap'
        if 'be tong' in n:
            return 'SAND', 'cat_be_tong'
        if ' xay ' in n and (' to ' in n or ' trat ' in n):
            return 'SAND', 'cat_xay_to'
        if ' xay ' in n:
            return 'SAND', 'cat_xay'
        if ' to ' in n or ' trat ' in n:
            return 'SAND', 'cat_to'
        if ' vang ' in n:
            return 'SAND', 'cat_vang'
        if ' den ' in n or ' min ' in n:
            return 'SAND', 'cat_den'
        return 'SAND', 'cat_khong_ro_loai'
    if ' hoc ' in n or ' xo bo ' in n or ' lo ca ' in n or ' loka ' in n or ' lo ka ' in n:
        return ('STONE', 'da_hoc') if ' hoc ' in n and 'xo bo' not in n else None
    if re.search(r' (cap phoi|cp|base|cpa|cpb|subbase) ', n):
        if re.search(r' (loai 2|loai ii|loai b|cpb|b) ', n):
            return 'STONE', 'cap_phoi_loai2'
        if re.search(r' (loai 1|loai i|loai a|cpa|a) ', n):
            return 'STONE', 'cap_phoi_loai1'
        return 'STONE', 'cap_phoi_khong_ro_loai'
    if re.search(r' (bui|bot|mat|0x0 5|0x5) ', n) or ' bot da ' in n:
        return 'STONE', 'da_mi_bui'
    if re.search(r' (0 5x1|0 5 x 1|05x1|mi|0 5) ', n):
        return 'STONE', 'da_mi_sang'
    if re.search(r' (1x2|1 x 2|10x20|10x19|10x25|10x22|1x1 6|10x16) ', n):
        return 'STONE', 'da_1x2'
    if re.search(r' (2x4|2 x 4|20x40) ', n):
        return 'STONE', 'da_2x4'
    if re.search(r' (4x6|4 x 6) ', n):
        return 'STONE', 'da_4x6'
    if re.search(r' (0x4|0 x 4) ', n):
        return 'STONE', 'da_0x4'
    return None


def supplier_of(cell):
    s = re.split(r'(?i)\s*(?:SĐT|ĐT\s*:|Tel|Điện thoại|Giá bán|Đơn giá|\. Giá|Địa chỉ)', cell)[0].strip(' .;,-')
    return s


def canon_sup(s):
    n = slug(s)
    for a, b in [('cong_ty_co_phan', 'cp'), ('cty_co_phan', 'cp'), ('ctcp', 'cp'), ('cty_cp', 'cp'), ('cong_ty_cp', 'cp'),
                 ('cong_ty_trach_nhiem_huu_han', 'tnhh'), ('cong_ty_tnhh', 'tnhh'), ('cty_tnhh', 'tnhh'),
                 ('mot_thanh_vien', 'mtv'), ('cong_ty', ''), ('cty', '')]:
        n = n.replace(a, b)
    return n.strip('_')


def mine_of(*cells):
    for c in cells:
        m = re.search(r'(?i)(mỏ\s*(đá|cát)\s+(?!chưa|đã|trên|tại)[^,;.()]{2,60})', c or '')
        if m:
            return m.group(1).strip()
    return ''


def delivery_of(hdr, deliv, sup):
    h = (hdr or '').lower()
    t = ' '.join([deliv or '', sup or '']).lower()
    if 'tpđn' in h or 'tại tp' in h:
        return 'tại công trình/trung tâm TP Đà Nẵng'
    if 'nơi sx' in h or 'tại mỏ' in t or 'giá tại mỏ' in t:
        return 'trên phương tiện bên mua tại mỏ' if 'phương tiện' in t else 'tại mỏ'
    if 'bãi' in t or 'cảng' in t or 'bến' in t:
        return 'tại bãi/cảng'
    return 'không nêu'


def vat_of(hdr, deliv, sup, province):
    t = ' '.join([hdr or '', deliv or '', sup or '']).lower()
    if re.search(r'chưa (bao gồm |có )?(thuế|vat)|trước thuế|chưa gồm thuế', t):
        return 'chưa VAT'
    if re.search(r'(đã )?(bao gồm|có|gồm) (thuế gtgt|vat)', t):
        return 'có VAT'
    if province == 'quang_ngai':
        return 'chưa VAT'  # tiêu đề phụ lục: "Giá bán tại địa bàn (chưa bao gồm thuế giá trị gia tăng)" / đơn giá chưa VAT
    return 'không nêu'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--cand', required=True)
    ap.add_argument('--province', required=True, choices=sorted(CFG))
    ap.add_argument('--retrieved', default='2026-12-09')
    a = ap.parse_args()
    cfg = CFG[a.province]
    rows, seen = [], set()
    cands = list(csv.DictReader(open(a.cand, encoding='utf-8')))
    grp_txt = {}  # điều kiện giao/mỏ/VAT lấy theo cả nhóm nhà cung cấp trong một văn bản (ghi chú nằm rải ở các dòng)
    for c in cands:
        k = (c['period'], c['file'], c['supplier'])
        grp_txt[k] = grp_txt.get(k, '') + ' ' + c['delivery'] + ' ' + c['cells']
    for c in cands:
        cl = classify(c['name'])
        if not cl or not c['value']:
            continue
        fr, per = c['period'].split(':')[:2]
        vals = c['value'].split('|')
        hdrs = c['colhdr'].split('|') if c['colhdr'] else [''] * len(vals)
        pairs = list(zip(vals, hdrs + [''] * (len(vals) - len(hdrs))))
        if c['flag'] == 'multi':
            continue
        if len(set(v for v, _ in pairs)) > 1 and not any(('nơi sx' in h.lower() or 'tpđn' in h.lower()) for _, h in pairs):
            continue  # nhiều giá theo khu vực/cột chưa xác định
        if len(pairs) > 1 and len(set(v for v, _ in pairs)) == 1 and not any('tpđn' in h.lower() for _, h in pairs):
            pairs = pairs[:1]
        sup = supplier_of(c['supplier'])
        if not sup:
            continue
        gt = grp_txt[(c['period'], c['file'], c['supplier'])]
        mine = mine_of(c['supplier'], gt)
        ym = per[:7]
        geo = 'pre_2025_07' if (per < '2025-07' if fr == 'M' else per < '2025Q3') else 'post_2025_07'
        for v, h in pairs:
            v = int(v)
            if v < 20000 or v > 2000000:
                continue
            grp, mt = cl
            r = make_row(cfg['publisher'], material_group=grp, material_type=mt + '.' + slug(c['name'])[:40],
                         product_specification=c['name'], frequency=fr, period=per, value=v, original_value=f'{v:,}'.replace(',', '.'),
                         original_unit=c['unit'] or 'm3 (theo bảng)', province=cfg['province'], geography_version=geo,
                         mine_name='', supplier_name=canon_sup(sup), price_type='giá công bố',
                         delivery_terms=delivery_of(h, gt, c['supplier']),
                         vat_status=vat_of(h, gt, c['supplier'], a.province), source_name=cfg['source'],
                         source_url=c['url'], source_page=c['page'], published_at='', retrieved_at=a.retrieved,
                         data_status='official_actual', verification='text', use_in_chain='yes',
                         notes='; '.join(x for x in [f'nhà cung cấp gốc: {sup}', f'cột giá: {h}' if h else '',
                                                     NOTES.get(ym, '') if fr == 'M' else '',
                                                     'pdfplumber bảng (ô), chưa đối chiếu ảnh từng kỳ'] if x))
            r['material_type'] = mt
            if (a.province, per, c['page']) in IMAGE_CHECKED:
                r['verification'] = 'image'
                r['notes'] = r['notes'].replace('pdfplumber bảng (ô), chưa đối chiếu ảnh từng kỳ', 'đã đối chiếu ảnh trang')
            r['mine_name'] = mine
            if r['record_id'] in seen:
                continue
            seen.add(r['record_id'])
            rows.append(r)
    n = save_obs(rows, replace_prefix=cfg['source'])
    print(a.province, len(rows), 'dòng; tổng', n)


if __name__ == '__main__':
    main()
