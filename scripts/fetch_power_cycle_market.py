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
CACHE = OUT.with_name('.power-cycle-vendor-cache.json')
URL_PRICE = 'https://api-finfo.vndirect.com.vn/v4/stock_prices?sort=date:asc&q=code:{t}~date:gte:2013-01-01&size=5000'
URL_IDX = 'https://services.entrade.com.vn/chart-api/v2/ohlcs/index?symbol=VNINDEX&resolution=1D&from={f}&to={to}'
URL_EVT = 'https://api-finfo.vndirect.com.vn/v4/events?q=code:{t}&size=200&sort=effectiveDate:desc'
URL_FS = ('https://api-finfo.vndirect.com.vn/v4/financial_statements?q=code:{t}~reportType:QUARTER~modelType:2~itemCode:21001'
          '~fiscalDate:gte:2018-01-01&size=200&sort=fiscalDate:asc')
URL_STOCK = 'https://api-finfo.vndirect.com.vn/v4/stocks?q=code:{t}'
URL_RATIO = 'https://api-finfo.vndirect.com.vn/v4/ratios?q=code:{t}~itemCode:51003,51006,51012&size=10000&sort=reportDate:asc'
URL_FOREIGN = 'https://api-finfo.vndirect.com.vn/v4/foreigns?q=code:{t}&size=5000&sort=tradingDate:asc'
# Mã ngành điện đã hủy niêm yết (status=delisted trên finfo, tên công ty thuộc phát/truyền tải/thủy điện/nhiệt điện).
# Dò 09/12/2026 bằng v4/stocks (tên chứa 'điện', 'năng lượng'...). Chỉ lấy mã có giá lịch sử trên finfo.
# Lưu ở khối riêng 'delisted' để builder hiện tại (chỉ đọc 'prices') không bị lẫn mã ngoài universe.
DELISTED = ['GE2', 'NCP', 'EAD', 'DTV', 'EBA', 'PBK', 'SCH', 'TIC', 'NLC', 'RHC', 'DTE']
LIQ_COLS = ['date', 'nmVolume', 'nmValue_vnd', 'ptVolume', 'ptValue_vnd', 'ceilingPrice', 'floorPrice', 'basicPrice', 'exchange']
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


def _num(x):
    return None if x is None else (int(x) if float(x) == int(x) else x)


def prices(t):
    """Một request stock_prices -> (prices, liquidity, no_trade, exchange_history).
    prices giữ nguyên [ngày, close, adClose]; liquidity theo LIQ_COLS (đơn vị giá: nghìn đồng; value: đồng);
    no_trade = phiên close>0 nhưng khối lượng khớp lệnh và thỏa thuận đều 0 (giá tham chiếu chuyển tiếp, không phải giao dịch)."""
    raw = [r for r in http(URL_PRICE.format(t=t))['data'] if (r.get('close') or 0) > 0]
    if not raw:
        raise ValueError('không có giá')
    rows = [[r['date'], r['close'], r.get('adClose')] for r in raw]
    liq = [[r['date'], _num(r.get('nmVolume')), _num(r.get('nmValue')), _num(r.get('ptVolume')), _num(r.get('ptValue')),
            r.get('ceilingPrice'), r.get('floorPrice'), r.get('basicPrice'), r.get('floor')] for r in raw]
    no_trade = [r['date'] for r in raw if not (r.get('nmVolume') or 0) and not (r.get('ptVolume') or 0)]
    hist, last = [], None
    for r in raw:
        if r.get('floor') != last:
            hist.append([r['date'], r.get('floor')])
            last = r.get('floor')
    return rows, liq, no_trade, hist


def listing(t):
    d = http(URL_STOCK.format(t=t))['data']
    if not d:
        raise ValueError('không có hồ sơ niêm yết')
    r = d[0]
    return {k: r.get(k) for k in ('status', 'floor', 'listedDate', 'delistedDate', 'companyName', 'faceValue')}


