import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import valuation_survivorship_audit as sa  # noqa: E402


def mk(n_start, n_end, delisted=False):
    cons = {f'A{i}': {'listed_from': '2017-12-15', 'delisted': None, 'exchange_history': [['2017-12-15', 'HOSE']]} for i in range(n_end)}
    if delisted:
        cons['A0']['delisted'] = '2020-01-01'
    return {'label': 'X', 'start': '2017-12-15', 'constituents': cons,
            'monthly': {'dates': ['2017-12-29', '2018-01-31', '2019-01-31'], 'n_const': [n_start, n_start, n_end]}}


def test_narrow_basket_high():
    r = sa.audit_valuation('zzz', mk(2, 5))
    assert r['flag'] == 'high' and r['n_by_year']['2017'] == 2 and r['n_tickers'] == 5


def test_systematic_low_and_idempotent():
    x = mk(8, 9, delisted=True)
    a = sa.audit_valuation('power', x)
    assert a['flag'] == 'low' and a['delisted'] == ['A0']
    assert a == sa.audit_valuation('power', x)


def test_known_gap_and_empty():
    assert sa.audit_valuation('re', mk(8, 9))['known_gaps'][0]['ticker'] == 'FLC'
    assert sa.audit_valuation('wi', {'constituents': {}, 'monthly': {}})['flag'] == 'medium'


def test_build_tmp(tmp_path):
    (tmp_path / 'k.json').write_text(json.dumps(mk(6, 6)), encoding='utf-8')
    r = sa.build(tmp_path, tmp_path / 'none')
    assert 'k' in r['keys'] and r['cycle'] == {}
