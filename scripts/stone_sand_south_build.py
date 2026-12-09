#!/usr/bin/env python3
"""Dựng data/raw/stone-sand/obs_south.csv + manifest_south.json (giá đá/cát phía Nam: Đồng Nai, Bình Dương cũ).

Đầu vào (đều trong data/raw/stone-sand/):
  south_docs.json                 sổ văn bản: url, ngày đăng, sha256, số trang, lớp chữ (do fetch + chép tay điền)
  south_dn_mine_extracted.csv     dòng giá "tại mỏ" Đồng Nai tách tự động từ PDF có lớp chữ (stone_sand_south_fetch.py)
  south_transcribed.txt           số chép tay từ ảnh trang (Bình Dương 2019-2022, Đồng Nai bản scan / bổ sung)
Không tạo số mới: mỗi observation là một số in trong văn bản của kỳ đó. Không nội suy, không chia quý thành tháng.

    python -I scripts/stone_sand_south_build.py
"""
import argparse
import csv
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/stone-sand'
DOCS = RAW / 'south_docs.json'
EXTRACTED = RAW / 'south_dn_mine_extracted.csv'
TRANS = RAW / 'south_transcribed.txt'
OBS = RAW / 'obs_south.csv'
MANIFEST = RAW / 'manifest_south.json'
COLS = ['record_id', 'series_key', 'material_group', 'material_type', 'product_specification', 'metric', 'frequency', 'period',
        'value', 'original_value', 'unit', 'original_unit', 'province', 'geography_version', 'mine_name', 'supplier_name',
        'company_ticker', 'price_type', 'delivery_terms', 'vat_status', 'source_name', 'source_url', 'source_page',
        'published_at', 'retrieved_at', 'data_status', 'verification', 'use_in_chain', 'notes']


def slug(s):
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').replace('đ', 'd').replace('Đ', 'D').lower()
    return re.sub(r'[^a-z0-9]+', '_', s).strip('_')


def key(s):
    return slug(s).replace('_', '')


# ------------------------------------------------------------------ classification
def material_type(spec):
    s = slug(spec)
    if re.search(r'(^|_)dat(_|$)', s) and 'da' not in s.split('_')[:1]:
        return None  # đất san lấp, đất sét: không thuộc đá/cát
    if s.startswith('dat_') or s in ('dat', 'dat_set_gach'):
        return None
    if 'cat' in s.split('_'):
        if 'nghien' in s or 'nhan_tao' in s:
            return 'cat_nghien'
        if 'be_tong' in s:
            return 'cat_be_tong'
        if 'xay_to' in s or 'xay_trat' in s:
            return 'cat_xay_to'
        if 'san_lap' in s:
            return 'cat_san_lap'
        if 'xay' in s:
            return 'cat_xay'
        if 'to' in s.split('_'):
            return 'cat_to'
        return 'cat_khac'
    if 'phong_hoa' in s:
        return 'da_phong_hoa'
    if 've_sinh' in s:
        return 'da_ve_sinh'
    if 'mi_bui' in s or s.startswith('mi_bui'):
        return 'da_mi_bui'
    if 'mi_san' in s:
        return 'da_mi_sang'
    if 'cap_phoi' in s or 'dmax' in s or re.search(r'0x37_5|0x25(_|$)|0x40_dmax', s):
        return 'cap_phoi'
    if re.search(r'(^|_)1_?x_?2(_|$)|10x20|13x22|13x25|13_25', s):
        return 'da_1x2'
    if re.search(r'(^|_)0_?x_?4|0x40', s):
        return 'da_0x4'
    if re.search(r'(^|_)4_?x_?6|40x60', s):
        return 'da_4x6'
    if re.search(r'(^|_)2_?x_?4|20x40', s):
        return 'da_2x4'
    if re.search(r'(^|_)5_?x_?7|50x70', s):
        return 'da_5x7'
    if 'hoc' in s.split('_'):
        return 'da_hoc'
    if s.startswith('da') or s.startswith('mi'):
        return 'da_khac'
    return None


