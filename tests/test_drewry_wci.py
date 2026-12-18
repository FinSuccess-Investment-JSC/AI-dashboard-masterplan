import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from fetch_drewry_wci import merge_week, parse


class DrewryWciTests(unittest.TestCase):
    def test_assessment_text(self):
        text = ('Our detailed assessment for Thursday, 15 Oct 2026 The Drewry World Container Index (WCI), the benchmark '
                'widely referenced by procurement teams, rose 3% to $4,485 per 40ft container, mainly due to Asia-Europe. '
                'rates from Shanghai to Los Angeles inched up 3% to $7,884 per 40ft container, while rates from Shanghai to '
                'New York fell 1% to $10,075 per 40ft container. rates from Shanghai to Rotterdam increased 6% to $3,522 per '
                '40ft container, and those from Shanghai to Genoa grew 7% to $3,945 per 40ft container.')
        day, row, quotes = parse(text)
        self.assertEqual(day, '2026-10-15')
        self.assertEqual(row, {'composite': 4485, 'rotterdam': 3522, 'genoa': 3945, 'los_angeles': 7884, 'new_york': 10075})
        self.assertIn('$4,485', quotes['composite'])

    def test_paired_lanes_sentence(self):
        # Drewry page 17 Dec 2026: Rotterdam and Genoa given in one sentence
        text = ('Our detailed assessment for Thursday, 17 Dec 2026 The Drewry World Container Index (WCI), the benchmark '
                'widely referenced by procurement teams, rose 6% to $4,609 per 40ft container. spot rates from Shanghai to '
                'Rotterdam and Shanghai to Genoa increased 15% to $4,869 and $6,670 per 40ft container, respectively. '
                'Rates from Shanghai to Los Angeles fell 3% to $6,316 per 40ft container, while rates from Shanghai to '
                'New York increased 4% to $7,660 per 40ft container.')
        day, row, quotes = parse(text)
        self.assertEqual(day, '2026-12-17')
        self.assertEqual(row, {'composite': 4609, 'rotterdam': 4869, 'genoa': 6670, 'los_angeles': 6316, 'new_york': 7660})
        self.assertIn('$4,869 and $6,670', quotes['rotterdam'])

    def test_paired_lanes_short_form(self):
        text = ('Our detailed assessment for Thursday, 10 Dec 2026 The Drewry World Container Index (WCI) rose 1% to $4,358 '
                'per 40ft container. Rates from Shanghai to Rotterdam and Genoa increased 6% and 4% to $4,244 and $5,793 '
                'per 40ft container respectively.')
        _, row, _ = parse(text)
        self.assertEqual(row['rotterdam'], 4244)
        self.assertEqual(row['genoa'], 5793)

    def test_missing_lane_keeps_stored_value(self):
        old = {'composite': 4609, 'rotterdam': 4869, 'genoa': 6670, 'los_angeles': 6316, 'new_york': 7660}
        old_q = {'rotterdam': 'hand-checked quote', 'genoa': 'hand-checked quote'}
        merged, ev = merge_week(old, old_q, {'composite': 4609, 'los_angeles': 6316, 'new_york': 7660},
                                {'composite': 'q', 'los_angeles': 'q', 'new_york': 'q'})
        self.assertEqual(merged, old)
        self.assertEqual(ev['rotterdam'], 'hand-checked quote')

    def test_missing_lane_new_week_not_filled(self):
        merged, _ = merge_week(None, None, {'composite': 4700, 'new_york': 7700}, {})
        self.assertNotIn('rotterdam', merged)
        self.assertEqual(merged['missing'], ['rotterdam', 'genoa', 'los_angeles'])

    def test_missing_composite(self):
        with self.assertRaises(ValueError):
            parse('Our detailed assessment for Thursday, 15 Oct 2026 nothing else')


if __name__ == '__main__':
    unittest.main()
