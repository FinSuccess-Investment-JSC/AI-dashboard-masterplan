"""Crawler bản tin tháng FMC (scripts/update_fmc_monthly.py): bộ đọc các khuôn bản tin, nhận diện tiêu đề, quy tắc dựng chuỗi.

    python -m unittest discover -s tests -p test_fmc_monthly.py
"""
import importlib.util
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
spec = importlib.util.spec_from_file_location('update_fmc_monthly', ROOT / 'scripts/update_fmc_monthly.py')
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)


class Titles(unittest.TestCase):
    def test_monthly_consolidated(self):
        self.assertEqual(F.is_bulletin('FMC: TIN VẮN HOẠT ĐỘNG THÁNG 11/2026 (HỢP NHẤT)'), ('2026-11', True))
        self.assertEqual(F.is_bulletin('FMC: Tin vắn hoạt động tháng 3/2024 (có hợp nhất)'), ('2024-03', True))
        self.assertEqual(F.is_bulletin('TIN VẮN  TÓM TẮT HOẠT ĐỘNG THÁNG 10/2021 (ĐÃ HỢP NHẤT)'), ('2021-10', True))

    def test_not_consolidated(self):
        self.assertEqual(F.is_bulletin('FMC: TIN VẮN HOẠT ĐỘNG THÁNG 11/2026 (CHƯA HỢP NHẤT)'), ('2026-11', False))
        self.assertEqual(F.is_bulletin('FMC: TIN VẮN HOẠT ĐỘNG THÁNG 11/2026'), ('2026-11', False))

    def test_cumulative_and_other_posts_skipped(self):
        for t in ('FMC: SƠ KẾT HOẠT ĐỘNG 6 THÁNG ĐẦU NĂM 2026', 'FMC: SƠ KẾT HOẠT ĐỘNG NĂM 2025 (HỢP NHẤT)',
                  'FMC: TIN VẮN HOẠT ĐỘNG 9 THÁNG 2026', 'Sao Ta đón đoàn khách tháng 5/2026'):
            self.assertIsNone(F.is_bulletin(t), t)


