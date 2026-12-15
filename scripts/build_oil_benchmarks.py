#!/usr/bin/env python3
"""Build data/oil-benchmarks.json: giá dầu tham chiếu theo tháng cho tab VLXD › Nhựa đường (FRED, không cần khóa).

Chuỗi (tháng, từ 2019):
  MCOILBRENTEU  Brent giao ngay FOB châu Âu, bình quân tháng, USD/thùng – EIA qua FRED
  POILDUBUSDM   Dầu Dubai, bình quân tháng, USD/thùng – IMF (Primary Commodity Prices) qua FRED
Tách riêng khỏi data/plastic-prices.json (Brent IMF POILBREUSDM): mỗi nguồn một chuỗi, không nối, không ghi đè.
Tệp riêng để ticker trang Nhựa (đọc mọi chuỗi trong plastic-prices) không nhận thêm chuỗi.
Brent EIA tháng chưa kết thúc: FRED chưa có bình quân tháng nên không có dòng, không tự tính bình quân từ số ngày.

    python -I scripts/build_oil_benchmarks.py
"""
import csv
import io
import json
import sys
from datetime import date
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/oil-benchmarks.json'
FIRST = '2019-01'
SERIES = {
    'brent_eia': ('MCOILBRENTEU', 'Dầu Brent giao ngay (FOB châu Âu)', 'USD/thùng', 'EIA qua FRED', 'https://www.eia.gov/dnav/pet/hist/rbrtem.htm'),
    'dubai_imf': ('POILDUBUSDM', 'Dầu Dubai', 'USD/thùng', 'IMF qua FRED', 'https://fred.stlouisfed.org/series/POILDUBUSDM'),
}


def fetch(fid):
    r = requests.get(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={fid}', timeout=60)
    r.raise_for_status()
    rows = list(csv.reader(io.StringIO(r.text)))
    if not rows or len(rows[0]) != 2:
        raise ValueError(f'{fid}: CSV không đúng dạng')
    out = [[d[:7], round(float(v), 3)] for d, v in rows[1:] if d[:7] >= FIRST and v not in ('', '.')]
    if len(out) < 60:
        raise ValueError(f'{fid}: quá ít dòng ({len(out)})')
    return out


def main():
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'series': {}}
    payload = {'schema': 1, 'built_at': date.today().isoformat(), 'basis': 'bình quân tháng', 'series': {}}
    for key, (fid, name, unit, src, page) in SERIES.items():
        try:
            recs = fetch(fid)
        except Exception as e:  # giữ bản cũ (last-good) khi FRED lỗi
            if key not in old['series']:
                raise
            print(f'{key}: lỗi tải ({e}), giữ bản cũ', file=sys.stderr)
            payload['series'][key] = old['series'][key]
            continue
        prev = {m: v for m, v in old['series'].get(key, {}).get('records', [])}
        if prev and len(recs) < len(prev):
            raise SystemExit(f'{key}: số tháng tụt từ {len(prev)} xuống {len(recs)}, không ghi')
        payload['series'][key] = {'fred_id': fid, 'name': name, 'unit': unit, 'source': src, 'source_page': page,
                                  'url': f'https://fred.stlouisfed.org/series/{fid}', 'records': recs}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    for k, v in payload['series'].items():
        print(k, v['records'][0], v['records'][-1], len(v['records']))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
