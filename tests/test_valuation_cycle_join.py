import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_backtest as vb  # noqa: E402
import valuation_cycle_join as vcj  # noqa: E402


def rows_demo():
    return [{'p': '2020-01', 'known': '2020-02-06', 'phase': 'expansion'},
            {'p': '2020-02', 'known': '2020-03-06', 'phase': 'slowdown'},
            {'p': '2020-03', 'known': None, 'phase': 'contraction'},      # thiếu known: bỏ
            {'p': '2020-04', 'known': '2020-05-06', 'phase': 'recovery'}]


class LabelTests(unittest.TestCase):
    def test_label_uses_known_date_not_period(self):
        lab = vcj.labels_from_rows(rows_demo(), 'cycle', ['2020-02', '2020-03', '2020-04', '2020-05'])
        self.assertEqual(lab['2020-02'], 'expansion')   # kỳ 2020-01 biết 06/02 <= cuối tháng 2
        self.assertEqual(lab['2020-03'], 'slowdown')    # kỳ 2020-02 biết 06/03
        self.assertEqual(lab['2020-04'], 'slowdown')    # kỳ 2020-03 thiếu known, vẫn slowdown (không đoán contraction)
        self.assertEqual(lab['2020-05'], 'recovery')

    def test_asof_date_stricter_than_month_end(self):
        lab = vcj.labels_from_rows(rows_demo(), 'cycle', ['2020-03'], cutoffs={'2020-03': '2020-03-05'})
        self.assertEqual(lab['2020-03'], 'expansion')   # 06/03 chưa biết tại 05/03

    def test_no_lookahead_future_rows_do_not_change_past(self):
        full = vcj.labels_from_rows(rows_demo(), 'cycle', ['2020-02', '2020-03'])
        cut = vcj.labels_from_rows(rows_demo()[:2], 'cycle', ['2020-02', '2020-03'])
        self.assertEqual(full, cut)
        mod = rows_demo(); mod[3]['phase'] = 'contraction'; mod[3]['p'] = '2020-04'
        self.assertEqual(vcj.labels_from_rows(mod, 'cycle', ['2020-03', '2020-04'])['2020-04'], 'slowdown')

    def test_stale_label_dropped(self):
        lab = vcj.labels_from_rows(rows_demo()[:1], 'cycle', ['2020-02', '2020-07', '2020-08'], max_stale=4)
        self.assertEqual(lab['2020-02'], 'expansion')
        self.assertEqual(lab['2020-05'] if '2020-05' in lab else None, None)
        self.assertIsNone(lab['2020-08'])

    def test_momentum_mode_uses_momentum_field(self):
        rows = [{'p': '2020-01', 'known': '2020-02-06', 'phase': None, 'momentum': 'accel'}]
        self.assertEqual(vcj.labels_from_rows(rows, 'momentum', ['2020-02'])['2020-02'], 'accel')

    def test_audit_detects_early_known(self):
        bad = [{'p': '2020-01', 'known': '2020-01-15'}]
        self.assertFalse(vcj.pit_audit(bad)['pit_ok'])
        self.assertTrue(vcj.pit_audit(rows_demo()[:2])['pit_ok'])

    def test_power_real_labels_pit(self):
        L = vcj.cycle_labels_monthly('power')
        self.assertTrue(L)
        cyc, _ = vcj.load_cycle('power')
        self.assertTrue(vcj.pit_audit(cyc['views']['all']['op']['rows'])['pit_ok'])
        self.assertIsNone(L.get('2017-02'))  # trước khi biết kỳ đầu tiên


