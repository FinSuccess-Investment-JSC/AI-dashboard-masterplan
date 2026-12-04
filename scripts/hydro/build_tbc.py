#!/usr/bin/env python3
"""TBC (CTCP Thủy điện Thác Bà) — dữ liệu quý nhà máy Thác Bà 1 (120 MW) → data/hydro/tbc.json + data/hydro-tbc.js (window.HYDRO_TBC), 03/12/2026.

Nguồn gốc dữ liệu: bộ dữ liệu SƠ BỘ do người dùng cung cấp (data/hydro/tbc_quarterly.csv; đối chiếu năm: data/hydro/tbc_annual_reference.csv), CHƯA đối chiếu
với tài liệu gốc — trạng thái reported/derived là theo bộ dữ liệu đó. Khi có số chính xác hơn: sửa CSV rồi chạy lại script; số cũ được lưu vào `adjustments`.

Khóa: ticker + asset_id + period + metric (chạy lại không nhân đôi). Không nội suy tháng, không chuyển null thành 0, không gộp Thác Bà 2, Mường Hum, Bản Xèo.
    python scripts/hydro/build_tbc.py
"""
import csv
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
D = ROOT / 'data'
CSV_Q, CSV_Y = D / 'hydro' / 'tbc_quarterly.csv', D / 'hydro' / 'tbc_annual_reference.csv'
OUT_JSON, OUT_JS = D / 'hydro' / 'tbc.json', D / 'hydro-tbc.js'
ASSET = 'tbc-thac-ba-1'
SRC_URL = 'https://thacba.vn/c3/pages-t/Bao-cao-tai-chinh-8-138.aspx'
DOC = 'Bộ dữ liệu sơ bộ do người dùng cung cấp 03/12/2026 (tổng hợp từ BCTC, giải trình, BCTN TBC và REE); chưa đối chiếu tài liệu gốc'
METHOD = {'reported': 'Công bố trực tiếp (theo bộ dữ liệu sơ bộ)', 'derived': 'Suy ngược từ chênh lệch cùng kỳ hoặc doanh thu bán điện ÷ giá bán bình quân (chi tiết từng kỳ chưa ghi)', 'missing': None}
METRICS = {'volume_million_kwh': ('volume_status', 'sản lượng điện thương phẩm, triệu kWh'), 'asp_vnd_kwh': ('asp_status', 'giá bán điện bình quân, đồng/kWh')}


def num(s):
    s = (s or '').strip()
    return float(s) if s else None


def main():
    old = json.loads(OUT_JSON.read_text(encoding='utf-8')) if OUT_JSON.exists() else {}
    prev = {(r['ticker'], r['asset_id'], r['period'], r['metric']): r for r in old.get('points', [])}
    adjustments = list(old.get('adjustments', []))
    today = date.today().isoformat()
    points, seen = [], set()
    with CSV_Q.open(encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            for metric, (stcol, desc) in METRICS.items():
                v, st = num(r[metric]), r[stcol].strip() or 'missing'
                key = (r['ticker'], ASSET, r['period'], metric)
                assert key not in seen, f'trùng khóa {key}'
                seen.add(key)
                if st != 'missing' and v is None:
                    raise SystemExit(f'{key}: trạng thái {st} nhưng không có giá trị')
                if st == 'missing' and v is not None:
                    raise SystemExit(f'{key}: trạng thái missing nhưng có giá trị')
                o = prev.get(key)
                p = {'ticker': r['ticker'], 'asset_id': ASSET, 'plant': r['plant'], 'period': r['period'], 'metric': metric, 'metric_definition': desc, 'value': v, 'data_status': st,
                     'source_url': SRC_URL, 'source_document': DOC, 'source_page': None, 'published_date': None, 'calculation_method': METHOD[st], 'last_updated': today}
                if o and (o['value'] != v or o['data_status'] != st):
                    adjustments.append({'key': list(key), 'old_value': o['value'], 'old_status': o['data_status'], 'new_value': v, 'new_status': st, 'changed_on': today})
                elif o:
                    p['last_updated'] = o['last_updated']  # không đổi thì giữ ngày cũ: chạy lại không tạo khác biệt
                points.append(p)
    qsum = {}
    for p in points:
        if p['metric'] == 'volume_million_kwh' and p['value'] is not None:
            qsum[p['period'][:4]] = qsum.get(p['period'][:4], 0) + p['value']
    ref = []
    with CSV_Y.open(encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            a, b = float(r['quarterly_sum_million_kwh']), float(r['annual_reference_million_kwh'])
            calc = round(qsum.get(r['year'], 0), 2)
            ref.append({'year': int(r['year']), 'quarterly_sum': a, 'annual_reference': b, 'reference_status': r['reference_status'], 'diff': round(a - b, 2), 'diff_pct': round((a / b - 1) * 100, 2),
                        'quarterly_sum_recomputed': calc, 'recompute_ok': abs(calc - a) < 0.011, 'reconciled': False,
                        'note': 'Chưa reconcile: cần kiểm tra phạm vi tài sản, định nghĩa sản lượng và làm tròn trước khi phân bổ chênh lệch.'})
    doc = {'schema': 1, 'source': 'tbc', 'tickers': ['TBC'], 'retrieved_at': today, 'status': 'preliminary_unverified', 'last_data_period': max(p['period'] for p in points if p['value'] is not None),
           'plants': [{'plant_id': ASSET, 'name': 'Thủy điện Thác Bà 1', 'plant': 'Thac Ba 1', 'installed_capacity_mw': 120, 'scope': 'Chỉ nhà máy Thác Bà 1; không gồm Thác Bà 2, Mường Hum, Bản Xèo'}],
           'points': points, 'annual_reconciliation': ref, 'adjustments': adjustments,
           'issues': ['Bộ dữ liệu sơ bộ, cần đối chiếu tài liệu gốc trước khi xác nhận reported/derived trong production.',
                      'Giá bán bình quân 2021 chưa thu thập được (missing). Không nội suy.',
                      'Chênh lệch giữa tổng bốn quý và số năm chưa reconcile (xem annual_reconciliation).']}
    OUT_JSON.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.HYDRO_TBC=' + json.dumps(doc, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(len(points), 'điểm dữ liệu,', len(adjustments), 'điều chỉnh')


if __name__ == '__main__':
    main()
