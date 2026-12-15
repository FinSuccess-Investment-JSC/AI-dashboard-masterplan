#!/usr/bin/env python3
"""Dựng data/vlxd-domestic-prices.(json|js) - giá nội địa nhựa đường 60/70, kính, gạch ốp lát cho dashboard VLXD.

Đọc:  data/raw/vlxd-prices/observations*.csv  (gộp mọi file, chống trùng record_id; bản ghi gốc đã kiểm ảnh trang; scripts/fetch_vlxd_prices.py chỉ thêm tài liệu
                                                và dòng chờ duyệt, không tự nhập số)
      data/material-prices.json                (giá nhựa đường bình quân vùng theo quý của Viện KTXD - tái dùng, không tải lại)
Quy tắc cứng: không nội suy / ffill; ô thiếu = null kèm lý do; mỗi chuỗi là MỘT tổ hợp
(nhà cung cấp, sản phẩm, đóng gói, kho, VAT, điều kiện giao[, đơn vị công bố]) - không trộn xá với phuy, VAT với chưa VAT,
kho với giao công trường, 60/70 với polymer/PG64; một tháng có nhiều kỳ giá -> giá cuối tháng chỉ khi mọi kỳ có ngày hiệu lực.

    python -I scripts/build_vlxd_prices.py
"""
import csv
import datetime as dt
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/vlxd-prices'
OBS_GLOB = 'observations*.csv'  # observations.csv + các file bổ sung (observations_depots.csv, observations_ninhbinh_hist.csv...)
MANIFEST = ROOT / 'data/raw/vlxd-prices/manifest.json'
MATERIAL = ROOT / 'data/material-prices.json'
OUT_JSON = ROOT / 'data/vlxd-domestic-prices.json'
OUT_JS = ROOT / 'data/vlxd-domestic-prices.js'
WINDOW_START = '2019-01'


def months_between(a, b):
    y, m = int(a[:4]), int(a[5:7])
    out = []
    while f'{y}-{m:02d}' <= b:
        out.append(f'{y}-{m:02d}')
        m += 1
        if m > 12:
            y, m = y + 1, 1
    return out


def tier(pct):
    return 'A' if pct >= 100 else 'B' if pct >= 95 else 'C' if pct >= 80 else 'D'


def cov(values, start, end, expected_periods, auto, auto_note):
    avail = sum(v is not None for v in values)
    exp = len(expected_periods)
    pct = round(100 * avail / exp, 1) if exp else 0.0
    own = len(values)
    return {'window_start': expected_periods[0] if expected_periods else None, 'window_end': expected_periods[-1] if expected_periods else None,
            'expected': exp, 'available': avail, 'missing': exp - avail, 'coverage_pct': pct, 'tier': tier(pct),
            'own_span': {'start': start, 'end': end, 'periods': own, 'available': avail,
                         'coverage_pct': round(100 * avail / own, 1) if own else 0.0, 'tier': tier(100 * avail / own) if own else 'D'},
            'auto_update': auto, 'auto_update_note': auto_note}


def read_obs():
    """Gộp mọi data/raw/vlxd-prices/observations*.csv; cùng record_id + cùng nội dung -> bỏ bản lặp, khác nội dung -> lỗi."""
    rows, seen = [], {}
    header = None
    for path in sorted(RAW.glob(OBS_GLOB)):
        with open(path, encoding='utf-8-sig', newline='') as f:
            rd = csv.DictReader(f)
            if header is None:
                header = rd.fieldnames
            elif rd.fieldnames != header:
                raise SystemExit(f'{path.name}: header khác observations.csv')
            for r in rd:
                rid = r['record_id']
                if rid in seen:
                    if seen[rid][1] != r:
                        raise SystemExit(f'record_id trùng nhưng khác nội dung: {rid} ({seen[rid][0]} vs {path.name})')
                    continue
                seen[rid] = (path.name, r)
                rows.append(r)
    return rows


def num(x):
    return float(x) if x not in ('', None) else None


def chain_key(r):
    # đơn vị công bố luôn nằm trong khóa: cùng kho nhưng hai Sở chép công văn khác ngày -> hai chuỗi, không trộn
    # (ADCo không nêu kho: cơ sở giá phụ thuộc đơn vị công bố)
    return (r['supplier'], r['product'], r['packing'], r['depot'], r['vat'], r['delivery'], r['publisher'])


