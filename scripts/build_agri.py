#!/usr/bin/env python3
"""Dựng data/agri-data.json/.js (window.AGRI_DATA, window.AGRI_FIN) cho dashboard Nông nghiệp Việt Nam (Nong-nghiep/).

    python scripts/fetch_agri_pinksheet.py      # World Bank Pink Sheet tháng từ 2010 (S10)
    python scripts/fetch_agri_financials.py     # VNDirect finfo: BCTC hợp nhất quý 25 mã (S26)
    python scripts/build_agri.py                # ghép, kiểm, ghi data/agri-data.(json|js), data/agri/observations.csv

Đầu vào:
  * data/agri/seed-observations.csv — bộ dữ liệu nền 592 quan sát (đề bài 30/11/2026), long format, UTF-8 BOM, dấu phẩy
    phân cột, dấu chấm thập phân. Kiểm encoding, cột, kỳ, đơn vị, status; lỗi báo theo số dòng, có lỗi thì KHÔNG ghi đè
    bản publish trước (giữ last-good, thoát mã 1). Chạy lại cho cùng đầu vào ra cùng nội dung (idempotent; built_at chỉ đổi
    khi nội dung đổi).
  * data/raw/public/agri-pinksheet.json (fetch_agri_pinksheet.py), customs-monthly.json (bot Hải quan, mọi ngành),
    data/agri-public-data.json (FAO FPMA giá gạo, VFA, USDA PSD cà phê, tỷ giá), fs_agri_full_vndirect.json.
  * data/agri/manifest.json — danh mục chuỗi và độ phủ (nhập tay, có lý do và phương án cập nhật).

Quy tắc (mục 5 đề bài):
  * Không cập nhật đè: mỗi quan sát giữ source_id, status, published_at; một chuỗi có nhiều lần công bố (lúa 2025: thông cáo
    05/01/2026 và Niên giám 30/06/2026; Hải quan T4/2026 sơ bộ và bản bot tải sau) giữ đủ các bản, chọn bản mặc định theo
    ngày công bố mới nhất cùng định nghĩa, tra được bản as-of.
  * Đơn giá = tổng USD ÷ tổng tấn cùng kỳ/nhóm/chiều. Dòng thiếu lượng giữ trị giá, lượng = null. Dòng con (Sắn trong
    "Sắn và sản phẩm sắn") gắn parent_row, không cộng vào tổng.
  * Cầu nối kim ngạch ΔV = ΔQ·P0 + Q0·ΔP + ΔQ·ΔP khép kín; YoY chỉ khi có kỳ gốc.
  * bridge_coffee (18/12/2026): kỳ lũy kế chung mới nhất có cả lượng và trị giá hai năm cùng nguồn Hải quan; lượng = (Q1−Q0)·P0,
    giá = Q1·(P1−P0). bridge_coffee_10m (MAE, kỳ gốc suy từ % làm tròn) giữ riêng như lớp ước tính.
  * calc: %YoY tự tính khi nguồn chỉ ghi mức tăng/giảm tuyệt đối (ghi rõ là số tính).
  * Giá benchmark Pink Sheet tách khỏi đơn giá thực hiện của Hải quan.
"""
import csv
import datetime as dt
import hashlib
import io
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
RAW = ROOT / 'data/raw/public'
MAN = ROOT / 'data/agri'
SEED = MAN / 'seed-observations.csv'
OUT = ROOT / 'data/agri-data.json'
OUT_JS = ROOT / 'data/agri-data.js'
OUT_CSV = MAN / 'observations.csv'

COLS = ['source_id', 'period', 'period_kind', 'geo_code', 'product_vn', 'metric_id', 'breakdown', 'value', 'unit', 'yoy_pct',
        'status', 'published_at', 'source_url', 'source_locator', 'note']
STATUS = {'early_release', 'yearbook_release', 'reported', 'preliminary', 'estimate', 'derived', 'forecast'}
UNITS = {'pct', 'ha', 't_per_ha', 't', 'm3', 'farm', 'enterprise', 'cooperative', 'household', 'USD', 'USD_per_t', 'USD_per_kg',
         'USD_per_bbl', 'USD_per_mmbtu', 'USD_per_m3', 'index_points'}
KINDS = {'year': r'\d{4}', 'crop_season': r'\d{4}', 'census': r'\d{4}', 'as_of': r'\d{4}-\d{2}-\d{2}', 'month': r'\d{4}-\d{2}',
         'ytd': r'\d{4}-\d{2}/\d{4}-\d{2}', 'quarter': r'\d{4}-Q[1-4]', 'marketing_year': r'\d{4}/\d{2}'}
# metric -> cách cộng khi gộp (mục 5: sum/last/weighted_mean/recompute/non_additive)
AGG = {'production': 'sum', 'sown_area': 'sum', 'harvested_area': 'sum', 'planted_area': 'last', 'bearing_area': 'last',
       'yield': 'recompute', 'export_value': 'sum', 'import_value': 'sum', 'export_quantity': 'sum', 'import_quantity': 'sum',
       'export_unit_value': 'recompute', 'import_unit_value': 'recompute', 'benchmark_price': 'weighted_mean', 'share_of_gdp': 'non_additive',
       'real_value_added_growth': 'non_additive', 'input_price_index_growth': 'non_additive', 'price_index': 'non_additive',
       'harvest_progress': 'non_additive', 'export_destination_share': 'non_additive', 'trade_balance': 'sum',
       'beginning_stocks': 'last', 'ending_stocks': 'last', 'total_supply': 'sum', 'consumption_and_residual': 'sum',
       'liveweight_output': 'sum', 'slaughter_output': 'sum', 'harvested_wood': 'sum', 'new_concentrated_forest_area': 'sum',
       'census_scope_count': 'non_additive'}
