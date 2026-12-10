#!/usr/bin/env python3
"""Dựng data/valuation-backtest/input/fertilizer_wi.json (nguồn bổ sung WiData cho ngành Phân bón).

Đọc nguyên văn kết quả WiData đã lưu ở data/raw/wi/fertilizer/ (ratio_*, price_*, vni_*): wi_data_sector
sector_ratio_daily / sector_price_daily, sector_id 595 (Phân bón, cấp 5, V3_N5_89) và wi_data_stock index_eod 235211 (VN-Index).
Không chép tay số nào. Cấu trúc theo scripts/build_valuation_bt_wi.py (Điện).

    python scripts/build_valuation_bt_wi_fertilizer.py
"""
import bisect
import datetime as dt
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'fertilizer'
OUT = ROOT / 'data' / 'valuation-backtest' / 'input' / 'fertilizer_wi.json'
SECTOR = '595'
PIT_LAG_DAYS = 45


def rows_of(resp):
    data = resp.get('data') if isinstance(resp, dict) else resp
    return [dict(zip(data['cot'], r)) for r in data['dong']]


def collect(prefix):
    by, used = {}, []
    for f in sorted(RAW.glob(prefix + '_*.json')):
        j = json.loads(f.read_text(encoding='utf-8'))
        used.append(f.name)
        for r in rows_of(j['response']):
            by[r.get('trading_date') or r.get('date')] = r
    return by, used


def num(x):
    return x if isinstance(x, (int, float)) and math.isfinite(x) else None


def qend_offsets(ratio):
    dates = sorted(ratio)
    out, prev = [], None
    for d in dates:
        p = ratio[d].get('profit')
        if p is not None and prev is not None and abs(p - prev) / max(abs(prev), 1) > 0.02:
            dd = dt.date.fromisoformat(d)
            cands = [dt.date(dd.year - 1, 12, 31), dt.date(dd.year, 3, 31), dt.date(dd.year, 6, 30), dt.date(dd.year, 9, 30), dt.date(dd.year, 12, 31)]
            near = min(cands, key=lambda x: abs((dd - x).days))
            out.append((d, (dd - near).days, (p - prev) / abs(prev)))
        if p is not None:
            prev = p
    return out


