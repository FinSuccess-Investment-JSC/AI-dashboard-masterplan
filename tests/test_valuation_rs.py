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
