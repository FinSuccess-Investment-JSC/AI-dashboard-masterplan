"""Lớp hạ tầng bản đồ BĐS dân dụng (OpenStreetMap): kiểm data/re-infra-geo.js (02/12/2026)."""
import datetime, json, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/re-infra-geo.js'
KEYS = ('mw_open', 'mw_build', 'ring_open', 'ring_build', 'metro_open', 'metro_build')
VN = (8.0, 23.6, 102.0, 110.0)          # lat min, lat max, lon min, lon max
HN = (20.80, 21.25, 105.55, 106.05)
HCM = (10.65, 11.15, 106.45, 106.95)
# Tuyến đang xây dựng/chuẩn bị (OSM trả cả hình học ngoài khung tải, vd tuyến 5 Văn Cao – Hòa Lạc): khung vùng đô thị rộng hơn.
HN_W = (20.40, 21.60, 105.20, 106.40)
HCM_W = (10.30, 11.40, 106.20, 107.20)


def load():
    t = DATA.read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


def inside(pt, box):
    la, lo = pt
    return box[0] <= la <= box[1] and box[2] <= lo <= box[3]


class ReInfra(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.I = load()
        cls.L = cls.I['lines']

    def test_source_and_date(self):
        m = self.I['meta']
        self.assertIn('OpenStreetMap', m['source'], 'meta.source phải ghi OpenStreetMap')
        self.assertRegex(m['fetched'] or '', r'^\d{4}-\d{2}-\d{2}$', 'meta.fetched phải là ngày ISO YYYY-MM-DD')
        self.assertLessEqual(datetime.date.fromisoformat(m['fetched']), datetime.date.today(), 'meta.fetched nằm ở tương lai')

    def test_keys_and_counts(self):
        self.assertEqual(set(KEYS) - set(self.L), set(), 'thiếu khóa trong lines')
        actual = {k: len(self.L[k]) for k in KEYS}
        actual['airports'] = len(self.I['airports'])
        self.assertEqual(self.I['meta']['counts'], actual, 'meta.counts lệch số phần tử thực tế')

    def test_polylines_inside_vietnam(self):
        for k in KEYS:
            for i, ln in enumerate(self.L[k]):
                self.assertIsInstance(ln.get('n'), str, f'{k}[{i}].n phải là chuỗi')
                self.assertGreaterEqual(len(ln['p']), 2, f'{k}[{i}] ({ln.get("n")!r}) có ít hơn 2 điểm')
                for pt in ln['p']:
                    self.assertEqual(len(pt), 2, f'{k}[{i}] điểm không phải [lat, lon]: {pt}')
                    self.assertTrue(inside(pt, VN), f'{k}[{i}] ({ln.get("n")!r}) điểm ngoài Việt Nam hoặc đảo lat/lon: {pt}')

    def test_metro_only_hn_hcm(self):
        self.assertTrue(self.L['metro_open'], 'metro_open rỗng')
        for k, (hn, hcm) in (('metro_open', (HN, HCM)), ('metro_build', (HN_W, HCM_W))):
            for i, ln in enumerate(self.L[k]):
                bad = [pt for pt in ln['p'] if not (inside(pt, hn) or inside(pt, hcm))]
                self.assertFalse(bad, f'{k}[{i}] ({ln["n"]!r}) có điểm ngoài Hà Nội/TP.HCM: {bad[:3]}')

    def test_metro_open_both_cities(self):
        mo = self.L['metro_open']
        self.assertTrue(any(all(inside(pt, HN) for pt in ln['p']) for ln in mo), 'không có tuyến metro đang chạy ở Hà Nội (2A, 3)')
        self.assertTrue(any(all(inside(pt, HCM) for pt in ln['p']) for ln in mo), 'không có tuyến metro đang chạy ở TP.HCM (tuyến 1)')

    def test_ring_names(self):
        for k in ('ring_open', 'ring_build'):
            for i, ln in enumerate(self.L[k]):
                if ln['n']:
                    self.assertRegex(ln['n'], r'(?i)vành đai', f'{k}[{i}] tên không phải Vành đai: {ln["n"]!r}')

    def test_ring_both_cities(self):
        lats = [pt[0] for k in ('ring_open', 'ring_build') for ln in self.L[k] for pt in ln['p']]
        self.assertTrue(any(la > 20.5 for la in lats), 'không có Vành đai quanh Hà Nội')
        self.assertTrue(any(la < 11.5 for la in lats), 'không có Vành đai quanh TP.HCM')

    def test_motorway_three_regions(self):
        lats = [pt[0] for ln in self.L['mw_open'] for pt in ln['p']]
        self.assertTrue(any(la > 20.5 for la in lats), 'cao tốc đang khai thác thiếu miền Bắc')
        self.assertTrue(any(14 < la < 17 for la in lats), 'cao tốc đang khai thác thiếu miền Trung')
        self.assertTrue(any(la < 11.5 for la in lats), 'cao tốc đang khai thác thiếu miền Nam')

    def test_airports(self):
        iata = {a['iata'] for a in self.I['airports']}
        self.assertTrue({'SGN', 'HAN', 'DAD'} <= iata, f'thiếu sân bay chính: {iata}')
        for a in self.I['airports']:
            self.assertTrue(inside(a['at'], VN), f'sân bay ngoài Việt Nam hoặc đảo lat/lon: {a}')

    def test_no_duplicate_polylines(self):
        for k in KEYS:
            seen = {}
            for i, ln in enumerate(self.L[k]):
                sig = (tuple(ln['p'][0]), tuple(ln['p'][-1]), len(ln['p']))
                self.assertNotIn(sig, seen, f'{k}[{i}] trùng {k}[{seen.get(sig)}] ({ln["n"]!r})')
                seen[sig] = i

    def test_file_size(self):
        kb = DATA.stat().st_size / 1024
        self.assertLess(kb, 400, f'data/re-infra-geo.js nặng {kb:.0f} KB (giới hạn 400 KB)')

    def test_wired_into_re_map(self):
        js = (ROOT / 'Bat-dong-san/app/re-map.js').read_text(encoding='utf-8')
        self.assertIn('re-infra-geo.js', js, 're-map.js chưa nạp data/re-infra-geo.js')
        self.assertIn('remap_infra', js, 're-map.js chưa có lớp remap_infra')


if __name__ == '__main__':
    unittest.main()
