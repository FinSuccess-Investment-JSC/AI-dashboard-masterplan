import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_backtest as vb  # noqa: E402


def make_input(T=150, seed=1, neg_tail=False):
    rng = np.random.default_rng(seed)
    mdates = np.arange(np.datetime64('2012-01'), np.datetime64('2012-01') + np.timedelta64(T, 'M'), dtype='datetime64[M]')
    mend = (mdates + np.timedelta64(1, 'M')).astype('datetime64[D]') - np.timedelta64(1, 'D')
    days = np.arange(mend[0] - np.timedelta64(3, 'D'), mend[-1] + np.timedelta64(1, 'D'), dtype='datetime64[D]')
    days = days[np.is_busday(days)]
    r = rng.normal(0.0003, 0.012, len(days)); px = 100 * np.cumprod(1 + r); vni = 100 * np.cumprod(1 + rng.normal(0.0002, 0.01, len(days)))
    pe = 12 * np.exp(np.cumsum(rng.normal(0, 0.04, T))); pb = 1.5 * np.exp(np.cumsum(rng.normal(0, 0.03, T)))
    if neg_tail:
        pe[-6:] = np.nan
    f = lambda a: [None if not np.isfinite(v) else float(v) for v in a]
    return {'schema': 1, 'key': 'test', 'label': 'Test', 'sources': {'x': 'synthetic'},
            'daily': {'dates': [str(d) for d in days], 'px': f(px), 'vni': f(vni)},
            'monthly': {'dates': [str(d) for d in mend], 'pe_agg': f(pe), 'pb_agg': f(pb)},
            'data_quality': {}}


