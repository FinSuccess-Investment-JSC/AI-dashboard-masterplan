#!/usr/bin/env python3
"""Gắn giao diện tối chuẩn Stock (14/12/2026, spec DARK_MODE.md) vào mọi trang ngành và Trang tổng.

    python -X utf8 scripts/sync_dark_theme.py

- Chép scripts/sector_package/dark-theme.css/.js vào <Ngành>/app/ và assets/ (Trang tổng).
- Chèn <link> CSS làm phần tử CUỐI <head> (thắng mọi luật tối cũ) và <script defer> ngay sau đó; chạy lại được,
  nếu thẻ đã có nhưng không còn ở cuối <head> thì dời xuống cuối.
- Danh sách trang dùng SECTORS của sync_sector_assessment.py. KHÔNG chạm Bank, Bảo hiểm, Chứng khoán (trang nhúng iframe).
Sau đó chạy scripts/prepare_release.py để đổi ?v=.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sync_sector_assessment import SECTORS  # noqa: E402

TPL = ROOT / 'scripts' / 'sector_package'
FILES = ['dark-theme.css', 'dark-theme.js']
OLD = re.compile(r'(?:<!-- Giao diện tối[^\n]*-->\n)?(?:<link rel="stylesheet" href="(?:app|assets)/dark-theme\.css[^"]*">\n?|<script src="(?:app|assets)/dark-theme\.js[^"]*"[^>]*></script>\n?)')
SKIP = {'Bank', 'Bao-hiem', 'Chung-khoan'}


def tags(prefix):
    return (f'<link rel="stylesheet" href="{prefix}/dark-theme.css">\n'
            f'<script src="{prefix}/dark-theme.js" defer></script>\n')


def patch(page, prefix):
    s = page.read_bytes().decode('utf-8')
    i = s.index('</head>')
    head = s[:i]
    last = head.rstrip()
    if re.search(r'<script src="%s/dark-theme\.js[^"]*" defer></script>$' % prefix, last) and \
            re.search(r'<link rel="stylesheet" href="%s/dark-theme\.css[^"]*">\s*<script src="%s/dark-theme\.js' % (prefix, prefix), last):
        return False
    head = OLD.sub('', head)
    if not head.endswith('\n'):
        head += '\n'
    page.write_bytes((head + tags(prefix) + s[i:]).encode('utf-8'))
    return True


def main():
    done, moved = [], []
    targets = [(ROOT / 'index.html', 'assets', ROOT / 'assets')]
    for folder in SECTORS:
        if folder in SKIP:
            continue
        page = ROOT / folder / 'index.html'
        if 'fs-embed' in page.read_text(encoding='utf-8') and 'bank-dashboard' in page.read_text(encoding='utf-8'):
            raise SystemExit(f'{folder}: trang nhúng iframe — bỏ khỏi danh sách')
        targets.append((page, 'app', ROOT / folder / 'app'))
    for page, prefix, dest in targets:
        dest.mkdir(exist_ok=True)
        for f in FILES:
            shutil.copyfile(TPL / f, dest / f)
        if patch(page, prefix):
            moved.append(page.parent.name or 'root')
        done.append(page.parent.name or 'root')
    print(f'Giao diện tối: {len(done)} trang · sửa thẻ {len(moved)}')


if __name__ == '__main__':
    main()
