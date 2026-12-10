import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_valuation_bt_input import aggregate_valuation, avail_dates, growth_yoy, pick_month_ends, top1_share, ttm_series  # noqa: E402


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
