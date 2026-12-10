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
        if s: assert s['dates'] == v['dates'] and None not in s['close']
    assert b.build() == o
