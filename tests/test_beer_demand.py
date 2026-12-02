"""Bia › Thị trường & tiêu dùng: data/beer-demand.js dựng được từ data/beer/demand/*.json, khớp nguồn, mọi nguồn https."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_js():
    txt = (ROOT / 'data/beer-demand.js').read_text(encoding='utf-8')
    return json.loads(txt[txt.index('=') + 1:].strip().rstrip(';'))


class BeerDemand(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        spec = importlib.util.spec_from_file_location('bbd', ROOT / 'scripts/build_beer_demand.py')
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        out = ROOT / 'data/beer-demand.js'
        before = out.read_text(encoding='utf-8')
        self.assertEqual(m.main(), 0)
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        self.assertEqual(strip(out.read_text(encoding='utf-8')), strip(before), 'data/beer-demand.js chưa dựng lại sau khi sửa JSON')

    def test_matches_source_files(self):
        js = load_js()
        for p in (ROOT / 'data/beer/demand').glob('*.json'):
            if p.name == 'sources.json':
                continue
            d = json.loads(p.read_text(encoding='utf-8'))
            got = {(o['period'], o['entity']): o['value'] for o in js['datasets'][d['dataset']]['observations']}
            want = {(o['period'], o['entity']): o['value'] for o in d['observations']}
            self.assertEqual(got, want, p.name)

    def test_sources_https_and_verified(self):
        js = load_js()
        for k, s in js['sources'].items():
            self.assertTrue(s['url'].startswith('https://'), k)
            self.assertRegex(s['last_verified'], r'^\d{4}-\d{2}-\d{2}$', k)
        for name, d in js['datasets'].items():
            for o in d['observations']:
                self.assertTrue(o['source_url'].startswith('https://'), (name, o['period']))

    def test_no_filled_gaps(self):
        js = load_js()
        periods = {o['period'] for o in js['datasets']['consumption']['observations']}
        self.assertNotIn('2019', periods, 'Kirin không công bố số tuyệt đối 2019: không được điền')


if __name__ == '__main__':
    unittest.main()
