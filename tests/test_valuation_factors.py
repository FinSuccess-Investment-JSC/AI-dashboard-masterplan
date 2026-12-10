import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_factors as vf  # noqa: E402

nan = float('nan')


def test_loss_stats_profit_turns_negative_and_zero():
    # mã 3 lãi -> lỗ (âm), mã 2 LNST ~ 0 (tính là lỗ: <= 0), mã 4 thiếu LNST (không tính vào mẫu số)
    r = vf.loss_stats([100, 100, 200, 100], [10, 0.0, -5, nan], [50, 50, 100, 50])
    assert math.isclose(r['loss_ratio'], 2 / 3)
    assert math.isclose(r['loss_mcap_ratio'], 300 / 400)
    assert math.isclose(r['coverage'], 400 / 500)
    assert math.isclose(r['roe_agg'], 5 / 200)


def test_negative_equity_share_and_roe_none():
    r = vf.loss_stats([100, 300], [5, 5], [-10, 50])
    assert math.isclose(r['neg_equity_mcap_ratio'], 100 / 400)
    assert math.isclose(r['roe_agg'], 10 / 40)
    z = vf.loss_stats([100], [5], [-10])
    assert z['roe_agg'] is None


def test_no_data_returns_none_not_zero():
    r = vf.loss_stats([nan, nan], [1, 1], [1, 1])
    assert all(v is None for v in r.values())
    r = vf.loss_stats([100, 100], [nan, nan], [nan, nan])
    assert r['loss_ratio'] is None and r['neg_equity_mcap_ratio'] is None and r['coverage'] == 0.0


def test_ttm_asof_not_before_publication():
    ttm = {1: (10.0, '2020-05-15', '2020-03-31'), 2: (12.0, '2020-08-14', '2020-06-30')}
    assert vf.ttm_asof(ttm, '2020-05-14') is None      # BCTC chưa công bố, không forward-fill
    assert vf.ttm_asof(ttm, '2020-05-15') == 10.0
    assert vf.ttm_asof(ttm, '2020-08-13') == 10.0
    assert vf.ttm_asof(ttm, '2020-12-31') == 12.0


def test_shift_years_leap_day():
    assert vf.shift_years('2024-02-29', 1) == '2023-02-28'
    assert vf.shift_years('2026-12-08', 3) == '2023-12-08'


def test_norm_earnings_needs_min_points_and_ipo_excluded():
    m = [100.0, 100.0, 100.0]
    h = np.array([[10, 10, 10], [20, nan, 5], [30, nan, nan], [nan, nan, nan], [nan, nan, nan]], float)
    pe, cov = vf.norm_earnings_agg(m, h)           # mã 2 (IPO, 1 mốc) và mã 3 (2 mốc) bị loại; chỉ mã 1 đủ 3 mốc
    assert math.isclose(pe, 100 / 20)
    assert math.isclose(cov, 1 / 3)


def test_norm_earnings_negative_sum_is_null_and_smooths_loss_year():
    h = np.array([[-30.0], [20.0], [20.0], [20.0], [20.0]])
    pe, cov = vf.norm_earnings_agg([100.0], h)      # TB = 10 dù năm hiện tại lỗ
    assert math.isclose(pe, 10.0) and cov == 1.0
    pe, _ = vf.norm_earnings_agg([100.0], np.array([[-30.0], [-20.0], [-20.0]]))
    assert pe is None


def test_pe_norm_blocked_when_denominator_tiny():
    h = np.array([[0.002], [0.002], [0.002]])       # mẫu số 0,002 so với vốn hóa 100 -> 50000x vô nghĩa
    assert vf.norm_earnings_agg([100.0], h)[0] is None
    assert vf.norm_earnings_agg([100.0], np.array([[0.6]] * 3))[0] is not None      # 166x còn <= 200
    r = vf.factors_from_ratios([100.0] * 36, [50000.0] * 36, [2.0] * 36, [0.1] * 36)
    assert all(v is None for v in r['pe_norm'])


def test_norm_earnings_uses_only_given_history():
    # P/E chuẩn hóa tại t không đổi nếu thay đổi dữ liệu SAU t (hàm không nhận dữ liệu tương lai)
    h = np.array([[10.0], [10.0], [10.0]])
    assert vf.norm_earnings_agg([50.0], h)[0] == vf.norm_earnings_agg([50.0], h.copy())[0]


