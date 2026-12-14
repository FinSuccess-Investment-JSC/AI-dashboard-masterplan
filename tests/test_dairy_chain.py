"""Sữa › Chuỗi giá trị (sua-01): data/dairy/chain/*.json dựng được, data/dairy-chain.js khớp nguồn, mọi nguồn có https."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/chain'
OUT = ROOT / 'data/dairy-chain.js'


def load_builder():
    spec = importlib.util.spec_from_file_location('bdc', ROOT / 'scripts/build_dairy_chain.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def page_payload():
    m = re.search(r'window\.DAIRY_CHAIN = (\{.*\});\s*$', OUT.read_text(encoding='utf-8'), re.S)
    return json.loads(m.group(1))


class DairyChain(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        before = OUT.read_text(encoding='utf-8') if OUT.exists() else ''
        self.assertEqual(load_builder().main(), 0)
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        self.assertEqual(strip(OUT.read_text(encoding='utf-8')), strip(before), 'data/dairy-chain.js chưa dựng lại sau khi sửa JSON')

    def test_sources_https(self):
        def walk(x):
            if isinstance(x, dict):
                if 'source_url' in x:
                    self.assertTrue(str(x['source_url']).startswith('https://'), x.get('source_name'))
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        walk(page_payload())

    def test_market_share_sums(self):
        for s in page_payload()['market_share'].get('segments', []):
            self.assertLessEqual(sum(b['value'] for b in s['brands'] if isinstance(b.get('value'), (int, float))), 100.5, s['key'])

    def test_bad_data_rejected(self):
        m = load_builder()
        d, errs = m.build()
        self.assertEqual(errs, [])
        bad = json.loads(json.dumps(d))
        bad['market_share']['segments'] = [{'key': 'all', 'basis': 'value', 'data_type': 'actual', 'source_name': 'x', 'source_url': 'http://x',
                                            'last_verified': '2026-12-11', 'brands': [{'brand': 'A', 'value': 70}, {'brand': 'B', 'value': 40}]}]
        bad['series']['series'] = [{'key': 'k', 'data_type': 'guess', 'source_name': 'x', 'source_url': 'https://x', 'last_verified': 'hôm nay',
                                    'observations': [{'period': '2026-13', 'value': 'a'}]}]
        e = ' | '.join(m.check(bad))
        for frag in ('https', '> 100,5', 'data_type', 'last_verified', 'kỳ sai', 'giá trị không hợp lệ'):
            self.assertIn(frag, e)


if __name__ == '__main__':
    unittest.main()
