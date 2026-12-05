#!/usr/bin/env python3
"""SHFE steel rebar (RB) futures, ALL listed contracts per trading day, from SHFE's own public daily files.

    https://www.shfe.com.cn/data/tradedata/future/dailydata/kxYYYYMMDD.dat   (JSON, one file per trading day, EOD)

Writes data/steel/rebar/shfe-rb-daily.json:
    {"schema":1,"product":"rb_f","unit":"CNY/tấn","source":..., "fetched_at":..., "last_day":"YYYY-MM-DD",
     "days":{"YYYY-MM-DD":[[delivery_month, open, high, low, close, settlement, volume, open_interest], ...]}}
Only contracts with open interest > 0 are kept. Incremental: only days after the last stored day (and any missing weekday
since --since) are requested; weekdays without a file (holidays) are remembered in "no_file" so they are not re-requested.
Source down / bad JSON → keep the stored file, exit 1 (nothing is invented or filled forward). No new observation → file untouched.

    python scripts/fetch_shfe_daily.py [--since 2020-01-01] [--workers 8]
"""
import argparse
import datetime as dt
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/steel/rebar/shfe-rb-daily.json'
URL = 'https://www.shfe.com.cn/data/tradedata/future/dailydata/kx{d}.dat'
PID = 'rb_f'


def fetch(day):
    """Return (day, rows|None, status) ; status 'ok' | 'nofile' | 'error'."""
    for attempt in range(3):
        try:
            p = subprocess.run(['curl', '-s', '-m', '40', '-A', 'Mozilla/5.0', '-w', '%{http_code}', '-o', '-', URL.format(d=day.strftime('%Y%m%d'))],
                               capture_output=True, timeout=60)
            code = p.stdout[-3:].decode()
            body = p.stdout[:-3]
            if code == '404':
                return day, None, 'nofile'
            if code != '200':
                continue
            j = json.loads(body.decode('utf-8'))
            rows = []
            for r in j.get('o_curinstrument') or []:
                if r.get('PRODUCTID', '').strip() != PID or not str(r.get('DELIVERYMONTH', '')).strip().isdigit():
                    continue
                oi = r.get('OPENINTEREST')
                st = r.get('SETTLEMENTPRICE')
                if not isinstance(st, (int, float)) or not oi:
                    continue
                g = lambda k: r.get(k) if isinstance(r.get(k), (int, float)) else None
                rows.append([str(r['DELIVERYMONTH']).strip(), g('OPENPRICE'), g('HIGHESTPRICE'), g('LOWESTPRICE'), g('CLOSEPRICE'), st, g('VOLUME'), oi])
            if not rows:
                return day, None, 'nofile'      # file exists but no rebar rows (non-trading day stub)
            rows.sort(key=lambda x: x[0])
            return day, rows, 'ok'
        except Exception:
            continue
    return day, None, 'error'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2020-01-01')
    ap.add_argument('--workers', type=int, default=8)
    a = ap.parse_args()
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    days = dict(old.get('days', {}))
    nofile = set(old.get('no_file', []))
    today = dt.date.today()
    since = dt.date.fromisoformat(a.since)
    want = []
    d = since
    while d <= today:
        k = d.isoformat()
        if d.weekday() < 5 and k not in days and (k not in nofile or d >= today - dt.timedelta(days=3)):
            want.append(d)
        d += dt.timedelta(days=1)
    print('request', len(want), 'weekdays', flush=True)
    new, errs = 0, 0
    with ThreadPoolExecutor(a.workers) as ex:
        for day, rows, st in ex.map(fetch, want):
            k = day.isoformat()
            if st == 'ok':
                days[k] = rows
                nofile.discard(k)
                new += 1
            elif st == 'nofile':
                nofile.add(k)
            else:
                errs += 1
    if errs and not days:
        print('SHFE: nguồn lỗi, giữ dữ liệu cũ', file=sys.stderr)
        sys.exit(1)
    if not new and old:
        print('không có quan sát mới', 'errors:', errs)
        sys.exit(0 if not errs else 1)
    out = {'schema': 1, 'product': PID, 'name': 'Thép thanh vằn (rebar) SHFE, mọi hợp đồng đang niêm yết', 'unit': 'CNY/tấn',
           'source': 'Shanghai Futures Exchange (SHFE), file dữ liệu ngày công khai', 'source_url': 'https://www.shfe.com.cn/eng/reports/StatisticalData/DailyData/',
           'columns': ['delivery_month', 'open', 'high', 'low', 'close', 'settlement', 'volume', 'open_interest'], 'price_type': 'EOD daily settlement',
           'fetched_at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'last_day': max(days), 'no_file': sorted(nofile)[-400:],
           'days': dict(sorted(days.items()))}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print('days', len(days), 'new', new, 'errors', errs, 'last', max(days))
    sys.exit(0 if not errs else 1)


if __name__ == '__main__':
    main()
