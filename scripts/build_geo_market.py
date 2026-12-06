#!/usr/bin/env python3
"""Geopolitical Energy Monitor (Dầu khí › Dòng chảy thương mại): dữ liệu giá năng lượng, cước vận tải, an ninh hàng hải.

Đầu ra
  data/geo-market.js    window.GEO_MARKET   = {meta, prices:{key:series}, freight:{key:series}, curves:{...}, unavailable:{key:lý do}}
  data/geo-security.js  window.GEO_SECURITY = {meta, incidents:[...]|null, unavailable:'lý do'|null}
  series = {name, unit, source, source_url, freq, dates:[YYYY-MM-DD], values:[...], data_status, note?}
Mỗi chuỗi giữ đơn vị gốc (USD/thùng, USD/MMBtu, EUR/MWh, điểm chỉ số, USD/ngày...); không quy đổi, không trộn.

Nguồn (ưu tiên dùng lại dữ liệu đã có trong repo, chạy offline được):
  - data/daily-data.js (EIA Brent/WTI/Henry Hub, KNOC Opinet Dubai, Yahoo JKM=F)
  - data/shipping-daily-public-data.json (Baltic BDTI/BCTI/BDI qua East Money, TCE theo tuyến Affinity/Baltic, Fearnleys)
  - data/shipping-wi-data.json (WiData: Fearnleys TC 1 năm lịch sử dài hơn)
  Bổ sung công khai, tải thêm có retry + cache ở data/raw/public/geo-market/: World Bank Pink Sheet (tháng), Yahoo Finance
  BZ=F / TTF=F (không chính thức), NGA ASAM (sự cố hàng hải, nếu dịch vụ sống). Tải lỗi -> dùng cache; không có cache -> dùng dữ liệu
  repo hoặc ghi 'unavailable'. Không có số nào được nội suy hoặc điền tiếp.

An ninh hàng hải: UKMTO (API nằm sau Cloudflare, chặn client tự động), JMIC/CMF (403) -> không lấy; không lách chặn.

    python scripts/build_geo_market.py [--offline]
"""
import argparse
import datetime as dt
import io
import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'data/raw/public/geo-market'
OUT_MARKET = ROOT / 'data/geo-market.js'
OUT_SEC = ROOT / 'data/geo-security.js'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; FinSuccess-dashboard/1.0)'}
FIRST = '2015-01-01'
TODAY = dt.date.today().isoformat()

LOG = []


def log(msg):
    LOG.append(msg)
    print(msg)


def http_get(url, tries=3, timeout=60, **kw):
    import requests
    last = None
    for i in range(tries):
        try:
            r = requests.get(url, headers=kw.get('headers', UA), timeout=timeout)
            if r.status_code == 200:
                return r
            last = f'HTTP {r.status_code}'
            if r.status_code in (401, 403, 404):  # bị chặn / không có: không thử lại, không lách
                break
        except Exception as e:  # noqa: BLE001
            last = str(e)[:120]
        time.sleep(2 * (i + 1))
    raise RuntimeError(last or 'lỗi tải')


def load_js(path, var):
    t = path.read_text(encoding='utf-8')
    return json.loads(t[t.index('=') + 1:].rstrip().rstrip(';'))


def write_js(path, var, obj):
    path.write_text(f'window.{var} = ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')


ISO = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def pack(o):
    """Gọn file JS mà giữ nguyên hình dạng window.GEO_MARKET sau khi nạp (hợp đồng đọc của chart không đổi):
    - số nguyên dạng float (5157.0) -> int;
    - mảng dates ISO tăng dần -> dates_enc = [ngày đầu, [số ngày giữa các quan sát]]; prelude trong file tự dựng lại dates khi nạp."""
    if isinstance(o, float):
        return int(o) if o.is_integer() and abs(o) < 1e15 else o
    if isinstance(o, list):
        return [pack(x) for x in o]
    if isinstance(o, dict):
        out = {}
        for k, v in o.items():
            if k == 'dates' and isinstance(v, list) and len(v) > 1 and all(isinstance(x, str) and ISO.match(x) for x in v) and all(x < y for x, y in zip(v, v[1:])):
                ds = [dt.date.fromisoformat(x) for x in v]
                out['dates_enc'] = [v[0], [(y - x).days for x, y in zip(ds, ds[1:])]]
            else:
                out[k] = pack(v)
        return out
    return o


