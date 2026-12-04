"""Kiểm dữ liệu Fleet & Charter Tracker HAH (Cảng › 3.4, 04/12/2026)."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_port_hah as b  # noqa: E402


class PortHahData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fleet, cls.nb = b.load('fleet_master.json', []), b.load('newbuild_pipeline.json', [])
        cls.ct, cls.rates = b.load('charter_contracts.json', []), b.load('charter_market_rates.json', [])

    def test_checks_pass(self):
        self.assertEqual(b.check(self.fleet, self.nb, self.ct, self.rates), [])

    def test_newbuild_totals(self):
        self.assertEqual(len(self.nb), 10)
        self.assertEqual(sum(n['capacity_teu'] for n in self.nb), 44200)

    def test_equity_equivalent_added_capacity(self):
        eq = sum(n['capacity_teu'] * n['economic_interest_pct'] / 100 for n in self.nb)
        self.assertAlmostEqual(eq, 26400, delta=1)

    def test_contracts_reference_fleet(self):
        ids = {v['vessel_id'] for v in self.fleet}
        for c in self.ct:
            self.assertIn(c['vessel_id'], ids)

    def test_no_renewal_row_without_confirmed_terms(self):
        # Chưa có giá, ngày từng tàu sau tái ký: không được có dòng hợp đồng mới mang giá bình quân của 3 tàu.
        for c in self.ct:
            if c.get('data_status') != 'broker_report' and c.get('renewal_status') == 'renewed':
                self.assertIsNotNone(c.get('start_date'))

    def test_no_freight_index_in_charter_rates(self):
        for r in self.rates:
            if r.get('unit') == 'USD/day':
                self.assertNotRegex(str(r.get('source', '')).lower(), r'scfi|ccfi|wci|drewry')

    def test_page_and_registry(self):
        html = (ROOT / 'Cang-bien/index.html').read_text(encoding='utf-8')
        reg = json.loads((ROOT / 'updates/registry.json').read_text(encoding='utf-8'))
        covered = {x for i in reg['items'] for x in i['where'].get('blocks', [])}
        for blk in ('cg-16', 'cg-76', 'cg-77', 'cg-78'):
            self.assertIn(f'data-block-id="{blk}"', html)
            self.assertIn(blk, covered)
        self.assertIn('port-hah.js', html)


if __name__ == '__main__':
    unittest.main()
