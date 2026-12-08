"""Unit tests for scripts/platform/dq_engine.py.

Run:  python -m pytest tests/platform/test_dq_engine.py
  or: python -m unittest discover -s tests/platform -p "test_dq_engine.py"
"""
import datetime as dt
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts", "platform"))
import dq_engine as q  # noqa: E402

TODAY = dt.date(2026, 12, 8)


def analyze(labels, values, **kw):
    return q.analyze_series("t#x", "t.json", labels, values, TODAY, **kw)


def checks(issues):
    return {i["check"]: i for i in issues}


class PeriodParsing(unittest.TestCase):
    def test_formats(self):
        cases = {
            "2026-11": ("month", dt.date(2026, 11, 1)), "11/2026": ("month", dt.date(2026, 11, 1)),
            "T11/2026": ("month", dt.date(2026, 11, 1)), "Nov 2026": ("month", dt.date(2026, 11, 1)),
            "2026-11-30": ("date", dt.date(2026, 11, 30)), "30/11/2026": ("date", dt.date(2026, 11, 30)),
            "Q3/2026": ("quarter", dt.date(2026, 7, 1)), "2026Q3": ("quarter", dt.date(2026, 7, 1)),
            "3Q26": ("quarter", dt.date(2026, 7, 1)), "2026": ("year", dt.date(2026, 1, 1)),
            "2026-W10": ("week", dt.date(2026, 3, 2)),
        }
        for label, (kind, start) in cases.items():
            p = q.parse_period(label)
            self.assertIsNotNone(p, label)
            self.assertEqual((p.kind, p.start), (kind, start), label)

    def test_rejects_garbage(self):
        for bad in ("abc", "", None, "2026-13", "13/2026", "Q5/2026", "1.5", 12.5, "2026-02-30", True):
            self.assertIsNone(q.parse_period(bad), bad)

    def test_forecast_suffix(self):
        self.assertTrue(q.parse_period("2027E").forecast)
        self.assertTrue(q.parse_period("2027Q1F").forecast)
        self.assertFalse(q.parse_period("2025").forecast)

    def test_end_dates(self):
        self.assertEqual(q.parse_period("2026-02").end, dt.date(2026, 2, 28))
        self.assertEqual(q.parse_period("Q4/2025").end, dt.date(2025, 12, 31))


class Frequency(unittest.TestCase):
    def freq(self, labels):
        return q.infer_frequency([q.parse_period(l) for l in labels])[0]

    def test_monthly_quarterly_annual(self):
        self.assertEqual(self.freq(["2025-01", "2025-02", "2025-03"]), "monthly")
        self.assertEqual(self.freq(["2025Q1", "2025Q2", "2025Q3"]), "quarterly")
        self.assertEqual(self.freq(["2022", "2023", "2024"]), "annual")

    def test_month_end_dates_are_monthly(self):
        self.assertEqual(self.freq(["2025-01-31", "2025-02-28", "2025-03-31", "2025-04-30"]), "monthly")

    def test_daily_weekly_irregular(self):
        self.assertEqual(self.freq(["2026-11-02", "2026-11-03", "2026-11-04"]), "daily")
        self.assertEqual(self.freq(["2026-11-06", "2026-11-13", "2026-11-20"]), "weekly")
        self.assertIsNone(self.freq(["2026-01-05", "2026-01-07", "2026-03-20", "2026-10-30"]))


class Coverage(unittest.TestCase):
    def test_missing_months(self):
        labels = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]
        vals = [1, 2, None, 4, None, 6]
        prof, iss, miss = analyze(labels, vals)
        self.assertEqual(prof["expected_obs"], 6)
        self.assertEqual(prof["valid_obs"], 4)
        self.assertAlmostEqual(prof["coverage"], 4 / 6, places=3)
        self.assertEqual(miss, ["2026-03", "2026-05"])
        self.assertEqual(prof["null_count"], 2)
        self.assertIn("missing_periods_gt20pct", checks(iss))

    def test_gap_in_labels(self):
        labels = ["2026-01", "2026-02", "2026-04", "2026-05", "2026-06"]
        prof, _iss, miss = analyze(labels, [1, 2, 3, 4, 5])
        self.assertEqual(miss, ["2026-03"])
        self.assertEqual(prof["longest_gap"], 1)

    def test_business_days_only(self):
        # Mon 2 Nov .. Fri 6 Nov, then Mon 9 Nov: the weekend is NOT expected
        labels = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-09"]
        prof, _iss, miss = analyze(labels, [1, 2, 3, 4, 5, 6])
        self.assertEqual(prof["frequency"], "daily")
        self.assertEqual(prof["calendar"], "assumed_business_days")
        self.assertEqual(prof["expected_obs"], 6)
        self.assertEqual(miss, [])
        self.assertEqual(prof["coverage"], 1.0)

    def test_business_day_gap_detected(self):
        labels = ["2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06", "2026-11-09", "2026-11-10",
                  "2026-11-11", "2026-11-12"]
        _prof, _iss, miss = analyze(labels, list(range(8)))
        self.assertEqual(miss, ["2026-11-04"])

    def test_zero_is_not_missing(self):
        labels = ["2026-01", "2026-02", "2026-03", "2026-04"]
        prof, _iss, miss = analyze(labels, [0, 0.0, 5, "0"])
        self.assertEqual(prof["null_count"], 0)
        self.assertEqual(prof["zero_count"], 3)
        self.assertEqual(prof["coverage"], 1.0)
        self.assertEqual(miss, [])

    def test_null_tokens(self):
        labels = ["2026-%02d" % m for m in range(1, 8)]
        prof, _iss, miss = analyze(labels, [1, None, "", "-", "NaN", 6, 7])
        self.assertEqual(prof["null_count"], 4)
        self.assertEqual(len(miss), 4)

    def test_future_periods_excluded(self):
        labels = ["2026-09", "2026-10", "2026-11", "2027-03", "2027-04"]
        prof, _iss, miss = analyze(labels, [1, 2, 3, None, None])
        self.assertEqual(prof["expected_obs"], 3)
        self.assertEqual(prof["future_excluded"], 2)
        self.assertEqual(miss, [])

    def test_forecast_and_incomplete_year_excluded(self):
        labels = ["2023", "2024", "2025", "2026", "2027E"]
        prof, _iss, _miss = analyze(labels, [1, 2, 3, 4, 5])
        self.assertEqual(prof["end"], "2025-12-31")
        self.assertEqual(prof["future_excluded"], 2)

    def test_leading_nulls_not_missing(self):
        labels = ["2025Q1", "2025Q2", "2025Q3", "2025Q4", "2026Q1", "2026Q2"]
        prof, _iss, miss = analyze(labels, [None, None, 1, 2, 3, 4])
        self.assertEqual(prof["expected_obs"], 4)
        self.assertEqual(miss, [])


