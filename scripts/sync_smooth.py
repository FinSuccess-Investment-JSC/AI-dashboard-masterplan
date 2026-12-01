#!/usr/bin/env python3
"""Mượt hơn cho mọi trang ngành (02/12/2026, DASHBOARD_WORKFLOW §58).

    python scripts/sync_smooth.py

- chart-lazy.js: chép vào <Ngành>/app/, chèn ngay sau app/font-system.js (font-system.js nằm sau thẻ Chart.js).
- smooth.css/.js: chép, chèn cuối <head> (js defer).
- sector-boot.js: chép bản gốc (khung xám giữ chỗ lúc tải) vào trang dùng app/sector-boot.js; Điện dùng dien-boot.js riêng.
- Font: bỏ dòng @import Google Fonts (Inter + Newsreader) trong app/fin-success-theme.css — @import trong CSS bắt
  trình duyệt chờ file CSS rồi mới đi tải font; thay bằng preconnect + <link> Inter ngay đầu <head>. Newsreader không
  còn dùng (font-system.css đã đưa tên ngành về Inter).
Danh sách trang: SECTORS của sync_sector_assessment.py. Chạy lại được. Sau đó chạy scripts/prepare_release.py.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TPL = ROOT / 'scripts' / 'sector_package'
FONT_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
FONT_TAGS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
             '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
             f'<link rel="stylesheet" href="{FONT_URL}" data-fs-font>\n')
IMPORT = re.compile(r"@import url\('https://fonts\.googleapis\.com/css2\?family=Inter[^']*'\);\n?")
LAZY = '<script src="app/chart-lazy.js"></script>\n'
FONT_SYS = re.compile(r'<script src="app/font-system\.js[^"]*"></script>\n')


def main():
    done = []
    for folder in SECTORS:
        page = ROOT / folder / 'index.html'
        app = page.parent / 'app'
        s = page.read_bytes().decode('utf-8')
        for f in ['chart-lazy.js', 'smooth.css', 'smooth.js']:
            shutil.copyfile(TPL / f, app / f)
        if re.search(r'src="app/sector-boot\.js', s):
            shutil.copyfile(TPL / 'sector-boot.js', app / 'sector-boot.js')
        # chart-lazy ngay sau font-system.js
        s = re.sub(r'<script src="app/chart-lazy\.js[^"]*"></script>\n', '', s)
        m = FONT_SYS.search(s)
        if not m:
            raise SystemExit(f'{folder}: chưa có app/font-system.js — chạy scripts/sync_font_system.py trước')
        s = s[:m.end()] + LAZY + s[m.end():]
        # smooth.css/.js cuối <head>
        s = re.sub(r'<link rel="stylesheet" href="app/smooth\.css[^"]*">\n|<script src="app/smooth\.js[^"]*" defer></script>\n', '', s)
        i = s.index('</head>')
        s = s[:i] + '<link rel="stylesheet" href="app/smooth.css">\n<script src="app/smooth.js" defer></script>\n' + s[i:]
        # font: preconnect + link ngay sau thẻ viewport
        s = re.sub(r'<link rel="preconnect" href="https://fonts\.g[^"]*"[^>]*>\n|<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?family=Inter[^"]*" data-fs-font>\n', '', s)
        v = re.search(r'<meta name="viewport"[^>]*>\n', s)
        if not v:
            raise SystemExit(f'{folder}: không thấy thẻ viewport')
        s = s[:v.end()] + FONT_TAGS + s[v.end():]
        page.write_bytes(s.encode('utf-8'))
        theme = app / 'fin-success-theme.css'
        if theme.exists():
            t = theme.read_bytes().decode('utf-8')
            t2 = IMPORT.sub('', t)
            if t2 != t:
                theme.write_bytes(t2.encode('utf-8'))
        done.append(folder)
    print(f'Mượt hơn: {len(done)} trang')


if __name__ == '__main__':
    main()
