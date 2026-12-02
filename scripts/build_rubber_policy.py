#!/usr/bin/env python3
"""Cao su · Bức tranh ngành › 05 Chính sách (02/12/2026): data/rubber/policy.json (+ ops.json, map/land_conversion.json) → data/rubber-policy.js.

Nguồn tay ở data/rubber/policy.json: nhóm → module (câu hỏi, nhận định, hình, chip, phần gập, nguồn). Số đất, bồi thường, diện tích
lấy thẳng từ data/rubber/ops.json và data/rubber/map/land_conversion.json để không chép tay hai nơi. Nhận định viết dạng {khóa};
script tính số và điền vào (khóa {svr_*} để trang tự tính từ giá SVR 10 mới nhất). Thiếu khóa, thiếu nguồn, trùng block → dừng.

    PYTHONUTF8=1 python scripts/build_rubber_policy.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/rubber/policy.json'
OPS = ROOT / 'data/rubber/ops.json'
LAND = ROOT / 'data/rubber/map/land_conversion.json'
OUT = ROOT / 'data/rubber-policy.js'
PAGE_TOKENS = {'svr_lo', 'svr_hi', 'svr_month', 'svr_px', 'eudr_days'}
VIZ = {'land_income', 'per_ha', 'pipeline', 'timeline', 'risk', 'abroad', 'markets', 'premium'}
DIRS = {'up', 'down', 'flat'}
TIERS = {'direct', 'indirect', 'potential'}


def vi(v, d=0):
    """Số kiểu Việt Nam: 1.234,5."""
    s = f'{v:,.{d}f}'
    return s.replace(',', '§').replace('.', ',').replace('§', '.')


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def land_income(ops, viz):
    g = ops['companies'][viz['ticker']]
    rows = sorted((r for r in g['annual'] if r['period'] >= viz['from']), key=lambda r: r['period'])
    q = [r for r in g.get('quarterly', []) if re.fullmatch(r'\d{4}Q\d', r['period'])]
    q = sorted(q, key=lambda r: r['period'])[-1] if q else None
    cats = [r['period'] for r in rows] + ([f"Q{q['period'][-1]}/{q['period'][:4]}"] if q else [])
    pick = lambda k: [r.get(k) for r in rows] + ([q.get(k)] if q else [])
    out = {'categories': cats, 'comp': pick('land_comp_bvnd'), 'liq': pick('liquidation_bvnd'), 'kcn': pick('kcn_bvnd')}
    for k in ('comp', 'liq'):
        assert all(isinstance(v, (int, float)) for v in out[k][:len(rows)]), ('thiếu số năm', k)
    m = {
        'gvr_q3_comp': vi(out['comp'][-1], 0) if q else None,
        'gvr_2025_comp': vi(rows[-1]['land_comp_bvnd'], 0),
        'gvr_q3_x2025': vi(out['comp'][-1] / rows[-1]['land_comp_bvnd'], 1) if q else None,
        'gvr_land_cash': vi(sum(r['land_comp_bvnd'] + r['liquidation_bvnd'] for r in rows), 0),
    }
    return out, m


def per_ha(rows, land):
    P = {p['project_id']: p for p in land['projects']}
    out = []
    for r in rows:
        r = dict(r)
        if r.get('project'):
            p = P[r['project']]
            ha = p['rubber_area_affected_ha'] or p['project_area_ha']
            r['ha'], r['value'] = ha, p['compensation_bvnd'] / ha
        assert r['value'] > 0 and r['ha'] > 0, r['label']
        out.append(r)
    kcn = [r['value'] for r in out if r['kind'] == 'kcn']
    road = min(r['value'] for r in out if r['kind'] == 'road')
    m = {'perha_kcn_lo': vi(min(kcn), 1), 'perha_kcn_hi': vi(max(kcn), 1), 'perha_road': vi(road, 2),
         'perha_x_lo': vi(min(kcn) / road, 0), 'perha_x_hi': vi(max(kcn) / road, 0)}
    return out, m


def pipeline(stages, land):
    st = {s: g['id'] for g in stages for s in g['statuses']}
    rows = []
    for p in land['projects']:
        ha = p['rubber_area_affected_ha'] or p['project_area_ha']
        if not ha or p['status'] not in st:
            continue
        rows.append({'label': p['project_name'], 'ha': round(ha, 1), 'stage': st[p['status']], 'rubber': bool(p['rubber_area_affected_ha']),
                     'tickers': [c['ticker'] for c in p['companies']], 'kind': p['kind'], 'status_date': p.get('status_date')})
    order = [g['id'] for g in stages][::-1]
    rows.sort(key=lambda r: (order.index(r['stage']), -r['ha']))
    tot = {g['id']: sum(r['ha'] for r in rows if r['stage'] == g['id']) for g in stages}
    m = {'pipe_n': str(len(rows)), 'pipe_total': vi(round(sum(tot.values()), -1), 0), 'pipe_paid': vi(tot['paid'], 0),
         'pipe_recover': vi(tot['recover'], 0), 'pipe_approved': vi(tot['approved'], 0)}
    return rows, m


def abroad(spec, ops):
    out = []
    for s in spec:
        r = next(x for x in ops['companies'][s['t']]['annual'] if x['period'] == s['period'])
        parts = [{'key': k, 'label': lb, 'ha': r['area_by_country'][k]} for k, lb in s['parts']]
        assert all(isinstance(p['ha'], (int, float)) and p['ha'] > 0 for p in parts), s['t']
        out.append({'t': s['t'], 'period': s['period'], 'parts': parts, 'total': sum(p['ha'] for p in parts)})
    by = {r['t']: r for r in out}
    fo = lambda t: sum(p['ha'] for p in by[t]['parts'] if p['key'] != 'VN')
    m = {'abroad_gvr': vi(fo('GVR'), 0), 'abroad_gvr_pct': vi(fo('GVR') / by['GVR']['total'] * 100, 1),
         'abroad_phr': vi(fo('PHR'), 0), 'abroad_trc': vi(fo('TRC'), 0), 'abroad_dri': vi(fo('DRI'), 0)}
    return out, m


def risk(R):
    std = sum(c['t'] for c in R['countries'] if c['cls'] == 'standard')
    other = R['world_t'] - sum(c['t'] for c in R['countries'])
    assert other > 0
    return {**R, 'other_t': other}, {'risk_std_share': vi(std / R['world_t'] * 100, 1)}


def markets(M):
    tot = M['total']
    for i in range(len(M['years'])):
        assert sum(r['v'][i] for r in M['rows']) < tot[i]
    rows = [{**r, 'share': [r['v'][i] / tot[i] * 100 for i in range(len(tot))]} for r in M['rows']]
    rows.append({'label': 'Nước khác', 'key': 'other', 'v': [tot[i] - sum(r['v'][i] for r in M['rows']) for i in range(len(tot))]})
    rows[-1]['share'] = [rows[-1]['v'][i] / tot[i] * 100 for i in range(len(tot))]
    by = {r['key']: r for r in rows}
    m = {'mk_eu_2025': vi(by['eu']['v'][1] / 1000, 1), 'mk_eu_2024': vi(by['eu']['v'][0] / 1000, 1),
         'mk_eu_share_2025': vi(by['eu']['share'][1], 1), 'mk_eu_share_2024': vi(by['eu']['share'][0], 1),
         'mk_cn_share_2025': vi(by['cn']['share'][1], 1)}
    return {**M, 'rows': rows}, m


def main():
    S, ops, land = load(SRC), load(OPS), load(LAND)
    mods = {m['id']: m for m in S['modules']}
    assert len(mods) == len(S['modules']), 'trùng id module'
    blocks = [m['block'] for m in S['modules']]
    assert len(blocks) == len(set(blocks)) and all(re.fullmatch(r'cs-cs-\d{2}', b) for b in blocks), blocks
    assert 2 <= len(S['groups']) <= 4 and 5 <= len(mods) <= 10
    assert sorted(i for g in S['groups'] for i in g['modules']) == sorted(mods), 'nhóm không phủ đúng module'
    for g in S['groups']:
        assert 2 <= len(g['modules']) <= 4, g['id']
    tok, data = {}, {}
    for m in S['modules']:
        t = m['viz']['type']
        assert t in VIZ, t
        assert m['title'].endswith('?'), m['id']
        assert m['sources'] and all(s['url'].startswith('https://') for s in m['sources']), m['id']
        assert all(d['dir'] in DIRS for d in m['dirs']) and all(c['k'] in TIERS for c in m['tickers']), m['id']
        if t == 'land_income':
            data[m['id']], x = land_income(ops, m['viz'])
        elif t == 'per_ha':
            data[m['id']], x = per_ha(m['per_ha'], land)
        elif t == 'pipeline':
            data[m['id']], x = pipeline(m['stages'], land)
        elif t == 'abroad':
            data[m['id']], x = abroad(m['abroad'], ops)
        elif t == 'risk':
            data[m['id']], x = risk(m['risk'])
        elif t == 'markets':
            data[m['id']], x = markets(m['markets'])
        elif t == 'timeline':
            data[m['id']], x = m['timeline'], {}
        else:
            data[m['id']], x = m['premium'], {}
        tok.update(x)
    for m in S['modules']:
        def fill(mt):
            k = mt.group(1)
            if k in PAGE_TOKENS:
                return mt.group(0)
            if tok.get(k) is None:
                sys.exit(f'{m["id"]}: thiếu khóa {k}')
            return tok[k]
        m['insight'] = re.sub(r'\{(\w+)\}', fill, m['insight'])
        m['data'] = data[m['id']]
    out = {'as_of': S['as_of'], 'groups': S['groups'], 'modules': S['modules']}
    js = ('/* Sinh bởi scripts/build_rubber_policy.py từ data/rubber/policy.json, ops.json, map/land_conversion.json. Không sửa tay. */\n'
          'window.RUBBER_POLICY = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    OUT.write_bytes(js.encode('utf-8'))
    print(OUT.relative_to(ROOT), len(S['modules']), 'module')
    for k, v in sorted(tok.items()):
        print(' ', k, '=', v)


if __name__ == '__main__':
    main()