SOURCES = {
    'NSO_JAN26': ('Cục Thống kê · Thông cáo KTXH quý IV và năm 2025', 'S02'),
    'NSO_YB25': ('Cục Thống kê · Niên giám thống kê 2025', 'S01'),
    'NSO_OCT26': ('Cục Thống kê · Báo cáo KTXH tháng 10 và 10 tháng 2026', 'S02'),
    'NSO_NOV26': ('Cục Thống kê · Báo cáo KTXH tháng 11 và 11 tháng 2026', 'S02'),
    'NSO_CENSUS25': ('Cục Thống kê · Tổng điều tra nông thôn, nông nghiệp 2025 (kết quả chính thức)', 'S04'),
    'NSO_PRICE_Q326': ('Cục Thống kê · Thông cáo giá tháng 9, quý III và 9 tháng 2026', 'S06'),
    'MAE_2025': ('Bộ NN&MT · Tổng kết xuất khẩu 2025 (Báo Chính phủ 31/12/2025)', 'S08'),
    'MAE_OCT26': ('Bộ NN&MT · Bản tin thương mại NLTS 10 tháng 2026', 'S08'),
    'MAE_NOV26': ('Bộ NN&MT · Ước xuất nhập khẩu NLTS 11 tháng 2026 (Báo Chính phủ 04/12/2026; đơn giá, tổng theo Thời báo Tài chính 02/12/2026)', 'S08'),
    'CUSTOMS_X_0426': ('Cục Hải quan · Biểu 2X xuất khẩu tháng 4/2026 (sơ bộ)', 'S05'),
    'CUSTOMS_M_0426': ('Cục Hải quan · Biểu 2N nhập khẩu tháng 4/2026 (sơ bộ)', 'S05'),
    'WB_PINK_NOV26': ('World Bank · Pink Sheet tháng 11/2026', 'S10'),
    'USDA_GRAIN_OCT26': ('USDA FAS · GAIN Grain and Feed Quarterly Việt Nam VM2026-0045', 'S11'),
    'FAO_FFPI_OCT26': ('FAO · Food Price Index tháng 10/2026', 'S14'),
    'FAO_FARPI_OCT26': ('FAO · All Rice Price Index tháng 10/2026', 'S13'),
    'NSO_DAKLAK_2025': ('Thống kê Đắk Lắk · Tình hình KTXH năm 2025', 'S03'),
    'CUSTOMS_X_1126': ('Cục Hải quan · Biểu 2X xuất khẩu tháng 11/2026 (sơ bộ)', 'S05'),
    'CUSTOMS_M_1126': ('Cục Hải quan · Biểu 2N nhập khẩu tháng 11/2026 (sơ bộ)', 'S05'),
    'CUSTOMS_X_1125': ('Cục Hải quan · Biểu 2X xuất khẩu tháng 11/2025 (chính thức)', 'S05'),
    'MOIT_NLTS_1112': ('Bộ Công Thương · Bản tin thị trường NLTS số ra ngày 11/12/2026 (bảng thị trường cà phê, số Hải quan)', 'S05'),
    'FAO_FFPI_NOV26': ('FAO · Food Price Index tháng 11/2026 (thông cáo 04/12/2026)', 'S14'),
    'FAO_FARPI_NOV26': ('FAO · All Rice Price Index tháng 11/2026', 'S13'),
}
# Lớp tính toán (không phải số nguồn công bố): mỗi mục ghi đầu vào gốc, công thức, kết quả.
CALC_INPUTS = {
    # NSO T11/2026 mục 1a chỉ ghi "xuống giống được 709,2 nghìn ha lúa thu đông, giảm 55,1 nghìn ha so với cùng kỳ năm trước".
    'rice_thu_dong_sown_yoy_20261120': {'level': dict(source_id='NSO_NOV26', product='Lúa', metric_id='sown_area', breakdown='Vụ thu đông', period='2026-11-20'),
                                        'delta': -55100, 'delta_quote': 'giảm 55,1 nghìn ha so với cùng kỳ năm trước'},
}
GEO = {'VN': ('Việt Nam', 'national'), 'WLD': ('Thế giới', 'world'), 'VN-66': ('Đắk Lắk', 'vn34-2025'), 'MYS': ('Malaysia', 'country'),
       'USA': ('Hoa Kỳ', 'country'), 'THA': ('Thái Lan', 'country'), 'EU': ('EU', 'region'), 'SEA': ('Đông Nam Á', 'region'), 'BRA': ('Brazil', 'country')}