class Tests(unittest.TestCase):
    def test_percentile_no_lookahead(self):
        rng = np.random.default_rng(0); x = rng.lognormal(2, .3, 120); y = x.copy(); y[80:] *= 5
        a = vb.rolling_percentile(x, 60); b = vb.rolling_percentile(y, 60)
        np.testing.assert_array_equal(a[:80], b[:80])
        za = vb.robust_z(x, 60); zb = vb.robust_z(y, 60)
        np.testing.assert_array_equal(np.nan_to_num(za[:80]), np.nan_to_num(zb[:80]))

    def test_percentile_value(self):
        x = np.arange(1, 41, dtype=float)
        p = vb.rolling_percentile(x, None, min_obs=10)
        self.assertAlmostEqual(p[39], 100 * (39 + .5) / 40)

    def test_forward_and_excess(self):
        px = np.array([100., 110, 121, 100]); b = np.array([100., 100, 100, 100])
        np.testing.assert_allclose(vb.forward_returns(px, 2)[:2], [.21, 100 / 110 - 1])
        self.assertTrue(np.isnan(vb.forward_returns(px, 2)[2:]).all())
        np.testing.assert_allclose(vb.forward_excess(px, b, 1)[:3], [.1, .1, 100 / 121 - 1])

    def test_drawdown(self):
        px = np.array([100., 120, 90, 110, 100, 130]); didx = np.arange(6)
        e, m = vb.path_metrics(px, didx, 3)
        self.assertAlmostEqual(e[0], 90 / 100 - 1)       # đáy so với giá vào
        self.assertAlmostEqual(m[0], 90 / 120 - 1)       # peak-to-trough
        self.assertTrue(np.isnan(e[3:]).all())

    def test_km_censor(self):
        t = np.array([1., 2, 3, 4]); ev = np.array([1, 0, 1, 0], bool)
        ts, S = vb.km_curve(t, ev)
        self.assertAlmostEqual(S[0], .75); self.assertAlmostEqual(S[1], .75 * (1 - 1 / 2))
        self.assertEqual(vb.km_median(t, ev), 3.0)
        self.assertIsNone(vb.km_median(np.array([1., 2]), np.array([0, 0], bool)))

    def test_episodes(self):
        m = np.array([0, 1, 1, 0, 1, 1, 0, 0, 1], bool)
        np.testing.assert_array_equal(np.where(vb.episode_starts(m))[0], [1, 4, 8])

    def test_bootstrap_shape_and_range(self):
        rng = np.random.default_rng(3); idx = vb.stationary_bootstrap_idx(57, 300, 6, rng)
        self.assertEqual(idx.shape, (300, 57)); self.assertTrue(idx.min() >= 0 and idx.max() < 57)
        cont = (np.diff(idx, axis=1) == 1) | (np.diff(idx, axis=1) == -56)
        self.assertTrue(0.6 < cont.mean() < 0.95)  # độ dài khối trung bình ~6

    def test_holm_bh(self):
        p = np.array([0.01, 0.04, 0.03, 0.005])
        np.testing.assert_allclose(vb.holm(p), [0.03, 0.06, 0.06, 0.02])
        np.testing.assert_allclose(vb.bh(p), [0.02, 0.04, 0.04, 0.02])

    def test_walk_forward_uses_only_completed_labels(self):
        T, h = 160, 6; rng = np.random.default_rng(5)
        X = rng.random((T, 1)); y = (rng.random(T) < .5).astype(float)
        p1, _, st = vb.walk_forward_model(X, y, h, train_min=60)
        y2 = y.copy(); y2[100:] = 1 - y2[100:]            # đổi nhãn từ tháng 100: dự báo tại t <= 100+h phải y nguyên
        p2, _, _ = vb.walk_forward_model(X, y2, h, train_min=60)
        np.testing.assert_allclose(p1[:100 + h], p2[:100 + h], equal_nan=True)
        self.assertFalse(np.allclose(p1[100 + h + 4:], p2[100 + h + 4:], equal_nan=True))

    def test_insufficient_bucket(self):
        pc = np.full(60, np.nan); pc[30:] = np.linspace(1, 99, 30)
        ret = np.r_[np.full(30, np.nan), np.random.default_rng(1).normal(0, .1, 30)]
        rows, _ = vb.bucket_stats(pc, ret, ret, 6, 200, np.random.default_rng(0))
        self.assertTrue(all(r['rel'] == 'insufficient' if 'rel' in r else vb.reliability(r, 'low') == 'insufficient' for r in rows))

    def test_pe_null_when_loss(self):
        out = vb.build_output(make_input(neg_tail=True), B=100)
        self.assertEqual(out['series']['pe'][-1], None)
        self.assertIn('pb', out['snapshot'])

    def test_full_schema_and_determinism(self):
        inp = make_input()
        o1 = vb.build_output(inp, B=150); o2 = vb.build_output(inp, B=150)
        self.assertEqual(o1, o2)
        for k in ('snapshot', 'series', 'buckets', 'correction', 'scatter', 'qreg', 'joint', 'event_study', 'oos', 'tests', 'fundamental', 'config'):
            self.assertIn(k, o1)
        self.assertEqual(o1['config']['primary_metric'], 'pe')
        self.assertIn('tried', o1['tests'])
        self.assertEqual(len(o1['series']['dates']), 150)

    def test_ar1_halflife_only_stable(self):
        rw = np.cumsum(np.random.default_rng(2).normal(0, 1, 200)) + 50
        r = vb.ar1_halflife(np.exp(rw / 50)); self.assertTrue(r['half_life'] is None or 0 < r['phi'] < 1)
        x = np.zeros(300)
        rng = np.random.default_rng(1)
        for i in range(1, 300):
            x[i] = .9 * x[i - 1] + rng.normal()
        r = vb.ar1_halflife(x); self.assertTrue(0 < r['phi'] < 1 and r['half_life'] > 0)
        self.assertIsNone(vb.ar1_halflife(1.05 ** np.arange(100.) + np.sin(np.arange(100.)))['half_life'])

