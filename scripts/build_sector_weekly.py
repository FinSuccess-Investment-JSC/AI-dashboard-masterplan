#!/usr/bin/env python3
"""Weekly Database cổ phiếu cho Sector Intelligence (10/12/2026).

Nguồn (tất cả Widata, công khai, không khóa API; tên miền kỹ thuật giữ nguyên bên dưới):
  * Giá ngày cổ phiếu : api-finfo.vndirect.com.vn/v4/stock_prices   (open/high/low/close, adClose, nmValue, ptValue...)
  * Khối ngoại ngày   : api-finfo.vndirect.com.vn/v4/foreigns       (buyVal/sellVal/netVal, room)
  * Vốn hóa ngày      : api-finfo.vndirect.com.vn/v4/ratios itemCode 51003 (MARKETCAP, VND)
  * Chỉ số VNINDEX/VN30/HNX/UPCOM: dchart-api.vndirect.com.vn/dchart/history (o/h/l/c/volume; KHÔNG có giá trị GD)
    (stock_prices không có mã chỉ số: đã kiểm tra, trả rỗng.)
  * P/E, P/B ngày     : data/valuation-daily/<khóa>.json (đã có sẵn trong repo)
  * Free-float: KHÔNG có endpoint Widata (free_float, ratios không có itemCode) -> ghi unavailable.

Rổ mã: data/*-financials.json (companies[].ticker) + data/agri-data.json (fin.companies); nhãn/route từ data/site-nav.js.
Tải GIA TĂNG: cache data/raw/sector-intel/{prices,foreign,mcap,index}/<MÃ>.json; chỉ tải từ (ngày cuối đã có - 10 ngày).

Quy tắc primary_sector (mã nằm nhiều ngành): chọn ngành có rổ NHỎ hơn (chuyên biệt hơn); hòa -> ngành đứng trước
trong site-nav.js. Dùng primary_sector khi cộng GTGD để không đếm trùng.

Tuần: thứ Hai–Chủ nhật (ISO). Chỉ giữ tuần có >=1 phiên thị trường (tuần nghỉ Tết trọn tuần không có phiên -> bỏ,
ghi trong coverage.holiday_weeks_dropped). Phiên thị trường = hợp các ngày có dữ liệu của mọi mã + chỉ số.
Tuần chưa kết thúc (Chủ nhật >= ngày dữ liệu mới nhất) -> complete=false.

Dùng: python scripts/build_sector_weekly.py            # tải gia tăng + dựng
      python scripts/build_sector_weekly.py --no-fetch # chỉ dựng từ cache
      python scripts/build_sector_weekly.py --tickers HPG VNM  # chỉ tải các mã này (vẫn dựng đủ rổ)
"""
import argparse
import datetime as dt
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_valuation_history import _context  # noqa: E402

DATA = ROOT / 'data'
CACHE = DATA / 'raw' / 'sector-intel'
OUT_DIR = DATA / 'sector-intel'
FINFO = 'https://api-finfo.vndirect.com.vn/v4/'
DCHART = 'https://dchart-api.vndirect.com.vn/dchart/history'
SINCE = '2018-01-01'
INDICES = ['VNINDEX', 'VN30', 'HNX', 'UPCOM']
# khóa file BCTC -> khóa route trong site-nav (chỉ những khóa khác tên). seafood bao cả Cá tra + Tôm -> nhãn nhóm "Thủy sản".
ROUTE_ALIAS = {'kcn': 'industrial', 're': 'realestate', 'ship': 'shipping', 'seafood': 'pangasius'}
GROUP_LABEL_KEYS = {'seafood'}
PAUSE = 0.12
CTX = _context()


# ---------------------------------------------------------------- HTTP
def http_json(url: str, retries: int = 4, accept: str = 'application/json'):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': accept})
            with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (i + 1))
    raise RuntimeError(f'{url[:120]} -> {last}')


def finfo_rows(endpoint: str, q: str, sort: str, extra: str = '') -> list:
    rows, page = [], 1
    while True:
        url = f'{FINFO}{endpoint}?q={q}&size=3000&page={page}&sort={sort}{extra}'
        d = http_json(url)
        rows += d.get('data', [])
        if page >= d.get('totalPages', 1):
            return rows
        page += 1
        time.sleep(PAUSE)


