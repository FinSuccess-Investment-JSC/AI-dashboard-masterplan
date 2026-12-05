import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import solar_common as sc  # noqa: E402


class SolarPipelineShapeTest(unittest.TestCase):
    """Chạy build_solar_potential.py trên dữ liệu TỔNG HỢP trong thư mục tạm (không đụng repo) để kiểm cấu trúc đầu ra theo SCHEMA §3."""

    def test_schema_shape_levels_and_company(self):
        import pvlib
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            plants = [
                {'id': 'p-a', 'name_vi': 'A', 'province': 'X', 'region': 'Nam Trung Bộ', 'lat': 11.5, 'lon': 108.9, 'coord_estimated': False, 'mwp_dc': 100.0, 'mw_ac': 80.0,
                 'dc_ac': 1.25, 'ticker': 'TT', 'stake_pct': 50.0, 'level': 'A', 'tilt_deg': 10, 'azimuth_deg': 180, 'mount': 'fixed', 'temp_coeff_pct_per_c': -0.35, 'inverter_eff': 0.98},
                {'id': 'p-c', 'name_vi': 'C', 'province': 'Y', 'region': 'Tây Nguyên', 'lat': 13.9, 'lon': 108.0, 'coord_estimated': True, 'mwp_dc': None, 'mw_ac': None,
                 'ticker': 'TT', 'stake_pct': None, 'level': 'C'}]
            (d / 'm.json').write_text(json.dumps({'meta': {}, 'plants': plants}), encoding='utf-8')
            idx = pd.date_range('2016-01-01', '2026-06-30 23:00', freq='h')
            for p in plants:
                sp = pvlib.solarposition.get_solarposition((idx + pd.Timedelta(minutes=30)).tz_localize('UTC'), p['lat'], p['lon'])
                cs = pvlib.clearsky.haurwitz(sp['apparent_zenith'].clip(upper=90))['ghi'].values * 0.7
                df = pd.DataFrame({'ghi_wm2': cs, 'dni_wm2': np.nan, 'dhi_wm2': np.nan, 't2m_c': 28.0, 'ws10': 2.0, 'sp_pa': np.nan, 'src': 'nasa_power'}, index=idx)
                sc.write_hist(df, d / 'raw' / 'hist' / f"{p['id']}.csv")
            r = subprocess.run([sys.executable, str(ROOT / 'scripts/build_solar_potential.py'), '--master', str(d / 'm.json'), '--raw', str(d / 'raw'),
                                '--out-js', str(d / 'o.js'), '--out-json', str(d / 'o.json'), '--bias', str(d / 'b.json'), '--no-gsa'],
                               capture_output=True, text=True, env={**__import__('os').environ, 'PYTHONUTF8': '1'})
            self.assertEqual(r.returncode, 0, r.stderr[-800:])
            self.assertTrue((d / 'o.js').read_text(encoding='utf-8').startswith('window.SOLAR_POTENTIAL = '))
            o = json.loads((d / 'o.json').read_text(encoding='utf-8'))
            a, c = o['plants']['p-a'], o['plants']['p-c']
            for k in ('name_vi', 'province', 'level', 'metrics', 'week26', 'month12', 'seasonal', 'daily14', 'temp30', 'forecast', 'asof', 'provisional_days'):
                self.assertIn(k, a)
            self.assertEqual(a['asof'], '2026-06-30')
            self.assertEqual(len(a['seasonal']['daily_ghi']['cur']), 366)
            self.assertEqual(len(a['week26']['5y']), 26); self.assertEqual(len(a['month12']['10y']), 12)
            self.assertEqual(a['month12']['5y'][-1]['month'], '2026-06')
            self.assertEqual(len(a['temp30']), 30)
            m = a['metrics']['30']['5y']
            self.assertIsNotNone(m['cf_ac_pct']); self.assertIsNotNone(m['gwh']); self.assertIsNotNone(m['temp_effect_pct'])
            self.assertLess(m['temp_effect_pct'], 0)
            self.assertAlmostEqual(m['anomaly_pct'], 0.0, delta=1.0)          # chuỗi tổng hợp lặp lại mỗi năm → ~0 %
            self.assertIsNone(c['temp30']); self.assertIsNone(c['metrics']['30']['5y']['gwh']); self.assertIsNone(c['metrics']['30']['5y']['cf_ac_pct'])
            self.assertIsNone(c['seasonal']['daily_cf']); self.assertIsNone(c['forecast'])      # không có run GFS → không dự báo, không điền
            tt = o['companies']['TT']
            self.assertEqual(tt['mwp_total'], 100.0)
            self.assertEqual(tt['mwp_equity'], 50.0)
            self.assertIn('metrics', tt['views']['all'])
            self.assertEqual(tt['views']['equity']['levels'], {'A': 1, 'B': 0, 'C': 0})


if __name__ == '__main__':
    unittest.main()
