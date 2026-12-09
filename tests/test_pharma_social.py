"""Kiểm dữ liệu sub-tab Dược › Bức tranh ngành › 05 An sinh xã hội (data/pharma/social/*.json, data/pharma-social.js) và khai báo thẻ."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOC = ROOT / 'data' / 'pharma' / 'social'
FILES = ('bhyt-coverage.json', 'kcb-demand.json', 'drug-spend.json', 'capacity.json')


def all_obs():
    out = []
    for f in FILES:
        p = SOC / f
        if p.exists():
            out += json.loads(p.read_text(encoding='utf-8'))['observations']
    return out


def test_every_observation_has_source_quote_and_status():
    obs = all_obs()
    assert obs
    for o in obs:
        assert o['source_url'].startswith('https://'), o
        assert o['evidence_quote'].strip(), o
        assert o['opened_at'] <= '2026-12-31', o
        assert isinstance(o['value'], (int, float)), o
        assert o['data_status'] in ('actual', 'preliminary', 'target'), o


def test_every_series_reaches_2025():
    last = {}
    for o in all_obs():
        if o['data_status'] == 'target':
            continue
        last[o['series_id']] = max(last.get(o['series_id'], ''), o['period'])
    old = {k: v for k, v in last.items() if v[:4] < '2025'}
    assert not old, old  # người dùng: bỏ chỉ tiêu có điểm cuối từ 2024 trở về trước


def test_structures_sum_to_100():
    s = {}
    for o in all_obs():
        if o['series_id'].endswith('_structure') and o['unit'] == '%':
            s[(o['series_id'], o['period'])] = s.get((o['series_id'], o['period']), 0) + o['value']
    for k, v in s.items():
        assert abs(v - 100) <= 1.5, (k, v)


def test_cost_series_never_mix_cost_types():
    for o in all_obs():
        if o['series_id'] == 'kcb_cost':
            assert o.get('cost_type') in ('de_nghi', 'thuc_hien', 'du_toan', 'gom_dong_chi_tra', 'chua_ro'), o


def test_bundle_built_from_sources():
    js = (ROOT / 'data' / 'pharma-social.js').read_text(encoding='utf-8')
    assert js.startswith('window.PHARMA_SOCIAL = ')
    b = json.loads(js[len('window.PHARMA_SOCIAL = '):].rstrip().rstrip(';'))
    assert len(b['observations']) == len(all_obs())
    for r in b['derived']['kcb_visits_quarter'] + b['derived']['kcb_cost_quarter']:
        assert r['value'] >= 0, r  # hiệu hai mốc lũy kế cùng năm không âm


def test_blocks_are_in_update_registry():
    js = (ROOT / 'Duoc' / 'app' / 'pharma-social.js').read_text(encoding='utf-8')
    ids = set(re.findall(r"'(duoc-s-5[0-9a-z]+)'", js))
    reg = (ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8')
    missing = sorted(i for i in ids if '"%s"' % i not in reg)
    assert not missing, missing


def test_subtab_registered_before_policy():
    js = (ROOT / 'Duoc' / 'app' / 'pharma-frame.js').read_text(encoding='utf-8')
    assert js.index("{k: 'care'") < js.index("{k: 'social'") < js.index("{k: 'policy'")
    html = (ROOT / 'Duoc' / 'index.html').read_text(encoding='utf-8')
    assert 'id="pharma-social"' in html and 'app/pharma-social.js' in html and '../data/pharma-social.js' in html


def test_backfill_rules_lower_bound_derived_geo():
    """09/12/2026: số "trên/hơn" không vào số trong quý; số suy ra có ghi chú; số địa phương có geo, không nằm trong chuỗi toàn quốc."""
    obs = all_obs()
    lb = {(o['series_id'], o['period'], o.get('cost_type', '')) for o in obs if o.get('lower_bound')}
    js = (ROOT / 'data' / 'pharma-social.js').read_text(encoding='utf-8')
    b = json.loads(js[len('window.PHARMA_SOCIAL = '):].rstrip().rstrip(';'))
    for sid in ('kcb_visits', 'kcb_cost'):
        for r in b['derived'][sid + '_quarter']:
            for p in r.get('from', [r['period']]):
                assert (sid, p, r['cost_type']) not in lb, r
    for o in obs:
        if o.get('derived_from_quote'):
            assert o.get('note'), o
        if o['series_id'].endswith('_province') or o['series_id'].startswith('hn_'):
            assert o.get('geo'), o
        if o['series_id'] in ('kcb_budget_usage', 'kcb_cost', 'kcb_visits', 'bhyt_participants'):
            assert not o.get('geo'), o