# ---------------------------------------------------------------- cache
def load_cache(kind: str, code: str) -> dict:
    p = CACHE / kind / f'{code}.json'
    if p.exists():
        try:
            return json.loads(p.read_text(encoding='utf-8'))
        except Exception:  # noqa: BLE001
            pass
    return {'code': code, 'rows': {}}


def save_cache(kind: str, code: str, c: dict) -> None:
    p = CACHE / kind / f'{code}.json'
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(c, ensure_ascii=False, separators=(',', ':'), sort_keys=True), encoding='utf-8')


def since_for(c: dict) -> str:
    if not c['rows']:
        return SINCE
    last = dt.date.fromisoformat(max(c['rows']))
    return max(dt.date.fromisoformat(SINCE), last - dt.timedelta(days=10)).isoformat()


def r2(v, n=4):
    return round(v, n) if isinstance(v, (int, float)) else None


def fetch_prices(t: str) -> int:
    c = load_cache('prices', t)
    rows = finfo_rows('stock_prices', f'code:{t}~date:gte:{since_for(c)}', 'date')
    for r in rows:
        # [open, high, low, close, adClose, nmVolume, nmValue, ptVolume, ptValue, floor]
        c['rows'][r['date']] = [r2(r.get('open')), r2(r.get('high')), r2(r.get('low')), r2(r.get('close')), r2(r.get('adClose')),
                                r.get('nmVolume'), r.get('nmValue'), r.get('ptVolume'), r.get('ptValue'), r.get('floor')]
    c['fetched'] = dt.date.today().isoformat()
    c['source'] = 'Widata v4/stock_prices'
    c['fields'] = ['open', 'high', 'low', 'close', 'adClose', 'nmVolume', 'nmValue', 'ptVolume', 'ptValue', 'floor']
    save_cache('prices', t, c)
    return len(rows)


def fetch_foreign(t: str) -> int:
    c = load_cache('foreign', t)
    rows = finfo_rows('foreigns', f'code:{t}~tradingDate:gte:{since_for(c)}', 'tradingDate')
    for r in rows:
        c['rows'][r['tradingDate']] = [r.get('buyVal'), r.get('sellVal'), r.get('netVal'), r.get('totalRoom'), r.get('currentRoom')]
    c['fetched'] = dt.date.today().isoformat()
    c['source'] = 'Widata v4/foreigns'
    c['fields'] = ['buyVal', 'sellVal', 'netVal', 'totalRoom', 'currentRoom']
    save_cache('foreign', t, c)
    return len(rows)


def fetch_mcap(t: str) -> int:
    c = load_cache('mcap', t)
    rows = finfo_rows('ratios', f'code:{t}~itemCode:51003~reportDate:gte:{since_for(c)}', 'reportDate', '&fields=reportDate,value')
    for r in rows:
        c['rows'][r['reportDate']] = [r.get('value')]
    c['fetched'] = dt.date.today().isoformat()
    c['source'] = 'Widata v4/ratios itemCode 51003 MARKETCAP (VND)'
    c['fields'] = ['marketcap']
    save_cache('mcap', t, c)
    return len(rows)


def fetch_index(sym: str) -> int:
    c = load_cache('index', sym)
    frm = int(time.mktime(dt.date.fromisoformat(since_for(c)).timetuple()))
    to = int(time.time()) + 86400
    d = http_json(f'{DCHART}?symbol={sym}&resolution=D&from={frm}&to={to}', accept='*/*')  # Accept json -> 406
    n = 0
    if d.get('s') == 'ok':
        for i, ts in enumerate(d['t']):
            day = dt.datetime.fromtimestamp(ts, dt.timezone.utc).date().isoformat()
            c['rows'][day] = [d['o'][i], d['h'][i], d['l'][i], d['c'][i], d['v'][i]]
            n += 1
    c['fetched'] = dt.date.today().isoformat()
    c['source'] = 'Widata dchart/history (khong co gia tri GD)'
    c['fields'] = ['open', 'high', 'low', 'close', 'volume']
    save_cache('index', sym, c)
    return n