def test_norm_roe_pe():
    roe = [0.10] * 40 + [0.20]
    assert math.isclose(vf.norm_roe_pe([100.0], [50.0], roe), 100 / (0.10 * 50))
    assert vf.norm_roe_pe([100.0], [50.0], [0.1] * 10) is None        # thiếu mẫu
    assert vf.norm_roe_pe([100.0], [-50.0], [0.1] * 40) is None       # VCSH âm
    assert vf.norm_roe_pe([100.0], [50.0], [-0.1] * 40) is None       # ROE chuẩn hóa <= 0


def test_pb_resid_is_pit_and_ignores_future():
    rng = np.random.default_rng(1)
    T = 80
    roe = 0.08 + 0.1 * rng.random(T)
    pb = np.exp(0.2 + 6 * roe + 0.05 * rng.standard_normal(T))
    r1, _ = vf.rolling_pb_resid(pb, roe)
    pb2 = pb.copy(); pb2[60:] *= 5.0              # sửa tương lai
    roe2 = roe.copy(); roe2[60:] *= 0.1
    r2, _ = vf.rolling_pb_resid(pb2, roe2)
    assert all(r1[t] is None for t in range(36))
    for t in range(36, 60):
        assert r1[t] is not None and math.isclose(r1[t], r2[t], abs_tol=1e-12)
    assert abs(np.mean([r1[t] for t in range(36, 80)])) < 0.1   # residual nhỏ khi quan hệ đúng


def test_pb_resid_skips_nonpositive_inputs():
    T = 60
    pb = [1.5] * T; roe = [0.1 + 0.001 * i for i in range(T)]
    pb[50] = None; roe[51] = -0.02; pb[52] = -1.0
    r, meta = vf.rolling_pb_resid(pb, roe)
    assert r[50] is None and r[51] is None and r[52] is None
    assert r[55] is not None and meta[55][0] == 55 - 3     # 3 tháng không hợp lệ bị loại khỏi train
    assert r[10] is None                                    # chưa đủ train


def test_pb_resid_with_growth_regressor():
    rng = np.random.default_rng(2)
    T = 70
    roe = 0.1 + 0.05 * rng.random(T); g = rng.standard_normal(T) * 0.1
    pb = np.exp(0.1 + 5 * roe + 0.5 * g)
    r, _ = vf.rolling_pb_resid(pb, roe, g=g)
    assert r[-1] is not None and abs(r[-1]) < 1e-6
    g2 = g.copy(); g2[10] = nan
    r2, _ = vf.rolling_pb_resid(pb, roe, g=g2)
    assert r2[10] is None


def test_justified_pb_requires_ke_gt_g():
    assert vf.justified_pb([0.15], ke=0.05, g=0.05) == [None]
    assert vf.justified_pb([0.15], ke=0.04, g=0.05) == [None]
    out = vf.justified_pb([0.15, 0.03, None], ke=0.12, g=0.05)
    assert math.isclose(out[0], 0.10 / 0.07) and out[1] is None and out[2] is None


def test_relative_null_when_denominator_invalid():
    assert vf.relative([10, 10, None, -5], [5, None, 5, 5]) == [2.0, None, None, None]
    assert vf.relative([10], [0]) == [None]


def test_lag_sensitivity_identical_and_shifted():
    base = [10 + 0.1 * i for i in range(60)]
    res = vf.lag_sensitivity({0: base, 15: base, 30: [x * 1.1 for x in base]})
    assert res['15']['abs_diff_max'] == 0.0 and res['15']['spearman'] == 1.0
    assert math.isclose(res['30']['abs_diff_median'], 0.1, abs_tol=1e-3)
    assert res['0']['last'] == round(base[-1], 4)


def test_lag_sensitivity_handles_nm_months():
    base = [10.0] * 40 + [None] * 5 + [12.0] * 15
    other = [10.0] * 40 + [None] * 5 + [12.0] * 15
    res = vf.lag_sensitivity({0: base, 15: other})
    assert res['15']['n'] == 55


def test_factors_from_ratios_wi_style():
    T = 120
    mc = [1000.0 * (1 + 0.01 * i) for i in range(T)]
    pe = [10.0] * T
    pb = [1.5] * T
    roe = [0.15] * T
    f = vf.factors_from_ratios(mc, pe, pb, roe)
    assert f['pe_norm'][0] is None and f['pe_norm'][12] is None           # < 3 mốc năm
    assert f['pe_norm'][24] is not None
    assert f['pe_norm'][24] > 10                                             # vốn hóa tăng, LNST quá khứ thấp hơn
    assert f['pb_resid'][10] is None and len(f['pb_just']) == T
    pe2 = [None] * T
    assert all(x is None for x in vf.factors_from_ratios(mc, pe2, pb, roe)['pe_norm'])
