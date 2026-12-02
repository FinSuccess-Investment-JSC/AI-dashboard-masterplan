"""Bia, Sữa › Tổng quan ngành: build_sector_overview_bs.py chạy được, data/<ngành>-overview.js khớp nguồn, mọi nguồn https."""
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VARS = {'beer': 'BEER_OVERVIEW', 'dairy': 'DAIRY_OVERVIEW'}


def load_js(sector):
    txt = (ROOT / f'data/{sector}-overview.js').read_text(encoding='utf-8')
    return json.loads(txt.split(f'window.{VARS[sector]} = ', 1)[1].rstrip().rstrip(';'))


def src(sector, name):
    return json.loads((ROOT / f'data/{sector}/overview/{name}').read_text(encoding='utf-8'))


class OverviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        spec = importlib.util.spec_from_file_location('build_sector_overview_bs', ROOT / 'scripts/build_sector_overview_bs.py')
        cls.mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.mod)
        assert cls.mod.build() == 0

    def test_js_matches_sources(self):
        for s in VARS:
            with self.subTest(s):
                d = load_js(s)
                d.pop('built_at')
                self.assertEqual(d['plans'], src(s, 'plans.json')['rows'])
                self.assertEqual(d['targets'], src(s, 'targets.json')['rows'])
                self.assertEqual(d['chain'], src(s, 'chain.json'))

    def test_every_source_is_https(self):
        for s in VARS:
            d = load_js(s)
            for o in d['plans'] + d['targets'] + [d['chain']]:
                with self.subTest(s, o=o.get('ticker') or o.get('metric') or 'chain'):
                    self.assertTrue(o['source_url'].startswith('https://'))
                    self.assertTrue(o['source_name'])
                    self.assertRegex(o['last_verified'], r'^\d{4}-\d{2}-\d{2}$')

    def test_plan_has_revenue_and_npat_per_ticker(self):
        for s in VARS:
            got = {(o['ticker'], o['metric']) for o in load_js(s)['plans']}
            for tk in {t for t, _ in got}:
                self.assertIn((tk, 'revenue'), got)
                self.assertIn((tk, 'npat'), got)

    def test_listed_tickers_exist_in_financials(self):
        for s in VARS:
            fin = {c['ticker'] for c in json.loads((ROOT / f'data/{s}-financials.json').read_text(encoding='utf-8'))['companies']}
            d = load_js(s)
            for t in [o['ticker'] for o in d['plans']] + [n['ticker'] for l in d['chain']['lanes'] for n in l['nodes'] if n.get('ticker')]:
                self.assertIn(t, fin)

    def test_rejects_bad_source(self):
        errs = []
        self.mod.check_src({'source_name': 'x', 'source_url': 'http://a', 'last_verified': '2026-13-01'}, 't', errs)
        self.assertEqual(len(errs), 2)

    def test_known_targets(self):
        b = {o['year']: o['value'] for o in load_js('beer')['targets'] if o['metric'] == 'beer_output'}
        self.assertEqual(b, {2020: 4100, 2025: 4600, 2035: 5500})
        d = {o['year']: o['value'] for o in load_js('dairy')['targets'] if o['metric'] == 'milkpowder_output'}
        self.assertEqual(d, {2030: 245, 2045: 415})


if __name__ == '__main__':
    unittest.main()
