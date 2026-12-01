#!/usr/bin/env python3
"""Gắn bố cục gọn (01/12/2026, học bố cục DNL IQ; làm thử ở Điện PR #193) vào mọi trang ngành.

    python scripts/sync_compact_layout.py

- Chép bản gốc scripts/sector_package/compact-layout.js/.css vào <Ngành>/app/.
- Chèn cuối <head> (sau thẻ Đánh giá ngành nếu có) thẻ CSS + <script defer>; trang đã có thì chỉ chép lại file.
- Danh sách trang dùng chung SECTORS của sync_sector_assessment.py (bỏ Ngân hàng, Bảo hiểm, Chứng khoán: trang nhúng iframe).
Sau đó chạy scripts/prepare_release.py.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TPL = ROOT / 'scripts' / 'sector_package'
FILES = ['compact-layout.js', 'compact-layout.css']
# Trang dùng chung bộ BCTC với ngành khác: chỉ tính nhóm doanh nghiệp của trang (khóa group trong <X>_FIN.companies).
GROUPS = {'Xay-dung': 'civil,infra,bot', 'Vat-lieu-xay-dung': 'materials'}
TAG = ('<!-- Bố cục gọn (01/12/2026): dải nhận diện ngành, tab con + số kỳ chung, lưới chart 2 cột -->\n'
       '<link rel="stylesheet" href="app/compact-layout.css">\n'
       '<script src="app/compact-layout.js" defer></script>\n')


def main():
    done, added = [], []
    for folder in SECTORS:
        page = ROOT / folder / 'index.html'
        s = page.read_bytes().decode('utf-8')
        if 'fs-embed' in s or 'bank-dashboard' in s:
            raise SystemExit(f'{folder}: trang nhúng dashboard ngoài — bỏ khỏi danh sách')
        app = page.parent / 'app'
        app.mkdir(exist_ok=True)
        for f in FILES:
            shutil.copyfile(TPL / f, app / f)
        attrs = f' data-groups="{GROUPS[folder]}"' if folder in GROUPS else ''
        if 'app/compact-layout.js' not in s:
            i = s.index('</head>')
            s = s[:i] + TAG.format(attrs=attrs) + s[i:]
            added.append(folder)
        else:
            s = re.sub(r'<script src="app/compact-layout\.js([^"]*)"[^>]*></script>',
                       lambda m: f'<script src="app/compact-layout.js{m.group(1)}"{attrs} defer></script>', s)
        page.write_bytes(s.encode('utf-8'))
        done.append(folder)
    print(f'Bố cục gọn: {len(done)} trang · gắn mới {len(added)} ({", ".join(added) or "—"})')


if __name__ == '__main__':
    main()