def ratios(t):
    """Vốn hóa/PE/PB hằng ngày do VNDirect tính (51003, 51006, 51012) -> [ngày, marketcap_vnd, pe, pb]; None khi thiếu."""
    by = {}
    for r in http(URL_RATIO.format(t=t))['data']:
        by.setdefault(r['reportDate'], {})[r['itemCode']] = r.get('value')
    if not by:
        raise ValueError('không có ratios')
    return [[d, by[d].get('51003'), by[d].get('51006'), by[d].get('51012')] for d in sorted(by)]


def foreign_room(t):
    """[ngày, totalRoom, currentRoom] (cổ phiếu); sở hữu NN ≈ totalRoom-currentRoom. Không phải free-float."""
    return [[r['tradingDate'], _num(r.get('totalRoom')), _num(r.get('currentRoom'))] for r in http(URL_FOREIGN.format(t=t))['data']]


def implied_shares(px, rat, min_run=5):
    """Số cổ phiếu ngầm định = marketcap / (close thô x 1000). Derived, không nội suy.
    Chỉ nhận ngày marketcap chia hết chính xác cho close (sàn UPCoM tính vốn hóa theo giá bình quân nên chỉ khớp khi
    bình quân = close), rồi chỉ giữ chuỗi >= min_run quan sát khớp liên tiếp cùng một số cp (loại trùng hợp ngẫu nhiên).
    Kết quả: [[ngày bắt đầu, số cp, số ngày khớp trong đoạn]] chỉ ghi khi số cp đổi; hiệu lực tới điểm đổi kế tiếp."""
    close = {r[0]: r[1] for r in px}
    runs = []
    for d, mc, *_ in rat:
        c = close.get(d)
        if not mc or not c:
            continue
        x = mc / (c * 1000)
        sh = round(x)
        if abs(x - sh) > 0.5 or sh <= 0 or abs(mc - sh * c * 1000) > 1e-6 * mc:
            continue
        if runs and runs[-1][1] == sh:
            runs[-1][2] += 1
        else:
            runs.append([d, sh, 1])
    out = []
    for d, sh, n in runs:
        if n < min_run:
            continue
        if out and out[-1][1] == sh:
            out[-1][2] += n
        else:
            out.append([d, sh, n])
    return out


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


def new_blocks():
    return {

        'liquidity': {'cols': LIQ_COLS, 'status': 'actual', 'unit': 'giá: nghìn đồng/cp; value: đồng; volume: cổ phiếu',
                      'note': 'nm = khớp lệnh, pt = thỏa thuận; một dòng mỗi phiên có close>0; ceiling/floor/basic = trần/sàn/tham chiếu'},
        'no_trade': {'status': 'derived', 'note': 'phiên close>0 nhưng nmVolume=0 và ptVolume=0 (giá chuyển tiếp)'},
        'exchange_history': {'status': 'derived', 'note': '[ngày đầu tiên, sàn] mỗi lần đổi sàn theo cột floor của stock_prices'},
        'listing': {'status': 'actual', 'note': 'trạng thái hiện tại từ v4/stocks; listedDate/delistedDate theo finfo (listedDate đôi khi lệch so với phiên đầu có giá)'},
        'valuation_daily': {'cols': ['date', 'marketcap_vnd', 'pe', 'pb'], 'status': 'vendor_derived',
                            'note': 'VNDirect ratios 51003/51006/51012 theo ngày; PE/PB dùng LNST/VCSH do VNDirect chọn, KHÔNG phải số tái tính point-in-time từ report_dates; bắt đầu từ 2017-12-15 hoặc ngày niêm yết sau đó'},
        'implied_shares': {'cols': ['date_from', 'shares', 'matched_days'], 'status': 'derived',
                           'note': 'marketcap / (close thô x 1000) khi chia hết chính xác, chỉ giữ đoạn >=5 ngày khớp liên tiếp cùng giá trị; chỉ ghi ngày đổi; có hiệu lực tới điểm đổi kế tiếp; chỉ có từ ngày ratios bắt đầu, không áp ngược'},
        'foreign_room': {'cols': ['date', 'totalRoom_shares', 'currentRoom_shares'], 'status': 'actual',
                         'note': 'sở hữu NN ≈ totalRoom-currentRoom; không phải free-float'},
        'delisted': {'status': 'actual', 'note': 'mã ngành điện đã hủy niêm yết có giá finfo; listed=false; ngoài universe TICKERS nên không vào prices'},
    }


