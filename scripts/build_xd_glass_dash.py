#!/usr/bin/env python3
"""Bản gọn cho tab "05 Kính & gạch" (Vật liệu xây dựng) → data/xd-glass-dash.json, data/xd-glass-dash.js (window.XD_GLASS_DASH).

  python scripts/build_xd_glass_dash.py

Không tải mạng: chỉ cắt các lát cần vẽ từ file đã dựng sẵn trong repo (data/vlxd-trade.json 1,8 MB quá nặng để trang nạp):
  data/vlxd-trade.json      (scripts/build_vlxd_trade.py)  Comtrade VN theo tháng 2019-01→2023-12 (chỉ TRỊ GIÁ: khối lượng của VN là
                            số UN ước tính, không dùng), NSO năm 2019–2024, mirror theo nước (chỉ mã usable_as_proxy), nhóm hàng
                            WiData đến tháng mới nhất.
  data/glass-tile-fin.json  (scripts/build_glass_tile_fin.py) doanh thu, giá vốn theo nhóm sản phẩm VGC; doanh nghiệp so sánh.
  data/glass-tile-data.json (WiMCP, lấy 04/12/2026)  giá đầu vào cuối quý (soda ash, LPG, dầu FO, than), căn hộ thương mại hoàn thành.
  data/oil-gas.json         (scripts/build_oil_gas.py)    LNG Nhật, Henry Hub, TTF theo tháng (World Bank Pink Sheet).
  data/plastic-prices.json  Brent theo tháng (IMF qua FRED).
Quy tắc: không nội suy, không ffill, không cộng mirror các nước thành tổng Việt Nam; thiếu file nguồn thì bỏ phần đó (trang tự ẩn chart).
Chạy lại không đổi gì nếu nguồn không đổi (built_at giữ nguyên khi content_hash trùng).
"""
import datetime as dt, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
OUT_JSON, OUT_JS = DATA / 'xd-glass-dash.json', DATA / 'xd-glass-dash.js'

# Mã HS vẽ trên trang (trị giá). 6904 gạch xây, 6905 ngói: trị giá dưới 10 triệu USD/năm → không vẽ.
HS = ['7005', '700510', '700521', '700529', '7007', '7008', '283620', '6907', '690721', '690722', '690723', '6910']
MIRROR = {'7005': ['360', '458', '392', '764', '156'], '690721': ['699', '458', '360', '764', '156']}
PARTNER_YEARS_TOP = 5
CNAME = {'ấn-độ': 'Ấn Độ', 'Ma-lai-xi-a': 'Malaysia', 'In-đô-nê-xi-a': 'Indonesia', 'I-ta-li-a': 'Italia', 'Thổ-nhĩ-kỳ': 'Thổ Nhĩ Kỳ',
         'Bun-ga-ri': 'Bulgaria', 'Căm-pu-chia': 'Campuchia', 'Phi-lip-pin': 'Philippines', 'Ca-na-đa': 'Canada', 'Mê-hi-cô': 'Mexico',
         'Ô-xtrây-li-a': 'Australia', 'Đài Loan (Other Asia nes)': 'Đài Loan', 'Băng-la-đet': 'Bangladesh', 'My-an-ma': 'Myanmar', 'Pê-ru': 'Peru'}
cn = lambda s: CNAME.get(s, s)


def load(name):
    p = DATA / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else None


def r(v, k=3):
    return None if v is None else round(v, k)


def musd(v):
    return None if v is None else round(v / 1e6, 3)


def months(a, b):
    y, m = map(int, a.split('-')); by, bm = map(int, b.split('-')); out = []
    while (y, m) <= (by, bm):
        out.append(f'{y}-{m:02d}'); m += 1
        if m > 12: y, m = y + 1, 1
    return out


def quarters(a, b):
    y, q = int(a[:4]), int(a[-1]); by, bq = int(b[:4]), int(b[-1]); out = []
    while (y, q) <= (by, bq):
        out.append(f'{y}Q{q}'); q += 1
        if q > 4: y, q = y + 1, 1
    return out


