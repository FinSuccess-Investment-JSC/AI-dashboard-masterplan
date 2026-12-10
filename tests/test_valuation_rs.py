import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_rs as rs  # noqa: E402


def test_rank_ties_average():
    assert list(rs.avg_rank([3, 1, 3, 2])) == [3.5, 1.0, 3.5, 2.0]
    out = rs.rs_scores([10, 20, 20, 30])
    assert list(out) == [0.0, 50.0, 50.0, 100.0]


def test_rs_n_less_than_2_is_nan():
    assert np.isnan(rs.rs_scores([1.0])).all()
    assert np.isnan(rs.rs_scores([np.nan, 1.0, np.nan])).all()
    out = rs.rs_scores([np.nan, 1.0, 2.0])
    assert np.isnan(out[0]) and out[1] == 0.0 and out[2] == 100.0


def test_rank_desc_and_n():
    r, n = rs.rank_desc([1, 3, 3, np.nan])
    assert n == 3 and list(r[:3]) == [3, 1, 1] and np.isnan(r[3])


def test_m12_1_uses_t_minus_1_and_t_minus_12():
    p = list(np.arange(1.0, 31.0))
    v = [100.0] * 30
    k = 20
    assert math.isclose(rs.m12_1(p, v, k), math.log(p[k - 1] / p[k - 12]))
    assert np.isnan(rs.m12_1(p, v, 11))  # k-12 < 0


def test_no_lookahead_rs_unchanged_by_future_prices():
    rng = np.random.default_rng(1)
    P = np.cumprod(1 + rng.normal(0, .05, (6, 40)), axis=1) * 100
    V = np.cumprod(1 + rng.normal(0, .03, 40)) * 100
    k = 25
    _, _, RS1, _, _ = rs.compute_rs(P, V)
    P2, V2 = P.copy(), V.copy()
    P2[:, k:] *= rng.uniform(0.5, 2, (6, 40 - k))  # đổi giá từ tháng t trở đi (kể cả t)
    V2[k:] *= 3
    _, _, RS2, _, _ = rs.compute_rs(P2, V2)
    assert np.allclose(RS1[:, :k + 1], RS2[:, :k + 1], equal_nan=True)


def test_spearman_known():
    assert math.isclose(rs.spearman([1, 2, 3, 4, 5], [10, 20, 30, 40, 50]), 1.0)
    assert math.isclose(rs.spearman([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]), -1.0)
    assert np.isnan(rs.spearman([1, 1, 1, 1], [1, 2, 3, 4]))


def _synthetic(strong=True, S=12, T=90):
    """Ngành có động lượng bền: RS cao -> vượt trội tiếp (drift riêng, ổn định)."""
    rng = np.random.default_rng(7)
    drift = np.linspace(-0.01, 0.01, S) * (1 if strong else 0)
    P = np.zeros((S, T)); P[:, 0] = 100
    for t in range(1, T):
        P[:, t] = P[:, t - 1] * (1 + drift + rng.normal(0, .01 if strong else .05, S))
    V = np.full(T, 100.0)
    return P, V


def test_ic_positive_with_known_relationship():
    P, V = _synthetic(True)
    _, _, RS, _, _ = rs.compute_rs(P, V)
    E, _, _ = rs.forward_excess(P, V, 6)
    months = list(range(2000 * 12, 2000 * 12 + P.shape[1]))
    ic, _, ics = rs.ic_stats(RS, E, months, 6)
    assert ic['mean'] > 0.5 and ic['ci95'][0] > 0 and ic['n_months'] == len(ics)
    # nhãn chưa hoàn tất không dùng: tháng cuối h tháng không có IC
    assert ic['last_month'] == rs.mlabel(months[-1 - 6])


def test_forward_excess_in_pp_and_incomplete_nan():
    P = np.array([[100., 110., 121.], [100., 100., 100.]])
    V = np.array([100., 105., 110.])
    E, _, _ = rs.forward_excess(P, V, 1)
    assert math.isclose(E[0, 0], 100 * (0.10 - 0.05)) and np.isnan(E[0, 2])


