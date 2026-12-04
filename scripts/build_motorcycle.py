#!/usr/bin/env python3
"""Dựng data/moto.json/.js (window.MOTO) cho sub-tab Bức tranh ngành › 02 Xe máy (O-to-xe-may/), 03/12/2026.

Đầu vào:
  data/moto/raw/vamm.csv      VAMM (vamm.vn): doanh số quý / 6 tháng / năm của thành viên, số thành viên (fetch_motorcycle.py)
  data/moto/raw/honda.csv     Honda Việt Nam (honda.com.vn, vamm.vn): bán lẻ xe máy tháng, cộng dồn năm tài chính (4→3), xuất khẩu, ô tô
  data/moto/raw/honda_press.csv  cùng chỉ tiêu Honda, báo chí đăng lại thông cáo (link + câu trích từng tháng)
  data/moto/raw/vinfast.csv   VinFast: xe máy điện giao tại Việt Nam (tách riêng) và giao toàn cầu (báo cáo IR, 6-K)
  data/retail-public-data.json  NSO sản lượng xe máy (nghìn chiếc)
  data/raw/wi/moto/*.json     WiData: nhập khẩu xe máy và linh kiện (triệu USD, Hải quan)
  data/auto-financials.js, data/auto-model.js   VEA (liên doanh Honda VN 30%): lãi liên doanh, LNST cổ đông mẹ, cổ tức nhận
Đầu ra: data/moto.json + .js, data/moto/coverage.json (nội bộ).

Quy tắc: chỉ số đọc thẳng nguồn; thiếu là null; YoY tự tính từ số tuyệt đối; không chia quý thành tháng.
Tháng Honda thiếu được lấy bằng hiệu hai số cộng dồn năm tài chính liền kề đã công bố (đánh dấu 'cum'); tháng 4 = cộng dồn tháng 4.
VinFast Việt Nam và VinFast toàn cầu là hai chuỗi riêng, không cộng lẫn. VAMM không gồm VinFast.
"""
import csv
import datetime as dt
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'moto' / 'raw'
OUT_JSON = ROOT / 'data' / 'moto.json'
OUT_JS = ROOT / 'data' / 'moto.js'
COVER = ROOT / 'data' / 'moto' / 'coverage.json'

rd = lambda fn: list(csv.DictReader(open(RAW / fn, encoding='utf-8'))) if (RAW / fn).exists() else []
conflicts, notes = [], []


def ival(v):
    try:
        return int(round(float(str(v).replace(',', ''))))
    except (TypeError, ValueError):
        return None


def mRange(a, b):
    out = []
    while a <= b:
        out.append(a)
        a = madd(a, 1)
    return out


def madd(p, n):
    y, m = int(p[:4]), int(p[5:7]) + n
    y += (m - 1) // 12
    return f'{y}-{(m - 1) % 12 + 1:02d}'


def js_obj(name, obj):
    return f'window.{name} = ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n'


# ---------- VAMM ----------
def build_vamm():
    q, h, y, mem, src = {}, {}, {}, {}, {}
    for r in sorted(rd('vamm.csv'), key=lambda r: r['published_date'][-4:] + r['published_date'][3:5] + r['published_date'][:2]):
        v, p, k = ival(r['value']), r['period'], r['metric']
        tgt = {'vamm_quarter': q, 'vamm_half': h, 'vamm_year': y, 'vamm_members': mem}.get(k)
        if tgt is None or v is None:
            continue
        if p in tgt and tgt[p] != v:
            conflicts.append({'dataset': k, 'period': p, 'values': [tgt[p], v], 'chosen': v, 'rule': 'bài công bố sau'})
        tgt[p] = v
        if k != 'vamm_members':
            src[p] = {'url': r['source_url'], 'pub': r['published_date']}
    # Năm: số VAMM công bố; năm không có bài tổng thì cộng 4 quý (ghi 'sum').
    ysrc = {}
    for yr in sorted({p[:4] for p in q}):
        qs = [q.get(f'{yr}-Q{i}') for i in range(1, 5)]
        s = sum(qs) if all(qs) else None
        if yr in y:
            ysrc[yr] = 'reported'
            if s and abs(s - y[yr]) > 0:
                notes.append(f'VAMM {yr}: tổng 4 quý {s:,} lệch số năm công bố {y[yr]:,} ({s - y[yr]:+,} xe) — dùng số năm công bố')
        elif s:
            y[yr], ysrc[yr] = s, 'sum'
    for yr in sorted({p[:4] for p in h}):
        if yr not in y and h.get(f'{yr}-H1') and h.get(f'{yr}-H2'):
            y[yr], ysrc[yr] = h[f'{yr}-H1'] + h[f'{yr}-H2'], 'sum'
    return {'q': dict(sorted(q.items())), 'h': dict(sorted(h.items())), 'y': dict(sorted(y.items())), 'y_src': ysrc,
            'members': dict(sorted(mem.items())), 'src': src}


