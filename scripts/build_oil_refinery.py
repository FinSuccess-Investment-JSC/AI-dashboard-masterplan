"""Dầu khí › Lọc dầu: dựng bộ dữ liệu lọc dầu và gói data/oil-refinery.js.

- refinery_crude_benchmarks.json: Brent và Dubai bình quân tháng từ World Bank Pink Sheet (cùng một file, cùng kỳ
  bình quân) — tab Dầu thô toàn cầu chỉ có Brent (EIA), Dubai chỉ có từ 09/2024 trong chuỗi KNOC nên không đủ để vẽ chênh lệch.
- Các file còn lại trong data/oil/refinery/ viết tay từ nguồn đã mở (xem trường source/source_url của từng file).
- Dữ liệu dùng lại, không tạo bản trùng: nhập khẩu dầu thô (OIL_PUBLIC), Singapore crack/EIA/tồn kho (SECTOR_DAILY),
  BCTC hợp nhất BSR theo quý (OIL_FIN).

Chạy: python -X utf8 scripts/build_oil_refinery.py [đường_dẫn_pink_sheet.xlsx]
Không truyền file thì tải về từ World Bank (URL lấy ở data/daily-data.js, nguồn wb_energy_monthly).
"""
import json, sys, tempfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data' / 'oil' / 'refinery'
PINK = 'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx'
FROM = '2015-01'


def benchmarks(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb['Monthly Prices'].iter_rows(values_only=True))
    updated = str(rows[3][0]) if rows[3] and rows[3][0] else ''
    head = rows[4]
    ib, idub = head.index('Crude oil, Brent'), head.index('Crude oil, Dubai')
    recs = []
    for r in rows[6:]:
        p = r[0]
        if not p or 'M' not in str(p):
            continue
        y, m = str(p).split('M')
        period = f'{y}-{m}'
        if period < FROM:
            continue
        b, d = r[ib], r[idub]
        if not isinstance(b, (int, float)) or not isinstance(d, (int, float)):
            continue
        recs.append({'period': period, 'brent': round(float(b), 2), 'dubai': round(float(d), 2)})
    return {
        'dataset': 'refinery_crude_benchmarks', 'last_updated': updated.replace('Updated on ', ''),
        'frequency': 'monthly', 'unit': 'USD/thùng',
        'metric_definition': 'Giá dầu thô Brent và Dubai bình quân tháng, danh nghĩa USD',
        'calculation_method': 'Lấy nguyên từ sheet Monthly Prices; chênh lệch Brent − Dubai = Brent − Dubai cùng tháng (tính ở trình duyệt)',
        'geographic_coverage': 'Giá tham chiếu quốc tế, không phải giá dầu BSR hoặc Nghi Sơn thực mua',
        'source': 'World Bank Commodity Price Data (Pink Sheet)', 'source_url': PINK,
        'data_status': 'thực hiện (số lịch sử đã công bố)', 'records': recs,
    }


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else None
    if arg:
        path = arg
    else:
        path = Path(tempfile.mkdtemp()) / 'pink.xlsx'
        urllib.request.urlretrieve(PINK, path)
    bm = benchmarks(path)
    (OUT / 'refinery_crude_benchmarks.json').write_text(json.dumps(bm, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    bundle = {}
    for f in sorted(OUT.glob('*.json')):
        bundle[f.stem] = json.loads(f.read_text(encoding='utf-8'))
    js = 'window.OIL_REFINERY = ' + json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (ROOT / 'data' / 'oil-refinery.js').write_text(js, encoding='utf-8')
    print('records', len(bm['records']), bm['records'][-1], 'files', list(bundle))


if __name__ == '__main__':
    main()
