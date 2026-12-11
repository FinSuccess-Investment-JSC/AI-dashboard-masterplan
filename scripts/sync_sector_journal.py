#!/usr/bin/env python3
"""Nhật ký chuyên viên ngành (11/12/2026): chép assets/sector-journal.js vào <Ngành>/app/ và nạp nó cuối <body>
mọi trang ngành có thanh tab lớn (nav.majortabs). Chạy lại được; --check chỉ kiểm. Sau đó chạy scripts/prepare_release.py.
"""
import hashlib, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets' / 'sector-journal.js'
TAG = re.compile(r'<script src="app/sector-journal\.js[^"]*"></script>\n?')

def main(check=False):
    ver = hashlib.sha1(SRC.read_bytes()).hexdigest()[:12]
    bad = []
    for page in sorted(ROOT.glob('*/index.html')):
        s = page.read_text(encoding='utf-8')
        if not re.search(r'<nav class="majortabs[ "]', s) or not (page.parent / 'app').is_dir():
            continue
        dst = page.parent / 'app' / 'sector-journal.js'
        tag = f'<script src="app/sector-journal.js?v={ver}"></script>\n'
        new = TAG.sub('', s)
        i = new.rfind('</body>')
        new = new[:i] + tag + new[i:]
        if check:
            if new != s or not dst.exists() or dst.read_bytes() != SRC.read_bytes(): bad.append(page.parent.name)
            continue
        shutil.copyfile(SRC, dst)
        if new != s: page.write_text(new, encoding='utf-8')
        print('✓', page.parent.name)
    if check and bad:
        print('Thiếu/lệch sector-journal.js:', ', '.join(bad)); sys.exit(1)

if __name__ == '__main__':
    main('--check' in sys.argv)
