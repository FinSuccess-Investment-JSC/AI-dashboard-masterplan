"""Database chính sách Bán lẻ (data/retail/policy/) dựng được, khóa tham chiếu đủ, không trường đánh giá đầu tư."""
import importlib.util, json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class RetailPolicyDB(unittest.TestCase):
    def test_build_ok_and_in_sync(self):
        spec = importlib.util.spec_from_file_location('brp', ROOT / 'scripts/build_retail_policy.py')
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        out = ROOT / 'data/retail-policy.js'
        before = out.read_text(encoding='utf-8')
        self.assertEqual(m.main(), 0)
        strip = lambda s: re.sub(r'"built_at":"[^"]*"', '', s)
        self.assertEqual(strip(out.read_text(encoding='utf-8')), strip(before), 'data/retail-policy.js chưa dựng lại sau khi sửa JSON')

    def test_no_rating_fields_and_sources(self):
        d = ROOT / 'data/retail/policy'
        txt = ''.join(p.read_text(encoding='utf-8') for p in d.glob('*.json'))
        for k in ('bullish', 'bearish', 'impact_score', 'investment_rating'):
            self.assertNotIn(f'"{k}"', txt)
        for doc in json.loads((d / 'documents.json').read_text(encoding='utf-8')):
            self.assertTrue(doc['source_url'].startswith('https://'), doc['document_id'])


if __name__ == '__main__':
    unittest.main()
