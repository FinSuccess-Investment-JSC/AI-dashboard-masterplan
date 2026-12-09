#!/usr/bin/env python3
"""Tải giá, GTGD khớp lệnh, sự kiện quyền, số cp ngầm định và VN-Index cho một ngành (tab Chu kỳ ngành).

  python -X utf8 scripts/fetch_cycle_market.py <key> [--refresh] [--tickers A,B] [--delisted X,Y] [--offline-check]

Danh sách mã (ưu tiên): --tickers > scripts/cycle_configs/<key>.py CONFIG['tickers'] > data/cycle/<key>.json (views[*].tickers)
> data/<key>-financials.json companies. Mã hủy niêm yết đã biết: --delisted hoặc CONFIG['delisted'];
mã trong danh sách mà finfo báo status=delisted cũng được chuyển sang khối `delisted` (thiên lệch sống sót).

Ghi data/raw/cycle/<key>/market.json (+ .vendor-cache.json: vốn hóa/PE/PB ngày của VNDirect, không commit).
Cùng định dạng khối với data/raw/public/power-cycle-market.json: prices [ngày, close, adClose], liquidity [ngày, nmVolume,
nmValue_vnd, ptVolume, ptValue_vnd], events, listing, implied_shares, index.VNINDEX, delisted.

Idempotent + incremental: mã đã tải trong ngày (meta.fetched_dates) được bỏ qua trừ khi --refresh. Lỗi tải một mã giữ nguyên
dữ liệu cũ của mã đó (ghi meta.errors). Dữ liệu mới ít dòng hơn >2% hoặc lùi ngày cuối so với cache bị từ chối (không ghi đè
bằng dữ liệu trống/cụt). Không ghi gì nếu không có thay đổi hợp lệ.
"""
from __future__ import annotations

import datetime as dt
import importlib.util
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_power_cycle_market as fp  # noqa: E402  (tái dùng http/prices/events/listing/ratios/implied_shares/vnindex)

LIQ_KEEP = 5
SLEEP = 0.4


def paths(key):
    d = ROOT / 'data/raw/cycle' / key
    return d / 'market.json', d / '.vendor-cache.json'


def _flatten(x):
    if isinstance(x, dict):
        out = []
        for v in x.values():
            out += _flatten(v)
        return out
    if isinstance(x, (list, tuple, set)):
        out = []
        for v in x:
            out += _flatten(v) if not isinstance(v, str) else [v]
        return out
    return [x] if isinstance(x, str) else []


def load_config(key):
    f = ROOT / 'scripts/cycle_configs' / f'{key}.py'
    if not f.exists():
        return {}
    spec = importlib.util.spec_from_file_location(f'cycle_cfg_{key}', f)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return getattr(m, 'CONFIG', {}) or {}


def resolve_tickers(key, cli=None, cli_del=None):
    """-> (tickers, delisted_known, source)."""
    cfg = load_config(key)
    dele = list(cli_del or []) or _flatten(cfg.get('delisted') or [])
    if cli:
        return list(dict.fromkeys(cli)), dele, 'cli'
    t = _flatten(cfg.get('tickers') or [])
    if t:
        return list(dict.fromkeys(t)), dele, f'scripts/cycle_configs/{key}.py'
    f = ROOT / 'data/cycle' / f'{key}.json'
    if f.exists():
        c = json.loads(f.read_text(encoding='utf-8'))
        t = []
        for v in (c.get('views') or {}).values():
            t += v.get('tickers') or []
        if t:
            return list(dict.fromkeys(t)), dele, f'data/cycle/{key}.json'
    f = ROOT / 'data' / f'{key}-financials.json'
    if f.exists():
        c = json.loads(f.read_text(encoding='utf-8'))
        comp = c.get('companies') or []
        t = [x if isinstance(x, str) else (x.get('ticker') or x.get('code')) for x in comp]
        t = [x for x in t if x]
        if t:
            return list(dict.fromkeys(t)), dele, f'data/{key}-financials.json'
    raise SystemExit(f'không tìm thấy danh sách mã cho {key}')


def acceptable(new_rows, old_rows):
    """Dữ liệu giá mới có được thay cache không."""
    if not new_rows:
        return False
    if not old_rows:
        return True
    if new_rows[-1][0] < old_rows[-1][0]:
        return False
    return len(new_rows) >= 0.98 * len(old_rows)


