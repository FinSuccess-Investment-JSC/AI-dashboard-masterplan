"""Kiểm dữ liệu sơ đồ cụm cảng (Cảng › Tổng quan › 01 Cụm cảng, 30/11/2026)."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_port_corridors as b  # noqa: E402


class PortCorridorData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.clusters = {f.stem: json.loads(f.read_text(encoding='utf-8')) for f in sorted(b.SRC.glob('*.json'))}
        cls.layout = json.loads(b.LAYOUT.read_text(encoding='utf-8'))

    def test_five_clusters(self):
        self.assertEqual(set(self.clusters), set(b.ORDER))

    def test_checks_pass(self):
        for cid, d in self.clusters.items():
            with self.subTest(cid):
                self.assertEqual(b.check(cid, d), [])

    def test_numbers_have_sources(self):
        for cid, d in self.clusters.items():
            for t in d['terminals']:
                has_num = any(isinstance(t.get(k), (int, float)) for k in ('cap_teu', 'cap_ton', 'berth_depth_m', 'max_dwt', 'berth_length_m'))
                if has_num:
                    with self.subTest(f'{cid}/{t["id"]}'):
                        self.assertTrue(any(s.get('url') for s in t.get('src') or []))

    def test_teu_and_ton_not_mixed_in_share(self):
        # Một dòng sản lượng có thể ghi cả TEU và tấn (hai chỉ tiêu riêng); giao diện chọn TEU trước, không cộng hai đơn vị.
        js = (ROOT / 'Cang-bien/app/port-corridor.js').read_text(encoding='utf-8')
        self.assertNotRegex(js, r'teu\s*\+\s*\w*\.?ton')

    def test_layout_points_inside_viewbox(self):
        for cid, lay in self.layout.items():
            x0, y0, w, h = lay.get('vb', [0, 0, 1000, 600])
            for tid, a in lay.get('terms', {}).items():
                with self.subTest(f'{cid}/{tid}'):
                    self.assertTrue(x0 <= a[0] <= x0 + w and y0 <= a[1] <= y0 + h)

    def test_page_has_blocks_and_registry(self):
        html = (ROOT / 'Cang-bien/index.html').read_text(encoding='utf-8')
        reg = json.loads((ROOT / 'updates/registry.json').read_text(encoding='utf-8'))
        covered = {x for i in reg['items'] for x in i['where'].get('blocks', [])}
        for blk in ['cg-60', 'cg-62', 'cg-64', 'cg-65', 'cg-66']:
            self.assertIn(f'data-block-id="{blk}"', html)
            self.assertIn(blk, covered)
        self.assertTrue(re.search(r'port-corridors\.js', html))


if __name__ == '__main__':
    unittest.main()