def run_fetch(jobs: list, label: str) -> dict:
    """jobs: [(code, fn)] chạy 4 luồng, retry nằm trong http_json; trả {code: lỗi}."""
    errors, done = {}, [0]
    total = len(jobs)

    def one(job):
        code, fn = job
        try:
            n = fn(code)
            err = None
        except Exception as e:  # noqa: BLE001
            n, err = 0, str(e)[:200]
        time.sleep(PAUSE)
        done[0] += 1
        if done[0] % 20 == 0 or done[0] == total or err:
            print(f'  [{label}] {done[0]}/{total} {code} +{n}' + (f' LOI {err}' if err else ''), flush=True)
        return code, err

    with ThreadPoolExecutor(max_workers=4) as ex:
        for code, err in ex.map(one, jobs):
            if err:
                errors[code] = err
    return errors


# ---------------------------------------------------------------- rổ ngành
def parse_nav() -> tuple:
    """-> (order [route_key], labels{route_key: label}, group_of{route_key: group label})."""
    txt = (DATA / 'site-nav.js').read_text(encoding='utf-8')
    order, labels, group_of = [], {}, {}
    group = None
    for m in re.finditer(r"\{\s*(?:key:\s*'([^']+)',\s*)?label:\s*'([^']+)'(?:,\s*icon:\s*'[^']*')?(,\s*children:)?", txt):
        key, label, has_children = m.group(1), m.group(2), m.group(3)
        if has_children:
            group = label
            continue
        if key:
            order.append(key)
            labels[key] = label
            group_of[key] = group
    return order, labels, group_of


def baskets() -> dict:
    out = {}
    for f in sorted(DATA.glob('*-financials.json')):
        try:
            cs = json.loads(f.read_text(encoding='utf-8')).get('companies', [])
        except Exception:  # noqa: BLE001
            continue
        ts = [c['ticker'] for c in cs if c.get('ticker')]
        if ts:
            out[f.name[:-len('-financials.json')]] = list(dict.fromkeys(ts))
    for f in sorted(DATA.glob('*-data.json')):  # agri, rubber, fertilizer, chloralkali...: fin.companies
        try:
            fin = json.loads(f.read_text(encoding='utf-8')).get('fin') or {}
        except Exception:  # noqa: BLE001
            continue
        ts = [c['ticker'] for c in fin.get('companies', []) if isinstance(c, dict) and c.get('ticker')] if isinstance(fin, dict) else []
        k = f.name[:-len('-data.json')]
        if ts and k not in out:
            out[k] = list(dict.fromkeys(ts))
    extra = OUT_DIR / 'baskets-extra.json'  # rổ bổ sung có nguồn + ngày (ngành chưa có BCTC)
    if extra.exists():
        for k, b in json.loads(extra.read_text(encoding='utf-8')).get('baskets', {}).items():
            if k not in out and b.get('tickers'):
                out[k] = list(dict.fromkeys(b['tickers']))
    # Mã bổ sung theo phân ngành ICB của Widata (data/sector-intel/icb-map/*.json, scripts/fetch_sector_icb.py):
    # nối thêm vào sau rổ dashboard, không bỏ mã nào của rổ gốc. Chỉ nhận mã có trong danh sách niêm yết đã tải.
    listed = set()
    lp = DATA / 'raw' / 'sector-intel' / 'icb' / 'stocks.json'
    if lp.exists():
        listed = {r['code'] for r in json.loads(lp.read_text(encoding='utf-8')).get('data', [])}
    for f in sorted((OUT_DIR / 'icb-map').glob('*.json')):
        for k, rows in json.loads(f.read_text(encoding='utf-8')).get('sectors', {}).items():
            if k not in out:
                continue
            add = [r['t'] for r in rows if r.get('t') and (not listed or r['t'] in listed)]
            out[k] = list(dict.fromkeys(out[k] + add))
    return out


def build_sectors() -> tuple:
    order, labels, group_of = parse_nav()
    B = baskets()
    sectors = []
    for fkey, ts in B.items():
        route = ROUTE_ALIAS.get(fkey, fkey)
        label = (group_of.get(route) if fkey in GROUP_LABEL_KEYS else labels.get(route)) or labels.get(route) or fkey
        sectors.append({'key': fkey, 'label': label, 'route_key': route, 'tickers': ts,
                        '_nav': order.index(route) if route in order else 999})
    sectors.sort(key=lambda s: (s['_nav'], s['key']))
    nav_pos = {s['key']: i for i, s in enumerate(sectors)}
    size = {s['key']: len(s['tickers']) for s in sectors}
    sec_of = {}
    for s in sectors:
        for t in s['tickers']:
            sec_of.setdefault(t, []).append(s['key'])
    primary = {t: sorted(ks, key=lambda k: (size[k], nav_pos[k]))[0] for t, ks in sec_of.items()}
    for s in sectors:
        del s['_nav']
    no_basket = [{'route_key': k, 'label': labels[k]} for k in order
                 if k not in {s['route_key'] for s in sectors} and k not in {'shrimp'}]
    return sectors, sec_of, primary, no_basket, B