def fetch_one(t):
    px, liq, no_trade, hist = fp.prices(t)
    out = {'prices': px, 'liquidity': [r[:LIQ_KEEP] for r in liq], 'no_trade': no_trade, 'exchange_history': hist}
    vend = {}
    for name, fn, k, vk in (('events', fp.events, 'events', None), ('listing', fp.listing, 'listing', None),
                            ('report_dates', fp.report_dates, 'report_dates', None), ('ratios', fp.ratios, None, 'valuation_daily')):
        try:
            v = fn(t)
            if k:
                out[k] = v
            else:
                vend[vk] = v
        except Exception as e:  # noqa: BLE001
            out.setdefault('_errors', []).append({'part': name, 'error': str(e)[:160]})
        time.sleep(SLEEP)
    if vend.get('valuation_daily'):
        out['implied_shares'] = fp.implied_shares(px, vend['valuation_daily'])
    return out, vend


def run(key, refresh=False, cli=None, cli_del=None):
    out_p, cache_p = paths(key)
    tickers, dele_known, src = resolve_tickers(key, cli, cli_del)
    old = json.loads(out_p.read_text(encoding='utf-8')) if out_p.exists() else {}
    oldc = json.loads(cache_p.read_text(encoding='utf-8')) if cache_p.exists() else {}
    today = dt.date.today().isoformat()
    meta_old = old.get('meta') or {}
    fetched = dict(meta_old.get('fetched_dates') or {})
    P, L, E, LST, SH, NT, RD = (dict(old.get(k) or {}) for k in ('prices', 'liquidity', 'events', 'listing', 'implied_shares', 'no_trade', 'report_dates'))
    DEL = dict(old.get('delisted') or {})
    VD = dict(oldc.get('valuation_daily') or {})
    errors, changed = [], False
    universe = list(dict.fromkeys(list(tickers) + list(dele_known)))
    for t in universe:
        if not refresh and fetched.get(t) == today and (t in P or t in DEL):
            continue
        try:
            d, vend = fetch_one(t)
        except Exception as e:  # noqa: BLE001
            errors.append({'ticker': t, 'part': 'prices', 'error': str(e)[:200]})
            time.sleep(SLEEP)
            continue
        for er in d.pop('_errors', []):
            errors.append({'ticker': t, **er})
        old_rows = (P.get(t) or (DEL.get(t) or {}).get('prices'))
        if not acceptable(d['prices'], old_rows):
            errors.append({'ticker': t, 'part': 'prices', 'error': f'bỏ dữ liệu mới ({len(d["prices"])} dòng, cuối {d["prices"][-1][0] if d["prices"] else None}) '
                                                                  f'vì kém cache ({len(old_rows or [])} dòng): giữ cache'})
            continue
        lst = d.get('listing') or (LST.get(t))
        # hủy niêm yết = ngừng có giá (phiên cuối cách hôm nay > 45 ngày) VÀ finfo báo đã hủy, hoặc nằm trong danh sách biết trước.
        # finfo status=delisted/delistedDate cũng gặp ở mã chuyển sàn vẫn giao dịch (ví dụ POM): không coi là hủy niêm yết.
        gone = d['prices'][-1][0] < (dt.date.today() - dt.timedelta(days=45)).isoformat()
        is_del = gone and (t in dele_known or bool(lst and (lst.get('status') == 'delisted' or lst.get('delistedDate'))))
        if is_del:
            keep_ev = d.get('events') or (DEL.get(t) or {}).get('events') or []
            DEL[t] = {'prices': d['prices'], 'liquidity': d['liquidity'], 'no_trade': d['no_trade'],
                      'events': keep_ev, 'listing': lst, 'implied_shares': d.get('implied_shares') or (DEL.get(t) or {}).get('implied_shares') or [],
                      'listed': False, 'first_price_date': d['prices'][0][0], 'last_price_date': d['prices'][-1][0]}
            P.pop(t, None)
        else:
            DEL.pop(t, None)
            P[t], L[t], NT[t] = d['prices'], d['liquidity'], d['no_trade']
            if d.get('events') is not None:
                E[t] = d['events']
            if lst:
                LST[t] = lst
            if d.get('report_dates'):
                RD[t] = d['report_dates']
            if d.get('implied_shares') is not None:
                SH[t] = d['implied_shares']
        if vend.get('valuation_daily'):
            VD[t] = vend['valuation_daily']
        fetched[t] = today
        changed = True
        print(t, 'xong', d['prices'][0][0], d['prices'][-1][0], len(d['prices']), file=sys.stderr)
        time.sleep(SLEEP)
    idx = (old.get('index') or {}).get('VNINDEX')
    if refresh or fetched.get('VNINDEX') != today or not idx:
        try:
            new = fp.vnindex()
            if acceptable(new, idx):
                idx = new
                fetched['VNINDEX'] = today
                changed = True
            else:
                errors.append({'ticker': 'VNINDEX', 'part': 'index', 'error': 'dữ liệu mới kém cache: giữ cache'})
        except Exception as e:  # noqa: BLE001
            errors.append({'ticker': 'VNINDEX', 'part': 'index', 'error': str(e)[:200]})
    if not idx or not (P or DEL):
        print('không có dữ liệu hợp lệ: không ghi file', file=sys.stderr)
        return 1
    stale_errors = [e for e in (meta_old.get('errors') or []) if e.get('ticker') not in {x['ticker'] for x in errors} and e.get('ticker') not in fetched]
    payload = {
        'meta': {
            'key': key, 'ticker_source': src,
            'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ') if changed else meta_old.get('fetched_at'),
            'fetched_dates': fetched,
            'sources': {'prices': fp.URL_PRICE, 'index': fp.URL_IDX, 'events': fp.URL_EVT, 'listing': fp.URL_STOCK, 'report_dates': fp.URL_FS, 'valuation_daily': fp.URL_RATIO},
            'collected_by': 'scripts/fetch_cycle_market.py (tái dùng scripts/fetch_power_cycle_market.py); VNDirect finfo công khai; VN-Index Entrade',
            'definitions': {
                'prices_row': '[ngày, close thô (nghìn đồng), adClose]; chỉ giữ phiên close>0',
                'liquidity_row': '[ngày, nmVolume, nmValue_vnd, ptVolume, ptValue_vnd]: khớp lệnh và thỏa thuận; backtest chỉ dùng khớp lệnh',
                'implied_shares': '[ngày bắt đầu, số cp, số ngày khớp]: vốn hóa/(close x 1000) chia hết chính xác, >=5 phiên liên tiếp; chỉ từ ngày ratios VNDirect bắt đầu (~12/2017)',
                'free_float': 'Không có nguồn free-float lịch sử công khai: không có khối free_float (rổ free-float để null)',
                'createdDate': 'report_dates: createdDate = ngày VNDirect nạp BCTC lần đầu (cận trên ngày công bố); bulk_load=true thì không dùng',
                'adClose': 'adClose = giá điều chỉnh ngược của VNDirect, dùng đối chiếu; close thô là nền của engine',
                'index_asymmetry': 'VN-Index là chỉ số giá, không gồm cổ tức',
            },
            'errors': errors + stale_errors,
        },
        'prices': P, 'liquidity': L, 'no_trade': NT, 'events': E, 'listing': LST, 'implied_shares': SH,
        'report_dates': RD, 'index': {'VNINDEX': idx}, 'delisted': DEL,
    }
    if not changed and out_p.exists():
        print('không có thay đổi hợp lệ; giữ nguyên', out_p.relative_to(ROOT), f'({len(errors)} lỗi)')
        return 0
    out_p.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n'
    out_p.write_text(txt, encoding='utf-8', newline='\n')
    cache_p.write_text(json.dumps({'valuation_daily': VD}, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n',
                       encoding='utf-8', newline='\n')
    mb = len(txt.encode()) / 1e6
    print(out_p.relative_to(ROOT), f'{mb:.1f} MB', sum(len(v) for v in P.values()), 'dòng giá;', len(DEL), 'mã hủy niêm yết;', len(errors), 'lỗi')
    if mb > 5:
        print('CẢNH BÁO: market.json > 5 MB: nên gitignore và chỉ commit data/cycle/<key>-research.*', file=sys.stderr)
    return 0


def main(argv):
    if not argv or argv[0].startswith('-'):
        raise SystemExit(__doc__)
    key = argv[0]
    cli = cli_del = None
    for i, a in enumerate(argv):
        if a == '--tickers':
            cli = [x.strip().upper() for x in argv[i + 1].split(',') if x.strip()]
        if a == '--delisted':
            cli_del = [x.strip().upper() for x in argv[i + 1].split(',') if x.strip()]
    return run(key, refresh='--refresh' in argv, cli=cli, cli_del=cli_del)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