# id chuỗi mới = <hãng>_<đóng gói>_<kho>_<Sở công bố>; chuỗi cũ giữ id (plc_*_thuong_ly của Sở XD Ninh Bình, adco_hy, adco_hp)
DEPOT_TAG = {'Thượng Lý': 'thuong_ly', 'Cam Ranh': 'cam_ranh', 'Cửa Lò': 'cua_lo', 'Thọ Quang': 'tho_quang', 'Nhà Bè': 'nha_be',
             'Trà Nóc': 'tra_noc', 'Gò Dầu': 'go_dau', 'Dung Quất': 'dung_quat', 'Quy Nhơn': 'quy_nhon'}
PUB_TAG = {'Sở Xây dựng Ninh Bình': 'nb', 'Sở Xây dựng Hưng Yên': 'hy', 'Sở Xây dựng Hải Phòng': 'hp', 'Sở Xây dựng Khánh Hòa': 'kh',
           'Sở Xây dựng Quảng Trị': 'qt', 'Sở Xây dựng Đắk Lắk': 'dl', 'Sở Xây dựng An Giang': 'ag', 'Sở Xây dựng Gia Lai': 'gl',
           'Sở Xây dựng Cần Thơ': 'ct', 'Sở Xây dựng Đà Nẵng': 'dn', 'Sở Xây dựng TP. Hồ Chí Minh': 'hcm',
           # 15/12/2026: công văn giá PLC có ngày áp dụng, chép qua công bố nhiều Sở (Thanh Hóa, Gia Lai, Bình Định, Quảng Ngãi...):
           # một chuỗi theo công văn cho mỗi kho, tách khỏi chuỗi theo Sở công bố (data/raw/vlxd-prices/observations_plc_cv.csv)
           'Công văn giá PLC (chép trong công bố các Sở XD)': 'cv'}
BRAND_TAG = {'Petrolimex': 'plc', 'ADCo': 'adco'}


def series_id(r):
    pub = PUB_TAG[r['publisher']]
    if r['brand'] == 'Petrolimex' and r['depot'].startswith('Thượng Lý') and pub == 'nb':
        return 'plc_xa_thuong_ly' if r['packing'] == 'xá' else 'plc_phuy_thuong_ly'
    if r['brand'] == 'ADCo' and pub in ('hy', 'hp'):
        return f'adco_{pub}'
    depot = next((v for k, v in DEPOT_TAG.items() if r['depot'].startswith(k)), None)
    if depot is None:
        raise SystemExit(f"kho chưa có mã trong DEPOT_TAG: {r['depot']} ({r['record_id']})")
    brand = BRAND_TAG.get(r['brand']) or re.sub(r'[^a-z0-9]+', '_', r['brand'].lower()).strip('_')
    pack = {'xá': 'xa', 'phuy': 'phuy'}.get(r['packing'], 'kn')
    return f'{brand}_{pack}_{depot}_{pub}'


def month_value(rows, unit_field):
    """Giá cuối tháng nếu xác định được; trả (value, reason, detail)."""
    detail = [{'effective_date': r['effective_date'] or None, 'period_label': r['period_label'], 'value': num(r[unit_field]), 'record_id': r['record_id']} for r in rows]
    if len(rows) == 1:
        return num(rows[0][unit_field]), None, detail
    if all(r['effective_date'] for r in rows):
        last = max(rows, key=lambda r: r['effective_date'])
        return num(last[unit_field]), None, detail
    return None, 'nhiều mức giá trong tháng nhưng không xác định được mức cuối tháng', detail


def build_monthly(rows, unit_field):
    by_m = defaultdict(list)
    for r in rows:
        by_m[r['month']].append(r)
    first, last = min(by_m), max(by_m)
    months = months_between(first, last)
    values, reasons, detail = [], {}, {}
    for m in months:
        if m in by_m:
            v, why, d = month_value(by_m[m], unit_field)
            values.append(v)
            detail[m] = d
            if why:
                reasons[m] = why
        else:
            values.append(None)
            reasons[m] = 'nguồn không có công bố nhựa đường/gạch tương ứng cho tháng này trong tài liệu đã thu thập'
    return months, values, reasons, detail


