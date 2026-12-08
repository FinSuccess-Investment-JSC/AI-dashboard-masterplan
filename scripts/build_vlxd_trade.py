#!/usr/bin/env python3
"""Dựng data/vlxd-trade.json và data/vlxd-trade.js (window.VLXD_TRADE) cho tab Kính & gạch, Nhựa đường (VLXD), 08/12/2026.

Đầu vào (không tải mạng; chạy scripts/fetch_vlxd_trade.py trước):
  data/raw/vlxd-trade/comtrade-vn.json      UN Comtrade, Việt Nam báo cáo (nhập M, xuất X), theo tháng và đối tác
  data/raw/vlxd-trade/comtrade-mirror.json  UN Comtrade, nước xuất khẩu báo cáo xuất sang VN (chuỗi RIÊNG)
  data/raw/vlxd-trade/nso-annual.json       Cổng XNK Cục Thống kê, theo năm, mã HS 6 số x nước (chỉ trị giá USD)
  data/raw/vlxd-trade/wi-customs-groups.json WiData/Hải quan: nhóm hàng rộng (thủy tinh, gốm sứ), triệu USD theo tháng
  data/raw/vlxd-trade/comtrade-refs.json    tên nước, đơn vị lượng

Quy tắc: không nội suy, không ffill; null kèm lý do (flags/coverage); tấn = kg/1000; đơn giá = tổng trị giá / tổng tấn (bình quân
gia quyền); YoY chỉ khi đủ cả hai kỳ; rolling 12 tháng chỉ khi đủ 12 tháng; không cộng World với từng nước, không cộng HS4 với HS6;
số mirror (partner exports) KHÔNG nối vào chuỗi Việt Nam nhập khẩu.

    python scripts/build_vlxd_trade.py
"""
import datetime as dt
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/vlxd-trade'
OUT_JSON = ROOT / 'data/vlxd-trade.json'
OUT_JS = ROOT / 'data/vlxd-trade.js'
START = '2019-01'
TOP_PARTNERS = 12
TOP_YEAR = 8

HS_META = {
    '271320': ('Nhựa đường (bitum dầu mỏ)', 'HS6', None, 'Asphalt / petroleum bitumen'),
    '7005': ('Kính nổi và kính mài/đánh bóng dạng tấm, chưa gia công', 'HS4', None, 'Float glass and surface ground/polished glass, in sheets'),
    '700510': ('Kính nổi có lớp hấp thụ/phản chiếu/chống phản xạ (không cốt thép)', 'HS6', '7005', 'Non-wired float glass with absorbent/reflecting layer'),
    '700521': ('Kính nổi nhuộm màu khối/mờ/mài bề mặt (không cốt thép)', 'HS6', '7005', 'Non-wired float glass, coloured/opacified/surface ground'),
    '700529': ('Kính nổi loại khác (không cốt thép, chủ yếu kính nổi trong)', 'HS6', '7005', 'Other non-wired float glass'),
    '700530': ('Kính có cốt thép', 'HS6', '7005', 'Wired glass'),
    '7003': ('Kính đúc/cán dạng tấm', 'HS4', None, 'Cast and rolled glass in sheets'),
    '7004': ('Kính kéo/thổi dạng tấm', 'HS4', None, 'Drawn and blown glass in sheets'),
    '7007': ('Kính an toàn (cường lực, dán nhiều lớp)', 'HS4', None, 'Safety glass (toughened, laminated)'),
    '7008': ('Kính hộp nhiều lớp (cách nhiệt)', 'HS4', None, 'Multiple-walled insulating units of glass'),
    '283620': ('Soda ash (natri cacbonat)', 'HS6', None, 'Disodium carbonate (soda ash)'),
    '6907': ('Gạch ốp lát gốm (HS4)', 'HS4', None, 'Ceramic flags, paving, hearth or wall tiles'),
    '6908': ('Gạch ốp lát gốm có tráng men (HS2017, không còn trong HS2022)', 'HS4', None, 'Glazed ceramic tiles (HS2017 only)'),
    '690721': ('Gạch ốp lát gốm, độ hút nước <= 0,5%', 'HS6', '6907', 'Ceramic tiles, water absorption <= 0.5%'),
    '690722': ('Gạch ốp lát gốm, độ hút nước 0,5%-10%', 'HS6', '6907', 'Ceramic tiles, water absorption 0.5%-10%'),
    '690723': ('Gạch ốp lát gốm, độ hút nước > 10%', 'HS6', '6907', 'Ceramic tiles, water absorption > 10%'),
    '690730': ('Gạch khảm mosaic gốm', 'HS6', '6907', 'Ceramic mosaic cubes and the like'),
    '690740': ('Gạch hoàn thiện (viền, phụ kiện) gốm', 'HS6', '6907', 'Ceramic finishing tiles'),
    '6904': ('Gạch xây dựng, gạch lát/khối chèn gốm', 'HS4', None, 'Ceramic building bricks, flooring blocks'),
    '6905': ('Ngói, ống khói, chi tiết kiến trúc bằng gốm', 'HS4', None, 'Roofing tiles, chimney pots and other ceramic constructional goods'),
    '6910': ('Sứ vệ sinh (bồn rửa, bệ xí, bồn tắm)', 'HS4', None, 'Ceramic sinks, baths and sanitary fixtures'),
}
FLOW_NAME = {'M': 'nhập khẩu', 'X': 'xuất khẩu'}
VN_NAMES = {  # tên nước hiển thị tiếng Việt cho các đối tác hay gặp (còn lại giữ tên Comtrade)
    'China': 'Trung Quốc', 'Rep. of Korea': 'Hàn Quốc', 'Singapore': 'Singapore', 'Thailand': 'Thái Lan', 'Malaysia': 'Malaysia', 'Indonesia': 'Indonesia',
    'India': 'Ấn Độ', 'Japan': 'Nhật Bản', 'USA': 'Mỹ', 'Other Asia, nes': 'Đài Loan (Other Asia nes)', 'Germany': 'Đức', 'Italy': 'Italia', 'Spain': 'Tây Ban Nha',
    'Saudi Arabia': 'Ả Rập Xê Út', 'Kuwait': 'Kuwait', 'United Arab Emirates': 'UAE', 'Australia': 'Úc', 'Cambodia': 'Campuchia', 'Philippines': 'Philippines',
    'Belgium': 'Bỉ', 'France': 'Pháp', 'Netherlands': 'Hà Lan', 'United Kingdom': 'Anh', 'Türkiye': 'Thổ Nhĩ Kỳ', 'Turkey': 'Thổ Nhĩ Kỳ', 'World': 'Thế giới',
    'China, Hong Kong SAR': 'Hồng Kông', 'Russian Federation': 'Nga', 'Brazil': 'Brazil', 'Canada': 'Canada', 'Lao People\'s Dem. Rep.': 'Lào', 'Myanmar': 'Myanmar',
    'Pakistan': 'Pakistan', 'Egypt': 'Ai Cập', 'Qatar': 'Qatar', 'Oman': 'Oman', 'Iran': 'Iran', 'Iraq': 'Iraq', 'Bahrain': 'Bahrain', 'Brunei Darussalam': 'Brunei',
    'Poland': 'Ba Lan', 'Switzerland': 'Thụy Sĩ', 'Czechia': 'Séc', 'Bangladesh': 'Bangladesh', 'Sri Lanka': 'Sri Lanka', 'Mexico': 'Mexico', 'New Zealand': 'New Zealand',
}


