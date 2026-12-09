#!/usr/bin/env python3
"""Tải giá, VN-Index, sự kiện doanh nghiệp và ngày nạp BCTC của 20 mã điện (nguồn công khai) cho phân tích chu kỳ ngành điện.

  python scripts/fetch_power_cycle_market.py

Ghi data/raw/public/power-cycle-market.json. Mã lỗi tải giữ dữ liệu lần trước và ghi vào meta.errors; không ghi số 0 cho dữ liệu thiếu.
"""
import datetime as dt, json, ssl, sys, time, urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from power_fin_items import TICKERS  # noqa: E402

OUT = ROOT / 'data/raw/public/power-cycle-market.json'
URL_PRICE = 'https://api-finfo.vndirect.com.vn/v4/stock_prices?sort=date:asc&q=code:{t}~date:gte:2013-01-01&size=5000'
URL_IDX = 'https://services.entrade.com.vn/chart-api/v2/ohlcs/index?symbol=VNINDEX&resolution=1D&from={f}&to={to}'
URL_EVT = 'https://api-finfo.vndirect.com.vn/v4/events?q=code:{t}&size=200&sort=effectiveDate:desc'
URL_FS = ('https://api-finfo.vndirect.com.vn/v4/financial_statements?q=code:{t}~reportType:QUARTER~modelType:2~itemCode:21001'
          '~fiscalDate:gte:2018-01-01&size=200&sort=fiscalDate:asc')
EVT_SKIP = {'MEETING', 'meetingRight', 'POLL', 'noticed', 'alert', 'nomargin', 'eligibleMargin'}
EVT_KEYS = ['type', 'typeDesc', 'dividend', 'ratio', 'divYear', 'divPeriod', 'numberOfShares', 'price', 'disclosureDate',
            'effectiveDate', 'expiredDate', 'actualDate', 'note']


def http(url):
    try:
        import certifi
        ctx = ssl.create_default_context(cafile=certifi.where())
    except Exception:
        ctx = ssl.create_default_context()
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            return json.loads(urllib.request.urlopen(req, timeout=60, context=ctx).read())
        except Exception:
            if i == 2:
                raise
            time.sleep(3)


def prices(t):
    rows = [[r['date'], r['close'], r.get('adClose')] for r in http(URL_PRICE.format(t=t))['data']
            if (r.get('close') or 0) > 0]
    if not rows:
        raise ValueError('không có giá')
    return rows


def events(t):
    out = []
    for r in http(URL_EVT.format(t=t))['data']:
        if r.get('locale') != 'VN' or r.get('group') != 'investorRight' or r.get('type') in EVT_SKIP:
            continue
        out.append({k: r[k] for k in EVT_KEYS if r.get(k) is not None})
    return out


def report_dates(t):
    res = {}
    for r in http(URL_FS.format(t=t))['data']:
        fd = r['fiscalDate']
        key = f"{fd[:4]}Q{(int(fd[5:7]) - 1) // 3 + 1}"
        res[key] = {'fiscalDate': fd, 'createdDate': (r.get('createdDate') or '')[:10] or None,
                    'modifiedDate': (r.get('modifiedDate') or '')[:10] or None}
    if not res:
        raise ValueError('không có BCTC quý')
    # createdDate trùng cho >=4 quý = nạp hàng loạt; hoặc quá sớm/quá muộn so với cuối quý
    cnt = {}
    for v in res.values():
        cnt[v['createdDate']] = cnt.get(v['createdDate'], 0) + 1
    for v in res.values():
        c, f = v['createdDate'], dt.date.fromisoformat(v['fiscalDate'])
        lag = (dt.date.fromisoformat(c) - f).days if c else None
        v['lag_days'] = lag
        v['bulk_load'] = bool(c is None or cnt[c] >= 4 or lag < 10 or lag > 120)
    return dict(sorted(res.items()))


def vnindex():
    tz = ZoneInfo('Asia/Ho_Chi_Minh')
    f = int(dt.datetime(2013, 1, 1, tzinfo=tz).timestamp())
    d = http(URL_IDX.format(f=f, to=int(time.time())))
    rows = {}
    for ts, c in zip(d['t'], d['c']):
        if c and c > 0:
            rows[dt.datetime.fromtimestamp(ts, tz).date().isoformat()] = c
    if not rows:
        raise ValueError('không có VNINDEX')
    return [[k, v] for k, v in sorted(rows.items())]


def main():
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    P, E, R, span, errors = {}, {}, {}, {}, []
    for t in TICKERS:
        for name, fn, store, okey in (('prices', prices, P, 'prices'), ('events', events, E, 'events'),
                                      ('report_dates', report_dates, R, 'report_dates')):
            try:
                store[t] = fn(t)
            except Exception as e:
                if t in old.get(okey, {}):
                    store[t] = old[okey][t]
                errors.append({'ticker': t, 'part': name, 'error': str(e)[:200]})
            time.sleep(0.5)
        if t in P:
            span[t] = {'first': P[t][0][0], 'last': P[t][-1][0], 'rows': len(P[t])}
        print(t, span.get(t), file=sys.stderr)
    try:
        idx = vnindex()
    except Exception as e:
        idx = old.get('index', {}).get('VNINDEX')
        errors.append({'ticker': 'VNINDEX', 'part': 'index', 'error': str(e)[:200]})
    meta = {
        'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'sources': {'prices': URL_PRICE, 'index': URL_IDX, 'events': URL_EVT, 'report_dates': URL_FS},
        'definitions': {
            'adClose': 'adClose = giá điều chỉnh ngược theo cổ tức/chia tách của VNDirect; close = giá khớp thô',
            'createdDate': 'createdDate = ngày VNDirect nạp số BCTC lần đầu, dùng làm cận trên của ngày thị trường biết thông tin; không phải ngày công bố chính thức',
            'bulk_load': 'bulk_load=true: createdDate trùng >=4 quý, hoặc cách cuối quý <10 hoặc >120 ngày; không dùng làm ngày công bố',
            'index_asymmetry': 'VN-Index là chỉ số giá (không gồm cổ tức), còn adClose là giá điều chỉnh ngược theo cổ tức: so adClose với VN-Index có lệch hệ thống (cổ phiếu được cộng lợi suất cổ tức, chỉ số thì không)',
            'prices_row': '[ngày, close, adClose]; chỉ giữ phiên có close>0',
        },
        'span': span, 'errors': errors,
    }
    payload = {'meta': meta, 'prices': P, 'index': {'VNINDEX': idx}, 'events': E, 'report_dates': R}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), sum(len(v) for v in P.values()), 'dòng giá;', len(errors), 'lỗi')


if __name__ == '__main__':
    main()