def mk_series(sid, label, rows, unit_field, unit, extra, expected, auto, auto_note):
    r0 = rows[0]
    months, values, reasons, detail = build_monthly(rows, unit_field)
    urls = sorted({r['source_url'] for r in rows})
    s = {'label': label, 'freq': 'M', 'unit': unit, 'supplier': r0['supplier'], 'brand': r0['brand'], 'product': r0['product'], 'grade': r0['grade'],
         'packing': r0['packing'], 'depot': r0['depot'], 'province': r0['province'], 'publisher': r0['publisher'], 'vat': r0['vat'],
         'delivery': r0['delivery'], 'price_type': r0['price_type'], 'periods': months, 'months': months, 'values': values,
         'null_reasons': reasons, 'month_detail': {m: d for m, d in detail.items() if len(d) > 1}, 'source_urls': urls,
         'records': [r['record_id'] for r in rows], 'verification': sorted({r['verification'] for r in rows})}
    s.update(extra)
    return s, cov(values, months[0], months[-1], expected, auto, auto_note)


def discrete(r, why):
    return {'record_id': r['record_id'], 'period_label': r['period_label'], 'month': r['month'] or None, 'effective_date': r['effective_date'] or None,
            'supplier': r['supplier'], 'brand': r['brand'], 'product': r['product'], 'packing': r['packing'], 'depot': r['depot'],
            'province': r['province'], 'publisher': r['publisher'], 'vat': r['vat'], 'delivery': r['delivery'], 'price_type': r['price_type'],
            'price_raw': r['price_raw'], 'unit_raw': r['unit_raw'], 'price_vnd_kg': num(r['price_vnd_kg']), 'price_vnd_m2': num(r['price_vnd_m2']),
            'source_url': r['source_url'], 'page': r['page'] or None, 'publication_date': r['publication_date'] or None,
            'verification': r['verification'], 'why_not_in_series': why, 'note': r['note']}


def why_discrete(r):
    if 'KHÔNG VÀO CHUỖI: ' in r['note']:  # lý do ghi sẵn khi nhập (công văn cũ bị chép lại, một điểm...)
        return r['note'].split('KHÔNG VÀO CHUỖI: ', 1)[1]
    if r['doc_id'].startswith('SXD-HaiPhong-T5'):
        return 'bản tháng 5 lặp nguyên kỳ giá tháng 4, không có giá tháng 5'
    if r['vat'] == 'không nêu':
        return 'thông báo không ghi VAT: không ghép với chuỗi chưa VAT'
    if not r['month']:
        why = 'công bố theo quý, không xác định được tháng/kỳ tham chiếu'
        return why + ('; mức giá lệch xa các Sở khác cùng kỳ' if 'Hà Nội' in r['publisher'] else '')
    if r['verification'] == 'text_only':
        return 'một điểm, mới đọc lớp chữ PDF (lớp chữ có thể lệch dòng), chưa kiểm ảnh trang'
    return 'điểm rời rạc, không có chuỗi liên tục cùng tổ hợp'