# Dòng con của nhóm Hải quan: không cộng vào tổng (fixture "dòng sắn con không cộng lại vào tổng").
CHILD = {'Sắn': 'Sắn và sản phẩm sắn'}
CUSTOMS_KEYS = {  # bot Hải quan (scripts/fetch_customs.py): trị giá triệu USD, lượng tấn
    'exp_rice': ('Gạo', 'export', 'exp_rice_q'), 'exp_coffee': ('Cà phê', 'export', 'exp_coffee_q'), 'exp_rubber': ('Cao su', 'export', 'exp_rubber_q'),
    'exp_seafood': ('Hàng thủy sản', 'export', None), 'imp_corn': ('Ngô', 'import', None), 'imp_soy': ('Đậu tương', 'import', None),
    'imp_feed': ('Thức ăn gia súc và nguyên liệu', 'import', None), 'imp_cotton': ('Bông các loại', 'import', None), 'imp_milk': ('Sữa và sản phẩm sữa', 'import', None),
}


def slug(s):
    s = unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D'))
    return re.sub(r'[^a-z0-9]+', '_', ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()).strip('_')


def load(p):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else None


def month_end(y, m):
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).isoformat()


def bounds(period, kind, note):
    """period_start, period_end, crop_year."""
    if kind in ('year', 'crop_season', 'census'):
        return f'{period}-01-01', f'{period}-12-31', None
    if kind == 'month':
        y, m = map(int, period.split('-'))
        return f'{period}-01', month_end(y, m), None
    if kind == 'ytd':
        a, b = period.split('/')
        y, m = map(int, b.split('-'))
        return f'{a}-01', month_end(y, m), None
    if kind == 'quarter':
        y, q = int(period[:4]), int(period[-1])
        return f'{y}-{3 * q - 2:02d}-01', month_end(y, 3 * q), None
    if kind == 'as_of':
        return period, period, None
    if kind == 'marketing_year':
        m = re.search(r'Bắt đầu (\d{2})/(\d{4})', note or '')
        if m:
            mo, y = int(m.group(1)), int(m.group(2))
            e = dt.date(y + 1, mo, 1) - dt.timedelta(days=1)
            return f'{y}-{mo:02d}-01', e.isoformat(), period
        return None, None, period
    return None, None, None


def read_seed():
    raw = SEED.read_bytes()
    errs = []
    if not raw.startswith(b'\xef\xbb\xbf'):
        errs.append('dòng 1: thiếu UTF-8 BOM (Excel sẽ đọc sai tiếng Việt)')
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError as e:
        return [], [f'encoding: không phải UTF-8 ({e})'], ''
    rd = csv.DictReader(io.StringIO(text, newline=''))
    if rd.fieldnames != COLS:
        return [], [f'dòng 1: cột {rd.fieldnames} ≠ {COLS}'], ''
    rows = []
    for i, r in enumerate(rd, start=2):
        e = []
        if r['source_id'] not in SOURCES:
            e.append(f"source_id lạ {r['source_id']!r}")
        k = r['period_kind']
        if k not in KINDS or not re.fullmatch(KINDS[k], r['period']):
            e.append(f"kỳ {r['period']!r} không khớp period_kind {k!r}")
        if r['unit'] not in UNITS:
            e.append(f"đơn vị lạ {r['unit']!r}")
        if r['status'] not in STATUS:
            e.append(f"status lạ {r['status']!r}")
        if r['metric_id'] not in AGG:
            e.append(f"metric lạ {r['metric_id']!r}")
        if r['geo_code'] not in GEO:
            e.append(f"geo lạ {r['geo_code']!r}")
        for f in ('value', 'yoy_pct'):
            if r[f] and not re.fullmatch(r'-?\d+(\.\d+)?', r[f]):
                e.append(f"{f} {r[f]!r} không phải số dấu chấm thập phân (có dấu phẩy nghìn?)")
        if not r['value']:
            e.append('thiếu value')
        if r['published_at'] and not re.fullmatch(r'\d{4}-\d{2}-\d{2}', r['published_at']):
            e.append(f"published_at {r['published_at']!r}")
        if not r['source_url'].startswith('https://'):
            e.append('source_url không phải https')
        if e:
            errs.extend(f'dòng {i}: ' + x for x in e)
            continue
        rows.append((i, r))
    return rows, errs, hashlib.sha256(raw).hexdigest()


def normalize(rows):
    """fact_observation (mục 5) cho từng dòng CSV."""
    out = []
    for line, r in rows:
        ps, pe, cy = bounds(r['period'], r['period_kind'], r['note'])
        flow = 'export' if r['metric_id'].startswith('export') else 'import' if r['metric_id'].startswith('import') else ''
        pid = slug(r['product_vn'])
        o = {
            'row': line, 'dataset_id': 'agri_seed_20261130', 'series_id': '|'.join([r['geo_code'], pid, r['metric_id'], r['breakdown'] or '-', r['period_kind']]),
            'metric_id': r['metric_id'], 'product_id': pid, 'product': r['product_vn'], 'period': r['period'], 'period_start': ps, 'period_end': pe,
            'period_kind': r['period_kind'], 'crop_year': cy, 'season': r['breakdown'] if r['period_kind'] in ('crop_season', 'as_of') else '',
            'geo_id': r['geo_code'], 'geo_vintage': GEO[r['geo_code']][1], 'breakdown': r['breakdown'], 'flow': flow,
            'unit': r['unit'], 'value': float(r['value']), 'yoy_pct': float(r['yoy_pct']) if r['yoy_pct'] else None, 'status': r['status'],
            'source_id': r['source_id'], 'scheme': SOURCES[r['source_id']][1], 'published_at': r['published_at'] or None,
            'source_url': r['source_url'], 'locator': r['source_locator'], 'note': r['note'],
            'parent_row': CHILD.get(r['product_vn']) if r['source_id'].startswith('CUSTOMS') else None,
            'agg': AGG[r['metric_id']], 'derived_formula': 'value_usd / quantity_t' if r['status'] == 'derived' else None,
        }
        out.append(o)
    return out


