import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('sr', Path(__file__).resolve().parents[2] / 'scripts' / 'platform' / 'schema_registry.py')
sr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sr)


class SchemaRegistryTest(unittest.TestCase):
    def test_strict_numbers_do_not_guess_locale(self):
        self.assertEqual(sr.parse_number('163.595'), 163.595)
        self.assertEqual(sr.parse_number('15.500,5'), 'NONNUMERIC')
        self.assertEqual(sr.parse_number('15,5'), 'NONNUMERIC')
        self.assertIsNone(sr.parse_number(''))
        self.assertEqual(sr.parse_number(0), 0.0)  # zero stays zero, not missing

    def test_period_labels(self):
        import datetime as dt
        self.assertEqual(sr.period_from_label('2026Q3')[:2], (dt.date(2026, 7, 1), dt.date(2026, 9, 30)))
        self.assertEqual(sr.period_from_label('Q4/2025')[1], dt.date(2025, 12, 31))
        self.assertEqual(sr.period_from_label('T2/2024')[1], dt.date(2024, 2, 29))
        self.assertEqual(sr.period_from_label('2025')[2], 'A')
        self.assertEqual(sr.period_from_label('2024/25'), (None, None, None))  # crop year: not guessed

    def test_canonical_mapping_keeps_value_and_dimensions(self):
        r = {'period': '2019', 'metric': 'volume', 'channel': 'off_trade', 'value': 2223.2, 'unit': 'triệu lít', 'data_status': 'actual',
             'source_url': 'https://example.org'}
        c, origin = sr.to_canonical('data/beer/market.json', '$.x[0]', r)
        self.assertEqual(c['value'], 2223.2)
        self.assertIn('channel=off_trade', c['series_id'])
        self.assertEqual((c['period_start'], c['period_end'], c['frequency']), ('2019-01-01', '2019-12-31', 'A'))
        self.assertEqual(c['value_type'], 'Actual')
        self.assertEqual(origin['period_start'], 'inferred:period_label')

    def test_null_value_gets_reason_and_point_reading_is_valid(self):
        c, _ = sr.to_canonical('d.json', '$', {'metric_id': 'm', 'observation_date': '2026-11-05', 'value': '', 'unit': 'MW', 'frequency': 'weekly',
                                              'note': 'not published', 'source_id': 's'})
        self.assertIsNone(c['value'])
        self.assertEqual(c['missing_reason'], 'not published')
        rules = [x[1] for x in sr.validate(c, {'MW'})]
        self.assertNotIn('period:frequency_mismatch', rules)

    def test_validation_flags_frequency_mismatch(self):
        c, _ = sr.to_canonical('d.json', '$', {'metric_id': 'm', 'period_start': '2026-01-01', 'period_end': '2026-03-31', 'frequency': 'monthly',
                                              'value': 1, 'unit': 'MW', 'source_id': 's'})
        self.assertIn('period:frequency_mismatch', [x[1] for x in sr.validate(c, {'MW'})])


if __name__ == '__main__':
    unittest.main()
