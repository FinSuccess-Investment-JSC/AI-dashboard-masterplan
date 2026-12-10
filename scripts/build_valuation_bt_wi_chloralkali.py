#!/usr/bin/env python3
"""Dựng data/valuation-backtest/input/chloralkali_wi.json (nguồn đối chiếu WiData cho ngành Xút - Clo).

Wi không có ngành riêng cho xút-clo: dùng ngành cấp 5 "Hoá chất cơ bản" (sector_id 596, industry_l5_id 91; 7 mã niêm yết
CSV DGC HMD HPH HVT PAT SVG, trong đó HVT là mã xút-clo thuần, CSV có xút-clo/hoá chất cơ bản, DGC chủ yếu phốt pho/hoá chất).
Cấu trúc theo scripts/build_valuation_bt_wi.py (Điện) nhưng đọc nguyên văn kết quả WiMCP đã lưu ở
data/raw/wi/chloralkali/*.json (mỗi file: {tool, input, response}); không chép tay số nào. VN-Index lấy hoàn toàn từ Wi
index_eod 235211 (2014 -> nay), không ghép nguồn khác.

    python scripts/build_valuation_bt_wi_chloralkali.py [--pit]
"""
import bisect
import datetime as dt
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'chloralkali'
OUT = ROOT / 'data' / 'valuation-backtest' / 'input' / 'chloralkali_wi.json'
VNDIRECT = ROOT / 'data' / 'valuation-backtest' / 'input' / 'chloralkali.json'
SECTOR = '596'
VNI_ID = '235211'
PIT_LAG_DAYS = 45
MEMBERS = ['CSV', 'DGC', 'HMD', 'HPH', 'HVT', 'PAT', 'SVG']


def rows_of(resp):
    if isinstance(resp, str):
        return None  # câu báo lỗi / trỏ file: bỏ, phải gọi lại theo khoảng nhỏ hơn
    data = resp.get('data') if isinstance(resp, dict) else resp
    if isinstance(data, dict) and 'cot' in data:
        if '_truncated' in (resp.get('meta') or {}):
            return None
        return [dict(zip(data['cot'], r)) for r in data['dong']]
    return None


def load():
    blocks = {'ratio': {}, 'price': {}, 'vni': {}}
    used = {'ratio': [], 'price': [], 'vni': []}
    for f in sorted(RAW.glob('*.json')):
        try:
            cap = json.loads(f.read_text(encoding='utf-8'))
        except ValueError:
            continue
        inp = cap.get('input') or {}
        ep, flt = inp.get('endpoint_name'), str(inp.get('filters', ''))
        if ep == 'sector_ratio_daily' and '"%s"' % SECTOR in flt:
            blk = 'ratio'
        elif ep == 'sector_price_daily' and '"%s"' % SECTOR in flt:
            blk = 'price'
        elif ep == 'index_eod' and '"%s"' % VNI_ID in flt:
            blk = 'vni'
        else:
            continue
        rows = rows_of(cap.get('response'))
        if not rows:
            continue
        used[blk].append(f.name)
        for r in rows:
            blocks[blk][r.get('trading_date') or r.get('date')] = r
    return blocks['ratio'], blocks['price'], blocks['vni'], used


def num(x):
    return x if isinstance(x, (int, float)) and math.isfinite(x) else None


def pit_steps(ratio):
    steps, prev = [], None
    for d in sorted(ratio):
        p = ratio[d].get('profit')
        if p is not None and prev is not None and abs(p - prev) / max(abs(prev), 1) > 0.02:
            steps.append((d, prev, p))
        if p is not None:
            prev = p
    out = []
    for d, a, b in steps:
        dd = dt.date.fromisoformat(d)
        cands = [dt.date(dd.year - 1, 12, 31), dt.date(dd.year, 3, 31), dt.date(dd.year, 6, 30), dt.date(dd.year, 9, 30), dt.date(dd.year, 12, 31)]
        near = min(cands, key=lambda x: abs((dd - x).days))
        out.append((d, (dd - near).days, (b - a) / abs(a)))
    return out


def corr(a, b):
    n = len(a)
    if n < 6:
        return None
    ma, mb = sum(a) / n, sum(b) / n
    sa = math.sqrt(sum((x - ma) ** 2 for x in a)); sb = math.sqrt(sum((x - mb) ** 2 for x in b))
    return round(sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb), 3) if sa and sb else None