PRELUDE = ("window.GEO_MARKET=(function(m){var P=function(s){return Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))};"
           "(function w(o){if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(w);return}"
           "if(o.dates_enc){var e=o.dates_enc,t=P(e[0]),d=e[1],r=[e[0]];for(var i=0;i<d.length;i++){t+=d[i]*864e5;r.push(new Date(t).toISOString().slice(0,10))}o.dates=r;delete o.dates_enc}"
           "Object.keys(o).forEach(function(k){w(o[k])})})(m);return m})(")


def write_market_js(path, obj):
    path.write_text(PRELUDE + json.dumps(pack(obj), ensure_ascii=False, separators=(',', ':')) + ');' + chr(10), encoding='utf-8', newline=chr(10))


def series(name, unit, source, source_url, freq, pairs, status, note=None, since=FIRST):
    """pairs: [(date, value)] -> series dict; lọc ngày >= since, bỏ trùng ngày (giữ lần cuối), bỏ None, sắp tăng dần."""
    d = {}
    for a, b in pairs:
        if b is None or a < since:
            continue
        d[a] = round(float(b), 4)
    ks = sorted(d)
    if not ks:
        return None
    s = {'name': name, 'unit': unit, 'source': source, 'source_url': source_url, 'freq': freq,
         'dates': ks, 'values': [d[k] for k in ks], 'data_status': status}
    if note:
        s['note'] = note
    return s


# ---------- cache ----------
def cached_json(name, fetch_fn, offline):
    """Trả (obj, 'fresh'|'cache'|None)."""
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / name
    if not offline:
        try:
            obj = fetch_fn()
            f.write_text(json.dumps(obj, ensure_ascii=False), encoding='utf-8', newline='\n')
            return obj, 'fresh'
        except Exception as e:  # noqa: BLE001
            log(f'  {name}: tải lỗi ({e}); dùng cache nếu có')
    if f.exists():
        return json.loads(f.read_text(encoding='utf-8')), 'cache'
    return None, None


# ---------- Yahoo ----------
def yahoo_daily(symbol, rng='10y'):
    import urllib.parse
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(symbol)}?interval=1d&range={rng}'
    j = http_get(url).json()['chart']['result'][0]
    ts, cl = j['timestamp'], j['indicators']['quote'][0]['close']
    off = j['meta'].get('gmtoffset', 0)
    out = []
    for t, c in zip(ts, cl):
        if c is None:
            continue
        out.append([dt.datetime.utcfromtimestamp(t + off).strftime('%Y-%m-%d'), float(c)])
    if len(out) < 200:
        raise RuntimeError(f'Yahoo {symbol}: quá ít điểm ({len(out)})')
    return {'symbol': symbol, 'currency': j['meta'].get('currency'), 'records': out}


# ---------- Pink Sheet ----------
PINK = {  # key: (cột Pink Sheet, tên hiển thị)
    'brent_wb_monthly': ('Crude oil, Brent', 'Dầu Brent (World Bank, bình quân tháng)'),
    'dubai_wb_monthly': ('Crude oil, Dubai', 'Dầu Dubai (World Bank, bình quân tháng)'),
    'wti_wb_monthly': ('Crude oil, WTI', 'Dầu WTI (World Bank, bình quân tháng)'),
    'coal_au_wb_monthly': ('Coal, Australian', 'Than Úc (World Bank, bình quân tháng)'),
    'gas_europe_wb_monthly': ('Natural gas, Europe', 'Khí tự nhiên châu Âu - TTF (World Bank, bình quân tháng)'),
    'gas_us_wb_monthly': ('Natural gas, US', 'Khí tự nhiên Mỹ - Henry Hub (World Bank, bình quân tháng)'),
    'lng_japan_wb_monthly': ('Liquefied natural gas, Japan', 'LNG Nhật Bản (World Bank, bình quân tháng)'),
}


