#!/usr/bin/env python3
"""Ghi tài liệu PDF đã tải vào data/raw/stone-sand/manifest_central.json (url, sha256, số trang, bytes, lớp chữ).

    python -I scripts/stone_sand_central_manifest.py --list <tsv: key<TAB>url<TAB>đường_dẫn_pdf[<TAB>ghi chú]>
PDF không commit (để ngoài repo); manifest giữ dấu vết để tải lại/kiểm tra đổi bản.
"""
import argparse
import os
import sys
from pathlib import Path

import pypdfium2 as pdfium

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stone_sand_central_common import load_manifest, save_manifest, sha256, today  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--list', required=True)
    a = ap.parse_args()
    m = load_manifest()
    for line in open(a.list, encoding='utf-8'):
        parts = line.rstrip('\n').split('\t')
        if len(parts) < 3:
            continue
        key, url, path = parts[:3]
        note = parts[3] if len(parts) > 3 else ''
        d = {'url': url, 'published_at': '', 'retrieved_at': today(), 'note': note}
        if not os.path.exists(path):
            d.update(status='download_failed')
        else:
            try:
                pdf = pdfium.PdfDocument(path)
                n = len(pdf)
                txt = sum(len(pdf[i].get_textpage().get_text_range()) for i in range(min(n, 5)))
                d.update(status='ok', pages=n, text_layer='yes' if txt > 500 else 'no/scan')
            except Exception as e:  # noqa: BLE001
                d.update(status=f'unreadable: {e.__class__.__name__}')
            d.update(sha256=sha256(path), bytes=os.path.getsize(path))
        m['docs'][key] = d
    save_manifest(m)
    print(len(m['docs']), 'tài liệu trong manifest')


if __name__ == '__main__':
    main()
