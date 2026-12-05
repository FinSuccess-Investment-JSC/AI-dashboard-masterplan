import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import solar_common as sc  # noqa: E402
import build_solar_potential as bp  # noqa: E402


class SolarUnitTests(unittest.TestCase):
    def test_era5_joule_to_wm2(self):
        self.assertAlmostEqual(float(sc.accum_j_to_wm2(3.6e6)), 1000.0)
        self.assertAlmostEqual(float(sc.accum_j_to_wm2(0)), 0.0)

    def test_gfs_deaccumulation(self):
        # f003 = tb(0-3)=400 ; f006 = tb(0-6)=300 -> khối (3-6] = 2*300-400 = 200
        self.assertEqual(sc.gfs_block_mean(3, 0, 400.0), 400.0)
        self.assertEqual(sc.gfs_block_mean(6, 0, 300.0, 400.0), 200.0)
        # f009 = tb(6-9) khối đầu của chu kỳ mới ; f012 = tb(6-12)
        self.assertEqual(sc.gfs_block_mean(9, 6, 500.0), 500.0)
        self.assertEqual(sc.gfs_block_mean(12, 6, 450.0, 500.0), 400.0)
        # thiếu bước trước thì không đoán
        self.assertIsNone(sc.gfs_block_mean(6, 0, 300.0, None))
        # nhiễu âm bị cắt về 0
        self.assertEqual(sc.gfs_block_mean(6, 0, 0.0, 0.2), 0.0)
        # bảo toàn năng lượng: tb 6 giờ = tb hai khối 3 giờ
        a3, a6 = 400.0, 300.0
        self.assertAlmostEqual((sc.gfs_block_mean(3, 0, a3) + sc.gfs_block_mean(6, 0, a6, a3)) / 2, a6)

    def test_vietnam_day_bucketing(self):
        self.assertEqual(str(sc.vn_date('2026-12-04T16:59:00')), '2026-12-04')      # 23:59 VN
        self.assertEqual(str(sc.vn_date('2026-12-04T17:00:00')), '2026-12-05')      # 00:00 VN ngày sau
        self.assertEqual(str(sc.vn_date(pd.Timestamp('2026-12-31 17:00', tz='UTC'))), '2027-01-01')

    def test_daily_requires_24_hours(self):
        idx = pd.date_range('2026-06-01 17:00', periods=24 + 10, freq='h')           # đúng ngày VN 02/06 + 10 giờ của 03/06
        S = pd.DataFrame({'ghi': 100.0, 'poa': 100.0, 'y': 0.1, 'y0': 0.1, 't2m': 30.0, 'modelled': False}, index=idx)
        U = pd.DataFrame({'src': 'nasa_power'}, index=idx)
        D = bp.to_daily(U, S)
        self.assertEqual(len(D), 2)
        self.assertAlmostEqual(D.loc['2026-06-02', 'y'], 2.4)
        self.assertAlmostEqual(D.loc['2026-06-02', 'ghi'], 2.4)
        self.assertTrue(np.isnan(D.loc['2026-06-03', 'y']))                            # thiếu giờ → null, không điền

    def test_anomaly_index_percentile(self):
        self.assertAlmostEqual(sc.pct_anomaly(110, 100), 10.0)
        self.assertAlmostEqual(sc.pct_anomaly(90, 100), -10.0)
        self.assertIsNone(sc.pct_anomaly(None, 100))
        self.assertIsNone(sc.pct_anomaly(5, 0))
        self.assertAlmostEqual(sc.index100(110, 100), 110.0)
        self.assertEqual(sc.percentile_rank(5, [1, 2, 3, 4]), 100.0)
        self.assertEqual(sc.percentile_rank(0, [1, 2, 3, 4]), 0.0)
        self.assertEqual(sc.percentile_rank(2, [1, 2, 3]), 50.0)

    def test_weighted_not_simple_mean(self):
        self.assertAlmostEqual(sc.weighted_mean([4.0, 2.0], [300, 100]), 3.5)       # không phải 3,0
        self.assertAlmostEqual(sc.weighted_mean([4.0, None], [300, 100]), 4.0)
        self.assertIsNone(sc.weighted_mean([None], [1]))

    def test_window_same_period_benchmark_and_leap(self):
        days = pd.date_range('2016-01-01', '2026-03-31')
        y = pd.Series(np.where(days.year == 2026, 6.0, 5.0), index=days)
        D = pd.DataFrame({'ghi': y, 'poa': y, 'y': y, 'y0': y, 'temp': 28.0, 'prov': False, 'fc': False}, index=days)
        m = bp.window_metrics(D, pd.Timestamp('2026-03-10'), 14, '5y', 'C', None, None)
        self.assertAlmostEqual(m['yield_kwh_kwp'], 84.0)
        self.assertAlmostEqual(m['yield_hist_kwh_kwp'], 70.0)
        self.assertAlmostEqual(m['anomaly_pct'], 20.0)
        self.assertAlmostEqual(m['index'], 120.0)
        self.assertEqual(m['percentile'], 100.0)
        self.assertIsNone(m['gwh']); self.assertIsNone(m['cf_ac_pct']); self.assertIsNone(m['temp_effect_pct'])    # level C
        self.assertEqual(bp.shift_year(pd.Timestamp('2024-02-29'), 2025), pd.Timestamp('2025-02-28'))

    def test_company_weighting_and_equity(self):
        days = pd.date_range('2026-01-01', periods=3)
        def mk(v):
            return pd.DataFrame({'ghi': 5.0, 'poa': 5.0, 'y': v, 'y0': v, 'temp': 28.0, 'prov': False, 'fc': False}, index=days)
        pa = {'level': 'A', 'mwp_dc': 300.0, 'mw_ac': 240.0, 'stake_pct': 100.0}
        pb = {'level': 'B', 'mwp_dc': 100.0, 'mw_ac': 80.0, 'stake_pct': 25.0}
        Da, Db = bp.plant_daily_extra(mk(4.0), dict(pa)), bp.plant_daily_extra(mk(2.0), dict(pb))
        D_all, _ = bp.company_daily([(pa, Da), (pb, Db)], equity=False)
        self.assertAlmostEqual(D_all['y'].iloc[0], 3.5)                                # (4*300+2*100)/400
        self.assertAlmostEqual(D_all['cf_e'].iloc[0] / (D_all['cf_cap'].iloc[0] * 24) * 100, (4 * 300 + 2 * 100) / ((240 + 80) * 24) * 100)
        D_eq, _ = bp.company_daily([(pa, Da), (pb, Db)], equity=True)
        self.assertAlmostEqual(D_eq['y'].iloc[0], (4 * 300 + 2 * 25) / 325)            # trọng số = MWp × stake
        pc = {'level': 'C', 'mwp_dc': 50.0, 'mw_ac': None, 'stake_pct': None}
        Dc = bp.plant_daily_extra(mk(1.0), dict(pc))
        self.assertTrue(Dc['gwh_e'].isna().all() and Dc['cf_e'].isna().all())          # level C không gwh/cf
        D_eq2, use = bp.company_daily([(pa, Da), (pc, Dc)], equity=True)               # thiếu stake → loại khỏi equity
        self.assertEqual(len(use), 1)

    def test_blocks_to_hourly_conserves_energy(self):
        ends = pd.date_range('2026-06-01 03:00', periods=4, freq='3h')                # 03,06,09,12Z -> ban ngày VN
        b = pd.DataFrame({'ghi_wm2': [600.0, 700.0, 500.0, 300.0], 't2m_c': 30.0, 'ws10': 2.0, 'tcc': 10.0}, index=ends)
        h = sc.blocks_to_hourly(b, 11.5, 108.9)
        for e, g in b['ghi_wm2'].items():
            hrs = [e - pd.Timedelta(hours=k) for k in (3, 2, 1)]
            self.assertAlmostEqual(h.loc[hrs, 'ghi_wm2'].mean(), g, places=6)


if __name__ == '__main__':
    unittest.main()
