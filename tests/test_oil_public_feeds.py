"""Customs (Hải quan) and NSO feeds behind data/oil-public-data.js: parsing cases and fill-only backfill (09/12/2026)."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from openpyxl import Workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import fetch_customs as fc  # noqa: E402
import fetch_nso as fn  # noqa: E402

# pdftotext -raw lines of the 2X report 06/2023 (official, files.customs.gov.vn/.../2023-T06T-2X(VN-CT).pdf). In -layout mode
# xpdf shifts these rows (crude value lands on the clinker row), the reason 2022-02..2025-03 stayed empty.
RAW_2X_2023_06 = """XUẤT KHẨU HÀNG HÓA THEO THÁNG
Tháng 6 năm 2023
7 Gạo Tấn 614.843 338.560.127 4.233.751 2.254.241.386
13 Than các loại Tấn 149.249 53.564.495 207.252 77.717.525
14 Dầu thô Tấn 200.427 126.444.557 1.414.070 929.830.793
15 Xăng dầu các loại Tấn 183.844 144.055.566 1.117.536 938.747.079
"""
# 2N 01/2025 (official): the month with no recorded 2N file before the backfill.
RAW_2N_2025_01 = """NHẬP KHẨU HÀNG HÓA THEO THÁNG
20 Xăng dầu các loại Tấn 801.260 587.617.172 801.260 587.617.172
21 Khí đốt hóa lỏng Tấn 230.755 156.533.102 230.755 156.533.102
22 Dầu thô Tấn 1.103.644 652.637.006 1.103.644 652.637.006
"""


class CustomsRawTests(unittest.TestCase):
    def test_month_columns_not_cumulative(self):
        t = fc.parse_raw_text(RAW_2X_2023_06)
        self.assertEqual(fc.lookup(t, None, fc.SPEC['exp_crude'][2]), (200427.0, 126444557.0))
        self.assertEqual(fc.lookup(t, None, fc.SPEC['exp_fuel'][2]), (183844.0, 144055566.0))
        t = fc.parse_raw_text(RAW_2N_2025_01)
        self.assertEqual(fc.lookup(t, None, fc.SPEC['imp_crude'][2]), (1103644.0, 652637006.0))
        self.assertEqual(fc.lookup(t, None, fc.SPEC['imp_lpg'][2]), (230755.0, 156533102.0))

    def test_oil_keys_read_from_raw_rows(self):
        for k in ('exp_crude', 'exp_crude_q', 'exp_fuel', 'imp_fuel', 'imp_fuel_q', 'imp_crude', 'imp_crude_q', 'imp_lpg', 'imp_lpg_q'):
            self.assertIn(k, fc.RAW_Q)

    def test_fill_only_range_keeps_stored_values(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            out, cache = d / 'customs.json', d / 'cache'
            u2x = {m: f'https://files.customs.gov.vn/CustomsCMS/TONG_CUC/x/{m}-2X(VN-CT).pdf' for m in ('2023-05', '2023-06', '2023-07')}
            u2n = 'https://files.customs.gov.vn/CustomsCMS/TONG_CUC/x/2023-06-2N(VN-CT).pdf'
            out.write_text(json.dumps({'files': {m: {'2X': {'url': u, 'status': 'fileChinhThuc'}} for m, u in u2x.items()},
                                       'series': {'exp_crude': {'2023-05': 198.3504}, 'exp_rice': {'2023-06': 1.0}}}), encoding='utf-8')
            cache.mkdir()
            for u in [*u2x.values(), u2n]:
                (cache / fc.re.sub(r'[^\w.()-]', '_', u.split('TONG_CUC/')[-1])).write_bytes(b'%PDF')
            raw = {'2X': fc.parse_raw_text(RAW_2X_2023_06), '2N': fc.parse_raw_text(RAW_2N_2025_01)}
            # crude value 999 for May would be a revision of the stored 198.3504: fill-only must keep the stored number
            raw_may = {(None, 'dầu thô'): (1.0, 999e6), (None, 'xăng dầu các loại'): (2.0, 5e6)}
            fake_raw = lambda f: raw_may if '2023-05' in str(f) else raw['2N'] if '2N' in str(f) else raw['2X']
            argv = ['x', '--cache', str(cache), '--keys', 'exp_crude,exp_crude_q,exp_fuel,imp_crude', '--from', '2023-05', '--to', '2023-06', '--fill-only']
            with mock.patch.object(fc, 'OUT', out), mock.patch.object(fc, 'parse', lambda f, r: {}), \
                    mock.patch.object(fc, 'parse_raw', fake_raw), mock.patch.object(fc, 'releases', lambda *a: {('2N', 2023, 6): (u2n, 'fileChinhThuc')}), \
                    mock.patch.object(sys, 'argv', argv), mock.patch('builtins.print'):
                fc.main()
            r = json.loads(out.read_text(encoding='utf-8'))
            s = r['series']
            self.assertEqual(s['exp_crude'], {'2023-05': 198.3504, '2023-06': 126.4446})  # 2023-07 outside --to
            self.assertEqual(s['exp_crude_q'], {'2023-05': 1.0, '2023-06': 200427.0})
            self.assertEqual(s['exp_fuel']['2023-06'], 144.0556)
            self.assertEqual(s['imp_crude'], {'2023-06': 652.637})
            self.assertEqual(s['exp_rice'], {'2023-06': 1.0})  # key not requested: untouched
            self.assertEqual(r['files']['2023-06']['2N'], {'url': u2n, 'status': 'fileChinhThuc'})  # new 2N file recorded
            self.assertEqual(r['files']['2023-05']['2X']['url'], u2x['2023-05'])
            self.assertNotIn(b'\r\n', out.read_bytes())


def nso_workbook(path, m, prev, cur, oil):
    """Minimal NSO monthly workbook (layout of 2.-Bieu-T6.2026.xlsx): IIP sheet for the report month + products sheet."""
    wb = Workbook()
    ws = wb.active
    ws.title = '9.IIP'
    ws.append([f'9. Chỉ số sản xuất công nghiệp tháng {m} và {m} tháng năm 2026'])
    ws.append([None, f'Tháng {m}', f'{m} Tháng'])
    ws.append([None, 'năm 2026 so với cùng kỳ', 'năm 2026 so với cùng kỳ'])
    ws.append(['Toàn ngành công nghiệp', 108.1, 109.2])
    ws = wb.create_sheet('11.SPCNthang')
    ws.append(['11. Một số sản phẩm chủ yếu của ngành công nghiệp'])
    ws.append([f'      tháng {m} và {m} tháng năm 2026'])
    ws.append([None])
    ws.append([None, 'Đơn vị', 'Thực hiện', 'Ước tính', 'Cộng dồn', 'So với cùng kỳ năm trước (%)', None])
    ws.merge_cells('F4:G4')
    ws.append([None, 'tính', f'tháng {prev}', f'tháng {cur}', f'{m} tháng', f'Tháng {m}', f'{m} tháng'])
    ws.append([None, None, 'năm 2026', 'năm 2026', 'năm 2026', 'năm 2026', 'năm 2026'])
    ws.append([None])
    for row in oil:
        ws.append(row)
    wb.save(path)


T6_OIL = [('Dầu mỏ thô khai thác', '"', 776.65, 736.66143, 4449.2, 111.05, 113.13),
          ('Khí đốt thiên nhiên dạng khí', 'Triệu m3', 574.56, 581.5235, 3189.4, 120.66, 106.10),
          ('Khí hoá lỏng (LPG)', 'Nghìn tấn', 67.934837, 61.31404, 409.9, 94.51, 97.65),
          ('Xi măng', 'Triệu tấn', 10.37, 10.85, 60.1, 108.0, 107.0)]
T7_OIL = [('Dầu mỏ thô khai thác', '"', 754.2, 762.68, 5211.9, 107.66, 112.3),
          ('Khí đốt thiên nhiên dạng khí', 'Triệu m3', 582.89, 593.0, 3782.3, 111.0, 107.0),
          ('Khí hoá lỏng (LPG)', 'Nghìn tấn', 63.6643, 64.0865, 473.9, 96.0, 97.4)]


class NsoOilTests(unittest.TestCase):
    def test_products_sheet_oil_rows(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'T6.xlsx'
            nso_workbook(p, 6, 5, 6, T6_OIL)
            rm, vals = fn.parse(p)
        self.assertEqual(rm, (2026, 6))
        self.assertEqual(vals['crude_output']['prev'], 776.65)
        self.assertAlmostEqual(vals['crude_output']['cur'], 736.66143)
        self.assertEqual(vals['gas_output']['prev'], 574.56)
        self.assertAlmostEqual(vals['lpg_output']['prev'], 67.934837)

    def test_keys_backfill_fills_gap_only(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            out, cache = d / 'nso.json', d / 'cache'
            cache.mkdir()
            u6 = 'https://www.nso.gov.vn/wp-content/uploads/2026/07/2.-Bieu-T6.2026.xlsx'
            u7 = 'https://www.nso.gov.vn/wp-content/uploads/2026/08/2.-Bieu-T7.2026-final.xlsx'
            nso_workbook(cache / '2026_07_2.-Bieu-T6.2026.xlsx', 6, 5, 6, T6_OIL)
            nso_workbook(cache / '2026_08_2.-Bieu-T7.2026-final.xlsx', 7, 6, 7, T7_OIL)
            files = {'2026-06': u6, '2026-07': u7}
            out.write_text(json.dumps({'files': files, 'series': {'crude_output': {'2026-05': 770.0, '2026-07': 768.3},
                                                                  'cement_output': {'2026-06': 10.0}}}), encoding='utf-8')
            argv = ['x', '--cache', str(cache), '--keys', 'crude_output,gas_output', '--from', '2026-05', '--to', '2026-06']
            with mock.patch.object(fn, 'OUT', out), mock.patch.object(sys, 'argv', argv), mock.patch('builtins.print'):
                fn.main()
            r = json.loads(out.read_text(encoding='utf-8'))
        s = r['series']
        # 2026-05 stored value kept; 2026-06 = preliminary from the July workbook (replaces the June estimate 736.66)
        self.assertEqual(s['crude_output'], {'2026-05': 770.0, '2026-06': 754.2, '2026-07': 768.3})
        self.assertEqual(s['gas_output'], {'2026-05': 574.56, '2026-06': 582.89})
        self.assertNotIn('lpg_output', s)  # key not requested
        self.assertEqual(s['cement_output'], {'2026-06': 10.0})
        self.assertEqual(r['files'], files)


if __name__ == '__main__':
    unittest.main()
