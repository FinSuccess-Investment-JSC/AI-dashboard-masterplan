"""Database chính sách Bia, Sữa (data/<ngành>/policy/) dựng được, khớp file JS, nguồn https, không trường đánh giá đầu tư."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('bsp', ROOT / 'scripts/build_sector_policy.py')
bsp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bsp)


class SectorPolicyDB(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        for key, (src, out, var) in bsp.SECTORS.items():
            with self.subTest(key=key):
                p = ROOT / out
                before = p.read_text(encoding='utf-8')
                self.assertEqual(bsp.main([key]), 0)
                after = p.read_text(encoding='utf-8')
                self.assertIn(f'window.{var} = ', after)
                self.assertEqual(strip(after), strip(before), f'{out} chưa dựng lại sau khi sửa JSON')

    def test_no_rating_fields_and_sources(self):
        for key, (src, out, var) in bsp.SECTORS.items():
            d = ROOT / src
            txt = ''.join(p.read_text(encoding='utf-8') for p in d.glob('*.json'))
            for k in ('bullish', 'bearish', 'impact_score', 'investment_rating'):
                self.assertNotIn(f'"{k}"', txt)
            for doc in json.loads((d / 'documents.json').read_text(encoding='utf-8')):
                self.assertTrue(doc['source_url'].startswith('https://'), f"{key} {doc['document_id']}")
            for ind in json.loads((d / 'config.json').read_text(encoding='utf-8'))['indicators']:
                self.assertTrue(ind['source_url'].startswith('https://'), f"{key} {ind['indicator_id']}")


if __name__ == '__main__':
    unittest.main()
