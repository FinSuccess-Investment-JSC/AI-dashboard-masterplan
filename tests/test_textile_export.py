"""Xuất khẩu dệt may: kim ngạch năm (dm-42) và thị trường (dm-43) — dữ liệu, build, khớp tổng với FDI (dm-41)."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_textile_export as B  # noqa: E402


class TextileExportTests(unittest.TestCase):
    def setUp(self):
        self.src = json.loads(B.SRC.read_text(encoding='utf-8'))
        self.fdi = json.loads(B.FDI.read_text(encoding='utf-8'))

    def test_source_is_valid_and_matches_fdi(self):
        self.assertEqual(B.validate(self.src, self.fdi), [])

    def test_built_file_matches_source(self):
        m = re.match(r'window\.TEXTILE_EXPORT = (.*);\n$', B.OUT.read_text(encoding='utf-8'), re.S)
        self.assertIsNotNone(m)
        self.assertEqual(json.loads(m.group(1)), self.src)

    def test_kpis(self):
        t = {r['year']: r['total'] for r in self.src['annual']}
        self.assertAlmostEqual((t[2025] / t[2024] - 1) * 100, 7.0, delta=0.05)
        self.assertAlmostEqual(((t[2025] / t[2010]) ** (1 / 15) - 1) * 100, 8.8, delta=0.05)

    def test_other_is_total_minus_markets(self):
        t = {r['year']: r['total'] for r in self.src['annual']}
        for y in range(2015, 2026):
            s = sum(m['values'][str(y)] for m in self.src['markets'])
            self.assertGreater(t[y] - s, 0, y)

    def test_rejects_bad_data(self):
        bad = json.loads(json.dumps(self.src))
        bad['markets'][0]['values']['2020'] = 99999
        bad['annual'][-1]['total'] += 50
        errs = B.validate(bad, self.fdi)
        self.assertTrue(any('> tổng cả nước' in e for e in errs))
        self.assertTrue(any('lệch dataset FDI' in e for e in errs))

    def test_page_order(self):
        frame = (ROOT / 'Det-may' / 'app' / 'textile-frame.js').read_text(encoding='utf-8')
        # 08/12/2026: dm-43 (thị trường năm) gộp vào dm-55 (thị trường tháng/quý/năm/lũy kế); thẻ dm-43 vẫn giữ trong HTML
        i42, i41, i55 = (frame.index(f"main: ['{b}']") for b in ('dm-42', 'dm-41', 'dm-55'))
        self.assertLess(i42, i41)
        self.assertLess(i41, i55)
        self.assertNotIn("main: ['dm-43']", frame)
        html = (ROOT / 'Det-may' / 'index.html').read_text(encoding='utf-8')
        for b in ('dm-42', 'dm-43', 'dm-55'):
            self.assertIn(f'data-block-id="{b}"', html)


if __name__ == '__main__':
    unittest.main()
