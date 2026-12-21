#!/usr/bin/env python3
"""Sinh bản nhẹ của dashboard ngành để trang ngành (finsuccess-sector) nhúng chart (21/12/2026).

Mỗi lần nhúng, trang ngành mở cả dashboard trong iframe: Dầu khí tải ~160 file, 15 MB nên chart hiện sau 5–10 giây.
Bản nhẹ <ngành>/embed-<tab>.html chép nguyên index.html (đã gắn ?v=) rồi bỏ các thẻ <script> mà tab đó không cần.
Danh sách bỏ ở data/embed-pages.json, do scripts/find_embed_drops.mjs tìm bằng cách thử bỏ từng file trên Chrome thật
và chỉ giữ khi mọi chart của tab vẫn vẽ như bản đầy đủ. Dữ liệu vẫn là file của dashboard gốc; index.html không đổi.
prepare_release.py gọi file này sau khi gắn phiên bản, nên bản nhẹ luôn khớp bản đầy đủ. Chạy tay: python scripts/build_embed_pages.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONF = ROOT / 'data/embed-pages.json'
TAG = re.compile(r'<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"[^>]*>\s*</script>\n?')


def build():
    conf = json.loads(CONF.read_text(encoding='utf-8'))
    out = []
    for name, c in conf['pages'].items():
        src = ROOT / c['from']
        drop = set(c['drop'])
        text = src.read_text(encoding='utf-8')
        found = {m.group(1) for m in TAG.finditer(text)}
        gone = sorted(drop - found)
        if gone:  # file đã bị đổi tên/bỏ khỏi index.html: không sao, chỉ báo để chạy lại find_embed_drops
            print(f'{name}: {len(gone)} file trong danh sách bỏ không còn trong {c["from"]}: {", ".join(gone[:5])}')
        text = TAG.sub(lambda m: '' if m.group(1) in drop else m.group(0), text)
        text = text.replace('<head>', '<head>\n<meta name="robots" content="noindex"><!-- Bản nhẹ để nhúng chart tab ' + c['tab'] + ', sinh từ ' + Path(c['from']).name + ' bởi scripts/build_embed_pages.py; không sửa tay -->', 1)
        (ROOT / name).write_text(text, encoding='utf-8', newline='\n')
        out.append(name)
    return out


if __name__ == '__main__':
    print('Đã sinh:', ', '.join(build()))
