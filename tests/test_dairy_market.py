"""Sữa › Thị trường & tiêu dùng: data/dairy/market/*.json dựng được, data/dairy-market.js khớp nguồn, mọi nguồn có https."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/market'
OUT = ROOT / 'data/dairy-market.js'
FILES = ('demography', 'consumption', 'market_growth', 'vnm_geo')


def load_builder():
    spec = importlib.util.spec_from_file_location('bdm', ROOT / 'scripts/build_dairy_market.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def page_payload():
    m = re.search(r'window\.DAIRY_MARKET = (\{.*\});\s*$', OUT.read_text(encoding='utf-8'), re.S)
    return json.loads(m.group(1))


class DairyMarket(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        before = OUT.read_text(encoding='utf-8')
        self.assertEqual(load_builder().main(), 0)
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        self.assertEqual(strip(OUT.read_text(encoding='utf-8')), strip(before), 'data/dairy-market.js chưa dựng lại sau khi sửa JSON')

    def test_js_matches_sources(self):
        p = page_payload()
        for n in FILES:
            self.assertEqual(p[n], json.loads((IN / f'{n}.json').read_text(encoding='utf-8')), n)

    def test_sources_https_and_verified(self):
        def walk(x):
            if isinstance(x, dict):
                if 'source_url' in x:
                    self.assertTrue(x['source_url'].startswith('https://'), x.get('source_name'))
                if 'source_name' in x:
                    # Ngày kiểm hợp lệ, không sớm hơn lần rà soát đầu 02/12/2026 (nguồn được kiểm lại thì ngày tăng).
                    self.assertRegex(x.get('last_verified') or '', r'^\d{4}-\d{2}-\d{2}$')
                    self.assertGreaterEqual(x['last_verified'], '2026-12-02')
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        for f in IN.glob('*.json'):
            walk(json.loads(f.read_text(encoding='utf-8')))

    def test_no_projection_years(self):
        d = json.loads((IN / 'consumption.json').read_text(encoding='utf-8'))
        for s in d['series']:
            self.assertLessEqual(max(o['period'] for o in s['observations']), '2024', s['key'])

    def test_bad_data_rejected(self):
        m = load_builder()
        d, errs = m.build()
        self.assertEqual(errs, [])
        bad = json.loads(json.dumps(d['demography']['series'][0]))
        bad['observations'].append(dict(bad['observations'][0]))
        bad['source_url'] = 'http://x'
        errs = []
        m.check_src('x', bad, errs); m.check_obs('x', bad['observations'], False, errs)
        self.assertTrue(any('https' in e for e in errs) and any('trùng' in e for e in errs))


if __name__ == '__main__':
    unittest.main()
