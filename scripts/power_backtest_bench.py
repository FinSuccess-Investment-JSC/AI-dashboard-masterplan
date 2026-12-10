#!/usr/bin/env python3
"""Dựng data/power-backtest-bench.json/.js (benchmark cho backtest mục 06 Điện). Offline, idempotent.

VN-Index lấy từ data/power-cycle-research.json (daily_dates/daily_vnindex). VNAllshare / VN-Index TR chỉ nạp
nếu có cache raw data/raw/power-backtest/<key>.json {"source":..,"dates":[],"close":[]}; không nội suy.
"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', 'raw', 'power-backtest')
OUT = os.path.join(ROOT, 'data', 'power-backtest-bench.json')
LABELS = {'vnallshare': 'VN-Allshare (giá)', 'vnindex_tr': 'VN-Index Total Return'}
REASONS = {
 'vnallshare': 'Chưa có chuỗi ngày trong repo. TCBS MCP getLongTermCandleChart có mã chỉ số "ALL" (VN-Allshare, giá) nhưng tối đa 250 nến/lần gọi (~11 lần cho 2016-2026) và MCP không gọi được từ script offline; WiData (companies chỉ có 5 mã chỉ số VNINDEX/VN30/HNXINDEX/HNX30/UPCOM) và DNSE (VNINDEX/VN30/VN100/HNX30) không có VNAllshare. Cần nạp cache vào data/raw/power-backtest/vnallshare.json.',
 'vnindex_tr': 'Không nguồn nào có VN-Index Total Return/net TR: WiData, TCBS (ticker chỉ số: VNINDEX, VN30, HNXINDEX, HNX30, UPCOM, MID, 100, ALL, SML, XALL, X50, SI), DNSE đều chỉ có chỉ số giá.',
}

def build():
    r = json.load(open(os.path.join(ROOT, 'data', 'power-cycle-research.json'), encoding='utf8'))
    dates = r['daily_dates']
    series = {'vnindex': {'label': 'VN-Index (giá)', 'basis': 'price', 'source': 'data/power-cycle-research.json daily_vnindex (fetch_cycle_market.py)',
                          'dates': dates, 'close': r['daily_vnindex']}}
    unavailable = {}
    for k in ('vnallshare', 'vnindex_tr'):
        p = os.path.join(RAW, k + '.json')
        series[k] = None
        if os.path.exists(p):
            raw = json.load(open(p, encoding='utf8'))
            m = dict(zip(raw['dates'], raw['close']))
            miss = [d for d in dates if d not in m]
            if len(miss) > 0.05 * len(dates):
                unavailable[k] = 'Cache thiếu %d/%d ngày giao dịch (%s..%s); không nội suy.' % (len(miss), len(dates), miss[0], miss[-1])
                continue
            series[k] = {'label': LABELS[k], 'basis': 'price' if k == 'vnallshare' else 'total_return',
                         'source': raw['source'], 'dates': dates, 'close': [m.get(d) for d in dates],
                         'missing_dates': miss, 'n_valid': len(dates) - len(miss),
                         'range': [min(d for d in dates if d in m), max(d for d in dates if d in m)],
                         'excluded_source_days': raw.get('excluded', {})}
            continue
        else:
            unavailable[k] = REASONS[k]
    return {'schema': 'power-bt-bench/1', 'asof': r['asof'], 'series': series, 'unavailable': unavailable,
            'notes': 'Ngày khớp daily_dates của power-cycle-research. Chuỗi không đủ lịch sử để trống (null), không bịa/nội suy.'}

def main():
    o = build()
    s = json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    open(OUT, 'w', encoding='utf8', newline='\n').write(s + '\n')
    open(OUT[:-5] + '.js', 'w', encoding='utf8', newline='\n').write('window.POWER_BT_BENCH = ' + s + ';\n')
    print('ok', [k for k, v in o['series'].items() if v], 'unavailable:', list(o['unavailable']))

if __name__ == '__main__':
    main()
