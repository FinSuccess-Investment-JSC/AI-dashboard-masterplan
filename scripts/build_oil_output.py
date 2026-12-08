#!/usr/bin/env python3
"""Sản lượng khai thác dầu thô, khí tự nhiên trong nước (Dầu khí › Thượng nguồn VN › 2.2): ghép chuỗi tháng + bảng năm.

Đầu vào (data/oil-output/):
  annual.csv                 bảng năm 2014–2025 (2019–2025 người dùng giao 04/12/2026; 2014–2018 Niên giám tóm tắt 2018, thêm 08/12/2026;
                             nguồn từng năm ghi trong SRC_ANNUAL)
  monthly-dulieukinhte.csv   chuỗi tháng 2023-11 → 2026-11 người dùng giao (NSO qua Dữ Liệu Kinh Tế, cập nhật 03/12/2026)
  monthly-wi.csv             chuỗi tháng 2015-07 → 2026-11 từ WiData (chỉ tiêu 82079, 82080, bảng Khối lượng SPCN, nguồn NSO)
                             — dùng cho 2015-07 → 2023-10; phần trùng với CSV trên chỉ để đối chiếu (conflicts.csv)
  history.json               lịch sử revision + các tháng đã nhận từ biểu NSO hằng tháng (cập nhật định kỳ)
  benchmarks.json            số kiểm tra người dùng giao (FY2024, FY2025, 11T/2025, 11T/2026, tháng 11/2026)
  data/raw/public/nso-monthly.json  (scripts/fetch_nso.py, bot refresh-data.yml): hai dòng "Dầu mỏ thô khai thác" và
                             "Khí đốt thiên nhiên dạng khí" trích từ biểu "Một số sản phẩm chủ yếu của ngành công nghiệp".

Quy tắc ghép (không tạo số, không ép tổng khớp nhau):
  * Mỗi tháng lấy một giá trị theo ưu tiên: biểu NSO mới hơn (override) > CSV Dữ Liệu Kinh Tế > WiData. Khử trùng lặp theo tháng.
  * Biểu NSO chỉ được nhận khi có tháng mới hơn tháng cuối của bộ gốc: lấy 2 tháng cuối của biểu (tháng trước = số thực hiện,
    tháng này = ước tính). Mỗi lần giá trị đổi → ghi một dòng revision (history.json) với nguồn, kỳ tham chiếu, ngày công bố.
  * Chuỗi liên tục từ 2015-07; tháng thiếu để trống (null), front-end không nối đường qua chỗ thiếu.
  * Cờ dup_prev: khí bằng đúng tháng liền trước (ví dụ T4, T5/2026 cùng 574,56) → cần đối chiếu báo cáo gốc, không tự sửa.

    python3 scripts/build_oil_output.py [--feed PATH] [--no-feed] [--check]
Ghi data/oil-output.json, data/oil-output.js (window.OIL_OUTPUT), data/oil-output/conflicts.csv.
"""
import argparse
import csv
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = ROOT / 'data/oil-output'
FEED = ROOT / 'data/raw/public/nso-monthly.json'
OUT_JSON = ROOT / 'data/oil-output.json'
OUT_JS = ROOT / 'data/oil-output.js'
FIRST = '2015-07'

