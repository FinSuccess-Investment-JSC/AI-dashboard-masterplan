"""Thép › Bức tranh ngành › HRC (HRC Market Monitor): dựng data/steel/hrc/hrc-monitor.js (window.STEEL_HRC).

Chạy:  PYTHONUTF8=1 python scripts/build_steel_hrc.py
Nguồn (đã lưu, có URL + trích dẫn từng số; không gõ lại số):
  data/steel/hrc/sources/hpg_hrc.json              Hòa Phát: bán HRC theo quý (tổng, nội địa, xuất khẩu) — báo cáo CTCK, CBTT HPG
  data/steel/hrc/sources/offer_prices.json         giá chào HRC Hòa Phát, Formosa; giá tham chiếu HRC nhập khẩu CFR Việt Nam (SteelOrbis)
  data/steel/hrc/sources/trade_defense_events.json mốc AD20 / AC03.AD20 (Bộ Công Thương)
  data/steel/hrc/sources/comtrade_vn_{imports,exports}_hrc.csv  UN Comtrade, Việt Nam báo cáo, 2018–2023 (scripts/fetch_comtrade_vn_hrc.py)
  data/steel/hrc/sources/hs_mapping.csv            phạm vi mã HS tính là HRC
  data/raw/wi/steel-hrc/*.json                     WiData: nước xuất khẩu báo cáo xuất HS 7208/7225 sang Việt Nam (2018–2026)
Sản lượng bán hàng HRC toàn ngành (VSA) giữ ở data/steel/hrc-sales.js (window.STEEL_HRC_SALES), trang đọc thẳng.
Quy tắc: không nội suy, null giữ null; mỗi kỳ chọn một số chính (công bố trực tiếp, chính xác nhất), nguồn khác ghi vào alt.
"""
import csv
import glob
import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
SRC = P('data', 'steel', 'hrc', 'sources')
OUT = P('data', 'steel', 'hrc', 'hrc-monitor.js')
load = lambda f: json.load(open(os.path.join(SRC, f), encoding='utf-8'))

TO_T = {'tấn': 1, 'nghìn tấn': 1e3, 'triệu tấn': 1e6}


def qkey(period):
    m = re.match(r'^Q([1-4])/(\d{4})$', period)
    return f'{m.group(2)}-Q{m.group(1)}' if m else None


def precision(r):
    """Số tấn lẻ (không tròn) được ưu tiên; số 'hơn/khoảng' xếp sau; số tự tính xếp cuối."""
    t = r['value'] * TO_T.get(r['unit'], 1)
    p = 3 if t % 1000 else 2 if t % 100000 else 1
    if r.get('status') != 'reported':
        p -= 2
    if re.search(r'hơn|trên|khoảng|gần|ước', (r.get('scope_note') or '') + (r.get('quote') or ''), re.I):
        p -= 1
    return p


def hpg_quarters():
    rows = load('hpg_hrc.json')
    by = defaultdict(list)
    for r in rows:
        k = qkey(r['period'])
        if not k or r['metric'] not in ('sales_total', 'sales_domestic', 'sales_export', 'production') or r['unit'] not in TO_T:
            continue
        if r['period'] == 'Q3/2020':  # 100.000 tấn tròn, mâu thuẫn mốc ra mắt 9–11/2020 → bỏ
            continue
        by[(r['metric'], k)].append(r)
    # Quý có một nguồn ghi đủ tổng + nội địa + xuất khẩu thì lấy cả ba từ nguồn đó (để nội địa + xuất khẩu khớp tổng).
    full = {}
    for k in {k for (_, k) in by}:
        pubs = [set(r['publisher'] for r in by.get((m, k), [])) for m in ('sales_total', 'sales_domestic', 'sales_export')]
        common = set.intersection(*pubs) if all(pubs) else set()
        if common:
            full[k] = sorted(common)[0]
    out = defaultdict(dict)
    for (metric, k), rs in by.items():
        rs = sorted(rs, key=precision, reverse=True)
        if metric != 'production' and k in full:
            rs = sorted(rs, key=lambda r: r['publisher'] != full[k])
        best = rs[0]
        out[k][metric] = {'v': round(best['value'] * TO_T[best['unit']] / 1e6, 4), 'src': f"{best['publisher']} · {best['source_title']}"[:160],
                          'date': best.get('published_date'), 'status': best.get('status'), 'note': best.get('scope_note') or '',
                          'alt': [{'v': round(x['value'] * TO_T[x['unit']] / 1e6, 4), 'src': x['publisher']} for x in rs[1:]]}
    return [{'q': k, **out[k]} for k in sorted(out)]


