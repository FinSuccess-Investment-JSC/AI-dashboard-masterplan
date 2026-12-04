"""Thị phần nội địa theo hãng: tổng mỗi năm xấp xỉ 100%, mỗi điểm có nguồn và trang, chuỗi VNA Group không lẫn vào chuỗi các hãng."""
import json
import unittest
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class DomesticShareTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = json.loads((ROOT / 'data/aviation/observations.json').read_text(encoding='utf-8'))
        cls.sources = raw['sources']
        cls.share = [o for o in raw['observations'] if o['metric_id'] == 'dom_share']
        cls.group = [o for o in raw['observations'] if o['metric_id'] == 'dom_share_vna_group']

    def test_years_cover_2017_to_2025(self):
        self.assertEqual({o['period_label'] for o in self.share}, {str(y) for y in range(2017, 2026)})

    def test_each_year_sums_to_about_100(self):
        by = defaultdict(float)
        for o in self.share:
            by[o['period_label']] += o['value']
        for y, t in by.items():
            with self.subTest(year=y):
                self.assertAlmostEqual(t, 100.0, delta=0.3)

    def test_every_point_has_source_page_and_scope(self):
        for o in self.share + self.group:
            with self.subTest(row=(o['metric_id'], o['segment'], o['period_label'])):
                self.assertTrue(o['source_url'].startswith('http'))
                self.assertTrue(o.get('source_page'))
                self.assertTrue(o.get('coverage'))
                self.assertTrue(self.sources.get(o['source_url']))

    def test_missing_values_left_blank_not_zero(self):
        # BCTN in "-" cho Bamboo 2017, 2018: không có dòng nào, càng không có 0
        self.assertFalse([o for o in self.share if o['segment'] == 'Bamboo Airways' and o['period_label'] in ('2017', '2018')])
        # 2025: Pacific nằm trong "Khác", không có dòng Pacific 2025
        self.assertFalse([o for o in self.share if o['segment'] == 'Pacific Airlines' and o['period_label'] == '2025'])

    def test_vna_group_series_is_separate(self):
        self.assertTrue(self.group)
        self.assertEqual({o['segment'] for o in self.group}, {'VNA Group'})
        self.assertFalse([o for o in self.share if o['segment'] == 'VNA Group'])


if __name__ == '__main__':
    unittest.main()
