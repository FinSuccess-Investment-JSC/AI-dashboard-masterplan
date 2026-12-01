#!/usr/bin/env python3
"""Nhãn nguồn WiData cho dữ liệu lấy qua API VNDirect (02/12/2026, DASHBOARD_WORKFLOW §59).

    python scripts/sync_source_label.py

Chép scripts/sector_package/source-label.js vào <Ngành>/app/ và chèn <script defer> cuối <head> của 26 trang
(SECTORS của sync_sector_assessment.py). Chạy lại được. Sau đó chạy scripts/prepare_release.py.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TAG = '<script src="app/source-label.js" defer></script>\n'


def main():
    for folder in SECTORS:
        page = ROOT / folder / 'index.html'
        shutil.copyfile(ROOT / 'scripts' / 'sector_package' / 'source-label.js', page.parent / 'app' / 'source-label.js')
        s = page.read_bytes().decode('utf-8')
        s = re.sub(r'<script src="app/source-label\.js[^"]*" defer></script>\n', '', s)
        i = s.index('</head>')
        page.write_bytes((s[:i] + TAG + s[i:]).encode('utf-8'))
    print(f'Nhãn nguồn WiData: {len(SECTORS)} trang')


if __name__ == '__main__':
    main()
