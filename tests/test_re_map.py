"""Bản đồ dự án nhà ở BĐS dân dụng: kiểm data/re-map.js theo ca nghiệm thu (02/12/2026)."""
import json, subprocess, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load():
    t = (ROOT / 'data/re-map.js').read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


class ReMap(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.M = load()
        cls.P = {p['id']: p for p in cls.M['projects']}

    def test_build_check(self):
        r = subprocess.run([sys.executable, 'scripts/build_re_map.py', '--check'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_counts_match_package(self):
        self.assertEqual(len(self.M['projects']), 110)
        housing_tops = {p['top_id'] for p in self.M['projects'] if p['display_group'] == 'housing' and p['province']}
        self.assertEqual(len({t for t in housing_tops if self.P[t]['display_group'] == 'housing'}), self.M['meta']['summary']['housing_main_records'])
        self.assertTrue(all(p['location_precision'] != 'verified_site' for p in self.M['projects']))
        self.assertTrue(all(p['latitude'] is None and p['longitude'] is None for p in self.M['projects']))
        names = {p['name'] for p in self.M['provinces']}
        self.assertTrue(all(p['province'] in names for p in self.M['projects'] if p['province']))

    def test_ca1_nlg(self):
        self.assertEqual((self.P['nlg-waterpoint']['province'], self.P['nlg-waterpoint']['area_ha']), ('Tây Ninh', 355.0))
        self.assertEqual(self.P['nlg-can-tho-noXH']['top_id'], 'nlg-can-tho')

    def test_ca2_vhm_interest_not_legal(self):
        w = self.P['vhm-wonder']
        self.assertEqual([r['legal_or_related_entity'] for r in w['relations']], ['VIC'])
        self.assertEqual(w['observations'][0]['value'], 99.0)
        self.assertIn('Lợi ích kinh tế', w['observations'][0]['metric'])
        self.assertEqual(self.P['vhm-hai-van-bay']['display_group'], 'hospitality_mixed')

    def test_ca3_aqua_cluster_level(self):
        a = self.P['nvl-aqua-city']
        self.assertEqual({o['metric']: o['value'] for o in a['observations']}, {'Sản phẩm bàn giao trong kỳ': 267.0, 'Thu tiền trong kỳ': 836.0, 'Doanh thu trong kỳ': 1976.0})
        for k in ('nvl-aqua-waterfront', 'nvl-aqua-riverside', 'nvl-aqua-marina', 'nvl-phoenix-island'):
            self.assertEqual(self.P[k]['top_id'], 'nvl-aqua-city'); self.assertNotIn('observations', self.P[k])
        self.assertEqual({self.P['nvl-ho-tram']['display_group'], self.P['nvl-phan-thiet']['display_group']}, {'hospitality_mixed'})
        self.assertEqual(self.P['nvl-phan-thiet']['province'], 'Lâm Đồng')

    def test_ca4_pdr(self):
        self.assertEqual(self.P['pdr-thuan-an-1']['display_group'], 'historical')
        self.assertEqual(self.P['pdr-thuan-an-1']['relations'][0]['effective_to'], '2026-01-30')
        self.assertEqual(self.P['pdr-thuan-an-2']['relations'][0]['effective_from'], '2026-09-30')

    def test_ca5_no11_shared_key_and_oxh(self):
        n = self.P['ntl-no11']
        self.assertEqual({l['ticker'] for l in n['links']}, {'NTL', 'HDG'})
        self.assertEqual(n['top_id'], 'ntl-dich-vong')
        o = self.P['ntl-oxh-01']
        self.assertEqual(o['top_id'], 'ntl-bai-muoi')
        self.assertIn('đủ điều kiện bán', o['observations'][0]['metric'])

    def test_ca6_gladia_and_dai_phuoc(self):
        self.assertEqual({self.P[k]['top_id'] for k in ('kdh-gladia', 'kdh-clarita', 'kdh-emeria')}, {'kdh-gladia'})
        self.assertNotEqual(self.P['nlg-dai-phuoc']['top_id'], self.P['dig-dai-phuoc']['top_id'])
        self.assertNotRegex(self.P['nlg-dai-phuoc']['area_scope'] or '', '^Toàn khu')  # không vào tổng ha toàn khu


if __name__ == '__main__':
    unittest.main()
