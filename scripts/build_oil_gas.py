#!/usr/bin/env python3
"""Dựng data/oil-gas.json + data/oil-gas.js (window.OIL_GAS) cho Dầu khí › Bức tranh ngành › 02 Khí & LNG (app/gas-lng.js), 08/12/2026.

Ba khối, mỗi chuỗi có metadata (nguồn, URL, đơn vị, tần suất, kỳ đầu/cuối, trạng thái, cách cập nhật):
  wb      Giá khí/LNG tháng của World Bank Pink Sheet: 'Natural gas, Europe' (TTF), 'Liquefied natural gas, Japan',
          'Natural gas, US' (Henry Hub), USD/MMBtu, từ 2015. Tải trực tiếp file CMO-Historical-Data-Monthly.xlsx;
          lỗi tải → dùng cache data/raw/public/geo-market/pinksheet-energy.json (build_geo_market.py) → giữ bản cũ.
  pm3     PM3 CAA (khu vực thỏa thuận thương mại Malaysia – Việt Nam) theo quý dương lịch, số Hibiscus Petroleum công bố
          trong Corporate Business Update: lưu lượng khí xuất bán toàn mỏ (boe/ngày, 100% PSC), giá khí thực hiện.
          Đọc data/gas-supply/pm3_caa_quarterly.json (scripts/gas_supply/hibiscus_pm3.py), chỉ bản is_current.
  pvgas   Số năm PV GAS công bố: khí ẩm nội địa tiếp nhận vào bờ, LNG nhập khẩu qua kho Thị Vải (triệu m³), kế hoạch 2026
          tách riêng (status=plan). Nhập tay, đã có trên thẻ dau-khi-16; đối chiếu BCTN GAS 2022 và Petrovietnam 2021–2025.
Không nội suy, không forward-fill, không gán 0 cho kỳ thiếu. Chạy lại được: python scripts/build_oil_gas.py [--offline]
"""
import io
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'data' / 'oil-gas.json'
OUT_JS = ROOT / 'data' / 'oil-gas.js'
PM3 = ROOT / 'data' / 'gas-supply' / 'pm3_caa_quarterly.json'
WB_CACHE = ROOT / 'data' / 'raw' / 'public' / 'geo-market' / 'pinksheet-energy.json'
UA = {'User-Agent': 'FinSuccess-dashboard/1.0 (sector research; contact via repository)'}
WB_PAGE_URL = 'https://www.worldbank.org/en/research/commodity-markets'
WB = {  # key: (cột Pink Sheet, khóa trong cache geo-market, tên hiển thị)
    'ttf': ('Natural gas, Europe', 'gas_europe_wb_monthly', 'Khí châu Âu (TTF, World Bank)'),
    'lng_japan': ('Liquefied natural gas, Japan', 'lng_japan_wb_monthly', 'LNG nhập khẩu Nhật Bản (World Bank)'),
    'hh_wb': ('Natural gas, US', 'gas_us_wb_monthly', 'Khí Mỹ (Henry Hub, World Bank)'),
}
FIRST = '2015-01'