def build():
    ratio, price, vni_wi, used = load()
    dates = sorted(set(price) & set(ratio))
    if not dates:
        raise SystemExit('Chưa đủ dữ liệu trong ' + str(RAW))
    missing_price = sorted(set(ratio) - set(price)); missing_ratio = sorted(set(price) - set(ratio))
    close = [price[d]['close'] for d in dates]
    px = [round(c / close[0] * 100, 4) for c in close]
    vlv = [num(vni_wi.get(d, {}).get('value')) for d in dates]
    first = next(v for v in vlv if v is not None)
    vni = [None if v is None else round(v / first * 100, 4) for v in vlv]
    mcap = [round(ratio[d]['market_cap'] / 1e9, 1) for d in dates]

    last = {}
    for d in dates:
        last[d[:7]] = d
    md = [last[k] for k in sorted(last)]
    rd = sorted(ratio)

    def lagged(d):
        cut = (dt.date.fromisoformat(d) - dt.timedelta(days=PIT_LAG_DAYS)).isoformat()
        i = bisect.bisect_right(rd, cut) - 1
        return ratio[rd[i]] if i >= 0 else None

    pe, pb, ey, roe = [], [], [], []
    for d in md:
        r0, L = ratio[d], lagged(d)
        cap = num(r0['market_cap'])
        prof = num(L['profit']) if L else None
        lpb, lcap = (num(L['pb']), num(L['market_cap'])) if L else (None, None)
        eq = lcap / lpb if lcap and lpb and lpb > 0 else None
        pe.append(round(cap / prof, 4) if cap and prof and prof > 0 else None)
        pb.append(round(cap / eq, 4) if cap and eq and eq > 0 else None)
        ey.append(round(prof / cap, 5) if cap and prof is not None else None)
        e, bv = (num(L['eps']), num(L['bvps'])) if L else (None, None)
        roe.append(round(e / bv, 5) if e is not None and bv and bv > 0 else None)

    off = pit_steps(ratio)
    big = [o for o in off if abs(o[2]) > 0.10]
    at_q = lambda o: 0 <= o[1] <= 5
    pe_eq = sum(1 for d in ratio if ratio[d]['pe'] and ratio[d]['profit'] and abs(ratio[d]['market_cap'] / ratio[d]['profit'] / ratio[d]['pe'] - 1) < 0.005)
    # bất thường rổ: vốn hóa nhảy >40% trong một phiên (đổi thành phần/số cổ phiếu), liệt kê để người đọc biết
    jumps = []
    for a, b in zip(rd, rd[1:]):
        ca, cb = ratio[a]['market_cap'], ratio[b]['market_cap']
        if ca and cb and abs(cb / ca - 1) > 0.4:
            jumps.append([b, round(cb / ca - 1, 3)])
    # đối chiếu VNDirect
    xcheck = None
    if VNDIRECT.exists():
        vd = json.loads(VNDIRECT.read_text(encoding='utf-8'))['monthly']
        m_vd = dict(zip(vd['dates'], zip(vd.get('pe_agg') or [], vd.get('pb_agg') or [])))
        by_m = {}
        for k, v in m_vd.items():
            by_m[k[:7]] = v
        res = {}
        for name, idx, series in (('pe_agg', 0, pe), ('pb_agg', 1, pb)):
            xs, ys = [], []
            for d, v in zip(md, series):
                w = by_m.get(d[:7], (None, None))[idx]
                if v and w and v > 0 and w > 0:
                    xs.append(math.log(v)); ys.append(math.log(w))
            res[name] = {'months_overlap': len(xs), 'log_correlation': corr(xs, ys)}
        xcheck = res
    pit_txt = {
        'method': 'Ngày `profit` (LN cộng các mã của ngành, Wi sector_ratio_daily) đổi bậc >2% so với ngày kết thúc quý gần nhất',
        'profit_steps': len(off), 'profit_steps_at_quarter_end_0_5d': sum(1 for o in off if at_q(o)),
        'big_steps_gt10pct': len(big), 'big_steps_at_quarter_end_0_5d': sum(1 for o in big if at_q(o)),
        'pe_equals_marketcap_over_profit_days': pe_eq, 'days': len(ratio),
        'conclusion': 'Kiểm PIT: %d/%d lần LN đổi bậc >10%% xảy ra 0-5 ngày quanh cuối quý (Wi ghi LN quý mới trước ngày công bố BCTC) nên chuỗi tháng dựng lại với LN và VCSH trễ %d ngày.' % (sum(1 for o in big if at_q(o)), len(big), PIT_LAG_DAYS),
        'fix': 'LN và VCSH trễ %d ngày (PIT_LAG_DAYS) trước khi tính P/E, P/B, E/P, ROE.' % PIT_LAG_DAYS}
    out = {
        'schema': 1, 'key': 'chloralkali_wi', 'label': 'Xút - Clo (WiData: ngành Hoá chất cơ bản, đối chiếu)',
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S'),
        'sources': {
            'wi': 'WiData – sector_ratio_daily / sector_price_daily, ngành cấp 5 "Hoá chất cơ bản" (sector_id %s, V3_N5_91; cha cấp 4 Hoá chất id 486)' % SECTOR,
            'vnindex': 'WiData – wi_data_stock index_eod indicator %s (2014 -> nay), không ghép nguồn khác' % VNI_ID,
            'valuation_rule': 'PIT trễ %d ngày: pe_agg = market_cap(t) / profit(phiên <= t-%d) (Wi pe = market_cap/profit trên %d/%d ngày); pb_agg = market_cap(t) / VCSH(t-%d), VCSH = market_cap/pb tại phiên trễ; ey = profit trễ / market_cap(t); roe_ttm = eps/bvps tại phiên trễ' % (PIT_LAG_DAYS, PIT_LAG_DAYS, pe_eq, len(ratio), PIT_LAG_DAYS),
            'price_rule': 'px = close sector_price_daily (Wi), gốc 100 tại ngày đầu; mcap = market_cap Wi / 1e9 (tỷ đồng)',
            'captures': used},
        'start': dates[0], 'constituents': {},
        'daily': {'dates': dates, 'px': px, 'tr': None, 'px_ew': None, 'px_liq': None, 'vni': vni, 'mcap': mcap,
                  'adtv20': None, 'adtv60': None, 'n': None},
        'monthly': {'dates': md, 'pe_agg': pe, 'pb_agg': pb, 'ey': ey, 'pe_pos': None, 'pe_median': None, 'pb_median': None,
                    'pe_ew': None, 'pb_ew': None, 'pe_liq': None, 'pb_liq': None, 'roe_ttm': roe, 'eps_growth_yoy': None,
                    'mcap': [round(ratio[d]['market_cap'] / 1e9, 1) for d in md], 'n_const': None, 'n_neg_earn': None,
                    'n_neg_equity': None, 'vni_pe': None, 'vni_pb': None, 'coverage': None},
        'data_quality': {
            'pit_method': 'Wi không có ngày công bố và ghi LN quý mới ngay ngày cuối quý; P/E, P/B, ROE dựng lại với LN và VCSH trễ %d ngày, vốn hóa theo ngày. Chưa dùng ngày công bố thực của từng mã.' % PIT_LAG_DAYS,
            'pit_check': pit_txt,
            'basket': 'Wi không có ngành riêng cho xút-clo. Dùng gần nhất: "Hoá chất cơ bản" (sector_id %s) gồm %d mã niêm yết hiện hành (%s). Rổ dashboard chỉ 3 mã (CSV HVT DGC); HMD HPH PAT SVG là mã khác, DGC (phốt pho, vốn hóa lớn) áp đảo vốn hóa nên chuỗi phản ánh chủ yếu DGC chứ không phải xút-clo; chỉ HVT là xút-clo thuần. Đây là chuỗi đối chiếu, không thay thế rổ VNDirect.' % (SECTOR, len(MEMBERS), ' '.join(MEMBERS)),
            'small_basket_risk': 'Rổ rất nhỏ và tập trung một mã (DGC); đầu kỳ chỉ có 1-2 mã (HVT từ 2009, CSV từ 03/2015, SVG 04/2016, HPH 12/2017, DGC 07/2020 lên HOSE nhưng niêm yết HNX từ 08/2014, PAT 06/2022, HMD 12/2024) nên mức P/E, P/B thay đổi theo thành phần; không dùng để tạo trigger validated.',
            'composition_jumps': {'rule': 'vốn hóa tổng ngành đổi >40% trong một phiên', 'dates': jumps},
            'survivorship': 'Chưa rõ: Wi không công bố thành phần ngành theo ngày; rổ theo phân ngành Wi hiện hành.',
            'missing_fields': ['constituents', 'tr', 'px_ew', 'px_liq', 'adtv20', 'adtv60', 'n', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'eps_growth_yoy', 'n_const', 'n_neg_earn', 'n_neg_equity', 'vni_pe', 'vni_pb', 'coverage'],
            'crosscheck_vndirect': xcheck if xcheck else 'Chưa có input chloralkali.json (VNDirect) tại thời điểm dựng.',
            'notes': [
                'pe/pb/eps/bvps của Wi chỉ cộng các mã đủ số liệu thành phần; market_cap gồm cả mã không có LN. Trên thực tế pe = market_cap/profit khớp %d/%d ngày.' % (pe_eq, len(ratio)),
                'profit > 0 mọi ngày nên pe không bao giờ null; mã lỗ không được phản ánh.',
                'Giá px là chỉ số ngành Wi (close), không có total return.',
                'Ngày thiếu giá: %d; ngày thiếu tỷ số: %d; ngày thiếu VN-Index: %d.' % (len(missing_price), len(missing_ratio), sum(1 for v in vni if v is None))]}}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT.relative_to(ROOT), '| daily', len(dates), '| months', len(md), '| start', dates[0], '| last', dates[-1])
    print('pit:', pit_txt['conclusion']); print('jumps', jumps); print('xcheck', xcheck)
    print('missing price/ratio/vni', len(missing_price), len(missing_ratio), sum(1 for v in vni if v is None))
    return 0


if __name__ == '__main__':
    if '--pit' in sys.argv:
        for o in pit_steps(load()[0]):
            print(o)
    else:
        sys.exit(build())
