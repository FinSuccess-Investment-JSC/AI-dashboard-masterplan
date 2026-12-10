#!/usr/bin/env python3
"""P/E, P/B theo ngày từ 2018 cho các mã của data/sector-intel/weekly-stocks.json chưa có trong data/valuation-daily/.

Nguồn: VNDirect finfo v4/ratios (51006 = P/E, 51012 = P/B), cùng cách gọi scripts/build_valuation_history.py.
Cache gia tăng: data/raw/sector-intel/valuation/<MÃ>.json (chỉ tải phần mới từ ngày cuối trong cache - 10 ngày).
Giá trị <= 0 hoặc thiếu = null. Đầu ra: data/sector-intel/valuation-extra.json (cùng dạng valuation-daily).
Dùng: python3 scripts/build_sector_valuation_extra.py [--no-fetch] [MÃ ...]
"""
import datetime as dt
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_valuation_history import _context  # noqa: E402

DATA = ROOT / 'data'
CACHE = DATA / 'raw' / 'sector-intel' / 'valuation'
OUT = DATA / 'sector-intel' / 'valuation-extra.json'
URL = ('https://api-finfo.vndirect.com.vn/v4/ratios?q=code:{t}~itemCode:51006,51012~reportDate:gte:{since}'
       '&sort=reportDate:asc&size=6000&fields=itemCode,value,reportDate')
SINCE = '2018-01-01'


def fetch(t: str, since: str) -> list:
    req = urllib.request.Request(URL.format(t=t, since=since), headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=60, context=_context()) as r:
        return json.load(r).get('data', [])


def load_cache(t: str) -> dict:
    p = CACHE / f'{t}.json'
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {'rows': {}}


def save_atomic(p: Path, obj) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_name(p.name + '.tmp')
    tmp.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    os.replace(tmp, p)


def update(t: str):
    c = load_cache(t)
    rows = c['rows']
    since = SINCE
    if rows:
        since = (dt.date.fromisoformat(max(rows)) - dt.timedelta(days=10)).isoformat()
        since = max(since, SINCE)
    try:
        for r in fetch(t, since):
            v = r.get('value')
            v = round(v, 2) if isinstance(v, (int, float)) and v > 0 else None
            rows.setdefault(r['reportDate'], {})['pe' if r['itemCode'] == '51006' else 'pb'] = v
        save_atomic(CACHE / f'{t}.json', {'ticker': t, 'rows': rows})
        return t, None
    except Exception as e:  # noqa: BLE001
        return t, str(e)[:200]


def main(argv: list) -> int:
    no_fetch = '--no-fetch' in argv
    only = [a for a in argv if not a.startswith('--')]
    weekly = json.loads((DATA / 'sector-intel' / 'weekly-stocks.json').read_text(encoding='utf-8'))
    have = set()
    for f in (DATA / 'valuation-daily').glob('*.json'):
        try:
            have |= set(json.loads(f.read_text(encoding='utf-8')).get('tickers', {}))
        except Exception:  # noqa: BLE001
            pass
    stocks = weekly['stocks']
    todo = only or sorted(t for t in stocks if t not in have)
    print(len(todo), 'mã cần bổ sung')
    errors = {}
    if not no_fetch:
        with ThreadPoolExecutor(max_workers=4) as ex:
            for t, err in ex.map(update, todo):
                if err:
                    errors[t] = err
                    print(t, 'lỗi', err)
    caches = {t: load_cache(t)['rows'] for t in todo}
    dates = sorted({d for r in caches.values() for d in r if d >= SINCE})
    tickers, none_pe, none_pb = {}, [], []
    for t in todo:
        r = caches[t]
        pe = [r.get(d, {}).get('pe') for d in dates]
        pb = [r.get(d, {}).get('pb') for d in dates]
        tickers[t] = {'pe': pe, 'pb': pb}
        if not any(x is not None for x in pe):
            none_pe.append(t)
        if not any(x is not None for x in pb):
            none_pb.append(t)
    out = {'schema': 1, 'captured': dt.date.today().isoformat(),
           'source': 'VNDirect finfo v4/ratios (P/E 51006, P/B 51012), theo ngày; bổ sung các mã chưa có trong data/valuation-daily',
           'key': 'sector-intel-extra', 'dates': dates, 'tickers': tickers,
           'coverage': {'n_tickers': len(todo), 'n_with_pe': len(todo) - len(none_pe), 'n_with_pb': len(todo) - len(none_pb),
                        'no_pe': none_pe, 'no_pb': none_pb,
                        'note': 'null khi P/E, P/B <= 0 (lỗ) hoặc VNDirect không có số; không điền 0 hay ước lượng.'},
           'errors': errors}
    save_atomic(OUT, out)
    print('ghi', OUT, len(dates), 'ngày;', 'có P/E', out['coverage']['n_with_pe'], 'có P/B', out['coverage']['n_with_pb'], '/', len(todo))
    print('không P/E:', none_pe)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