def main():
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    P, E, R, span, errors = {}, {}, {}, {}, []
    L, NT, XH, LST, RAT, FR, SH = {}, {}, {}, {}, {}, {}, {}
    DEL = {}
    for t in TICKERS:
        try:
            P[t], L[t], NT[t], XH[t] = prices(t)
        except Exception as e:
            for st, ok in ((P, 'prices'), (L, 'liquidity'), (NT, 'no_trade'), (XH, 'exchange_history')):
                if t in old.get(ok, {}):
                    st[t] = old[ok][t]
            errors.append({'ticker': t, 'part': 'prices', 'error': str(e)[:200]})
        time.sleep(0.5)
        for name, fn, store, okey in (('events', events, E, 'events'), ('report_dates', report_dates, R, 'report_dates'),
                                      ('listing', listing, LST, 'listing'), ('ratios', ratios, RAT, 'valuation_daily'),
                                      ('foreign_room', foreign_room, FR, 'foreign_room')):
            try:
                store[t] = fn(t)
            except Exception as e:
                if t in old.get(okey, {}):
                    store[t] = old[okey][t]
                errors.append({'ticker': t, 'part': name, 'error': str(e)[:200]})
            time.sleep(0.5)
        if t in P:
            span[t] = {'first': P[t][0][0], 'last': P[t][-1][0], 'rows': len(P[t])}
        if t in P and t in RAT:
            SH[t] = implied_shares(P[t], RAT[t])
        print(t, span.get(t), file=sys.stderr)
    for t in DELISTED:
        d = {}
        try:
            d['prices'], d['liquidity'], d['no_trade'], d['exchange_history'] = prices(t)
        except Exception as e:
            d = (old.get('delisted') or {}).get(t) or {}
            errors.append({'ticker': t, 'part': 'delisted.prices', 'error': str(e)[:200]})
        time.sleep(0.5)
        for name, fn, key in (('events', events, 'events'), ('listing', listing, 'listing'), ('ratios', ratios, 'valuation_daily'),
                              ('foreign_room', foreign_room, 'foreign_room')):
            try:
                d[key] = fn(t)
            except Exception as e:
                errors.append({'ticker': t, 'part': 'delisted.' + name, 'error': str(e)[:200]})
            time.sleep(0.5)
        if d.get('prices') and d.get('valuation_daily'):
            d['implied_shares'] = implied_shares(d['prices'], d['valuation_daily'])
        if d.get('prices'):
            d['listed'] = False
            d['last_price_date'] = d['prices'][-1][0]
            d['first_price_date'] = d['prices'][0][0]
            DEL[t] = d
        print('delisted', t, d.get('first_price_date'), d.get('last_price_date'), file=sys.stderr)
    try:
        idx = vnindex()
    except Exception as e:
        idx = old.get('index', {}).get('VNINDEX')
        errors.append({'ticker': 'VNINDEX', 'part': 'index', 'error': str(e)[:200]})
    meta = {
        'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'sources': {'prices': URL_PRICE, 'index': URL_IDX, 'events': URL_EVT, 'report_dates': URL_FS, 'listing': URL_STOCK,
                    'valuation_daily': URL_RATIO, 'foreign_room': URL_FOREIGN},
        'collected_by': 'scripts/fetch_power_cycle_market.py; nguồn VNDirect finfo công khai (không token), nghỉ 0.5s giữa request; VN-Index từ Entrade',
        'new_blocks_09_12_2026': new_blocks(),
        'definitions': {
            'adClose': 'adClose = giá điều chỉnh ngược theo cổ tức/chia tách của VNDirect; close = giá khớp thô',
            'createdDate': 'createdDate = ngày VNDirect nạp số BCTC lần đầu, dùng làm cận trên của ngày thị trường biết thông tin; không phải ngày công bố chính thức',
            'bulk_load': 'bulk_load=true: createdDate trùng >=4 quý, hoặc cách cuối quý <10 hoặc >120 ngày; không dùng làm ngày công bố',
            'index_asymmetry': 'VN-Index là chỉ số giá (không gồm cổ tức), còn adClose là giá điều chỉnh ngược theo cổ tức: so adClose với VN-Index có lệch hệ thống (cổ phiếu được cộng lợi suất cổ tức, chỉ số thì không)',
            'prices_row': '[ngày, close, adClose]; chỉ giữ phiên có close>0',
        },
        'span': span, 'errors': errors,
    }
    payload = {'meta': meta, 'prices': P, 'index': {'VNINDEX': idx}, 'events': E, 'report_dates': R, 'liquidity': L, 'no_trade': NT,
               'exchange_history': XH, 'listing': LST, 'valuation_daily': RAT, 'implied_shares': SH, 'foreign_room': FR, 'delisted': DEL}
    write_split(payload)
    print(OUT.relative_to(ROOT), sum(len(v) for v in P.values()), 'dòng giá;', len(errors), 'lỗi')


