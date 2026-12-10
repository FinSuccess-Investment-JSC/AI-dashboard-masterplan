#!/usr/bin/env python3
"""Rà thiên lệch survivorship của rổ từng ngành (module Định giá / Chu kỳ). Chạy offline, idempotent.

Đọc data/valuation-backtest/input/*.json (constituents, monthly) và data/cycle/<khóa>.json (views[*].tickers/rebalance/basket).
Ghi data/valuation-backtest/survivorship.json và .js (window.VALUATION_SURVIVORSHIP = {...}).
Không gọi mạng; known_gaps là danh sách xác minh thủ công (KNOWN_GAPS) ghi kèm nguồn/ngày.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN_DIR = ROOT / 'data' / 'valuation-backtest' / 'input'
CYCLE_DIR = ROOT / 'data' / 'cycle'
OUT = ROOT / 'data' / 'valuation-backtest' / 'survivorship.json'
NARROW_N = 5           # rổ < 5 mã ở đầu mẫu = hẹp
MIN_YEARS_BELOW = 3    # số năm có n < NARROW_N
GROWTH = 0.8           # n đầu / n cuối < 0.8 -> rổ rộng dần theo thời gian

# Mã đã hủy niêm yết / OTC mà rổ KHÔNG có (xác minh TCBS getTickerOverview: exchange = OTC, 10/12/2026). Chỉ ghi mã đã xác minh.
KNOWN_GAPS = {
    're': [{'ticker': 'FLC', 'name': 'Tập đoàn FLC', 'status': 'OTC (đã hủy niêm yết)', 'verified': 'TCBS 2026-12-10'},
           {'ticker': 'ROS', 'name': 'Xây dựng FLC Faros', 'status': 'OTC (đã hủy niêm yết)', 'verified': 'TCBS 2026-12-10'}],
    'construction': [{'ticker': 'ROS', 'name': 'Xây dựng FLC Faros', 'status': 'OTC (đã hủy niêm yết)', 'verified': 'TCBS 2026-12-10'}],
    'seafood': [{'ticker': 'HVG', 'name': 'Thủy sản Hùng Vương', 'status': 'OTC (đã hủy niêm yết)', 'verified': 'TCBS 2026-12-10'}],
}
# Ngành đã rà mã hủy niêm yết có hệ thống (không chỉ dựa vào cache).
SYSTEMATIC = {'power'}


def _year_starts(dates, values):
    out = {}
    for d, v in zip(dates, values):
        y = d[:4]
        if y not in out and v is not None:
            out[y] = v
    return out


def audit_valuation(key, x):
    cons = x.get('constituents') or {}
    mon = x.get('monthly') or {}
    start = x.get('start')
    dates = mon.get('dates') or []
    n_const = mon.get('n_const') or []
    n_by_year = _year_starts(dates, n_const)
    n_liq = _year_starts(dates, mon.get('n_liq') or [])
    first = {}
    for t, v in sorted(cons.items()):
        lf = v.get('listed_from')
        first[t] = lf[:7] if lf else None
    left = sorted(t for t, v in cons.items() if v.get('listed_from') == start)
    delisted = sorted(t for t, v in cons.items() if v.get('delisted'))
    exch = sorted(t for t, v in cons.items() if len(v.get('exchange_history') or []) > 1)
    gaps = KNOWN_GAPS.get(key, [])
    n0 = n_const[0] if n_const else 0
    nl = n_const[-1] if n_const else 0
    below = sum(1 for v in n_by_year.values() if v < NARROW_N)
    reasons = []
    if not cons:
        flag = 'medium'
        reasons.append('không có thành phần theo mã (chuỗi Wi tổng hợp), không kiểm được')
    else:
        score = 0
        if gaps:
            score += 2
            reasons.append(f'thiếu mã hủy niêm yết đã xác minh: {",".join(g["ticker"] for g in gaps)}')
        if n0 < NARROW_N:
            score += 1
            reasons.append(f'rổ hẹp đầu mẫu ({n0} mã)')
        if below >= MIN_YEARS_BELOW:
            score += 1
            reasons.append(f'{below} năm đầu kỳ có < {NARROW_N} mã')
        if nl and n0 / nl < GROWTH:
            score += 1
            reasons.append(f'rổ rộng dần ({n0} -> {nl} mã): mã mới vào rổ khi đã thành công')
        if key in SYSTEMATIC:
            score -= 2
        else:
            score += 1
            reasons.append('chưa rà hệ thống mã hủy niêm yết' + ('' if delisted else ' (rổ không có mã hủy nào)') +
                           (f'; chỉ có {",".join(delisted)} từ cache' if delisted else ''))
        flag = 'high' if score >= 3 else 'medium' if score >= 1 else 'low'
    if key in SYSTEMATIC:
        reasons.append(f'đã rà hệ thống, rổ gồm {len(delisted)} mã hủy niêm yết ({",".join(delisted)})')
    note = '; '.join(reasons) if reasons else 'không phát hiện dấu hiệu đáng kể'
    if cons:
        direction = ('Nghiêng làm đẹp: mã thất bại/hủy niêm yết vắng mặt nên lợi suất ngành và P/E lịch sử bị lệch lên, '
                     'quy tắc "mua khi rẻ" trông ít rủi ro hơn thực tế.') if flag != 'low' else \
                    'Thiên lệch còn lại nhỏ; vẫn có thể sót mã không rà được.'
    else:
        direction = 'Không xác định được chiều thiên lệch.'
    return {'n_tickers': len(cons), 'n_by_year': n_by_year, 'n_liq_by_year': n_liq, 'first_date': first,
            'left_censored': left, 'delisted': delisted, 'exchange_changed': exch, 'known_gaps': gaps,
            'flag': flag, 'note': note, 'direction': direction, 'data_start': start}


def audit_cycle(path):
    c = json.loads(path.read_text(encoding='utf-8'))
    views = {}
    for vk, v in (c.get('views') or {}).items():
        rb = v.get('rebalance') or []
        bk = v.get('basket') or []
        views[vk] = {'n_tickers': len(v.get('tickers') or []),
                     'basket_first': bk[0][0] if bk else None,
                     'rebalance_first': rb[0]['date'] if rb else None,
                     'n_rebalance_first': len(rb[0]['tickers']) if rb else None,
                     'n_rebalance_last': len(rb[-1]['tickers']) if rb else None,
                     'empty': not bk}
    return views


def build(in_dir=IN_DIR, cycle_dir=CYCLE_DIR):
    keys = {}
    for f in sorted(Path(in_dir).glob('*.json')):
        x = json.loads(f.read_text(encoding='utf-8'))
        keys[f.stem] = {'label': x.get('label'), **audit_valuation(f.stem, x)}
    cyc = {}
    if Path(cycle_dir).exists():
        for f in sorted(Path(cycle_dir).glob('*.json')):
            if f.stem.endswith('-research'):
                continue
            try:
                cyc[f.stem] = audit_cycle(f)
            except Exception:  # noqa: BLE001
                continue
    return {'schema': 1,
            'method': 'Rổ = danh sách mã hiện tại của dashboard (không có lịch sử thành viên theo thời điểm); mã vào rổ từ phiên đầu có giá+vốn hóa. '
                      'Thiên lệch survivorship: mã đã hủy niêm yết không có trong rổ thì bị bỏ khỏi lịch sử.',
            'flag_rule': f'high: điểm >= 3; medium: >= 1; low: <= 0. Điểm cộng: mã hủy niêm yết thiếu đã xác minh (+2), n đầu mẫu < {NARROW_N} (+1), '
                         f'>= {MIN_YEARS_BELOW} năm n < {NARROW_N} (+1), n đầu/n cuối < {GROWTH} (+1), chưa rà hệ thống (+1); đã rà hệ thống (-2).',
            'keys': keys, 'cycle': cyc}


def main():
    res = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(res, ensure_ascii=False, indent=1, sort_keys=True)
    OUT.write_text(txt + '\n', encoding='utf-8')
    OUT.with_suffix('.js').write_text('window.VALUATION_SURVIVORSHIP = ' + json.dumps(res, ensure_ascii=False, sort_keys=True) + ';\n', encoding='utf-8')
    for k, v in res['keys'].items():
        print(f'{k:16s} {v["flag"]:6s} n={v["n_tickers"]:>2} {v["note"][:90]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
