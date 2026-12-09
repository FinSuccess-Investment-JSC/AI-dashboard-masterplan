#!/usr/bin/env python3
"""Build data/pangasius/web/chain.js (window.PANG_CHAIN) for Cá tra › Bức tranh ngành › 03 Chuỗi cá tra.

Inputs (numbers are never retyped by hand):
  data/raw/wi/pangasius/chain/*.json        WiData results saved verbatim ({tool, input, response}) by wi_capture_session.py:
                                             74384 cá tra thịt trắng, 264825 cá tra giống, 203092 bã đậu nành CBOT, 203105 ngô CBOT
                                             (weekly, one year per call), 242638 tỷ giá trung tâm USD/VND (monthly)
  data/pangasius/chain/nso_output.json       Cục Thống kê: sản lượng cá tra lũy kế, URL + trích dẫn nguyên văn từng số
  data/pangasius/chain/fred_PFISHUSDM.csv    FRED / IMF giá bột cá (USD/tấn, bình quân tháng)       (--fetch tải lại)
  data/pangasius/chain/noaa_us_pangasius_fillet_vn.json
                                             NOAA Fisheries FOSS: Mỹ nhập HTS 0304620020 "CATFISH (PANGASIUS) FILLET FROZEN"
                                             từ Việt Nam, cộng các cảng theo tháng (USD, kg)               (--fetch tải lại)

    PYTHONUTF8=1 python scripts/build_pangasius_chain.py [--fetch]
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
RAW_WI = ROOT / 'data' / 'raw' / 'wi' / 'pangasius' / 'chain'
SRC = ROOT / 'data' / 'pangasius' / 'chain'
OUT_JS = ROOT / 'data' / 'pangasius' / 'web' / 'chain.js'
OUT_JSON = ROOT / 'data' / 'pangasius' / 'web' / 'chain.json'

WI = {'raw': 74384, 'fry': 264825, 'soymeal': 203092, 'corn': 203105}
FX_ID = 242638
NOAA_HTS = '0304620020'
NOAA_YEARS = range(2019, dt.date.today().year + 1)
NOAA_URL = 'https://apps-st.fisheries.noaa.gov/ods/foss/trade_data/'
UA = {'User-Agent': 'Mozilla/5.0 (sector-dashboard build script)'}


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except Exception:  # noqa: BLE001 — mạng chập chờn (DNS), thử lại
            if i == tries - 1:
                raise
            time.sleep(3)


def wi_series():
    """indicator_id -> {date: value} from verbatim captures (only daily/weekly/monthly series, never quarterly-compressed)."""
    out = {}
    for f in sorted(RAW_WI.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        for s in cap['response'].get('data', []):
            if s.get('time_type') not in ('daily', 'weekly', 'monthly'):
                continue
            d = out.setdefault(s['indicator_id'], {})
            for r in s.get('values', []):
                if r.get('value') is not None:
                    d[r['date'][:10]] = r['value']
    return out


def week_key(d):
    """Thứ Hai đầu tuần (ISO, thứ Hai–Chủ nhật) chứa ngày d."""
    x = dt.date.fromisoformat(d)
    return (x - dt.timedelta(days=x.weekday())).isoformat()


def weekly(series):
    """Một giá trị mỗi tuần = quan sát muộn nhất trong tuần (không nội suy).
    Tuần có cả quan sát thứ Hai–thứ Sáu lẫn quan sát thứ Bảy/Chủ nhật thì lấy quan sát ngày thường muộn nhất (09/12/2026):
    WiData có lúc ghi điểm tuần vào Chủ nhật, còn bảng giá VASEP Đồng Tháp đổi kỳ vào thứ Bảy (vd 28/11–04/12), nên điểm Chủ nhật
    29/11 (giá kỳ mới) từng ghi đè giá kỳ 21–27/11 của cùng tuần. Tuần chỉ có điểm cuối tuần thì giữ như cũ."""
    w = {}
    for d in sorted(series):
        k = week_key(d)
        if k in w and dt.date.fromisoformat(d).weekday() >= 5 and dt.date.fromisoformat(w[k][0]).weekday() < 5:
            continue
        w[k] = (d, series[d])
    return w


def monthly_mean(series):
    m = {}
    for d, v in series.items():
        m.setdefault(d[:7], []).append(v)
    return {k: round(sum(v) / len(v), 3) for k, v in m.items()}


def fred(series_id, fetch):
    p = SRC / f'fred_{series_id}.csv'
    if fetch or not p.exists():
        p.write_bytes(get(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}&cosd=2019-01-01'))
    rows = csv.reader(io.StringIO(p.read_text(encoding='utf-8')))
    next(rows)
    return {d[:7]: float(v) for d, v in rows if v not in ('', '.')}


def noaa(fetch):
    p = SRC / 'noaa_us_pangasius_fillet_vn.json'
    if fetch or not p.exists():
        months, queries = {}, []
        for y in NOAA_YEARS:
            q = json.dumps({'source': 'IMP', 'year': y, 'cntry_name': 'VIETNAM', 'hts_number': NOAA_HTS}, separators=(',', ':'))
            url = NOAA_URL + '?' + urllib.parse.urlencode({'q': q, 'limit': 10000})
            j = json.loads(get(url))
            assert not j.get('hasMore'), 'NOAA FOSS: cần phân trang'
            queries.append(url)
            for r in j['items']:
                m = f"{r['year']}-{int(r['month']):02d}"
                a = months.setdefault(m, {'value_usd': 0, 'kg': 0, 'rows': 0})
                a['value_usd'] += r['val'] or 0
                a['kg'] += r['kilos'] or 0
                a['rows'] += 1
        p.write_text(json.dumps({
            'source': 'NOAA Fisheries, Foreign Fishery Trade Data (FOSS) — U.S. imports for consumption',
            'product': 'CATFISH (PANGASIUS) FILLET FROZEN', 'hts': NOAA_HTS, 'country': 'VIETNAM',
            'method': 'Cộng mọi cảng (customs district) theo tháng; giá trị là giá hải quan Mỹ (USD), khối lượng kg.',
            'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'queries': queries,
            'months': {k: months[k] for k in sorted(months)}}, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    return json.loads(p.read_text(encoding='utf-8'))


def main(fetch=False):
    wi = wi_series()
    out = {'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'blocks': {}}

    # (1) Giá tuần: cá giống, cá nguyên liệu, bã đậu nành, ngô — lưới tuần chung (thứ Hai đầu tuần), ô trống = tuần không có quan sát.
    W = {k: weekly(wi.get(i, {})) for k, i in WI.items()}
    weeks = sorted(set().union(*[set(w) for w in W.values()]))
    out['blocks']['weekly'] = {
        'weeks': weeks,
        'series': {k: [W[k][w][1] if w in W[k] else None for w in weeks] for k in WI},
        'obs_date': {k: [W[k][w][0] if w in W[k] else None for w in weeks] for k in WI},
        'units': {'raw': 'nghìn đ/kg', 'fry': 'nghìn đ/kg', 'soymeal': 'USD/short ton', 'corn': 'US cent/bushel'},
        'ids': WI,
        'note': 'WiData nén chuỗi ngày về ngày cuối tuần khi truy vấn 1 năm; mỗi tuần lấy quan sát muộn nhất.'}

    # (2) Tháng: cá nguyên liệu (bình quân các tuần), tỷ giá trung tâm, bột cá IMF, đơn giá Mỹ nhập phi lê cá tra từ VN.
    raw_m = monthly_mean(wi.get(WI['raw'], {}))
    soy_m = monthly_mean(wi.get(WI['soymeal'], {}))
    corn_m = monthly_mean(wi.get(WI['corn'], {}))
    fx = {d[:7]: v for d, v in wi.get(FX_ID, {}).items()}
    fish = fred('PFISHUSDM', fetch)
    us = noaa(fetch)['months']
    months = sorted(set(raw_m) | set(fx) | set(fish) | set(us))
    # Bỏ tháng đang diễn ra: bình quân tháng từ 1–2 tuần đầu không so được với các tháng đủ (09/12/2026).
    months = [m for m in months if '2019-01' <= m < dt.date.today().strftime('%Y-%m')]
    out['blocks']['monthly'] = {
        'months': months,
        'raw_vnd': [raw_m.get(m) for m in months],          # nghìn đ/kg
        'soymeal_usd': [soy_m.get(m) for m in months],     # USD/short ton (đơn vị niêm yết CBOT, không quy đổi)
        'corn_usc': [corn_m.get(m) for m in months],       # US cent/bushel
        'fx': [round(fx[m], 2) if m in fx else None for m in months],   # VND/USD, tỷ giá trung tâm bình quân tháng
        'fishmeal_usd': [fish.get(m) for m in months],     # USD/tấn
        'us_fillet_usd': [round(us[m]['value_usd']) if m in us else None for m in months],
        'us_fillet_kg': [round(us[m]['kg']) if m in us else None for m in months],
        'sources': {'raw_vnd': 'WiData 74384 (bình quân các tuần trong tháng)', 'fx': 'WiData 242638 tỷ giá trung tâm (NHNN), bình quân tháng',
                    'fishmeal_usd': 'FRED PFISHUSDM (IMF Primary Commodity Prices, bột cá)',
                    'us_fillet': 'NOAA Fisheries FOSS, HTS 0304620020 từ Việt Nam'}}

    # (3) Sản lượng cá tra lũy kế (Cục Thống kê), giữ nguyên trích dẫn.
    nso = json.loads((SRC / 'nso_output.json').read_text(encoding='utf-8'))
    out['blocks']['output'] = {'source': nso['source'], 'unit': nso['unit'],
                               'rows': [[r['period'], r['months'], r['output_kt'], r['yoy_pct']] for r in sorted(nso['rows'], key=lambda r: r['period'])],
                               'refs': {r['period']: {'url': r['url'], 'quote': r['quote']} for r in nso['rows']}}

    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    slim = json.loads(json.dumps(out))
    slim['blocks']['weekly'].pop('obs_date')
    slim['blocks']['output'].pop('refs')
    OUT_JS.write_text('window.PANG_CHAIN=' + json.dumps(slim, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    wk = out['blocks']['weekly']
    print('weeks', len(weeks), weeks[0], weeks[-1], {k: sum(v is not None for v in wk['series'][k]) for k in WI})
    print('months', months[0], months[-1], 'us', sum(v is not None for v in out['blocks']['monthly']['us_fillet_usd']),
          'fish', sum(v is not None for v in out['blocks']['monthly']['fishmeal_usd']))
    print('output rows', len(out['blocks']['output']['rows']))


if __name__ == '__main__':
    main('--fetch' in sys.argv)
