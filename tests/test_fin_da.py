"""Khấu hao bằng 0 giả: chỉ điền khi khớp báo cáo năm, còn lại để trống."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from fin_da import fix_da  # noqa: E402

NAMES = 'auto beer construction kcn oil pharma port re seafood ship steel sugar telecom textile'.split()


def run(da, acc, ann, first=2023):
    years = [str(first + i) for i in range(len(ann))]
    periods = [f'{y}Q{k}' for y in years for k in range(1, 5)][:len(da)]
    rows, cf, checks = {'da': list(da), 'ppe_accdep': acc}, {'da': list(ann)}, {}
    fix_da('X', rows, cf, periods, years, checks)
    return rows['da'], cf['da'], checks


class FalseZero(unittest.TestCase):
    def test_match_is_filled_and_open_year_follows(self):
        acc = [10 * i for i in range(1, 14)]
        da, _, _ = run([None] * 4 + [0] * 4 + [0] * 4 + [0], acc, [40, 40, 41, None])
        self.assertEqual(da, [None] * 4 + [10] * 9)

    def test_mismatch_is_blank(self):
        acc = [10 * i for i in range(1, 14)]
        da, _, _ = run([None] * 4 + [0] * 8 + [0], acc, [40, 40, 60, None])
        self.assertEqual(da, [None] * 4 + [10] * 4 + [None] * 5)

    def test_small_share_does_not_hide_a_mismatch(self):
        # 3 quý có số lớn, quý thiếu suy ra quá nhỏ: tổng năm vẫn gần đúng nhưng phần thiếu thì sai
        da, _, _ = run([None] * 4 + [50, 50, 50, 0], [1, 2, 3, 4, 5, 6, 7, 8], [None, 160])
        self.assertIsNone(da[7])

    def test_annual_zero_is_blank(self):
        _, ann, checks = run([5, 5, 5, 5], [1, 2, 3, 4], [0])
        self.assertEqual(ann, [None])
        self.assertEqual(checks['da_blank'], [{'ticker': 'X', 'period': '2023'}])

    def test_annual_zero_derived_after_two_matching_years(self):
        acc = [10 * i for i in range(1, 21)]
        da, ann, _ = run([None] * 12 + [0] * 4, acc[:16], [40, 40, 41, 0])
        self.assertEqual((da[12:], ann[3]), ([10] * 4, 40))

    def test_suspect_values_are_replaced(self):
        port = json.loads((ROOT / 'data/port-financials.json').read_text(encoding='utf-8'))
        self.assertAlmostEqual(port['data']['DVP']['da'][port['periods'].index('2020Q4')], 13.7, delta=.2)
        auto = json.loads((ROOT / 'data/auto-financials.json').read_text(encoding='utf-8'))
        self.assertIsNone(auto['data']['TMT']['da'][auto['periods'].index('2024Q3')])

    def test_data_has_no_zero(self):
        for n in NAMES:
            d = json.loads((ROOT / f'data/{n}-financials.json').read_text(encoding='utf-8'))
            for t, v in d['data'].items():
                self.assertNotIn(0, v['da'], (n, t))
                self.assertNotIn(0, d['cf_annual'][t]['da'], (n, t))


if __name__ == '__main__':
    unittest.main()