# ---------------------------------------------------------------- tuần
def week_id(d: dt.date) -> tuple:
    y, w, _ = d.isocalendar()
    return y, w


def build_weeks(sessions: list, today: dt.date) -> tuple:
    by = {}
    for s in sessions:
        by.setdefault(week_id(dt.date.fromisoformat(s)), []).append(s)
    latest = dt.date.fromisoformat(max(sessions))
    weeks, idx = [], {}
    for k in sorted(by):
        ds = sorted(by[k])
        mon = dt.date.fromisocalendar(k[0], k[1], 1)
        sun = mon + dt.timedelta(days=6)
        idx.update({d: len(weeks) for d in ds})
        weeks.append({'id': f'{k[0]}-W{k[1]:02d}', 'start': mon.isoformat(), 'end': sun.isoformat(),
                      'last_trading_date': ds[-1], 'trading_days': len(ds), 'complete': sun < latest})
    # tuần không có phiên (nghỉ Tết trọn tuần)
    dropped, first, last = [], dt.date.fromisoformat(min(sessions)), latest
    cur = first - dt.timedelta(days=first.weekday())
    present = {w['id'] for w in weeks}
    while cur <= last:
        y, w, _ = cur.isocalendar()
        if f'{y}-W{w:02d}' not in present:
            dropped.append(f'{y}-W{w:02d}')
        cur += dt.timedelta(days=7)
    return weeks, idx, dropped


def nz_sum(vals):
    v = [x for x in vals if isinstance(x, (int, float))]
    return sum(v) if v else None


def weekly_stock(t: str, widx: dict, nw: int, price: dict, foreign: dict, mcap: dict, val: dict) -> dict:
    keys = ['o', 'h', 'l', 'c', 'adc', 'vol', 'val', 'ptval', 'days', 'sessions_traded', 'fnet', 'fbuy', 'fsell', 'mcap', 'pe', 'pb']
    o = {k: [None] * nw for k in keys}
    groups = {}
    for d in sorted(price):
        if d in widx:
            groups.setdefault(widx[d], []).append(d)
    for wi, ds in groups.items():
        rs = [price[d] for d in ds]
        o['o'][wi] = next((r[0] for r in rs if r[0] is not None), None)
        o['c'][wi] = next((r[3] for r in reversed(rs) if r[3] is not None), None)
        hs = [r[1] for r in rs if r[1] is not None]
        ls = [r[2] for r in rs if r[2] is not None]
        o['h'][wi] = max(hs) if hs else None
        o['l'][wi] = min(ls) if ls else None
        o['adc'][wi] = next((r[4] for r in reversed(rs) if r[4] is not None), None)
        o['vol'][wi] = nz_sum([r[5] for r in rs])
        o['val'][wi] = nz_sum([r[6] for r in rs])
        o['ptval'][wi] = nz_sum([r[8] for r in rs])
        o['days'][wi] = len(rs)
        o['sessions_traded'][wi] = sum(1 for r in rs if (r[5] or 0) + (r[7] or 0) > 0)
    fg = {}
    for d, r in foreign.items():
        if d in widx:
            fg.setdefault(widx[d], []).append(r)
    for wi, rs in fg.items():
        o['fbuy'][wi] = nz_sum([r[0] for r in rs])
        o['fsell'][wi] = nz_sum([r[1] for r in rs])
        o['fnet'][wi] = nz_sum([r[2] for r in rs])
    mg = {}
    for d in sorted(mcap):
        if d in widx and mcap[d][0] is not None:
            mg[widx[d]] = mcap[d][0]  # quan sát cuối tuần
    for wi, v in mg.items():
        o['mcap'][wi] = v
    for k in ('pe', 'pb'):
        for wi, v in val.get(k, {}).items():
            o[k][wi] = v
    first = min(price) if price else None
    o['first_date'] = first
    return o


