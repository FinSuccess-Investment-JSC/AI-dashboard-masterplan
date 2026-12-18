"""Sữa › Nguồn sữa nguyên liệu: data/dairy/supply/*.json dựng được, data/dairy-supply.js khớp nguồn, mọi nguồn có https."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/supply'
OUT = ROOT / 'data/dairy-supply.js'


def load_builder():
    spec = importlib.util.spec_from_file_location('bds', ROOT / 'scripts/build_dairy_supply.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def page_payload():
    m = re.search(r'window\.DAIRY_SUPPLY = (\{.*\});\s*$', OUT.read_text(encoding='utf-8'), re.S)
    return json.loads(m.group(1))


class DairySupply(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        before = OUT.read_text(encoding='utf-8')
        self.assertEqual(load_builder().main(), 0)
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        self.assertEqual(strip(OUT.read_text(encoding='utf-8')), strip(before), 'data/dairy-supply.js chưa dựng lại sau khi sửa JSON')

    def test_js_matches_sources(self):
        p = page_payload()
        for n in ('herd_milk', 'imports', 'self_sufficiency', 'farms'):
            self.assertEqual(p[n], json.loads((IN / f'{n}.json').read_text(encoding='utf-8')), n)

    def test_sources_https_and_verified(self):
        def walk(x):
            if isinstance(x, dict):
                if 'source_url' in x:
                    self.assertTrue(x['source_url'].startswith('https://'), x.get('source_name'))
                    self.assertTrue(x.get('source_name'))
                    # Ngày kiểm hợp lệ, không sớm hơn mốc dựng 02/12/2026 (nguồn được kiểm lại, vd 18/12/2026) — không chốt cứng một ngày.
                    self.assertRegex(x.get('last_verified') or '', r'^\d{4}-\d{2}-\d{2}$')
                    self.assertGreaterEqual(x['last_verified'], '2026-12-02')
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        for f in IN.glob('*.json'):
            walk(json.loads(f.read_text(encoding='utf-8')))

    def test_no_gaps_filled_with_zero(self):
        d = json.loads((IN / 'imports.json').read_text(encoding='utf-8'))
        for s in [d['total']] + d['markets']:
            self.assertTrue(all(o['value'] > 0 for o in s['observations']), s['key'])

    def test_bad_data_rejected(self):
        m = load_builder()
        d, errs = m.build()
        self.assertEqual(errs, [])
        bad = json.loads(json.dumps(d['herd_milk']))
        bad['series'][0]['observations'].append(dict(bad['series'][0]['observations'][0]))
        bad['series'][0]['source_url'] = 'http://x'
        errs = []
        m.check_src('herd', bad['series'][0], errs); m.check_obs('herd', bad['series'][0]['observations'], 'year', errs)
        self.assertTrue(any('https' in e for e in errs) and any('trùng' in e for e in errs))


if __name__ == '__main__':
    unittest.main()
