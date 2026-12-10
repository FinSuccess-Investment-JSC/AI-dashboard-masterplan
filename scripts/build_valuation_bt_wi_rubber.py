#!/usr/bin/env python3
"""Dựng data/valuation-backtest/input/rubber_wi.json (nguồn bổ sung WiData cho ngành Cao su) từ kết quả WiMCP lưu nguyên văn ở data/raw/wi/rubber/.

Wi không có API cho script: kết quả mỗi lời gọi WiMCP (hook wi_capture.py) được chép nguyên văn vào data/raw/wi/rubber/*.json
(sector_id 622 "Cao su" cấp 5, V3_N5_90). Script chỉ đọc các file đó; không chép tay số nào.

    python scripts/build_valuation_bt_wi_rubber.py [--pit]     (--pit: chỉ in kiểm tra PIT)
"""
import bisect
import datetime as dt
import json
import math
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'rubber'
OUT = ROOT / 'data' / 'valuation-backtest' / 'input' / 'rubber_wi.json'
SECTOR = '622'


def tname(cap):
    return str(cap.get('tool', '')).split('__')[-1]


def rows_of(resp):
    """list[dict] từ response Wi (dạng bảng cot/dong, danh sách, hoặc câu báo lỗi trỏ tới file tool-results)."""
    if isinstance(resp, str):
        m = re.search(r'saved to ([^\r\n]+?\.txt)', resp)
        if not m:
            return None
        p = Path(m.group(1))
        if not p.exists():
            return None
        resp = json.loads(p.read_text(encoding='utf-8'))
    data = resp.get('data') if isinstance(resp, dict) else resp
    if isinstance(data, dict) and 'cot' in data:
        return [dict(zip(data['cot'], r)) for r in data['dong']]
    return data if isinstance(data, list) else None


def collect(prefix, key):
    """Gộp mọi file data/raw/wi/rubber/<prefix>_*.json; trùng ngày lấy khoảng nạp sau."""
    by, used = {}, []
    for f in sorted(RAW.glob(prefix + '_*.json')):
        j = json.loads(f.read_text(encoding='utf-8'))
        rows = rows_of(j.get('response'))
        if not rows:
            continue
        used.append(f.name)
        for r in rows:
            by[r.get(key)] = r
    return by, used


def load():
    ratio, f1 = collect('sector_ratio_daily', 'trading_date')
    price, f2 = collect('sector_price_daily', 'trading_date')
    vni, f3 = collect('index_eod', 'date')
    return None, ratio, price, vni, f1 + f2 + f3


def pit_check(ratio):
    """Ngày `profit` đổi bậc so với ngày kết thúc quý gần nhất (lag = ngày đổi - cuối quý trước đó)."""
    dates = sorted(ratio)
    steps = []
    prev = None
    for d in dates:
        p = ratio[d].get('profit')
        if p is not None and prev is not None and abs(p - prev) / max(abs(prev), 1) > 0.02:
            steps.append((d, prev, p))
        if p is not None:
            prev = p
    lags = []
    for d, a, b in steps:
        dd = dt.date.fromisoformat(d)
        q = (dd.month - 1) // 3 * 3 + 1
        qstart = dt.date(dd.year, q, 1)
        qend = qstart - dt.timedelta(days=1)  # cuối quý trước đó
        lags.append((d, (dd - qend).days, round((b - a) / abs(a), 3)))
    return steps, lags


def qend_offsets(steps):
    """Số ngày từ ngày đổi bậc tới ngày kết thúc quý gần nhất (>0: sau cuối quý)."""
    out = []
    for d, a, b in steps:
        dd = dt.date.fromisoformat(d)
        cands = [dt.date(dd.year - 1, 12, 31), dt.date(dd.year, 3, 31), dt.date(dd.year, 6, 30), dt.date(dd.year, 9, 30), dt.date(dd.year, 12, 31)]
        near = min(cands, key=lambda x: abs((dd - x).days))
        out.append((d, (dd - near).days, (b - a) / abs(a)))
    return out


def num(x):
    return x if isinstance(x, (int, float)) and math.isfinite(x) else None


PIT_LAG_DAYS = 45