# ---------- Honda ----------
def build_honda():
    keys = {'honda_moto_retail': 'm', 'honda_moto_fy_cum': 'fy', 'honda_moto_export': 'exp', 'honda_auto_retail': 'auto', 'honda_moto_year': 'yr'}
    D = {k: {} for k in keys.values()}
    src = {}
    tier = {}
    rows = [dict(r, _t='official') for r in rd('honda.csv')] + [dict(r, _t='press') for r in rd('honda_press.csv')]
    for r in rows:
        k = keys.get(r['metric'])
        v = ival(r['value'])
        p = r['period']
        if not k or v is None or not re.fullmatch(r'\d{4}' if k == 'yr' else r'\d{4}-\d{2}', p):
            continue
        if p in D[k] and D[k][p] != v:
            # Thông cáo gốc của Honda ưu tiên hơn báo chí.
            keep = D[k][p] if tier.get((k, p)) == 'official' and r['_t'] == 'press' else v
            conflicts.append({'dataset': 'honda_' + k, 'period': p, 'values': [D[k][p], v], 'chosen': keep, 'rule': 'thông cáo Honda > báo chí'})
            if keep != v:
                continue
        D[k][p] = v
        tier[(k, p)] = r['_t']
        src.setdefault(p, r['source_url'])
    # Tháng thiếu: suy từ tổng Honda công bố khi trong khoảng chỉ thiếu đúng một tháng (đánh dấu 'cum'):
    # hai mốc cộng dồn năm tài chính (tháng 4 → tháng 3; trước tháng 4 là 0) hoặc tổng cả năm dương lịch (bảng tháng 12).
    m_src = {p: 'release' for p in D['m']}
    fy = D['fy']
    spans = []
    for p, v in fy.items():
        st = f'{p[:4] if int(p[5:7]) >= 4 else int(p[:4]) - 1}-04'
        spans.append((mRange(st, p), v))
        for q, w in fy.items():
            if st <= q < p:
                spans.append((mRange(madd(q, 1), p), v - w))
    spans += [(mRange(f'{y}-01', f'{y}-12'), v) for y, v in D['yr'].items()]
    changed = True
    while changed:
        changed = False
        for ms, tot in spans:
            miss = [x for x in ms if x not in D['m']]
            if len(miss) == 1:
                v = tot - sum(D['m'][x] for x in ms if x != miss[0])
                if v > 0:
                    D['m'][miss[0]], m_src[miss[0]] = v, 'cum'
                    changed = True
    # Kiểm chéo: tháng có cả số công bố và hiệu cộng dồn.
    for p in sorted(fy):
        if p[5:7] != '04' and madd(p, -1) in fy and m_src.get(p) == 'release':
            d = fy[p] - fy[madd(p, -1)]
            if abs(d - D['m'][p]) > 2:
                conflicts.append({'dataset': 'honda_cum_check', 'period': p, 'values': [D['m'][p], d], 'chosen': D['m'][p], 'rule': 'số tháng vs hiệu cộng dồn'})
    return {'m': dict(sorted(D['m'].items())), 'm_src': m_src, 'fy': dict(sorted(fy.items())), 'exp': dict(sorted(D['exp'].items())),
            'auto': dict(sorted(D['auto'].items())), 'year': dict(sorted(D['yr'].items())), 'src': dict(sorted(src.items()))}


# ---------- VinFast ----------
def build_vinfast():
    out = {'vn': {}, 'global_q': {}, 'global_y': {}, 'src': {}}
    best = {}
    for r in rd('vinfast.csv'):
        v = ival(r['value'])
        if v is None or re.search(r'hơn|khoảng|more than|over', r.get('quote', '') + r.get('scope_note', ''), re.I) and r['metric'] != 'dealers':
            continue
        m, p = r['metric'], r['period']
        if m == 'global_2w_quarter' and not re.fullmatch(r'\d{4}-Q[1-4]', p):
            continue
        tgt = {'global_2w_quarter': 'global_q', 'global_2w_year': 'global_y', 'vn_emoto_year': 'vn', 'vn_emoto_quarter': 'vn'}.get(m)
        if not tgt:
            continue
        key = (tgt, p)
        if key in best and best[key][0] != v:
            conflicts.append({'dataset': 'vinfast_' + tgt, 'period': p, 'values': [best[key][0], v], 'chosen': None, 'rule': 'chọn bài công bố sau'})
        if key not in best or r['published_date'] >= best[key][1]:
            best[key] = (v, r['published_date'], r['source_url'], r.get('scope_note', ''))
    for (tgt, p), (v, pub, url, note) in sorted(best.items()):
        out[tgt][p] = v
        out['src'][f'{tgt}:{p}'] = {'url': url, 'pub': pub, 'scope': note}
    for c in conflicts:
        if c['dataset'].startswith('vinfast_') and c['chosen'] is None:
            c['chosen'] = out[c['dataset'][8:]].get(c['period'])
    return out