def load_valuation() -> tuple:
    """-> ({mã: {'pe': {wi_date: v}...}}) giữ theo ngày cuối tuần; trả dict mã -> {'pe':{date:v},'pb':{date:v}}."""
    out = {}
    # valuation-extra.json: mã chưa có trong valuation-daily (scripts/build_sector_valuation_extra.py)
    files = sorted((DATA / 'valuation-daily').glob('*.json')) + [DATA / 'sector-intel' / 'valuation-extra.json']
    for f in files:
        if not f.exists():
            continue
        try:
            d = json.loads(f.read_text(encoding='utf-8'))
        except Exception:  # noqa: BLE001
            continue
        dates = d.get('dates', [])
        for t, s in d.get('tickers', {}).items():
            cur = out.setdefault(t, {'pe': {}, 'pb': {}})
            for k in ('pe', 'pb'):
                arr = s.get(k) or []
                for i, v in enumerate(arr):
                    if i < len(dates):
                        cur[k][dates[i]] = v
    return out


def valuation_by_week(vd: dict, widx: dict) -> dict:
    res = {'pe': {}, 'pb': {}}
    for k in ('pe', 'pb'):
        last = {}
        for d in sorted(vd[k]):
            if d in widx:
                last[widx[d]] = vd[k][d]  # ngày cuối cùng của tuần có quan sát (null giữ null)
        res[k] = last
    return res


# ---------------------------------------------------------------- kiểm tra
def verify(stocks: dict, caches: dict, widx: dict, weeks: list) -> dict:
    chk = {'sum_val_mismatch': [], 'sum_vol_mismatch': [], 'zero_in_missing': 0, 'tickers_checked': 0}
    for t, o in stocks.items():
        p = caches.get(t)
        if not p:
            continue
        chk['tickers_checked'] += 1
        tv = sum(r[6] or 0 for d, r in p.items() if d in widx)
        wv = sum(x for x in o['val'] if x is not None)
        tvol = sum(r[5] or 0 for d, r in p.items() if d in widx)
        wvol = sum(x for x in o['vol'] if x is not None)
        if abs(tv - wv) > 1e-6 * max(1, abs(tv)):
            chk['sum_val_mismatch'].append(t)
        if abs(tvol - wvol) > 1e-6 * max(1, abs(tvol)):
            chk['sum_vol_mismatch'].append(t)
        for i in range(len(weeks)):
            if o['days'][i] is None and any(o[k][i] == 0 for k in ('o', 'c', 'vol', 'val')):
                chk['zero_in_missing'] += 1
    return chk


