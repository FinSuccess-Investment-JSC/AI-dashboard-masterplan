"""Bản đồ KCN của doanh nghiệp niêm yết: kiểm dữ liệu data/kcn-parks.js theo các ca nghiệm thu (01/12/2026)."""
import json, subprocess, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load():
    t = (ROOT / 'data/kcn-parks.js').read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


class KcnParks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.K = load()
        cls.park = {p['park_id']: p for p in cls.K['parks']}
        cls.phases = cls.K['phases']
        cls.rels = cls.K['relations']

    def test_build_check(self):
        r = subprocess.run([sys.executable, 'scripts/build_kcn_parks.py', '--check'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_unique_park_and_34_provinces(self):
        ids = [p['park_id'] for p in self.K['parks']]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(len(self.K['provinces']), 34)
        names = {p['name'] for p in self.K['provinces']}
        self.assertTrue(all(p['province'] in names for p in self.K['parks']))

    def test_ca1_idc_hai_phong_vinh_quang_gd1(self):
        idc_hp = {r['park_id'] for r in self.rels if r['ticker'] == 'IDC' and self.park[r['park_id']]['province'] == 'Thành phố Hải Phòng'}
        self.assertEqual(idc_hp, {'vinh-quang'})
        r = next(r for r in self.rels if r['ticker'] == 'IDC' and r['park_id'] == 'vinh-quang')
        self.assertEqual(r['phase_id'], 'vinh-quang-gd1')

    def test_ca2_chau_duc_one_park_two_roles(self):
        cd = [r for r in self.rels if r['park_id'] == 'chau-duc']
        self.assertEqual({(r['ticker'], r['relation']) for r in cd}, {('SZC', 'developer'), ('D2D', 'sublease')})
        self.assertFalse(next(r for r in cd if r['ticker'] == 'D2D')['invest'])
        self.assertEqual(sum(1 for p in self.K['parks'] if 'Châu Đức' in p['name']), 1)

    def test_ca3_sip_four_parks_no_commercial_on_phuoc_dong(self):
        sip = {r['park_id'] for r in self.rels if r['ticker'] == 'SIP'}
        self.assertEqual(sip, {'phuoc-dong', 'dong-nam-cu-chi', 'le-minh-xuan-3', 'loc-an-binh-son'})
        self.assertEqual({self.park[p]['province'] for p in sip}, {'Tây Ninh', 'Thành phố Hồ Chí Minh', 'Đồng Nai'})
        pd = next(f for f in self.phases if f['park_id'] == 'phuoc-dong')
        self.assertNotIn('commercial_ha', pd['areas'])
        self.assertEqual(pd['areas']['gross_ha']['v'], 2436.11)

    def test_ca4_tan_phuoc_dong_thap_no_pin(self):
        p = self.park['tan-phuoc-1']
        self.assertEqual((p['province'], p['province_doc']), ('Đồng Tháp', 'Tiền Giang'))
        self.assertEqual(p['location_precision'], 'province_only')
        self.assertIsNone(p['lat']); self.assertIsNone(p['lon'])

    def test_ca5_no_catalogue_and_no_zero_fill(self):
        self.assertIn('TIP', self.K['no_catalogue'])
        self.assertFalse(any(r['ticker'] == 'TIP' for r in self.rels))
        for f in self.phases:
            for k, a in f['areas'].items():
                self.assertTrue(isinstance(a['v'], (int, float)) and a['v'] >= 0, (f['phase_id'], k))  # 0 chỉ khi nguồn ghi 0 (vd. Nhơn Trạch 2 thuê hết)
            self.assertNotIn('ready_to_handover_ha', f['areas'], f['phase_id'])  # chưa có nguồn xác nhận cụ thể

    def test_every_ticker_in_scope_covered_or_flagged(self):
        have = {r['ticker'] for r in self.rels}
        for t in self.K['scope']:
            self.assertTrue(t in have or t in self.K['no_catalogue'], t)


if __name__ == '__main__':
    unittest.main()