def find(F, **kw):
    return [o for o in F if all(o.get(k) == v for k, v in kw.items())]


def one(F, **kw):
    x = find(F, **kw)
    return x[0]['value'] if len(x) == 1 else None


def checks(F, pink, customs, agc=None):
    """Fixture đối soát (mục 8.6). Mỗi mục: id, ok, chi tiết. Fixture fail -> build fail."""
    C = []
    add = lambda i, ok, d: C.append({'id': i, 'ok': bool(ok), 'detail': d})
    rice = find(F, product='Lúa', metric_id='production', period='2025', period_kind='year', geo_id='VN')
    add('rice_2025_two_vintages', len(rice) == 2 and {o['source_id'] for o in rice} == {'NSO_JAN26', 'NSO_YB25'},
        {o['source_id']: o['value'] for o in rice})
    a, b, c = (one(F, product=p, metric_id='production', period='2026-01/2026-10') for p in ('Thủy sản', 'Thủy sản nuôi trồng', 'Thủy sản khai thác'))
    add('fish_10m_sum', a is not None and abs(b + c - a) < 0.5, f'{b:,.0f} + {c:,.0f} = {b + c:,.0f} vs {a:,.0f}')
    v = one(F, source_id='CUSTOMS_X_0426', product='Cà phê', metric_id='export_value', period='2026-04')
    q = one(F, source_id='CUSTOMS_X_0426', product='Cà phê', metric_id='export_quantity', period='2026-04')
    uv = one(F, source_id='CUSTOMS_X_0426', product='Cà phê', metric_id='export_unit_value', period='2026-04')
    add('coffee_apr26_unit_value', v and q and abs(v / q - uv) < 0.01 and abs(v / q - 4331.57) < 0.01, f'{v:,.0f} / {q:,.0f} = {v / q:.2f} (CSV {uv})')
    # mọi đơn giá dẫn xuất = trị giá ÷ lượng của đúng dòng và kỳ
    bad = []
    for o in find(F, status='derived'):
        m = o['metric_id'].replace('_unit_value', '')
        vv = one(F, source_id=o['source_id'], product=o['product'], metric_id=m + '_value', period=o['period'])
        qq = one(F, source_id=o['source_id'], product=o['product'], metric_id=m + '_quantity', period=o['period'])
        if not (vv and qq) or abs(vv / qq - o['value']) > 0.01:
            bad.append(o['row'])
    add('derived_unit_values', not bad, f'{len(find(F, status="derived"))} dòng; lệch: {bad}')
    fv = find(F, source_id='CUSTOMS_X_0426', product='Hàng rau quả')
    add('fruit_value_without_qty', fv and all(o['metric_id'] == 'export_value' for o in fv), 'rau quả chỉ có trị giá; lượng = null')
    lw = find(F, metric_id='liveweight_output', product='Thịt lợn hơi', geo_id='VN')
    add('pork_liveweight_unit', lw and all(o['unit'] == 't' for o in lw) and lw[0]['value'] == 5415000, f'{lw[0]["value"]:,.0f} t thịt hơi (không phải thịt xẻ)')
    child = find(F, product='Sắn', source_id='CUSTOMS_X_0426')
    add('cassava_child_not_summed', child and all(o['parent_row'] == 'Sắn và sản phẩm sắn' for o in child), 'Sắn gắn parent_row, loại khỏi tổng nhóm')
    # cầu nối kim ngạch cà phê 10T: dùng lượng/đơn giá MAE (headline) — khép kín theo định nghĩa
    br = bridge(F)
    add('coffee_bridge_closes', br and abs(br['volume'] + br['price'] + br['interaction'] - br['dV']) < 1e-6,
        {k: round(v, 1) for k, v in (br or {}).items() if isinstance(v, float)})
    add('coffee_implied_price_change', br and abs(br['implied_price_pct'] - (-19.97)) < 0.05, f"{br['implied_price_pct']:.2f}% = (1−0,05)/(1+0,187)−1")
    bl = bridge_latest(F)
    add('coffee_bridge_latest_closes', bl and abs(bl['volume'] + bl['price'] - bl['dV']) < 1e-3 and bl['source0'] != 'MAE_OCT26',
        bl and {k: (round(v, 1) if isinstance(v, float) else v) for k, v in bl.items() if k in ('period1', 'period0', 'q0', 'q1', 'v0', 'v1', 'volume', 'price', 'dV')})
    # bảng thị trường Bộ Công Thương: 10 thị trường + phần còn lại so với tổng (giữ nguyên chênh lệch của bảng, chỉ kiểm ≤ 1 đơn vị gốc nghìn USD/tấn)
    mo = find(F, source_id='MOIT_NLTS_1112')
    if mo:
        gap = []
        for per in {o['period'] for o in mo}:
            for m in ('export_value', 'export_quantity'):
                tot = [o['value'] for o in mo if o['period'] == per and o['metric_id'] == m and not o['breakdown']]
                det = sum(o['value'] for o in mo if o['period'] == per and o['metric_id'] == m and o['breakdown'])
                gap.append((per, m, tot[0] - det if tot else None))
        add('moit_coffee_markets_sum', len(mo) == 48 and all(g is not None and abs(g) <= 1000 for _, _, g in gap), sorted(gap))
    bal = []
    for y in ('2024/25', '2025/26', '2026/27'):
        g = {m: one(F, source_id='USDA_GRAIN_OCT26', product='Gạo xay xát', metric_id=m, period=y)
             for m in ('beginning_stocks', 'production', 'import_quantity', 'total_supply', 'export_quantity', 'consumption_and_residual', 'ending_stocks')}
        s1 = g['beginning_stocks'] + g['production'] + g['import_quantity']
        s2 = g['export_quantity'] + g['consumption_and_residual'] + g['ending_stocks']
        bal.append((y, s1 == g['total_supply'] == s2, s1, s2))
    add('usda_rice_balances_close', all(x[1] for x in bal), [f'{y}: {s1:,.0f} = {s2:,.0f}' for y, _, s1, s2 in bal])
    # Hai kiểm tra dưới đối chiếu file xlsx bản tháng 11/2026; khi World Bank ra bản mới (sửa số kỳ cũ) thì bỏ qua.
    if pink and 'November' in pink.get('updated', '') and '2026' in pink.get('updated', ''):
        diffs = []
        for o in find(F, source_id='WB_PINK_NOV26', period_kind='month'):
            k = next((k for k, s in pink['series'].items() if s['name_csv'] == o['breakdown']), None)
            pv = dict(map(tuple, pink['series'][k]['points'])).get(o['period']) if k else None
            if pv is None or abs(pv - o['value']) > max(0.011, abs(o['value']) * 0.002):
                diffs.append((o['breakdown'], o['period'], o['value'], pv))
        add('pink_month_matches_xlsx', not diffs, f"{len(find(F, source_id='WB_PINK_NOV26', period_kind='month'))} dòng tháng; lệch: {diffs[:5]}")
        vn = one(F, source_id='WB_PINK_NOV26', breakdown='Rice, Vietnam 5%', period='2026-10')
        add('pink_rice_vn5_oct26', vn == 413.9, f'{vn} USD/tấn, geo VN, kỳ 2026-10')
    add('geo_no_double_count', all(o['geo_vintage'] in ('vn34-2025', 'national', 'world', 'country', 'region') for o in F)
        and not find(F, geo_vintage='vn63'), 'chỉ một tập địa giới tỉnh (34 tỉnh, 2025); không cộng tỉnh vào toàn quốc')
    if customs:
        bv = customs['series'].get('exp_coffee', {}).get('2026-04')
        add('customs_vintage_kept', bv is not None, f'bản bot {bv} triệu USD; bản CSV sơ bộ {v / 1e6:.2f} triệu USD (giữ cả hai)')
    if customs and agc:
        n, bad = 0, []
        for bk, hk in BOT2HQ.items():
            rep = '2X' if bk.startswith('exp') else '2N'
            for m, bv in customs['series'].get(bk, {}).items():
                a = agc['series'].get(hk, {}).get(m)
                same = customs['files'].get(m, {}).get(rep, {}).get('url') == agc['files'].get(m, {}).get(rep, {}).get('url')
                if a is None or not same:
                    continue
                n += 1
                if abs(a['v'] / 1e6 - bv) > 0.01:
                    bad.append((hk, m, round(a['v'] / 1e6, 4), bv))
        add('customs_reader_matches_bot', n > 200 and len(bad) <= n * 0.01, f'{n} tháng × mặt hàng cùng file; lệch: {len(bad)} {bad[:4]}')
    return C


