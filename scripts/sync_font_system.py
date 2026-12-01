#!/usr/bin/env python3
"""Đồng bộ font mọi trang ngành (01/12/2026): giữ Inter, bỏ serif ở tên ngành, chart Chart.js dùng Inter.

    python scripts/sync_font_system.py

- Chép scripts/sector_package/font-system.css/.js vào <Ngành>/app/.
- font-system.js chèn ngay sau thẻ Chart.js (phải chạy trước khi chart được tạo); CSS chèn cuối <head>.
- Danh sách trang dùng SECTORS của sync_sector_assessment.py. Chạy lại được. Sau đó chạy scripts/prepare_release.py.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TPL = ROOT / 'scripts' / 'sector_package'
FILES = ['font-system.css', 'font-system.js']
CHART = re.compile(r'<script src="https://cdnjs\.cloudflare\.com/ajax/libs/Chart\.js/[^"]+"></script>\n?')
OLD = re.compile(r'<script src="app/font-system\.js[^"]*"></script>\n|<link rel="stylesheet" href="app/font-system\.css[^"]*">\n')


def main():
    done = []
    for folder in SECTORS:
        page = ROOT / folder / 'index.html'
        s = page.read_bytes().decode('utf-8')
        m = CHART.search(s)
        if not m:
            raise SystemExit(f'{folder}: không thấy thẻ Chart.js')
        for f in FILES:
            shutil.copyfile(TPL / f, page.parent / 'app' / f)
        s = OLD.sub('', s)
        m = CHART.search(s)
        end = m.end() if s[m.end() - 1] == '\n' else m.end()
        s = s[:end] + ('' if s[end - 1] == '\n' else '\n') + '<script src="app/font-system.js"></script>\n' + s[end:]
        i = s.index('</head>')
        s = s[:i] + '<link rel="stylesheet" href="app/font-system.css">\n' + s[i:]
        page.write_bytes(s.encode('utf-8'))
        done.append(folder)
    print(f'Font hệ thống: {len(done)} trang')


if __name__ == '__main__':
    main()
