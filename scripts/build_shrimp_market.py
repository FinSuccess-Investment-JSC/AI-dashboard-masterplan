#!/usr/bin/env python3
"""Build data/shrimp-market.js for Tôm › Bức tranh ngành (Thị trường thế giới / Thị trường Việt Nam).

Inputs (never retyped by hand):
  data/raw/wi/shrimp/*.json      WiData results saved verbatim ({tool, input, response})
  data/raw/public/fred_*.csv     FRED exchange rates (downloaded here if --fetch)
  data/shrimp/*.json             public-source tables (US Census/NOAA, CNA Ecuador, VASEP) with URL + quote per row

    python scripts/build_shrimp_market.py [--fetch]
"""
import csv
import datetime as dt
import io
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_WI = ROOT / 'data' / 'raw' / 'wi' / 'shrimp'
RAW_PUB = ROOT / 'data' / 'raw' / 'public'
SRC = ROOT / 'data' / 'shrimp'
OUT_JSON = ROOT / 'data' / 'shrimp-market.json'
OUT_JS = ROOT / 'data' / 'shrimp-market.js'

# WiData: nhập khẩu HS 0306 (giáp xác — tôm là phần lớn) theo nước báo cáo × nước xuất xứ.
IMPORT_IDS = {
    'EU': {'unit': 'EUR', 'VN': (312094, 310892), 'IN': (312091, 310889), 'EC': (1345552, 1339780)},
    'JP': {'unit': 'JPY_THOUSAND', 'VN': (315406, 1544248), 'IN': (315401, 1544236), 'EC': (315403, 1544272)},
    'KR': {'unit': 'USD_THOUSAND_TONNE', 'VN': (336123, 329378), 'IN': (336120, 329375)},
}
INDIA_EXPORT = (1285275, 1285059)  # Ấn Độ XK HS 0306 mọi đối tác: triệu USD, kg
FEED = {'soymeal': 203092, 'corn': 203105}
FRED = ('EXJPUS', 'EXUSEU')


def wi_series():
    """indicator_id -> {date: value}; later captures win for the same date."""
    out, meta = {}, {}
    for f in sorted(RAW_WI.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        for s in cap['response'].get('data', []):
            d = out.setdefault(s['indicator_id'], {})
            meta[s['indicator_id']] = {'time_type': s.get('time_type'), 'file': f.name}
            for r in s.get('values', []):
                if r.get('value') is not None:
                    d[r['date']] = r['value']
    return out, meta


def fred(series_id, fetch):
    p = RAW_PUB / f'fred_{series_id}.csv'
    if fetch or not p.exists():
        url = f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}&cosd=2022-01-01'
        with urllib.request.urlopen(url, timeout=60) as r:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(r.read())
    rows = csv.reader(io.StringIO(p.read_text(encoding='utf-8')))
    next(rows)
    return {d[:7]: float(v) for d, v in rows if v not in ('', '.')}


def month(d):
    return d[:7]