# ---------- tiện ích ----------
def mrange(a, b):
    y, m = int(a[:4]), int(a[5:7])
    out = []
    while f'{y}-{m:02d}' <= b:
        out.append(f'{y}-{m:02d}')
        m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def r(x, d=3):
    return None if x is None else round(x, d)


def pct(a, b):
    return None if a is None or b in (None, 0) else (a / b - 1) * 100


def yoy(arr):
    return [r(pct(arr[i], arr[i - 12]), 2) if i >= 12 else None for i in range(len(arr))]


def roll12(arr):
    out = []
    for i in range(len(arr)):
        w = arr[i - 11:i + 1] if i >= 11 else None
        out.append(sum(w) if w and all(v is not None for v in w) else None)
    return out


def div(a, b):
    return None if a is None or not b else a / b


def tier(c):
    return 'A' if c >= 100 else 'B' if c >= 95 else 'C' if c >= 80 else 'D'


def load(name):
    p = RAW / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else None


def pm(p):  # '201906' -> '2019-06'
    return f'{p[:4]}-{p[4:]}'


def coverage(months, vals, ref_end, tonnes=None, lag_note=None, auto=None):
    """vals: giá trị theo months (None = thiếu). expected tính từ START đến ref_end."""
    expected = mrange(START, ref_end)
    have = {m for m, v in zip(months, vals) if v is not None}
    avail = [m for m in expected if m in have]
    miss = [m for m in expected if m not in have]
    cov = round(len(avail) / len(expected) * 100, 1)
    end = max(have) if have else None
    start = min(have) if have else None
    span = mrange(start, end) if have else []
    span_miss = [m for m in span if m not in have]
    span_cov = round((len(span) - len(span_miss)) / len(span) * 100, 1) if span else 0
    out = {'start': start, 'end': end, 'expected': len(expected), 'available': len(avail), 'missing': miss, 'coverage_pct': cov, 'tier': tier(cov),
           'span_expected': len(span), 'span_missing': span_miss, 'span_coverage_pct': span_cov, 'span_tier': tier(span_cov) if span else 'D',
           'lag_months': None if not end else (int(ref_end[:4]) - int(end[:4])) * 12 + int(ref_end[5:7]) - int(end[5:7])}
    if tonnes is not None:
        th = {m for m, v in zip(months, tonnes) if v is not None}
        out['tonnes_available'] = len([m for m in expected if m in th])
        out['tonnes_missing'] = [m for m in expected if m in have and m not in th]
        out['tonnes_note'] = 'kg thiếu hoặc bằng 0 dù có trị giá: tấn/đơn giá để null'
    if auto is not None:
        out['auto_update'] = auto
    if lag_note:
        out['publication_lag'] = lag_note
    return out