def ivc_series():
    d = json.loads(MATERIAL.read_text(encoding='utf-8'))
    periods = d['quarterly']['periods']
    geo = d['geo']
    names = {'HN': 'Hà Nội', 'HCM': 'TP. Hồ Chí Minh'}
    out, covs = {}, {}
    exp = [f'{y}Q{q}' for y in range(2019, 2026) for q in range(1, 5)]
    for sid, s in d['quarterly']['series'].items():
        if s['material'] != 'asphalt' or s['status'] != 'PASS':
            continue
        g = s['geo']
        gname = names.get(g) or f"{geo[g]['short']} ({geo[g]['name']})"
        vals = [None if v is None else float(v) for v in s['values']]
        key = f'ivc_{g.lower()}'
        out[key] = {'label': f'Nhựa đường - bình quân thị trường {gname} (Viện KTXD, theo quý)', 'freq': 'Q', 'unit': 'VND/kg', 'supplier': 'Tổng hợp thị trường (Viện Kinh tế xây dựng)',
                    'brand': None, 'product': 'Nhựa đường đặc nóng, phuy, nhũ tương, lỏng MC (bình quân, không tách 60/70)', 'grade': None, 'packing': 'gộp',
                    'depot': 'không nêu', 'province': gname, 'publisher': 'Viện Kinh tế xây dựng - Bộ Xây dựng', 'vat': 'không nêu', 'delivery': 'không nêu',
                    'price_type': 'công bố', 'periods': periods, 'months': None, 'values': vals,
                    'null_reasons': {p: 'không có số' for p, v in zip(periods, vals) if v is None},
                    'source_urls': ['https://kinhtexaydung.gov.vn/chuyen-muc-thong-tin-cong-bo/cac-bao-cao-nghien-cuu-thi-truong/'],
                    'records': [], 'verification': ['material-prices.json (PASS)'], 'month_detail': {},
                    'note': 'Giá bình quân nhiều loại nhựa đường, không phải 60/70 và không cùng cơ sở với chuỗi PLC/ADCo của Sở XD: chỉ so xu hướng, không nối.'}
        a = sum(v is not None for v in vals)
        pct = round(100 * a / len(exp), 1)
        covs[key] = {'window_start': exp[0], 'window_end': exp[-1], 'expected': len(exp), 'available': a, 'missing': len(exp) - a, 'coverage_pct': pct, 'tier': tier(pct),
                     'own_span': {'start': periods[0], 'end': periods[-1], 'periods': len(periods), 'available': a, 'coverage_pct': round(100 * a / len(periods), 1), 'tier': tier(100 * a / len(periods))},
                     'auto_update': True, 'auto_update_note': 'scripts/ivc_material_prices.py + build_material_prices.py (CI hằng tuần); báo cáo quý đăng chậm 2-14 tháng'}
    return out, covs


