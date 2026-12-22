#!/usr/bin/env python3
"""Tải kết quả đấu giá Global Dairy Trade (GDT) về data/dairy/trend/gdt.json, rồi chạy build_dairy_trend.py để ra data/dairy-trend.js.

  python scripts/fetch_gdt.py

Nguồn: JSON công khai mà trang globaldairytrade.info tự đọc (S3, không cần đăng nhập):
  results/latest.json                                       → GUID phiên mới nhất
  results/<GUID>/price_indices_ten_years.json               → chỉ số giá GDT từng phiên, 10 năm
  results/<GUID>/product_group_winning_prices_5_years_WMP.json (và _SMP) → giá bình quân thắng thầu USD/tấn, 5 năm
Phiên 2 tuần một lần (thứ Ba). Lỗi mạng hay cấu trúc đổi thì dừng, giữ file cũ. Có thể đưa vào lịch CI (ci_public_feeds.sh)."""
import datetime as dt, json, sys
import requests
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/dairy/trend/gdt.json'
BASE = 'https://s3.amazonaws.com/www-production.globaldairytrade.info/results'
SITE = 'https://www.globaldairytrade.info/en/product-results/'


def get(url):
    r = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'}, timeout=60); r.raise_for_status()
    return r.json()


def day(s):
    s = s.strip()
    for f in ('%Y-%m-%dT%H:%M:%SZ', '%B %d, %Y %H:%M:%S'):
        try:
            return dt.datetime.strptime(s, f).date().isoformat()
        except ValueError:
            pass
    raise ValueError('ngày lạ: ' + s)


def main():
    guid = get(f'{BASE}/latest.json')['latestEvent']
    today = dt.date.today().isoformat()
    idx = get(f'{BASE}/{guid}/price_indices_ten_years.json')['PriceIndicesTenYears']['Events']['EventDetails']
    series = [{'key': 'gdt_index', 'title': 'Chỉ số giá Global Dairy Trade', 'unit': 'điểm, từng phiên đấu giá', 'scope': 'Chỉ số giá bình quân mọi sản phẩm tại phiên đấu giá GDT (2 tuần một phiên), 10 năm gần nhất',
               'source_name': 'Global Dairy Trade', 'source_url': SITE, 'data_url': f'{BASE}/{guid}/price_indices_ten_years.json', 'last_verified': today,
               'observations': [{'period': day(e['EventDate']), 'value': float(e['PriceIndex'])} for e in idx]}]
    for code, name in (('WMP', 'sữa bột nguyên kem (WMP)'), ('SMP', 'sữa bột gầy (SMP)')):
        ev = get(f'{BASE}/{guid}/product_group_winning_prices_5_years_{code}.json')['ProductGroup']['Events']['Event']
        series.append({'key': 'gdt_' + code.lower(), 'title': 'Giá đấu giá GDT ' + name, 'unit': 'USD/tấn, giá bình quân thắng thầu từng phiên', 'scope': f'Giá bình quân thắng thầu nhóm {code} tại phiên GDT, 5 năm gần nhất',
                       'source_name': 'Global Dairy Trade', 'source_url': SITE, 'data_url': f'{BASE}/{guid}/product_group_winning_prices_5_years_{code}.json', 'last_verified': today,
                       'observations': [{'period': day(e['EventDate']), 'value': float(e['AveragePublishedPrice'])} for e in ev if e.get('AveragePublishedPrice')]})
    for s in series:
        if len(s['observations']) < 20:
            print('fetch_gdt: quá ít phiên cho', s['key']); return 1
    OUT.write_text(json.dumps({'note': f'Sinh bởi scripts/fetch_gdt.py từ JSON công khai của GDT, phiên mới nhất {guid}; không sửa tay.', 'series': series}, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    print('fetch_gdt:', ', '.join(f"{s['key']} {len(s['observations'])} phiên đến {s['observations'][-1]['period']}" for s in series))
    return 0


if __name__ == '__main__':
    sys.exit(main())
