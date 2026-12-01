"""Lớp hạ tầng bản đồ KCN (OpenStreetMap): kiểm data/kcn-infra-geo.js (02/12/2026)."""
import json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load():
    t = (ROOT / 'data/kcn-infra-geo.js').read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


class KcnInfra(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.I = load()

    def test_source_and_date(self):
        self.assertIn('OpenStreetMap', self.I['meta']['source'])
        self.assertRegex(self.I['meta']['fetched'] or '', r'^\d{4}-\d{2}-\d{2}$')

    def test_layers_cover_three_regions(self):
        mw = self.I['lines']['mw_open'] + self.I['lines']['mw_build']
        self.assertTrue(mw)
        lats = [pt[0] for ln in mw for pt in ln]
        self.assertLess(min(lats), 11.5)   # miền Nam
        self.assertGreater(max(lats), 20.5)  # miền Bắc
        self.assertTrue(any(14 < la < 17 for la in lats))  # miền Trung

    def test_points_inside_vietnam_bbox(self):
        for a in self.I['airports'] + self.I['ports']:
            la, lo = a['at']
            self.assertTrue(8.0 < la < 23.6 and 102.0 < lo < 117.5, a)
        iata = {a['iata'] for a in self.I['airports']}
        self.assertTrue({'SGN', 'HAN', 'DAD'} <= iata, iata)

    def test_no_fishing_ports(self):
        self.assertFalse([p for p in self.I['ports'] if re.search(r'(?i)cảng cá|bến cá|cửa khẩu', p['name'])])
        self.assertTrue(any('Đình Vũ' in p['name'] for p in self.I['ports']))  # cảng sát mép biển không bị cắt nhầm


if __name__ == '__main__':
    unittest.main()