# [09/12/2026] Tách khối nặng của nhà cung cấp (vốn hóa/PE/PB ngày, room ngoại) ra file cache KHÔNG commit (.gitignore):
# engine chỉ dùng prices, liquidity (KL, GTGD), events, implied_shares (suy từ vốn hóa lúc fetch). File commit gọn hơn nhiều.
VENDOR_KEYS = ('valuation_daily', 'foreign_room')
LIQ_COLS = 5  # [date, nmVolume, nmValue_vnd, ptVolume, ptValue_vnd]; trần/sàn/tham chiếu/sàn GD bỏ (không dùng)


def write_split(payload):
    cache = {k: payload.pop(k, {}) for k in VENDOR_KEYS}
    cache['delisted'] = {}
    payload['liquidity'] = {t: [r[:LIQ_COLS] for r in rows] for t, rows in payload.get('liquidity', {}).items()}
    for t, x in payload.get('delisted', {}).items():
        cache['delisted'][t] = {k: x.pop(k) for k in VENDOR_KEYS if k in x}
        if x.get('liquidity'):
            x['liquidity'] = [r[:LIQ_COLS] for r in x['liquidity']]
    payload['meta']['vendor_cache'] = CACHE.name + ' (không commit): ' + ', '.join(VENDOR_KEYS) + '; liquidity giữ ' + str(LIQ_COLS) + ' cột đầu'
    OUT.write_text(json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + chr(10), encoding='utf-8', newline=chr(10))
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + chr(10), encoding='utf-8', newline=chr(10))



def derive_only():
    """Tính lại implied_shares từ file đã lưu (không gọi mạng)."""
    d = json.loads(OUT.read_text(encoding='utf-8'))
    if CACHE.exists():
        c = json.loads(CACHE.read_text(encoding='utf-8'))
        for kk in VENDOR_KEYS:
            d[kk] = c.get(kk, {})
        for t, x in c.get('delisted', {}).items():
            d.get('delisted', {}).get(t, {}).update(x)
    for t in d['prices']:
        if t in d.get('valuation_daily', {}):
            d['implied_shares'][t] = implied_shares(d['prices'][t], d['valuation_daily'][t])
    for t, x in d.get('delisted', {}).items():
        if x.get('prices') and x.get('valuation_daily'):
            x['implied_shares'] = implied_shares(x['prices'], x['valuation_daily'])
    d['meta']['new_blocks_09_12_2026'] = new_blocks()
    write_split(d)


if __name__ == '__main__':
    derive_only() if '--derive-only' in sys.argv else main()
