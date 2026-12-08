"""Pipeline thị trường giàn khoan ngoài khơi quốc tế (data/offshore-rigs/, scripts/offshore_rigs/).

    python -m unittest discover -s tests -p test_offshore_rigs.py
"""
import csv
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts' / 'offshore_rigs'))
import collect_westwood as W  # noqa: E402
import validate as V  # noqa: E402

P = W.parse_rig_paragraph
v = lambda r, k: r[k][0] if k in r else None  # noqa: E731


class ParagraphParser(unittest.TestCase):
    def test_2026_wording(self):
        r = P('The global committed jackup fleet increased by two to 386 units in October. Marketed available and cold-stacked jackup counts now stand at 53 and 51 units, respectively. '
              'Marketed committed utilisation remained at 88% while total utilisation increased by 1% to 79%. During the month, a total of 17 new contracts were awarded, adding 4,939 days (13.5 rig years) of backlog. '
              'Valaris 107 was awarded a 300-day contract by Santos to drill offshore Australia, commencing in September 2027, at a dayrate of $166,667.')
        self.assertEqual([v(r, k) for k in ('committed', 'available', 'cold_stacked', 'mkt_util', 'tot_util', 'new_contracts', 'contract_days', 'contract_rig_years')], [386, 53, 51, 88, 79, 17, 4939, 13.5])
        self.assertEqual(r['_month'], 'October')
        self.assertEqual(r['_fixtures'][0]['rate'], '166,667')

    def test_number_words_and_pairs(self):
        r = P('Finally, the global committed drillship count remained at 80 units during the month, leaving six marketed available rigs and nine cold-stacked units. '
              'Marketed committed utilisation and total utilisation increased by 3% and 2% to 93% and 84%, respectively. Six new contracts were recorded during the month.')
        self.assertEqual([v(r, k) for k in ('committed', 'available', 'cold_stacked', 'mkt_util', 'tot_util', 'new_contracts')], [80, 6, 9, 93, 84, 6])

    def test_averaged_is_separate_metric(self):
        r = P('The global committed jackup count averaged 412 units in November. Marketed available and cold-stacked jackup counts now stand at 28 and 56, respectively.')
        self.assertNotIn('committed', r)
        self.assertEqual(v(r, 'committed_avg'), 412)

    def test_ambiguous_available_and_cold_left_blank(self):
        r = P('The global committed semisubmersible count dropped to 64, with 13 available and cold-stacked rigs remaining in the fleet.')
        self.assertEqual(v(r, 'committed'), 64)
        self.assertNotIn('available', r)
        self.assertNotIn('cold_stacked', r)

    def test_each_and_no_fixtures(self):
        r = P('The global committed jackup fleet increased by eight to 388 units in December. Marketed available and cold-stacked jackup counts now stand at 51 each, with marketed committed utilisation and total utilisation at 88% and 80%.')
        self.assertEqual((v(r, 'available'), v(r, 'cold_stacked')), (51, 51))
        r = P('Finally, the global drillship count dropped to 78 units during the month, leaving 12 marketed rigs available plus 13 cold-stacked units. No new fixtures were recorded in November.')
        self.assertEqual((v(r, 'committed'), v(r, 'available'), v(r, 'cold_stacked'), v(r, 'new_contracts')), (78, 12, 13, 0))


class WeeklyDates(unittest.TestCase):
    def test_labels(self):
        self.assertEqual(W.parse_wlabel('Monday 7th September'), (7, 9, None))
        self.assertEqual(W.parse_wlabel('Mondady 22nd December'), (22, 12, None))
        self.assertEqual(W.parse_wlabel('Monday 15th 2023'), (15, None, 2023))

    def test_month_inferred_from_table(self):
        rows = [['Monday 1st May 2023'], ['Monday 8th May 2023'], ['Monday 15th 2023']]
        self.assertEqual([d for d, _ in W.table_dates(rows, {}, 2023)], ['2023-05-01', '2023-05-08', '2023-05-15'])


class BuiltData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(ROOT / 'data/offshore-rigs/processed/offshore_rigs_long.csv', encoding='utf-8') as f:
            cls.rows = list(csv.DictReader(f))
        cls.cov = json.loads((ROOT / 'data/offshore-rigs/metadata/coverage_report.json').read_text(encoding='utf-8'))

    def test_no_validation_errors(self):
        self.assertEqual(self.cov['validation']['errors'], 0)

    def test_reported_have_provenance(self):
        for r in self.rows:
            if r['data_status'] == 'REPORTED':
                self.assertTrue(r['source_url'].startswith('https://') and r['source_excerpt'], r)

    def test_period_is_data_month_not_publication_month(self):
        # bản "November 2026" mô tả tháng 10/2026
        hit = [r for r in self.rows if r['metric'] == 'committed_rigs' and r['rig_type'] == 'JACKUP' and r['period_date'] == '2026-10-31']
        self.assertEqual([(r['value'], r['publication_date']) for r in hit], [('386', '2026-11')])

    def test_floater_not_split(self):
        self.assertFalse({r['rig_type'] for r in self.rows if r['metric'] == 'rig_count'} - {'JACKUP', 'FLOATER'})

    def test_utilisation_range_and_keys(self):
        keys = set()
        for r in self.rows:
            if r['metric'] in V.PCT_LEVEL:
                self.assertTrue(0 <= float(r['value']) <= 100, r)
            k = (r['source_provider'], r['frequency'], r['period_date'], r['region'], r['country'], r['rig_type'], r['metric'], r['publication_date'])
            self.assertNotIn(k, keys)
            keys.add(k)


if __name__ == '__main__':
    unittest.main()