SRC = {
    'dkt': {'name': 'Cục Thống kê (NSO), tổng hợp qua Dữ Liệu Kinh Tế', 'url': 'https://dulieukinhte.com/du-lieu/san-pham-cong-nghiep-278',
            'publication_date': '2026-12-03', 'scope': 'Dầu mỏ thô khai thác trong nước; khí đốt thiên nhiên dạng khí',
            'data_status': 'secondary_source_cross_check_with_nso'},
    'wi': {'name': 'Cục Thống kê (NSO) qua WiData, chỉ tiêu 82079 và 82080', 'url': 'https://dulieukinhte.com/du-lieu-dong/san-luong-dau-mo-tho-18783',
           'publication_date': '2026-12-04', 'scope': 'Dầu mỏ thô khai thác trong nước; khí đốt thiên nhiên dạng khí',
           'data_status': 'secondary_source_cross_check_with_nso'},
    'nso': {'name': 'Cục Thống kê (NSO), biểu số liệu kinh tế - xã hội hằng tháng', 'url': 'https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/',
            'scope': 'Dầu mỏ thô khai thác; khí đốt thiên nhiên dạng khí (Một số sản phẩm chủ yếu của ngành công nghiệp)', 'data_status': 'official'},
}
URL_NIENGIAM_TOMTAT = 'https://www.nso.gov.vn/wp-content/uploads/2026/01/Nien-giam-tom-tat-2024.pdf#page=179'
URL_NIENGIAM_TOMTAT_2018 = 'https://www.nso.gov.vn/wp-content/uploads/2019/10/Nien-giam-Tom-Tat.pdf#page=142'
SRC_ANNUAL = {
    # 08/12/2026: nối dài 2014–2018 từ Niên giám thống kê tóm tắt 2018 (bảng Một số sản phẩm công nghiệp chủ yếu, trang 142; 2018 là số sơ bộ)
    **{y: ('Niên giám thống kê tóm tắt 2018 · Một số sản phẩm công nghiệp chủ yếu (trang 142)', URL_NIENGIAM_TOMTAT_2018) for y in range(2014, 2019)},
    2019: ('Cục Thống kê · bảng 127 Một số sản phẩm công nghiệp chủ yếu', 'https://www.nso.gov.vn/wp-content/uploads/2025/01/4.-Phan-II.-So-lieu-KT-XH-tong-hop-ca-nuoc-1.pdf#page=132'),
    **{y: ('Niên giám thống kê tóm tắt 2024 · bảng 62 (trang in 178)', URL_NIENGIAM_TOMTAT) for y in range(2020, 2025)},
    2025: ('Cục Thống kê · báo cáo KT-XH tháng 12 và cả năm 2025 · bảng 12 (trang 64); tổng dầu thô: Bộ Công Thương',
           'https://ubnd-hanoi.mediacdn.vn/90649499933302784/2026/1/7/bc-01-ctk-17677512675501819612261.pdf#page=64'),
}
STATUS_VI = {'reported': 'số công bố', 'preliminary': 'sơ bộ', 'official_estimate': 'ước tính chính thức', 'estimate': 'ước tính'}