def anomalies(stocks: dict, caches: dict, widx: dict, weeks: list) -> dict:
    """Cờ dữ liệu bất thường (không sửa số, chỉ gắn cờ + kết luận):
    * nm_zero_pt_only: val(khớp lệnh)=0 nhưng có phiên thỏa thuận (ptValue>0). Nguồn ghi nmValue=0 rõ ràng -> 0 là thật
      (không có lệnh khớp), KHÔNG phải thiếu; ptval giữ riêng.
    * big_weekly_move: |lợi suất tuần theo adClose| > 40%. Đối chiếu close thô; nếu chênh >5đ% -> tuần có sự kiện quyền,
      adClose của nguồn đã điều chỉnh (dùng adClose). Nếu một ngày vượt biên độ sàn (HOSE 7%, HNX 10%, UPCOM 15% + 3đ%) ->
      'daily_move_above_limit_unverified' (có thể sự kiện chưa điều chỉnh, nguồn adClose cũng không đổi -> không sửa được). Còn lại
      -> biến động thật trong biên độ (tích lũy nhiều phiên trần/sàn), giữ và gắn cờ."""
    ids = [w['id'] for w in weeks]
    lim = {'HOSE': 7, 'HNX': 10, 'UPCOM': 15}
    nm0, big = [], []
    for t, o in stocks.items():
        prev = None
        for i in range(len(weeks)):
            if o['val'][i] == 0 and (o['sessions_traded'][i] or 0) > 0:
                nm0.append({'ticker': t, 'week': ids[i], 'ptval': o['ptval'][i],
                            'conclusion': 'nmValue=0 do nguồn ghi rõ (chỉ có giao dịch thỏa thuận); giữ 0, không phải thiếu'})
            a = o['adc'][i]
            if a is None:
                continue
            if prev is not None and prev[1] > 0:
                r = a / prev[1] - 1
                if abs(r) > 0.4:
                    c0, c1 = o['c'][prev[0]], o['c'][i]
                    rc = c1 / c0 - 1 if c0 and c1 else None
                    rows = sorted((d, r_) for d, r_ in caches[t].items() if d in widx and widx[d] == i)
                    pr = caches[t]
                    allp = sorted(pr)
                    mx, fl = 0.0, rows[0][1][9] if rows else None
                    for d, r_ in rows:
                        k = allp.index(d)
                        if k and pr[allp[k - 1]][3] and r_[3]:
                            mx = max(mx, abs(r_[3] / pr[allp[k - 1]][3] - 1) * 100)
                    if rc is not None and abs(r - rc) > 0.05:
                        cl, note = 'corporate_action_source_adjusted', 'chênh close thô vs adClose >5đ%: tuần có sự kiện quyền, dùng adClose đã điều chỉnh của nguồn'
                    elif mx > lim.get(fl, 15) + 3:
                        cl, note = 'daily_move_above_limit_unverified', 'có phiên vượt biên độ sàn; adClose = close thô nên không có điều chỉnh nào để sửa; chưa kiểm chứng được nguồn, giữ + gắn cờ'
                    else:
                        cl, note = 'real_move_within_limits', 'adClose khớp close thô, mọi phiên trong biên độ sàn: biến động thật (nhiều phiên trần liên tiếp), giữ + gắn cờ'
                    big.append({'ticker': t, 'week': ids[i], 'adj_return_pct': round(r * 100, 1),
                                'raw_return_pct': None if rc is None else round(rc * 100, 1), 'max_daily_raw_move_pct': round(mx, 1),
                                'floor': fl, 'sessions_traded': o['sessions_traded'][i], 'val': o['val'][i], 'classification': cl, 'conclusion': note})
            prev = (i, a)
    cnt = {}
    for b in big:
        cnt[b['classification']] = cnt.get(b['classification'], 0) + 1
    return {'nm_zero_pt_only': nm0, 'big_weekly_move': big, 'big_weekly_move_by_class': cnt,
            'rules': 'Không sửa số khi không có nguồn thật để sửa; chỉ gắn cờ. Ngưỡng tuần |adj return|>40%.'}