class HorizonAndPolicyTests(unittest.TestCase):
    def test_horizon_needs_session_after_entry_plus_h_months(self):
        md = np.array(['2026-05-29', '2026-06-30', '2026-07-31', '2026-08-31', '2026-09-30', '2026-10-30', '2026-11-30', '2026-12-08'], dtype='datetime64[D]')
        ok = vb.horizon_ok(md, 6)
        self.assertTrue(ok[0])                    # 29/05 + 6T = 29/11 <= 30/11
        self.assertFalse(ok[1])                   # 30/06 + 6T = 30/12 > 08/12: chưa đủ kỳ (pending)
        self.assertFalse(vb.horizon_ok(md, 1)[-1])
        self.assertFalse(vb.horizon_ok(md, 1)[-2])   # 30/11 + 1T = 30/12 > 08/12

    def test_horizon_excluded_window_dropped(self):
        md = np.array(['2020-01-31', '2020-02-28', '2020-03-31', '2020-04-30', '2020-05-29', '2020-06-30'], dtype='datetime64[D]')
        ok = vb.horizon_ok(md, 1, excluded={'2020-03'})
        self.assertEqual(list(ok), [True, False, False, True, True, False])

    def test_aviation_primary_pb_with_reason_and_covid_excluded(self):
        self.assertIn('aviation', vb.PRIMARY_PB); self.assertIn('aviation', vb.PRIMARY_REASON)
        ex, note = vb.cycle_exclusions('aviation')
        self.assertIn('2020-06', ex); self.assertNotIn('2019-12', ex); self.assertTrue(note)

    def test_window_obs_and_note(self):
        x = np.array([1, np.nan, 3, 4, 5.0]); self.assertEqual(list(vb.window_obs(x, 3)), [1, 1, 2, 2, 3])
        out = vb.build_output(make_input(T=100), B=100)
        self.assertIn('60T', out['window_note']); self.assertEqual(out['config']['min_obs_pct']['60'], 36)
        self.assertIn('win_rel_rule', out['config'])

    def test_last_partial_month_not_complete_in_output(self):
        inp = make_input(T=100); inp['monthly']['dates'][-1] = str(np.datetime64(inp['monthly']['dates'][-1]) - np.timedelta64(20, 'D'))
        out = vb.build_output(inp, B=100)
        self.assertIsNone(out['series']['fwd']['6'][-1]); self.assertIsNone(out['series']['fwd']['6'][-6])