def mid(r):
    lo, hi = r.get('price_low'), r.get('price_high')
    if lo is None and hi is None:
        return None
    lo = lo if lo is not None else hi
    hi = hi if hi is not None else lo
    return (lo + hi) / 2


def prices():
    rows = load('offer_prices.json')
    pick = {'Hoa Phat': 'hpg', 'Formosa Ha Tinh': 'fhs'}
    out = {'hpg': [], 'fhs': [], 'cfr': []}
    for r in rows:
        if r.get('unit') != 'USD/t' or mid(r) is None:
            continue
        d = r.get('announce_date') or r.get('pub_date')
        if not d:
            continue
        k = pick.get(r['company']) or ('cfr' if r.get('record_type') == 'import_cfr_reference' else None)
        if not k:
            continue
        out[k].append({'d': d[:10], 'lo': r.get('price_low'), 'hi': r.get('price_high'), 'v': round(mid(r), 1), 'basis': r.get('basis') or '', 'delivery': r.get('delivery') or '',
                       'grade': r.get('grade') or '', 'src': (r.get('source') or '') + ' · ' + (r.get('title') or '')[:110], 'vat': r.get('vat')})
    for k in out:
        # trùng ngày cùng loại: giữ bản đầu (nhiều bài cùng ngày nhắc lại một mức chào)
        seen, ded = set(), []
        for x in sorted(out[k], key=lambda x: x['d']):
            key = (x['d'], x['v'])
            if key in seen:
                continue
            seen.add(key); ded.append(x)
        out[k] = ded
    # Chênh lệch theo tháng: giá chào nội địa (mức chào gần nhất trong tháng) − bình quân các mức tham chiếu CFR trong cùng tháng.
    cfr_m = defaultdict(list)
    for x in out['cfr']:
        cfr_m[x['d'][:7]].append(x['v'])
    prem = {}
    for k in ('hpg', 'fhs'):
        last = {}
        for x in out[k]:
            last[x['d'][:7]] = x['v']
        prem[k] = [[m, round(v - sum(cfr_m[m]) / len(cfr_m[m]), 1), round(v, 1), round(sum(cfr_m[m]) / len(cfr_m[m]), 1), len(cfr_m[m])] for m, v in sorted(last.items()) if cfr_m.get(m)]
    return out, prem


def events():
    ev = load('trade_defense_events.json')
    ev = ev if isinstance(ev, list) else ev.get('events', [])
    keep = []
    for e in ev:
        d = e.get('effective_date') or e.get('signed_date')
        if not d:
            continue
        keep.append({'id': e['id'], 'case': e['case'], 'type': e['event_type'], 'no': e.get('decision_no') or '', 'date': d, 'date_kind': 'hiệu lực' if e.get('effective_date') else 'ký',
                     'scope': e.get('product_scope') or '', 'countries': e.get('countries') or '', 'rates': e.get('rates_text') or '', 'rmin': e.get('rate_min'), 'rmax': e.get('rate_max'),
                     'src': e.get('source_title') or ''})
    return sorted(keep, key=lambda x: x['date'])


VN_NAME = {156: 'Trung Quốc', 392: 'Nhật Bản', 410: 'Hàn Quốc', 490: 'Đài Loan', 699: 'Ấn Độ', 360: 'Indonesia', 458: 'Malaysia', 643: 'Nga', 36: 'Australia', 76: 'Brazil',
           764: 'Thái Lan', 842: 'Mỹ', 704: 'Việt Nam', 643.0: 'Nga', 702: 'Singapore', 116: 'Campuchia', 608: 'Philippines', 156.0: 'Trung Quốc'}


def hrc_codes():
    with open(os.path.join(SRC, 'hs_mapping.csv'), encoding='utf-8') as f:
        return {r['code'] for r in csv.DictReader(f) if r['include_in_HRC_total'] == 'y'}


