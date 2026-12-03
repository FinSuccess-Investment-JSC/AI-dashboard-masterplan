"""Kiểm dữ liệu sub-tab Dược › Nhà thuốc & dịch vụ y tế (data/pharma/care/*.json, data/pharma-care.js) và khai báo thẻ."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CARE = ROOT / 'data' / 'pharma' / 'care'


def load(name):
    return json.loads((CARE / name).read_text(encoding='utf-8'))


def all_obs():
    out = []
    for f in ('pharmacy-network.json', 'vaccination-network.json', 'health-insurance.json', 'hospital-market.json', 'hospital-operating.json'):
        out += load(f)['observations']
    r = load('pharmacy-revenue.json')
    for k in ('cumulative', 'per_store_month', 'an_khang_revenue', 'an_khang_growth'):
        out += r[k]
    return out


def test_every_observation_has_source_and_quote():
    for o in all_obs():
        assert o['source_url'].startswith('https://'), o
        assert o['evidence_quote'].strip(), o
        assert o['opened_at'] and o['opened_at'] <= '2026-12-31', o
        assert isinstance(o['value'], (int, float)), o


def test_store_counts_are_monotonic_for_long_chau():
    key = lambda p: (int(p[:4]), int(p[5]) if len(p) > 4 else 4)
    pts = sorted(((o['period'], o['value']) for o in load('pharmacy-network.json')['observations'] if o['entity'] == 'LC'), key=lambda x: key(x[0]))
    vals = [v for _, v in pts]
    assert vals == sorted(vals), pts  # số cuối kỳ của chuỗi đang mở rộng không giảm
    assert dict(pts)['2026Q3'] - dict(pts)['2025'] == 324  # FRT: tăng thêm 324 nhà thuốc so với đầu năm


def test_lc_quarterly_revenue_sums_back_to_cumulative():
    d = json.loads((CARE / 'derived.json').read_text(encoding='utf-8'))
    q = {r['period']: r['value'] for r in d['lc_revenue_quarterly']}
    cum = {o['period']: o['value'] for o in load('pharmacy-revenue.json')['cumulative']}
    assert q['2025Q1'] + q['2025Q2'] + q['2025Q3'] + q['2025Q4'] == cum['2025']
    assert q['2026Q1'] + q['2026Q2'] + q['2026Q3'] == cum['2026M9']


def test_bhyt_parts_add_up_and_cost_per_visit():
    ins = load('health-insurance.json')['observations']
    for s in ('visits_ytd', 'cost_ytd'):
        p = {o['part']: o['value'] for o in ins if o['series_id'] == s}
        assert abs(p['total'] - p['out'] - p['in']) <= max(0.5, p['total'] * 0.005), p
    d = json.loads((CARE / 'derived.json').read_text(encoding='utf-8'))
    tot = next(r for r in d['cost_per_visit_2026M8'] if r['part'] == 'total')
    assert abs(tot['value'] - 117993 / 130.7) < 0.1


def test_hospital_unit_revenue_matches_consolidated():
    ops = load('hospital-operating.json')['observations']
    q3 = sum(o['value'] for o in ops if o['series_id'] == 'revenue_by_unit' and o['period'] == '2026Q3')
    assert 180 <= q3 <= 190  # báo cáo hợp nhất Q3/2026 ~ 184,5 tỷ đồng
    occ = [o['value'] for o in ops if o['series_id'] == 'bed_occupancy' and o['entity'] == 'TNH Việt Yên']
    assert max(occ) == 104  # công suất > 100% giữ nguyên, không cắt


def test_blocks_are_in_update_registry():
    js = (ROOT / 'Duoc' / 'app' / 'pharma-care.js').read_text(encoding='utf-8')
    ids = set(re.findall(r"'(duoc-c-[0-9a-z]+)'", js))
    reg = (ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8')
    missing = sorted(i for i in ids if '"%s"' % i not in reg)
    assert not missing, missing


def test_bundle_built_from_sources():
    js = (ROOT / 'data' / 'pharma-care.js').read_text(encoding='utf-8')
    assert js.startswith('window.PHARMA_CARE = ')
    b = json.loads(js[len('window.PHARMA_CARE = '):].rstrip().rstrip(';'))
    assert len(b['pharmacy']['network']) == len(load('pharmacy-network.json')['observations'])
    if b.get('vaccine_prices'):
        assert all(r['listed_price'] > 0 for r in b['vaccine_prices']['rows'])
