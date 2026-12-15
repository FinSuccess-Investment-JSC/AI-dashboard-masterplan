"""Dựng data/xd-asphalt-dash.json/.js (window.XD_ASPHALT_DASH) cho tab VLXD › Nhựa đường (Vat-lieu-xay-dung/app/xd-asphalt.js).

Chỉ cắt lát và tính số dẫn xuất từ các tệp đã có trong repo; không tải mạng; chạy lại cho cùng kết quả (không ghi giờ chạy).
Đầu vào:
  data/vlxd-trade.json            (build_vlxd_trade.py)  Comtrade VN 271320 tháng 2019–2023 (chỉ trị giá: khối lượng VN là số UN ước tính),
                                                          NSO năm 2019–2024 (trị giá, theo nước), mirror nước xuất khẩu (FOB, khối lượng thật)
  data/asphalt-fin.json           (build_asphalt_fin.py) PLC theo mảng, hợp nhất, vốn lưu động, sản lượng năm
  data/vlxd-domestic-prices.json  (build_vlxd_prices.py) giá công bố nhựa đường 60/70 của Sở XD (2026)
  data/raw/public/shfe-monthly.json  SHFE BU, FU phiên cuối tháng (hợp đồng chính lúc chốt; tháng chưa kết thúc final=false)
  data/plastic-prices.json        Brent bình quân tháng (IMF qua FRED)
  data/oil-benchmarks.json        Brent EIA, Dubai IMF bình quân tháng (FRED; build_oil_benchmarks.py) - chuỗi riêng, không nối với Brent IMF
  data/raw/vlxd-trade/wits-mirror-annual.json  WITS tổng năm 2024-2025 xuất khẩu HS 271320 của 5 nước sang Việt Nam (bản vá 15/12/2026)
  data/shipping-public-data.json  CNY/USD phiên cuối tháng (Fed H.10 qua FRED)
Quy tắc: không nội suy, không ffill; null giữ null; số năm/TTM chỉ tính khi đủ kỳ; mirror là chuỗi riêng từng nước, không cộng thành tổng.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / 'data/xd-asphalt-dash.json'
OUT_JS = ROOT / 'data/xd-asphalt-dash.js'
HS = '271320'
MIRROR_REPORTERS = ['702', '764', '458', '410', '156']   # Singapore, Thái Lan, Malaysia, Hàn Quốc, Trung Quốc (các nước có chuỗi dài)
LOW_TONNES = 1000.0   # tháng mirror dưới ngưỡng này: đơn giá không đại diện → không vẽ đơn giá
DECOMP_REPORTER = '702'


def load(rel):
    return json.loads((ROOT / rel).read_text(encoding='utf-8'))


def fin(v):
    return isinstance(v, (int, float)) and v == v and v not in (float('inf'), float('-inf'))


def r(v, d=3):
    return round(v, d) if fin(v) else None


def pct(a, b):
    return r((a / b - 1) * 100, 2) if fin(a) and fin(b) and b else None


def months_between(a, b):
    y, m = int(a[:4]), int(a[5:7])
    out = []
    while f'{y:04d}-{m:02d}' <= b:
        out.append(f'{y:04d}-{m:02d}')
        m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def build_inputs():
    shfe = load('data/raw/public/shfe-monthly.json')
    bu, fu = shfe['series']['bu'], shfe['series'].get('fu', {})
    months = sorted(bu)
    brent = dict(tuple(x) for x in load('data/plastic-prices.json')['series']['brent']['records'])
    brent_meta = load('data/plastic-prices.json')['series']['brent']
    ob = load('data/oil-benchmarks.json')['series']
    beia, dub = dict(tuple(x) for x in ob['brent_eia']['records']), dict(tuple(x) for x in ob['dubai_imf']['records'])
    cny_s = load('data/shipping-public-data.json')['blocks']['commodity']['series']['cny_usd']
    cny = {x['date'][:7]: x for x in cny_s['records']}
    bu_v = [bu[m]['value'] if m in bu else None for m in months]
    bu_usd = [r(bu[m]['value'] / cny[m]['value'], 1) if m in bu and m in cny and fin(cny[m]['value']) else None for m in months]
    return {
        'months': months,
        'bu': bu_v,
        'bu_final': [bool(bu[m].get('final', True)) for m in months],
        'bu_contract': [bu[m].get('contract') for m in months],
        'bu_date': [bu[m].get('date') for m in months],
        'fu': [fu[m]['value'] if m in fu else None for m in months],
        'fu_final': [bool(fu[m].get('final', True)) if m in fu else None for m in months],
        'brent': [brent.get(m) for m in months],
        'brent_eia': [beia.get(m) for m in months],
        'dubai': [dub.get(m) for m in months],
        'cny_usd': [cny[m]['value'] if m in cny else None for m in months],
        'cny_date': [cny[m]['date'] if m in cny else None for m in months],
        'bu_usd': bu_usd,
        'src': {
            'shfe': {'name': shfe.get('source', 'SHFE'), 'url': shfe.get('url')},
            'brent': {'name': brent_meta.get('source', 'IMF qua FRED'), 'url': brent_meta.get('url'), 'basis': 'bình quân tháng'},
            'cny': {'name': cny_s.get('source'), 'url': cny_s.get('url')},
            'brent_eia': {'name': ob['brent_eia']['source'], 'url': ob['brent_eia']['url'], 'page': ob['brent_eia'].get('source_page'), 'basis': 'bình quân tháng'},
            'dubai': {'name': ob['dubai_imf']['source'], 'url': ob['dubai_imf']['url'], 'basis': 'bình quân tháng'},
        },
    }


def build_trade():
    T = load('data/vlxd-trade.json')
    M = T['series'][HS]['M']
    vn = {
        'months': M['months'],
        'value_musd': [r(v / 1e6, 3) if fin(v) else None for v in M['value_usd']],
        'yoy': M['yoy']['value_usd'],
        'tonnes_quality': M.get('tonnes_quality'),
    }
    nso = T['nso_annual'][HS]['M']
    years = [str(y) for y in nso['years']]
    tot = nso['value_usd']
    # Cơ cấu nước: các nước có tên trong bảng NSO; "Khác" = tổng − các nước có số (null = NSO không ghi dòng nước đó trong năm).
    countries = []
    for c in nso['by_country']:
        countries.append({'name': c['name'], 'value_musd': [r(v / 1e6, 3) if fin(v) else None for v in c['value_usd']]})
    other = []
    for i, t in enumerate(tot):
        s = sum(c['value_usd'][i] for c in nso['by_country'] if fin(c['value_usd'][i]))
        other.append(r((t - s) / 1e6, 3) if fin(t) else None)
    trade = {
        'vn_monthly': vn,
        'nso_annual': {'years': years, 'value_musd': [r(v / 1e6, 3) if fin(v) else None for v in tot], 'yoy': nso['yoy_pct'],
                       'countries': countries, 'other_musd': other},
        'nso_vs_comtrade': T['nso_vs_comtrade_check'][HS]['M'],
    }
    # Mirror: chuỗi riêng từng nước xuất khẩu (FOB, khối lượng thật).
    mir = T['mirror'][HS]['reporters']
    last = max(mir[c]['latest_month'] for c in MIRROR_REPORTERS if c in mir and mir[c].get('latest_month'))
    first = min(mir[c]['months'][0] for c in MIRROR_REPORTERS if c in mir)
    mm = months_between(first, last)
    reps = {}
    for c in MIRROR_REPORTERS:
        if c not in mir:
            continue
        s = mir[c]
        idx = {m: i for i, m in enumerate(s['months'])}
        get = lambda key: [s[key][idx[m]] if m in idx else None for m in mm]
        t, v, p = get('tonnes'), get('value_usd'), get('unit_price')
        low = [m for m, x in zip(mm, t) if fin(x) and x < LOW_TONNES]
        reps[c] = {
            'name': s['name'], 'latest_month': s.get('latest_month'),
            'tonnes': [r(x, 1) for x in t],
            'value_musd': [r(x / 1e6, 3) if fin(x) else None for x in v],
            'unit_price': [r(x, 2) if fin(x) and fin(tt) and tt >= LOW_TONNES else None for x, tt in zip(p, t)],
            'low_volume_months': low,
        }
    trade['mirror'] = {'months': mm, 'reporters': reps, 'low_tonnes': LOW_TONNES,
                       'note': T['mirror'][HS].get('note'), 'coverage_vs_vn_world': T['mirror'][HS].get('coverage_vs_vn_world', {}).get('by_year')}
    trade['decomp'] = decomp(mir[DECOMP_REPORTER]) if DECOMP_REPORTER in mir else None
    trade['mirror_annual'] = mirror_annual(mir)
    trade['src'] = {s['id']: {'name': s['name'], 'url': s.get('url')} for s in T['sources'] if s.get('id') in ('comtrade_vn', 'comtrade_mirror', 'nso_annual')}
    trade['coverage'] = {k: T['coverage'][k] for k in T['coverage'] if HS in k and (k.startswith('comtrade_vn') or k.startswith('nso') or any(f'mirror:{c}:' in k for c in MIRROR_REPORTERS))}
    return trade


def mirror_annual(mir):
    """WITS tổng năm theo nước bán (bản vá 15/12/2026); kèm tổng các tháng mirror đang có để đối chiếu. Đơn giá null khi khối lượng < LOW_TONNES."""
    W = load('data/raw/vlxd-trade/wits-mirror-annual.json')
    years = sorted({x['year'] for x in W['records']})
    reps = {}
    for c in MIRROR_REPORTERS:
        rs = {x['year']: x for x in W['records'] if x['reporter_code'] == c}
        if not rs:
            continue
        s = mir.get(c, {})
        def msum(y, key):
            v = [x for m, x in zip(s.get('months', []), s.get(key, [])) if m.startswith(y) and fin(x)]
            return (sum(v), len(v)) if v else (None, 0)
        row = {'value_musd': [], 'tonnes': [], 'unit_price': [], 'monthly_sum_musd': [], 'monthly_n': []}
        for y in years:
            x = rs.get(y)
            v = x['value_1000usd'] * 1000 if x else None
            q = x['quantity_kg'] / 1000 if x else None
            row['value_musd'].append(r(v / 1e6, 3) if fin(v) else None)
            row['tonnes'].append(r(q, 1) if fin(q) else None)
            row['unit_price'].append(r(v / q, 2) if fin(v) and fin(q) and q >= LOW_TONNES else None)
            ms, n = msum(y, 'value_usd')
            row['monthly_sum_musd'].append(r(ms / 1e6, 3) if fin(ms) else None)
            row['monthly_n'].append(n)
        reps[c] = row
    return {'years': years, 'reporters': reps, 'source': W['source'], 'urls': W['urls'], 'rules': W['rules'], 'retrieved_as_of': W['retrieved_as_of']}


def decomp(s):
    """Phân rã đối xứng thay đổi kim ngạch của một nước xuất khẩu: ΔV = (Q1−Q0)(P0+P1)/2 + (P1−P0)(Q0+Q1)/2 (cộng đúng bằng ΔV).
    Chỉ năm đủ 12 tháng có cả trị giá và khối lượng; thêm cặp lũy kế cùng số tháng cho năm cuối chưa đủ."""
    by = {}
    for m, v, t in zip(s['months'], s['value_usd'], s['tonnes']):
        by.setdefault(m[:4], []).append((m[5:7], v, t))
    full, partial = {}, None
    for y, rows in sorted(by.items()):
        ok = [x for x in rows if fin(x[1]) and fin(x[2]) and x[2] > 0]
        if len(ok) == 12:
            full[y] = (sum(x[1] for x in ok), sum(x[2] for x in ok))
        elif ok:
            partial = (y, sorted(x[0] for x in ok))
    rows = []
    ys = sorted(full)
    def one(label, a, b):
        (v0, q0), (v1, q1) = a, b
        p0, p1 = v0 / q0, v1 / q1
        vol = (q1 - q0) * (p0 + p1) / 2
        pr = (p1 - p0) * (q0 + q1) / 2
        dv = v1 - v0
        assert abs(vol + pr - dv) < 1e-3 * max(1, abs(dv)), (label, vol, pr, dv)
        rows.append({'label': label, 'volume_musd': r(vol / 1e6, 3), 'price_musd': r(pr / 1e6, 3), 'change_musd': r(dv / 1e6, 3),
                     'q0': r(q0, 1), 'q1': r(q1, 1), 'p0': r(p0, 2), 'p1': r(p1, 2)})
    for a, b in zip(ys, ys[1:]):
        if int(b) == int(a) + 1:
            one(b, full[a], full[b])
    if partial:
        y, mons = partial
        prev = [x for x in by.get(str(int(y) - 1), []) if x[0] in mons and fin(x[1]) and fin(x[2]) and x[2] > 0]
        cur = [x for x in by[y] if x[0] in mons and fin(x[1]) and fin(x[2]) and x[2] > 0]
        if mons == [f'{i:02d}' for i in range(1, len(mons) + 1)] and len(prev) == len(cur) == len(mons):
            one(f'{len(mons)}T/{y}', (sum(x[1] for x in prev), sum(x[2] for x in prev)), (sum(x[1] for x in cur), sum(x[2] for x in cur)))
    return {'reporter': s['name'], 'rows': rows}


def build_domestic():
    D = load('data/vlxd-domestic-prices.json')
    keys = ['plc_xa_thuong_ly', 'plc_phuy_thuong_ly', 'plc_xa_thuong_ly_cv', 'plc_phuy_thuong_ly_cv', 'adco_hy', 'adco_hp']
    keys = [k for k in keys if k in D['asphalt']['series']]
    S = D['asphalt']['series']
    ms = sorted({m for k in keys for m in S[k]['months']})
    ms = months_between(ms[0], ms[-1])
    out = {}
    for k in keys:
        s = S[k]
        idx = {m: i for i, m in enumerate(s['months'])}
        out[k] = {'label': s['label'], 'publisher': s['publisher'], 'vat': s['vat'], 'delivery': s['delivery'],
                  'values': [s['values'][idx[m]] if m in idx else None for m in ms],
                  'null_reasons': s.get('null_reasons') or {}, 'source_urls': s.get('source_urls') or []}
    src = next((x for x in D['sources'] if x['id'] == 'mirror_sxd'), {})
    # PLC 60/70 xá theo kho (2026): mỗi kho một Sở công bố, không nối chuỗi.
    dk = ['plc_xa_thuong_ly', 'plc_xa_cua_lo_qt', 'plc_xa_tho_quang_qt', 'plc_xa_cam_ranh_kh']
    dk = [k for k in dk if k in S]
    dms = months_between('2026-01', max(S[k]['months'][-1] for k in dk))
    dep = {}
    for k in dk:
        s = S[k]
        idx = {m: i for i, m in enumerate(s['months'])}
        dep[k] = {'label': s['label'], 'publisher': s['publisher'],
                  'values': [s['values'][idx[m]] if m in idx else None for m in dms],
                  'null_reasons': {m: v for m, v in (s.get('null_reasons') or {}).items() if m in dms}}
    # 15/12/2026: công văn giá PLC theo 7 kho (chuỗi *_cv, giá cuối tháng theo ngày áp dụng); kèm từng công văn để tooltip ghi ngày.
    cv = sorted(k for k in S if k.startswith('plc_xa_') and k.endswith('_cv'))
    cvs = {}
    if cv:
        cms = months_between(min(S[k]['months'][0] for k in cv), max(S[k]['months'][-1] for k in cv))
        for k in cv:
            s = S[k]
            idx = {m: i for i, m in enumerate(s['months'])}
            cvs[k] = {'label': s['label'], 'depot': s['depot'], 'values': [s['values'][idx[m]] if m in idx else None for m in cms],
                      'verification': s.get('verification'), 'month_detail': {m: d for m, d in (s.get('month_detail') or {}).items()}}
        pc = next((x for x in D['sources'] if x['id'] == 'plc_cv'), {})
        cvs = {'months': cms, 'series': cvs, 'src': {'name': pc.get('name'), 'url': pc.get('url')}}
    return {'months': ms, 'unit': D['asphalt']['unit'], 'series': out, 'src': {'name': src.get('name'), 'url': src.get('url')},
            'depots': {'months': dms, 'series': dep}, 'cv_depots': cvs or None,
            'coverage': {k: D['coverage'][k] for k in keys + dk if k in D['coverage']}, 'limitations': D.get('limitations', [])}


def ttm(vals, i):
    w = vals[i - 3:i + 1] if i >= 3 else []
    return sum(w) if len(w) == 4 and all(fin(x) for x in w) else None


def build_fin():
    A = load('data/asphalt-fin.json')
    P = A['periods']
    plc = A['plc']
    seg = {}
    for k in ['asphalt', 'lubricants', 'chemicals', 'other']:
        s = plc['segments'][k]
        seg[k] = {f: [r(s[f][p], 4 if f == 'gross_margin' else 3) for p in P] for f in ['revenue', 'cogs', 'gross_profit', 'gross_margin']}
    una = [r(plc['unallocated']['cogs'][p], 3) for p in P]
    cons = {f: [r(plc['consolidated'][f][p], 4 if f == 'gross_margin' else 3) for p in P] for f in ['revenue', 'cogs', 'gross_profit', 'gross_margin', 'npat']}
    wc = {f: [r(plc['wc'][f][p], 3) for p in P] for f in plc['wc']}
    # Ngày vốn lưu động: số dư bình quân 5 cuối quý (t−4…t) / DT hoặc GV 4 quý gần nhất × 365.
    def avg5(vals, i):
        w = vals[i - 4:i + 1] if i >= 4 else []
        return sum(w) / 5 if len(w) == 5 and all(fin(x) for x in w) else None
    days = {'dso': [], 'dio': [], 'dpo': [], 'ccc': []}
    for i in range(len(P)):
        rv, cg = ttm(wc['revenue'], i), ttm(wc['cogs'], i)
        ar, inv, ap = avg5(wc['receivables'], i), avg5(wc['inventory_net'], i), avg5(wc['payables'], i)
        dso = ar / rv * 365 if fin(ar) and fin(rv) and rv else None
        dio = inv / cg * 365 if fin(inv) and fin(cg) and cg else None
        dpo = ap / cg * 365 if fin(ap) and fin(cg) and cg else None
        days['dso'].append(r(dso, 1)); days['dio'].append(r(dio, 1)); days['dpo'].append(r(dpo, 1))
        days['ccc'].append(r(dso + dio - dpo, 1) if all(fin(x) for x in (dso, dio, dpo)) else None)
    nwc = [r(a + b - c, 3) if all(fin(x) for x in (a, b, c)) else None for a, b, c in zip(wc['inventory_net'], wc['receivables'], wc['payables'])]
    roll = {'npat': [r(ttm(wc['npat'], i), 3) for i in range(len(P))], 'cfo': [r(ttm(wc['cfo'], i), 3) for i in range(len(P))]}
    # Năm: chỉ năm đủ 4 quý; số/tấn chỉ năm có sản lượng thực hiện.
    vol = plc['volume']['annual']
    years = sorted({p[:4] for p in P})
    ann = {'years': [], 'tonnes': [], 'revenue': [], 'cogs': [], 'gross_profit': [], 'rev_per_kg': [], 'cogs_per_kg': [], 'gp_per_kg': []}
    for y in years:
        qs = [i for i, p in enumerate(P) if p.startswith(y)]
        if len(qs) != 4:
            continue
        rv = sum(seg['asphalt']['revenue'][i] for i in qs) if all(fin(seg['asphalt']['revenue'][i]) for i in qs) else None
        cg = sum(seg['asphalt']['cogs'][i] for i in qs) if all(fin(seg['asphalt']['cogs'][i]) for i in qs) else None
        t = vol.get(y)
        ann['years'].append(y); ann['tonnes'].append(t)
        ann['revenue'].append(r(rv, 3)); ann['cogs'].append(r(cg, 3)); ann['gross_profit'].append(r(rv - cg, 3) if fin(rv) and fin(cg) else None)
        per = lambda x: r(x * 1e6 / t, 0) if fin(x) and fin(t) and t else None   # tỷ đồng / tấn → đồng/kg
        ann['rev_per_kg'].append(per(rv)); ann['cogs_per_kg'].append(per(cg)); ann['gp_per_kg'].append(per(rv - cg) if fin(rv) and fin(cg) else None)
    # Phân rã tăng trưởng năm liền kề đều có sản lượng: DT = Q×ASP, LNG = Q×LNG/tấn (đối xứng, cộng đúng bằng thay đổi).
    dec = []
    Y = ann['years']
    for j in range(1, len(Y)):
        if int(Y[j]) != int(Y[j - 1]) + 1:
            continue
        q0, q1 = ann['tonnes'][j - 1], ann['tonnes'][j]
        if not (fin(q0) and fin(q1)):
            continue
        row = {'label': f'{Y[j - 1]}→{Y[j]}'}
        for key, tot in [('rev', 'revenue'), ('gp', 'gross_profit')]:
            v0, v1 = ann[tot][j - 1], ann[tot][j]
            p0, p1 = v0 / q0, v1 / q1
            vol_e, pr_e = (q1 - q0) * (p0 + p1) / 2, (p1 - p0) * (q0 + q1) / 2
            assert abs(vol_e + pr_e - (v1 - v0)) < 1e-6 * max(1, abs(v1 - v0))
            row[key] = {'volume': r(vol_e, 3), 'unit': r(pr_e, 3), 'change': r(v1 - v0, 3)}
        dec.append(row)
    cov_keys = ['plc.segments.asphalt.revenue', 'plc.segments.asphalt.gross_margin', 'plc.unallocated.cogs', 'plc.consolidated.revenue', 'plc.wc.cfo', 'plc.wc.inventory_net', 'plc.volume.annual']
    srcs = A['sources']
    reports = srcs['segment_notes'].get('reports', [])
    return {
        'periods': P, 'segment_labels': A['segment_labels'], 'segments': seg, 'segments_status': {k: [plc['segments_status'][k]['revenue'].get(p) for p in P] for k in seg},
        'unallocated_cogs': una, 'unallocated_note': plc['unallocated'].get('note'), 'segments_note': plc.get('segments_note'),
        'consolidated': cons, 'wc': {k: wc[k] for k in ['inventory_gross', 'inventory_net', 'receivables', 'payables', 'st_debt', 'cfo', 'npat']},
        'wc_days': days, 'nwc': nwc, 'roll4': roll, 'cfo_checks': plc['wc_meta'].get('cfo_checks'),
        'annual': ann, 'volume_scope': plc['volume'].get('scope'), 'volume_null_reasons': plc['volume'].get('null_reasons'),
        'volume_sources': plc['volume'].get('sources'), 'volume_status': plc['volume'].get('status'), 'volume_precision': plc['volume'].get('precision'), 'decomp': dec,
        'src': {'segments': {'name': 'PLC, BCTC hợp nhất quý (thuyết minh doanh thu, giá vốn theo nhóm hàng)', 'url': reports[-1]['source_url'] if reports else None, 'last_report': reports[-1]['report'] if reports else None},
                'consolidated': {'name': 'BCTC hợp nhất quý PLC qua WiData', 'url': 'https://widata.vn/'},
                'volume': {'name': srcs['volume'].get('name')}},
        'coverage': {k: A['coverage'][k] for k in cov_keys if k in A['coverage']},
    }


def main():
    out = {'schema': 1, 'built_from': {}, 'inputs': build_inputs(), 'trade': build_trade(), 'domestic': build_domestic(), 'fin': build_fin()}
    for rel in ['data/vlxd-trade.json', 'data/asphalt-fin.json', 'data/vlxd-domestic-prices.json']:
        d = load(rel)
        out['built_from'][rel] = d.get('generated') or d.get('built_at')
    pub = load('data/construction-public-data.json')['blocks']['macro']['series']['pub_inv']
    out['pub_inv_note'] = {'name': pub.get('name'), 'source': pub.get('source'), 'url': pub.get('url'), 'last': pub['records'][-1]['date'][:7]}
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    old = OUT_JSON.read_text(encoding='utf-8') if OUT_JSON.exists() else None
    if old != txt:
        OUT_JSON.write_text(txt, encoding='utf-8', newline='\n')
        OUT_JS.write_text('window.XD_ASPHALT_DASH = ' + txt + ';\n', encoding='utf-8', newline='\n')
        print(f'wrote {OUT_JSON.relative_to(ROOT)} ({len(txt) // 1024} KB)')
    else:
        print('không đổi')
    return 0


if __name__ == '__main__':
    sys.exit(main())