TICKERS = [('xay dung va san xuat vlxd bien hoa', 'VLB'), ('hoa an', 'DHA'), ('hoá an', 'DHA'), ('da nui nho', 'NNC'),
           ('khoang san va xay dung binh duong', 'KSB'), ('dau tu xay dung 3-2', 'C32'), ('cuong thuan idico', 'CTI'),
           ('dau tu xay dung va vat lieu dong nai', 'DND')]


def ticker(supplier):
    s = ' '.join(slug(supplier).split('_'))
    for k, t in TICKERS:
        if ' '.join(slug(k).split('_')) in s:
            return t
    return ''


def canon_mine(raw, supplier):
    t = re.sub(r'\s+', ' ', raw or '').strip()
    k = key(t)
    m = re.search(r'doicat(\d)', k)
    if m:
        names = {'1': 'Đội Cát 1 (Bãi Trị An)', '2': 'Đội Cát 2 (Bãi Phú Cường)', '3': 'Đội Cát 3 (Bãi Cây Gáo)',
                 '4': 'Đội Cát 4 (Bãi La Ngà)'}
        return names.get(m.group(1), t)
    pats = [(r'tancang7,?9|tancang79', 'Tân Cang 7, 9'), (r'tancang(\d)', 'Tân Cang {}'), (r'thanhphu(\d)', 'Thạnh Phú {}'),
            (r'thientan(\d)', 'Thiện Tân {}'), (r'soklu(\d)', 'Soklu {}'), (r'giacanh(\d)', 'Gia Canh {}'),
            (r'nuigio(\d)', 'Núi Gió {}'), (r'xuanhoa', 'Xuân Hòa'), (r'apmieu', 'Ấp Miễu'), (r'nuinua', 'Núi Nứa'),
            (r'muitau', 'Mũi Tàu'), (r'nuitau', 'Núi Tàu'), (r'hungvuong', 'Hùng Vương (Bình Phước)'),
            (r'm&?cbinhphuoc|mcbinhphuoc', 'M&C Bình Phước'), (r'dh507|tienhung', 'Hùng Vương (Bình Phước)')]
    kk = slug(t).replace('_', '')
    if 'm&cbinhphuoc' in t.lower().replace(' ', ''):
        return 'M&C Bình Phước'
    for rx, name in pats:
        m = re.search(rx, kk)
        if m:
            return name.format(*m.groups()) if '{}' in name else name
    if not t:
        sk = key(supplier)
        if 'binhthach' in sk:
            return 'Thạnh Phú 3'
    return t


KNOWN_MINES = {f'Tân Cang {i}' for i in range(1, 10)} | {f'Thạnh Phú {i}' for i in range(1, 5)} |     {f'Thiện Tân {i}' for i in range(1, 10)} | {f'Soklu {i}' for i in range(1, 6)} |     {'Tân Cang 7, 9', 'Gia Canh 1', 'Núi Gió 2', 'Xuân Hòa', 'Ấp Miễu', 'Núi Nứa', 'Mũi Tàu', 'Núi Tàu', 'Hùng Vương (Bình Phước)',
     'M&C Bình Phước', 'Đội Cát 1 (Bãi Trị An)', 'Đội Cát 2 (Bãi Phú Cường)', 'Đội Cát 3 (Bãi Cây Gáo)', 'Đội Cát 4 (Bãi La Ngà)'}

