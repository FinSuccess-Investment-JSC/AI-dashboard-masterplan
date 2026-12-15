"""Dệt may · Tổng quan 0.1–0.4: dữ liệu cấu trúc, doanh nghiệp × công đoạn, build khớp nguồn, trang không còn sơ đồ cũ."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_textile_overview as B  # noqa: E402


class TextileOverviewTests(unittest.TestCase):
    def setUp(self):
        self.src = json.loads(B.SRC.read_text(encoding='utf-8'))

    def test_valid(self):
        self.assertEqual(B.validate(self.src), [])

    def test_built_matches_source(self):
        m = re.match(r'window\.TEXTILE_OVERVIEW = (.*);\n$', B.OUT.read_text(encoding='utf-8'), re.S)
        self.assertEqual(json.loads(m.group(1)), self.src)

    def test_policy_not_in_chain(self):
        txt = json.dumps(self.src['chain'], ensure_ascii=False).lower()
        for w in ('thuế', 'fta', 'cptpp', 'evfta', 'xuất xứ'):
            self.assertNotIn(w, txt)

    def test_vgt_is_ecosystem_not_stage(self):
        self.assertNotIn('vgt', {s['k'] for s in self.src['chain']['stages']})
        vgt = next(c for c in self.src['exposure']['companies'] if c['ticker'] == 'VGT')
        self.assertGreaterEqual(sum(1 for v in vgt['stages'].values() if v), 3)

    def test_bad_stage_type_rejected(self):
        bad = json.loads(json.dumps(self.src))
        bad['exposure']['companies'][0]['stages']['keo_soi'] = {'type': 'mua_hang'}
        self.assertTrue(any('không hợp lệ' in e for e in B.validate(bad)))

    def test_page(self):
        html = (ROOT / 'Det-may' / 'index.html').read_text(encoding='utf-8')
        self.assertNotIn('data-block-id="dm-01"', html)
        for b in ('dm-44', 'dm-45', 'dm-46', 'dm-47'):
            self.assertIn(f'data-block-id="{b}"', html)
        frame = (ROOT / 'Det-may' / 'app' / 'textile-frame.js').read_text(encoding='utf-8')
        self.assertIn("take: ['#tov-01', '#tov-sel', '#tov-02', '#tov-03', '#tov-04']", frame)  # #tov-sel: bộ chọn chặng 0.2 (chuẩn hóa theo Điện, 14/12/2026)


if __name__ == '__main__':
    unittest.main()