def pinksheet():
    sys.path.insert(0, str(ROOT / 'scripts'))
    from fetch_pinksheet import PAGE  # trang Pink Sheet duy nhất của repo; link xlsx đổi theo phiên bản
    import openpyxl
    page = http_get(PAGE).text
    m = re.search(r'https://thedocs\.worldbank\.org/en/doc/[^"\']+/CMO-Historical-Data-Monthly\.xlsx', page)
    if not m:
        raise RuntimeError('Pink Sheet: không thấy link xlsx')
    r = http_get(m.group(0), timeout=120)
    ws = openpyxl.load_workbook(io.BytesIO(r.content), read_only=True, data_only=True)['Monthly Prices']
    rows = list(ws.iter_rows(values_only=True))
    updated = next((str(x[0]) for x in rows[:6] if x and x[0] and str(x[0]).startswith('Updated on')), None)
    hdr, units = rows[4], rows[5]
    out = {'file': m.group(0), 'updated': updated, 'series': {}}
    for key, (col, _) in PINK.items():
        j = next(i for i, h in enumerate(hdr) if h and str(h).strip() == col)
        pts = []
        for row in rows[6:]:
            p = str(row[0] or '')
            if re.fullmatch(r'\d{4}M\d{2}', p) and isinstance(row[j], (int, float)):
                pts.append([f'{p[:4]}-{p[5:]}-01', float(row[j])])  # ngày 1 của tháng = nhãn kỳ tháng
        out['series'][key] = {'unit': str(units[j]).strip('()'), 'records': pts}
    return out


# ---------- ASAM ----------
def asam_incidents():
    """NGA ASAM (hành vi chống tàu: cướp biển/vũ trang). Dịch vụ MSI hay bảo trì (503) -> raise."""
    r = http_get('https://msi.nga.mil/api/publications/asam?output=json&sort=date&dateMin=2015-01-01', tries=2, timeout=90)
    if 'json' not in r.headers.get('content-type', '').lower():
        raise RuntimeError('ASAM không trả JSON (' + r.headers.get('content-type', '?') + ')')
    j = r.json()
    rows = j.get('asam', j) if isinstance(j, dict) else j
    if not isinstance(rows, list) or not rows:
        raise RuntimeError('ASAM: danh sách rỗng')
    return rows


def build_security(offline):
    sec = {'meta': {'asof': None, 'retrieved': TODAY, 'sources_checked': []}, 'incidents': None, 'unavailable': None}
    checked = [
        {'source': 'UKMTO', 'url': 'https://www.ukmto.org/recent-incidents', 'result': 'Trang tải được nhưng dữ liệu sự cố nạp từ API sc.royalnavy.mod.uk/api/ukmto/all, API bị Cloudflare chặn client tự động (HTTP 403 "Sorry, you have been blocked"). Không có JSON/RSS/giấy phép tải hàng loạt công bố. Không lách chặn nên không lấy.'},
        {'source': 'JMIC / Combined Maritime Forces', 'url': 'https://www.cusnc.navy.mil/Combined-Maritime-Forces/Maritime-Security-Centre/', 'result': 'HTTP 403 Access Denied với client tự động; chỉ có bản tin PDF/HTML không có chuỗi cấu trúc.'},
    ]
    obj, how = cached_json('asam.json', lambda: {'rows': asam_incidents(), 'fetched': TODAY}, offline)
    if obj is None:
        checked.append({'source': 'NGA ASAM', 'url': 'https://msi.nga.mil/Piracy', 'result': 'API msi.nga.mil/api/publications/asam trả HTTP 503 (trang bảo trì "Maritime Safety Information" khi kiểm ' + TODAY + '); chưa có cache.'})
        sec['meta']['sources_checked'] = checked
        sec['unavailable'] = ('Chưa có chuỗi sự cố hàng hải dùng được: UKMTO (API sau Cloudflare, 403) và JMIC/CMF (403) không cho client tự động; '
                              'NGA ASAM (nguồn công khai thay thế, chỉ cướp biển/hành vi chống tàu, không phải toàn bộ sự cố UKMTO) đang bảo trì (503). '
                              'Script thử lại ASAM mỗi lần chạy và sẽ tự điền khi dịch vụ trở lại.')
        return sec
    by_id = {}
    for r in obj['rows']:
        ref = str(r.get('reference') or r.get('Reference') or '').strip()
        d = str(r.get('date') or r.get('Date') or r.get('occurrenceDate') or '')[:10]
        if not ref or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', d):
            continue
        by_id['ASAM-' + ref] = {  # trùng id: bản sau ghi đè bản trước (dedupe bản cập nhật)
            'id': 'ASAM-' + ref, 'date': d, 'pub_date': d,
            'region': ' / '.join(x for x in [('NAVAREA ' + str(r['navArea'])) if r.get('navArea') else '', ('subreg ' + str(r['subreg'])) if r.get('subreg') else ''] if x) or None,
            'category': r.get('hostility') or None, 'vessel_type': r.get('victim') or None, 'status': None,
            'source_url': 'https://msi.nga.mil/Piracy'}
    inc = sorted(by_id.values(), key=lambda x: (x['date'], x['id']))
    if not inc:
        sec['unavailable'] = 'ASAM trả dữ liệu nhưng không có bản ghi đủ trường id/date.'
        sec['meta']['sources_checked'] = checked
        return sec
    checked.append({'source': 'NGA ASAM', 'url': 'https://msi.nga.mil/Piracy', 'result': f'{len(inc)} sự cố ({how}), {inc[0]["date"]} đến {inc[-1]["date"]}; chỉ gồm cướp biển/hành vi chống tàu, không phải toàn bộ cảnh báo UKMTO.'})
    sec['incidents'] = inc
    sec['meta']['asof'] = inc[-1]['date']
    sec['meta']['sources_checked'] = checked
    return sec