def read_monthly(path):
    out = {}
    with open(path, encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            out[r['date']] = (float(r['oil_thousand_tons']), float(r['gas_million_m3']))
    return out


def shift(ym, n):
    y, m = int(ym[:4]), int(ym[5:7])
    t = y * 12 + (m - 1) + n
    return f'{t // 12:04d}-{t % 12 + 1:02d}'


def month_range(a, b):
    out, m = [], a
    while m <= b:
        out.append(m)
        m = shift(m, 1)
    return out


def load_history():
    p = D / 'history.json'
    if p.exists():
        return json.loads(p.read_text(encoding='utf-8'))
    return {'overrides': {}, 'revisions': []}


def apply_feed(feed_path, base_end, hist, today, base=None):
    """Nhận 2 tháng cuối của biểu NSO nếu biểu có tháng mới hơn bộ gốc. Trả về True nếu history đổi."""
    if not feed_path.exists():
        return False
    feed = json.loads(feed_path.read_text(encoding='utf-8'))
    s = feed.get('series', {})
    oil, gas = s.get('crude_output', {}), s.get('gas_output', {})
    months = sorted(m for m in oil if m in gas)
    if not months:
        return False
    last = months[-1]
    if last <= base_end:  # biểu chưa mới hơn bộ gốc (hiện biểu NSO trong repo dừng ở 2026-10): không ghi đè
        return False
    changed = False
    files = feed.get('files', {})
    for m in (shift(last, -1), last):
        if m not in oil or m not in gas or m < base_end:
            continue
        new = [round(oil[m], 3), round(gas[m], 3)]
        cur = hist['overrides'].get(m)
        old = [cur['oil'], cur['gas']] if cur else (list(base[m]) if base and m in base else None)
        pub = re.search(r'/uploads/(\d{4})/(\d{2})/', files.get(m, '') or '')
        entry = {'oil': new[0], 'gas': new[1], 'source_url': files.get(m) or SRC['nso']['url'],
                 'publication_month': f'{pub.group(1)}-{pub.group(2)}' if pub else None,
                 'reference_period': m, 'data_status': 'estimate' if m == last else 'reported'}
        if old != new or (cur and cur.get('data_status') != entry['data_status']):
            if old != new:
                for fld, i in (('oil', 0), ('gas', 1)):
                    if old is None or old[i] != new[i]:
                        hist['revisions'].append({'reference_period': m, 'field': fld, 'old': None if old is None else old[i], 'new': new[i],
                                                  'detected_on': today, 'source_url': entry['source_url'], 'publication_month': entry['publication_month'],
                                                  'unit': 'nghìn tấn' if fld == 'oil' else 'triệu m3', 'data_status': entry['data_status']})
            hist['overrides'][m] = entry
            changed = True
    # tháng trước tháng cuối đã được xác nhận là số thực hiện
    return changed


def build(args):
    ann_rows = list(csv.DictReader(open(D / 'annual.csv', encoding='utf-8', newline='')))
    dkt, wi = read_monthly(D / 'monthly-dulieukinhte.csv'), read_monthly(D / 'monthly-wi.csv')
    base_end = max(dkt)
    hist = load_history()
    today = dt.date.today().isoformat()
    effective = {**wi, **dkt}
    changed = False if args.no_feed else apply_feed(Path(args.feed), base_end, hist, today, effective)
    ov = hist['overrides']
    last = max([base_end, *ov])
    months = month_range(FIRST, last)
    rows, conflicts = [], []
    for m in months:
        if m in ov:
            o = ov[m]; oil, gas, src, st = o['oil'], o['gas'], 'nso', o['data_status']
        elif m in dkt:
            (oil, gas), src, st = dkt[m], 'dkt', 'reported'
        elif m in wi:
            (oil, gas), src, st = wi[m], 'wi', 'reported'
        else:
            rows.append([m, None, None, 'missing', None, []]); continue
        if m in dkt and m in wi and m not in ov:
            for fld, a, b in (('oil', dkt[m][0], wi[m][0]), ('gas', dkt[m][1], wi[m][1])):
                if abs(a - b) > 0.01:
                    conflicts.append([m, fld, a, b, round((a - b) / b * 100, 2)])
        rows.append([m, round(oil, 3), round(gas, 3), st, src, []])
    rows[-1][3] = 'estimate' if rows[-1][1] is not None else 'missing'  # tháng cuối là ước tính của NSO
    for i in range(1, len(rows)):
        if rows[i][2] is not None and rows[i - 1][2] is not None and rows[i][2] == rows[i - 1][2]:
            rows[i][5].append('dup_prev')
    annual = []
    for r in ann_rows:
        y = int(r['year']); name, url = SRC_ANNUAL[y]
        annual.append({'year': y, 'oil_domestic': float(r['oil_domestic_million_tons']), 'oil_total': float(r['oil_total_million_tons']),
                       'gas': float(r['gas_billion_m3']), 'status': r['status'], 'status_vi': STATUS_VI[r['status']], 'source_name': name, 'source_url': url})
    out = {'meta': {'first': months[0], 'last': last, 'months': len(months), 'built_on': today,
                    'units': {'oil_monthly': 'nghìn tấn', 'gas_monthly': 'triệu m3', 'oil_annual': 'triệu tấn', 'gas_annual': 'tỷ m3'},
                    'sources': SRC, 'status_vi': STATUS_VI, 'conflict_months': sorted({c[0] for c in conflicts}),
                    'note': 'Nguồn thứ cấp cần đối chiếu báo cáo gốc của NSO; không mặc định là số liệu chính thức cuối cùng. Chuỗi tháng và bảng năm có thể lệch nhau, không điều chỉnh tháng để ép tổng khớp.'},
           'annual': annual, 'monthly': rows, 'revisions': hist['revisions']}
    return out, conflicts, hist, changed


def sums(rows, y, upto=12):
    sel = [r for r in rows if r[0][:4] == str(y) and int(r[0][5:]) <= upto]
    if len(sel) < upto or any(r[1] is None for r in sel):
        return None
    return round(sum(r[1] for r in sel), 2), round(sum(r[2] for r in sel), 2)


def check(out, strict):
    rows = out['monthly']; bm = json.loads((D / 'benchmarks.json').read_text(encoding='utf-8'))
    d = {r[0]: r for r in rows}; bad = []
    for key, (y, upto) in {'FY2024': (2024, 12), 'FY2025': (2025, 12), '11M2025': (2025, 11), '11M2026': (2026, 11)}.items():
        got = sums(rows, y, upto); exp = bm['periods'][key]
        ok = got is not None and abs(got[0] - exp['oil_thousand_tons']) < 0.02 and abs(got[1] - exp['gas_million_m3']) < 0.02
        print(f'  {key}: dầu {got and got[0]} (kỳ vọng {exp["oil_thousand_tons"]}) · khí {got and got[1]} (kỳ vọng {exp["gas_million_m3"]}) {"OK" if ok else "LỆCH"}')
        if not ok:
            bad.append(key)
    s25, s26 = sums(rows, 2025, 11), sums(rows, 2026, 11)
    g = [round((s26[0] / s25[0] - 1) * 100, 2), round((s26[1] / s25[1] - 1) * 100, 2)]
    e = bm['yoy_11M2026']; ok = abs(g[0] - e['oil']) < 0.02 and abs(g[1] - e['gas']) < 0.02
    print(f'  Tăng trưởng 11T/2026: dầu {g[0]}% khí {g[1]}% (kỳ vọng {e["oil"]}, {e["gas"]}) {"OK" if ok else "LỆCH"}')
    if not ok:
        bad.append('yoy_11M2026')
    n26, n25 = d['2026-11'], d['2025-11']
    gn = [round((n26[1] / n25[1] - 1) * 100, 2), round((n26[2] / n25[2] - 1) * 100, 2)]
    e = bm['month_2026_11']; ok = abs(n26[1] - e['oil_thousand_tons']) < 0.005 and abs(n26[2] - e['gas_million_m3']) < 0.005 and abs(gn[0] - e['oil_yoy']) < 0.02 and abs(gn[1] - e['gas_yoy']) < 0.02
    print(f'  Tháng 11/2026: dầu {n26[1]} ({gn[0]:+}%) khí {n26[2]} ({gn[1]:+}%) {"OK" if ok else "LỆCH"}')
    if not ok:
        bad.append('month_2026_11')
    exp_n = bm['continuous_months']
    if len(rows) < exp_n or any(r[1] is None for r in rows[:exp_n]):
        bad.append('continuous_months')
    print(f'  Số tháng liên tục: {len(rows)} (từ {rows[0][0]} đến {rows[-1][0]}), mục tiêu {exp_n}')
    dups = [r[0] for r in rows if 'dup_prev' in r[5]]
    print('  Khí trùng giá trị tháng liền trước (cần đối chiếu báo cáo gốc):', ', '.join(dups) or 'không')
    if bad and strict:
        sys.exit('Lệch benchmark: ' + ', '.join(bad))
    return bad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--feed', default=str(FEED))
    ap.add_argument('--no-feed', action='store_true')
    ap.add_argument('--check', action='store_true', help='thoát mã 1 nếu lệch số benchmark')
    args = ap.parse_args()
    out, conflicts, hist, changed = build(args)
    print(f'oil-output: {out["meta"]["months"]} tháng {out["meta"]["first"]} → {out["meta"]["last"]}; năm {len(out["annual"])}; revision {len(out["revisions"])}; lệch giữa 2 nguồn {len(conflicts)} ô')
    check(out, args.check)
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.OIL_OUTPUT=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    with open(D / 'conflicts.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(['date', 'field', 'dulieukinhte', 'wi', 'pct_diff']); w.writerows(conflicts)
    if changed:
        (D / 'history.json').write_text(json.dumps(hist, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