class SectorProfileTests(unittest.TestCase):
    def setUp(self):
        self._saved = dict(vb.SECTOR_PROFILES)

    def tearDown(self):
        vb.SECTOR_PROFILES.clear(); vb.SECTOR_PROFILES.update(self._saved)

    @staticmethod
    def with_extras(T=150, seed=3, top1_now=0.3, ge50_months=0):
        inp = make_input(T=T, seed=seed); rng = np.random.default_rng(seed + 1); mo = inp['monthly']
        pn = 14 * np.exp(np.cumsum(rng.normal(0, 0.03, T))); pn[:36] = np.nan
        pr = rng.normal(0, 0.3, T); pr[:36] = np.nan                      # P/B hiệu chỉnh ROE: có giá trị âm
        f = lambda a: [None if not np.isfinite(v) else float(v) for v in a]  # noqa: E731
        share = np.full(T, 0.30); share[:ge50_months] = 0.55; share[-1] = top1_now
        mo['pe_norm'] = f(pn); mo['pb_resid'] = f(pr); mo['top1_mcap_share'] = f(share)
        mo['top1_ticker'] = ['AAA'] * T
        mo['pe_ex_top1'] = f(np.array(mo['pe_agg'], float) * 0.8); mo['pb_ex_top1'] = f(np.array(mo['pb_agg'], float) * 0.8)
        return inp

    def test_primary_override_goes_to_config_and_buckets(self):
        vb.SECTOR_PROFILES['test'] = {'primary': 'pe_norm', 'primary_reason': 'Lý do thử', 'universe_notes': ['Ghi chú 1']}
        out = vb.build_output(self.with_extras(), B=100)
        c = out['config']
        self.assertEqual(c['primary_metric'], 'pe_norm'); self.assertEqual(c['default_valuation'], 'pe_norm')
        self.assertEqual(c['primary_reason'], 'Lý do thử'); self.assertEqual(c['universe_notes'], ['Ghi chú 1']); self.assertFalse(c['descriptive_only'])
        self.assertEqual(out['snapshot']['primary_metric'], 'pe_norm'); self.assertEqual(out['tests']['multiple']['primary_metric'], 'pe_norm')
        for m in ('pe', 'pb', 'pe_norm', 'pb_resid'):
            self.assertIn(m, out['buckets'])
        self.assertEqual(sorted(out['buckets']['pe_norm']), ['120', '36', '60', 'exp'])         # chỉ số chính: đủ cửa sổ
        self.assertEqual(sorted(out['buckets']['pe_norm']['60']), ['1', '12', '24', '3', '6'])  # và đủ kỳ hạn
        self.assertEqual(sorted(out['buckets']['pe_norm']['36']), ['12', '6'])
        self.assertEqual(list(out['buckets']['pb_resid']), ['60'])
        self.assertIn('pe_norm', out['correction']); self.assertIn('pe_norm', out['series']['roll'])
        self.assertTrue(out['triggers']['rules']['T1']['metric'] == 'pe_norm' and out['thresholds']['primary_metric'] == 'pe_norm')
        self.assertNotIn('v2_error', out['data_quality'])
        # percentile PIT của chỉ số chính chỉ có từ khi đủ min_obs (36 mốc pe_norm sau 36 tháng NaN đầu)
        pct = out['series']['roll']['pe_norm']['60']['pct']
        self.assertTrue(all(v is None for v in pct[:71])); self.assertIsNotNone(pct[-1])

    def test_pb_resid_primary_handles_negative_values(self):
        vb.SECTOR_PROFILES['test'] = {'primary': 'pb_resid'}
        out = vb.build_output(self.with_extras(), B=100)
        self.assertEqual(out['config']['primary_metric'], 'pb_resid')
        self.assertTrue(any(v is not None and v < 0 for v in out['series']['pb_resid']))
        self.assertEqual(sorted(out['buckets']['pb_resid']), ['120', '36', '60', 'exp'])
        self.assertTrue(any(v is not None for v in out['series']['rz']['pb_resid']))     # robust Z tuyến tính cho chuỗi có giá trị <= 0
        self.assertNotIn('v2_error', out['data_quality'])

    def test_primary_missing_in_input_falls_back_and_says_so(self):
        vb.SECTOR_PROFILES['test'] = {'primary': 'pe_norm'}
        out = vb.build_output(make_input(), B=100)
        self.assertEqual(out['config']['primary_metric'], 'pe'); self.assertEqual(out['config']['primary_metric_requested'], 'pe_norm')
        self.assertIn('primary_metric_fallback', out['config'])

    def test_descriptive_only(self):
        vb.SECTOR_PROFILES['test'] = {'primary': 'pe', 'descriptive_only': True}
        out = vb.build_output(make_input(), B=100)
        self.assertTrue(out['config']['descriptive_only']); self.assertEqual(out['evidence']['class'], 'Descriptive Only')
        self.assertTrue(out['evidence']['descriptive_only']); self.assertIn('class_computed', out['evidence'])

    def test_undeclared_sector_keeps_old_behaviour(self):
        out = vb.build_output(make_input(), B=100)                 # key 'test' không khai báo
        c = out['config']
        self.assertEqual(c['primary_metric'], 'pe'); self.assertFalse(c['descriptive_only']); self.assertEqual(c['universe_notes'], [])
        self.assertIsNone(c['primary_reason']); self.assertFalse(c['profile_declared'])
        self.assertNotEqual(out['evidence']['class'], 'Descriptive Only')
        self.assertEqual(vb.sector_profile('khong_khai_bao')['primary'], 'pe')
        for k in vb.PRIMARY_PB:
            if k not in vb.SECTOR_PROFILES:
                self.assertEqual(vb.sector_profile(k)['primary'], 'pb')
        self.assertEqual(vb.sector_profile('aviation')['primary_reason'], vb.PRIMARY_REASON['aviation'])

    def test_declared_profiles_are_well_formed(self):
        decided = {'beer': 'pe_norm', 'retail': 'pe_norm', 'pharma': 'pe_norm', 'chloralkali': 'pe_norm', 'agri': 'pb_resid', 'dairy': 'pe', 'telecom': 'pe'}
        self.assertEqual(len(vb.SECTOR_PROFILES), 23)
        for k, p in vb.SECTOR_PROFILES.items():
            self.assertIn(p['primary'], vb.PRIMARY_IDS, k)
            self.assertTrue(p['primary_reason'] and len(p['primary_reason']) <= 240, k)
            self.assertTrue(0 < len(p['universe_notes']) <= 3, k)
        for k, m in decided.items():
            self.assertEqual(vb.sector_profile(k)['primary'], m, k)
        self.assertTrue(vb.sector_profile('telecom')['descriptive_only'])
        self.assertEqual(sum(1 for p in vb.SECTOR_PROFILES.values() if p.get('descriptive_only')), 1)
        for k in vb.PRIMARY_PB & set(vb.SECTOR_PROFILES):
            self.assertEqual(vb.SECTOR_PROFILES[k]['primary'], 'pb', k)

    def test_top1_gate_rule(self):
        md = [f'2020-{i:02d}-28' for i in range(1, 13)] * 2
        self.assertTrue(vb.top1_gate([0.2] * 23 + [0.41], ['A'] * 24, md)['include'])            # >= 40% tháng cuối
        self.assertFalse(vb.top1_gate([0.2] * 23 + [0.39], ['A'] * 24, md)['include'])
        self.assertTrue(vb.top1_gate([0.55] * 13 + [0.2] * 11, ['A'] * 24, md)['include'])       # >= 50% ở > 12 tháng
        self.assertFalse(vb.top1_gate([0.55] * 12 + [0.2] * 12, ['A'] * 24, md)['include'])
        self.assertFalse(vb.top1_gate(None, None, md)['include'])

    def test_ex_top1_series_buckets_and_concentration(self):
        out = vb.build_output(self.with_extras(top1_now=0.45), B=100)
        for m in ('pe_ex_top1', 'pb_ex_top1'):
            self.assertIn(m, out['series']); self.assertIn(m, out['buckets']); self.assertEqual(sorted(out['buckets'][m]['60']), ['12', '6'])
        ids = {c['id']: c for c in out['metric_catalog']}
        self.assertEqual(ids['pe_ex_top1']['label'], 'P/E bỏ mã lớn nhất'); self.assertEqual(ids['pb_ex_top1']['label'], 'P/B bỏ mã lớn nhất')
        conc = out['data_quality']['concentration']
        self.assertEqual(conc['top1_ticker_now'], 'AAA'); self.assertAlmostEqual(conc['top1_share_now'], 0.45)
        self.assertEqual(conc['top1_by_month'][0][1], 'AAA'); self.assertEqual(len(conc['top1_by_month']), 150)
        self.assertTrue(out['data_quality']['ex_top1']['created'])
        # không đủ chi phối: không tạo chuỗi, ghi lý do
        out2 = vb.build_output(self.with_extras(top1_now=0.30), B=100)
        self.assertNotIn('pe_ex_top1', out2['series']); self.assertNotIn('pe_ex_top1', out2['buckets'])
        self.assertFalse(out2['data_quality']['ex_top1']['created']); self.assertTrue(out2['data_quality']['ex_top1']['why_not'])


if __name__ == '__main__':
    unittest.main()
