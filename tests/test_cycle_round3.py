"""Vòng 3 kiểm toán: hac_p (hiệu chỉnh bậc tự do), chi phí sự kiện *_net, cờ lặp chuỗi làm tròn thô, diff_check, by_ticker."""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402
import sector_cycle_build as B  # noqa: E402


def test_hac_p_calibrated_under_null():
    rnd = random.Random(3)
    n, rej, N = 24, 0, 600
    for _ in range(N):
        x = [rnd.gauss(0, 1) for _ in range(n)]
        y = [rnd.gauss(0, 1) for _ in range(n)]
        b, t, p, df = B.hac_p(x, y, B.hac_lag(n))
        assert df == max(2, n // (B.hac_lag(n) + 1) - 2)
        rej += p < 0.05
    assert rej / N < 0.09  # bản cũ t(n-2) ~ 11%; sau hiệu chỉnh ~ 5-6%


def test_hac_p_none_when_too_short():
    assert B.hac_p([1, 2, 3], [1, 2, 3], 1)[1:] == (None, None, None)


def _idx(vals, start='2020-01-01'):
    import datetime as dt
    d0 = dt.date.fromisoformat(start)
    return ce.Prices(((d0 + dt.timedelta(days=i)).isoformat(), v) for i, v in enumerate(vals))


def test_path_stats_net_keeps_gross_keys():
    idx = _idx([100 + i * 0.1 for i in range(400)])
    g = ce.path_stats(idx, idx, '2020-01-01', 3)
    n = ce.path_stats(idx, idx, '2020-01-01', 3, ce.EVENT_COST)
    assert g['ret'] == n['ret'] and g['excess_pp'] == n['excess_pp'] and 'ret_net' not in g
    assert n['ret_net'] < n['ret'] and n['excess_net_pp'] < n['excess_pp']


def test_early_vs_wait_net_cost_only_when_wait_enters():
    idx = _idx([100 + i * 0.1 for i in range(400)])
    c = {'buy': 0.01, 'sell': 0.01}
    r = ce.early_vs_wait(idx, '2020-01-01', '2020-02-10', 6, 0.0, c)
    assert r['diff_pp'] == ce.early_vs_wait(idx, '2020-01-01', '2020-02-10', 6)['diff_pp']  # khóa gộp phí giữ nguyên
    assert r['wait_entry'] and r['wait_net'] < r['wait'] and r['early_net'] < r['early']
    r0 = ce.early_vs_wait(idx, '2020-01-01', None, 6, 0.0, c)
    assert r0['wait_net'] == r0['wait'] == 0.0  # giữ tiền cả kỳ: không phí


def test_coarse_rounded_series_not_flagged_repeat_but_flat_prices_are():
    months = [f'{2015 + i // 12}-{i % 12 + 1:02d}' for i in range(48)]
    rnd = random.Random(1)
    v, ratio = 2.0, []
    for p in months:
        v = round(max(1.5, v + rnd.choice([-0.02, -0.01, 0, 0, 0.01, 0.02])), 2)
        ratio.append({'p': p, 'v': v, 'known': None})
    assert not [f for f in A.flag_outliers(ratio) if f['reason'].startswith('lặp')]
    price = [{'p': p, 'v': 14.21 if 20 <= i < 30 else 10 + (i % 7) * 0.5 + i * 0.1, 'known': None} for i, p in enumerate(months)]
    assert [f for f in A.flag_outliers(price) if f['reason'].startswith('lặp')]


def test_diff_check_needs_consecutive_quarters():
    qs = [ce.q_add('2018Q1', i) for i in range(12)]
    xs = [float(i % 3) for i in range(12)]
    out = B.diff_check(xs, xs, qs)
    assert out['n'] == 11 and out['corr'] == 1.0
    assert B.diff_check(xs[:7], xs[:7], qs[:7])['corr'] is None  # < 8 cặp sai phân
    gap = qs[:6] + qs[7:]
    assert B.diff_check(xs[:11], xs[:11], gap)['n'] == 9  # bỏ cặp không liền nhau


def test_target_series_npat_min_base_drops_small_base():
    fq = [{'q': '2020Q2', 'covered': True, 'npat_yoy': 90.0, 'npat_base': 3.2},
          {'q': '2020Q3', 'covered': True, 'npat_yoy': 0.5, 'npat_base': 50.0}]
    assert set(B.target_series(fq, 'npat_yoy')) == {'2020Q2', '2020Q3'}
    assert set(B.target_series(fq, 'npat_yoy', 10)) == {'2020Q3'}
    assert set(B.target_series(fq, 'revenue_yoy', 10)) == set()  # không có rev_yoy: không lỗi


def test_built_json_has_net_event_fields():
    import json
    d = json.loads((Path(__file__).resolve().parents[1] / 'data/cycle/auto.json').read_text(encoding='utf-8'))
    evs = [e for v in d['views'].values() for e in v['events'] if e.get('early_vs_wait')]
    assert evs and all('diff_pp_net' in e['early_vs_wait'] for e in evs)
    assert any(e['A'].get('post6') and 'ret_net' in e['A']['post6'] for v in d['views'].values() for e in v['events'])
