import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_valuation_bt_input import (aggregate_valuation, avail_dates, basket_flag, classify_basket_month, ex_top1_valuation, free_float_flag,  # noqa: E402
                                      growth_yoy, pick_month_ends, pit_grade, return_index_flag, top1_share, ttm_series)


def test_aggregate_is_sum_over_sum_not_mean_of_ratios():
    m = [100.0, 300.0, 200.0]
    e = [10.0, 10.0, -5.0]   # một mã lỗ vẫn tính vào tổng
    b = [50.0, 100.0, 80.0]
    r = aggregate_valuation(m, e, b)
    assert math.isclose(r['pe_agg'], 600 / 15)
    assert math.isclose(r['ey'], 15 / 600)
    assert math.isclose(r['pb_agg'], 600 / 230)
    assert math.isclose(r['pe_pos'], 400 / 20)
    assert math.isclose(r['pe_median'], np.median([10.0, 30.0]))
    assert math.isclose(r['pe_ew'], 1 / np.mean([0.1, 10 / 300, -5 / 200]))
    assert r['n_neg_earn'] == 1 and r['n_const'] == 3 and r['coverage'] == 1.0
    assert math.isclose(r['roe_ttm'], 15 / 230)


def test_negative_total_earnings_gives_null_pe_but_ey():
    r = aggregate_valuation([100.0, 100.0], [-10.0, 4.0], [50.0, 50.0])
    assert r['pe_agg'] is None and r['pe_ew'] is None
    assert math.isclose(r['ey'], -6 / 200)
    assert math.isclose(r['pe_pos'], 25.0)


def test_nan_excluded_same_set_and_liquid_subset():
    nan = float('nan')
    r = aggregate_valuation([100, 200, 300, 400], [10, nan, 30, 10], [nan, 100, 100, 100], liquid=[True, True, False, True])
    assert math.isclose(r['pe_agg'], 800 / 50)            # chỉ mã có E
    assert math.isclose(r['pb_agg'], 900 / 300)
    assert math.isclose(r['pe_liq'], 500 / 20)            # mã 1 và 4
    assert math.isclose(r['pb_liq'], 600 / 200)           # mã 2 và 4
    assert math.isclose(r['coverage'], 700 / 1000)        # mã 3, 4 có đủ E và B
    assert math.isclose(r['roe_ttm'], 40 / 200)


def test_negative_equity_and_all_missing():
    r = aggregate_valuation([100.0, 100.0], [5.0, 5.0], [-20.0, 10.0])
    assert r['pb_agg'] is None and r['n_neg_equity'] == 1 and r['pb_median'] == 10.0
    z = aggregate_valuation([float('nan')], [1.0], [1.0])
    assert z['pe_agg'] is None and z['n_const'] == 0 and z['mcap'] is None


def test_growth_requires_positive_base_on_common_set():
    nan = float('nan')
    assert math.isclose(growth_yoy([12, 20, nan], [10, 10, 5]), 32 / 20 - 1)
    assert growth_yoy([1, 2], [-3, 1]) is None


def test_ttm_needs_four_consecutive_quarters_and_uses_latest_avail():
    rows = [['2023-03-31', 1.0, '2023-04-20'], ['2023-06-30', 2.0, '2023-07-25'], ['2023-09-30', 3.0, '2023-10-25'],
            ['2023-12-31', 4.0, '2024-01-25'], ['2024-06-30', 9.0, '2024-07-20']]
    ttm, _ = ttm_series(rows)
    assert len(ttm) == 1                                   # quý 2/2024 thiếu quý 1 -> không có TTM
    v, avail, fiscal = list(ttm.values())[0]
    assert v == 10.0 and fiscal == '2023-12-31' and avail == '2024-01-25'