def decompose(months, val, ton):
    """Phân rã chênh lệch kim ngạch YoY: V=(Q1-Q0)(P0+P1)/2, P=(P1-P0)(Q0+Q1)/2; V+P = V1-V0 chính xác."""
    def one(v0, q0, v1, q1):
        if None in (v0, q0, v1, q1) or q0 <= 0 or q1 <= 0:
            return None
        p0, p1 = v0 / q0, v1 / q1
        return {'d_value': v1 - v0, 'volume_effect': (q1 - q0) * (p0 + p1) / 2, 'price_effect': (p1 - p0) * (q0 + q1) / 2}
    mo = {'months': [], 'd_value_usd': [], 'volume_effect_usd': [], 'price_effect_usd': []}
    for i in range(12, len(months)):
        d = one(val[i - 12], ton[i - 12], val[i], ton[i])
        mo['months'].append(months[i])
        for k, kk in (('d_value', 'd_value_usd'), ('volume_effect', 'volume_effect_usd'), ('price_effect', 'price_effect_usd')):
            mo[kk].append(r(d[k], 0) if d else None)
    qs = {'quarters': [], 'd_value_usd': [], 'volume_effect_usd': [], 'price_effect_usd': []}
    n = len(months)
    for i in range(12 + 2, n, 3):  # i = tháng cuối của quý (chỉ số), quý bắt đầu ở tháng 1/4/7/10
        if int(months[i][5:7]) % 3 != 0:
            continue
        cur, prev = range(i - 2, i + 1), range(i - 14, i - 11)
        vs = [val[j] for j in cur] + [val[j] for j in prev]
        ts = [ton[j] for j in cur] + [ton[j] for j in prev]
        if any(x is None for x in vs + ts):
            d = None
        else:
            d = one(sum(val[j] for j in prev), sum(ton[j] for j in prev), sum(val[j] for j in cur), sum(ton[j] for j in cur))
        qs['quarters'].append(f'{months[i][:4]}-Q{int(months[i][5:7]) // 3}')
        for k, kk in (('d_value', 'd_value_usd'), ('volume_effect', 'volume_effect_usd'), ('price_effect', 'price_effect_usd')):
            qs[kk].append(r(d[k], 0) if d else None)
    return {'monthly': mo, 'quarterly': qs, 'method': 'tấn = net_kg/1000; P = trị giá / tấn; YoY so cùng kỳ năm trước; chỉ tính khi cả hai kỳ đủ trị giá và tấn > 0'}


