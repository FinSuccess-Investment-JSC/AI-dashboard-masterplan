#!/usr/bin/env python3
"""Lấy khuyến nghị của CTCK từ API công khai của VNDirect (03/12/2026) cho tab "Định giá · Consensus" của các ngành.

    python scripts/fetch_vnd_recommendations.py            # mọi mã của các ngành trong build_sector_consensus.SECTORS
    python scripts/fetch_vnd_recommendations.py HPG MWG    # chỉ mã chỉ định (gộp vào file đã có)

API: https://api-finfo.vndirect.com.vn/v4/recommendations?q=code:<MÃ>~reportDate:gte:<ngày>  (không cần đăng nhập).
Mỗi dòng: CTCK (firm), khuyến nghị (BUY/HOLD/SELL), ngày báo cáo, giá lúc báo cáo, giá mục tiêu (nghìn đồng).
Không có dự phóng LNST, nên các ngành dùng nguồn này không có chart P/E forward và LNST dự phóng.
Ghi data/raw/vnd/recommendations.json (nguyên văn từng dòng, theo mã); lỗi từng mã được ghi lại, không chặn các mã khác.
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data' / 'raw' / 'vnd' / 'recommendations.json'
URL = 'https://api-finfo.vndirect.com.vn/v4/recommendations'
LOOKBACK_DAYS = 200  # dài hơn cửa sổ 180 ngày của bộ dựng, để có dư


def tickers_of_sectors():
    import build_sector_consensus as b
    out = set()
    for fin_name, _ in b.SECTORS.values():
        fin = json.loads((ROOT / 'data' / f'{fin_name}.json').read_text(encoding='utf-8'))
        if fin_name.endswith('-data'):
            fin = fin['fin']
        out |= {c['ticker'] for c in fin['companies']}
    return sorted(out)


def fetch(code, since):
    q = urllib.parse.urlencode({'q': f'code:{code}~reportDate:gte:{since}', 'sort': 'reportDate:desc', 'size': 300})
    req = urllib.request.Request(f'{URL}?{q}', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.load(r)['data']


def main():
    codes = sys.argv[1:] or tickers_of_sectors()
    since = (date.today() - timedelta(days=LOOKBACK_DAYS)).isoformat()
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    tickers = dict(old.get('tickers') or {})
    errors = {}
    for i, code in enumerate(codes, 1):
        for attempt in range(3):
            try:
                tickers[code] = fetch(code, since)
                errors.pop(code, None)
                break
            except Exception as exc:  # noqa: BLE001 - ghi lại và thử mã khác
                errors[code] = str(exc)[:120]
                time.sleep(1.5)
        time.sleep(0.25)
        if i % 25 == 0:
            print(f'{i}/{len(codes)}', flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {'source': 'VNDirect finfo v4/recommendations', 'url': URL, 'fetched_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
               'since': since, 'unit_note': 'targetPrice, reportPrice: nghìn đồng', 'tickers': dict(sorted(tickers.items())), 'errors': {k: v for k, v in errors.items() if k in codes}}
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    n = sum(len(v) for k, v in tickers.items() if k in codes)
    print(f'{len(codes)} mã, {n} khuyến nghị, {sum(1 for k in codes if tickers.get(k))} mã có khuyến nghị, {len(payload["errors"])} lỗi')


if __name__ == '__main__':
    main()