def test_avail_falls_back_to_deadline_on_bulk_load():
    rows = [[f'2019-{m:02d}-{d}', 1.0, '2020-01-01'] for m, d in ((3, 31), (6, 30), (9, 30), (12, 31))]
    q = avail_dates(rows)
    assert all(src == 'deadline' for _, _, src in q.values())
    assert sorted(a for _, a, _ in q.values()) == ['2019-05-15', '2019-08-14', '2019-11-14', '2020-03-30']


def _cal():
    return [f'2024-03-{d:02d}' for d in (20, 21, 22, 25, 26, 27, 28, 29)] + ['2024-04-01', '2024-04-02']


def test_month_end_in_mcap_gap_steps_back_to_covered_session():
    cal = _cal()
    gap = np.array([False, False, True, True, True, True, True, True, True, False])  # 22/03 - 01/04 thiếu vốn hóa
    mi, nul, sh = pick_month_ends([7, 9], cal, gap)
    assert nul == {0} and mi[1] == 9           # tháng 3: cả 5 phiên cuối đều lỗ hổng -> null
    gap2 = gap.copy(); gap2[5] = False         # phiên 27/03 đủ độ phủ
    mi, nul, sh = pick_month_ends([7, 9], cal, gap2)
    assert mi[0] == 5 and not nul and sh == [{'month': '2024-03', 'from': '2024-03-29', 'to': '2024-03-27'}]


def test_top1_share_and_empty():
    s, j = top1_share([900.0, 50.0, float('nan'), 50.0])
    assert math.isclose(s, 0.9) and j == 0
    assert top1_share([float('nan')] * 3) == (None, None)



def test_ex_top1_drops_largest_cap_at_that_month_only():
    m = [500.0, 100.0, 100.0, 100.0]
    e = [50.0, 10.0, 10.0, 10.0]
    b = [100.0, 50.0, 50.0, 50.0]
    pe, pb, j = ex_top1_valuation(m, e, b)
    assert j == 0 and math.isclose(pe, 300 / 30) and math.isclose(pb, 300 / 150)


def test_ex_top1_null_when_fewer_than_three_remain():
    assert ex_top1_valuation([500.0, 100.0, 100.0], [50.0, 10.0, 10.0], [100.0, 50.0, 50.0])[:2] == (None, None)   # còn 2 mã
    assert ex_top1_valuation([500.0, 100.0, np.nan, 100.0, 100.0], [50.0, 10.0, 10.0, 10.0, 10.0], [1.0] * 5)[0] is not None  # mã không vốn hóa không tính
    assert ex_top1_valuation([np.nan, np.nan, np.nan], [1.0] * 3, [1.0] * 3) == (None, None, None)
    pe, pb, _ = ex_top1_valuation([500.0, 100.0, 100.0, 100.0], [50.0, -40.0, -40.0, -40.0], [100.0, 50.0, 50.0, 50.0])
    assert pe is None and pb is not None                                                                         # Σ LNST <= 0 -> P/E null như P/E tổng hợp


def test_ex_top1_is_point_in_time():
    rng = np.random.default_rng(7)
    T, N = 24, 6
    M = rng.uniform(50, 500, (T, N)); E = rng.uniform(1, 30, (T, N)); B = rng.uniform(20, 200, (T, N))
    base = [ex_top1_valuation(M[t], E[t], B[t]) for t in range(T)]
    M2, E2, B2 = M.copy(), E.copy(), B.copy()
    M2[12:] *= 3.0; E2[12:] = -E2[12:]; B2[12:] *= 0.1                      # đổi mọi dữ liệu từ tháng 12 trở đi
    alt = [ex_top1_valuation(M2[t], E2[t], B2[t]) for t in range(T)]
    assert base[:12] == alt[:12]


def test_pit_grade_is_never_1_and_reports_shares():
    g = pit_grade({'created': 60, 'deadline': 40})
    assert g['grade'] == 2 and g['announce_date_quality'] == 'mixed_vendor_created_and_statutory'
    assert '60%' in g['reason'] and '40%' in g['reason']
    assert pit_grade({'created': 0, 'deadline': 8})['announce_date_quality'] == 'estimated_statutory'
    assert pit_grade({'created': 8, 'deadline': 0})['grade'] == 2        # có createdDate đầy đủ vẫn không phải PIT xác minh