PVG_SRC = 'https://www.pvgas.com.vn/'
AR2022 = 'https://static2.vietstock.vn/data/HOSE/2022/BCTN/VN/GAS_Baocaothuongnien_2022.pdf'
PVN_5Y = 'https://moit.gov.vn/tin-tuc/gia-tang-nguon-cung-dau-khi-cung-co-nen-tang-an-ninh-nang-luong.html'
PVGAS = {
    'wet_gas_landed': {
        'name': 'Khí ẩm nội địa tiếp nhận vào bờ (PV GAS)', 'unit': 'triệu m³', 'frequency': 'annual', 'entity': 'PV GAS',
        'stage': 'Tiếp nhận vào bờ (sau khai thác và thu gom, trước xử lý thành khí khô)',
        'points': [['2021', 7386, 'reported'], ['2022', 7994, 'reported'], ['2023', 7473, 'reported'], ['2024', 6400, 'reported'],
                   ['2025', 5861, 'reported'], ['2026', 6535, 'plan']],
        'source': 'PV GAS · công bố kết quả năm và tài liệu ĐHĐCĐ (số đang dùng trên thẻ dau-khi-16)', 'source_url': PVG_SRC,
        'check': 'BCTN GAS 2022 tr. 33: "Tổng sản lượng khí ẩm tiếp nhận gần 8 tỷ m³" (khớp 7.994). Petrovietnam: 35,21 tỷ m³ khí về bờ 2021–2025 '
                 '(phạm vi toàn ngành, tổng 5 năm của chuỗi PV GAS là 35,11 tỷ m³, không thay thế cho nhau).',
        'check_urls': [AR2022, PVN_5Y],
    },
    'lng_imported': {
        'name': 'LNG nhập khẩu qua kho Thị Vải (PV GAS)', 'unit': 'triệu m³', 'frequency': 'annual', 'entity': 'PV GAS',
        'stage': 'LNG nhập khẩu tiếp nhận tại kho (chưa phải lượng tái hóa giao khách hàng)',
        'points': [['2023', 85, 'reported'], ['2024', 400, 'reported'], ['2025', 539, 'reported'], ['2026', 900, 'plan']],
        'source': 'PV GAS · công bố kết quả năm và tài liệu ĐHĐCĐ (số đang dùng trên thẻ dau-khi-16)', 'source_url': PVG_SRC,
        'check': 'PV GAS 6T/2026 công bố nhập khoảng 354 nghìn tấn LNG (đơn vị tấn, không quy đổi sang m³ để cộng với chuỗi này).',
        'check_urls': ['https://nongnghiepmoitruong.vn/pv-gas-mo-rong-chuoi-cung-ung-lng-nham-giam-phat-thai-d825874.html'],
    },
}


def now():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def wb_fetch():
    import openpyxl
    import requests
    sys.path.insert(0, str(ROOT / 'scripts'))
    from fetch_pinksheet import PAGE  # trang Pink Sheet duy nhất của repo; link xlsx đổi theo phiên bản
    page = requests.get(PAGE, headers=UA, timeout=60).text
    m = re.search(r'https://thedocs\.worldbank\.org/en/doc/[^"\']+/CMO-Historical-Data-Monthly\.xlsx', page)
    if not m:
        raise RuntimeError('không thấy link CMO-Historical-Data-Monthly.xlsx')
    r = requests.get(m.group(0), headers=UA, timeout=120)
    r.raise_for_status()
    ws = openpyxl.load_workbook(io.BytesIO(r.content), read_only=True, data_only=True)['Monthly Prices']
    rows = list(ws.iter_rows(values_only=True))
    updated = next((str(x[0]) for x in rows[:6] if x and x[0] and str(x[0]).startswith('Updated on')), None)
    hdr = rows[4]
    out = {}
    for key, (col, _, _) in WB.items():
        j = next(i for i, h in enumerate(hdr) if h and str(h).strip() == col)
        pts = []
        for row in rows[6:]:
            p = str(row[0] or '')
            if re.fullmatch(r'\d{4}M\d{2}', p) and isinstance(row[j], (int, float)):
                ym = p[:4] + '-' + p[5:]
                if ym >= FIRST:
                    pts.append([ym, round(float(row[j]), 3)])
        out[key] = pts
    return out, m.group(0), updated


def wb_cache():
    d = json.loads(WB_CACHE.read_text(encoding='utf-8'))
    out = {}
    for key, (_, ck, _) in WB.items():
        recs = d['series'][ck]['records']
        out[key] = [[r[0][:7], r[1]] for r in recs if r[0][:7] >= FIRST and r[1] is not None]
    return out, d.get('file'), d.get('updated')


