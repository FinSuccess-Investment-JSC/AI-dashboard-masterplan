"""Số khách hàng không (Cục Hàng không, ACV): tổng khớp hai phân khúc trong sai số làm tròn, mỗi dòng có nguồn, không giá trị rỗng/âm."""
import json
import unittest
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
METRICS = ('caa_pax_carried_mkt', 'caa_pax_carried_vn', 'caa_pax_airport', 'acv_pax')


class AviationPassengerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = json.loads((ROOT / 'data/aviation/observations.json').read_text(encoding='utf-8'))
        cls.obs = [o for o in raw['observations'] if o['metric_id'] in METRICS]

    def test_every_row_has_source_and_value(self):
        for o in self.obs:
            with self.subTest(row=(o['metric_id'], o['segment'], o['period_label'])):
                self.assertTrue(o.get('source_url'))
                self.assertTrue(o.get('published_at'))
                self.assertIsInstance(o['value'], (int, float))
                self.assertGreater(o['value'], 0)

    def test_segments_add_up_within_rounding(self):
        by = defaultdict(dict)
        for o in self.obs:
            by[(o['metric_id'], o['frequency'], o['period_label'])][o['segment']] = o['value']
        for k, v in by.items():
            if not all(s in v for s in ('total', 'dom', 'intl')):
                continue
            with self.subTest(row=k):
                tol = max(0.6, 0.02 * v['total'])
                self.assertLessEqual(abs(v['dom'] + v['intl'] - v['total']), tol, v)

    def test_no_duplicate_observation(self):
        seen = set()
        for o in self.obs:
            k = (o['metric_id'], o['segment'], o['frequency'], o['period_label'])
            self.assertNotIn(k, seen)
            seen.add(k)

    def test_ytd_never_exceeds_following_cumulative(self):
        # lũy kế cùng năm, cùng phạm vi phải không giảm khi kỳ dài ra (so sánh các kỳ tính từ 01/01)
        by = defaultdict(list)
        for o in self.obs:
            if o['segment'] == 'total' and o['period_start'][5:] == '01-01':
                by[(o['metric_id'], o['period_end'][:4])].append((o['period_end'], o['value'], o['period_label']))
        for k, rows in by.items():
            rows.sort()
            for a, b in zip(rows, rows[1:]):
                with self.subTest(row=(k, a[2], b[2])):
                    self.assertLessEqual(a[1], b[1] + 0.6)


if __name__ == '__main__':
    unittest.main()
