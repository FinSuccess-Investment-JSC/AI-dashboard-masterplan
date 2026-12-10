#!/usr/bin/env python3
"""Dựng data/valuation-backtest/input/power_wi.json (nguồn đối chiếu thứ hai cho ngành Điện) từ capture WiMCP.

Wi không có API cho script: hook scripts/wi_capture.py lưu nguyên văn kết quả mỗi lời gọi WiMCP vào
data/raw/wi/.inbox/ của repo chính (AI-dashboard-masterplan; đổi bằng biến môi trường WI_INBOX). Script này chỉ đọc capture
(nhận diện theo request, danh sách lời gọi ở data/valuation-bt-wi-contract.json); không chép tay số nào.

Capture mà kết quả quá lớn bị MCP ghi ra file tool-results: hook chỉ lưu câu báo lỗi kèm đường dẫn file; script đọc file đó
(nguyên văn JSON của Wi). Nên gọi lại theo các khoảng <= 500 dòng để capture chứa thẳng dữ liệu.

    python scripts/build_valuation_bt_wi.py [--pit]     (--pit: chỉ in kiểm tra PIT)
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
CONTRACT = ROOT / 'data' / 'valuation-bt-wi-contract.json'
OUT = ROOT / 'data' / 'valuation-backtest' / 'input' / 'power_wi.json'
POWER_VNI = ROOT / 'data' / 'valuation-backtest' / 'input' / 'power.json'
INBOX = Path(os.environ.get('WI_INBOX') or 'D:/Github/Repo-phan-tich-nganh/AI-dashboard-masterplan/data/raw/wi/.inbox')
SECTOR = '384'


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


def captures():
    out = []
    for f in sorted(INBOX.glob('*.json')):
        try:
            j = json.loads(f.read_text(encoding='utf-8'))
        except ValueError:
            continue
        j['_file'] = f.name
        out.append(j)
    return out


def match(cap, call):
    if tname(cap) != call['tool']:
        return False
    inp = cap.get('input') or {}
    return all(str(inp.get(k)) == str(v) for k, v in call['input'].items() if k in call.get('match_keys', call['input']))


def collect(contract, caps, block):
    """Gộp các lời gọi của một block; trùng ngày lấy capture mới nhất."""
    by = {}
    used = []
    for call in contract['calls']:
        if call['block'] != block:
            continue
        for cap in caps:
            if not match(cap, call):
                continue
            rows = rows_of(cap.get('response'))
            if not rows:
                continue
            used.append(cap['_file'])
            for r in rows:
                d = r.get('trading_date') or r.get('date')
                by[d] = r
    return by, sorted(set(used))


def load():
    contract = json.loads(CONTRACT.read_text(encoding='utf-8'))
    caps = captures()
    ratio, f1 = collect(contract, caps, 'ratio')
    price, f2 = collect(contract, caps, 'price')
    vni, f3 = collect(contract, caps, 'vni')
    return contract, ratio, price, vni, f1 + f2 + f3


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


def wi_quality_flags(lag=PIT_LAG_DAYS):
    """Cờ PIT / free-float / rổ đầu tư được cho nguồn Wi, cùng khóa với nguồn VNDirect (data_quality.pit, .free_float, .investable_basket).
    Chỉ ghi điều Wi cung cấp thật: không có ngày công bố từng mã/quý (chỉ có chuỗi cấp ngành), nên PIT là ước lượng trễ cố định (cấp 3)."""
    return {
        'pit': {'grade': 3, 'announce_date_quality': 'none_estimated_lag', 'pit_lag_days': lag, 'availability_label': 'estimated_availability',
                'available_at_rule': 'available_at = ngày phiên + %d ngày: LN và VCSH dùng tại ngày t là của phiên <= t-%d; không có announce_date thực' % (lag, lag),
                'announce_date': 'unavailable',
                'reason': 'Chuỗi WiData (bản nạp 2026) là số mới nhất chiếu về quá khứ, không có ngày công bố thực của từng mã/quý; P/E, P/B, ROE chỉ dựng lại với độ trễ %d ngày. Chỉ dùng mô tả/độ nhạy.' % lag},
        'free_float': {'available': False, 'status': 'unavailable',
                       'note': 'Không có free-float lịch sử. Wi chỉ cho chuỗi cấp ngành (không có thành phần theo ngày); tỷ lệ sở hữu nhà nước/nước ngoài của Wi, nếu có, chỉ là ảnh chụp hiện tại nên không kéo ngược thành free-float PIT. Trọng số = vốn hóa ngành Wi, không phải free-float.'},
        'investable_basket': {'available': False, 'status': 'unavailable',
                              'note': 'Không có rổ thanh khoản (GTGD từng mã) vì Wi chỉ cho chuỗi cấp ngành; không kiểm được số mã đủ thanh khoản.'},
    }


def patch_all():
    """Bổ sung pit/free_float/investable_basket vào mọi input/*_wi.json còn thiếu, KHÔNG đổi số liệu; giữ pit hiện có nếu đã có."""
    for f in sorted(OUT.parent.glob('*_wi.json')):
        j = json.loads(f.read_text(encoding='utf-8'))
        dq = j.setdefault('data_quality', {})
        fl = wi_quality_flags()
        ch = [k for k in fl if k not in dq or (k == 'pit' and 'pit_lag_days' not in dq[k])]
        for k in ch:
            dq[k] = fl[k]
        if ch:
            f.write_text(json.dumps(j, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8', newline='\n')
        print(f.name, 'thêm', ch)


def build():
    contract, ratio, price, vni_wi, used = load()
    dates = sorted(set(price) & set(ratio))
    if not dates:
        raise SystemExit('Chưa có capture trong ' + str(INBOX))
    missing_price = sorted(set(ratio) - set(price)); missing_ratio = sorted(set(price) - set(ratio))
    close = [price[d]['close'] for d in dates]
    px = [round(c / close[0] * 100, 4) for c in close]

    # VN-Index: Wi (index_eod 235211) tới 2017-12-14; từ 2017-12-15 dùng chuỗi entrade của power.json, đổi về cùng mức điểm tại 2017-12-15
    pv = json.loads(POWER_VNI.read_text(encoding='utf-8'))['daily']
    pmap = dict(zip(pv['dates'], pv['vni']))
    join = '2017-12-15'
    scale = vni_wi[join]['value'] / pmap[join] if join in vni_wi and pmap.get(join) else None
    vni_lvl = []
    for d in dates:
        if d < join and d in vni_wi:
            vni_lvl.append(vni_wi[d]['value'])
        elif d >= join and scale and pmap.get(d) is not None:
            vni_lvl.append(pmap[d] * scale)
        else:
            vni_lvl.append(None)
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
        'schema': 1, 'key': 'power_wi', 'label': 'Ngành Điện (WiData cấp 3)',
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S'),
        'sources': {
            'wi': 'WiData – sector_ratio_daily / sector_price_daily, ngành Điện cấp 3 (sector_id 384)',
            'vnindex': 'WiData – wi_data_stock index_eod indicator 235211 (trước 2017-12-15); từ 2017-12-15 dùng chuỗi VN-Index entrade của input/power.json, đổi về cùng mức điểm tại 2017-12-15',
            'valuation_rule': 'PIT trễ %d ngày: pe_agg = market_cap(t) / profit(phiên <= t-%d) (Wi pe = market_cap/profit trên %d/%d ngày nên cùng tập mã); pb_agg = market_cap(t) / VCSH(t-%d), VCSH = market_cap/pb tại phiên trễ; ey = profit trễ / market_cap(t); roe_ttm = eps/bvps tại phiên trễ' % (PIT_LAG_DAYS, PIT_LAG_DAYS, pe_eq, len(ratio), PIT_LAG_DAYS),
            'price_rule': 'px = close sector_price_daily (Wi), gốc 100 tại ngày đầu; mcap = market_cap Wi / 1e9 (tỷ đồng)',
            'contract': 'data/valuation-bt-wi-contract.json', 'captures': used},
        'start': dates[0], 'constituents': {},
        'daily': {'dates': dates, 'px': px, 'tr': None, 'px_ew': None, 'px_liq': None, 'vni': vni, 'mcap': mcap,
                  'adtv20': None, 'adtv60': None, 'n': None},
        'monthly': {'dates': md, 'pe_agg': pe, 'pb_agg': pb, 'ey': ey, 'pe_pos': None, 'pe_median': None, 'pb_median': None,
                    'pe_ew': None, 'pb_ew': None, 'pe_liq': None, 'pb_liq': None, 'roe_ttm': roe, 'eps_growth_yoy': None,
                    'mcap': [round(ratio[d]['market_cap'] / 1e9, 1) for d in md], 'n_const': None, 'n_neg_earn': None,
                    'n_neg_equity': None, 'vni_pe': None, 'vni_pb': None, 'coverage': None},
        'data_quality': {
            'pit_method': 'Wi không có ngày công bố và ghi LN quý mới ngay ngày cuối quý; P/E, P/B, ROE dựng lại với LN và VCSH trễ %d ngày (quy tắc thận trọng theo hạn công bố BCTC quý), vốn hóa theo ngày. Chưa dùng ngày công bố thực của từng mã. Rổ theo phân ngành Wi (sector_id 384), không phải rổ dashboard.' % PIT_LAG_DAYS,
            'pit_check': pit_check_txt,
            **wi_quality_flags(),
            'survivorship': 'Chưa rõ: Wi không công bố thành phần ngành theo ngày nên không kiểm được mã đã hủy niêm yết/chuyển ngành có nằm trong chuỗi lịch sử hay không; rổ theo phân ngành Wi hiện hành.',
            'basket': 'Rổ theo phân ngành Wi (sector_id 384, cấp 3), khác rổ của dashboard Điện (nguồn VNDirect) – dùng để đối chiếu, không thay thế.',
            'missing_fields': ['constituents', 'tr', 'px_ew', 'px_liq', 'adtv20', 'adtv60', 'n', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'eps_growth_yoy', 'n_const', 'n_neg_earn', 'n_neg_equity', 'vni_pe', 'vni_pb', 'coverage'],
            'notes': [
                'pe/pb/eps/bvps của Wi chỉ cộng các mã đủ số liệu thành phần; market_cap gồm cả mã không có LN (theo mô tả cột Wi). Trên thực tế pe = market_cap/profit khớp %d/%d ngày.' % (pe_eq, len(ratio)),
                'profit > 0 mọi ngày nên pe không bao giờ null; mã lỗ không được phản ánh (tổng ngành luôn dương).',
                'Giá px là chỉ số ngành Wi (close), không điều chỉnh cổ tức tiền mặt riêng; không có total return.',
                'VN-Index null ở các phiên power.json thiếu (35 phiên entrade) và phiên cuối chưa có trong power.json.',
                'Chuỗi bắt đầu 2014-01-02 (Wi) so với 2017-12-15 của nguồn VNDirect.',
                'Ngày thiếu giá: %d; ngày thiếu tỷ số: %d.' % (len(missing_price), len(missing_ratio))]}}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT.relative_to(ROOT), '| daily', len(dates), '| months', n, '| start', dates[0], '| last', dates[-1])
    print('pit:', pit_check_txt['conclusion'])
    return 0


if __name__ == '__main__':
    if '--patch-all' in sys.argv:
        patch_all()
    elif '--pit' in sys.argv:
        c, ratio, price, vni, used = load()
        for o in qend_offsets(pit_check(ratio)[0]):
            print(o)
    else:
        sys.exit(build())