# ---------- NSO, Hải quan ----------
def build_prod():
    j = json.loads((ROOT / 'data' / 'retail-public-data.json').read_text(encoding='utf-8'))
    for b in j['blocks'].values():
        s = (b.get('series') or {}).get('moto_output')
        if s:
            return {r['date'][:7]: round(r['value'], 3) for r in s['records'] if r.get('value') is not None}, s.get('url', '')
    return {}, ''


def build_imports():
    out = {}
    for f in sorted((ROOT / 'data' / 'raw' / 'wi' / 'moto').glob('*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        resp = d.get('response', d)
        if isinstance(resp, str):
            resp = json.loads(resp)
        for s in resp.get('data', []):
            if str(s.get('indicator_id')) == '92802':
                for v in s['values']:
                    if v.get('value') is not None:
                        out[v['date'][:7]] = round(v['value'], 3)
    return dict(sorted(out.items()))


# ---------- VEA ----------
def load_window(path, name):
    s = path.read_text(encoding='utf-8')
    i = s.index('{', s.index(f'window.{name}'))
    return json.loads(s[i:s.rindex('}') + 1])


def build_vea():
    F = load_window(ROOT / 'data' / 'auto-financials.js', 'AUTO_FIN')
    V = F['data']['VEA']
    q = {}
    for i, p in enumerate(F['periods']):
        row = {k: (V[k][i] if k in V and i < len(V[k]) else None) for k in ('assoc', 'npat_parent', 'cash', 'st_invest')}
        if any(x is not None for x in row.values()):
            q[f'{p[:4]}-Q{p[-1]}'] = row
    M = load_window(ROOT / 'data' / 'auto-model.js', 'AUTO_MODEL')
    y = {}
    for yr, r in M['fin']['VEA'].items():
        if re.fullmatch(r'\d{4}', yr):
            y[yr] = {'assoc': r.get('assoc'), 'npat_parent': r.get('npat_parent'), 'div_recv': r.get('cash_div_int_recv')}
    jv = M.get('doc', {}).get('vea', {}).get('dividends_by_jv') or {}
    hdiv = {}
    if 'Honda VN' in jv.get('cols', []):
        ix = jv['cols'].index('Honda VN')
        hdiv = {k: v[ix] for k, v in jv['rows'].items() if re.fullmatch(r'\d{4}', k)}
    return {'q': q, 'y': dict(sorted(y.items())), 'honda_div': hdiv, 'honda_stake': 30,
            'src_q': F.get('source', ''), 'src_div': (jv.get('source') or [''])[0]}


def main():
    vamm, honda, vf = build_vamm(), build_honda(), build_vinfast()
    prod, prod_url = build_prod()
    imp, vea = build_imports(), build_vea()
    out = {'schema': 1, 'built_at': dt.datetime.now().isoformat(timespec='seconds'),
           'vamm': vamm, 'honda': honda, 'vinfast': vf, 'prod': prod, 'prod_url': prod_url, 'imports': imp, 'vea': vea}
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    OUT_JS.write_text(js_obj('MOTO', out), encoding='utf-8', newline='\n')
    # Kiểm mốc (đề bài): VAMM 2021–2025, Q1–Q3/2026; Honda 2024.
    seed = {'2021': 2492372, '2022': 3003160, '2023': 2516212, '2024': 2653607, '2025': 2615057}
    seedq = {'2026-Q1': 729121, '2026-Q2': 638431, '2026-Q3': 686661}
    checks = [{'k': k, 'want': v, 'got': vamm['y'].get(k)} for k, v in seed.items()] + [{'k': k, 'want': v, 'got': vamm['q'].get(k)} for k, v in seedq.items()]
    # Honda: tổng 12 tháng (kể cả tháng suy) so với số cả năm Honda công bố; năm có tháng suy từ chính số năm thì không độc lập.
    for y, v in honda['year'].items():
        ms = [f'{y}-{i:02d}' for i in range(1, 13)]
        checks.append({'k': f'Honda {y} cộng 12 tháng', 'want': v, 'got': sum(honda['m'][p] for p in ms) if all(p in honda['m'] for p in ms) else None,
                       'derived': [p for p in ms if honda['m_src'].get(p) == 'cum']})
    cov = {'built_at': out['built_at'], 'checks': checks, 'conflicts': conflicts, 'notes': notes,
           'counts': {'vamm_q': len(vamm['q']), 'honda_m': len(honda['m']), 'honda_m_from_cum': sum(1 for v in honda['m_src'].values() if v == 'cum'),
                      'honda_exp': len(honda['exp']), 'honda_auto': len(honda['auto']), 'vinfast_global_q': len(vf['global_q']), 'vinfast_vn': len(vf['vn']),
                      'prod_m': len(prod), 'imports_m': len(imp), 'vea_q': len(vea['q'])}}
    COVER.write_text(json.dumps(cov, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    print(json.dumps(cov['counts'], ensure_ascii=False))
    for c in checks:
        print('KIỂM', c['k'], c['want'], c['got'], 'OK' if c['got'] == c['want'] else '≠')


if __name__ == '__main__':
    main()