class Duplicates(unittest.TestCase):
    def test_conflicting_duplicate_is_p0(self):
        labels = ["2026-01", "2026-02", "2026-02", "2026-03"]
        prof, iss, _ = analyze(labels, [1, 2, 3, 4])
        self.assertEqual(checks(iss)["duplicate_period_conflict"]["severity"], "P0")
        self.assertEqual(prof["duplicate_conflicts"], 1)

    def test_equal_duplicate_is_p2(self):
        labels = ["2026-01", "2026-02", "2026-02", "2026-03"]
        _prof, iss, _ = analyze(labels, [1, 2, 2, 4])
        c = checks(iss)
        self.assertNotIn("duplicate_period_conflict", c)
        self.assertEqual(c["duplicate_period_same_value"]["severity"], "P2")

    def test_bronze_conflict_downgraded(self):
        labels = ["2026-01", "2026-02", "2026-02", "2026-03"]
        _p, iss, _ = analyze(labels, [1, 2, 3, 4], bronze=True)
        self.assertNotIn("duplicate_period_conflict", checks(iss))

    def test_distinct_dates_in_same_month_are_not_duplicates(self):
        labels = ["2026-01-05", "2026-02-02", "2026-02-27", "2026-03-31", "2026-04-30"]
        prof, iss, _ = analyze(labels, [1, 2, 3, 4, 5])
        self.assertEqual(prof["duplicate_periods"], 0)
        self.assertNotIn("duplicate_period_conflict", checks(iss))


class OtherChecks(unittest.TestCase):
    def test_non_numeric_and_infinity_p0(self):
        labels = ["2026-%02d" % m for m in range(1, 7)]
        _p, iss, _ = analyze(labels, [1, 2, "abc", float("inf"), 5, 6])
        c = checks(iss)
        self.assertEqual(c["non_numeric_value"]["severity"], "P0")
        self.assertEqual(c["nan_or_infinity"]["severity"], "P0")

    def test_stale_monthly(self):
        _p, iss, _ = analyze(["2026-03", "2026-04", "2026-05"], [1, 2, 3])
        self.assertEqual(checks(iss)["stale"]["severity"], "P1")
        _p, iss, _ = analyze(["2026-08", "2026-09", "2026-10"], [1, 2, 3])
        self.assertNotIn("stale", checks(iss))

    def test_outlier_is_signal_only(self):
        labels = ["2025-%02d" % m for m in range(1, 13)] + ["2026-%02d" % m for m in range(1, 11)]
        vals = [100 + (i % 3) for i in range(len(labels))]
        vals[15] = 1000
        prof, iss, _ = analyze(labels, vals)
        self.assertGreaterEqual(prof["outliers"], 1)
        self.assertEqual(checks(iss)["outlier_signal"]["severity"], "P3")

    def test_out_of_order(self):
        _p, iss, _ = analyze(["2026-01", "2026-03", "2026-02", "2026-04"], [1, 2, 3, 4])
        self.assertIn("out_of_order_periods", checks(iss))


class Extraction(unittest.TestCase):
    def test_shapes(self):
        doc = {
            "records": [{"date": "2026-09", "value": 1}, {"date": "2026-10", "value": 2}, {"date": "2026-11", "value": 3}],
            "chart": {"labels": ["2026-09", "2026-10", "2026-11"], "datasets": [{"label": "A", "data": [1, 2, 3]}]},
            "map": {"2026-09": 1, "2026-10": 2, "2026-11": 3},
            "rows": [["2026-09", 1], ["2026-10", 2], ["2026-11", 3]],
        }
        paths = [s.path for s in q.extract_series(doc)]
        self.assertTrue(any("records" in p for p in paths), paths)
        self.assertTrue(any("datasets[A].data" in p for p in paths), paths)
        self.assertTrue(any(p.endswith(".map") for p in paths), paths)
        self.assertTrue(any("rows" in p for p in paths), paths)

    def test_cross_section_not_series(self):
        rows = [{"period": "2026-09", "ticker": t, "v": i} for i, t in enumerate(["A", "B", "C", "D"])]
        self.assertEqual(q.extract_series({"rows": rows}), [])


if __name__ == "__main__":
    unittest.main()
