import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_shrimp_policy as bp  # noqa: E402


class ShrimpPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Tôm: dữ liệu hợp lệ, bản build khớp JSON, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(bp.SRC.read_text(encoding='utf-8'))

    def test_data_valid(self):
        self.assertEqual(bp.validate(self.data), [])

    def test_built_js_matches_json(self):
        text = bp.OUT.read_text(encoding='utf-8')
        self.assertTrue(text.startswith('/* Sinh tự động'))
        built = json.loads(text[text.index('window.SHRIMP_POLICY=') + len('window.SHRIMP_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual(built, self.data)

    def test_final_results_match_federal_register(self):
        # Kết quả cuối kỳ rà soát 2024-2025 (FR 2026-22660, 06/11/2026): Fimex 10,71 · STAPIMEX 6,36 · mức riêng 7,59 · toàn quốc 25,76.
        last = self.data['ad_periods'][-1]
        self.assertEqual((last['p'], last['doc'], last['sep']), ('2024-2025', '2026-22660', 7.59))
        ex = {x['k']: x['pts'] for x in self.data['ad_exporters']}
        self.assertEqual(ex['fimex']['2024-2025'][0], 10.71)
        self.assertEqual(ex['stapimex']['2024-2025'][0], 6.36)
        self.assertEqual(self.data['wide'], 25.76)

    def test_page_and_registry(self):
        page = (ROOT / 'Tom' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/shrimp-policy.js', 'app/shrimp-policy.css', '../data/shrimp-policy.js'):
            self.assertRegex(page, re.escape(name) + r'\?v=[0-9a-f]{12}"')
        self.assertLess(page.index('app/shrimp-policy.js'), page.index('app/seafood-frame.js'))
        js = (ROOT / 'Tom' / 'app' / 'shrimp-policy.js').read_text(encoding='utf-8')
        blocks = sorted(set(re.findall(r"card\('(ts-cs-\d\d)'", js)))
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'ts-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertEqual(blocks, sorted(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