SUPPLIERS = [('anphat', 'Hợp tác xã An Phát'), ('dichvutonghopdongnai', 'Liên hiệp HTX dịch vụ tổng hợp Đồng Nai'),
             ('cuongthuanidico.*hungvuong|hungvuong.*cuongthuanidico',
              'CTCP Đầu tư phát triển Cường Thuận IDICO, chi nhánh Công ty TNHH xây dựng công trình Hùng Vương tại Phước Tân'),
             ('sonadezi', 'Tổng công ty Sonadezi (chủ đầu tư) / CTCP Đầu tư phát triển Cường Thuận IDICO (nhà thầu gia công)'),
             ('cuongthuanidico', 'CTCP Đầu tư phát triển Cường Thuận IDICO'),
             ('hungvuongbinhphuoc', 'Công ty TNHH Hùng Vương - Bình Phước'),
             ('congtrinhhungvuong|hungvuongtaiphuoctan',
              'Công ty TNHH xây dựng công trình Hùng Vương (chi nhánh Phước Tân)'),
             ('vlxdbienhoa|sanxuatvlxdbien', 'CTCP Xây dựng và Sản xuất VLXD Biên Hòa'),
             ('ctgt610', 'CTCP Xây dựng CTGT 610 (chi nhánh Phước Tân)'), ('hoaan', 'CTCP Hóa An'),
             ('sx&kdvatlieuxaydungdgt|sxkdvatlieuxaydungdgt|vatlieuxaydungdgt', 'Công ty TNHH SX&KD Vật liệu xây dựng DGT'),
             ('congtrinhgiaothongdongnai', 'CTCP Công trình giao thông Đồng Nai'),
             ('truongphat', 'CTCP ĐTXD TMDV XNK Trường Phát JP'),
             ('tanhien', 'Công ty TNHH chế biến - kinh doanh đá xây dựng Tân Hiền (chế biến cho mỏ Thạnh Phú 3)'),
             ('binhthach', 'HTX Sản xuất TM&DV Bình Thạch'), ('vinhhai', 'Công ty TNHH Sản xuất vật liệu và xây dựng Vĩnh Hải'),
             ('thanglong', 'HTX Dịch vụ vận tải - Khai thác Thăng Long'), ('kiemtan', 'Công ty TNHH Kiệm Tân II'),
             ('phuminhchau', 'CTCP Xuất nhập khẩu và Thương mại Phú Minh Châu'), ('maiphong', 'Công ty TNHH Sản xuất VLXD Mai Phong'),
             ('nuinho', 'CTCP Đá Núi Nhỏ'), ('vatlieubinhduong', 'CTCP Xây dựng và Vật liệu Bình Dương'),
             ('hoanghai', 'Công ty TNHH Hoàng Hải'), ('dongmekong', 'CTCP Đông Mê Kông - Soklu'),
             ('vatlieudongnai', 'CTCP Đầu tư Xây dựng và Vật liệu Đồng Nai'), ('dongtan|dongtam', 'CTCP Đồng Tân')]


def canon_supplier(raw):
    k = key(raw).replace('-', '')
    for rx, name in SUPPLIERS:
        if re.search(rx, k):
            return name
    return re.sub(r'\s+', ' ', raw or '').strip()


def num(v):
    v = v.strip().replace(' ', '')
    if re.fullmatch(r'\d{1,3}(\.\d{3})+,\d+', v):  # 545.454,55
        return float(v.replace('.', '').replace(',', '.'))
    if re.fullmatch(r'\d{1,3}(,\d{3})+', v):  # 164,738
        return float(v.replace(',', ''))
    return float(v.replace('.', '').replace(',', '.'))


def unit_of(raw):
    r = (raw or '').lower()
    if 'm3' in r or 'm³' in r:
        return 'dong_per_m3', 'đ/m3'
    if 'tấn' in r:
        return 'dong_per_tonne', 'đ/tấn'
    if 'm2' in r:
        return None, 'đ/m2'
    return None, raw


# ------------------------------------------------------------------ transcription reader
def read_trans():
    out, doc, grp = [], None, None
    for ln, line in enumerate(TRANS.read_text(encoding='utf-8').splitlines(), 1):
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        if s.startswith('@doc') or s.startswith('@grp'):
            kv = dict(re.findall(r'(\w+)=(.*?)(?=\s+\w+=|$)', s[4:].strip()))
            if s.startswith('@doc'):
                doc = {'doc': s.split()[1], **kv}
                grp = None
            else:
                grp = kv
            continue
        mt, spec, val = [x.strip() for x in s.split('|')]
        out.append({'doc': doc, 'grp': grp, 'material_type': mt, 'spec': spec, 'value': val, 'line': ln})
    return out


