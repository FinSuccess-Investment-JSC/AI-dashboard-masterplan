#!/usr/bin/env python
"""Chép bản gốc assets/{cycle-link.js, sector-cycle.js, sector-cycle-core.js, sector-cycle.css} sang mọi gói <Trang>/app/ có sector-cycle.js,
và assets/cycle-link.js sang Dien/app/ (Điện dùng Dien/app/power-cycle.js, là bản gốc, không chép đè).

KHÔNG sửa <Trang>/index.html: cycle-link.js được sector-cycle.js / power-cycle.js nạp động từ cùng thư mục app/ với cùng ?v=. Sau khi chép chạy scripts/prepare_release.py để cập nhật ?v=.
Dùng: python -X utf8 scripts/sync_cycle_link.py [--check]   (idempotent; --check: chỉ liệt kê gói lệch, thoát 1 nếu có)"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
PKG_FILES = ['cycle-link.js', 'sector-cycle.js', 'sector-cycle-core.js', 'sector-cycle.css']


def targets():
    for app in sorted(ROOT.glob('*/app')):
        if (app / 'sector-cycle.js').exists():
            yield app, PKG_FILES
    if (ROOT / 'Dien' / 'app' / 'power-cycle.js').exists():
        yield ROOT / 'Dien' / 'app', ['cycle-link.js']


def main(argv):
    check = '--check' in argv
    n_pkg = n_copy = 0
    for app, files in targets():
        n_pkg += 1
        for f in files:
            src, dst = ASSETS / f, app / f
            if not dst.exists() or dst.read_bytes() != src.read_bytes():
                n_copy += 1
                print(('lệch ' if check else 'chép ') + str(dst.relative_to(ROOT)))
                if not check:
                    shutil.copyfile(src, dst)
    print(f'{n_pkg} gói, {n_copy} file {"lệch" if check else "đã chép"}')
    return 1 if (check and n_copy) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
