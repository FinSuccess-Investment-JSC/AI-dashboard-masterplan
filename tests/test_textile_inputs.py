"""Dệt may · Đầu vào (3.1 nhập khẩu, 3.2 chi phí sản xuất): dataset, lịch sử Hải quan, bố cục trang."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_textile_inputs as B  # noqa: E402


class TextileInputsTests(unittest.TestCase):
    def setUp(self):
        self.src = json.loads(B.SRC.read_text(encoding='utf-8'))

    def test_dataset_valid_and_built(self):
        self.assertEqual(B.validate(self.src), [])
        m = re.match(r'window\.TEXTILE_INPUTS = (.*);\n$', B.OUT.read_text(encoding='utf-8'), re.S)
        self.assertEqual(json.loads(m.group(1)), self.src)

    def test_wage_known_points(self):
        w = {r['effective']: r for r in self.src['vietnam_regional_minimum_wage']['records']}
        self.assertEqual([w['2022-07-01'][k] for k in ('r1', 'r2', 'r3', 'r4')], [4680000, 4160000, 3640000, 3250000])
        self.assertEqual(w['2026-01-01']['r1'], 5310000)
        self.assertEqual(w['2027-01-01']['status'], 'Đã ban hành, chưa có hiệu lực')

    def test_tariff_structure_change_flagged(self):
        t = self.src['vietnam_industrial_electricity_tariff']
        self.assertEqual([r['regime'] for r in t['records']][-1], 'new')
        self.assertEqual({r['regime'] for r in t['records'][:-1]}, {'old'})
        self.assertNotEqual(t['levels']['old']['v110'], t['levels']['new']['v110'])

    def test_cpi_excludes_unverified_month(self):
        c = self.src['vietnam_cpi_index']
        self.assertEqual(c['records'][-1]['period'], '2026-10')
        self.assertEqual(c['excluded'][0]['period'], '2026-11')

    def test_income_series_keep_scope_and_not_merged(self):
        keys = [s['key'] for s in self.src['textile_average_worker_income']['series']]
        self.assertEqual(len(keys), len(set(keys)))
        for s in self.src['textile_average_worker_income']['series']:
            self.assertTrue(s['scope'] and s['definition'])
        self.assertIn('không phải số toàn ngành', self.src['textile_average_worker_income']['claim_checked']['result'].lower())

    def test_rejects_bad_data(self):
        bad = json.loads(json.dumps(self.src))
        bad['vietnam_regional_minimum_wage']['records'][3]['r2'] = bad['vietnam_regional_minimum_wage']['records'][3]['r1'] + 1
        bad['vietnam_industrial_electricity_tariff']['records'][0]['v110']['off'] = 9999
        bad['vietnam_cpi_index']['records'].pop(5)
        errs = B.validate(bad)
        self.assertTrue(any('lương' in e for e in errs))
        self.assertTrue(any('điện' in e for e in errs))
        self.assertTrue(any('CPI' in e for e in errs))

    def test_customs_history_and_public_data(self):
        h = json.loads((ROOT / 'data/raw/public/customs-history.json').read_text(encoding='utf-8'))
        for k in ('imp_fabric', 'imp_cotton', 'imp_yarn', 'imp_materials', 'imports'):
            self.assertEqual(len(h['series'][k]), 48, k)
        # tổng nhập khẩu cả nước từng năm khớp số công bố (±1%): 2015 165,8; 2016 174,8; 2017 213,2; 2018 237,0 tỷ USD
        for y, tot in {2015: 165.8, 2016: 174.8, 2017: 213.2, 2018: 237.0}.items():
            s = sum(v for m, v in h['series']['imports'].items() if m.startswith(str(y))) / 1000
            self.assertAlmostEqual(s / tot, 1, delta=0.01, msg=y)
        pub = json.loads((ROOT / 'data/textile-public-data.json').read_text(encoding='utf-8'))['blocks']['macro']['series']
        for k in ('imp_fabric', 'imp_cotton', 'imp_yarn', 'imp_materials'):
            r = pub[k]['records']
            self.assertEqual(r[0]['date'], '2015-01-01', k)
            self.assertEqual(len({x['date'] for x in r}), len(r), k)
            self.assertTrue(any(x['date'] == '2025-01-01' for x in r), k)

    def test_page_layout(self):
        html = (ROOT / 'Det-may' / 'index.html').read_text(encoding='utf-8')
        self.assertNotIn('data-block-id="dm-14"', html)
        for b, i in (('dm-07', 'chImport'), ('dm-48', 'chImpYoy'), ('dm-49', 'chMinWage'), ('dm-50', 'chIncome'), ('dm-51', 'chPower'), ('dm-52', 'chCostIdx')):
            self.assertRegex(html, rf'data-block-id="{b}"[\s\S]{{0,400}}id="{i}"')
        frame = (ROOT / 'Det-may' / 'app' / 'textile-frame.js').read_text(encoding='utf-8')
        self.assertIn("grid: {ids: ['dm-07', 'dm-48']", frame)
        self.assertIn("grid: {ids: ['dm-49', 'dm-50', 'dm-51', 'dm-52']", frame)
        self.assertIn('Nguyên liệu và chi phí sản xuất', frame)
        reg = (ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8')
        self.assertIn('"textile.inputs"', reg)
        self.assertNotIn('"dm-14"', reg)


if __name__ == '__main__':
    unittest.main()