def test_pit_grade_missing_and_wi():
    assert pit_grade({})['grade'] == 3 and pit_grade(None)['grade'] == 3
    w = pit_grade(None, wi=True)
    assert w['grade'] == 3 and w['announce_date_quality'] == 'none_estimated_lag'


def test_basket_flag_counts_months_below_four_and_skips_invalid():
    f = basket_flag([5, 3, None, 4, 0, 2], [6, 6, 6, 6, 0, 6])    # tháng 3 null, tháng 5 không có rổ -> bỏ
    assert f['months_total'] == 4 and f['months_below_min'] == 2
    assert f['min_names_for_full_allocation'] == 4 and f['cap'] == 0.30
    e = basket_flag([], [])
    assert e['months_total'] == 0 and e['months_below_min'] == 0


def test_free_float_flag_unavailable():
    f = free_float_flag()
    assert f['available'] is False and 'free-float' in f['note']


def _cb(i, prev_i, joined, last_idx, delisted, has_price, has_mcap):
    return classify_basket_month(i, prev_i, np.array(joined), np.array(last_idx), delisted, np.array(has_price), np.array(has_mcap))


def test_classify_basket_complete_and_vendor_gap():
    assert _cb(10, 5, [0, 0, 0], [20, 20, 20], [False] * 3, [True] * 3, [True] * 3) == (3, 3, None)
    nb, nm, k = _cb(10, 5, [0, 0, 0], [20, 20, 20], [False] * 3, [True] * 3, [True, False, False])
    assert (nb, nm, k) == (3, 1, 'vendor_gap')


def test_classify_basket_delisted_exit_month_then_dropped_unknown_when_no_price():
    # mã 1 hủy niêm yết, phiên giá cuối (8) nằm trong tháng này (prev_i=5) -> còn tính, loại 'delisted'
    assert _cb(10, 5, [0, 0], [20, 8], [False, True], [True, False], [True, False]) == (2, 1, 'delisted')
    # tháng sau (prev_i=10 >= 8): rời rổ, không thành lỗ hổng
    assert _cb(15, 10, [0, 0], [20, 8], [False, True], [True, False], [True, False]) == (1, 1, None)
    # không có giá, không hủy niêm yết (đình chỉ/thiếu giá) -> 'unknown'; mã chưa vào rổ không tính
    assert _cb(10, 5, [0, 0, 12], [20, 20, 20], [False] * 3, [True, False, False], [True, False, False]) == (2, 1, 'unknown')
    assert _cb(10, 5, [0, 0], [20, 20], [False] * 2, [False, True], [False, False])[2] == 'mixed'


def test_return_index_flag_states_price_basis_and_px_tr():
    f = return_index_flag(12, 3, True)
    assert f['price_basis'] == 'price_return' and f['px_tr_available'] is True and 'KHÔNG so trực tiếp' in f['note']
    assert return_index_flag(0, 0, False)['px_tr_available'] is False


def test_wi_inputs_carry_pit_and_free_float_flags():
    import json
    from pathlib import Path
    d = Path(__file__).resolve().parents[1] / 'data' / 'valuation-backtest' / 'input'
    files = sorted(d.glob('*_wi.json'))
    assert files
    for f in files:
        dq = json.loads(f.read_text(encoding='utf-8'))['data_quality']
        assert dq['pit']['grade'] == 3 and dq['pit']['pit_lag_days'] == 45, f.name
        assert dq['pit']['availability_label'] == 'estimated_availability', f.name
        assert dq['free_float']['available'] is False and dq['free_float']['note'], f.name
        assert dq['investable_basket']['available'] is False, f.name
