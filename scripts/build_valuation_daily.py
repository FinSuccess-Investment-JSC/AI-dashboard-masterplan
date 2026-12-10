#!/usr/bin/env python3
"""Chuỗi P/E, P/B THEO NGÀY cho Tài chính ngành › 03 Định giá của mọi ngành (02/12/2026, người dùng: "format giống stock, là daily luôn").

Nguồn: VNDirect finfo `v4/ratios` (itemCode 51006 = P/E, 51012 = P/B), từ 2018 — cùng nguồn với build_valuation_history.py (bản theo tuần).
Mỗi ngành một file để trang chỉ tải rổ của mình (~1MB):
    data/valuation-daily/<khóa>.js  →  window.VALUATION_DAILY = {schema, captured, source, dates:[…], tickers:{MÃ:{pe:[…], pb:[…]}}}
Khóa = tên file BCTC của ngành: data/<khóa>-financials.json (oil, textile, port…); riêng Nông nghiệp lấy rổ từ data/agri-data.json (khóa agri).
P/E, P/B ≤ 0 (lỗ, thiếu số) → null. Không tính số mới.

Dùng: python3 scripts/build_valuation_daily.py            # mọi ngành
      python3 scripts/build_valuation_daily.py oil port   # chỉ các khóa này
"""
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_valuation_history import fetch  # noqa: E402  (cùng URL, SSL, User-Agent)

OUT = ROOT / 'data' / 'valuation-daily'


def baskets() -> dict:
    out = {}
    for f in sorted((ROOT / 'data').glob('*-financials.json')):
        try:
            cs = json.loads(f.read_text(encoding='utf-8')).get('companies', [])
        except Exception:
            continue
        ts = [c['ticker'] for c in cs if c.get('ticker')]
        if ts:
            out[f.name[:-len('-financials.json')]] = ts
    # ngành lưu rổ BCTC trong khóa `fin` của data/<ngành>-data.json (không có <ngành>-financials.json)
    for k in ('agri', 'fertilizer', 'rubber', 'chloralkali'):
        f = ROOT / 'data' / f'{k}-data.json'
        if f.exists():
            fin = json.loads(f.read_text(encoding='utf-8')).get('fin') or {}
            ts = [c['ticker'] for c in fin.get('companies', []) if c.get('ticker')]
            if ts:
                out[k] = ts
    return out


def daily(rows: list) -> dict:
    day = {}
    for r in rows:
        v = r.get('value')
        day.setdefault(r['reportDate'], {})['pe' if r['itemCode'] == '51006' else 'pb'] = round(v, 2) if isinstance(v, (int, float)) and v > 0 else None
    return day


def main(argv: list) -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    B = baskets()
    keys = argv or list(B)
    cache = {}
    for k in keys:
        ts = B.get(k)
        if not ts:
            print(k, 'không có rổ'); continue
        per, errors = {}, {}
        for t in ts:
            try:
                if t not in cache:
                    cache[t] = daily(fetch(t))
                per[t] = cache[t]
            except Exception as e:  # giữ số cũ của mã này nếu lần này lỗi
                errors[t] = str(e)[:200]; print(k, t, 'lỗi', e)
        old = {}
        f = OUT / f'{k}.json'
        if f.exists():
            try:
                old = json.loads(f.read_text(encoding='utf-8'))
            except Exception:
                old = {}
        for t in errors:
            if t in (old.get('tickers') or {}):
                od = old['dates']
                per[t] = {d: {'pe': old['tickers'][t]['pe'][i], 'pb': old['tickers'][t]['pb'][i]} for i, d in enumerate(od)}
        dates = sorted({d for t in per for d in per[t]})
        data = {t: {'pe': [per[t].get(d, {}).get('pe') for d in dates], 'pb': [per[t].get(d, {}).get('pb') for d in dates]} for t in ts if t in per}
        out = {'schema': 1, 'captured': dt.date.today().isoformat(), 'source': 'VNDirect finfo v4/ratios (P/E 51006, P/B 51012), theo ngày',
               'key': k, 'dates': dates, 'tickers': data, 'errors': errors}
        text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
        f.write_text(text, encoding='utf-8')
        (OUT / f'{k}.js').write_text('window.VALUATION_DAILY = ' + text + ';\n', encoding='utf-8')
        print(k, len(data), 'mã,', len(dates), 'ngày,', round(len(text) / 1e6, 2), 'MB')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
