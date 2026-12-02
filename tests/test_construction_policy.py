import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ConstructionPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Xây dựng: bản build khớp nguồn, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'data/construction/policy.json').read_text(encoding='utf-8'))

    def test_build_ok_and_matches(self):
        before = (ROOT / 'data/xd-policy.js').read_bytes()
        subprocess.run([sys.executable, str(ROOT / 'scripts/build_construction_policy.py')], check=True, capture_output=True, env={**__import__('os').environ, 'PYTHONUTF8': '1'})
        self.assertEqual(before, (ROOT / 'data/xd-policy.js').read_bytes())
        text = before.decode('utf-8')
        built = json.loads(text[text.index('window.XD_POLICY=') + len('window.XD_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual([m['id'] for m in built['modules']], [m['id'] for m in self.data['modules']])
        self.assertNotRegex(text, r'\{[a-z_0-9]+\}')

    def test_page_and_registry(self):
        page = (ROOT / 'Xay-dung' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/xd-policy.js', 'app/xd-policy.css', '../data/xd-policy.js'):
            self.assertRegex(page, re.escape(name))
        self.assertIn('id="xd-policy"', page)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'xd-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertTrue({m['block'] for m in self.data['modules']} <= set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
