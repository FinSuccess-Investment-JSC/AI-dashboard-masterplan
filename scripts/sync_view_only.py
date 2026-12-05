#!/usr/bin/env python3
"""Chế độ chỉ xem cho website tổng (fisc.vn, ?fisc_mode=view): chép assets/view-only.js và nạp nó đầu tiên trong <head> mọi trang.

    python scripts/sync_view_only.py            # chép + chèn thẻ + đánh ?v=
    python scripts/sync_view_only.py --check    # chỉ kiểm, trang nào thiếu/lệch thì thoát mã 1

- Nguồn duy nhất: assets/view-only.js (sửa ở đây rồi chạy lại script).
- Trang nạp app/site-navigation.js (gói ngành): chép vào <Ngành>/app/view-only.js, thẻ trỏ app/view-only.js.
- Trang còn nạp ../assets/ hoặc assets/site-navigation.js (Trang tổng, 404, Bảo hiểm, Chứng khoán…): trỏ thẳng assets/.
- Thẻ đặt ngay sau <meta charset>, trước mọi <script> khác, nạp đồng bộ: listener pha capture của nó phải đăng ký trước mọi module.
Chạy lại được. Ngành mới (make_sector_package.py hoặc trang mới) phải chạy lại script này. Sau đó chạy scripts/prepare_release.py.
"""
import hashlib
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'assets' / 'view-only.js'
SKIP = {'duong'}  # trang chuyển hướng sang Sugar/
NAV = re.compile(r'<script src="((?:\.\./)?(?:app|assets)/)site-navigation\.js[^"]*"[^>]*></script>')
TAG = re.compile(r'<script src="[^"]*view-only\.js(?:\?v=[0-9a-f]+)?"></script>\n?')
CHARSET = re.compile(r'<meta charset="[^"]*"\s*/?>[ \t]*\n?', re.I)
FIRST_SCRIPT = re.compile(r'<script\b[^>]*>')


def pages():
    out = [ROOT / 'index.html', ROOT / '404.html']
    out += sorted(p for p in ROOT.glob('*/*.html') if p.parent.name not in SKIP and p.parent.name not in {'tests', 'AI_WORKSPACE'})
    return [p for p in out if p.is_file()]


def build(page, s, version):
    m = NAV.search(s)
    if not m:
        return None, None
    prefix = m.group(1)                          # app/  ../assets/  assets/
    s = TAG.sub('', s)
    tag = f'<script src="{prefix}view-only.js?v={version}"></script>\n'
    c = CHARSET.search(s)
    if not c:
        raise SystemExit(f'{page.relative_to(ROOT)}: không thấy <meta charset>')
    end = c.end()                                # CHARSET đã nuốt xuống dòng nếu có; thẻ luôn nằm trên dòng riêng
    s = s[:end] + ('' if s[end - 1] == '\n' else '\n') + tag + s[end:]
    return s, prefix


def main():
    check = '--check' in sys.argv[1:]
    code = SRC.read_bytes()
    version = hashlib.sha256(code).hexdigest()[:12]
    done, bad = [], []
    for page in pages():
        s = page.read_bytes().decode('utf-8')
        new, prefix = build(page, s, version)
        if new is None:
            continue
        if '\r' in new:
            raise SystemExit(f'{page}: CRLF, đổi sang LF trước')
        target = (page.parent / prefix).resolve() / 'view-only.js'
        first = FIRST_SCRIPT.search(new)
        assert first and 'view-only.js' in first.group(0), page
        name = page.relative_to(ROOT).as_posix()
        if check:
            if new != s or not target.is_file() or target.read_bytes() != code:
                bad.append(name)
            continue
        if target != SRC:
            shutil.copyfile(SRC, target)
        if new != s:
            page.write_bytes(new.encode('utf-8'))
        done.append(f'{name} → {prefix}')
    if check:
        if bad:
            raise SystemExit('Thiếu hoặc lệch view-only.js, chạy python scripts/sync_view_only.py: ' + ', '.join(bad))
        print('view-only.js: mọi trang đã nạp đúng bản', version)
        return
    print(len(done), 'trang:', ', '.join(done))


if __name__ == '__main__':
    main()