class Parser(unittest.TestCase):
    def test_plus_bullets_2023(self):
        text = ('+ Sản xuất tôm thành phẩm 2.761 tấn, bằng 138% so cùng kỳ năm trước.\n'
                '+ Sản xuất nông sản thành phẩm 75 tấn, bằng 54% so cùng kỳ năm trước, nhưng tăng 14% so với tháng trước.\n'
                '+ Sản lượng tiêu thụ nông sản thành phẩm 115 tấn, bằng 81% so cùng kỳ năm trước.\n'
                '+ Doanh số chung 10,9 triệu USD, bằng 56% so cùng kỳ năm trước.')
        p = F.parse_bulletin(text)
        self.assertEqual(p['shrimp_production_tonnes']['value'], 2761)
        self.assertEqual(p['shrimp_production_tonnes']['disclosed_yoy_pct'], 38.0)
        self.assertEqual(p['agricultural_production_tonnes']['disclosed_yoy_pct'], -46.0)   # không lấy «tăng 14% so với tháng trước»
        self.assertEqual(p['agricultural_sales_tonnes']['value'], 115)
        self.assertEqual(p['sales_usd']['value'], 10_900_000.0)
        self.assertEqual(p['sales_usd']['disclosed_yoy_pct'], -44.0)

    def test_prose_2021_one_paragraph(self):
        text = ('Trong tháng FMC đã chế biến được 2.360 tấn tôm đông lạnh thành phẩm, bằng 122% so cùng kỳ năm trước. '
                'Sản lượng tôm tiêu thụ 1.697 tấn, bằng 107% so cùng kỳ năm trước. '
                'Chỉ có nông sản chỉ đạt mức tiêu thụ 106 tấn, bằng 68% so cùng kỳ năm rồi. '
                'Doanh số chung đạt 20,3 triệu USD, tăng 14% so cùng kỳ năm rồi.')
        p = F.parse_bulletin(text)
        self.assertEqual({k: v['value'] for k, v in p.items()},
                         {'shrimp_production_tonnes': 2360, 'shrimp_sales_tonnes': 1697,
                          'agricultural_sales_tonnes': 106, 'sales_usd': 20_300_000.0})
        self.assertEqual(p['shrimp_production_tonnes']['disclosed_yoy_pct'], 22.0)
        self.assertEqual(p['agricultural_sales_tonnes']['disclosed_yoy_pct'], -32.0)
        self.assertEqual(p['sales_usd']['disclosed_yoy_pct'], 14.0)

    def test_section_headers_with_o_bullets(self):
        text = ('• Hoạt động sản xuất:\n'
                'o Tôm thành phẩm: 2.100 tấn, tăng 12% so cùng kỳ.\n'
                'o Nông sản thành phẩm: 90 tấn, giảm 5% so cùng kỳ.\n'
                '• Tình hình tiêu thụ:\n'
                'o Tôm thành phẩm: 1.950 tấn, tăng 8% so cùng kỳ.\n'
                'o Nông sản thành phẩm: 80 tấn.')
        p = F.parse_bulletin(text)
        self.assertEqual(p['shrimp_production_tonnes']['value'], 2100)
        self.assertEqual(p['agricultural_production_tonnes']['disclosed_yoy_pct'], -5.0)
        self.assertEqual(p['shrimp_sales_tonnes']['value'], 1950)
        self.assertEqual(p['agricultural_sales_tonnes']['value'], 80)
        self.assertNotIn('disclosed_yoy_pct', p['agricultural_sales_tonnes'])

    def test_dat_percent_so_voi_cung_ky(self):
        p = F.parse_bulletin('Sản lượng sản xuất nông sản thành phẩm đạt 84 tấn, ghi nhận mức tăng trưởng ấn tượng bằng 424% so với cùng kỳ.')
        self.assertEqual(p['agricultural_production_tonnes']['value'], 84)
        self.assertEqual(p['agricultural_production_tonnes']['disclosed_yoy_pct'], 324.0)

    def test_consolidated_revenue_and_exclusions(self):
        text = ('Doanh thu hợp nhất đạt 25,4 triệu USD.\n'
                'Sản lượng tôm nuôi thu hoạch 300 tấn.\n'
                'Kế hoạch sản xuất tôm 2.500 tấn.')
        p = F.parse_bulletin(text)
        self.assertEqual(p, {'bulletin_consolidated_revenue_usd': p['bulletin_consolidated_revenue_usd']})
        self.assertEqual(p['bulletin_consolidated_revenue_usd']['value'], 25_400_000.0)

    def test_saved_bulletins_match_verified(self):
        """Mọi số đã xác minh có bản tin lưu trong raw/ phải được bộ đọc hiện tại đọc ra đúng giá trị."""
        verified = json.loads((ROOT / 'data/fmc/verified.json').read_text(encoding='utf-8'))
        raws = {}
        for f in (ROOT / 'data/fmc/raw').glob('*.json'):
            r = json.loads(f.read_text(encoding='utf-8'))
            raws[r['url']] = F.parse_bulletin(r['text'])
        checked = 0
        for o in verified:
            if o['source_url'] not in raws:
                continue
            got = raws[o['source_url']].get(o['metric'])
            self.assertIsNotNone(got, f"{o['period']} {o['metric']}")
            self.assertTrue(F.same(got['value'], o['value']), f"{o['period']} {o['metric']}: {got['value']} ≠ {o['value']}")
            checked += 1
        self.assertGreater(checked, 150)


class Build(unittest.TestCase):
    def setUp(self):
        self.verified = json.loads((ROOT / 'data/fmc/verified.json').read_text(encoding='utf-8'))
        self.data = F.build(self.verified)
        self.rows = {r['period']: r for r in self.data['rows']}

    def test_monthly_grid_no_interpolation(self):
        c = self.data['coverage']
        self.assertEqual(c['first'], F.START)
        self.assertEqual(len(self.data['rows']), c['target'])
        have = {(o['period'], o['metric']) for o in self.verified}
        for r in self.data['rows']:
            for m in F.METRICS:
                if (r['period'], m) not in have:
                    self.assertIsNone(r.get(m), f"{r['period']} {m} phải để trống")

    def test_values_and_evidence_come_from_verified(self):
        for o in self.verified:
            if o['metric'] == 'reference_sales_usd':
                continue
            r = self.rows[o['period']]
            self.assertTrue(F.same(r[o['metric']], o['value']))
            self.assertEqual(r['evidence'][o['metric']]['source_url'], o['source_url'])

    def test_yoy_needs_both_months_and_reconciles(self):
        for p, r in self.rows.items():
            for m, y in (r.get('yoy_pct') or {}).items():
                if y is None:
                    continue
                prev = self.rows.get(F.shift(p, -12))
                self.assertIsNotNone(prev and prev.get(m), f'{p} {m}: YoY khi thiếu tháng cùng kỳ')
                d = r['evidence'].get(m, {}).get('disclosed_yoy_pct')
                if d is not None:
                    self.assertLessEqual(abs(y - d), F.YOY_TOL, f'{p} {m}')


