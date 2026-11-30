#!/usr/bin/env python3
"""Chép khung chuẩn Điện dùng chung vào mọi dashboard ngành và nạp cuối <head>.

    python scripts/sync_sector_frame.py

- scripts/sector_package/sector-frame.css  → <Ngành>/app/sector-frame.css  (DASHBOARD_WORKFLOW.md §42, 28/11/2026)
- scripts/sector_package/sector-overview.js → <Ngành>/app/sector-overview.js (§42.2, 30/11/2026: Tổng quan ngành đúng hai thẻ
  00 Bản đồ ngành · 01 Triển vọng; thẻ phụ dồn vào Bản đồ ngành thành section). Ngành có <Ngành>/app/outlook-config.js
  (ba biến Triển vọng khi engine ngành chưa có) thì nạp file đó ngay trước sector-overview.js.
Không áp cho Ngân hàng, Chứng khoán, Bảo hiểm (tổ chức riêng) và các trang chuyển hướng.
Chạy lại được: trang đã có thẻ thì chỉ chép lại file và cập nhật ?v=.
"""
import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / 'scripts' / 'sector_package'
SRC = PKG / 'sector-frame.css'
JS = PKG / 'sector-overview.js'
SKIP = {'Bank', 'Chung-khoan', 'Bao-hiem', 'duong', 'Dau-tu-cong', 'Thuy-san', 'Masterplan', 'Nong-nghiep'}
LINK = re.compile(r'<link rel="stylesheet" href="app/sector-frame\.css(\?v=[0-9a-f]+)?">\n?')
SCRIPTS = re.compile(r'<script src="app/(sector-overview|outlook-config)\.js(\?v=[0-9a-f]+)?" defer></script>\n?')


def ver(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()[:12]


def main():
    import sys
    SKIP.update(a[7:] for a in sys.argv[1:] if a.startswith('--skip='))  # --skip=O-to-xe-may: trang đang có phiên khác sửa
    tag = f'<link rel="stylesheet" href="app/sector-frame.css?v={ver(SRC)}">\n'
    done = []
    for page in sorted(ROOT.glob('*/index.html')):
        d = page.parent
        if d.name in SKIP or not (d / 'app').is_dir():
            continue
        shutil.copyfile(SRC, d / 'app' / 'sector-frame.css')
        shutil.copyfile(JS, d / 'app' / 'sector-overview.js')
        cfg = d / 'app' / 'outlook-config.js'
        js = (f'<script src="app/outlook-config.js?v={ver(cfg)}" defer></script>\n' if cfg.exists() else '') + \
             f'<script src="app/sector-overview.js?v={ver(JS)}" defer></script>\n'
        s = page.read_bytes().decode('utf-8')
        s2 = SCRIPTS.sub('', LINK.sub('', s)).replace('</head>', tag + js + '</head>', 1)
        if s2 != s:
            page.write_bytes(s2.encode('utf-8'))
        done.append(d.name)
    print('sector-frame.css, sector-overview.js ->', ', '.join(done))


if __name__ == '__main__':
    main()
