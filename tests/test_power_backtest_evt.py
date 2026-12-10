import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
import power_backtest_evt as M  # noqa: E402


def make_cal(n=900, start='2020-01-01'):
    return [M.add_days(start, i) for i in range(n)]  # lịch liên tục (đủ cho test)


def test_percentile_median_small_fixture():
    assert M.percentile([1, 2, 3, 4], .5) == 2.5
    assert M.percentile([1, 2, 3, 4], .25) == 1.75
    assert M.percentile([1, 2, 3, 4], .75) == 3.25
    assert M.percentile([5], .5) == 5
    assert M.percentile([], .5) is None
    med, p25, p75, cnt = M.summarize([[1, None], [3, 4], [5, 8]], 2)
    assert med == [3, 6] and p25 == [2, 5] and p75 == [4, 7] and cnt == [3, 2]


def test_entry_is_next_session_after_known_date():
    dates = ['2024-01-05', '2024-01-08', '2024-01-09']   # T6 rồi T2
    assert dates[M.entry_index(dates, '2024-01-05')] == '2024-01-08'
    assert dates[M.entry_index(dates, '2024-01-06')] == '2024-01-08'
    assert M.entry_index(dates, '2024-01-09') is None


def test_no_look_ahead_truncation():
    dates = make_cal()
    p = [100 + 0.3 * i + (i % 7) for i in range(len(dates))]
    vn = [1000 + 0.1 * i for i in range(len(dates))]
    ei = 100
    full = M.cum_path(dates, p, ei, M.REL, vn)
    cut = 100 + 7 * 20
    cd = dates[:cut + 1]
    short = M.cum_path(cd, p[:cut + 1], ei, M.REL, vn)
    for k, a, b in zip(M.REL, full, short):
        if M.add_days(dates[ei], 7 * k) <= cd[-1]:
            assert a == b, k
        else:
            assert b is None   # phần sau dữ liệu bị cắt không được điền
    assert full[M.REL.index(0)] == 0


def test_path_normalised_zero_and_excess():
    dates = make_cal(200)
    p = [100.0] * 200
    vn = [100.0] * 200
    for i in range(100, 200):
        p[i] = 110.0
    # entry tại i=100: p tăng 10% trước? không, giá = 110 từ i=100, nên T0 là 110 -> tương lai 0
    path = M.cum_path(dates, p, 100, M.REL, vn)
    assert path[M.REL.index(0)] == 0 and path[M.REL.index(4)] == 0
    pre = path[M.REL.index(-1)]
    assert abs(pre - (100 / 110 - 1)) < 1e-12


def test_wilson_and_min_n():
    lo, hi = M.wilson(3, 5)
    assert 0.2 < lo < 0.6 < hi < 0.95
    assert M.wilson(0, 0) == (None, None)


def _fixture_events(entries, B_gap=60):
    return [{'id': f'e{i}', 'type': 'upturn', 'entry_A': a, 'entry_B': M.add_days(a, B_gap), 'B': M.add_days(a, B_gap - 1)}
            for i, a in enumerate(entries)]


def test_incomplete_not_in_winrate_and_min_n():
    dates = make_cal(900)
    p = [100 + 0.2 * i for i in range(900)]
    vn = [100 + 0.1 * i for i in range(900)]
    entries = [M.add_days('2020-02-01', 60 * i) for i in range(6)] + ['2022-06-20']   # sự kiện cuối chưa đủ 12 tháng
    evs = _fixture_events(entries)
    ids = [e['id'] for e in evs]
    w = M.winrate(evs, ids, dates, p, vn)
    h12 = w['12']
    assert 'e6' in h12['incomplete']['ids']
    assert h12['complete_n'] == 6 and len(h12['dates']) == 6
    assert 'e6' not in h12['ids']
    # p (win) = 1 vì rổ luôn vượt; n<5 -> null
    assert h12['early']['p'][:4] == [None] * 4
    assert h12['early']['p'][4] == 1.0 and h12['early']['n'][4] == 5
    assert h12['early']['k'][-1] == h12['early']['n'][-1] == 6
    # chuỗi expanding không dùng sự kiện chưa đủ kỳ tại mốc trước đó
    assert h12['dates'] == sorted(h12['dates'])
    assert h12['overlaps']['of'] == 7


def test_paired_split_reports_unconfirmed():
    evs = [{'id': 'a', 'type': 'upturn', 'entry_A': '2020-01-02', 'entry_B': '2020-03-01', 'B': '2020-02-28'},
           {'id': 'b', 'type': 'upturn', 'entry_A': '2020-05-01', 'entry_B': None, 'B': None},
           {'id': 'c', 'type': 'upturn', 'entry_A': '2020-06-01', 'entry_B': '2020-05-10', 'B': '2020-05-09'},
           {'id': 'd', 'type': 'downturn', 'entry_A': '2020-07-01', 'entry_B': None, 'B': None}]
    paired, unconf, bna = M.paired_split(evs)
    assert paired == ['a'] and unconf == ['b', 'c'] and bna == ['c']


def test_real_output_schema_if_built():
    out = M.build()
    assert out['schema'] == 'power-bt-evt/1' and out['rel_weeks'][0] == -13 and out['rel_weeks'][-1] == 52
    assert set(out['views']) == set(M.VIEWS)
    v = out['views']['all']
    assert 'subsector' in v and len(v['subsector']['cum_excess']['dates']) > 100
    assert all(len(v['event_study']['abs']['up']['A']['median']) == len(M.REL) for _ in [0])
    assert out['views']['re']['unavailable']
    assert out['signal_scope']['own_signal_available']['re'] is False
