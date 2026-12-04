import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_auto_policy as bp  # noqa: E402


class AutoPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Ô tô - Xe máy: dữ liệu hợp lệ, bản build khớp JSON, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(bp.SRC.read_text(encoding='utf-8'))

    def test_data_valid(self):
        self.assertEqual(bp.validate(self.data), [])

    def test_built_js_matches_json(self):
        text = bp.OUT.read_text(encoding='utf-8')
        self.assertTrue(text.startswith('/* Sinh tự động'))
        built = json.loads(text[text.index('window.AUTO_POLICY=') + len('window.AUTO_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual([m['id'] for m in built['modules']], [m['id'] for m in self.data['modules']])
        self.assertEqual(built['groups'], self.data['groups'])
        self.assertTrue(all(m['viz'][0]['source'] for m in built['modules']))

    def test_insight_needs_number(self):
        data = json.loads(json.dumps(self.data))
        data['modules'][0]['insight'] = 'Không có con số nào'
        self.assertTrue(any('nhận định' in e for e in bp.validate(data)))

    def test_page_and_registry(self):
        page = (ROOT / 'O-to-xe-may' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/auto-policy.js', 'app/auto-policy.css', '../data/auto-policy.js'):
            self.assertRegex(page, re.escape(name) + r'\?v=[0-9a-f]{12}"')
        self.assertIn("d.id = 'auto-policy'", (ROOT / 'O-to-xe-may' / 'app' / 'auto-config.js').read_text(encoding='utf-8'))
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'oto-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertEqual({m['block'] for m in self.data['modules']}, set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
