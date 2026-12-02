import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ShippingPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Vận tải biển: bản build khớp nguồn, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'data/shipping/policy.json').read_text(encoding='utf-8'))

    def test_build_ok_and_matches(self):
        before = (ROOT / 'data/shipping-policy.js').read_bytes()
        subprocess.run([sys.executable, str(ROOT / 'scripts/build_shipping_policy.py')], check=True, capture_output=True, env={**__import__('os').environ, 'PYTHONUTF8': '1'})
        self.assertEqual(before, (ROOT / 'data/shipping-policy.js').read_bytes())
        text = before.decode('utf-8')
        built = json.loads(text[text.index('window.VTB_POLICY=') + len('window.VTB_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual([m['id'] for m in built['modules']], [m['id'] for m in self.data['modules']])
        self.assertNotRegex(text, r'\{(?!eudr_days)\w+\}')

    def test_page_and_registry(self):
        page = (ROOT / 'Van-tai-bien' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/vtb-policy.js', 'app/vtb-policy.css', '../data/shipping-policy.js'):
            self.assertRegex(page, re.escape(name))
        self.assertIn('id="vtb-policy"', page)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'vt-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertEqual({m['block'] for m in self.data['modules']}, set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