def trade_part(T):
    out = {'source': {s['id']: {'name': s['name'], 'url': s.get('url')} for s in T.get('sources', []) if s.get('id')},
           'generated': T.get('generated'), 'comtrade_end': T.get('comtrade_vn_end'), 'reference_end': T.get('reference_end'),
           'rules': T.get('rules', [])}
    # Comtrade VN tháng: chỉ trị giá.
    m0 = T['series']['7005']['M']['months']
    ct = {'months': m0, 'hs': {}, 'partners': {}}
    for h in HS:
        s = T['series'].get(h)
        if not s: continue
        ct['hs'][h] = {'name': T['hs'][h]['name_vi'], 'level': T['hs'][h]['level']}
        for f in 'MX':
            x = s.get(f)
            if not x or x['months'] != m0: continue
            ct['hs'][h][f] = [musd(v) for v in x['value_usd']]
            # Cơ cấu nước theo năm: cộng 12 tháng trị giá của từng nước (bảng partners: 12 nước lớn nhất), chỉ năm đủ 12 tháng World.
            tp, PT = x.get('top_partners_by_year') or {}, x.get('partners') or {}
            years = sorted(y for y, v in tp.items() if v.get('complete_year'))
            if years and PT and h in ('7005', '6907', '283620', '6910'):
                def ysum(vals, y):
                    vs = [v for m, v in zip(m0, vals) if m[:4] == y]
                    return sum(v or 0 for v in vs) if len(vs) == 12 else None
                tot = {c: [ysum(p['value_usd'], y) for y in years] for c, p in PT.items()}
                pick = sorted(tot, key=lambda c: -(tot[c][-1] or 0))[:PARTNER_YEARS_TOP]
                for c in sorted(tot, key=lambda c: -sum(v or 0 for v in tot[c])):
                    if len(pick) >= PARTNER_YEARS_TOP + 1: break
                    if c not in pick: pick.append(c)
                world = [x['annual']['value_usd'][x['annual']['years'].index(y)] for y in years]
                rows = [{'name': cn(PT[c]['name']), 'value': [musd(v) for v in tot[c]]} for c in pick]
                other = [musd(w - sum(tot[c][i] or 0 for c in pick)) if w else None for i, w in enumerate(world)]
                ct['partners'].setdefault(h, {})[f] = {'years': years, 'world': [musd(w) for w in world], 'rows': rows, 'other': other}
    out['comtrade'] = ct
    # NSO năm (trị giá), theo nước cho HS6 gạch.
    N = T.get('nso_annual') or {}
    nso = {'years': None, 'hs': {}, 'country': {}}
    for h in HS:
        x = N.get(h)
        if not x: continue
        for f in 'MX':
            y = x.get(f)
            if not y: continue
            nso['years'] = nso['years'] or y['years']
            if y['years'] != nso['years']: continue
            nso['hs'].setdefault(h, {})[f] = [musd(v) for v in y['value_usd']]
            if h in ('690721', '690722', '690723', '700521', '700529', '700510') and y.get('by_country'):
                nso['country'].setdefault(h, {})[f] = [{'name': cn(c['name']), 'values': [musd(v) for v in c['value_usd']]} for c in y['by_country'][:6]]
    chk = T.get('nso_vs_comtrade_check') or {}
    nso['check'] = {h: {f: {yy: v.get('ratio_nso_over_comtrade_pct') for yy, v in chk[h].get(f, {}).items()} for f in 'MX'} for h in ('7005', '6907', '6910') if h in chk}
    out['nso'] = nso
    # Mirror: chỉ mã usable_as_proxy; từng nước riêng, không cộng.
    mir = {}
    for h, reps in MIRROR.items():
        M = (T.get('mirror') or {}).get(h)
        if not M or not M.get('usable_as_proxy'): continue
        R = {}
        for c in reps:
            x = M['reporters'].get(c)
            if not x or sum(1 for v in x['value_usd'] if v) < 12: continue
            R[c] = {'name': x['name'], 'latest': x.get('latest_month'), 'value': [musd(v) for v in x['value_usd']],
                    'price': [r(v, 1) for v in x['unit_price']] if sum(1 for v in x['unit_price'] if v) >= 12 else None}
        mm = next(iter(M['reporters'].values()))['months']
        cov = (M.get('coverage_vs_vn_world') or {}).get('by_year') or {}
        mir[h] = {'name': T['hs'][h]['name_vi'], 'months': mm, 'reporters': R, 'flow': M.get('flow'), 'note': M.get('note'),
                  'coverage': {y: v.get('value_ratio_pct') for y, v in cov.items()}}
    # Mã không dùng được làm proxy: chỉ ghi lý do để hiện trong ⓘ.
    out['mirror'] = mir
    out['mirror_caution'] = {h: (T['mirror'][h].get('proxy_caution') or '')[:220] for h in ('6907', '283620', '700521') if T.get('mirror', {}).get(h) and not T['mirror'][h].get('usable_as_proxy')}
    # Nhóm hàng WiData (Hải quan) đến tháng mới nhất.
    B = T.get('broad_groups') or {}
    keys = {'92792': 'glass_m', '83534': 'glass_x', '83533': 'ceramic_x', '97250': 'glass_m_cn', '95642': 'glass_m_my', '96615': 'glass_m_id'}
    allm = sorted({m for k in keys if k in B for m in B[k]['months']})
    if allm:
        bm = months(allm[0], allm[-1]); br = {'months': bm, 'series': {}}
        for k, nm in keys.items():
            x = B.get(k)
            if not x: continue
            mp = dict(zip(x['months'], x['value_usd']))
            br['series'][nm] = {'name': x['name'], 'indicator_id': int(k), 'table_id': x.get('table_id'), 'values': [musd(mp.get(m)) for m in bm],
                                'source': x.get('source'), 'scope': x.get('scope')}
        out['broad'] = br
    return out


