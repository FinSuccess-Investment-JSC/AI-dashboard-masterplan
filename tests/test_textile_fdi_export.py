"""Xuất khẩu dệt may FDI – trong nước (dm-41): dữ liệu nguồn và file build khớp, công thức đúng."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_textile_fdi_export as B  # noqa: E402


class TextileFdiExportTests(unittest.TestCase):
    def setUp(self):
        self.src = json.loads(B.SRC.read_text(encoding='utf-8'))

    def test_source_is_valid(self):
        self.assertEqual(B.validate(self.src), [])

    def test_built_file_matches_source(self):
        js = B.OUT.read_text(encoding='utf-8')
        m = re.match(r'window\.TEXTILE_FDI_EXPORT = (.*);\n$', js, re.S)
        self.assertIsNotNone(m)
        self.assertEqual(json.loads(m.group(1)), self.src)

    def test_2025_kpis(self):
        a = {r['year']: r for r in self.src['annual']}
        c, p = a[2025], a[2024]
        self.assertAlmostEqual((c['total'] / p['total'] - 1) * 100, 7.0, delta=0.05)
        self.assertAlmostEqual((c['fdi'] / p['fdi'] - 1) * 100, 13.5, delta=0.05)
        self.assertAlmostEqual((c['domestic'] / p['domestic'] - 1) * 100, -2.5, delta=0.05)
        self.assertAlmostEqual(c['fdi'] / c['total'] * 100 - p['fdi'] / p['total'] * 100, 3.6, delta=0.05)

    def test_rejects_bad_rows(self):
        bad = json.loads(json.dumps(self.src))
        bad['annual'][0]['domestic'] += 5
        bad['annual'][1]['fdi'] = None
        del bad['annual'][3]
        errs = B.validate(bad)
        self.assertTrue(any('≠ tổng' in e for e in errs))
        self.assertTrue(any('thiếu fdi' in e for e in errs))
        self.assertTrue(any('thiếu năm' in e for e in errs))

    def test_card_and_registry(self):
        html = (ROOT / 'Det-may' / 'index.html').read_text(encoding='utf-8')
        self.assertIn('data-block-id="dm-41"', html)
        self.assertIn('textile-fdi.js', html)
        reg = (ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8')
        self.assertIn('"textile.fdi-export"', reg)


if __name__ == '__main__':
    unittest.main()
