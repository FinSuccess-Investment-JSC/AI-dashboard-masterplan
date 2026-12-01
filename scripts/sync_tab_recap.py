#!/usr/bin/env python3
"""Dải tóm tắt đầu mỗi tab con cho 26 trang ngành (02/12/2026, DASHBOARD_WORKFLOW §61).

    python scripts/sync_tab_recap.py

Chép scripts/sector_package/tab-recap.js/.css vào <Ngành>/app/, chèn CSS + <script defer> cuối <head>.
Danh sách trang: SECTORS của sync_sector_assessment.py (không có Ngân hàng, Bảo hiểm, Chứng khoán — đã có ô số riêng).
Chạy lại được. Sau đó chạy scripts/prepare_release.py.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TAGS = '<link rel="stylesheet" href="app/tab-recap.css">\n<script src="app/tab-recap.js" defer></script>\n'


def main():
    for folder in SECTORS:
        page = ROOT / folder / 'index.html'
        for f in ['tab-recap.js', 'tab-recap.css']:
            shutil.copyfile(ROOT / 'scripts' / 'sector_package' / f, page.parent / 'app' / f)
        s = page.read_bytes().decode('utf-8')
        s = re.sub(r'<link rel="stylesheet" href="app/tab-recap\.css[^"]*">\n|<script src="app/tab-recap\.js[^"]*" defer></script>\n', '', s)
        i = s.index('</head>')
        page.write_bytes((s[:i] + TAGS + s[i:]).encode('utf-8'))
    print(f'Tóm tắt tab: {len(SECTORS)} trang')


if __name__ == '__main__':
    main()
