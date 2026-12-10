import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import power_backtest_bench as b

def test_bench():
    o = b.build()
    r = json.load(open(os.path.join(ROOT, 'data', 'power-cycle-research.json'), encoding='utf8'))
    v = o['series']['vnindex']
    assert o['schema'] == 'power-bt-bench/1' and v['basis'] == 'price'
    assert v['dates'] == r['daily_dates'] and len(v['close']) == len(v['dates'])
    for k in ('vnallshare', 'vnindex_tr'):
        s = o['series'][k]
        assert (s is None) == (k in o['unavailable'])
        if s:
            assert s['dates'] == v['dates'] and len(s['close']) == len(v['dates'])
            nulls = [d for d, c in zip(s['dates'], s['close']) if c is None]
            assert nulls == s['missing_dates'] and s['n_valid'] == len(s['dates']) - len(nulls)
            assert all(c > 0 for c in s['close'] if c is not None)
    assert b.build() == o