def main():
    argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter).parse_args()
    docs = json.loads(DOCS.read_text(encoding='utf-8'))['docs']
    recs = []

    def add(r):
        recs.append(r)

    # ---- Đồng Nai giá bán tại mỏ (tách tự động)
    rows, seen = [], set()
    for r in csv.DictReader(open(EXTRACTED, encoding='utf-8')):
        k = (r['doc_id'], r['page'], r['mine_raw'], r['product_raw'], r['value_raw'])
        if k in seen:  # bảng bị nhận 2 lần trên cùng trang
            continue
        seen.add(k)
        rows.append(r)
    # ô "Nơi bán"/"Nhà sản xuất" bị ngắt trang hoặc tràn chữ -> suy từ chính văn bản đó:
    #  (a) nhà sản xuất chỉ gắn với 1 mỏ trong văn bản và chữ "Nơi bán" là mảnh của tên mỏ đó;
    #  (b) dòng liền trên cùng khối (STT trống/trùng, cùng nhà sản xuất hoặc nhà sản xuất trống).
    for r in rows:
        r['_mine'] = canon_mine(r['mine_raw'], r['supplier_raw'])
        r['_sup'] = canon_supplier(r['supplier_raw']) if r['supplier_raw'].strip() else ''
    sup2mine, mine2sup = defaultdict(set), defaultdict(set)
    for r in rows:
        if r['_mine'] in KNOWN_MINES and r['_sup']:
            sup2mine[(r['doc_id'], r['_sup'])].add(r['_mine'])
            mine2sup[(r['doc_id'], r['_mine'])].add(r['_sup'])
    prev = None
    for r in rows:
        inh = []
        if r['_mine'] not in KNOWN_MINES:
            cand = sup2mine.get((r['doc_id'], r['_sup']), set()) if r['_sup'] else set()
            if not cand and r['_sup']:
                cand = {m for (dd, sp), ms in sup2mine.items() if sp == r['_sup'] for m in ms}
            base = re.sub(r'\d', '', key(r['mine_raw']).replace('modá', '').replace('moda', ''))
            frag = not base or re.match(r'(thanhpho|tinh|diachi|khupho|duong|ap|xa|phuong|dongnai)', base)
            if len(cand) == 1 and (frag or base in re.sub(r'\d', '', key(next(iter(cand))))):
                r['_mine'] = next(iter(cand))
                inh.append('mỏ suy theo nhà sản xuất trong cùng văn bản')
            elif prev and prev['doc_id'] == r['doc_id'] and (not r['stt'] or not prev['stt'] or r['stt'] == prev['stt'])                     and (not r['_sup'] or r['_sup'] == prev['_sup']) and prev['_mine'] in KNOWN_MINES:
                r['_mine'] = prev['_mine']
                inh.append('mỏ lấy theo dòng liền trên cùng khối')
        r['_inh'] = inh
        prev = r
    mine2sup, mine2sup_all = defaultdict(set), defaultdict(set)
    for r in rows:
        if r['_mine'] in KNOWN_MINES and r['_sup']:
            mine2sup[(r['doc_id'], r['_mine'])].add(r['_sup'])
            mine2sup_all[r['_mine']].add(r['_sup'])
    for r in rows:
        if not r['_sup'] and r['_mine'] in KNOWN_MINES:
            c = mine2sup.get((r['doc_id'], r['_mine'])) or set()
            if len(c) == 1:
                r['_sup'] = next(iter(c))
                r['_inh'].append('nhà sản xuất lấy theo các dòng cùng mỏ trong văn bản')
            elif not c and len(mine2sup_all.get(r['_mine'], ())) == 1:
                r['_sup'] = next(iter(mine2sup_all[r['_mine']]))
                r['_inh'].append('ô nhà sản xuất trống; lấy theo nhà sản xuất duy nhất của mỏ ở các văn bản khác')
        if r['_inh']:
            r['_inherit'] = '; '.join(r['_inh'])
    for r in rows:
        spec = re.sub(r'\s+', ' ', r['product_raw']).strip()
        mt = material_type(spec)
        if not mt:
            continue
        d = docs.get(r['doc_id'], {})
        unit, ounit = unit_of(r['unit_raw'])
        try:
            v = num(r['value_raw'])
        except ValueError:
            continue
        sup = r['_sup']
        mine = r['_mine']
        notes = []
        if r.get('_inherit'):
            notes.append('ô gộp bị ngắt trang/tràn chữ: ' + r['_inherit'])
        use = 'yes'
        if unit is None:
            use = 'no'
            notes.append(f'đơn vị in "{r["unit_raw"]}" (nghi lỗi in), không đưa vào chuỗi')
            unit = ''
        if mine not in KNOWN_MINES:
            use = 'no'
            notes.append('không xác định được ô "Nơi bán" từ lớp chữ')
        if r['note_raw']:
            notes.append('Ghi chú nguồn: ' + r['note_raw'])
        if r['supplier_raw'] and sup != r['supplier_raw']:
            notes.append('Nhà sản xuất in: ' + r['supplier_raw'])
        if r['density_raw']:
            notes.append('Tỷ trọng in: ' + r['density_raw'])
        if r['mine_raw'] and r['mine_raw'] != mine:
            notes.append('Nơi bán in: ' + r['mine_raw'])
        ym = r['period']
        geo = 'pre_2025_07' if ym < '2025-07' else 'post_2025_07'
        add({'doc': r['doc_id'], 'd': d, 'material_type': mt, 'spec': spec, 'freq': 'M', 'period': ym, 'value': v,
             'original_value': r['value_raw'], 'unit': unit, 'original_unit': ounit, 'province': 'Đồng Nai', 'geo': geo,
             'mine': mine, 'supplier': sup, 'ticker': ticker(sup), 'delivery': 'tại mỏ', 'vat': 'chưa VAT',
             'page': r['page'], 'verification': 'text', 'use': use, 'notes': notes, 'revision': int(r['revision']),
             'publisher': 'Sở Xây dựng Đồng Nai'})
    # ---- chép tay
    for t in read_trans():
        doc, g = t['doc'], t['grp']
        d = docs.get(doc['doc'], {})
        unit, ounit = unit_of(g.get('unit', ''))
        notes = [x for x in (doc.get('notes', ''), g.get('notes', '')) if x]
        prov = d.get('province', '')
        period = doc['period']
        ym = period if '-' in period else f'{period[:4]}-{int(period[-1]) * 3:02d}'
        add({'doc': doc['doc'], 'd': d, 'material_type': t['material_type'], 'spec': t['spec'], 'freq': doc['freq'],
             'period': period, 'value': float(t['value']), 'original_value': t['value'], 'unit': unit, 'original_unit': ounit,
             'province': prov, 'geo': 'pre_2025_07' if ym < '2025-07' else 'post_2025_07', 'mine': g.get('mine', ''),
             'supplier': g.get('supplier', ''), 'ticker': g.get('ticker', ''), 'delivery': g.get('delivery', 'không nêu'),
             'vat': g.get('vat', 'không nêu'), 'page': g.get('page', ''), 'verification': doc.get('verification', 'image'),
             'use': g.get('use', doc.get('use', 'yes')), 'notes': notes, 'revision': int(doc.get('revision', 0)),
             'publisher': d.get('publisher', '')})
    # ---- series key, revisions, duplicates
    for r in recs:
        r['key'] = '|'.join(slug(x) for x in (r['material_type'], r['spec'], 'published_price', r['province'], r['mine'],
                                                r['supplier'], r['delivery'], r['vat'], r['unit'] or r['original_unit'],
                                                r['publisher']))
    by = defaultdict(list)
    for r in recs:
        by[(r['key'], r['freq'], r['period'])].append(r)
    for k, lst in by.items():
        lst.sort(key=lambda r: (r['revision'], r['doc']))
        final = lst[-1]
        for r in lst[:-1]:
            if r['use'] == 'yes':
                r['use'] = 'no'
            r['notes'].append(f'bị thay thế bởi văn bản {final["doc"]} (điều chỉnh/công bố sau cùng của kỳ)')
            r['status'] = 'official_actual'
        if len(lst) > 1 and final['revision'] > 0:
            final['status'] = 'revised_actual'
        # cùng văn bản in hai dòng trùng tên khác giá: không chọn
        same = [r for r in lst if r['doc'] == final['doc']]
        if len(same) > 1 and len({r['value'] for r in same}) > 1:
            for r in same:
                r['use'] = 'no'
                r['notes'].append('văn bản in 2 dòng cùng tên/quy cách khác giá ở cùng mỏ')
    # giá lệch bất thường trong cùng chuỗi (nghi lỗi in, vd 54.545 thay vì 545.454,55): giữ số như nguồn nhưng không đưa vào chuỗi
    ser = defaultdict(list)
    for r in recs:
        if r['use'] == 'yes':
            ser[r['key']].append(r['value'])
    for r in recs:
        vals = sorted(ser.get(r['key'], []))
        if len(vals) >= 3 and r['use'] == 'yes':
            med = vals[len(vals) // 2]
            if r['value'] < 0.3 * med or r['value'] > 3 * med:
                r['use'] = 'no'
                r['notes'].append(f'giá lệch bất thường so với trung vị chuỗi ({med:,.0f}); nghi lỗi in, giữ nguyên số in')
    out = []
    for i, r in enumerate(sorted(recs, key=lambda r: (r['key'], r['period'], r['revision'], r['doc'])), 1):
        d = r['d']
        mg = 'SAND' if r['material_type'].startswith('cat') else 'STONE'
        out.append({
            'record_id': f'south-{i:06d}', 'series_key': r['key'], 'material_group': mg, 'material_type': r['material_type'],
            'product_specification': r['spec'], 'metric': 'published_price', 'frequency': r['freq'], 'period': r['period'],
            'value': f'{r["value"]:.2f}'.rstrip('0').rstrip('.') if r['unit'] else '', 'original_value': r['original_value'],
            'unit': r['unit'], 'original_unit': r['original_unit'], 'province': r['province'], 'geography_version': r['geo'],
            'mine_name': r['mine'], 'supplier_name': r['supplier'], 'company_ticker': r['ticker'],
            'price_type': 'giá công bố của Sở XD (giá bán tại mỏ/bãi do doanh nghiệp báo giá)',
            'delivery_terms': r['delivery'], 'vat_status': r['vat'],
            'source_name': f'{r["publisher"]} - {d.get("title", "")}'.strip(' -'),
            'source_url': d.get('url', ''), 'source_page': r['page'], 'published_at': d.get('published_at', ''),
            'retrieved_at': d.get('retrieved_at', ''), 'data_status': r.get('status', 'official_actual'),
            'verification': r['verification'], 'use_in_chain': r['use'] if r['unit'] else 'no',
            'notes': '; '.join(dict.fromkeys(r['notes']))})
    with open(OBS, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, COLS)
        w.writeheader()
        w.writerows(out)
    used = {r['doc'] for r in recs}
    man = {'generated_by': 'scripts/stone_sand_south_build.py', 'docs': []}
    for did, d in sorted(docs.items()):
        if did not in used and not d.get('status', '').startswith('checked'):
            continue
        man['docs'].append({'doc_id': did, 'url': d.get('url', ''), 'archive_url': d.get('archive_url', ''),
                            'page_url': d.get('page_url', ''), 'published_at': d.get('published_at', ''),
                            'sha256': d.get('sha256', ''), 'inner_file': d.get('inner_file', ''),
                            'inner_sha256': d.get('inner_sha256', ''), 'pages': d.get('pages'), 'bytes': d.get('bytes'),
                            'text_layer': d.get('text_layer'), 'status': d.get('status', 'ok'),
                            'note': d.get('note', '') or d.get('title', '')})
    MANIFEST.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(out), 'observations,', len({o["series_key"] for o in out}), 'series,', len(man['docs']), 'docs')


if __name__ == '__main__':
    main()