def comtrade(flow_file):
    codes = hrc_codes()
    per = defaultdict(lambda: [0.0, 0.0])   # (period, partner) → [kg, usd]
    with open(os.path.join(SRC, flow_file), encoding='utf-8') as f:
        for r in csv.DictReader(f):
            if r['hs6'] not in codes or r['net_weight_kg'] in ('', None):
                continue
            k = (r['period'], int(r['partner_code']))
            per[k][0] += float(r['net_weight_kg']); per[k][1] += float(r['value_usd'] or 0)
    return per


def imports():
    """Việt Nam nhập khẩu HRC theo nước (UN Comtrade, Việt Nam báo cáo), phạm vi HRC theo hs_mapping.csv; tấn, USD."""
    if not os.path.exists(os.path.join(SRC, 'comtrade_vn_imports_hrc.csv')):
        return None
    per = comtrade('comtrade_vn_imports_hrc.csv')
    periods = sorted({p for p, _ in per})
    partners = sorted({c for _, c in per if c != 0})
    name = lambda c: VN_NAME.get(c, str(c))
    tonnes, usd = {}, {}
    for c in partners:
        nm = name(c)
        tonnes[nm] = [round(per[(p, c)][0] / 1000, 1) if (p, c) in per else None for p in periods]
        usd[nm] = [round(per[(p, c)][1], 1) if (p, c) in per else None for p in periods]
    world = [round(per[(p, 0)][0] / 1000, 1) if (p, 0) in per else None for p in periods]
    ex = comtrade('comtrade_vn_exports_hrc.csv') if os.path.exists(os.path.join(SRC, 'comtrade_vn_exports_hrc.csv')) else {}
    exports = [round(ex[(p, 0)][0] / 1000, 1) if (p, 0) in ex else None for p in periods]
    return {'periods': periods, 'origins': list(tonnes), 'tonnes': tonnes, 'usd': usd, 'world_tonnes': world, 'export_tonnes': exports,
            'source': ['UN Comtrade (Việt Nam báo cáo)'], 'scope': sorted(hrc_codes()),
            'method': 'Tổng các mã HS trong phạm vi HRC (hs_mapping.csv: 7208 dạng cuộn + 722530); khối lượng tịnh Comtrade (ước theo đơn vị số lượng), giá trị CIF USD.'}


def mirror():
    """Nước xuất khẩu báo cáo xuất HS 7208 (+7225) sang Việt Nam (WiData). Không ghép với số Việt Nam."""
    files = sorted(glob.glob(P('data', 'raw', 'wi', 'steel-hrc', '*.json')))
    if not files:
        return None
    S = {}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        for s in d['response']['data']:
            S[s['indicator_id']] = {x['date'][:7]: x['value'] for x in s['values'] if x.get('value') is not None}
    def comb(ids, mult):
        ks = sorted(set().union(*[S.get(i, {}).keys() for i in ids]))
        return [[k, round(sum(S[i][k] for i in ids if k in S.get(i, {})) * mult, 3)] for k in ks if all(k in S.get(i, {}) for i in ids if S.get(i))]
    out = {'tonnes': {'Nhật Bản': comb([1460500, 1462792], 1e-3), 'Hàn Quốc': comb([319640, 319843], 1), 'Ấn Độ': comb([313393], 1e-3)},
           'cn_usd_m': comb([841648, 841704], 1e-6),
           'method': 'Số do nước xuất khẩu báo cáo (WiData): Nhật, Hàn gồm HS 7208 + 7225; Ấn Độ chỉ HS 7208; Trung Quốc chỉ có giá trị USD (HS 7208 + 7225). HS 4 số gồm cả thép tấm, không tách được HRC dạng cuộn; giá FOB, thời điểm ghi khác số nhập khẩu của Việt Nam.'}
    return out


def main():
    px, prem = prices()
    out = {'schema': 1, 'built_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'hpg': hpg_quarters(), 'prices': px, 'premium': prem, 'events': events(), 'imports': imports(), 'mirror': mirror()}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Dựng bởi scripts/build_steel_hrc.py — không sửa tay. */\nwindow.STEEL_HRC = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    os.replace(tmp, OUT)
    print('hpg quarters', len(out['hpg']), out['hpg'][0]['q'], '..', out['hpg'][-1]['q'])
    print('prices', {k: (len(v), v[0]['d'] if v else '', v[-1]['d'] if v else '') for k, v in px.items()})
    print('premium', {k: len(v) for k, v in prem.items()}, 'events', len(out['events']), 'imports', bool(out['imports']))
    return 0


if __name__ == '__main__':
    sys.exit(main())
