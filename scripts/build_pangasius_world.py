#!/usr/bin/env python3
"""Build data/pangasius/web/world.js (window.PANG_WORLD) for Cá tra › Bức tranh ngành › 01 Thị trường thế giới.

Inputs (never retyped by hand):
  data/pangasius/world/noaa_us_imports.json   NOAA Fisheries FOSS, US imports by product × month × origin (sum of
                                              customs-district rows), refreshed here with --fetch
  data/raw/wi/pangasius/world/*.json          WiData results saved verbatim ({tool, input, response}) by
                                              scripts/wi_capture_session.py (EU HS 0304 tables 315/316, China table 318)
  data/raw/public/fred_EXUSEU_from2021.csv    FRED USD per EUR, monthly average (downloaded here with --fetch)

    PYTHONUTF8=1 python scripts/build_pangasius_world.py [--fetch]
"""
import csv
import datetime as dt
import io
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_WI = ROOT / 'data' / 'raw' / 'wi' / 'pangasius' / 'world'
RAW_PUB = ROOT / 'data' / 'raw' / 'public'
SRC = ROOT / 'data' / 'pangasius' / 'world'
NOAA_JSON = SRC / 'noaa_us_imports.json'
FX_CSV = RAW_PUB / 'fred_EXUSEU_from2021.csv'
OUT_JS = ROOT / 'data' / 'pangasius' / 'web' / 'world.js'
OUT_JSON = ROOT / 'data' / 'pangasius' / 'web' / 'world.json'

FIRST_YEAR = 2021
NOAA_URL = 'https://apps-st.fisheries.noaa.gov/ods/foss/trade_data/'
# Nhóm sản phẩm NOAA FOSS (tên sản phẩm theo HTS 10 số). Mỗi nhóm = một mẫu LIKE trên cột name.
NOAA_GROUPS = {
    'pang': {'like': '%PANGASIUS%', 'label': 'Cá tra (mọi dạng)'},
    'tilapia': {'like': 'TILAPIA (OREOCHROMIS SPP.) FILLET FROZEN', 'label': 'Phi lê rô phi đông lạnh'},
    'pollock': {'like': 'GROUNDFISH POLLOCK ALASKA FILLET%FROZEN%', 'label': 'Phi lê cá minh thái Alaska đông lạnh'},
    'cod': {'like': 'GROUNDFISH COD%FILLET%FROZEN%', 'label': 'Phi lê cá tuyết đông lạnh'},
    'ictalurus': {'like': 'CATFISH (ICTALURUS) FILLET FROZEN', 'label': 'Phi lê cá nheo Mỹ (Ictalurus) đông lạnh'},
}
PANG_FILLET_FROZEN = 'CATFISH (PANGASIUS) FILLET FROZEN'

# WiData: EU27 nhập khẩu HS 0304 (giá trị EUR bảng 315 / khối lượng kg bảng 316); Trung Quốc bảng 318 (USD, chỉ giá trị).
EU_IDS = {'VN': (312081, 310879), 'CN': (312069, 310867), 'ALL': (1283967, 1282851)}
CN_IDS = {'VN': 843736, 'RU': 1307974}


def noaa_get(q, offset=0):
    url = NOAA_URL + '?' + urllib.parse.urlencode({'q': json.dumps(q), 'limit': 10000, 'offset': offset})
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (research dashboard build)'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read())
        except Exception:  # noqa: BLE001 — thử lại khi máy chủ NOAA chậm
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def fetch_noaa():
    """Tải NOAA FOSS theo năm × nhóm, cộng các dòng cửa khẩu → (nhóm, tên sản phẩm, tháng, nước) kg + USD."""
    agg, queries = {}, []
    this_year = dt.date.today().year
    for g, cfg in NOAA_GROUPS.items():
        for y in range(FIRST_YEAR, this_year + 1):
            q = {'source': 'IMP', 'year': y, 'name': {'$like': cfg['like']}}
            offset, n = 0, 0
            while True:
                d = noaa_get(q, offset)
                for it in d.get('items', []):
                    k = (g, it['name'], f"{it['year']}-{it['month']}", it['cntry_name'])
                    a = agg.setdefault(k, [0, 0])
                    a[0] += it.get('kilos') or 0
                    a[1] += it.get('val') or 0
                n += d.get('count', 0)
                if not d.get('hasMore'):
                    break
                offset += d.get('limit', 10000)
            queries.append({'group': g, 'q': q, 'rows': n})
            print('NOAA', g, y, n, 'rows', flush=True)
    records = [[g, name, m, c, kg, usd] for (g, name, m, c), (kg, usd) in sorted(agg.items())]
    out = {'source_name': 'NOAA Fisheries, Foreign Fishery Trade Data (FOSS) — US imports (source IMP)',
           'url': NOAA_URL, 'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'note': 'Each record = sum of customs-district rows returned by the FOSS ORDS API for that product name, month and origin country. kilos = product weight (kg), val = customs value (USD).',
           'groups': {g: cfg for g, cfg in NOAA_GROUPS.items()}, 'queries': queries,
           'columns': ['group', 'name', 'month', 'country', 'kilos', 'val_usd'], 'records': records}
    SRC.mkdir(parents=True, exist_ok=True)
    NOAA_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8', newline='\n')


