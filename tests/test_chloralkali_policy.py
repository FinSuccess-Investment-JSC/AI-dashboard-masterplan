import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ChloralkaliPolicyTest(unittest.TestCase):
    """Tab Chính sách ngành Xút – Clo: bản build khớp nguồn, trang gắn đủ file, registry khớp module."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / 'data/chloralkali/policy.json').read_text(encoding='utf-8'))

    def test_build_ok_and_matches(self):
        before = (ROOT / 'data/chloralkali-policy.js').read_bytes()
        subprocess.run([sys.executable, str(ROOT / 'scripts/build_chloralkali_policy.py')], check=True, capture_output=True, env={**__import__('os').environ, 'PYTHONUTF8': '1'})
        self.assertEqual(before, (ROOT / 'data/chloralkali-policy.js').read_bytes())
        text = before.decode('utf-8')
        built = json.loads(text[text.index('window.XC_POLICY=') + len('window.XC_POLICY='):].rstrip().rstrip(';'))
        self.assertEqual([m['id'] for m in built['modules']], [m['id'] for m in self.data['modules']])

    def test_tariff_series_matches_inputs(self):
        inp = json.loads((ROOT / 'data/chloralkali/inputs.json').read_text(encoding='utf-8'))
        avg = [round(t['avg_price'], 2) for t in inp['tariffs']]
        m = next(m for m in self.data['modules'] if m['id'] == '1.1')
        self.assertEqual([round(v, 2) for v in m['viz']['series'][0]['values']], avg)

    def test_page_and_registry(self):
        page = (ROOT / 'Xut-clo' / 'index.html').read_text(encoding='utf-8')
        for name in ('app/xc-policy.js', 'app/xc-policy.css', '../data/chloralkali-policy.js'):
            self.assertRegex(page, re.escape(name))
        self.assertIn('id="xc-policy"', page)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'xc-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertEqual({m['block'] for m in self.data['modules']}, set(item['where']['blocks']))
        for b in item['where']['blocks']:
            self.assertIn(f'data-block-id="{b}"', page)


if __name__ == '__main__':
    unittest.main()