def build_wb(offline, old):
    how, err = None, None
    if not offline:
        try:
            pts, url, upd = wb_fetch(); how = 'tải trực tiếp'
        except Exception as e:  # noqa: BLE001
            err = str(e)
    if how is None and WB_CACHE.exists():
        try:
            pts, url, upd = wb_cache(); how = 'cache build_geo_market.py'
        except Exception as e:  # noqa: BLE001
            err = (err or '') + ' | cache: ' + str(e)
    if how is None:
        if old.get('wb'):
            print('Pink Sheet lỗi, giữ bản cũ:', err)
            return old['wb']
        return {'series': {}, 'error': err}
    series = {}
    for key, (col, _, name) in WB.items():
        p = pts.get(key) or []
        if len(p) < 60:
            if old.get('wb', {}).get('series', {}).get(key):
                series[key] = old['wb']['series'][key]; continue
            raise SystemExit(f'Pink Sheet {col}: quá ít kỳ ({len(p)})')
        series[key] = {'series_id': f'wb_pinksheet.{key}', 'name': name, 'source_column': col, 'unit': 'USD/MMBtu', 'currency': 'USD',
                       'frequency': 'monthly', 'status': 'reported', 'first': p[0][0], 'last': p[-1][0], 'points': p}
    return {'source': 'World Bank Commodity Price Data (The Pink Sheet), monthly', 'source_url': WB_PAGE_URL, 'file': url, 'updated': upd,
            'how': how, 'retrieved_at': now(), 'update': 'Tháng: World Bank cập nhật đầu mỗi tháng; chạy lại script.',
            'note': 'LNG Japan là giá LNG nhập khẩu bình quân của Nhật (World Bank), không phải JKM. Natural gas, Europe là giá TTF.',
            'series': series}


def build_pm3(old):
    if not PM3.exists():
        return old.get('pm3') or {}
    d = json.loads(PM3.read_text(encoding='utf-8'))
    rows = {}
    meta = {}
    for o in d['observations']:
        if o.get('frequency') != 'quarterly' or not o.get('is_current'):
            continue
        q = o['calendar_period']  # 2022-Q2
        r = rows.setdefault(q, {'period': q, 'fiscal': o.get('original_fiscal_period'), 'doc': o.get('source_document'), 'published': o.get('publication_date')})
        r[o['metric_id'].replace('pm3_', '')] = o['value']
        meta[o['metric_id'].replace('pm3_', '')] = {'unit': o['unit'], 'basis': o.get('measurement_basis')}
    recs = [rows[k] for k in sorted(rows)]
    if not recs:
        return old.get('pm3') or {}
    return {'series_id': 'hibiscus.pm3_caa.quarterly', 'entity': 'PM3 CAA PSC (Petronas Carigali, PVEP, Hibiscus)', 'frequency': 'quarterly',
            'status': 'reported', 'source': 'Hibiscus Petroleum · Corporate Business Update theo quý',
            'source_url': 'https://ir2.chartnexus.com/hibiscuspetroleum/corporate-business-updates.php', 'first': recs[0]['period'], 'last': recs[-1]['period'],
            'metrics': meta, 'records': recs, 'update': 'Quý: chạy scripts/gas_supply/hibiscus_pm3.py khi Hibiscus đăng CBU mới, rồi chạy lại script này.',
            'note': ('Lưu lượng khí xuất bán cấp toàn mỏ (100% PSC), gồm khí giao cho cả Malaysia (Petronas) và Việt Nam (đường ống PM3 – Cà Mau); '
                     'Hibiscus không công bố phần chia cho từng nước. Năm tài chính Hibiscus kết thúc 30/06, đã quy về quý dương lịch.')}


def main():
    offline = '--offline' in sys.argv
    old = json.loads(OUT_JSON.read_text(encoding='utf-8')) if OUT_JSON.exists() else {}
    pvg = {}
    for k, s in PVGAS.items():
        rep = [p for p in s['points'] if p[2] == 'reported']
        pvg[k] = dict(s, series_id='pvgas.' + k, first=rep[0][0], last=rep[-1][0], status='reported (kế hoạch 2026 ghi status=plan)',
                      update='Năm: nhập tay khi PV GAS công bố kết quả năm / tài liệu ĐHĐCĐ.')
    out = {'schema': 1, 'built': now(), 'wb': build_wb(offline, old), 'pm3': build_pm3(old), 'pvgas': pvg}
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_bytes((json.dumps(out, ensure_ascii=False, indent=1) + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_GAS=' + txt + ';\n').encode('utf-8'))
    w = out['wb'].get('series', {})
    print('oil-gas:', {k: (v['first'], v['last'], len(v['points'])) for k, v in w.items()}, out['wb'].get('how'),
          '| PM3', out['pm3'].get('first'), out['pm3'].get('last'), len(out['pm3'].get('records', [])))


if __name__ == '__main__':
    main()