def main(fetch=False):
    wi, wmeta = wi_series()
    fx = {k: fred(k, fetch) for k in FRED}
    out = {'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'blocks': {}}

    # (a) Giá nguyên liệu thức ăn: CBOT (WiData), đóng cửa cuối tuần do Wi nén chuỗi ngày theo khung truy vấn.
    feed = {}
    for k, iid in FEED.items():
        feed[k] = sorted([d, v] for d, v in wi.get(iid, {}).items())
    out['blocks']['feed'] = {
        'source': 'WiData · CBOT hợp đồng tương lai (Bột đậu nành 203092, Ngô 203105)',
        'units': {'soymeal': 'USD/tấn', 'corn': 'US cent/bushel'},
        'note': 'Giá đóng cửa cuối tuần (WiData nén chuỗi ngày theo tuần khi truy vấn dài).',
        'series': feed}

    # (b)(c) Đơn giá nhập khẩu HS 0306 theo nước xuất xứ = giá trị ÷ khối lượng, quy USD/kg.
    imp = {}
    for mk, cfg in IMPORT_IDS.items():
        for org, pair in cfg.items():
            if org == 'unit':
                continue
            vid, qid = pair
            vals, qty = wi.get(vid, {}), wi.get(qid, {})
            rows = []
            for d in sorted(set(vals) & set(qty)):
                v, q, m = vals[d], qty[d], month(d)
                if not q:
                    continue
                if cfg['unit'] == 'EUR':
                    r = fx['EXUSEU'].get(m)
                    if r is None:
                        continue
                    usd, kg = v * r, q
                elif cfg['unit'] == 'JPY_THOUSAND':
                    r = fx['EXJPUS'].get(m)
                    if r is None:
                        continue
                    usd, kg = v * 1000 / r, q
                else:  # nghìn USD, tấn
                    usd, kg = v * 1000, q * 1000
                rows.append([m, round(usd), round(kg), round(usd / kg, 3)])
            imp.setdefault(mk, {})[org] = rows
    out['blocks']['import_price'] = {
        'hs': '0306', 'scope': 'Giáp xác đông lạnh/tươi/sống/luộc (HS 0306) — tôm là phần lớn, gồm cả cua, tôm hùm',
        'columns': ['month', 'value_usd', 'kg', 'usd_per_kg'],
        'sources': {'EU': 'WiData · Eurostat (bảng 315/316), EUR quy USD theo FRED EXUSEU',
                    'JP': 'WiData · Hải quan Nhật (bảng 321/322), nghìn JPY quy USD theo FRED EXJPUS',
                    'KR': 'WiData · Hải quan Hàn Quốc (bảng 325/326)'},
        'markets': imp}

    # (d) Ấn Độ: XK HS 0306 mọi đối tác (WiData bảng 331/332).
    v, q = wi.get(INDIA_EXPORT[0], {}), wi.get(INDIA_EXPORT[1], {})
    out['blocks']['india_export'] = {
        'source': 'WiData · Bộ Thương mại Ấn Độ (bảng 331/332), HS 0306',
        'columns': ['month', 'value_usd', 'kg'],
        'rows': [[month(d), round(v[d] * 1e6), round(q[d])] for d in sorted(set(v) & set(q))]}

    # Bảng nguồn công khai do người/agent thu thập (mỗi dòng có URL + trích dẫn), nếu đã có.
    for name in ('us_imports', 'ecuador_exports', 'vn_exports'):
        p = SRC / f'{name}.json'
        if p.exists():
            out['blocks'][name] = json.loads(p.read_text(encoding='utf-8'))

    # Chuẩn hóa cho biểu đồ.
    us = out['blocks'].pop('us_imports', None)
    if us:
        up = {}
        for r in us['records']:
            if r['group'] == 'raw' and r['origin'] in ('VN', 'IN', 'EC') and r['kg']:
                up.setdefault(r['origin'], []).append([r['month'], round(r['value_usd']), round(r['kg']), round(r['value_usd'] / r['kg'], 3)])
        out['blocks']['us_price'] = {k: sorted(v) for k, v in up.items()}
        out['blocks']['us_meta'] = {'source': us['source_name'], 'url': 'https://www.fisheries.noaa.gov/foss', 'groups': {g: [x['hts'] for x in v] for g, v in us['groups'].items()}}
    xc = {'IN': {'labels': {'raw': 'Giáp xác HS 0306 (tôm là chính)'}, 'parts': {'raw': out['blocks']['india_export']['rows']},
                 'source': 'WiData (Bộ Thương mại Ấn Độ)', 'note': 'Ấn Độ: chỉ có HS 0306 (giáp xác tươi, đông lạnh, luộc); nguồn chưa có HS 1605 tôm chế biến.'}}
    ec = out['blocks'].pop('ecuador_exports', None)
    if ec:
        xc['EC'] = {'labels': {'total': 'Tôm (chủ yếu đông lạnh)'}, 'parts': {'total': [[r['month'], round(r['value_usd']), r['kg']] for r in sorted(ec['records'], key=lambda r: r['month'])]},
                    'source': 'CNA Ecuador', 'note': 'Ecuador: toàn bộ tôm xuất khẩu, CNA không tách sản phẩm; số liệu đến tháng mới nhất CNA công bố.'}
    vn = out['blocks'].pop('vn_exports', None)
    if vn:
        # Một số mỗi tháng: bản ghi đầu tiên của tháng là bản VASEP sửa sau cùng (bản sớm ghi "superseded"/"Early" ở note).
        # Bỏ tháng có note "inconsistent" (12/2025: 336 triệu USD mâu thuẫn với tháng 11).
        pick = {}
        for r in vn['records']:
            if r['period_type'] != 'M' or r['market'] != 'ALL' or r['series'] != 'total' or r['period'] in pick:
                continue
            if 'nconsistent' in (r.get('note') or ''):
                continue
            pick[r['period']] = r
        # 08/12/2026: cột 4 = data_status (reported, calculated, reported_rounded, chart_digitized, preliminary) để biểu đồ tách số đọc từ biểu đồ/sơ bộ.
        rows = [[m, pick[m]['value_usd'], pick[m].get('yoy_pct'), pick[m].get('data_status')] for m in sorted(pick)]
        out['blocks']['vn_monthly'] = {'source': 'VASEP', 'total': rows,
                                       'refs': {m: pick[m]['source_url'] for m in sorted(pick) if pick[m].get('source_url')}}
        xc['VN'] = {'labels': {'total': 'Tôm (mọi sản phẩm)'}, 'parts': {'total': [[m, v, None] for m, v, *_ in rows]},
                    'source': 'VASEP', 'note': 'Việt Nam: kim ngạch tôm theo tháng (VASEP); VASEP không công bố sản lượng tháng.'}
    out['blocks']['export_by_country'] = xc

    out['wi_files'] = sorted({m['file'] for m in wmeta.values()})
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.SHRIMP_MARKET=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print('blocks:', {k: (len(b.get('rows', [])) if 'rows' in b else '') for k, b in out['blocks'].items()})


if __name__ == '__main__':
    main('--fetch' in sys.argv)
