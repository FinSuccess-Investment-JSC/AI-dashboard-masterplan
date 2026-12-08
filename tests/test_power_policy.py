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

    def test_plan8_inventory_and_numbers(self):
        # 1.1 Quy hoạch điện VIII cập nhật: mọi bảng/hình trong mục lục hồ sơ có đích, số then chốt khớp PDF.
        text = (bp.ROOT / 'data' / 'power-plan8.js').read_text(encoding='utf-8')
        d = json.loads(text[len('window.POWER_PLAN8='):].rstrip().rstrip(';'))
        inv = d['inventory']
        self.assertGreaterEqual(sum(i['kind'] == 'table' for i in inv), 156)
        self.assertGreaterEqual(sum(i['kind'] == 'figure' for i in inv), 114)
        self.assertEqual([i['id'] for i in inv if i['status'] == 'missing'], [])
        tables = json.loads((bp.ROOT / 'data' / 'power-plan8-tables.json').read_text(encoding='utf-8'))['tables']
        for i in inv:
            if i['kind'] == 'table' and i['status'] in ('extracted', 'partial'):
                self.assertIn(i['id'], tables)
        ser = {s['id']: s for s in d['series']}
        for s in d['series']:
            for y, v in s['values'].items():
                self.assertTrue(v is None or isinstance(v, (int, float)), f'{s["id"]} {y}')
        cap = [s for s in d['series'] if s['topic'] == 'capacity' and s['scenario'] == 'KB2A' and s.get('region') in (None, '', 'Toàn quốc')]
        total = next(s for s in cap if s['key'] == 'total')
        self.assertEqual(total['values']['2030'], 241755)  # Bảng 5.26
        top = [s for s in cap if not s.get('parent') and not s.get('is_total') and s['key'] not in ('total', 'pmax')]
        self.assertLessEqual(abs(sum(s['values'].get('2030') or 0 for s in top) - 241755), 5)  # không cộng trùng dòng con
        lng = next(s for s in cap if s['key'] == 'lng')
        self.assertEqual(lng['values']['2030'], 4324)
        fixed = sum(p['mw'] for p in d['projects'] if p['cat'] == 'lng' and re.fullmatch(r'\d{4}(-\d{2})?', str(p.get('cod') or '')) and int(str(p['cod'])[:4]) <= 2030)
        self.assertEqual(fixed, 4324)  # Nhơn Trạch 3&4, Hiệp Phước I, Quảng Trạch II (Bảng 5.7)
        nuclear = next(s for s in cap if s['key'] == 'nuclear')
        self.assertEqual(nuclear['values']['2035'], 0)
        capex = {s['key']: s for s in d['series'] if s['topic'] == 'capex' and s['unit'] == 'tỷ USD' and not s.get('parent')}
        self.assertEqual((capex['capex_source']['values']['2026–2030'], capex['capex_grid']['values']['2026–2030'], capex['capex_total']['values']['2026–2030']), (114.5, 20.4, 134.9))  # Bảng 9.1
        self.assertEqual(d['kpis'][0]['series'] and ser[d['kpis'][0]['series']]['values']['2030'], 543524)  # Bảng 2.4, GWh
        # Cột phương án cũ chỉ ở bảng gốc: không có chuỗi KB2A nào bị gắn nhãn phương án cũ.
        self.assertFalse(any(s.get('legacy') and s.get('scenario') == 'KB2A' for s in d['series']))
        self.assertEqual(len({p['id'] for p in d['projects']}), len(d['projects']))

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