def calc_layer(F):
    """%YoY tự tính khi nguồn chỉ ghi mức tăng/giảm tuyệt đối: Δ / (mức − Δ) × 100. Không ghi vào quan sát nguồn."""
    out = {}
    for k, c in CALC_INPUTS.items():
        x = find(F, **c['level'])
        if len(x) != 1:
            continue
        lv, dl = x[0]['value'], c['delta']
        out[k] = {'value': dl / (lv - dl) * 100, 'unit': 'pct', 'status': 'derived', 'level': lv, 'delta': dl, 'base': lv - dl,
                  'formula': 'delta / (level - delta) * 100', 'source_id': x[0]['source_id'], 'source_url': x[0]['source_url'], 'quote': c['delta_quote'],
                  'note': 'Số tự tính, không phải số Cục Thống kê công bố.'}
    return out


def bridge_latest(F, product='Cà phê'):
    """Cầu nối kim ngạch theo kỳ lũy kế chung mới nhất có CẢ lượng và trị giá của hai năm, cùng nguồn Hải quan (S05, không lấy ước tính).
    P = trị giá ÷ lượng (USD/tấn); đóng góp lượng = (Q1 − Q0)·P0, đóng góp giá = Q1·(P1 − P0); hai phần cộng đúng ΔV. Không suy kỳ gốc từ %."""
    # chỉ biểu 2X của Hải quan (CUSTOMS_X_*): bảng Bộ Công Thương làm tròn nghìn USD, không trộn với kỳ gốc của Hải quan
    rows = [o for o in F if o['product'] == product and o['source_id'].startswith('CUSTOMS_X_') and o['status'] not in ('estimate', 'forecast', 'derived')
            and o['period_kind'] == 'ytd' and not o['breakdown'] and o['metric_id'] in ('export_value', 'export_quantity')]
    by = {}
    for o in rows:
        by.setdefault(o['period'], {}).setdefault(o['metric_id'], []).append(o)
    pick = lambda per, m: max(by.get(per, {}).get(m, []), key=lambda o: (o['published_at'] or '', o['source_id']), default=None)
    best = None
    for per in sorted(by, key=lambda p: (p.split('/')[1], p)):
        a, b = per.split('/')
        if a[5:] != '01':
            continue
        p0 = f'{int(a[:4]) - 1}{a[4:]}/{int(b[:4]) - 1}{b[4:]}'
        q1, v1, q0, v0 = pick(per, 'export_quantity'), pick(per, 'export_value'), pick(p0, 'export_quantity'), pick(p0, 'export_value')
        if all((q1, v1, q0, v0)) and q1['source_id'] == v1['source_id'] and q0['source_id'] == v0['source_id']:
            best = (per, p0, q1, v1, q0, v0)
    if not best:
        return None
    per, p0, q1, v1, q0, v0 = best
    Q1, V1, Q0, V0 = q1['value'], v1['value'], q0['value'], v0['value']
    P1, P0 = V1 / Q1, V0 / Q0
    return {'product': product, 'period1': per, 'period0': p0, 'q0': Q0, 'q1': Q1, 'v0': V0, 'v1': V1, 'p0': P0, 'p1': P1, 'dV': V1 - V0,
            'volume': (Q1 - Q0) * P0, 'price': Q1 * (P1 - P0), 'yoy_q': (Q1 / Q0 - 1) * 100, 'yoy_v': (V1 / V0 - 1) * 100, 'yoy_p': (P1 / P0 - 1) * 100,
            'unit': 'USD', 'source1': v1['source_id'], 'source0': v0['source_id'], 'status1': v1['status'], 'status0': v0['status'],
            'formula': 'P = V/Q (USD/tấn); lượng = (Q1−Q0)·P0; giá = Q1·(P1−P0)',
            'note': 'Cùng nguồn Cục Hải quan (biểu 2X, cột lũy kế); kỳ chọn tự động là kỳ lũy kế chung mới nhất có đủ lượng và trị giá hai năm. Đơn giá tổng hợp gồm cả cơ cấu chủng loại và thị trường.'}


