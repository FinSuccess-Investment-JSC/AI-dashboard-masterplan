"""Chuỗi sản lượng dầu khí trong nước (Dầu khí 2.2): ghép chuỗi, số kiểm tra, cập nhật định kỳ từ biểu NSO."""
import json
import sys
import tempfile
import unittest
from argparse import Namespace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_oil_output as bo  # noqa: E402


def feed_file(tmp, last, oil, gas, prev=None):
    series = {'crude_output': {last: oil}, 'gas_output': {last: gas}}
    if prev:
        series['crude_output'][prev[0]] = prev[1]
        series['gas_output'][prev[0]] = prev[2]
    p = Path(tmp) / 'feed.json'
    p.write_text(json.dumps({'series': series, 'files': {last: f'https://www.nso.gov.vn/wp-content/uploads/{last[:4]}/{last[5:]}/x.xlsx'}}), encoding='utf-8')
    return p


class OilOutputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.out, cls.conflicts, cls.hist, _ = bo.build(Namespace(feed=str(bo.FEED), no_feed=True))

    def test_continuous_137_months_no_duplicates(self):
        rows = self.out['monthly']
        self.assertEqual(len(rows), 137)
        self.assertEqual((rows[0][0], rows[-1][0]), ('2015-07', '2026-11'))
        self.assertEqual([r[0] for r in rows], bo.month_range('2015-07', '2026-11'))
        self.assertTrue(all(r[1] is not None and r[2] is not None for r in rows))

    def test_user_benchmarks_match(self):
        self.assertEqual(bo.check(self.out, False), [])

    def test_latest_month_is_estimate_and_gas_repeat_flagged(self):
        rows = {r[0]: r for r in self.out['monthly']}
        self.assertEqual(rows['2026-11'][3], 'estimate')
        self.assertIn('dup_prev', rows['2026-05'][5])
        self.assertEqual(rows['2026-05'][2], rows['2026-04'][2])  # không tự sửa số trùng

    def test_user_csv_wins_over_wi_for_overlap(self):
        rows = {r[0]: r for r in self.out['monthly']}
        self.assertEqual(rows['2024-03'][1:3], [720.0, 618.0])
        self.assertEqual(rows['2024-03'][4], 'dkt')
        self.assertEqual(rows['2023-10'][4], 'wi')

    def test_annual_uses_domestic_oil_and_corrected_gas_2024(self):
        a = {r['year']: r for r in self.out['annual']}
        self.assertEqual(a[2024]['gas'], 6.35)
        self.assertEqual(a[2019]['oil_domestic'], 11.043)
        self.assertEqual(a[2025]['status'], 'official_estimate')

    def test_feed_ignored_when_not_newer(self):
        with tempfile.TemporaryDirectory() as t:
            hist = {'overrides': {}, 'revisions': []}
            self.assertFalse(bo.apply_feed(feed_file(t, '2026-10', 762.765, 509.392), '2026-11', hist, '2026-12-05'))
            self.assertEqual(hist['revisions'], [])

    def test_new_month_and_revision_logged_once(self):
        with tempfile.TemporaryDirectory() as t:
            hist = {'overrides': {}, 'revisions': []}
            f = feed_file(t, '2026-12', 760.0, 540.0, prev=('2026-11', 755.5, 565.0))
            self.assertTrue(bo.apply_feed(f, '2026-11', hist, '2027-01-05'))
            self.assertEqual(hist['overrides']['2026-12']['data_status'], 'estimate')
            self.assertEqual(hist['overrides']['2026-11']['data_status'], 'reported')
            rev = [(r['reference_period'], r['field'], r['old'], r['new']) for r in hist['revisions']]
            self.assertIn(('2026-12', 'oil', None, 760.0), rev)
            self.assertEqual(len(hist['revisions']), 4)
            self.assertTrue(all(r['source_url'] and r['unit'] and r['detected_on'] for r in hist['revisions']))
            self.assertFalse(bo.apply_feed(f, '2026-11', hist, '2027-01-06'))  # chạy lại không thêm revision
            self.assertEqual(len(hist['revisions']), 4)
            f2 = feed_file(t, '2026-12', 761.5, 540.0, prev=('2026-11', 755.5, 565.0))  # NSO sửa số ước tính tháng 12
            self.assertTrue(bo.apply_feed(f2, '2026-11', hist, '2027-01-20'))
            self.assertEqual(hist['revisions'][-1]['old'], 760.0)
            self.assertEqual(hist['revisions'][-1]['new'], 761.5)


if __name__ == '__main__':
    unittest.main()
