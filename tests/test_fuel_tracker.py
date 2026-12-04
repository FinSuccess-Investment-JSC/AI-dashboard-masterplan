"""Vietnam Fuel Distribution Tracker (Dầu khí 05): quy tắc status, không biến null thành 0, loại số của PTH khỏi PLX."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_fuel_tracker as bf  # noqa: E402


class FuelTrackerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.o = bf.build()

    def rows(self, g):
        return self.o[g]

    def test_missing_stays_null_and_never_charted(self):
        for g in bf.SHEETS.values():
            for r in self.rows(g):
                if r['status'] == 'missing':
                    self.assertIsNone(r['value'])
                    self.assertFalse(r['chart'])

    def test_conflict_and_excluded_rows_not_charted(self):
        bad = [r for g in bf.SHEETS.values() for r in self.rows(g) if r['status'] in ('conflict', 'exclude_from_PLX', 'not_applicable')]
        self.assertTrue(bad)
        self.assertFalse(any(r['chart'] for r in bad))
        pth = [r for r in self.rows('volumes') if r['entity'] == 'PTH']
        self.assertTrue(pth and not any(r['chart'] for r in pth))  # 29.006 m³ là PTS Hà Tây, không phải cấp tập đoàn PLX
        self.assertFalse(any(r['chart'] and r['entity'] == 'PLX' and r['value'] == 29006 for r in self.rows('volumes')))

    def test_2025_market_figures(self):
        m = {(r['metric'], r['unit']): r['value'] for r in self.rows('market') if r['period'] == '2025'}
        u = 'triệu m³/tấn'
        self.assertEqual(m[('consumption', u)], 26.4)
        self.assertEqual(m[('supply_traders', u)], 28.6)
        self.assertEqual(m[('supply_production_trade', u)], 29.8)
        self.assertEqual(m[('refinery_output', u)], 18.06)
        self.assertEqual(m[('refinery_domestic_sales', u)], 17.76)  # khác 18,06: hai chỉ tiêu riêng

    def test_plx_2025_geography_adds_up_and_retail_is_a_channel(self):
        p = {r['metric']: r['value'] for r in self.rows('volumes') if r['entity'] == 'PLX' and r['period'] == '2025'}
        self.assertEqual(p['sales_domestic'] + p['sales_international'] + p['sales_reexport_transit'], p['sales_total'])
        self.assertEqual(p['sales_total'], 17705010)
        self.assertEqual(p['sales_retail'], 7923048)

    def test_stores_986_not_in_data_and_2021_conflict_kept_in_raw(self):
        st = self.rows('stores')
        self.assertFalse(any(r['value'] == 986 for r in st))
        c21 = [r for r in st if r['period'] == '2021' and r['entity'] == 'OIL' and r['metric'] == 'stores_direct']
        self.assertEqual({r['value'] for r in c21}, {610.0, 611.0})
        self.assertFalse(any(r['chart'] for r in c21))

    def test_world_prices_26_11_from_official_notice(self):
        w = {r['product']: r['value'] for r in self.rows('world') if r['period'] == '2026-11-26' and r['metric'] == 'world_price_avg'}
        self.assertEqual((w['RON92'], w['RON95'], w['DO 0.05S']), (91.422, 94.314, 136.638))
        self.assertEqual(w['FO 180CST 3.5S'], 532.64)
        self.assertEqual(next(r['unit'] for r in self.rows('world') if r['product'] == 'FO 180CST 3.5S'), 'USD/tấn')

    def test_no_import_split_by_product_invented(self):
        self.assertTrue(all(r['value'] is None for r in self.rows('import_by_product')))

    def test_no_duplicates_and_history_range(self):
        for s in self.o['stats'].values():
            self.assertEqual(s['duplicates_dropped'], 0)
        im = self.o['import_monthly']
        self.assertEqual((im['months'][0], im['months'][-1]), ('2015-01', '2026-11'))  # T1/2025 thiếu biểu 2N, không nội suy


if __name__ == '__main__':
    unittest.main()