class ChartGroups(unittest.TestCase):
    """Cột doanh số: ưu tiên hợp nhất › doanh thu hợp nhất › tham khảo; tham khảo không vào tăng trưởng."""
    def obs(self, period, metric, value, url, **kw):
        return {'period': period, 'metric': metric, 'value': value, 'source_url': url, 'publication_date': kw.pop('pub', '2025-01-01'),
                'scope': kw.pop('scope', 'consolidated'), 'status': kw.pop('status', 'reported'), **kw}

    def test_priority_alternates_and_no_growth_from_reference(self):
        v = [self.obs('2024-01', 'reference_sales_usd', 10e6, 'u1', scope='unclear', status='estimate', pub='2024-02-01'),
             self.obs('2024-01', 'reference_sales_usd', 11e6, 'u2', scope='unclear', status='reported', pub='2024-02-05'),
             self.obs('2025-01', 'sales_usd', 12e6, 'u3'),
             self.obs('2025-01', 'reference_sales_usd', 9e6, 'u4', scope='unclear'),
             self.obs('2025-02', 'bulletin_consolidated_revenue_usd', 13e6, 'u5')]
        d = F.build(v, last='2025-02', vn=({}, {}))
        rows = {r['period']: r for r in d['rows']}
        self.assertEqual(rows['2024-01']['chart_sales'], {'group': 'reference', 'metric': 'reference_sales_usd', 'value_usd': 11e6})
        self.assertEqual(rows['2024-01']['evidence']['reference_sales_usd']['source_url'], 'u2')   # đã công bố trước ước tính
        self.assertEqual(rows['2024-01']['evidence']['reference_sales_usd']['alternates'][0]['source_url'], 'u1')
        self.assertEqual(rows['2025-01']['chart_sales']['group'], 'sales')
        self.assertEqual(rows['2025-02']['chart_sales']['group'], 'consolidated_revenue')
        self.assertIsNone(rows['2025-01']['yoy_pct']['sales_usd'])   # kỳ gốc chỉ có số tham khảo
        c = d['coverage']['chart_sales']['all']
        self.assertEqual((c['sales'], c['consolidated_revenue'], c['reference'], c['with_bar']), (1, 1, 1, 3))

    def test_cross_label_check(self):
        v = [self.obs('2025-08', 'bulletin_consolidated_revenue_usd', 40.16e6, 'a'),
             self.obs('2026-08', 'sales_usd', 32.10e6, 'b', disclosed_yoy_pct=-13.0)]
        d = F.build(v, last='2026-08', vn=({}, {}))
        x = d['coverage']['cross_label_checks']
        self.assertEqual(len(x), 1)
        self.assertEqual((x[0]['period'], x[0]['base_metric'], x[0]['implied_yoy_pct']), ('2026-08', 'bulletin_consolidated_revenue_usd', -20.07))
        self.assertIsNone({r['period']: r for r in d['rows']}['2026-08']['yoy_pct']['sales_usd'])

    def test_repo_targets(self):
        """Mốc nghiệm thu đếm từ dataset: 01/2024–nay 32/35 tháng có cột."""
        d = F.build(json.loads((ROOT / 'data/fmc/verified.json').read_text(encoding='utf-8')))
        c = d['coverage']['chart_sales']
        self.assertGreaterEqual(c['since_2024']['with_bar'], 32)
        self.assertEqual(c['all']['sales'], d['coverage']['metrics']['sales_usd']['present'])


if __name__ == '__main__':
    unittest.main()