def fin_part(G):
    P = G['periods']; V = G['vgc']
    seg = {}
    for k in ['glass', 'tile', 'clay_brick', 'sanitary', 'other', 're_property', 'kcn_infra', 'kcn_services', 'unallocated']:
        s = V['segments'].get(k)
        if not s: continue
        seg[k] = {f: [r(s[f].get(p)) for p in P] for f in ('revenue', 'cogs', 'gross_profit') if f in s}
    C = V['consolidated']
    cons = {f: [r(C[f].get(p)) for p in P] for f in ('revenue', 'gross_profit', 'inventory_net') if f in C}
    ev = [{k: e.get(k) for k in ('id', 'period', 'date', 'segment', 'type', 'entity', 'description', 'yoy_impact', 'affected_yoy_periods', 'source_name', 'source_url')} for e in V.get('events', [])]
    peers = {}
    for t, p in G['peers'].items():
        peers[t] = {'name': p['name'], 'exchange': p.get('exchange'), 'segment': p.get('segment'), 'ownership': p.get('ownership'),
                    'consolidated_in': p.get('consolidated_in'), 'note': p.get('note'),
                    'series': {f: [r(p['series'][f].get(q)) for q in P] for f in ('revenue', 'cogs', 'gross_profit', 'npat', 'inventory_net', 'cfo') if f in p['series']}}
    src_notes = G.get('sources', {}).get('vgc_notes', [])
    return {'periods': P, 'labels': V['segment_labels'], 'materials': V['materials_segments'], 'segments': seg, 'consolidated': cons,
            'events': ev, 'limitations': V.get('limitations', []), 'peers': peers, 'built_at': G.get('built_at'),
            'source': {'vgc': 'BCTC hợp nhất quý VGC, thuyết minh doanh thu thuần và giá vốn theo nhóm sản phẩm',
                       'vgc_url': (src_notes[-1].get('url') if src_notes else None), 'vgc_last_doc': (src_notes[-1].get('doc') if src_notes else None),
                       'peers': G.get('sources', {}).get('peers', {}).get('name'), 'peers_url': G.get('sources', {}).get('peers', {}).get('url')}}


def wi_part(W):
    out = {}
    I = W.get('inputs') or {}
    if I:
        per = sorted({x['period'] for s in I.values() for x in s['records']})
        out['inputs'] = {'periods': per, 'series': {k: {'name': s['name'], 'unit': s['unit'], 'indicator_id': s.get('indicator_id'), 'table': s.get('table'),
                                                        'scope': s.get('scope'), 'captured_at': s.get('captured_at'),
                                                        'values': [next((x['value'] for x in s['records'] if x['period'] == p), None) for p in per]} for k, s in I.items()}}
    a = (W.get('demand') or {}).get('apartments')
    if a:
        rec = {x['period']: x['value'] for x in a['records']}
        qs = quarters(min(rec), max(rec))
        out['apartments'] = {'periods': qs, 'values': [rec.get(q) for q in qs], 'name': a['name'], 'unit': a['unit'], 'indicator_id': a.get('indicator_id'),
                             'table': a.get('table'), 'captured_at': a.get('captured_at')}
    return out


def energy_part(O, Pl):
    E = {'start': '2019-01', 'series': {}}
    if O:
        w = O['wb']
        for k in ('lng_japan', 'hh_wb', 'ttf'):
            s = w['series'].get(k)
            if s: E['series'][k] = {'name': s['name'], 'unit': s['unit'], 'points': {m: v for m, v in s['points'] if m >= E['start']}}
        E['wb_source'] = {'name': w.get('source'), 'url': w.get('source_url'), 'updated': w.get('updated')}
    if Pl and Pl.get('series', {}).get('brent'):
        b = Pl['series']['brent']
        E['series']['brent'] = {'name': b['name'], 'unit': b['unit'], 'points': {m: v for m, v in b['records'] if m >= E['start']}}
        E['brent_source'] = {'name': b.get('source'), 'url': b.get('url')}
    if not E['series']: return None
    end = max(max(s['points']) for s in E['series'].values())
    E['months'] = months(E['start'], end)
    for s in E['series'].values():
        pts = s.pop('points'); s['values'] = [pts.get(m) for m in E['months']]
    return E


def main():
    try: __import__('sys').stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    payload = {'schema': 1}
    T, G, W = load('vlxd-trade.json'), load('glass-tile-fin.json'), load('glass-tile-data.json')
    if T: payload['trade'] = trade_part(T)
    if G: payload['fin'] = fin_part(G)
    if W: payload.update(wi_part(W))
    e = energy_part(load('oil-gas.json'), load('plastic-prices.json'))
    if e: payload['energy'] = e
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:16]
    old = load('xd-glass-dash.json') or {}
    built = old.get('built_at') if old.get('content_hash') == digest else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    text = json.dumps({'built_at': built, 'content_hash': digest, **payload}, ensure_ascii=False, separators=(',', ':'))
    if old.get('content_hash') == digest and OUT_JS.exists():
        print(f'{OUT_JSON.relative_to(ROOT)}: không đổi (hash {digest})'); return 0
    OUT_JSON.write_text(text + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.XD_GLASS_DASH = ' + text + ';\n', encoding='utf-8', newline='\n')
    print(f'{OUT_JSON.relative_to(ROOT)}: {len(text) // 1024} KB, phần: {", ".join(k for k in payload if k != "schema")}; hash {digest}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