def main():
    rows = read_obs()
    asphalt = [r for r in rows if r['commodity'] == 'asphalt']
    tile = [r for r in rows if r['commodity'] == 'tile']
    last_month = max(r['month'] for r in rows if r['month'])
    expected = months_between(WINDOW_START, last_month)

    series_a, series_t, cov_all = {}, {}, {}
    chains = defaultdict(list)
    for r in asphalt:
        if r['use_in_chain'] == 'yes':
            chains[chain_key(r)].append(r)
    for key, rs in sorted(chains.items(), key=lambda kv: series_id(kv[1][0])):
        brand, r0 = rs[0]['brand'], rs[0]
        sid = series_id(r0)
        if sid in series_a:
            raise SystemExit(f'hai tổ hợp khác nhau cùng id chuỗi {sid}')
        note = 'Tự cập nhật phần tải PDF (fetch_vlxd_prices.py); nhập số cần đọc ảnh trang (lớp chữ lệch dòng)'
        if sid in ('plc_xa_thuong_ly', 'plc_phuy_thuong_ly'):
            label = f"Nhựa đường 60/70 {r0['packing']} - Petrolimex (PLC), giá bán tại nhà máy Thượng Lý, chưa VAT"
        elif sid.endswith('_cv'):
            label = f"Nhựa đường 60/70 {r0['packing']} - Petrolimex (PLC), kho {r0['depot'].split(' (')[0]}, chưa VAT, tại kho - theo công văn giá PLC"
        elif brand == 'ADCo' and sid in ('adco_hy', 'adco_hp'):
            label = f"Nhựa đường 60/70 ADCo - công bố của {r0['publisher']}, chưa VAT"
        else:
            vat = 'chưa VAT' if r0['vat'] == 'chưa' else 'gồm VAT' if r0['vat'] == 'gồm' else f"VAT {r0['vat']}"
            label = f"Nhựa đường 60/70 {r0['packing']} - {r0['brand']}, kho {r0['depot']}, {vat}, {r0['delivery']} - công bố của {r0['publisher']}"
        extra = {}
        if sid.endswith('_cv'):
            extra['note'] = ('Giá niêm yết theo công văn PLC (ngày áp dụng ghi trên công văn), đọc từ bản chép trong công bố của nhiều Sở XD; '
                             'tháng có nhiều công văn lấy công văn có ngày áp dụng muộn nhất (giá cuối tháng). Không phải giá thực hiện bình quân của PLC. '
                             'Không nối với chuỗi theo từng Sở công bố. Phần lớn đọc lớp chữ PDF/HTML, một số đã kiểm ảnh trang (xem verification từng bản ghi).')
        if brand == 'ADCo' and rs[0]['publisher'].endswith('Hưng Yên'):
            extra['note'] = 'Sở XD Hưng Yên công bố VND/tấn có lẻ (bình quân theo ngày trong tháng, cách tính không nêu); đã đổi sang VND/kg. Không nối với chuỗi Hải Phòng.'
        if brand == 'ADCo' and rs[0]['publisher'].endswith('Hải Phòng'):
            extra['note'] = 'Tháng 4: hai kỳ (01-10/4: 21.500; 11-30/4: 21.000) -> lấy kỳ cuối. Tháng 5: bản công bố lặp kỳ giá tháng 4 nên để trống.'
        s, c = mk_series(sid, label, rs, 'price_vnd_kg', 'VND/kg', extra, expected, True, note)
        if brand == 'ADCo' and rs[0]['publisher'].endswith('Hải Phòng'):
            # tháng 5 có công bố nhưng chỉ lặp kỳ tháng 4: ghi lý do rõ thay vì "không có tài liệu"
            for m in s['months']:
                if m == '2026-05' and s['values'][s['months'].index(m)] is None:
                    s['null_reasons'][m] = 'bản công bố tháng 5 lặp nguyên hai kỳ giá của tháng 4, không có giá tháng 5'
        series_a[sid] = s
        cov_all[sid] = c
    iv, ivc = ivc_series()
    series_a.update(iv)
    cov_all.update(ivc)
    disc_a = [discrete(r, why_discrete(r)) for r in asphalt if r['use_in_chain'] != 'yes']

    tchains = defaultdict(list)
    for r in tile:
        if r['use_in_chain'] == 'yes':
            tchains[(r['supplier'], r['product'], r['vat'], r['delivery'], r['province'])].append(r)
    for key, rs in tchains.items():
        sid = 'tile_viglacera_granite6060_hung_yen'
        s, c = mk_series(sid, 'Gạch granite 60x60 Viglacera (PG5-6601,02; PG6-6601,02), chân công trình, chưa VAT - Sở XD Hưng Yên', rs, 'price_vnd_m2', 'VND/m2',
                         {'note': 'Giá nhà cung cấp công bố, không đổi 7 tháng; không phải giá bán thực tế của doanh nghiệp.'}, expected, True,
                         'Tự cập nhật phần tải PDF; nhập số cần đọc ảnh trang')
        series_t[sid] = s
        cov_all[sid] = c
    disc_t = [discrete(r, 'một điểm quý III/2026; nguồn Hà Nội chỉ còn từ Q3/2026') for r in tile if r['use_in_chain'] != 'yes']

    manifest = json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {'docs': {}}
    out = {
        'schema': 1,
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'as_of': {'latest_month_with_data': last_month, 'coverage_window': {'start': WINDOW_START, 'end': last_month, 'months': len(expected)}},
        'rules': ['không nội suy/ffill; null kèm lý do trong null_reasons', 'mỗi chuỗi là một tổ hợp (nhà cung cấp, sản phẩm, đóng gói, kho, VAT, điều kiện giao[, Sở công bố với ADCo])',
                  'không lấy giá một tỉnh đại diện cả nước; giá nhà cung cấp công bố không phải giá thực tế của doanh nghiệp',
                  'tier theo coverage so với cửa sổ 2019-01 đến tháng mới nhất: A=100%, B>=95%, C 80-95%, D<80%; own_span là coverage trong khoảng tự thân của chuỗi'],
        'asphalt': {'unit': 'VND/kg', 'series': series_a, 'discrete': disc_a},
        'glass': {'unit': 'VND/m2', 'series': {}, 'discrete': [],
                  'unavailable_reason': 'Kính nổi 5/8/10 mm không có dòng giá riêng, nhất quán theo tháng trong các công bố Sở XD đã duyệt (Hưng Yên, Ninh Bình, Hải Phòng, Hà Nội Q3/2026): chỉ có kính an toàn/dán/cường lực theo cấu kiện hoặc cửa nhôm kính. Chưa nhập số để tránh ghép khác quy cách.'},
        'tile': {'unit': 'VND/m2', 'series': series_t, 'discrete': disc_t},
        'coverage': cov_all,
        'sources': [
            {'id': 'mirror_sxd', 'name': 'Công bố giá VLXD hằng tháng của các Sở XD (bản sao PDF tại media.vatlieuxaydung.org.vn, từ 2026)', 'used_for': ['asphalt', 'tile'], 'frequency': 'tháng, đăng trễ ~1 tháng',
             'auto_update': 'tải PDF + dòng chờ duyệt tự động (fetch_vlxd_prices.py); nhập số: bán tự động (đọc ảnh trang)', 'url': 'https://vatlieuxaydung.org.vn/cong-bo-gia-vlxd-cac-tinh-thanh-219'},
            {'id': 'hanoi_sxd', 'name': 'Sở XD Hà Nội - công bố giá một số VLXD (Phụ lục 1, theo quý)', 'used_for': ['asphalt', 'tile'], 'frequency': 'quý; web cũ đã mất, chỉ còn từ Q3/2026',
             'auto_update': 'tải PDF tự động; nhập số thủ công (lớp chữ lệch dòng)', 'url': 'https://soxaydung.hanoi.gov.vn/kinh-te-vat-lieu-xay-dung'},
            {'id': 'ivc', 'name': 'Viện Kinh tế xây dựng - báo cáo thị trường VLXD theo quý (giá bình quân vùng)', 'used_for': ['asphalt'], 'frequency': 'quý, đăng chậm 2-14 tháng',
             'auto_update': 'có (ivc_material_prices.py, data/material-prices.json)', 'url': 'https://kinhtexaydung.gov.vn/chuyen-muc-thong-tin-cong-bo/cac-bao-cao-nghien-cuu-thi-truong/'},
            {'id': 'ninhbinh_2020_2024', 'name': 'Sở XD Ninh Bình - công bố giá VLXD tháng 2020-2024 (PDF scan ảnh, không có lớp chữ)', 'used_for': ['asphalt'], 'frequency': 'tháng',
             'auto_update': 'không: cần OCR/đọc ảnh; chưa nhập số', 'url': 'https://soxaydung.ninhbinh.gov.vn/cong-bo-don-gia-vlxd'},
            {'id': 'plc_cv', 'name': 'Công văn giá nhựa đường PLC (CV-PLC.NĐ-TTPC) chép trong công bố giá VLXD của Sở XD Thanh Hóa, Gia Lai, Bình Định, Quảng Ngãi; kho công bố tại kinhtexaydung.gov.vn', 'used_for': ['asphalt'],
             'frequency': 'theo lần điều chỉnh giá (thường đầu tháng, có tháng nhiều lần)', 'auto_update': 'không: nhập tay theo bản vá 15/12/2026 (observations_plc_cv.csv)',
             'url': 'https://kinhtexaydung.gov.vn/chuyen-muc-thong-tin-cong-bo/nhua-duong/'},
            {'id': 'plc', 'name': 'Petrolimex / Công ty TNHH Nhựa đường Petrolimex - bảng giá', 'used_for': ['asphalt'], 'frequency': 'không công khai',
             'auto_update': 'không: plc.petrolimex.com.vn không đăng bảng giá nhựa đường; chỉ qua công văn/Sở XD', 'url': 'https://plc.petrolimex.com.vn/linh-vuc-kinh-doanh/nhua-duong/nhua-duong-6070.html'},
            {'id': 'widata', 'name': 'WiData MCP (wi_data_search "nhựa đường")', 'used_for': [], 'frequency': 'ngày',
             'auto_update': 'không dùng: chỉ có nhựa đường Trung Quốc (CNY/tấn) và bê tông nhựa Carboncor; không có 60/70 Việt Nam, kính nổi, gạch ốp lát', 'url': ''}],
        'manifest_docs': {k: {'url': v['url'], 'sha256': v['sha256'], 'pages': v['pages'], 'status': v['status']} for k, v in sorted(manifest['docs'].items())},
        'limitations': [
            'Chuỗi theo công văn giá PLC (7 kho, 15/12/2026): Thượng Lý, Cửa Lò liền 9/2024-12/2025; đủ 7 kho chỉ ở 4/2022, 9/2024, 6-9/2025, 9/2026; 10/2026 chỉ có giá xá Cửa Lò, Quy Nhơn, Trà Nóc; 11/2026 chỉ Thượng Lý, Cửa Lò. Còn thiếu Thượng Lý 6-8/2024, 1-3/2024; chưa có công văn tháng 12/2026.',
            'Chuỗi theo Sở công bố chỉ có từ 2026 (bản sao media.vatlieuxaydung.org.vn chỉ có từ 2026): miền Bắc - PLC Thượng Lý (Sở XD Ninh Bình T1-T9), ADCo (Hưng Yên T3-T9, Hải Phòng T4-T8); miền Trung - PLC Cửa Lò và Thọ Quang (Sở XD Quảng Trị T1-T9), PLC Cam Ranh (Sở XD Khánh Hòa T1-T8). Các nguồn tháng 2019-2025 là PDF ảnh scan (Ninh Bình) hoặc web đã mất (Hà Nội); cần OCR để lấp.',
            'Miền Nam chưa có chuỗi tháng: Sở XD TP.HCM đăng bảng nhựa đường dạng ảnh scan (chỉ T7/2026 đọc được: ADCo-SRC kho Gò Dầu 18.900, M.T.T 18.000); Cần Thơ để trống nhóm nhựa đường (T1/2026); Đồng Nai, Tây Ninh, Vĩnh Long, Đồng Tháp, Cà Mau, Lâm Đồng chỉ có Excel tháng 10/2026 trên bản sao; An Giang (Trường Thắng) chép giá 15.500 của bảng giá 09/6/2025 suốt T1-T8/2026. Giá PLC Nhà Bè/Trà Nóc chỉ có ở các kỳ công văn PLC đã thu thập (chuỗi *_cv), không liên tục.',
            'ADCo ngoài Hưng Yên/Hải Phòng (bản vá 15/12/2026): Quảng Ninh 11/2025 (giao Đoạn Xá), Thái Nguyên 2/2026 (chưa rõ VAT), Huế kho Chân Mây 7-9/2026 (chưa rõ VAT) chỉ để điểm rời; chưa có ADCo 10-12/2026.',
            'Đắk Lắk: khối PLC "giao trạm BTN Đắk Lắk" giữ 13.800/15.500 suốt T1-T7/2026 không ghi số/ngày công văn (nghi chép lại giá cũ) - không nhập; khối PLC kho Quy Nhơn chép CV 447 ngày 25/3/2026 trong T4-T8 rồi CV 1409 ngày 01/10/2026 - chỉ để điểm rời. Đà Nẵng và Huế: công bố không có dòng nhựa đường 60/70 (bản sao "sxd_hue t6/2026" thực chất là công bố Quảng Trị T7).',
            'Quảng Trị tháng 9/2026 có 4 kỳ giá (15/8, 01/9, 15/9, 21/9): giá tháng = kỳ 21/9 (24.200 xá); kỳ 15/9 không có dòng 60/70 phuy. Các Sở chép giá PLC theo công văn có độ trễ khác nhau: không so sánh chênh lệch kho giữa các Sở theo từng tháng mà không xem ngày công văn.',
            'Hải Phòng tháng 1-3/2026 không có bảng nhựa đường trong bản công bố; tháng 5 lặp kỳ tháng 4.',
            'Hà Nội Q3/2026 (PLC/ADCo 24.200 đ/kg) cao hơn 20-30% so với tháng 7-9 của Sở khác: để ở danh sách rời rạc.',
            'IVC chỉ là bình quân vùng theo quý, không cùng định nghĩa với chuỗi PLC/ADCo.',
            'Kính nổi và gạch theo quy cách benchmark chưa có chuỗi liên tục; chuỗi gạch hiện có là một mã Viglacera tại Hưng Yên (giá hằng số 7 tháng).']}
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    OUT_JS.write_text('window.VLXD_DOMESTIC_PRICES=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    for sid, c in cov_all.items():
        print(f"{sid}: {c['available']}/{c['expected']} {c['coverage_pct']}% tier {c['tier']} | own {c['own_span']['start']}..{c['own_span']['end']} {c['own_span']['coverage_pct']}%")


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