def build_chain(months, cell, partners_cells, names, refs, ref_end, auto, lag_note):
    """cell: {month: row} của World; partners_cells: {partner: {month: row}}. row = (value, kg, qty, qtyUnit, cls, isRep, isAgg, qtyEst, wgtEst)."""
    val = [cell[m][0] if m in cell and cell[m][0] is not None else None for m in months]
    kg_raw = [cell[m][1] if m in cell else None for m in months]
    flags = {}
    kg = []
    for m, v, k in zip(months, val, kg_raw):
        if m not in cell:
            kg.append(None)
        elif k is None:
            kg.append(None)
            flags[m] = 'netwgt_null'
        elif k <= 0:
            kg.append(None)
            flags[m] = 'netwgt_zero' if v else 'zero_trade'
        else:
            kg.append(k)
    ton = [r(k / 1000, 3) if k is not None else None for k in kg]
    withk = [m for m, k in zip(months, kg) if k is not None]
    est_share = (sum(1 for m in withk if cell[m][8]) / len(withk)) if withk else 0
    estimated = est_share >= 0.9  # UN ước tính khối lượng (netWgt) từ trị giá: đơn giá gần như hằng số trong năm, không phải số thực
    up = [r(v / (k / 1000), 2) if v is not None and k is not None and not estimated else None for v, k in zip(val, kg)]
    qty = [cell[m][2] if m in cell else None for m in months]
    units = [cell[m][3] for m in months if m in cell and cell[m][3] is not None]
    unit = max(set(units), key=units.count) if units else None
    qty_ok = [q if (q is not None and q > 0 and m in cell and cell[m][3] == unit) else None for m, q in zip(months, qty)]
    ab = refs['qty_units'].get(str(unit), {}).get('abbr') if unit is not None else None
    r12v, r12t = roll12(val), roll12(ton)
    s = {
        'months': months,
        'value_usd': [r(v, 0) for v in val], 'net_kg': [r(k, 0) for k in kg], 'tonnes': ton, 'unit_price': up,
        'qty': [r(q, 0) for q in qty_ok], 'qty_unit': ab, 'unit_price_qty': [r(v / q, 3) if v is not None and q and not estimated else None for v, q in zip(val, qty_ok)],
        'tonnes_quality': 'un_estimated' if estimated else 'reported',
        'tonnes_quality_note': ('Khối lượng/lượng Comtrade của Việt Nam do UN ước tính (is_net_wgt_estimated=true ở ' + str(round(est_share * 100)) + '% tháng), suy ra từ trị giá với đơn giá gần hằng số trong năm: '
                                'CHỈ tham khảo, không dùng làm số thực; đơn giá, YoY đơn giá, phân rã khối lượng/giá đã bị loại (null).') if estimated else 'khối lượng do nước báo cáo cung cấp',
        'yoy': {'value_usd': yoy(val), 'tonnes': yoy(ton), 'unit_price': yoy(up)},
        'r12': {'value_usd': [r(x, 0) for x in r12v], 'tonnes': [r(x, 1) for x in r12t], 'unit_price': [r(div(a, b), 2) if a is not None and b and not estimated else None for a, b in zip(r12v, r12t)]},
        'flags': flags,
        'net_kg_estimated_months': sum(1 for m in months if m in cell and cell[m][8] and m not in flags),
    }
    # đối tác: không cộng với World; vắng dòng ở tháng World có số = Comtrade không ghi dòng (coi là 0)
    tot_by = {}
    for pc, pcell in partners_cells.items():
        t = sum((pcell[m][1] or 0) / 1000 for m in pcell if m in cell and (pcell[m][1] or 0) > 0)
        v = sum((pcell[m][0] or 0) for m in pcell if m in cell)
        tot_by[pc] = (t, v)
    has_t = any(t > 0 for t, _ in tot_by.values()) and not estimated
    order = sorted(tot_by, key=lambda p: -(tot_by[p][0] if has_t else tot_by[p][1]))
    parts = {}
    for pc in order[:TOP_PARTNERS]:
        pcell = partners_cells[pc]
        tv, vv = [], []
        for m in months:
            if m not in cell:
                tv.append(None); vv.append(None)
                continue
            row = pcell.get(m)
            if row is None:
                tv.append(0.0); vv.append(0.0)
            else:
                tv.append(r(row[1] / 1000, 3) if row[1] and row[1] > 0 else None)
                vv.append(r(row[0], 0) if row[0] is not None else None)
        parts[str(pc)] = {'name': names(pc), 'tonnes': tv, 'value_usd': vv}
    s['partners'] = parts
    s['partners_note'] = 'Top ' + str(TOP_PARTNERS) + ' theo ' + ('khối lượng' if has_t else 'trị giá') + ' cộng dồn; 0 = Comtrade không ghi dòng cho tháng World có số; null = có dòng nhưng thiếu kg'
    oth_t, oth_v = [], []
    for i, m in enumerate(months):
        if m not in cell:
            oth_t.append(None); oth_v.append(None); continue
        st = sum(p['tonnes'][i] or 0 for p in parts.values())
        sv = sum(p['value_usd'][i] or 0 for p in parts.values())
        okp = all(p['tonnes'][i] is not None for p in parts.values()) if parts else True
        oth_t.append(r(ton[i] - st, 3) if ton[i] is not None and okp and ton[i] - st >= -0.001 else None)
        oth_v.append(r(val[i] - sv, 0) if val[i] is not None and val[i] - sv >= -1 else None)
    s['other_tonnes'] = oth_t
    s['other_value_usd'] = oth_v
    # top theo năm (trên TẤT CẢ đối tác)
    top = {}
    for y in sorted({m[:4] for m in months}):
        ym = [m for m in months if m[:4] == y and m in cell]
        if not ym:
            continue
        wt = sum((cell[m][1] or 0) / 1000 for m in ym if (cell[m][1] or 0) > 0)
        wv = sum((cell[m][0] or 0) for m in ym)
        rows = []
        for pc, pcell in partners_cells.items():
            t = sum((pcell[m][1] or 0) / 1000 for m in ym if m in pcell and (pcell[m][1] or 0) > 0)
            v = sum((pcell[m][0] or 0) for m in ym if m in pcell)
            if t > 0 or v > 0:
                rows.append({'code': str(pc), 'name': names(pc), 'tonnes': r(t, 1), 'value_usd': r(v, 0),
                             'share_tonnes_pct': r(t / wt * 100, 1) if wt else None, 'share_value_pct': r(v / wv * 100, 1) if wv else None})
        rows.sort(key=lambda x: -(x['tonnes'] or 0) if (wt and not estimated) else -(x['value_usd'] or 0))
        top[y] = {'ranking_basis': 'tonnes' if (wt and not estimated) else 'value_usd', 'months_with_data': len(ym), 'complete_year': len(ym) == 12, 'world_tonnes': r(wt, 1), 'world_value_usd': r(wv, 0), 'top': rows[:TOP_YEAR]}
    s['top_partners_by_year'] = top
    # năm
    ann = {'years': [], 'months_with_data': [], 'complete': [], 'value_usd': [], 'tonnes': [], 'unit_price': []}
    for y in sorted({m[:4] for m in months}):
        idx = [i for i, m in enumerate(months) if m[:4] == y]
        full = all(val[i] is not None for i in idx) and len(idx) == 12
        tfull = all(ton[i] is not None for i in idx) and len(idx) == 12
        ann['years'].append(y)
        ann['months_with_data'].append(sum(1 for i in idx if val[i] is not None))
        ann['complete'].append(full)
        sv = sum(val[i] for i in idx) if full else None
        stn = sum(ton[i] for i in idx) if tfull else None
        ann['value_usd'].append(r(sv, 0)); ann['tonnes'].append(r(stn, 1)); ann['unit_price'].append(r(div(sv, stn), 2) if sv is not None and stn else None)
    s['annual'] = ann
    cov = coverage(months, val, ref_end, tonnes=ton, lag_note=lag_note, auto=auto)
    return s, cov, val, ton