def build():
    contract, ratio, price, vni_wi, used = load()
    dates = sorted(set(price) & set(ratio))
    if not dates:
        raise SystemExit('Chưa có dữ liệu trong ' + str(RAW))
    missing_price = sorted(set(ratio) - set(price)); missing_ratio = sorted(set(price) - set(ratio))
    close = [price[d]['close'] for d in dates]
    px = [round(c / close[0] * 100, 4) for c in close]

    # VN-Index: Wi index_eod 235211 trực tiếp toàn chuỗi (có từ 2014), không cần nối chuỗi entrade
    vni_lvl = [vni_wi[d]['value'] if d in vni_wi else None for d in dates]
    first = next(v for v in vni_lvl if v is not None)
    vni = [None if v is None else round(v / first * 100, 4) for v in vni_lvl]
    mcap = [round(ratio[d]['market_cap'] / 1e9, 1) for d in dates]

    # tháng: phiên cuối mỗi tháng
    last = {}
    for d in dates:
        last[d[:7]] = d
    md = [last[k] for k in sorted(last)]
    # PIT (09/12/2026): Wi ghi LN/VCSH quý mới ngay ngày cuối quý (xem pit_check) -> look-ahead. Tại ngày t chỉ dùng
    # LN và VCSH của phiên <= t - PIT_LAG_DAYS (hạn công bố BCTC quý 30 ngày, công ty mẹ 45 ngày); vốn hóa vẫn của ngày t.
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
    n = len(md)
    steps, _ = pit_check(ratio)
    off = qend_offsets(steps)
    big = [o for o in off if abs(o[2]) > 0.10]
    at_q = lambda o: 0 <= o[1] <= 5
    pe_eq = sum(1 for d in ratio if ratio[d]['pe'] and ratio[d]['profit'] and abs(ratio[d]['market_cap'] / ratio[d]['profit'] / ratio[d]['pe'] - 1) < 0.005)
    pit_check_txt = {
        'method': 'Ngày `profit` (LN cộng các mã của ngành, Wi sector_ratio_daily) đổi bậc >2% so với ngày kết thúc quý gần nhất',
        'profit_steps': len(off), 'profit_steps_at_quarter_end_0_5d': sum(1 for o in off if at_q(o)),
        'big_steps_gt10pct': len(big), 'big_steps_at_quarter_end_0_5d': sum(1 for o in big if at_q(o)),
        'big_steps_elsewhere': [[o[0], o[1]] for o in big if not at_q(o)],
        'pe_equals_marketcap_over_profit_days': pe_eq, 'days': len(ratio),
        'conclusion': 'KHÔNG PIT: %d/%d lần LN đổi bậc >10%% xảy ra đúng ngày cuối quý (0-5 ngày sau), nghĩa là LN quý mới hiện trong P/E ngay ngày kết thúc quý, trước ngày công bố BCTC (thường 20-45 ngày với quý, tới 90 ngày với năm; repo ước lượng trung vị khoảng 29 ngày) -> nhìn trước (look-ahead) khoảng 1-3 tháng; P/E thấp đi trước khi thị trường biết LN.' % (sum(1 for o in big if at_q(o)), len(big)),
    }
    pit_check_txt['fix'] = 'Đã xử lý trong chuỗi tháng: LN và VCSH trễ %d ngày (PIT_LAG_DAYS) trước khi tính P/E, P/B, E/P, ROE.' % PIT_LAG_DAYS
    out = {
        'schema': 1, 'key': 'rubber_wi', 'label': 'Ngành Cao su (WiData cấp 5, sector 622)',
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S'),
        'sources': {
            'wi': 'WiData – sector_ratio_daily / sector_price_daily, ngành Cao su cấp 5 (sector_id 622, V3_N5_90; không có ngành cấp 3 riêng, ngành cha cấp 4 không có số liệu)',
            'vnindex': 'WiData – wi_data_stock index_eod indicator 235211, toàn chuỗi từ 2014-01-02, gốc 100 tại ngày đầu',
            'valuation_rule': 'PIT trễ %d ngày: pe_agg = market_cap(t) / profit(phiên <= t-%d) (Wi pe = market_cap/profit trên %d/%d ngày nên cùng tập mã); pb_agg = market_cap(t) / VCSH(t-%d), VCSH = market_cap/pb tại phiên trễ; ey = profit trễ / market_cap(t); roe_ttm = eps/bvps tại phiên trễ' % (PIT_LAG_DAYS, PIT_LAG_DAYS, pe_eq, len(ratio), PIT_LAG_DAYS),
            'price_rule': 'px = close sector_price_daily (Wi), gốc 100 tại ngày đầu; mcap = market_cap Wi / 1e9 (tỷ đồng)',
            'raw_dir': 'data/raw/wi/rubber', 'raw_files': used},
        'start': dates[0], 'constituents': {},
        'daily': {'dates': dates, 'px': px, 'tr': None, 'px_ew': None, 'px_liq': None, 'vni': vni, 'mcap': mcap,
                  'adtv20': None, 'adtv60': None, 'n': None},
        'monthly': {'dates': md, 'pe_agg': pe, 'pb_agg': pb, 'ey': ey, 'pe_pos': None, 'pe_median': None, 'pb_median': None,
                    'pe_ew': None, 'pb_ew': None, 'pe_liq': None, 'pb_liq': None, 'roe_ttm': roe, 'eps_growth_yoy': None,
                    'mcap': [round(ratio[d]['market_cap'] / 1e9, 1) for d in md], 'n_const': None, 'n_neg_earn': None,
                    'n_neg_equity': None, 'vni_pe': None, 'vni_pb': None, 'coverage': None},
        'data_quality': {
            'pit_method': 'Wi không có ngày công bố và ghi LN quý mới ngay ngày cuối quý; P/E, P/B, ROE dựng lại với LN và VCSH trễ %d ngày (quy tắc thận trọng theo hạn công bố BCTC quý), vốn hóa theo ngày. Chưa dùng ngày công bố thực của từng mã. Rổ theo phân ngành Wi (sector_id 622), không phải rổ dashboard (GVR PHR DPR TRC DRI TNC HRC BRR DRG RTB DRC CSM SRC); Wi không công bố thành phần nên không kiểm được mã nào nằm trong rổ Wi (ví dụ DRC/CSM/SRC có thể thuộc ngành Lốp xe 557 thay vì Cao su 622).' % PIT_LAG_DAYS,
            'pit_check': pit_check_txt,
            'survivorship': 'Chưa rõ: Wi không công bố thành phần ngành theo ngày nên không kiểm được mã đã hủy niêm yết/chuyển ngành có nằm trong chuỗi lịch sử hay không; rổ theo phân ngành Wi hiện hành.',
            'basket': 'Rổ theo phân ngành Wi (sector_id 622, cấp 5), khác rổ của dashboard Cao su (nguồn VNDirect) – dùng để đối chiếu, không thay thế.',
            'missing_fields': ['constituents', 'tr', 'px_ew', 'px_liq', 'adtv20', 'adtv60', 'n', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'eps_growth_yoy', 'n_const', 'n_neg_earn', 'n_neg_equity', 'vni_pe', 'vni_pb', 'coverage'],
            'notes': [
                'pe/pb/eps/bvps của Wi chỉ cộng các mã đủ số liệu thành phần; market_cap gồm cả mã không có LN (theo mô tả cột Wi). Trên thực tế pe = market_cap/profit khớp %d/%d ngày.' % (pe_eq, len(ratio)),
                'profit > 0 mọi ngày nên pe không bao giờ null; mã lỗ không được phản ánh (tổng ngành luôn dương).',
                'Giá px là chỉ số ngành Wi (close), không điều chỉnh cổ tức tiền mặt riêng; không có total return.',
                'VN-Index lấy trực tiếp từ Wi index_eod; null chỉ ở ngày Wi thiếu điểm chỉ số.',
                'Chuỗi bắt đầu 2014-01-02 (Wi). Rổ Cao su cấp 5 nhỏ (vài mã, GVR chi phối vốn hóa) nên rủi ro mã chi phối cao; số mã theo ngày không có.',
                'Ngày thiếu giá: %d; ngày thiếu tỷ số: %d.' % (len(missing_price), len(missing_ratio))]}}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT.relative_to(ROOT), '| daily', len(dates), '| months', n, '| start', dates[0], '| last', dates[-1])
    print('pit:', pit_check_txt['conclusion'])
    return 0


if __name__ == '__main__':
    if '--pit' in sys.argv:
        c, ratio, price, vni, used = load()
        for o in qend_offsets(pit_check(ratio)[0]):
            print(o)
    else:
        sys.exit(build())