def bridge(F):
    q1 = one(F, source_id='MAE_OCT26', product='Cà phê', metric_id='export_quantity')
    v1 = one(F, source_id='MAE_OCT26', product='Cà phê', metric_id='export_value')
    o = find(F, source_id='MAE_OCT26', product='Cà phê')
    yq = next(x['yoy_pct'] for x in o if x['metric_id'] == 'export_quantity')
    yv = next(x['yoy_pct'] for x in o if x['metric_id'] == 'export_value')
    if not (q1 and v1):
        return None
    q0, v0 = q1 / (1 + yq / 100), v1 / (1 + yv / 100)
    p0, p1 = v0 / q0, v1 / q1
    return {'q0': q0, 'q1': q1, 'v0': v0, 'v1': v1, 'p0': p0, 'p1': p1, 'dV': v1 - v0, 'volume': (q1 - q0) * p0, 'price': q0 * (p1 - p0),
            'interaction': (q1 - q0) * (p1 - p0), 'implied_price_pct': ((1 + yv / 100) / (1 + yq / 100) - 1) * 100,
            'note': 'Kỳ gốc 10T/2025 suy từ %YoY làm tròn của bản tin MAE; chỉ để giải thích headline, không thay số chi tiết HS × thị trường.'}


BOT2HQ = {'exp_rice': 'x_rice', 'exp_coffee': 'x_coffee', 'exp_rubber': 'x_rubber', 'exp_seafood': 'x_seafood', 'imp_corn': 'm_corn', 'imp_soy': 'm_soy',
          'imp_feed': 'm_feed', 'imp_cotton': 'm_cotton', 'imp_milk': 'm_milk'}


