import json
import os
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class RealestatePolicyTest(unittest.TestCase):
    """Sub-tab Chính sách của BĐS dân cư: bản build khớp nguồn, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'data/realestate/policy.json').read_text(encoding='utf-8'))

    def test_build_ok_and_matches(self):
        before = (ROOT / 'data/realestate-policy.js').read_bytes()
        subprocess.run([sys.executable, str(ROOT / 'scripts/build_realestate_policy.py')], check=True, capture_output=True, env={**os.environ, 'PYTHONUTF8': '1'})
        self.assertEqual(before, (ROOT / 'data/realestate-policy.js').read_bytes())
        text = before.decode('utf-8')
        built = json.loads(text[text.index('window.RE_POLICY=') + len('window.RE_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual([m['id'] for m in built['modules']], [m['id'] for m in self.data['modules']])

    def test_page_and_registry(self):
        page = (ROOT / 'Bat-dong-san' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/re-policy-tab.js', 'app/re-policy-tab.css', '../data/realestate-policy.js'):
            self.assertRegex(page, re.escape(name))
        self.assertIn('id="re-policy"', page)
        for m in self.data['modules']:
            self.assertIn(f'data-block-id="{m["block"]}"', page)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'bds-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertTrue({m['block'] for m in self.data['modules']} <= set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
