#!/usr/bin/env python3
"""Xuất khẩu dầu thô Việt Nam theo tháng (Dầu khí › Thượng nguồn VN › 1.10): ghép số Hải quan trong repo với ảnh chụp WiData.

Đầu vào (chỉ đọc, không sửa nguồn của agent khác):
  data/oil-public-data.js         window.OIL_PUBLIC.customs.series.exp_crude (triệu USD) và exp_crude_q (tấn),
                                  do scripts/fetch_customs.py + build_oil_public.py dựng từ báo cáo 2X của Cục Hải quan
                                  (2019-01 → nay, thiếu 2022-02 → 2025-03 vì file Hải quan các tháng này không còn tải được).
  data/oil-crude-export/widata-snapshot.csv
                                  WiData, nguồn Cục Hải quan: chỉ tiêu 83513 "Xuất khẩu Dầu thô" (triệu USD, bảng 86)
                                  và 92100 "Giá xuất khẩu Dầu thô" (USD/kg, bảng 85), 2010-01 → 2026-11, lấy qua WiData MCP 08/12/2026.
                                  Cập nhật: lấy lại hai chỉ tiêu qua WiData rồi ghi đè CSV (không có API công khai để CI tự tải).

Quy tắc ghép (không nội suy, không forward-fill):
  * Tháng có số Hải quan trong repo: dùng kim ngạch và lượng của file Hải quan; đơn giá = kim ngạch ÷ lượng.
  * Tháng chỉ có WiData: kim ngạch và đơn giá của WiData; lượng = kim ngạch ÷ đơn giá, gắn cờ `qty_derived`
    (WiData tính đơn giá bằng kim ngạch ÷ lượng Hải quan nên phép chia ngược trả lại lượng Hải quan, sai số làm tròn).
  * Kiểm chéo các tháng có cả hai nguồn: lệch kim ngạch > 0,5% hoặc lượng > 1% thì in cảnh báo, giữ số Hải quan.
  * Nguồn lỗi hoặc thiếu file: giữ file đầu ra cũ (không ghi đè bằng rỗng).

    python scripts/build_oil_crude_export.py [--check]
Ghi data/oil-crude-export.json và data/oil-crude-export.js (window.OIL_CRUDE_EXPORT).
"""
import argparse
import csv
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / 'data/oil-public-data.js'
WI = ROOT / 'data/oil-crude-export/widata-snapshot.csv'
OUT_JSON = ROOT / 'data/oil-crude-export.json'
OUT_JS = ROOT / 'data/oil-crude-export.js'

SOURCES = {
    'cus': {'name': 'Cục Hải quan · số liệu thống kê xuất nhập khẩu hằng tháng (báo cáo 2X)', 'url': 'https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294',
            'status': 'reported', 'note': 'Bản tốt nhất mỗi tháng trong data/oil-public-data.js (fetch_customs.py).'},
    'wi': {'name': 'WiData, nguồn Cục Hải quan · chỉ tiêu 83513 (kim ngạch) và 92100 (đơn giá bình quân)', 'url': 'https://widata.vn',
           'status': 'reported', 'retrieved': '2026-12-08', 'note': 'Lượng của các tháng này = kim ngạch ÷ đơn giá (cờ qty_derived).'},
}


def load_customs():
    if not PUB.exists():
        return {}, {}
    txt = PUB.read_text(encoding='utf-8')
    obj = json.loads(txt[txt.index('{'):txt.rstrip().rstrip(';').rindex('}') + 1])
    s = obj.get('customs', {}).get('series', {})
    return s.get('exp_crude', {}) or {}, s.get('exp_crude_q', {}) or {}


def load_wi():
    if not WI.exists():
        return {}
    out = {}
    with open(WI, encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            out[r['date']] = (float(r['export_value_musd']), float(r['export_price_usd_per_kg']))
    return out


def shift(ym, n):
    t = int(ym[:4]) * 12 + int(ym[5:7]) - 1 + n
    return f'{t // 12:04d}-{t % 12 + 1:02d}'


def build():
    cv, cq = load_customs()
    wi = load_wi()
    if not cv and not wi:
        return None, []
    months = sorted(set(cv) | set(wi))
    first, last = months[0], months[-1]
    rows, warn, conflicts, m = [], [], [], first
    while m <= last:
        v = cv.get(m); q = cq.get(m)
        if v is not None and q:
            rows.append([m, round(v, 4), round(q), round(v * 1e6 / q, 1), 'cus', []])
            if m in wi:
                wv, wp = wi[m]; wq = wv * 1e6 / (wp * 1000)
                if abs(wv - v) / v > 0.005 or abs(wq - q) / q > 0.01:
                    warn.append(f'{m}: Hải quan {v:.3f} triệu USD / {q:.0f} t, WiData {wv:.3f} / {wq:.0f} t')
                    rows[-1][5].append('wi_conflict')
                    conflicts.append({'period': m, 'customs_value_musd': round(v, 4), 'customs_qty_t': round(q), 'widata_value_musd': wv, 'widata_price_usd_t': round(wp * 1000, 1)})
        elif m in wi:
            wv, wp = wi[m]
            rows.append([m, round(wv, 4), round(wv * 1e6 / (wp * 1000)), round(wp * 1000, 1), 'wi', ['qty_derived']])
        else:
            rows.append([m, None, None, None, None, []])
        m = shift(m, 1)
    cus_months = [r[0] for r in rows if r[4] == 'cus']
    out = {'meta': {'first': first, 'last': last, 'months': len(rows), 'built_on': dt.date.today().isoformat(),
                    'series_id': 'vn_crude_export_monthly', 'frequency': 'monthly', 'country': 'VN', 'product': 'dầu thô (HS 2709)',
                    'trade_flow': 'export', 'reporter': 'Việt Nam',
                    'units': {'value': 'triệu USD', 'qty': 'tấn', 'price': 'USD/tấn'},
                    'columns': ['period', 'value_musd', 'qty_t', 'price_usd_t', 'source', 'flags'],
                    'sources': SOURCES, 'conflicts': conflicts, 'customs_months': [cus_months[0], cus_months[-1]] if cus_months else None,
                    'methodology': 'Đơn giá bình quân = kim ngạch ÷ lượng của cả nước trong tháng; không phải giá bán của từng mỏ. '
                                   'Tháng thiếu để trống. Kỳ dữ liệu là tháng xuất khẩu, không phải tháng công bố.'},
           'monthly': rows}
    return out, warn


def check(out, strict):
    rows = out['monthly']; bad = []
    gaps = [r[0] for r in rows if r[1] is None]
    print(f'  {len(rows)} tháng {out["meta"]["first"]} → {out["meta"]["last"]}; trống {len(gaps)}: {", ".join(gaps) or "không"}')
    for r in rows:
        if r[1] is not None and not (0 < r[3] < 2000):
            bad.append(f'{r[0]} đơn giá {r[3]} USD/tấn ngoài khoảng hợp lý')
    for b in bad:
        print('  LỖI', b)
    if bad and strict:
        sys.exit(1)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); a = ap.parse_args()
    out, warn = build()
    if out is None:
        print('Không đọc được nguồn nào; giữ file cũ.'); return
    for w in warn:
        print('  Lệch nguồn:', w)
    check(out, a.check)
    OUT_JSON.write_bytes((json.dumps(out, ensure_ascii=False, indent=1) + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_CRUDE_EXPORT=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print('Ghi', OUT_JSON.relative_to(ROOT), OUT_JS.relative_to(ROOT))


if __name__ == '__main__':
    main()