class CellTests(unittest.TestCase):
    def setUp(self):
        self.rng = np.random.default_rng(3)
        T = 200
        self.T = T
        ret = self.rng.normal(0.02, 0.1, T); ex = ret - self.rng.normal(0.01, 0.05, T); ent = -np.abs(self.rng.normal(0.05, 0.05, T))
        self.ctx = vcj._Ctx(ret, ex, ent, 6, 300, self.rng)

    def test_small_cell_insufficient_numbers_null(self):
        m = np.zeros(self.T, bool); m[10:15] = True
        s = self.ctx.stat(m)
        self.assertEqual(s['rel'], 'insufficient'); self.assertIsNone(s['mean_ex']); self.assertIsNone(s['ci_ex'])
        self.assertEqual(s['n'], 5)

    def test_big_cell_has_stats_and_episodes(self):
        m = np.zeros(self.T, bool); m[10:40] = True; m[60:90] = True; m[110:140] = True; m[150:170] = True
        s = self.ctx.stat(m)
        self.assertEqual(s['rel'], 'exploratory'); self.assertEqual(s['episodes'], 4)
        self.assertIsNotNone(s['ci_ex']); self.assertLessEqual(s['ci_ex'][0], s['mean_ex']); self.assertGreaterEqual(s['ci_ex'][1], s['mean_ex'])
        self.assertTrue(0 <= s['dd_prob15'] <= s['dd_prob10'] <= 1)

    def test_val_state_edges(self):
        p = np.array([0, 9.99, 10, 24.9, 25, 74.9, 75, 89.9, 90, 100, np.nan])
        np.testing.assert_array_equal(vcj.val_state_index(p), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, -1])

    def test_compare_detects_real_difference_and_verdict(self):
        T = 400; rng = np.random.default_rng(5)
        a = np.zeros(T, bool); b = np.zeros(T, bool); a[::2] = True; b[1::2] = True
        ret = rng.normal(0, 0.05, T) + np.where(a, 0.20, 0.0); ex = ret.copy(); ent = -np.abs(ret)
        ctx = vcj._Ctx(ret, ex, ent, 1, 500, rng)
        c = ctx.compare(a, b, 'mean_ex')
        self.assertGreater(c['diff'], 0.1)
        self.assertEqual(vcj._verdict(c, +1), 'supported'); self.assertEqual(vcj._verdict(c, -1), 'contradicted')
        self.assertEqual(vcj._verdict({'diff': None, 'ci': None}, +1), 'insufficient')

    def test_hypothesis_insufficient_when_cells_empty(self):
        inp = {'monthly': {'dates': ['2020-01-31'] * 1}}  # không dùng
        T = 100; z = np.zeros(T, bool)
        ctxs = {h: vcj._Ctx(np.full(T, np.nan), np.full(T, np.nan), np.full(T, np.nan), h, 50, self.rng) for h in vcj.HORIZONS}
        mo = {'pe_agg': [10.0] * T, 'mcap': [100.0] * T, 'roe_ttm': [0.1] * T}
        hy = vcj._hypotheses(inp, mo, ctxs, np.full(T, -1), np.full(T, -1), vcj.CYCLE_STATES, np.full(T, np.nan), np.full(T, np.nan), {}, False,
                             {g: z for g in vcj.POOL_VAL}, {g: z for g in vcj.POOL_CYC})
        self.assertTrue(all(h['verdict'] in ('insufficient', 'info', 'not_applicable') for h in hy))
        self.assertEqual({h['id'] for h in hy}, {'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'family'})

    def test_momentum_marks_matrix_not_applicable(self):
        T = 80
        mdates = np.arange(np.datetime64('2018-01'), np.datetime64('2018-01') + np.timedelta64(T, 'M'), dtype='datetime64[M]')
        mend = (mdates + np.timedelta64(1, 'M')).astype('datetime64[D]') - np.timedelta64(1, 'D')
        days = np.arange(mend[0] - np.timedelta64(3, 'D'), mend[-1] + np.timedelta64(1, 'D'), dtype='datetime64[D]'); days = days[np.is_busday(days)]
        r = self.rng.normal(0.0003, 0.01, len(days)); px = 100 * np.cumprod(1 + r); vni = 100 * np.cumprod(1 + self.rng.normal(0, 0.01, len(days)))
        inp = {'daily': {'dates': [str(d) for d in days], 'px': list(px), 'vni': list(vni)},
               'monthly': {'dates': [str(d) for d in mend], 'pe_agg': [10.0] * T, 'mcap': [100.0] * T, 'roe_ttm': [0.1] * T}}
        pct = vb.rolling_stats(np.exp(np.cumsum(self.rng.normal(0, .05, T))), 60, 36)['pct']
        labs = {str(d)[:7]: vcj.MOMENTUM_STATES[i % 3] for i, d in enumerate(mdates)}
        j, lab = vcj.build_joint(inp, 'x', pct, pct, pct, labs, 'momentum', B=100)
        self.assertFalse(j['matrix_applicable']); self.assertEqual(j['cycle_states'], vcj.MOMENTUM_STATES)
        self.assertEqual(len(lab), T)
        self.assertNotEqual([h for h in j['hypotheses'] if h['id'] == 'H1'][0]['verdict'], 'not_applicable')   # momentum: H1 dùng accel/decel
        self.assertIn('accel', j['momentum_mapping'])

class MappingTests(unittest.TestCase):
    def test_every_input_key_has_explicit_map_to_existing_view(self):
        keys = [p.stem for p in (vcj.ROOT / 'data/valuation-backtest/input').glob('*.json')]
        self.assertTrue(keys)
        for k in keys:
            self.assertIn(k, vcj.CYCLE_MAP, k)
            meta = vcj.cycle_meta(k)
            self.assertTrue(meta['labels'], f'{k}: {meta.get("note")}')

    def test_momentum_no_phase_view_still_labels(self):
        meta = vcj.cycle_meta('sugar')
        self.assertEqual(meta['mode'], 'momentum')
        self.assertTrue(set(meta['labels'].values()) - {None} <= set(vcj.MOMENTUM_STATES))
        self.assertTrue(any(v for v in meta['labels'].values()))

    def test_seafood_uses_pang_view(self):
        meta = vcj.cycle_meta('seafood')
        self.assertEqual(meta['view'], 'pang'); self.assertTrue(meta['labels'])

    def test_explicit_args_override_map(self):
        self.assertEqual(vcj.resolve_cycle('seafood', view='shrimp')[1], 'shrimp')

    def test_basket_note_reports_differences(self):
        b = vcj._basket_note({'constituents': {'A': {}, 'B': {}, 'C': {}}}, {'view_tickers': ['A', 'B', 'D']})
        self.assertEqual(b['only_valuation'], ['C']); self.assertEqual(b['only_cycle'], ['D']); self.assertFalse(b['same'])

    def test_joint_excludes_covid_months_and_incomplete_horizon(self):
        from test_valuation_backtest import make_input  # noqa: PLC0415
        inp = make_input(T=120); mdates = np.array(inp['monthly']['dates'], dtype='datetime64[D]')
        months = [str(d)[:7] for d in mdates]
        labs = {m: 'expansion' for m in months}
        pct = vb.rolling_stats(np.exp(np.cumsum(np.random.default_rng(3).normal(0, .05, 120))), 60, 36)['pct']
        j, lab = vcj.build_joint(inp, 'x', pct, pct, pct, labs, 'cycle', B=100, excluded=set(months[70:80]))
        self.assertTrue(all(lab[i] is None for i in range(70, 80)))
        self.assertEqual(j['cycle_pit']['excluded_months'], months[70:80])


if __name__ == '__main__':
    unittest.main()