def series(pink, customs, pub, agc=None):
    S = {}
    if pink:
        for k, s in pink['series'].items():
            S['wb_' + k] = {'name': s['name'], 'name_src': s['name_wb'], 'unit': s['unit'], 'group': s['group'], 'freq': 'month', 'kind': 'benchmark',
                            'source': 'World Bank Pink Sheet', 'url': pink['page'], 'retrieved_at': pink['retrieved_at'], 'release': pink['updated'],
                            'records': [{'date': d, 'value': v} for d, v in s['points']]}
    # Xuất nhập khẩu tháng: ưu tiên data/raw/public/agri-customs.json (fetch_agri_customs.py, 30 dòng hàng nông sản);
    # khóa nào thiếu thì lấy từ bot dùng chung customs-monthly.json (fetch_customs.py). Tên chuỗi: hq_<x|m>_<hàng>.
    if agc:
        for k, s in agc['series'].items():
            mt = agc['meta'][k]
            rep = mt['report']
            recs = []
            for m, x in sorted(s.items()):
                r = {'date': m, 'value': round(x['v'] / 1e6, 4)}
                if x.get('q'):
                    r['qty'] = round(x['q'] / 1000, 4)  # nghìn tấn
                    r['px'] = round(x['v'] / x['q'], 2)
                st = agc['files'].get(m, {}).get(rep, {}).get('status')
                if st:
                    r['status'] = st
                recs.append(r)
            S['hq_' + k] = {'name': mt['name'], 'flow': mt['flow'], 'parent': ('hq_' + mt['parent']) if mt.get('parent') else None, 'unit': 'triệu USD',
                            'qty_unit': 'nghìn tấn' if any('qty' in r for r in recs) else None, 'freq': 'month', 'kind': 'trade',
                            'source': 'Cục Hải quan · biểu 2X/2N tháng (đọc bằng pypdf)', 'url': agc['url'], 'records': recs}
    if customs:
        cs = customs['series']
        for k, (name, flow, qk) in CUSTOMS_KEYS.items():
            key = 'hq_' + BOT2HQ[k]
            if k not in cs or key in S:
                continue
            recs = []
            for m in sorted(cs[k]):
                r = {'date': m, 'value': cs[k][m]}
                if qk and m in cs.get(qk, {}) and cs[qk][m]:
                    r['qty'] = cs[qk][m] / 1000  # nghìn tấn
                    r['px'] = round(cs[k][m] * 1e6 / cs[qk][m], 2)
                st = customs['files'].get(m, {}).get('2X' if flow == 'export' else '2N', {}).get('status')
                if st:
                    r['status'] = {'fileSoBo': 'sơ bộ', 'fileDieuChinh': 'điều chỉnh', 'fileChinhThuc': 'chính thức'}.get(st, st)
                recs.append(r)
            S[key] = {'name': name, 'flow': flow, 'parent': None, 'unit': 'triệu USD', 'qty_unit': 'nghìn tấn' if qk else None, 'freq': 'month', 'kind': 'trade',
                      'source': 'Cục Hải quan · biểu 2X/2N tháng (bot fetch_customs.py)', 'url': customs['url'], 'records': recs}
    if pub:
        B = pub['blocks']
        for k, s in (B.get('fao_fpma', {}).get('series') or {}).items():
            if k.startswith('rice'):
                S['fao_' + k] = {'name': s['name'], 'unit': s['unit'], 'freq': 'month', 'kind': 'quote', 'source': 'FAO GIEWS FPMA', 'url': B['fao_fpma']['url'],
                                 'records': [{'date': r['date'][:7], 'value': r['value']} for r in s['records']]}
        for k in ('rice5', 'robusta'):
            s = (B.get('commodity', {}).get('series') or {}).get(k)
            if s:
                S['pub_' + k] = {'name': s['name'], 'unit': s['unit'], 'freq': 'month' if k == 'robusta' else 'week', 'kind': 'quote', 'source': s.get('source', ''),
                                 'url': s.get('url', ''), 'records': [{'date': r['date'][:7] if k == 'robusta' else r['date'], 'value': r['value']} for r in s['records']]}
        for k in ('usdvnd', 'cpi_food'):
            s = (B.get('macro', {}).get('series') or {}).get(k)
            if s:
                S['pub_' + k] = {'name': s['name'], 'unit': s['unit'], 'freq': 'month', 'kind': 'macro', 'source': s.get('source', ''), 'url': s.get('url', ''),
                                 'records': [{'date': r['date'][:7], 'value': r['value']} for r in s['records']]}
    return S


def coverage(F, S, manifest):
    """Độ phủ theo mục manifest: số dòng thực có, kỳ đầu/cuối tính từ dữ liệu đã nạp."""
    out = []
    for m in manifest['items']:
        n, first, last = 0, None, None
        for key in m.get('series', []):
            if key in S:
                recs = S[key]['records']
                n += len(recs)
                d0, d1 = recs[0]['date'], recs[-1]['date']
                first, last = min(first or d0, d0), max(last or d1, d1)
        for flt in m.get('seed', []):
            rows = [o for o in F if all(o.get(k) == v for k, v in flt.items())]
            n += len(rows)
            for o in rows:
                first, last = min(first or o['period'], o['period']), max(last or o['period'], o['period'])
        out.append({**m, 'rows': n, 'first': first, 'last': last})
    return out


OBS_COLS = ['row', 'source_id', 'period', 'period_kind', 'period_start', 'period_end', 'geo_id', 'product', 'product_id', 'metric_id', 'breakdown',
            'flow', 'value', 'unit', 'yoy_pct', 'status', 'published_at', 'agg', 'parent_row', 'locator', 'note']


def slim_obs(F):
    """Dạng cột cho trang: locator/note lặp lại nhiều → bảng tra (dict); source_url lấy theo source_id ở seed.sources.
    Bản đầy đủ từng dòng (fact_observation) ở data/agri/observations.csv."""
    dic = {'locator': [], 'note': []}
    def ix(k, v):
        if v not in dic[k]:
            dic[k].append(v)
        return dic[k].index(v)
    rows = [[ix(c, o[c]) if c in dic else o[c] for c in OBS_COLS] for o in F]
    return {'cols': OBS_COLS, 'rows': rows, 'dict': dic}