def fetch_fx():
    url = f'https://fred.stlouisfed.org/graph/fredgraph.csv?id=EXUSEU&cosd={FIRST_YEAR}-01-01'
    with urllib.request.urlopen(url, timeout=60) as r:
        RAW_PUB.mkdir(parents=True, exist_ok=True)
        FX_CSV.write_bytes(r.read())


def read_fx():
    rows = csv.reader(io.StringIO(FX_CSV.read_text(encoding='utf-8')))
    next(rows)
    return {d[:7]: float(v) for d, v in rows if v not in ('', '.')}


def wi_series():
    """indicator_id -> {YYYY-MM: value}, chỉ chuỗi tháng; bản lưu sau ghi đè ngày trùng."""
    out = {}
    for f in sorted(RAW_WI.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        for s in cap['response'].get('data', []):
            if s.get('time_type') != 'monthly':
                continue
            d = out.setdefault(s['indicator_id'], {})
            for r in s.get('values', []):
                if r.get('value') is not None:
                    d[r['date'][:7]] = r['value']
    return out


def us_blocks(noaa):
    recs = noaa['records']
    # Tháng cuối = tháng mới nhất NOAA đã có số cá tra (tháng đã công bố).
    last = max(r[2] for r in recs if r[0] == 'pang')

    # Phi lê đông lạnh theo loài, mọi nguồn: giá trị, kg → đơn giá. Cá tra: hàng Việt Nam.
    sp = {}
    for g, name, m, c, kg, usd in recs:
        if m > last:
            continue
        if g == 'pang':
            if name != PANG_FILLET_FROZEN or c != 'VIETNAM':
                continue
        a = sp.setdefault(g, {}).setdefault(m, [0, 0])
        a[0] += usd
        a[1] += kg
        if g == 'tilapia' and c == 'CHINA':  # rô phi Trung Quốc: đối thủ giá trực tiếp của cá tra
            a = sp.setdefault('tilapia_cn', {}).setdefault(m, [0, 0])
            a[0] += usd
            a[1] += kg
    species = {g: [[m, round(s[m][0]), round(s[m][1])] for m in sorted(s)] for g, s in sp.items()}
    return {
        'last_month': last,
        'fillet_by_species': {'columns': ['month', 'value_usd', 'kg'],
                              'labels': {'pang': 'Cá tra Việt Nam', 'tilapia': 'Rô phi', 'tilapia_cn': 'Rô phi Trung Quốc',
                                         'pollock': 'Minh thái Alaska', 'cod': 'Cá tuyết', 'ictalurus': 'Cá nheo (Ictalurus)'},
                              'series': species},
        'source': 'NOAA Fisheries (FOSS), số liệu Cục Thống kê Dân số Mỹ',
        'fetched_at': noaa.get('fetched_at'),
    }


def main(fetch=False):
    if fetch or not NOAA_JSON.exists():
        fetch_noaa()
    if fetch or not FX_CSV.exists():
        fetch_fx()
    noaa = json.loads(NOAA_JSON.read_text(encoding='utf-8'))
    fx = read_fx()
    wi = wi_series()
    out = {'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'us': us_blocks(noaa)}

    # EU27 nhập khẩu HS 0304: EUR → USD theo FRED EXUSEU bình quân tháng.
    eu = {}
    for o, (vid, qid) in EU_IDS.items():
        v, q = wi.get(vid, {}), wi.get(qid, {})
        rows = []
        for m in sorted(set(v) & set(q)):
            if m not in fx or not q[m]:
                continue
            rows.append([m, round(v[m] * fx[m]), round(q[m])])
        eu[o] = rows
    out['eu'] = {'hs': '0304', 'columns': ['month', 'value_usd', 'kg'], 'series': eu,
                 'names': {'VN': 'Việt Nam', 'CN': 'Trung Quốc', 'ALL': 'Tổng ngoài EU'},
                 'source': 'WiData (Eurostat); FRED (tỷ giá EUR/USD)'}

    # Trung Quốc nhập khẩu HS 0304 (USD).
    cn = {o: [[m, round(v)] for m, v in sorted(wi.get(iid, {}).items())] for o, iid in CN_IDS.items()}
    out['cn'] = {'hs': '0304', 'columns': ['month', 'value_usd'], 'series': cn,
                 'names': {'VN': 'Việt Nam', 'RU': 'Nga'}, 'source': 'WiData (Hải quan Trung Quốc)'}

    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.PANG_WORLD=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    us = out['us']
    print('US last', us['last_month'], {k: len(v) for k, v in us['fillet_by_species']['series'].items()})
    print('EU', {k: (len(v), v[-1][0] if v else None) for k, v in eu.items()}, 'CN', {k: (len(v), v[-1][0] if v else None) for k, v in cn.items()})


if __name__ == '__main__':
    main('--fetch' in sys.argv)
