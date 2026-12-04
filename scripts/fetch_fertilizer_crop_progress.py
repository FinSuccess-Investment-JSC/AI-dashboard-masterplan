#!/usr/bin/env python3
"""Tiến độ gieo cấy và thu hoạch lúa từ biểu "Sản xuất nông nghiệp đến ngày D tháng M năm Y" trong các workbook số liệu
kinh tế – xã hội hằng tháng của Cục Thống kê (cùng nguồn scripts/fetch_nso.py, thư mục cache ../nso-cache).
Mỗi workbook cho một mốc (ngày cắt) với hai số: kỳ này và cùng kỳ năm trước (nghìn ha, lũy kế từ đầu vụ).
Ghi data/raw/public/fertilizer-crop-progress.json. Không nội suy giữa các mốc; mốc công bố tháng không phải số liệu tuần.

  python scripts/fetch_fertilizer_crop_progress.py [--cache DIR]
"""
import argparse, glob, json, re, sys, unicodedata
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/fertilizer-crop-progress.json'
TITLE = re.compile(r'sản xuất nông nghiệp đến ngày\s+(\d+)\s+tháng\s+(\d+)\s+năm\s+(\d{4})', re.I)


def norm(s):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(s or ''))).strip().lower()


def crop_key(lbl):
    m = re.match(r'^(gieo cấy|thu hoạch)\s+lúa\s+(.*)$', lbl)
    if not m:
        return None
    act = 'sow' if m.group(1) == 'gieo cấy' else 'harv'
    rest = re.sub(r'\s*(ở|tại)\s+miền\s+(nam|bắc)\s*$', '', m.group(2)).strip()
    season = {'đông xuân': 'dongxuan', 'hè thu': 'hethu', 'thu đông': 'thudong', 'mùa': 'mua', 'xuân': 'xuan', 'chiêm xuân': 'xuan'}.get(rest)
    return f'{act}_{season}' if season else None


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--cache', default=str(ROOT.parent / 'nso-cache')); a = ap.parse_args()
    snaps = {}  # (y, m, d, key) -> (cur, prev, file)
    for f in sorted(glob.glob(str(Path(a.cache) / '*.xlsx'))):
        try:
            wb = openpyxl.load_workbook(f, data_only=True, read_only=True)
        except Exception:  # noqa: BLE001
            continue
        for ws in wb:
            rows = list(ws.iter_rows(values_only=True, max_row=60))
            t = ' '.join(str(c) for c in (rows[0] if rows else []) if c)
            m = TITLE.search(t)
            if not m:
                continue
            d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
            cur_key, region = None, 'all'
            for r in rows[1:]:
                lbl = norm(next((c for c in r if isinstance(c, str)), ''))
                nums = [c for c in r if isinstance(c, (int, float))]
                if not lbl or len(nums) < 2:
                    continue
                k = crop_key(lbl)
                if k:
                    cur_key, region = k, ('south' if re.search(r'(ở|tại) miền nam$', lbl) else 'north' if re.search(r'(ở|tại) miền bắc$', lbl) else 'all')
                elif cur_key and lbl in ('miền bắc', 'miền nam'):
                    region = 'north' if 'bắc' in lbl else 'south'
                elif cur_key and 'đồng bằng sông cửu long' in lbl:
                    region = 'mekong'
                else:
                    if not lbl.startswith(('miền', 'trong đó')):
                        cur_key = None
                    continue
                snaps[(y, mo, d, f'{cur_key}|{region}')] = (round(float(nums[1]), 1), round(float(nums[0]), 1), Path(f).name)
            break
    series = {}
    for (y, mo, d, key), (cur, prev, fn) in sorted(snaps.items()):
        series.setdefault(key, []).append({'y': y, 'm': mo, 'd': d, 'cur': cur, 'prev': prev, 'file': fn})
    OUT.write_text(json.dumps({'source': 'Cục Thống kê · biểu Sản xuất nông nghiệp đến ngày … (workbook số liệu KT-XH hằng tháng)', 'unit': 'nghìn ha, lũy kế từ đầu vụ',
                               'series': series}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    for k, v in series.items():
        print(k, len(v), f"{v[0]['y']}-{v[0]['m']:02d}", f"{v[-1]['y']}-{v[-1]['m']:02d}")


if __name__ == '__main__':
    sys.exit(main())
