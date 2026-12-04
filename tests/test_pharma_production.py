"""Kiểm dữ liệu sub-tab Sản xuất dược (data/pharma-production.json) và script dựng."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data' / 'pharma-production.json').read_text(encoding='utf-8'))


class PharmaProductionData(unittest.TestCase):
    def test_metadata(self):
        for sid, s in D['series'].items():
            for k in ('series_id', 'unit', 'frequency', 'coverage', 'source', 'source_url', 'last_checked', 'methodology', 'data_status'):
                self.assertTrue(s.get(k), f'{sid} thiếu {k}')
            self.assertEqual(s['coverage']['to'], s['records'][-1][0])
            self.assertEqual(s['coverage']['points'], len(s['records']))

    def test_no_zero_fill(self):
        dates = [r[0] for r in D['series']['import_drugs']['records']]
        self.assertEqual(len(dates), len(set(dates)))
        self.assertTrue(all(isinstance(r[1], (int, float)) for s in D['series'].values() for r in s['records']))

    def test_origin_sums_to_total(self):
        tot = dict(D['series']['import_api']['records'])
        for d, cn, ind, other in D['origin']['records']:
            self.assertGreaterEqual(other, -1e-9)
            self.assertAlmostEqual(cn + ind + other, tot[d], places=4)

    def test_origin_nine_months_reference(self):
        rows = [r for r in D['origin']['records'] if '2026-01-01' <= r[0] <= '2026-09-01']
        total = sum(sum(r[1:]) for r in rows)
        self.assertAlmostEqual(sum(r[1] for r in rows) / total * 100, 76, delta=1)
        self.assertAlmostEqual(sum(r[2] for r in rows) / total * 100, 12.7, delta=0.5)

    def test_financial_subset(self):
        f = D['financial']
        self.assertEqual({c['ticker'] for c in f['companies']}, {'DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN'})
        for t, items in f['data'].items():
            for k, v in items.items():
                self.assertEqual(len(v), len(f['periods']), f'{t}.{k}')


if __name__ == '__main__':
    unittest.main()
