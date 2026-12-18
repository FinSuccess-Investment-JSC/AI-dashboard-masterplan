"""Dashboard Nông nghiệp (Nong-nghiep/): kiểm import bộ dữ liệu nền và các fixture đối soát (đề bài 30/11/2026, mục 8.6).

    python -m unittest tests.test_agri
"""
import importlib.util
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
spec = importlib.util.spec_from_file_location('build_agri', ROOT / 'scripts/build_agri.py')
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)


class SeedImport(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rows, errs, cls.hash = B.read_seed()
        assert not errs, errs[:5]
        cls.F = B.normalize(rows)
        cls.pink = B.load(B.RAW / 'agri-pinksheet.json')
        cls.checks = {c['id']: c for c in B.checks(cls.F, cls.pink, B.load(B.RAW / 'customs-monthly.json'))}

    def test_rows_and_sources(self):
        # 18/12/2026: +130 dòng biểu 2X/2N T11/2026 và kỳ gốc cà phê 11T/2025 (Hải quan), +48 dòng bảng thị trường cà phê
        # Bộ Công Thương 11/12/2026, +3 dòng FAO (FFPI T11, T10 điều chỉnh, FARPI T11) → 802 dòng, 22 nguồn.
        self.assertEqual(len(self.F), 802)
        self.assertEqual(len({o['source_id'] for o in self.F}), 22)

    def test_all_fixtures_pass(self):
        bad = [k for k, c in self.checks.items() if not c['ok']]
        self.assertFalse(bad, bad)

    def test_rice_two_vintages_and_default(self):
        r = B.find(self.F, product='Lúa', metric_id='production', period='2025', period_kind='year', geo_id='VN')
        self.assertEqual(len(r), 2)
        by = {o['source_id']: o for o in r}
        self.assertEqual(by['NSO_JAN26']['value'], 43540000)
        self.assertEqual(by['NSO_YB25']['value'], 43400000)
        # bản có hiệu lực trước 30/06/2026 là thông cáo đầu năm
        asof = lambda d: max((o for o in r if o['published_at'] <= d), key=lambda o: o['published_at'])['source_id']
        self.assertEqual(asof('2026-06-29'), 'NSO_JAN26')
        self.assertEqual(asof('2026-06-30'), 'NSO_YB25')

    def test_fish_sum(self):
        g = lambda p: B.one(self.F, product=p, metric_id='production', period='2026-01/2026-10')
        self.assertEqual(g('Thủy sản nuôi trồng') + g('Thủy sản khai thác'), g('Thủy sản'))
        self.assertEqual(g('Thủy sản'), 8850500)

    def test_coffee_april_unit_value(self):
        v = B.one(self.F, source_id='CUSTOMS_X_0426', product='Cà phê', metric_id='export_value', period='2026-04')
        q = B.one(self.F, source_id='CUSTOMS_X_0426', product='Cà phê', metric_id='export_quantity', period='2026-04')
        self.assertEqual((v, q), (822538422, 189894))
        self.assertAlmostEqual(v / q, 4331.57, places=2)

    def test_month_and_ytd_kept_apart(self):
        kinds = {o['period_kind'] for o in B.find(self.F, source_id='CUSTOMS_X_0426', product='Gạo')}
        self.assertEqual(kinds, {'month', 'ytd'})

    def test_fruit_value_without_quantity(self):
        self.assertFalse(B.find(self.F, source_id='CUSTOMS_X_0426', product='Hàng rau quả', metric_id='export_quantity'))

    def test_cassava_child_not_in_total(self):
        rows = B.find(self.F, source_id='CUSTOMS_X_0426', metric_id='export_value', period='2026-04')
        top = [o for o in rows if not o['parent_row']]
        self.assertNotIn('Sắn', [o['product'] for o in top])
        self.assertIn('Sắn và sản phẩm sắn', [o['product'] for o in top])

    def test_bridge_closes(self):
        br = B.bridge(self.F)
        self.assertAlmostEqual(br['volume'] + br['price'] + br['interaction'], br['dV'], places=3)
        self.assertAlmostEqual(br['implied_price_pct'], (0.95 / 1.187 - 1) * 100, places=6)

    def test_bridge_latest_same_source(self):
        br = B.bridge_latest(self.F)
        self.assertEqual((br['period0'], br['period1'], br['source0'], br['source1']), ('2025-01/2025-11', '2026-01/2026-11', 'CUSTOMS_X_1125', 'CUSTOMS_X_1126'))
        self.assertEqual((br['q0'], br['v0'], br['q1'], br['v1']), (1409220, 7976494234, 1669337, 7551457216))
        self.assertAlmostEqual(br['volume'], (br['q1'] - br['q0']) * br['v0'] / br['q0'], places=3)
        self.assertAlmostEqual(br['price'], br['q1'] * (br['p1'] - br['p0']), places=3)
        self.assertAlmostEqual(br['volume'] + br['price'], br['dV'], places=3)

    def test_moit_coffee_markets(self):
        mo = B.find(self.F, source_id='MOIT_NLTS_1112')
        self.assertEqual(len(mo), 48)
        det = lambda per, m: sum(o['value'] for o in mo if o['period'] == per and o['metric_id'] == m and o['breakdown'])
        tot = lambda per, m: B.one(self.F, source_id='MOIT_NLTS_1112', period=per, metric_id=m, breakdown='')
        self.assertEqual(tot('2026-11', 'export_value') - det('2026-11', 'export_value'), 1000)  # bảng gốc lệch 1 nghìn USD, giữ nguyên
        self.assertEqual(tot('2026-01/2026-11', 'export_quantity'), det('2026-01/2026-11', 'export_quantity'))
        self.assertEqual(len({o['breakdown'] for o in mo if o['breakdown']}), 11)

    def test_ffpi_vintages_and_calc(self):
        f10 = sorted(o['value'] for o in B.find(self.F, breakdown='FAO FFPI', period='2026-10'))
        self.assertEqual(f10, [133.7, 133.9])
        c = B.calc_layer(self.F)['rice_thu_dong_sown_yoy_20261120']
        self.assertAlmostEqual(c['value'], -55.1 / (709.2 + 55.1) * 100, places=6)
        self.assertIsNone(B.find(self.F, source_id='NSO_NOV26', breakdown='Vụ thu đông', metric_id='sown_area')[0]['yoy_pct'])

    def test_usda_balances(self):
        self.assertTrue(self.checks['usda_rice_balances_close']['ok'])
        self.assertEqual(B.one(self.F, source_id='USDA_GRAIN_OCT26', metric_id='export_quantity', period='2026/27', product='Gạo xay xát'), 7900000)

    def test_benchmarks(self):
        o = B.find(self.F, source_id='WB_PINK_NOV26', breakdown='Rice, Vietnam 5%', period='2026-10')[0]
        self.assertEqual((o['value'], o['unit'], o['geo_id']), (413.9, 'USD_per_t', 'VN'))
        self.assertEqual(len({o['breakdown'] for o in B.find(self.F, source_id='WB_PINK_NOV26')}), 27)

    def test_no_yoy_without_base(self):
        # chuỗi lịch sử: tháng đầu tiên không có kỳ gốc → không tính so cùng kỳ
        S = B.series(self.pink, B.load(B.RAW / 'customs-monthly.json'), None, B.load(B.RAW / 'agri-customs.json'))
        first = S['hq_x_coffee']['records'][0]['date']
        prev = f"{int(first[:4]) - 1}{first[4:]}"
        self.assertNotIn(prev, {r['date'] for r in S['hq_x_coffee']['records']})

    def test_liveweight_unit(self):
        o = B.one(self.F, product='Thịt lợn hơi', metric_id='liveweight_output', geo_id='VN')
        self.assertEqual(o, 5415000)


class CustomsReader(unittest.TestCase):
    """fetch_agri_customs.py: chỉ lấy cột tháng; dòng con tách riêng; dòng chỉ có trị giá không có lượng."""
    def test_row_parsing(self):
        spec2 = importlib.util.spec_from_file_location('fac', ROOT / 'scripts/fetch_agri_customs.py')
        M = importlib.util.module_from_spec(spec2)
        spec2.loader.exec_module(M)
        lines = [' 2 Hàng rau quả USD  534.096.975  2.056.284.7230,8 22,1',
                 ' 4 Cà phê Tấn  189.894  822.538.422  782.017  3.578.105.898-15,2 -17,5 11,7 -9,8',
                 ' 9 Sắn và các sản phẩm từ sắn Tấn  256.547  87.025.525  1.594.530  544.561.576-51,8 -53,9 -0,5 12,1',
                 '- Sắn Tấn  162.382  40.757.190  671.249  154.255.605-26,7 -18,9 30,9 57,8']
        class P:
            def __init__(self, t): self.t = t
            def extract_text(self): return self.t
        class R:
            def __init__(self, _): self.pages = [P('\n'.join(lines))]
        old = M.pypdf.PdfReader
        M.pypdf.PdfReader = R
        try:
            t = M.parse('x.pdf')
        finally:
            M.pypdf.PdfReader = old
        g = lambda k: M.get(t, M.SPEC[k][1], M.SPEC[k][3])
        self.assertEqual(g('x_fruit'), (None, 534096975))
        self.assertEqual(g('x_coffee'), (189894, 822538422))
        self.assertEqual(g('x_cassava'), (256547, 87025525))
        self.assertEqual(g('x_cassava_raw'), (162382, 40757190))

    def test_history_matches_shared_bot(self):
        rows, _, _ = B.read_seed()
        F = B.normalize(rows)
        c = {x['id']: x for x in B.checks(F, None, B.load(B.RAW / 'customs-monthly.json'), B.load(B.RAW / 'agri-customs.json'))}
        self.assertTrue(c['customs_reader_matches_bot']['ok'], c['customs_reader_matches_bot']['detail'])


class SeedValidation(unittest.TestCase):
    def _run(self, text):
        d = Path(tempfile.mkdtemp())
        try:
            p = d / 'seed.csv'
            p.write_bytes(text)
            old = B.SEED
            B.SEED = p
            try:
                return B.read_seed()
            finally:
                B.SEED = old
        finally:
            shutil.rmtree(d, ignore_errors=True)

    def test_reports_line_numbers(self):
        raw = (ROOT / 'data/agri/seed-observations.csv').read_bytes().decode('utf-8-sig').split('\n')
        raw[5] = raw[5].replace(',7130000,', ',7.130.000,', 1) if ',7130000,' in raw[5] else raw[5].replace(',2025,year,', ',2025-13,year,', 1)
        _, errs, _ = self._run(('﻿' + '\n'.join(raw)).encode('utf-8'))
        self.assertTrue(any(e.startswith('dòng 6:') for e in errs), errs[:3])

    def test_bom_required(self):
        raw = (ROOT / 'data/agri/seed-observations.csv').read_bytes()
        _, errs, _ = self._run(raw[3:])
        self.assertTrue(any('BOM' in e for e in errs))


class Published(unittest.TestCase):
    def test_published_file_consistent(self):
        d = json.loads((ROOT / 'data/agri-data.json').read_text(encoding='utf-8'))
        self.assertTrue(all(c['ok'] for c in d['checks']))
        self.assertEqual(len(d["obs"]["rows"]), 802)
        self.assertGreaterEqual(len(d['series']['wb_coffee_robusta']['records']), 190)
        self.assertEqual(d['series']['wb_coffee_robusta']['records'][0]['date'], '2010-01')
        js = (ROOT / 'data/agri-data.js').read_text(encoding='utf-8')
        self.assertTrue(js.startswith('window.AGRI_DATA = '))
        self.assertNotIn('api_key', js.lower())

    def test_page_frame(self):
        html = (ROOT / 'Nong-nghiep/index.html').read_text(encoding='utf-8')
        for t in ('Tổng quan ngành', 'Bức tranh ngành', 'Tài chính ngành', 'Chủ đề nóng'):
            self.assertIn(t, html)
        self.assertIn('data-sector="agri"', html)


if __name__ == '__main__':
    unittest.main()
