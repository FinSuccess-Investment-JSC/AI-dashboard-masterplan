#!/usr/bin/env python3
"""Kiểm tra TBC có báo cáo tài chính quý mới chưa nhập vào data/hydro/tbc_quarterly.csv (chạy hằng ngày trong CI, có ý nghĩa theo quý).

Đọc danh sách BCTC trên thacba.vn, tìm kỳ mới nhất (BCTC quý, bán niên, năm), so với kỳ cuối trong CSV. Có kỳ mới thì ghi data/hydro/tbc_pending.json
để người phụ trách trích sản lượng/giá bán từ BCTC rồi nhập CSV; không tự suy số. Lỗi mạng: giữ nguyên file cũ, thoát mã 2.
"""
import csv
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
URL = 'https://thacba.vn/c3/pages-t/Bao-cao-tai-chinh-8-138.aspx'
OUT = ROOT / 'data' / 'hydro' / 'tbc_pending.json'


def fetch():
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read().decode('utf-8', 'ignore')
        except Exception as e:  # noqa: BLE001
            print('lỗi mạng:', e)
            time.sleep(2 ** i)
    return None


def main():
    html = fetch()
    if html is None:
        sys.exit(2)
    found = set()
    for t in re.findall(r'>\s*(Báo cáo tài chính[^<]{3,80})<', html):
        m = re.search(r'Quý\s*(\d)\s*năm\s*(20\d\d)', t)
        if m:
            found.add(f'{m.group(2)}Q{m.group(1)}')
            continue
        m = re.search(r'bán niên\s*năm\s*(20\d\d)', t)
        if m:
            found.add(f'{m.group(1)}Q2')
    with (ROOT / 'data' / 'hydro' / 'tbc_quarterly.csv').open(encoding='utf-8', newline='') as f:
        have = {r['period'] for r in csv.DictReader(f)}
    pending = sorted(p for p in found if p > max(have))
    OUT.write_text(json.dumps({'checked': time.strftime('%Y-%m-%d'), 'last_in_csv': max(have), 'latest_listed': max(found) if found else None, 'pending_periods': pending}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print('kỳ cuối trong CSV:', max(have), '| kỳ mới trên website:', pending or 'không có')


if __name__ == '__main__':
    main()
