"""Kiểm nạp dữ liệu tháng theo cảng vụ hàng hải (Cảng, 07/12/2026): checklist nghiệm thu, null không thành 0, tháng mở."""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_port_authority as b  # noqa: E402


class PortAuthorityData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = json.loads(b.CATALOG.read_text(encoding='utf-8'))
        cls.periods, cls.data = b.load_wide()
        cls.records = b.to_long(cls.periods, cls.data, cls.catalog)
        cls.rec = {(r['port_authority_id'], r['period']): r for r in cls.records}

    def test_staging_checklist_passes(self):
        self.assertEqual(b.validate(self.periods, self.data, self.catalog), [])

    def test_shape_and_counts(self):
        self.assertEqual(len(self.catalog), 14)
        self.assertEqual(len(self.periods), 37)
        self.assertEqual((self.periods[0], self.periods[-1]), ('2023-12', '2026-12'))
        self.assertEqual(len(self.records), 518)
        self.assertEqual(sum(r['value'] is not None for r in self.records), 402)
        self.assertEqual(sum(r['value'] is None for r in self.records), 116)

    def test_unique_key(self):
        keys = {(r['port_authority_id'], r['period'], r['metric_id']) for r in self.records}
        self.assertEqual(len(keys), 518)

    def test_null_never_zero(self):
        self.assertFalse([r for r in self.records if r['value'] == 0])
        for r in self.records:
            self.assertEqual(r['data_status'] == 'missing', r['value'] is None)
        self.assertIsNone(self.rec[('THAI_BINH', '2026-12')]['value'])
        self.assertIsNone(self.rec[('THAI_BINH', '2025-09')]['value'])

    def test_spot_values_exact(self):
        v = lambda i, p: self.rec[(i, p)]['value']
        self.assertEqual(v('HAI_PHONG', '2023-12'), 11580558)
        self.assertEqual(v('HAI_PHONG', '2026-11'), 15927501)
        self.assertEqual(v('HAI_PHONG', '2026-12'), 3706172)
        self.assertEqual(v('THANH_HOA', '2026-11'), 4315006.15)
        self.assertEqual(v('THAI_BINH', '2025-10'), 3363.73)
        self.assertEqual(v('HO_CHI_MINH', '2025-07'), 19599534)
        self.assertEqual(v('HO_CHI_MINH', '2025-08'), 45716466)

    def test_open_month_only_2026_12(self):
        open_rows = [r for r in self.records if r['period_status'] == 'open_month']
        self.assertEqual(len(open_rows), 14)
        self.assertEqual({r['period'] for r in open_rows}, {'2026-12'})
        self.assertEqual(sum(r['value'] is not None for r in open_rows), 13)
        self.assertEqual(sum(r['value'] is None for r in open_rows), 1)

    def test_unverified_metadata_not_assumed(self):
        for r in self.records:
            self.assertIsNone(r['unit'])
            self.assertIsNone(r['source_url'])
            self.assertIsNone(r['publication_date'])
            self.assertEqual(r['verification_status'], 'unverified')
            self.assertEqual(r['metric_id'], 'port_authority_reported_value_unverified')

    def test_mom_scan_excludes_open_month_and_gaps(self):
        hits = b.scan_mom(self.periods, self.data, '2026-12')
        self.assertFalse([h for h in hits if h['period'] == '2026-12'])
        # THAI_BINH có null trước 2025-10: tháng đầu có số không có kỳ liền trước nên không thể tính MoM
        self.assertFalse([h for h in hits if h['id'] == 'THAI_BINH' and h['period'] == '2025-10'])
        hcm = [h for h in hits if h['id'] == 'HO_CHI_MINH' and h['period'] == '2025-08']
        self.assertEqual(len(hcm), 1)
        self.assertAlmostEqual(hcm[0]['mom'], 1.3326, places=3)


class PortAuthorityValidation(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads(b.CATALOG.read_text(encoding='utf-8'))
        self.periods, self.data = b.load_wide()

    def test_changed_value_is_rejected(self):
        d = copy.deepcopy(self.data)
        d['HAI_PHONG'][-2] = 1
        self.assertTrue(b.validate(self.periods, d, self.catalog))

    def test_null_replaced_by_zero_is_rejected(self):
        d = copy.deepcopy(self.data)
        d['THAI_BINH'][0] = 0
        self.assertTrue(b.validate(self.periods, d, self.catalog))

    def test_missing_month_is_rejected(self):
        d = {k: v[:-1] for k, v in self.data.items()}
        self.assertTrue(b.validate(self.periods[:-1], d, self.catalog))

    def test_parse_number_keeps_value(self):
        self.assertIsNone(b.parse_number(''))
        self.assertEqual(b.parse_number('4315006.15'), 4315006.15)
        self.assertIsInstance(b.parse_number('11580558'), int)
        with self.assertRaises(ValueError):
            b.parse_number('1.234,5')

    def test_trailing_comma_row_length_checked(self):
        import tempfile
        with tempfile.TemporaryDirectory() as t:
            p = Path(t) / 'x.csv'
            p.write_text('port_authority_id,2023-12,2024-01\nA,1\n', encoding='utf-8')
            with self.assertRaises(ValueError):
                b.load_wide(p)


class PortAuthorityOutputs(unittest.TestCase):
    def test_built_files_match_source(self):
        store = json.loads(b.OUT_JSON.read_text(encoding='utf-8'))
        self.assertEqual(len(store['records']), 518)
        periods, data = b.load_wide()
        wide = {}
        for r in store['records']:
            wide.setdefault(r['port_authority_id'], {})[r['period']] = r['value']
        for pid, vals in data.items():
            self.assertEqual([wide[pid][p] for p in periods], vals)
        js = b.OUT_JS.read_text(encoding='utf-8')
        self.assertTrue(js.startswith('window.PORT_AUTHORITY = '))
        bundle = json.loads(js[len('window.PORT_AUTHORITY = '):].rstrip().rstrip(';'))
        self.assertEqual(bundle['periods'], periods)
        for a in bundle['authorities']:
            self.assertEqual(a['values'], data[a['id']])


if __name__ == '__main__':
    unittest.main()
