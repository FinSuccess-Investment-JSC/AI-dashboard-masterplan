import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_power_policy as bp  # noqa: E402


class PowerPolicyTest(unittest.TestCase):
    """Tab Policy / Tax / Trade ngành Điện: dữ liệu hợp lệ và trang khớp bản build."""

    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(bp.SRC.read_text(encoding='utf-8'))
        cls.evidence = json.loads(bp.EVIDENCE.read_text(encoding='utf-8'))

    def test_data_valid(self):
        self.assertEqual(bp.validate(self.data, self.evidence), [])

    def test_built_js_matches_json(self):
        text = bp.OUT.read_text(encoding='utf-8')
        self.assertTrue(text.startswith('window.POWER_POLICY='))
        self.assertEqual(json.loads(text[len('window.POWER_POLICY='):].rstrip().rstrip(';')), self.data)

    def test_plan_revision_consistent(self):
        # 1.1: số dự thảo lần 4 (KB2A) khớp nhau giữa chart cơ cấu, Gantt và thanh vốn.
        rv = self.data['plan']['revision']
        rows = {r['id']: r for r in rv['mix']['rows']}
        self.assertEqual((rows['lng']['v']['2030']['old'], rows['lng']['v']['2030']['new']), (8824, 4324))
        self.assertEqual(rows['nuclear']['v']['2035']['new'], 0)
        for y in ('2030', '2035'):
            for r in rv['mix']['rows']:
                v = r['v'][y]
                self.assertEqual(v['old'] is None, v['new'] is None, f'{r["id"]} {y}: thiếu một phía')
                parts = (r.get('parts') or {}).get(y)
                if parts:
                    # Bảng gốc làm tròn từng dòng (vd. thủy điện 2030: 20.320 + 12.819 = 33.139 so với 33.140).
                    self.assertLessEqual(abs(sum(p[1] for p in parts) - v['old']), 2, f'{r["id"]} {y} phần cũ')
                    self.assertLessEqual(abs(sum(p[2] for p in parts) - v['new']), 2, f'{r["id"]} {y} phần mới')
            # Tổng các dòng ≈ tổng công suất đặt của bảng (lệch làm tròn ≤ 2 MW).
            tot = rv['mix']['totals'][y]
            self.assertLessEqual(abs(sum(r['v'][y]['new'] or 0 for r in rv['mix']['rows']) - tot['new']), 2)
        lng2030 = sum(p['mw'] for p in rv['gantt']['projects'] if p['cat'] == 'lng' and re.fullmatch(r'\d{4}(-\d{2})?', p['new']) and int(p['new'][:4]) <= 2030)
        self.assertEqual(lng2030, rows['lng']['v']['2030']['new'])
        for p in rv['gantt']['projects']:
            self.assertTrue(p['table'] and p['page'], p['id'])
            for k in ('old', 'new'):
                self.assertRegex(p[k], r'^(từ \d{4}|\d{4}(–\d{4}|-\d{2})?)$', f'{p["id"]} {k}')
        for r in rv['capex']['rows']:
            self.assertAlmostEqual(r['source'] + r['grid'], r['total'], places=6)

    def test_expired_policy_is_not_effective(self):
        data = json.loads(json.dumps(self.data))
        data['policies'][0]['expiration_date'] = '2020-01-01'
        data['policies'][0]['policy_status'] = 'Effective'
        self.assertTrue(any('hết hiệu lực' in e for e in bp.validate(data, self.evidence)))

    def test_ceiling_needs_evidence(self):
        data = json.loads(json.dumps(self.data))
        data['price_frameworks'][0]['ceiling'] = 1234.56
        self.assertTrue(any('chưa có trong evidence' in e for e in bp.validate(data, self.evidence)))

    def test_module_needs_template_parts(self):
        data = json.loads(json.dumps(self.data))
        data['handbook']['2.1']['quick'] = ''
        self.assertTrue(any('2.1: thiếu quick' in e for e in bp.validate(data, self.evidence)))

    def test_handbook_on_page(self):
        tabs = self.data['tabs']
        self.assertEqual([t['id'] for t in tabs], ['plan', 'price'])
        page = (ROOT / 'Dien' / 'index.html').read_text(encoding='utf-8')
        for t in tabs:
            self.assertIn(f'data-pane="{t["id"]}"', page)
            for key in t['modules']:
                m = self.data['handbook'][key]
                self.assertIn(f'id="pp-m-{key.replace(".", "-")}" data-mod="{key}" data-block-id="{m["block"]}"', page)
        for name in ('app/power-policy.js', 'app/power-policy.css', '../data/power-policy.js'):
            self.assertRegex(page, re.escape(name) + r'\?v=[0-9a-f]{12}"')


if __name__ == '__main__':
    unittest.main()