# ---------------------------------------------------------------- main
def main(argv: list) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-fetch', action='store_true')
    ap.add_argument('--tickers', nargs='*')
    a = ap.parse_args(argv)
    t0 = time.time()
    today = dt.date.today()
    sectors, sec_of, primary, no_basket, B = build_sectors()
    tickers = sorted(sec_of)
    print(f'{len(sectors)} ngành có rổ, {len(tickers)} mã duy nhất, {sum(len(v) for v in sec_of.values()) - len(tickers)} mã trùng ngành')
    errors = {}
    if not a.no_fetch:
        todo = a.tickers or tickers
        errors['prices'] = run_fetch([(t, fetch_prices) for t in todo], 'giá')
        errors['index'] = run_fetch([(s, fetch_index) for s in INDICES], 'chỉ số')
        errors['foreign'] = run_fetch([(t, fetch_foreign) for t in todo], 'khối ngoại')
        errors['mcap'] = run_fetch([(t, fetch_mcap) for t in todo], 'vốn hóa')
    # nạp cache
    px = {t: {d: r for d, r in load_cache('prices', t)['rows'].items()} for t in tickers}
    fg = {t: load_cache('foreign', t)['rows'] for t in tickers}
    mc = {t: load_cache('mcap', t)['rows'] for t in tickers}
    ix = {s: load_cache('index', s)['rows'] for s in INDICES}
    # Phiên thị trường: ngày chỉ số sàn có dữ liệu, hoặc ngày có ít nhất MIN_SESSION_TICKERS mã thực sự giao dịch
    # (khối lượng > 0). Một vài dòng giá lẻ vào ngày nghỉ (vd. BCF 31/01/2022, nghỉ Tết) không tạo ra tuần giả.
    cnt = {}
    for t in tickers:
        for d, r in px[t].items():
            if (r[5] or 0) + (r[7] or 0) > 0:
                cnt[d] = cnt.get(d, 0) + 1
    MIN_SESSION_TICKERS = 10
    sess = {d for d, n in cnt.items() if n >= MIN_SESSION_TICKERS}
    for s in INDICES:
        sess |= set(ix[s])
    sess = {d for d in sess if d >= SINCE}
    # chỉ giữ phiên là ngày làm việc
    sess = sorted(d for d in sess if dt.date.fromisoformat(d).weekday() < 5)
    weeks, widx, dropped = build_weeks(sess, today)
    nw = len(weeks)
    vd_all = load_valuation()
    stocks = {}
    for t in tickers:
        vd = valuation_by_week(vd_all.get(t, {'pe': {}, 'pb': {}}), widx)
        o = weekly_stock(t, widx, nw, px[t], fg[t], mc[t], vd)
        o['primary_sector'] = primary[t]
        o['sectors'] = sec_of[t]
        stocks[t] = {k: o[k] for k in ['primary_sector', 'sectors', 'first_date', 'o', 'h', 'l', 'c', 'adc', 'vol', 'val', 'ptval', 'days',
                                        'sessions_traded', 'fnet', 'fbuy', 'fsell', 'mcap', 'pe', 'pb']}
    bench = {}
    for s in INDICES:
        c, v, o_, h, l = ([None] * nw for _ in range(5))
        g = {}
        for d in sorted(ix[s]):
            if d in widx:
                g.setdefault(widx[d], []).append(ix[s][d])
        for wi, rs in g.items():
            o_[wi], c[wi] = rs[0][0], rs[-1][3]
            h[wi], l[wi] = max(r[1] for r in rs), min(r[2] for r in rs)
            v[wi] = sum(r[4] or 0 for r in rs)
        bench[s] = {'o': o_, 'h': h, 'l': l, 'c': c, 'vol': v, 'val': None,
                    'first_date': min(ix[s]) if ix[s] else None,
                    'note': 'Nguồn dchart: không có giá trị giao dịch (val=null); vol = khối lượng.' if ix[s] else 'Không có dữ liệu'}
    chk = verify(stocks, px, widx, weeks)
    anom = anomalies(stocks, px, widx, weeks)
    # coverage
    exp_last = weeks[-1]['last_trading_date']
    def cov(t):
        o = stocks[t]
        have = [i for i in range(nw) if o['days'][i] is not None]
        return {'weeks_with_price': len(have), 'first_date': o['first_date'],
                'last_date': max(px[t]) if px[t] else None, 'stale': (not px[t]) or max(px[t]) < exp_last,
                'weeks_no_trade': sum(1 for i in have if o['sessions_traded'][i] == 0),
                'weeks_val': sum(1 for x in o['val'] if x is not None),
                'weeks_pe': sum(1 for x in o['pe'] if x is not None), 'weeks_pb': sum(1 for x in o['pb'] if x is not None),
                'weeks_foreign': sum(1 for x in o['fnet'] if x is not None), 'weeks_mcap': sum(1 for x in o['mcap'] if x is not None)}
    by_ticker = {t: cov(t) for t in tickers}
    by_sector = {}
    for s in sectors:
        ts = s['tickers']
        by_sector[s['key']] = {
            'label': s['label'], 'route_key': s['route_key'], 'n_tickers': len(ts),
            'n_with_price': sum(1 for t in ts if by_ticker[t]['weeks_with_price']),
            'n_primary_here': sum(1 for t in ts if primary[t] == s['key']),
            'n_shared': sum(1 for t in ts if len(sec_of[t]) > 1),
            'no_price': [t for t in ts if not by_ticker[t]['weeks_with_price']],
            'pct_val': round(sum(by_ticker[t]['weeks_val'] for t in ts) / max(1, sum(by_ticker[t]['weeks_with_price'] for t in ts)), 4)}
    def pct(key):
        tot = sum(by_ticker[t]['weeks_with_price'] for t in tickers)
        return round(sum(by_ticker[t][key] for t in tickers) / max(1, tot), 4)
    indicators = {
        'price_ohlc_adclose': {'status': 'available', 'source': 'Widata v4/stock_prices', 'pct_weeks': 1.0},
        'trading_value_nm_pt': {'status': 'available', 'source': 'Widata v4/stock_prices (nmValue, ptValue tách riêng)', 'pct_weeks': pct('weeks_val')},
        'pe': {'status': 'available', 'source': 'data/valuation-daily + data/sector-intel/valuation-extra.json (Widata ratios 51006)', 'pct_weeks': pct('weeks_pe'),
               'note': 'null khi lỗ/thiếu số; không điền 0'},
        'pb': {'status': 'available', 'source': 'data/valuation-daily + data/sector-intel/valuation-extra.json (Widata ratios 51012)', 'pct_weeks': pct('weeks_pb')},
        'market_cap': {'status': 'available', 'source': 'Widata v4/ratios itemCode 51003 (MARKETCAP, VND), quan sát cuối tuần',
                       'pct_weeks': pct('weeks_mcap'), 'note': 'Có vốn hóa thật -> có thể dựng Market-cap-weighted (chưa phải free-float).'},
        'foreign_flow': {'status': 'available', 'source': 'Widata v4/foreigns (buyVal/sellVal/netVal, room), tổng tuần', 'pct_weeks': pct('weeks_foreign'),
                         'note': 'Dữ liệu ngày có từ khoảng 2018; một số mã/thời kỳ trống -> null.'},
        'free_float': {'status': 'unavailable', 'reason': 'Widata không có endpoint free-float (free_float, stocks, ratios không có itemCode tỷ lệ tự do chuyển nhượng); '
                                                          'chỉ có room ngoại (totalRoom/currentRoom) không đồng nghĩa free-float. Không ước lượng.'},
        'index_trading_value': {'status': 'unavailable', 'reason': 'dchart chỉ trả o/h/l/c/volume cho VNINDEX/VN30/HNX/UPCOM; stock_prices không có mã chỉ số.'},
    }
    now = dt.datetime.now().astimezone().isoformat(timespec='seconds')
    sources = {
        'prices': 'https://api-finfo.vndirect.com.vn/v4/stock_prices', 'foreign': 'https://api-finfo.vndirect.com.vn/v4/foreigns',
        'marketcap': 'https://api-finfo.vndirect.com.vn/v4/ratios (itemCode 51003)', 'index': DCHART,
        'valuation': 'data/valuation-daily/*.json', 'basket': 'data/*-financials.json, data/agri-data.json, data/sector-intel/icb-map/*.json (ICB Widata); nhãn: data/site-nav.js'}
    coverage = {
        'schema': 1, 'generated': now, 'downloaded': {'cache_dir': 'data/raw/sector-intel', 'last_fetch_date': today.isoformat()},
        'latest_session': sess[-1], 'sources': sources, 'by_sector': by_sector, 'by_ticker': by_ticker, 'indicators': indicators,
        'sectors_without_basket': no_basket,
        'holiday_weeks_dropped': dropped, 'primary_sector_rule': 'Ngành có rổ nhỏ hơn thắng (chuyên biệt hơn); hòa -> ngành đứng trước trong site-nav.',
        'shared_tickers': {t: sec_of[t] for t in tickers if len(sec_of[t]) > 1},
        'stale_tickers': [t for t in tickers if by_ticker[t]['stale']],
        'no_price_tickers': [t for t in tickers if not by_ticker[t]['weeks_with_price']],
        'fetch_errors': {k: v for k, v in errors.items() if v}, 'checks': chk, 'data_anomalies': anom,
        'indices': {s: {'available': bool(ix[s]), 'rows': len(ix[s]), 'first': min(ix[s]) if ix[s] else None} for s in INDICES}}
    out = {'schema': 1, 'generated': now, 'source': sources, 'primary_sector_rule': coverage['primary_sector_rule'],
           'weeks': weeks, 'sectors': [{'key': s['key'], 'label': s['label'], 'route_key': s['route_key'], 'tickers': s['tickers']} for s in sectors],
           'stocks': stocks, 'benchmark': bench,
           'coverage': {'n_sectors': len(sectors), 'n_tickers': len(tickers), 'n_weeks': nw, 'latest_session': sess[-1],
                        'incomplete_weeks': [w['id'] for w in weeks if not w['complete']],
                        'indicators': {k: v['status'] for k, v in indicators.items()}, 'detail': 'data/sector-intel/coverage.json'}}
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, obj, kw in (('weekly-stocks.json', out, {'separators': (',', ':')}), ('coverage.json', coverage, {'indent': 1})):
        tmp = OUT_DIR / (name + '.tmp')  # ghi tạm rồi đổi tên nguyên tử (agent khác có thể đang đọc)
        tmp.write_text(json.dumps(obj, ensure_ascii=False, **kw), encoding='utf-8')
        tmp.replace(OUT_DIR / name)
    print(f'Xong: {len(tickers)} mã, {nw} tuần, phiên cuối {sess[-1]}, lỗi tải {sum(len(v) for v in errors.values())}, {time.time() - t0:.0f}s')
    print('kiểm tra:', json.dumps(chk, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
