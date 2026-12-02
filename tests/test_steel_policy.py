import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_steel_policy as bp  # noqa: E402


class SteelPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Thép: dữ liệu hợp lệ, bản build khớp JSON, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(bp.SRC.read_text(encoding='utf-8'))

    def test_data_valid(self):
        self.assertEqual(bp.validate(self.data), [])

    def test_built_js_matches_json(self):
        text = bp.OUT.read_text(encoding='utf-8')
        self.assertTrue(text.startswith('window.STEEL_POLICY='))
        self.assertEqual(json.loads(text[len('window.STEEL_POLICY='):].rstrip().rstrip(';')), self.data)

    def test_insight_needs_number(self):
        data = json.loads(json.dumps(self.data))
        data['modules'][0]['insight'] = 'Không có con số nào'
        self.assertTrue(any('insight' in e for e in bp.validate(data)))

    def test_range_order(self):
        data = json.loads(json.dumps(self.data))
        data['modules'][0]['chart']['rows'][0]['low'] = 99
        self.assertTrue(any('dải' in e for e in bp.validate(data)))

    def test_page_and_registry(self):
        page = (ROOT / 'Thep' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/steel-policy.js', 'app/steel-policy.css', '../data/steel-policy.js'):
            self.assertRegex(page, re.escape(name) + r'\?v=[0-9a-f]{12}"')
        self.assertIn('id="steel-policy"', page)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if i['id'] == 'steel.policy')
        self.assertEqual({m['block'] for m in self.data['modules']}, set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