def build():
    ratio, f1 = collect('ratio')
    price, f2 = collect('price')
    vni_wi, f3 = collect('vni')
    dates = sorted(set(price) & set(ratio))
    if not dates:
        raise SystemExit('Chưa có dữ liệu trong ' + str(RAW))
    missing_price = sorted(set(ratio) - set(price)); missing_ratio = sorted(set(price) - set(ratio))
    close = [price[d]['close'] for d in dates]
    px = [round(c / close[0] * 100, 4) for c in close]
    v0 = next((vni_wi[d]['value'] for d in dates if d in vni_wi), None)
    vni = [round(vni_wi[d]['value'] / v0 * 100, 4) if d in vni_wi else None for d in dates]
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

    off = qend_offsets(ratio)
    big = [o for o in off if abs(o[2]) > 0.10]
    at_q = lambda o: 0 <= o[1] <= 5
    pe_eq = sum(1 for d in ratio if ratio[d]['pe'] and ratio[d]['profit'] and abs(ratio[d]['market_cap'] / ratio[d]['profit'] / ratio[d]['pe'] - 1) < 0.005)
    # nhảy vốn hóa không đi kèm giá chỉ số (đổi rổ/số cổ phiếu): |dmcap| > 8% trong 1 phiên mà |dclose| < 3%
    jumps = []
    for a, b in zip(dates, dates[1:]):
        m0, m1 = ratio[a]['market_cap'], ratio[b]['market_cap']
        if m0 and abs(m1 / m0 - 1) > 0.08 and abs(price[b]['close'] / price[a]['close'] - 1) < 0.03:
            jumps.append(b)
    pit_check = {
        'method': 'Ngày `profit` (LN cộng các mã của ngành, Wi sector_ratio_daily) đổi bậc >2% so với ngày kết thúc quý gần nhất',
        'profit_steps': len(off), 'profit_steps_at_quarter_end_0_5d': sum(1 for o in off if at_q(o)),
        'big_steps_gt10pct': len(big), 'big_steps_at_quarter_end_0_5d': sum(1 for o in big if at_q(o)),
        'big_steps_elsewhere': [[o[0], o[1]] for o in big if not at_q(o)],
        'pe_equals_marketcap_over_profit_days': pe_eq, 'days': len(ratio),
        'conclusion': 'KHÔNG PIT: %d/%d lần LN đổi bậc >10%% xảy ra 0-5 ngày quanh cuối quý, nghĩa là LN quý mới hiện trong P/E ngay ngày kết thúc quý, trước ngày công bố BCTC -> nhìn trước (look-ahead) khoảng 1-3 tháng.' % (sum(1 for o in big if at_q(o)), len(big)),
        'fix': 'Đã xử lý trong chuỗi tháng: LN và VCSH trễ %d ngày (PIT_LAG_DAYS) trước khi tính P/E, P/B, E/P, ROE.' % PIT_LAG_DAYS,
    }
    out = {
        'schema': 1, 'key': 'fertilizer_wi', 'label': 'Ngành Phân bón (WiData cấp 5)',
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S'),
        'sources': {
            'wi': 'WiData – sector_ratio_daily / sector_price_daily, ngành Phân bón cấp 5 (sector_id 595, V3_N5_89, cha cấp 4 = 485, cấp 3 = Hoá chất 399)',
            'vnindex': 'WiData – wi_data_stock index_eod indicator 235211 (cả giai đoạn từ 2014-01-02)',
            'valuation_rule': 'PIT trễ %d ngày: pe_agg = market_cap(t) / profit(phiên <= t-%d) (Wi pe = market_cap/profit trên %d/%d ngày); pb_agg = market_cap(t) / VCSH(t-%d), VCSH = market_cap/pb tại phiên trễ; ey = profit trễ / market_cap(t); roe_ttm = eps/bvps tại phiên trễ' % (PIT_LAG_DAYS, PIT_LAG_DAYS, pe_eq, len(ratio), PIT_LAG_DAYS),
            'price_rule': 'px = close sector_price_daily (Wi), gốc 100 tại ngày đầu; mcap = market_cap Wi / 1e9 (tỷ đồng)',
            'raw_files': f1 + f2 + f3},
        'start': dates[0], 'constituents': {},
        'daily': {'dates': dates, 'px': px, 'tr': None, 'px_ew': None, 'px_liq': None, 'vni': vni, 'mcap': mcap,
                  'adtv20': None, 'adtv60': None, 'n': None},
        'monthly': {'dates': md, 'pe_agg': pe, 'pb_agg': pb, 'ey': ey, 'pe_pos': None, 'pe_median': None, 'pb_median': None,
                    'pe_ew': None, 'pb_ew': None, 'pe_liq': None, 'pb_liq': None, 'roe_ttm': roe, 'eps_growth_yoy': None,
                    'mcap': [round(ratio[d]['market_cap'] / 1e9, 1) for d in md], 'n_const': None, 'n_neg_earn': None,
                    'n_neg_equity': None, 'vni_pe': None, 'vni_pb': None, 'coverage': None},
        'data_quality': {
            'pit_method': 'Wi không có ngày công bố và ghi LN quý mới ngay ngày cuối quý; P/E, P/B, ROE dựng lại với LN và VCSH trễ %d ngày (quy tắc thận trọng theo hạn công bố BCTC quý), vốn hóa theo ngày. Chưa dùng ngày công bố thực của từng mã.' % PIT_LAG_DAYS,
            'pit_check': pit_check,
            'survivorship': 'Chưa rõ: Wi không công bố thành phần ngành theo ngày nên không kiểm được mã đã hủy niêm yết/chuyển ngành có nằm trong chuỗi lịch sử hay không; rổ theo phân ngành Wi hiện hành.',
            'basket': 'Rổ theo phân ngành Wi (sector_id 595, Phân bón cấp 5), KHÁC rổ dashboard Phân bón (DPM DCM DHB DDV LAS VAF NFC BFC SFG, nguồn VNDirect): thành phần Wi không công bố nên không đối chiếu được từng mã; dùng để đối chiếu, không thay thế.',
            'missing_fields': ['constituents', 'tr', 'px_ew', 'px_liq', 'adtv20', 'adtv60', 'n', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'eps_growth_yoy', 'n_const', 'n_neg_earn', 'n_neg_equity', 'vni_pe', 'vni_pb', 'coverage'],
            'notes': [
                'pe/pb/eps/bvps của Wi chỉ cộng các mã đủ số liệu thành phần; market_cap gồm cả mã không có LN (theo mô tả cột Wi). Trên thực tế pe = market_cap/profit khớp %d/%d ngày.' % (pe_eq, len(ratio)),
                'profit > 0 mọi ngày nên pe không bao giờ null; mã lỗ không được phản ánh (tổng ngành luôn dương). Rổ nhỏ: vài mã lớn (DPM, DCM) chi phối tổng.',
                'Giá px là chỉ số ngành Wi (close), không điều chỉnh cổ tức tiền mặt riêng; không có total return.',
                'Vốn hóa Wi nhảy không đi kèm giá chỉ số (đổi rổ/số cổ phiếu) tại %d phiên: %s. P/B và vốn hóa quanh các ngày này không so sánh liền mạch.' % (len(jumps), ', '.join(jumps[:12]) or 'không có'),
                'Ngày thiếu giá: %d; ngày thiếu tỷ số: %d; phiên thiếu VN-Index Wi: %d.' % (len(missing_price), len(missing_ratio), sum(1 for v in vni if v is None))]}}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT.relative_to(ROOT), '| daily', len(dates), '| months', len(md), '| start', dates[0], '| last', dates[-1])
    print('pit:', pit_check['conclusion']); print('jumps', jumps)
    return 0


if __name__ == '__main__':
    sys.exit(build())
