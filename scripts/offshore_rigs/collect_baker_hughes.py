#!/usr/bin/env python3
"""Collector Baker Hughes International Rig Count (tháng, theo quốc gia, tách land/offshore).

Trạng thái 08/12/2026: rigcount.bakerhughes.com và bakerhughesrigcount.gcs-web.com đều trả HTTP 403 (Akamai) cho request
tự động; không lách chặn. Collector:
  (1) probe trang để ghi trạng thái;
  (2) nếu trang mở được: tìm link file "Worldwide Rig Count"/"International" (xlsx/xlsb) và tải về raw/baker_hughes/;
  (3) nhận file do người dùng tải bằng trình duyệt và đặt vào data/offshore-rigs/raw/baker_hughes/inbox/
      (giữ nguyên tên file gốc) — lưu sha256 + ngày nhận vào raw/baker_hughes/files.json.
Parser bảng offshore theo quốc gia CHƯA viết: chưa có file mẫu để kiểm cấu trúc, không đoán cột. Khi có file đầu tiên,
viết parse_file() theo đúng cấu trúc sheet và đối chiếu vài ô với trang công bố.
Số Baker Hughes là số giàn đang khoan (activity), không thay cho tỷ lệ sử dụng giàn.

    python scripts/offshore_rigs/collect_baker_hughes.py [--no-probe]
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import RAW, log, now_iso, read_json, setup_logging, sha256, write_json  # noqa: E402
from manual_sources import load_manual, manual_dir, probe  # noqa: E402

PROVIDER = 'Baker Hughes (International Rig Count)'
URLS = ['https://rigcount.bakerhughes.com/intl-rig-count', 'https://bakerhughesrigcount.gcs-web.com/intl-rig-count']
INBOX = RAW / 'baker_hughes' / 'inbox'
FILES = RAW / 'baker_hughes' / 'files.json'


def register_inbox() -> list[dict]:
    INBOX.mkdir(parents=True, exist_ok=True)
    reg = read_json(FILES, {'files': []})
    known = {f['sha256'] for f in reg['files']}
    for p in sorted(INBOX.iterdir()):
        if p.suffix.lower() not in ('.xlsx', '.xlsb', '.xls', '.csv'):
            continue
        h = sha256(p.read_bytes())
        if h not in known:
            reg['files'].append({'name': p.name, 'sha256': h, 'received_at': now_iso(), 'parsed': False})
            log.info('Baker Hughes: nhận file %s (chưa có parser, chờ kiểm cấu trúc)', p.name)
    write_json(FILES, reg)
    return reg['files']


def collect(do_probe: bool = True) -> dict:
    manual_dir('baker_hughes')
    st = {'provider': PROVIDER, 'urls': {}}
    if do_probe:
        for u, res in probe(URLS).items():
            text = res.pop('_text')
            st['urls'][u] = res
            if text:
                links = sorted(set(re.findall(r'href="([^"]+(?:static-files|\.xlsx?|\.xlsb)[^"]*)"', text)))
                st['urls'][u]['file_links'] = links[:20]
    st['ok'] = any(v.get('ok') for v in st['urls'].values())
    st['inbox_files'] = register_inbox()
    return st


def parse() -> tuple[list[dict], list[dict]]:
    o, r = load_manual('baker_hughes')
    for f in read_json(FILES, {'files': []})['files']:
        if not f.get('parsed'):
            r.append({'file': f['name'], 'issue': 'file Baker Hughes chưa có parser — cần kiểm cấu trúc sheet rồi viết parse_file()'})
    return o, r


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-probe', action='store_true')
    a = ap.parse_args()
    setup_logging()
    st = collect(not a.no_probe)
    o, r = parse()
    log.info('Baker Hughes: %s · %d file trong inbox · %d observation nhập tay', 'truy cập được' if st['ok'] else 'KHÔNG truy cập được', len(st['inbox_files']), len(o))
    return 0


if __name__ == '__main__':
    sys.exit(main())