def main():
    vn, mir, nso, wi, refs = load('comtrade-vn.json'), load('comtrade-mirror.json'), load('nso-annual.json'), load('wi-customs-groups.json'), load('comtrade-refs.json')
    if not (vn and refs):
        sys.exit('thiếu data/raw/vlxd-trade/comtrade-vn.json hoặc comtrade-refs.json: chạy scripts/fetch_vlxd_trade.py trước')
    wi_end = max(max(s['months']) for s in wi['series'].values()) if wi else '2026-11'
    ref_end = wi_end  # kỳ mới nhất Hải quan đã công bố (WiData cập nhật cùng nhịp Hải quan)
    P = refs['partners']
    names = lambda c: VN_NAMES.get(P.get(str(c), {}).get('name', str(c)), P.get(str(c), {}).get('name', str(c)))  # noqa: E731
    ename = lambda c: P.get(str(c), {}).get('name', str(c))  # noqa: E731

    # ---- Việt Nam báo cáo ----
    D = defaultdict(lambda: defaultdict(dict))  # (flow,cmd) -> partner -> month -> row
    vn_months = sorted(pm(p) for p in vn['rows']['vn'])
    for p, rows in vn['rows']['vn'].items():
        for rep, flow, cmd, partner, value, kg, qty, qu, cls, isr, isa, qe, we in rows:
            D[(flow, cmd)][partner].setdefault(pm(p), (value, kg, qty, qu, cls, isr, isa, qe, we))
    last_vn = max(vn_months)
    months = mrange(START, last_vn)
    series, cov_all, decomp = {}, {}, {}
    for hs in HS_META:
        for flow in ('M', 'X'):
            cells = D.get((flow, hs))
            if not cells or 0 not in cells:
                continue
            s, cov, val, ton = build_chain(months, cells[0], {p: c for p, c in cells.items() if p != 0}, names, refs, ref_end,
                                           auto=True, lag_note='Việt Nam gửi Comtrade rất chậm: số tháng chỉ đến ' + last_vn + ' (chưa có từ 2024-01); mỗi lần chạy fetch thăm dò tháng kế tiếp')
            s['source'] = 'UN Comtrade (preview API công khai), Việt Nam báo cáo, partner World và từng nước'
            s['status'] = 'thực tế (số công bố)'
            s['hs'] = hs
            s['flow'] = flow
            s['classification'] = sorted({cells[0][m][4] for m in cells[0]})
            series.setdefault(hs, {})[flow] = s
            cov_all[f'comtrade_vn:{hs}:{flow}'] = cov
            decomp.setdefault(hs, {})[flow] = decompose(months, val, ton) if s['tonnes_quality'] == 'reported' else {
                'withheld_reason': 'khối lượng Comtrade của Việt Nam là số UN ước tính từ trị giá, phân rã khối lượng/giá sẽ sai; dùng nguồn mirror (khối lượng thực) hoặc chờ số Hải quan'}

    # ---- Mirror (nước xuất khẩu báo cáo xuất sang VN) ----
    mirror = {}
    if mir:
        mm = defaultdict(lambda: defaultdict(dict))  # (cmd) -> reporter -> month -> row
        mir_months = sorted(pm(p) for p in mir['rows']['all'])
        for p, rows in mir['rows']['all'].items():
            for rep, flow, cmd, partner, value, kg, qty, qu, cls, isr, isa, qe, we in rows:
                if partner == 704 and flow == 'X':
                    mm[cmd][rep].setdefault(pm(p), (value, kg, qty, qu, cls, isr, isa, qe, we))
        mmonths = mrange(START, max(mir_months)) if mir_months else []
        for hs in HS_META:
            if hs not in mm:
                continue
            reps = {}
            for rep, cell in mm[hs].items():
                val = [cell[m][0] if m in cell else None for m in mmonths]
                kg = [cell[m][1] if m in cell and cell[m][1] and cell[m][1] > 0 and not cell[m][8] else None for m in mmonths]
                ton = [r(k / 1000, 3) if k else None for k in kg]
                up = [r(v / (k / 1000), 2) if v is not None and k else None for v, k in zip(val, kg)]
                cov = coverage(mmonths, val, ref_end, tonnes=ton, auto=True, lag_note='nước xuất khẩu báo cáo Comtrade với độ trễ riêng; cuối chuỗi = ' + (max([m for m, v in zip(mmonths, val) if v is not None] or ['n/a'])))
                reps[str(rep)] = {'name': names(rep), 'months': mmonths, 'value_usd': [r(v, 0) for v in val], 'net_kg': [r(k, 0) for k in kg], 'tonnes': ton, 'unit_price': up,
                                  'qty_unit': refs['qty_units'].get(str(max((cell[m][3] for m in cell), key=lambda u: sum(1 for x in cell.values() if x[3] == u))), {}).get('abbr'),
                                  'latest_month': cov['end'], 'flags': {m: ('netwgt_estimated_excluded' if (cell[m][1] and cell[m][1] > 0 and cell[m][8]) else 'netwgt_zero' if cell[m][1] == 0 else 'netwgt_null') for m in cell if not cell[m][1] or cell[m][1] <= 0 or cell[m][8]}}
                cov_all[f'mirror:{rep}:{hs}'] = cov
            mirror[hs] = {'reporters': reps, 'flow': 'X (nước báo cáo xuất sang Việt Nam, FOB)',
                          'note': 'Chuỗi RIÊNG, không nối vào chuỗi nhập khẩu Việt Nam; không cộng các nước với nhau để thay tổng nhập khẩu; thiếu nước (Đài Loan không là reporter Comtrade) → thấp hơn tổng thực.'}
        # bao phủ mirror so với số VN ở kỳ chồng
        for hs, mrr in mirror.items():
            vns = series.get(hs, {}).get('M')
            if not vns:
                continue
            cells = D[('M', hs)]
            ov = {}
            tot_by_year = defaultdict(lambda: [0.0, 0.0, 0.0, 0.0, 0])  # [mirror_all_t, vn_world_t, mirror_all_v, vn_world_v, n]
            for rep, ser in mrr['reporters'].items():
                rep_i = int(rep)
                byy = defaultdict(lambda: [0.0, 0.0, 0.0, 0.0, 0])
                for i, m in enumerate(ser['months']):
                    if m > last_vn:
                        continue
                    pc = cells.get(rep_i, {}).get(m)
                    if m not in cells[0]:
                        continue
                    mt, mv = ser['tonnes'][i], ser['value_usd'][i]
                    vt = (pc[1] / 1000 if pc and pc[1] and pc[1] > 0 else None) if pc else 0.0
                    vv = pc[0] if pc else 0.0
                    if mv is None or vt is None or mt is None:
                        continue  # chỉ so tháng cả hai bên đều có tấn và trị giá
                    a = byy[m[:4]]
                    a[0] += mt; a[1] += vt; a[2] += mv; a[3] += (vv or 0); a[4] += 1
                ov[rep] = {'by_year': {y: {'months_compared': a[4], 'mirror_tonnes': r(a[0], 1), 'vn_reported_tonnes': r(a[1], 1),
                                           'tonnes_ratio_pct': r(a[0] / a[1] * 100, 1) if a[1] else None,
                                           'value_ratio_pct': r(a[2] / a[3] * 100, 1) if a[3] else None} for y, a in sorted(byy.items())},
                           'note': 'Việt Nam báo cáo nhập từ nước này (CIF) so với nước đó báo cáo xuất sang VN (FOB); tấn VN là số UN ước tính nên ưu tiên value_ratio_pct; tỷ lệ >100% hoặc <100% do chênh nước xuất xứ/trung chuyển, thời điểm, CIF/FOB'}
            # tổng mirror (chỉ các nước có số >= 90% tháng của 2019-2023) so với VN World; so theo TRỊ GIÁ vì tấn của VN là số UN ước tính
            vn_world = series[hs]['M']
            core = [rep for rep, ser in mrr['reporters'].items()
                    if sum(1 for i, m in enumerate(ser['months']) if m <= last_vn and ser['value_usd'][i] is not None) >= 0.9 * len(mrange(START, last_vn))]
            yrs = defaultdict(lambda: [0.0, 0.0, 0])
            for i, m in enumerate(vn_world['months']):
                if vn_world['value_usd'][i] is None or not core:
                    continue
                vals = []
                for rep in core:
                    ser = mrr['reporters'][rep]
                    j = ser['months'].index(m) if m in ser['months'] else None
                    vals.append(ser['value_usd'][j] if j is not None else None)
                if any(v is None for v in vals):
                    continue  # chỉ tháng mọi nước lõi đều có số
                a = yrs[m[:4]]
                a[0] += sum(vals); a[1] += vn_world['value_usd'][i]; a[2] += 1
            mrr['coverage_vs_vn_world'] = {'core_reporters': {rep: mrr['reporters'][rep]['name'] for rep in core},
                                           'by_year': {y: {'months_compared': a[2], 'mirror_value_usd': r(a[0], 0), 'vn_world_value_usd': r(a[1], 0), 'value_ratio_pct': r(a[0] / a[1] * 100, 1) if a[1] else None}
                                                       for y, a in sorted(yrs.items())}}
            ratios = [x['value_ratio_pct'] for x in mrr['coverage_vs_vn_world']['by_year'].values() if x['value_ratio_pct'] is not None]
            mrr['usable_as_proxy'] = bool(ratios) and all(25 <= x <= 200 for x in ratios)
            mrr['proxy_caution'] = None if mrr['usable_as_proxy'] else ('Tỷ lệ bao phủ trị giá so với số Việt Nam báo cáo nằm ngoài 25%-200% (' + (', '.join(f'{x:g}%' for x in ratios) or 'không có kỳ chồng đủ nước') +
                                                                          '): khác biệt phân loại HS/nước xuất xứ giữa hai phía hoặc thiếu nước xuất khẩu; chỉ xem xu hướng của từng nước, KHÔNG dùng làm quy mô nhập khẩu của Việt Nam')
            mrr['coverage_vs_vn_world_note'] = 'Tổng trị giá (FOB) các nước lõi (có số >= 90% tháng 2019-2023) báo cáo xuất sang VN / trị giá World (CIF) Việt Nam báo cáo nhập cùng tháng; <100% vì chưa đủ nước xuất khẩu và CIF>FOB'
            mrr['overlap_by_reporter'] = ov
            ratios = [x['value_ratio_pct'] for x in mrr['coverage_vs_vn_world']['by_year'].values() if x['value_ratio_pct'] is not None]
            mrr['usable_as_proxy'] = bool(ratios) and all(25 <= x <= 200 for x in ratios)
            mrr['proxy_caution'] = None if mrr['usable_as_proxy'] else ('Tỷ lệ bao phủ trị giá so với số Việt Nam báo cáo nằm ngoài 25%-200% (' + (', '.join(f'{x:g}%' for x in ratios) or 'không có kỳ chồng đủ nước') +
                                                                          '): khác biệt phân loại HS/nước xuất xứ giữa hai phía hoặc thiếu nước xuất khẩu; chỉ xem xu hướng của từng nước, KHÔNG dùng làm quy mô nhập khẩu của Việt Nam')
            mrr['coverage_vs_vn_world_note'] = 'Tổng tấn các nước mirror có đủ số trong tháng / tổng World Việt Nam báo cáo cùng tháng; thấp hơn 100% vì chưa đủ nước xuất khẩu'

    # ---- NSO theo năm ----
    nso_out = {}
    if nso:
        for flow in ('M', 'X'):
            by = defaultdict(lambda: defaultdict(dict))  # hs6 -> country -> year -> value
            for name, hs6, unit, vals in nso['rows'][flow]:
                for y, (q, v) in vals.items():
                    if v is not None:
                        by[hs6][name][y] = by[hs6][name].get(y, 0) + v
            for hs6, cs in by.items():
                years = nso['years']
                tot = [r(sum(c.get(str(y), 0) for c in cs.values()), 0) for y in years]
                top = sorted(cs.items(), key=lambda kv: -(kv[1].get(str(years[-1]), 0)))[:10]
                nso_out.setdefault(hs6, {})[flow] = {'years': years, 'value_usd': tot, 'yoy_pct': [None] + [r(pct(tot[i], tot[i - 1]), 1) for i in range(1, len(tot))],
                                                     'by_country': [{'name': n, 'value_usd': [r(c.get(str(y)), 0) for y in years]} for n, c in top],
                                                     'status': 'thực tế (số công bố theo năm); cột lượng của cổng để trống → không có tấn/đơn giá'}
        # hs4 = tổng các hs6 cùng tiền tố (chỉ trong NSO)
        for hs4 in ('7005', '7003', '7004', '7007', '7008', '6907', '6904', '6905', '6910'):
            for flow in ('M', 'X'):
                parts = [h for h in nso_out if h.startswith(hs4) and flow in nso_out[h]]
                if parts:
                    years = nso['years']
                    nso_out.setdefault(hs4, {})[flow] = {'years': years, 'value_usd': (lambda t: t)([r(sum(nso_out[h][flow]['value_usd'][i] or 0 for h in parts), 0) for i in range(len(years))]),
                                                         'built_from': sorted(parts), 'status': 'tổng các HS6 của cổng NSO (không cộng với số Comtrade)'}
        # đối chiếu NSO với Comtrade VN báo cáo (World)
        chk = {}
        for hs, fl in series.items():
            for flow, s in fl.items():
                if hs in nso_out and flow in nso_out[hs]:
                    n = nso_out[hs][flow]
                    comp = {}
                    for y, v in zip(n['years'], n['value_usd']):
                        a = s['annual']
                        if str(y) in a['years'] and a['complete'][a['years'].index(str(y))] and v:
                            c = a['value_usd'][a['years'].index(str(y))]
                            comp[str(y)] = {'nso_usd': v, 'comtrade_vn_usd': c, 'ratio_nso_over_comtrade_pct': r(v / c * 100, 1) if c else None}
                    if comp:
                        chk.setdefault(hs, {})[flow] = comp
        nso_check = chk
        for hs, fl in nso_out.items():
            for flow, n in fl.items():
                vals = {str(y): v for y, v in zip(n['years'], n['value_usd'])}
                cov_all[f'nso_annual:{hs}:{flow}'] = {'start': str(n['years'][0]), 'end': str(n['years'][-1]), 'frequency': 'năm', 'years_available': len([v for v in n['value_usd'] if v]),
                                                      'note': 'Chỉ theo năm; không có số tháng; mới nhất năm ' + str(n['years'][-1]), 'auto_update': True}
    else:
        nso_check = {}

    # ---- WiData nhóm hàng rộng (chỉ USD) ----
    broad = {}
    if wi:
        for k, s in wi['series'].items():
            ms = mrange(START, max(s['months']))
            mp = dict(zip(s['months'], s['value_musd']))
            val = [mp.get(m) for m in ms]
            v_usd = [r(v * 1e6, 0) if v is not None else None for v in val]
            r12 = roll12(val)
            broad[k] = {'name': s['name'], 'flow': s['flow'], 'table_id': s['table_id'], 'months': ms, 'value_usd': v_usd, 'yoy_value': yoy(val),
                        'r12_value_usd': [r(x * 1e6, 0) if x is not None else None for x in r12],
                        'source': 'WiData (WiMCP) macro bảng ' + str(s['table_id']) + ', nguồn Tổng cục Hải quan', 'status': 'thực tế (số công bố)',
                        'scope': wi['scope']}
            cov_all[f'wi_customs_group:{k}'] = coverage(ms, val, ref_end, lag_note='Hải quan công bố sơ bộ ~ngày 4-15 tháng sau; WiData cập nhật theo', auto=True)

    sources = [
        {'id': 'comtrade_vn', 'name': 'UN Comtrade (Việt Nam báo cáo)', 'url': 'https://comtradeapi.un.org/public/v1/preview/C/M/HS', 'access': 'API preview công khai, không cần khóa (1 kỳ/lần, tối đa 500 dòng)',
         'granularity': 'tháng, HS 6 số, từng nước đối tác, có kg', 'coverage': f'{START} → {last_vn}; chưa có từ 2024-01', 'lag': 'rất lớn (~36 tháng so với Hải quan)', 'auto_update': True,
         'caveat': 'Khối lượng (netWgt) và lượng là số ước tính của UN cho dòng World (is_aggregate=true); 6907/6908 theo HS2017 vs HS2022 không đồng nhất hoàn toàn'},
        {'id': 'comtrade_mirror', 'name': 'UN Comtrade mirror (nước xuất khẩu báo cáo xuất sang Việt Nam)', 'url': 'https://comtradeapi.un.org/public/v1/preview/C/M/HS',
         'access': 'API preview, reporter 702,764,156,410,458,360,699,392,490; partner 704; flow X', 'granularity': 'tháng, HS 6 số, có kg', 'coverage': 'xem coverage.mirror:*', 'auto_update': True,
         'caveat': 'Đài Loan không là reporter Comtrade; mirror chỉ phản ánh phía xuất khẩu của các nước có báo cáo, KHÔNG phải tổng nhập khẩu của Việt Nam, giá FOB'},
        {'id': 'nso_annual', 'name': 'Cổng XNK Cục Thống kê (xnkhh.nso.gov.vn)', 'url': 'https://xnkhh.nso.gov.vn/', 'access': 'Form web ASP.NET (không có API/tải file); fetch_vlxd_trade.py POST bằng curl',
         'granularity': 'NĂM, HS 6 số x nước, chỉ trị giá USD (cột lượng trống)', 'coverage': '2019-2024', 'lag': 'năm 2024 có, 2025 chưa', 'auto_update': True},
        {'id': 'customs_pdf', 'name': 'Cục Hải quan - biểu 2N/2X, 5N/5X', 'url': 'https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294', 'access': 'PDF công khai theo tháng',
         'granularity': 'tháng, nhóm hàng chủ yếu (không có HS 6 số); có "Thủy tinh và sản phẩm thủy tinh" (2N, chỉ trị giá), "Sản phẩm gốm, sứ" (2X), "Clanhke và xi măng" (2X); KHÔNG có nhựa đường, soda, gạch ốp lát',
         'coverage': '2019-01 → ' + ref_end, 'auto_update': True, 'note': 'Đã được scripts/fetch_customs.py dùng; chưa thêm khóa glass/ceramic vào SPEC của fetch_customs.py (dùng bản WiData tương đương, cùng số)'},
        {'id': 'wi_customs_groups', 'name': 'WiData macro (bảng 63, 86, 64) = số Hải quan', 'url': 'https://widata.vn/', 'access': 'wi_data_macro get_values (MCP)',
         'indicator_ids': {'92792': 'NK thủy tinh và sản phẩm', '83534': 'XK thủy tinh và sản phẩm', '83533': 'XK sản phẩm gốm, sứ', '97250': 'NK thủy tinh từ Trung Quốc', '96615': 'NK thủy tinh từ Indonesia', '95642': 'NK thủy tinh từ Malaysia',
                           '97297': 'NK thủy tinh từ Hàn Quốc (có trên WiData, chưa lấy)', '98198': 'NK thủy tinh từ Đài Loan (có trên WiData, chưa lấy)'},
         'granularity': 'tháng, nhóm hàng rộng, CHỈ trị giá triệu USD (không có khối lượng, giá bình quân)', 'coverage': '2019-01 → ' + ref_end,
         'auto_update': False, 'note': 'Lấy qua MCP trong phiên có Claude (chưa có script tự động chạy được trong cron); số đã đối chiếu khớp data/glass-tile-data.json (nhánh kinh-gach-tab05)'},
        {'id': 'no_monthly_hs_2024plus', 'name': 'Kết luận khảo sát 2024+', 'note': 'Không tìm được nguồn công khai tự động nào cho nhập khẩu nhựa đường, kính nổi, gạch ốp lát, soda theo THÁNG, HS 6 số, có khối lượng, từ 2024-01. Customs.gov.vn chỉ có nhóm hàng chủ yếu; NSO chỉ theo năm và chỉ trị giá; Comtrade không có Việt Nam từ 2024. Lựa chọn khả dĩ: mirror (đối tác báo cáo) để theo dõi xu hướng, nhóm hàng rộng WiData (chỉ USD).'},
    ]
    mir_end = {hs: max((v['latest_month'] for v in m['reporters'].values() if v['latest_month']), default=None) for hs, m in mirror.items()}
    out = {
        'schema': 1, 'generated': dt.date.today().isoformat(), 'reference_end': ref_end, 'comtrade_vn_end': last_vn,
        'units': {'value_usd': 'USD (nhập CIF, xuất FOB)', 'net_kg': 'kg', 'tonnes': 'tấn = net_kg/1000', 'unit_price': 'USD/tấn = trị giá / tấn (bình quân gia quyền)'},
        'hs': {h: {'name_vi': m[0], 'name_en': m[3], 'level': m[1], 'parent': m[2]} for h, m in HS_META.items()},
        'series': series, 'decomposition': decomp, 'mirror': mirror, 'mirror_latest_month': mir_end, 'nso_annual': nso_out, 'nso_vs_comtrade_check': nso_check,
        'broad_groups': broad,
        'vnd_conversion': {'available': False, 'reason': 'Repo chưa có tỷ giá USD/VND bình quân tháng 2019-2023 (data/raw/public/sbv-monthly.json chỉ từ 2025; macro_fx_daily.json chỉ 2026); không quy đổi để tránh dùng sai tỷ giá'},
        'coverage': cov_all, 'sources': sources,
        'rules': ['Không nội suy, không ffill; null có lý do trong flags/coverage', 'Không cộng World với từng nước; không cộng HS4 với HS6', 'Mirror là chuỗi riêng, không thay số nhập khẩu VN, không lấp tháng thiếu',
                  'tonnes = net_kg/1000; unit_price = value_usd / tonnes', 'yoy/r12/decomposition chỉ tính khi đủ kỳ'],
    }
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    OUT_JS.write_text('window.VLXD_TRADE = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('ok', OUT_JSON.stat().st_size // 1024, 'KB; VN end', last_vn, '; series', sum(len(v) for v in series.values()), '; mirror hs', len(mirror))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
