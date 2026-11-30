"""Bản đồ vùng trồng cao su (Cao-su › Tổng quan › 00): kiểm dữ liệu đầu ra của scripts/build_rubber_map*.py."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import check_evidence as ce  # noqa: E402


def js_payload(path):
    t = path.read_text(encoding='utf-8')
    return json.loads(t[t.index('=') + 1:t.rstrip().rindex(';')])


class RubberMapData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.M = js_payload(ROOT / 'data/rubber-map.js')
        cls.G = js_payload(ROOT / 'data/rubber-map-geo.js')

    def test_regions_2023_match_vra(self):
        reg = {o['region_id']: o for o in self.M['obs'] if o['level'] == 'region' and o['year'] == 2023}
        self.assertEqual(set(reg), {'dnb', 'tn', 'btb_dhmt', 'tdmnpb'})
        self.assertEqual(reg['dnb']['planted_area_ha'], 539914)
        self.assertEqual(reg['tn']['production_tonnes'], 238816)
        self.assertEqual(reg['tdmnpb']['yield_kg_per_ha'], 986)
        self.assertEqual(sum(o['planted_area_ha'] for o in reg.values()), 911234)

    def test_one_primary_national_per_year(self):
        prim = [o for o in self.M['obs'] if o['level'] == 'country' and o['country_code'] == 'VNM' and o.get('primary')]
        years = [o['year'] for o in prim]
        self.assertEqual(len(years), len(set(years)))
        self.assertIn(2024, years)
        self.assertEqual(next(o for o in prim if o['year'] == 2024)['planted_area_ha'], 909300)

    def test_missing_is_null_not_zero(self):
        for o in self.M['obs']:
            for k in ('planted_area_ha', 'harvested_area_ha', 'production_tonnes', 'yield_kg_per_ha'):
                v = o.get(k)
                self.assertTrue(v is None or v > 0, f"{o['observation_id']} {k}={v}")

    def test_sites_and_projects_on_known_units(self):
        ids = {u['id'] for u in self.G['units']}
        for c in self.M['companies']:
            for s in c['sites']:
                self.assertTrue(set(s.get('province_ids') or []) <= ids, s['site_id'])
                self.assertNotIn('lat', s)
                self.assertNotIn('lon', s)
        xw = set(self.M['crosswalk'])
        for p in self.M['land']:
            self.assertIn(p['province_id'], xw, p['project_id'])

    def test_boundaries(self):
        vn = [u for u in self.G['units'] if u['country'] == 'VNM']
        self.assertEqual(len(vn), 63)
        names = {u['id']: u['name'] for u in vn}
        self.assertEqual(names['VN-39'], 'Đồng Nai')
        self.assertEqual(names['VN-53'], 'Bắc Kạn')
        self.assertEqual(names['VN-66'], 'Hưng Yên')
        land = {f['code']: f for f in self.G['land']}

        def has(code, box):
            return any(box[0] <= x <= box[2] and box[1] <= y <= box[3] for pl in land[code]['polys'] for x, y in pl[0])
        self.assertTrue(has('VNM', (110.9, 15.5, 113.0, 17.3)), 'Hoàng Sa phải thuộc Việt Nam')
        self.assertTrue(has('VNM', (113.5, 8.5, 116.0, 11.5)), 'Trường Sa phải thuộc Việt Nam')
        self.assertFalse(has('CHN', (110.9, 15.5, 113.0, 17.3)), 'Hoàng Sa không được nằm trong đa giác Trung Quốc')
        self.assertEqual(len(set(self.M['crosswalk'][k]['current_province_name'] for k in self.M['crosswalk'])), 34)

    def test_satellite_area_plausible(self):
        sat = self.G['sat']['countries']
        self.assertTrue(500_000 < sat['VNM'] < 1_200_000, sat['VNM'])
        self.assertTrue(sat['THA'] > sat['VNM'])
        for k in ('sea', 'ic'):
            self.assertTrue((ROOT / self.G['meta']['images'][k]['file']).exists())

    def test_evidence_rows_valid(self):
        rows = json.loads((ROOT / 'data/rubber/evidence.json').read_text(encoding='utf-8'))
        mine = [r for r in rows if r['block'] == 'cs-map']
        self.assertGreater(len(mine), 50)
        for r in mine:
            self.assertEqual(ce.problems(r), [], r['claim'])

    def test_registry_covers_blocks(self):
        reg = json.loads((ROOT / 'updates/registry.json').read_text(encoding='utf-8'))
        covered = {b for i in reg['items'] for b in i['where'].get('blocks', [])}
        self.assertTrue({'cs-map', 'cs-map-tbl'} <= covered)


if __name__ == '__main__':
    unittest.main()