def main():
    rows, errs, seed_hash = read_seed()
    if errs:
        print('Bộ dữ liệu nền có lỗi, giữ bản publish trước:', *errs[:40], sep='\n  ')
        return 1
    F = normalize(rows)
    pink, customs, pub = load(RAW / 'agri-pinksheet.json'), load(RAW / 'customs-monthly.json'), load(ROOT / 'data/agri-public-data.json')
    agc = load(RAW / 'agri-customs.json')
    C = checks(F, pink, customs, agc)
    S = series(pink, customs, pub, agc)
    manifest = load(MAN / 'manifest.json') or {'items': []}
    out = {'schema': 1, 'seed': {'file': 'data/agri/seed-observations.csv', 'sha256': seed_hash, 'rows': len(F), 'dataset_id': 'agri_seed_20261130',
                                 'sources': {k: {'name': v[0], 'scheme': v[1], 'url': next((o['source_url'] for o in F if o['source_id'] == k), ''),
                                                 'published_at': next((o['published_at'] for o in F if o['source_id'] == k and o['published_at']), None),
                                                 'rows': sum(o['source_id'] == k for o in F)} for k, v in SOURCES.items()}},
           'obs': slim_obs(F), 'series': S, 'bridge_coffee_10m': bridge(F), 'bridge_coffee': bridge_latest(F), 'calc': calc_layer(F), 'checks': C, 'coverage': coverage(F, S, manifest),
           'manifest_reviewed': manifest.get('reviewed'), 'sources_scheme': manifest.get('sources', {})}
    if pub and pub['blocks'].get('psd_coffee'):
        p = pub['blocks']['psd_coffee']
        out['psd_coffee'] = {k: p[k] for k in ('source', 'url', 'unit', 'marketing_year', 'checked')} | {'vietnam': [r for r in p['vietnam'] if r['market_year'] >= '2010']}
    f = load(RAW / 'fs_agri_full_vndirect.json')
    if f:
        import build_fertilizer as bf
        import agri_fin_items as af
        for k in ('ITEMS', 'TICKERS', 'GROUPS', 'COMPANIES', 'ASSOCIATES', 'CONSOLIDATION'):
            setattr(bf, k, getattr(af, k))
        # Loại trùng công ty mẹ – con: dùng bảng có nguồn của dashboard Cao su (BCTC hợp nhất GVR 2025), chỉ cặp có trong universe.
        grp = load(ROOT / 'data/rubber/group.json') or {}
        bf.CONSOLIDATION = [c for c in grp.get('consolidation', []) if c['parent'] in af.TICKERS and c['child'] in af.TICKERS]
        bf.CF = [it['id'] for it in af.ITEMS if it['model'] == 3]
        out['fin'] = bf.financials(f)
        out['fin']['source_note'] = 'BCTC hợp nhất của từng công ty (công ty không có con thì là BCTC riêng); loại trùng GVR – PHR, DPR, TRC theo BCTC hợp nhất GVR 2025; quan hệ sở hữu khác (PAN, HAG…) chưa đối chiếu'
    failed = [c['id'] for c in C if not c['ok']]
    body = json.dumps(out, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    h = hashlib.sha256(body.encode()).hexdigest()[:16]
    old = load(OUT)
    built = old.get('built_at') if old and old.get('content_hash') == h else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    out = {'built_at': built, 'content_hash': h, **out}
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    if failed:
        print('Fixture không đạt, giữ bản publish trước:', failed)
        for c in C:
            print(' ', 'OK ' if c['ok'] else 'LỖI', c['id'], c['detail'])
        return 1
    OUT.write_text(text + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.AGRI_DATA = ' + text + ';\nwindow.AGRI_FIN = window.AGRI_DATA.fin;\n', encoding='utf-8', newline='\n')
    # bản CSV chuẩn hóa (fact_observation) để tải về / mở bằng Excel (UTF-8 BOM, dấu phẩy, dấu chấm thập phân)
    cols = ['dataset_id', 'series_id', 'metric_id', 'product_id', 'product', 'period', 'period_start', 'period_end', 'period_kind', 'crop_year', 'season',
            'geo_id', 'geo_vintage', 'flow', 'breakdown', 'unit', 'value', 'yoy_pct', 'status', 'agg', 'source_id', 'scheme', 'published_at', 'source_url',
            'locator', 'parent_row', 'derived_formula', 'note', 'row']
    buf = io.StringIO()
    w = csv.DictWriter(buf, cols, extrasaction='ignore', lineterminator='\n')
    w.writeheader()
    w.writerows(F)
    OUT_CSV.write_text('﻿' + buf.getvalue(), encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), round(len(text) / 1024), 'KB ·', len(F), 'quan sát nền ·', len(S), 'chuỗi lịch sử',
          {k: (len(v['records']), v['records'][-1]['date']) for k, v in list(S.items())[:3]}, '· fin', 'fin' in out and len(out['fin']['companies']), 'mã')
    for c in C:
        print('  OK ', c['id'], c['detail'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
