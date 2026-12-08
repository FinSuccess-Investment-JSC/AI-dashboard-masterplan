#!/usr/bin/env python3
"""Collector S&P Global Commodity Insights — Petrodata Weekly Offshore Rig Count (tuần, theo khu vực).

Trạng thái 08/12/2026: trang trả HTTP 403 (Akamai "Access Denied") cho request tự động từ máy VN; không lách chặn.
Collector chỉ: (1) probe trang để ghi trạng thái; (2) nếu trang mở được và có bảng HTML khu vực thì lưu raw;
(3) nạp observation nhập tay có trích dẫn ở data/offshore-rigs/raw/sp_global/manual/*.json (ví dụ khi analyst mở trang bằng trình duyệt).
Bảng Petrodata gộp jack-up + semi + drillship → rig_type = ALL_OFFSHORE; chỉ gắn JACKUP khi nguồn ghi rõ.

    python scripts/offshore_rigs/collect_sp_global.py [--no-probe]
"""
from __future__ import annotations

import argparse
import html as htmllib
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import RAW, log, now_iso, setup_logging, sha256, write_json  # noqa: E402
from manual_sources import load_manual, manual_dir, probe  # noqa: E402

PROVIDER = 'S&P Global Commodity Insights (Petrodata)'
URL = 'https://www.spglobal.com/energy/en/products-solutions/upstream-midstream-oil-gas/petrodata-weekly-offshore-rig-count'
PRIORITY_REGIONS = ['Southeast Asia', 'Middle East', 'Worldwide', 'West Africa', 'NW Europe', 'South America', 'US GOM']


def extract_tables(page: str) -> list[list[list[str]]]:
    out = []
    for tb in re.findall(r'<table.*?</table>', page, flags=re.S):
        rows = [[re.sub(r'\s+', ' ', htmllib.unescape(re.sub(r'<[^>]+>', '', c))).strip() for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', r, flags=re.S)]
                for r in re.findall(r'<tr.*?</tr>', tb, flags=re.S)]
        if any('Southeast' in ' '.join(r) or 'Middle East' in ' '.join(r) for r in rows):
            out.append(rows)
    return out


def collect(do_probe: bool = True) -> dict:
    manual_dir('sp_global')
    st = {'provider': PROVIDER, 'url': URL}
    if do_probe:
        res = probe([URL])[URL]
        text = res.pop('_text')
        st.update(res)
        if text:
            tables = extract_tables(text)
            if tables:
                write_json(RAW / 'sp_global' / f'weekly_{now_iso()[:10]}.json', {'url': URL, 'retrieved_at': now_iso(), 'page_sha256': sha256(text), 'tables': tables})
                st['tables'] = len(tables)
                log.warning('S&P: trang mở được và có %d bảng khu vực — cần viết parser theo cấu trúc thực tế trước khi đưa vào chuỗi', len(tables))
            else:
                st['note'] = 'trang mở được nhưng không có bảng HTML khu vực (có thể dựng bằng JS)'
    return st


def parse() -> tuple[list[dict], list[dict]]:
    # Chưa có raw tự động hợp lệ: chỉ dữ liệu nhập tay có trích dẫn.
    return load_manual('sp_global')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-probe', action='store_true')
    a = ap.parse_args()
    setup_logging()
    st = collect(not a.no_probe)
    o, r = parse()
    log.info('S&P: %s · %d observation nhập tay · %d ghi chú', 'truy cập được' if st.get('ok') else 'KHÔNG truy cập được', len(o), len(r))
    return 0


if __name__ == '__main__':
    sys.exit(main())
