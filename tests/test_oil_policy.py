import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_oil_policy as bp  # noqa: E402


class OilPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Dầu khí: dữ liệu hợp lệ, bản build khớp JSON, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(bp.SRC.read_text(encoding='utf-8'))

    def test_data_valid(self):
        self.assertEqual(bp.validate(self.data), [])

    def test_built_js_matches_json(self):
        text = bp.OUT.read_text(encoding='utf-8')
        self.assertTrue(text.startswith('window.OIL_POLICY='))
        self.assertEqual(json.loads(text[len('window.OIL_POLICY='):].rstrip().rstrip(';')), self.data)

    def test_insight_needs_number(self):
        data = json.loads(json.dumps(self.data))
        data['modules'][0]['insight'] = 'Không có con số nào'
        self.assertTrue(any('insight' in e for e in bp.validate(data)))

    def test_page_and_registry(self):
        page = (ROOT / 'Dau-khi' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/oil-policy.js', 'app/oil-policy.css', '../data/oil-policy.js'):
            self.assertRegex(page, re.escape(name) + r'\?v=[0-9a-f]{12}"')
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if i['id'] == 'oil.policy')
        self.assertEqual({m['block'] for m in self.data['modules']}, set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
