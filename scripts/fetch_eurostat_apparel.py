#!/usr/bin/env python3
"""EU nhập khẩu may mặc theo nước xuất xứ, theo tháng (Dệt may › Bức tranh ngành › Thị trường, 08/12/2026).

Nguồn: Eurostat Comext, bộ DS-059341 "International trade of EU and non-EU countries since 2002 by HS2-4-6",
API công khai không cần khoá. Người nhập: EU27_2020; đối tác: ngoài EU (EXT_EU27_2020) và các nước xuất khẩu
may mặc lớn; nhóm HS 61 (dệt kim) và HS 62 (không dệt kim); chiều nhập (flow=1); trị giá EUR và khối lượng kg.

Lưu số gốc của Eurostat (không quy đổi, không nội suy). Tháng chưa công bố hoặc bị bảo mật thì không có khóa.

    python3 scripts/fetch_eurostat_apparel.py            # ghi data/raw/public/eurostat-apparel.json
"""
import datetime as dt
import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/eurostat-apparel.json'
API = 'https://ec.europa.eu/eurostat/api/comext/dissemination/statistics/1.0/data/DS-059341'
PAGE = 'https://ec.europa.eu/eurostat/databrowser/view/ds-059341/default/table'
SINCE = '2018-01'
PARTNERS = {'EXT_EU27_2020': 'Ngoài EU (tổng nhập khẩu)', 'CN': 'Trung Quốc', 'BD': 'Bangladesh', 'TR': 'Thổ Nhĩ Kỳ', 'VN': 'Việt Nam',
            'IN': 'Ấn Độ', 'KH': 'Campuchia', 'PK': 'Pakistan'}
PRODUCTS = {'61': 'HS 61 · quần áo dệt kim', '62': 'HS 62 · quần áo không dệt kim'}
INDICATORS = {'VALUE_EUR': 'eur', 'QUANTITY_KG': 'kg'}


def get(params):
    q = urlencode([('format', 'JSON'), ('lang', 'en')] + params)
    r = subprocess.run(['curl', '-sfL', '-m', '180', f'{API}?{q}'], check=True, capture_output=True)
    return json.loads(r.stdout)


def decode(d):
    """JSON-stat 2.0 → {(partner, product, indicator, month): value}."""
    ids, size = d['id'], d['size']
    cats = [sorted(d['dimension'][k]['category']['index'].items(), key=lambda x: x[1]) for k in ids]
    out = {}
    for flat, v in d.get('value', {}).items():
        i, idx = int(flat), []
        for s in reversed(size):
            idx.append(i % s)
            i //= s
        key = dict(zip(ids, (cats[j][n][0] for j, n in enumerate(reversed(idx)))))
        out[(key['partner'], key['product'], key['indicators'], key['time'])] = v
    return out


def main():
    params = [('freq', 'M'), ('reporter', 'EU27_2020'), ('flow', '1'), ('sinceTimePeriod', SINCE)]
    params += [('partner', p) for p in PARTNERS] + [('product', p) for p in PRODUCTS] + [('indicators', k) for k in INDICATORS]
    try:
        d = get(params)
    except Exception as e:
        print('eurostat: lỗi tải, giữ dữ liệu cũ:', e, file=sys.stderr)
        return 1
    cells = decode(d)
    if not cells:
        print('eurostat: không có số, giữ dữ liệu cũ', file=sys.stderr)
        return 1
    series = {}
    for (p, h, ind, m), v in cells.items():
        if v is None:
            continue
        series.setdefault(p, {}).setdefault(h, {}).setdefault(INDICATORS[ind], {})[m] = v
    for p in series.values():
        for h in p.values():
            for k in h:
                h[k] = dict(sorted(h[k].items()))
    last = max(m for (_, _, _, m) in cells)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc = {'source': 'Eurostat Comext · DS-059341 (EU27, nhập khẩu theo nước xuất xứ, HS 61 và 62)', 'url': PAGE, 'api': API,
           'eurostat_updated': d.get('updated'), 'checked': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'partners': PARTNERS, 'products': PRODUCTS, 'units': {'eur': 'EUR', 'kg': 'kg'}, 'last_month': last, 'series': series}
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(doc, ensure_ascii=False, indent=0) + '\n')
    print('eurostat-apparel:', last, {p: len(series.get(p, {}).get('61', {}).get('eur', {})) for p in PARTNERS})
    return 0


if __name__ == '__main__':
    sys.exit(main())