# ---------- market ----------
def build_market(offline):
    prices, freight, unavail = {}, {}, {}
    daily = load_js(ROOT / 'data/daily-data.js', 'SECTOR_DAILY')['sources']
    ship = json.loads((ROOT / 'data/shipping-daily-public-data.json').read_text(encoding='utf-8'))
    wi = json.loads((ROOT / 'data/shipping-wi-data.json').read_text(encoding='utf-8'))

    def put(dst, key, s, why=None):
        if s:
            dst[key] = s
        else:
            unavail[key] = why or 'không có quan sát'

    # --- EIA qua daily-data (đã có cron riêng; chuỗi spot, độ trễ ~1 tuần)
    for key, src, nm, st in [('brent_spot', 'brent', 'Dầu Brent giao ngay (EIA RBRTE)', 'observed'),
                              ('wti_spot', 'wti', 'Dầu WTI giao ngay Cushing (EIA RWTC)', 'observed'),
                              ('henry_hub', 'henry_hub', 'Khí Henry Hub giao ngay (EIA)', 'observed')]:
        d = daily.get(src)
        if d:
            put(prices, key, series(nm, d['unit'], d['source_name'], d['source_url'], 'daily', [(r['date'], r['value']) for r in d['records']], st,
                                    note='EIA công bố trễ ~1 tuần; không điền tiếp.'))
    # --- Dubai (KNOC Opinet, ngày giao dịch T+1)
    sc = daily.get('singapore_cracks')
    if sc:
        put(prices, 'dubai_spot', series('Dầu Dubai (KNOC Opinet, Singapore MOPS)', sc['unit'], sc['source_name'], sc['source_url'], 'daily',
                                         [(r['date'], r.get('dubai')) for r in sc['records']], 'observed',
                                         note='Chuỗi ngắn (từ 2024-09); dài hơn chỉ có bình quân tháng ở dubai_wb_monthly.'))
    # --- JKM: Yahoo JKM=F liên tục (10 năm); chuỗi ICE là hợp đồng đơn, không dùng làm giá giao ngay liên tục
    d = daily.get('lng_jkm_history')
    if d:
        put(prices, 'lng_jkm', series('LNG JKM (Platts, NYMEX JKM=F liên tục, front month)', d['unit'], d['source_name'], d['source_url'], 'daily',
                                      [(r['date'], r['value']) for r in d['records']], 'unofficial',
                                      note='Yahoo không chính thức; hợp đồng gần nhất nối liên tục, có thể có nhảy khi chuyển hợp đồng.'))
    # --- Yahoo BZ=F, TTF=F (tải thêm, cache)
    for key, sym, nm, unit_default in [('brent_front_futures', 'BZ=F', 'Dầu Brent futures hợp đồng gần nhất (ICE, BZ=F)', 'USD/thùng'),
                                       ('ttf_front_futures', 'TTF=F', 'Khí TTF futures hợp đồng gần nhất (ICE Endex, TTF=F)', 'EUR/MWh')]:
        obj, how = cached_json(f'yahoo-{sym.replace("=", "")}.json', lambda s=sym: yahoo_daily(s), offline)
        if obj:
            cur = obj.get('currency') or ''
            unit = unit_default if sym == 'BZ=F' else 'EUR/MWh'
            put(prices, key, series(nm, unit, 'Yahoo Finance (không chính thức)', f'https://finance.yahoo.com/quote/{sym.replace("=", "%3D")}/', 'daily',
                                    obj['records'], 'unofficial',
                                    note=f'Giá đóng cửa liên tục front month ({how}), không phải giá thanh toán; tiền tệ nguồn {cur}.'))
        elif key == 'brent_front_futures' and daily.get('brent_futures'):
            d = daily['brent_futures']
            put(prices, key, series(nm, d['unit'], d['source_name'], d['source_url'], 'daily', [(r['date'], r['value']) for r in d['records']], 'unofficial',
                                    note='Dùng bản trong daily-data (2 năm) vì tải mới lỗi.'))
        else:
            unavail[key] = f'Yahoo {sym} không tải được và chưa có cache'
    # --- Pink Sheet (tháng)
    pk, how = cached_json('pinksheet-energy.json', pinksheet, offline)
    if pk:
        for key, (_, nm) in PINK.items():
            s = pk['series'].get(key)
            if s:
                put(prices, key, series(nm, s['unit'].replace('$/', 'USD/'), 'World Bank Commodity Price Data (Pink Sheet)',
                                        'https://www.worldbank.org/en/research/commodity-markets', 'monthly', s['records'], 'observed',
                                        note=f'Bình quân tháng; ngày = ngày 1 của tháng. {pk.get("updated") or ""} ({how})'.strip()))
    else:
        for key in PINK:
            unavail[key] = 'World Bank Pink Sheet không tải được và chưa có cache'
    # --- Than: ICE Newcastle là hợp đồng đơn Dec26, không liên tục
    unavail['coal_newcastle_daily'] = ('Chuỗi ngày chỉ có hợp đồng ICE Newcastle Dec26 đơn lẻ (không liên tục, 2 năm, nguồn không chính thức); '
                                       'dùng coal_au_wb_monthly (Pink Sheet) làm chuỗi than.')
    # --- Đường cong WTI (một ngày): kỳ hạn thật nhưng không phải chuỗi theo thời gian
    curves = {}
    wc = daily.get('wti_curve')
    if wc and wc.get('records'):
        curves['wti_nymex'] = {'name': 'Đường cong futures WTI (NYMEX)', 'unit': wc['unit'], 'source': wc['source_name'], 'source_url': wc['source_url'],
                               'asof': wc['latest_observation'], 'data_status': 'unofficial',
                               'note': 'Giá đóng cửa, không phải giá thanh toán; chỉ MỘT ngày, không có lịch sử theo kỳ hạn.',
                               'maturities': [r['maturity'] for r in wc['records']], 'values': [r['value'] for r in wc['records']]}
    unavail['brent_curve'] = 'Không có giá theo từng kỳ hạn của Brent (ICE) từ nguồn công khai; chỉ có front month liên tục (brent_front_futures). Không dựng đường cong từ BZ=F.'
    unavail['brent_calendar_spread'] = 'Cần chuỗi theo kỳ hạn thật của Brent; hiện không có. Có thể tính spread kỳ hạn WTI cho MỘT ngày từ curves.wti_nymex, không phải chuỗi thời gian.'

    # --- Cước: Baltic qua East Money
    em = ship['eastmoney']['series']
    for key, nm in [('bdti', 'Baltic Dirty Tanker Index (BDTI, tàu dầu thô)'), ('bcti', 'Baltic Clean Tanker Index (BCTI, tàu dầu thành phẩm)'),
                    ('bdi', 'Baltic Dry Index (BDI, hàng rời)')]:
        if key in em:
            put(freight, key, series(nm, 'điểm chỉ số', 'Baltic Exchange qua East Money datacenter', em[key]['url'], 'daily', em[key]['records'], 'observed',
                                     note='Chỉ số không có đơn vị tiền tệ; không so trực tiếp với cước USD/ngày.'))
    # --- TCE theo tuyến (USD/ngày), chuỗi tuần ngắn
    tce = ship.get('tce') or {}
    keep = {'TD3C': 'VLCC Trung Đông - Trung Quốc', 'TD20': 'Suezmax Tây Phi - châu Âu', 'TD7': 'Aframax Biển Bắc',
            'TD22': 'VLCC Vịnh Mỹ - Trung Quốc', 'TD15': 'VLCC Tây Phi - Trung Quốc', 'TD34': 'VLCC Vịnh Oman - Trung Quốc',
            'TD19': 'Aframax Địa Trung Hải', 'TD25': 'Aframax Vịnh Mỹ - châu Âu'}
    for r in tce.get('routes', []):
        if r['code'] in keep:
            put(freight, 'tce_' + r['code'].lower(), series(f'TCE {r["code"]} · {keep[r["code"]]}', 'USD/ngày', tce.get('source', 'Affinity Tanker Weekly'),
                                                           tce.get('url'), 'weekly', r['records'], 'sparse',
                                                           note=r.get('note') or 'Chỉ có từ 10/2026 (lịch sử bản tin tự lưu từ khi bắt đầu thu thập); là TCE hai chiều theo Baltic, không phải chỉ số điểm.', since='2000-01-01'))
    # --- Fearnleys TC 1 năm (nghìn USD/ngày): WiData làm nền, nối thêm các tuần mới hơn từ bản tin HSN
    fw = wi['blocks'].get('fearnleys', {}).get('series', {})
    rep = (ship.get('fearnleys') or {}).get('reports', {})
    for key, nm in [('tc1y_vlcc', 'TC 1 năm VLCC'), ('tc1y_suezmax', 'TC 1 năm Suezmax'), ('tc1y_aframax', 'TC 1 năm Aframax')]:
        pts = [(r['date'], r['value']) for r in fw.get(key, {}).get('records', [])]
        last = max([p[0] for p in pts], default='')
        for k in sorted(rep):
            v = rep[k].get('values', {}).get(key)
            if v is not None and rep[k]['date'] > last:
                pts.append((rep[k]['date'], v))
        put(freight, key, series(nm + ' (Fearnleys, tàu hiện đại)', 'nghìn USD/ngày', 'Fearnleys Weekly Report (WiData; tuần mới từ Hellenic Shipping News)',
                                 'https://www.hellenicshippingnews.com/category/shipping-news/', 'weekly-ish', pts, 'observed',
                                 note='Nền là WiData (chốt cuối tuần/tháng, ngày không đều); các điểm sau đó đọc từ bản tin Fearnleys hằng tuần.', since='2000-01-01'))
    unavail['lng_charter'] = ('Không có chuỗi thuê tàu LNG (spot/1 năm) công khai trong repo hay nguồn mở: Spark Commodities, Baltic LNG (BLNG), Clarksons/Fearnleys LNG đều là dữ liệu trả phí '
                              'hoặc chỉ nằm trong báo cáo PDF không có bảng cố định; chưa xác minh được nguồn miễn phí liên tục.')
    unavail['aframax_suezmax_vlcc_index'] = 'Không có chỉ số cước riêng từng cỡ tàu theo ngày (Baltic chỉ công khai BDTI/BCTI tổng hợp); dùng TCE theo tuyến (tce_td3c VLCC, tce_td20 Suezmax, tce_td7 Aframax) và TC 1 năm.'

    allp = {**prices, **freight}
    asof = max((s['dates'][-1] for s in allp.values()), default=None)
    return {'meta': {'asof': asof, 'retrieved': TODAY, 'note': 'Mỗi chuỗi giữ đơn vị gốc; asof là quan sát mới nhất của chuỗi mới nhất, từng chuỗi có dates riêng.'},
            'prices': prices, 'freight': freight, 'curves': curves, 'unavailable': unavail}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--offline', action='store_true', help='không tải mạng, chỉ dùng file repo + cache')
    a = ap.parse_args()
    m = build_market(a.offline)
    write_market_js(OUT_MARKET, m)
    s = build_security(a.offline)
    write_js(OUT_SEC, 'GEO_SECURITY', s)
    for sec in ('prices', 'freight'):
        for k, v in m[sec].items():
            print(f'  {sec}.{k}: {len(v["dates"])} điểm {v["dates"][0]}..{v["dates"][-1]} {v["freq"]} {v["unit"]} [{v["data_status"]}]')
    print('  curves:', list(m['curves']), '| unavailable:', list(m['unavailable']))
    print('  security:', 'incidents=%s' % (len(s['incidents']) if s['incidents'] else None), '| unavailable' if s['unavailable'] else '')


if __name__ == '__main__':
    main()
