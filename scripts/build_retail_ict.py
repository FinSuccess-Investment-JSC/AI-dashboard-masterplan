#!/usr/bin/env python3
"""Dựng data/retail-ict.js (window.RETAIL_ICT) cho chuỗi giá trị bán lẻ ICT (Bán lẻ › Bức tranh ngành › Bán lẻ hiện đại & điện máy).

  python scripts/build_retail_ict.py

Đầu vào nhập tay: data/retail/ict/metrics.json (mỗi chỉ tiêu một dòng, nguồn ở "sources"). Thêm kỳ mới (2026, 2027…) chỉ cần
thêm dòng, giao diện Ban-le/app/retail-ict.js tự lấy kỳ mới nhất. Ghi đủ metadata chuẩn: metric_id, metric_name, category, entity,
period, period_type, value, unit, geography, scope, methodology, source_name, source_url, source_publication_date, data_status,
last_updated, notes. Kiểm tra (lỗi thì dừng, không ghi): tổng tỷ trọng theo thị trường, thị phần bán lẻ, thị phần thương hiệu
mỗi kỳ = 100 ± 0,6; tổng giá trị theo thị trường khớp tổng nhập khẩu; null giữ null (không đổi thành 0).
"""
import datetime as dt, json, sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/retail/ict/metrics.json'
OUT = ROOT / 'data/retail-ict.js'
STATUS = {'reported', 'preliminary', 'estimated', 'implied', 'latest_disclosed', 'unverified', 'unavailable'}


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    srcs, rows, errs = d['sources'], [], []
    for m in d['metrics']:
        s = srcs[m['source']]
        if m['data_status'] not in STATUS:
            errs.append(f"{m['metric_id']} {m['entity']}: data_status lạ")
        rows.append({'metric_id': m['metric_id'], 'metric_name': m['metric_name'], 'category': m['category'], 'entity': m['entity'],
                     'ticker': m.get('ticker'), 'period': m['period'], 'period_type': m['period_type'], 'value': m.get('value'),
                     'share': m.get('share'), 'label': m.get('label'), 'unit': m.get('unit'), 'geography': m.get('geography', 'Việt Nam'),
                     'scope': m.get('scope'), 'methodology': m.get('methodology'), 'source_name': s['name'], 'source_url': s.get('url'),
                     'source_publication_date': s.get('date'), 'data_status': m['data_status'], 'last_updated': dt.date.today().isoformat(),
                     'notes': m.get('notes')})
    g = defaultdict(list)
    for r in rows:
        g[(r['metric_id'], r['period'])].append(r)
    for (mid, per), rs in g.items():
        if mid in ('retail_share', 'phone_brand_share'):
            t = sum(r['value'] for r in rs if r['value'] is not None)
            if abs(t - 100) > .6: errs.append(f'{mid} {per}: tổng {t}%')
        if mid == 'imp_phone_by_origin':
            t = sum(r['share'] for r in rs)
            if abs(t - 100) > .6: errs.append(f'{mid} {per}: tổng tỷ trọng {t}%')
            tot = next((r['value'] for r in rows if r['metric_id'] == 'imp_phone_total' and r['period'] == per), None)
            if tot is not None and abs(sum(r['value'] for r in rs) - tot) > .02: errs.append(f'{mid} {per}: tổng giá trị ≠ {tot}')
    if errs:
        print('build_retail_ict: dữ liệu không đạt:', '; '.join(errs)); return 1
    OUT.write_text('/* Sinh bởi scripts/build_retail_ict.py từ data/retail/ict/metrics.json — không sửa tay. */\nwindow.RETAIL_ICT = '
                   + json.dumps({'built_at': dt.date.today().isoformat(), 'metrics': rows}, ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8', newline='\n')
    print(f'build_retail_ict: {len(rows)} chỉ tiêu')
    return 0


if __name__ == '__main__':
    sys.exit(main())