def test_bootstrap_blocks_keep_month_vectors():
    rng = np.random.default_rng(0)
    idx = rs.block_indices(30, 6, rng)
    assert len(idx) == 30 and all(0 <= i < 30 for i in idx)
    for b in range(0, 30, 6):  # mỗi khối là 6 tháng liên tiếp
        run = idx[b:b + 6]
        assert run == list(range(run[0], run[0] + 6))
    # chỉ số là tháng (một vector/tháng): IC của tháng gắn nguyên, mean bootstrap nằm trong [min, max]
    vals = np.arange(30, dtype=float)
    lo, hi = rs.block_boot_mean_ci(vals, 6, n_boot=200)
    assert 0 <= lo <= hi <= 29
    assert rs.block_boot_mean_ci(vals, 6, n_boot=200) == [lo, hi]  # seed cố định


def test_net_cost():
    assert math.isclose(rs.net(0.0), (1 - .0015) * (1 - .0025) - 1)


def _rand_panel(S=8, T=70, seed=3):
    rng = np.random.default_rng(seed)
    V = np.cumprod(1 + rng.normal(0.005, .04, T)) * 100
    rm = V[1:] / V[:-1] - 1
    P = np.zeros((S, T)); P[:, 0] = 100
    for s in range(S):
        P[s, 1:] = 100 * np.cumprod(1 + (0.5 + s * 0.2) * rm + rng.normal(0, .02, T - 1))
    return P, V


def test_resid_no_lookahead_and_na():
    P, V = _rand_panel()
    k = 50
    base = rs.resid_12_1(P[0], V, k)
    P2, V2 = P.copy(), V.copy()
    P2[:, k:] *= 3; V2[k:] *= 2  # đổi giá từ tháng k trở đi
    assert math.isclose(base, rs.resid_12_1(P2[0], V2, k))
    assert np.isnan(rs.resid_12_1(P[0], V, 20))  # < 30 cặp
    assert np.isnan(rs.resid_12_1(P[0], V, 5))


def test_resid_removes_beta():
    # ngành = 1.5 * thị trường (log) -> residual momentum ~ 0 dù M12_1 thô khác 0
    rng = np.random.default_rng(5)
    rm = rng.normal(0.01, .05, 69)
    V = 100 * np.exp(np.concatenate([[0], np.cumsum(rm)]))
    P = 100 * np.exp(np.concatenate([[0], np.cumsum(1.5 * rm)]))
    assert abs(rs.resid_12_1(P, V, 60)) < 1e-9
    assert abs(rs.m12_1(P, V, 60)) > 0.01


def test_tail_stats_known():
    t = rs.tail_stats(list(range(1, 101)))  # 1..100
    assert t['n'] == 100 and math.isclose(t['cvar5'], 3.0) and math.isclose(t['q25'], 25.75)
    assert rs.tail_stats([]) is None


def test_tail_block_na_when_small():
    Em = np.arange(10, dtype=float).reshape(1, 10)
    out = rs.tail_block_for(Em, np.ones((1, 10)), 6)
    assert out['status'] == 'N/A'


def test_tail_block_conditional_and_ci():
    rng = np.random.default_rng(2)
    Em = rng.normal(0, 5, (3, 60))
    on = (rng.random((3, 60)) > .5).astype(float)
    out = rs.tail_block_for(Em, on, 6)
    assert out['status'] == 'ok' and out['n_all'] == 180 and out['n_rs_on'] + out['n_rs_off'] == 180
    assert out['n_episodes_all'] == 30 and out['cvar_diff_ci95'] is not None
    assert out['all']['cvar5'] <= out['all']['q05']


def test_rs_on_needs_history_and_pit():
    M = np.full((1, 40), np.nan); M[0, 12:] = np.arange(28.0)
    on = rs.rs_on_flags(M)
    assert np.isnan(on[0, :36]).all() and on[0, 36] == 1.0  # cần >= 24 giá trị trước đó
    M2 = M.copy(); M2[0, 39] = -99
    assert np.array_equal(rs.rs_on_flags(M2)[0, :39], on[0, :39], equal_nan=True)


def test_tail_risk_uses_net_excess():
    P, V = _rand_panel(S=6, T=90)
    M = rs.compute_rs(P, V)[0]
    out = rs.tail_risk(M, P, V, [str(i) for i in range(6)], list(range(90)), 6)
    assert out['pooled']['status'] == 'ok' and out['label'] == 'Thăm dò hồi cứu'
