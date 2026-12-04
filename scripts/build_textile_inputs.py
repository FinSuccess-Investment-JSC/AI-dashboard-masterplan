#!/usr/bin/env python3
"""Build data/textile-inputs.js từ data/textile/inputs.json (nhập tay, có link và cờ doc_checked).

Dệt may · Bức tranh ngành › Dệt nhuộm – May › Đầu vào › 3.2 Áp lực chi phí sản xuất. Các dataset:
  vietnam_regional_minimum_wage        lương tối thiểu vùng I–IV theo ngày hiệu lực
  vietnam_industrial_electricity_tariff biểu giá điện ngành sản xuất theo cấp điện áp × khung giờ + giá bán lẻ bình quân
  vietnam_cpi_index                    chỉ số giá tiêu dùng hằng tháng (nếu có)
  textile_average_worker_income        thu nhập bình quân lao động (mỗi chuỗi một định nghĩa/phạm vi, không ghép) (nếu có)
Nhập khẩu nguyên liệu (3.1) đọc thẳng từ window.TEXTILE_PUBLIC (customs-monthly.json + customs-history.json), chỉ số chi phí
(chart 6) tính ở trình duyệt từ các dataset trên: không lưu số dẫn xuất.

Kiểm: ngày hiệu lực tăng dần; lương vùng I > II > III > IV, không giảm theo thời gian; biểu giá giờ cao điểm > bình thường > thấp điểm,
cấp điện áp thấp hơn không rẻ hơn ở giờ bình thường; giá bán lẻ bình quân tăng dần theo ngày; CPI liên tục từng tháng, dương;
thu nhập: kỳ tăng dần, số dương. Mọi bản ghi có link nguồn.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'textile' / 'inputs.json'
OUT = ROOT / 'data' / 'textile-inputs.js'
LV = ('v110', 'v22', 'v6', 'vlow')


def validate(d):
    errs = []
    W = d['vietnam_regional_minimum_wage']['records']
    if [r['effective'] for r in W] != sorted(r['effective'] for r in W):
        errs.append('lương: ngày hiệu lực không tăng dần')
    prev = None
    for r in W:
        v = [r[k] for k in ('r1', 'r2', 'r3', 'r4')]
        if not all(isinstance(x, int) and x > 0 for x in v) or not (v[0] > v[1] > v[2] > v[3]):
            errs.append(f"lương {r['effective']}: vùng I > II > III > IV và dương")
        if prev and any(a < b for a, b in zip(v, prev)):
            errs.append(f"lương {r['effective']}: giảm so với mốc trước")
        if not r.get('url') or not r.get('decision'):
            errs.append(f"lương {r['effective']}: thiếu số văn bản hoặc link")
        prev = v
    T = d['vietnam_industrial_electricity_tariff']
    if [r['effective'] for r in T['records']] != sorted(r['effective'] for r in T['records']):
        errs.append('biểu giá điện: ngày hiệu lực không tăng dần')
    for r in T['records']:
        for k in LV:
            x = r[k]
            if not (0 < x['off'] < x['normal'] < x['peak']):
                errs.append(f"điện {r['effective']} {k}: cần thấp điểm < bình thường < cao điểm")
        for a, b in zip(LV, LV[1:]):
            if r[a]['normal'] > r[b]['normal']:
                errs.append(f"điện {r['effective']}: giờ bình thường {a} đắt hơn {b}")
        if not r.get('url') or not r.get('decision'):
            errs.append(f"điện {r['effective']}: thiếu số văn bản hoặc link")
    R = T['retail_avg_extra']
    if [r['effective'] for r in R] != sorted(r['effective'] for r in R) or any(r['price'] <= 0 or not r.get('url') for r in R):
        errs.append('giá bán lẻ bình quân: thứ tự/giá/link')
    c = d.get('vietnam_cpi_index')
    if c:
        ms = [r['period'] for r in c['records']]
        ym = [(int(m[:4]), int(m[5:7])) for m in ms]
        if any((b[0] * 12 + b[1]) - (a[0] * 12 + a[1]) != 1 for a, b in zip(ym, ym[1:])):
            errs.append('CPI: tháng không liên tục')
        if any(r['value'] <= 0 for r in c['records']):
            errs.append('CPI: giá trị không dương')
        if not c.get('base') or not c.get('method'):
            errs.append('CPI: thiếu kỳ gốc hoặc cách dựng')
    for s in (d.get('textile_average_worker_income') or {}).get('series', []):
        ps = [r['period'] for r in s['records']]
        if ps != sorted(ps) or any(r['value'] <= 0 for r in s['records']):
            errs.append(f"thu nhập {s['key']}: kỳ/giá trị")
        if not s.get('definition') or not s.get('scope') or any(not r.get('url') for r in s['records']):
            errs.append(f"thu nhập {s['key']}: thiếu định nghĩa, phạm vi hoặc link")
    return errs


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errs = validate(d)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    OUT.write_text('window.TEXTILE_INPUTS = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    n = lambda k: len(d[k]['records']) if k in d and 'records' in d[k] else 0
    print(f"{OUT.relative_to(ROOT)}: lương {n('vietnam_regional_minimum_wage')} mốc, biểu giá điện {n('vietnam_industrial_electricity_tariff')} mốc"
          + (f", CPI {n('vietnam_cpi_index')} tháng" if 'vietnam_cpi_index' in d else '')
          + (f", thu nhập {len(d['textile_average_worker_income']['series'])} chuỗi" if 'textile_average_worker_income' in d else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
