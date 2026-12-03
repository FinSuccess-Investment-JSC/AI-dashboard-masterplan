"""Bản đồ tài sản VLXD: dữ liệu nhập tay phải qua kiểm của scripts/build_vlxd_assets.py và khớp file đã dựng."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_vlxd_assets as b  # noqa: E402


class VlxdAssetTests(unittest.TestCase):
    def test_sources_valid(self):
        payload, errors, _ = b.build()
        self.assertEqual(errors, [])
        self.assertTrue(payload['assets'])
        for a in payload['assets']:
            with self.subTest(a['asset_id']):
                self.assertTrue(a.get('source_document') or a.get('source_url'))
                for k, m in a['metrics'].items():
                    self.assertNotEqual(m.get('value'), 0, k)

    def test_built_file_matches(self):
        payload, _, _ = b.build()
        built = json.loads((ROOT / 'data/vlxd-assets.json').read_text(encoding='utf-8'))
        self.assertEqual(sorted(a['asset_id'] for a in built['assets']), sorted(a['asset_id'] for a in payload['assets']))


if __name__ == '__main__':
    unittest.main()
