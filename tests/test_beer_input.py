"""Bia › Đầu vào & chi phí: build_beer_input.py chạy được, data/beer-input.js khớp nguồn, mọi nguồn https."""
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/beer/input'


def load_js():
    txt = (ROOT / 'data/beer-input.js').read_text(encoding='utf-8')
    return json.loads(txt.split('window.BEER_INPUT = ', 1)[1].rstrip().rstrip(';'))


class BeerInputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        spec = importlib.util.spec_from_file_location('build_beer_input', ROOT / 'scripts/build_beer_input.py')
        cls.mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.mod)

    def test_build_returns_zero_and_js_matches_sources(self):
        self.assertEqual(self.mod.build(), 0)
        d = load_js()
        src = {n: json.loads((IN / n).read_text(encoding='utf-8')) for n in ('prices.json', 'malt_imports.json', 'cost_structure.json', 'tax_scenario.json')}
        self.assertEqual(d['prices'], src['prices.json']['series'])
        self.assertEqual(d['malt'], src['malt_imports.json']['observations'])
        self.assertEqual(d['cost'], src['cost_structure.json']['observations'])
        self.assertEqual(d['tax'], src['tax_scenario.json'])

    def test_every_source_is_https(self):
        d = load_js()
        rows = d['prices'] + d['malt'] + d['cost'] + d['tax']['ttdb'] + [d['tax']['vat']]
        for o in rows:
            with self.subTest(o.get('key') or o.get('year')):
                self.assertTrue(o['source_url'].startswith('https://'))
                self.assertTrue(o['source_name'])

    def test_monthly_prices_sorted_positive(self):
        for s in load_js()['prices']:
            ps = [r['period'] for r in s['records']]
            self.assertEqual(ps, sorted(set(ps)), s['key'])
            self.assertTrue(all(r['value'] > 0 for r in s['records']), s['key'])

    def test_cost_has_all_elements_per_year(self):
        d = load_js()
        seen = {(o['ticker'], o['year'], o['element']) for o in d['cost']}
        for tk, y, _ in seen:
            for e in d['cost_elements']:
                self.assertIn((tk, y, e), seen)

    def test_ttdb_schedule(self):
        rates = {o['year']: o['rate'] for o in load_js()['tax']['ttdb']}
        self.assertEqual(rates, {2026: 65, 2027: 70, 2028: 75, 2029: 80, 2030: 85, 2031: 90})


if __name__ == '__main__':
    unittest.main()
