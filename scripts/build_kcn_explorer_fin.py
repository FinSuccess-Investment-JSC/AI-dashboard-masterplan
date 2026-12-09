#!/usr/bin/env python3
"""Dựng data/kcn/explorer/company_financials.json và company_market_metrics.json (tab Doanh nghiệp & Quỹ đất).

  python scripts/fetch_kcn_explorer_fin.py && python scripts/build_kcn_explorer_fin.py

Đầu vào: data/raw/public/fs_kcn_explorer_vndirect.json, market_kcn_explorer_vndirect.json. Đơn vị tỷ đồng. Số thiếu = null.
LCTT: mỗi mã-năm được phân loại bằng số năm (annual) của chính VNDirect:
  - tổng 4 quý ≈ năm  -> quý riêng lẻ, giữ nguyên;
  - Q4 ≈ năm (và Q1..Q3 tăng dần theo lũy kế) -> lũy kế từ đầu năm, trừ: q = YTD_q - YTD_{q-1} (ghi vào 'derived');
  - còn lại (hoặc thiếu số năm/quý) -> null cho mọi dòng LCTT của năm đó, ghi vào checks.cf_unresolved.
Không tính tỷ số; không điền số thiếu.
"""
import datetime as dt, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
RAW_FS = ROOT / 'data/raw/public/fs_kcn_explorer_vndirect.json'
RAW_MK = ROOT / 'data/raw/public/market_kcn_explorer_vndirect.json'
OUT_DIR = ROOT / 'data/kcn/explorer'
SRC = 'VNDIRECT_FINFO'


def dump(p, o):
    p.write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print(p.relative_to(ROOT), round(p.stat().st_size / 1024, 1), 'KB')


def close(a, b):
    return abs(a - b) <= max(2.0, abs(b) * .02)


def main():
    raw = json.loads(RAW_FS.read_text(encoding='utf-8'))
    items = [i for i in raw['items'] if i['id'] != 'cip_old']
    cf = [i['id'] for i in items if i['model'] == 3]
    periods = sorted({p for t in raw['quarter'].values() for p in t})
    years = sorted({p[:4] for p in periods})
    data, shares_unused = {}, None
    checks = {'bs_recon': [], 'cf_unresolved': [], 'cf_ytd_derived': [], 'cf_standalone': 0, 'missing_latest': []}
    for t, q in raw['quarter'].items():
        rows = {i['id']: [None] * len(periods) for i in items}
        for n, p in enumerate(periods):
            for i in items:
                x = q.get(p, {}).get(str(i['code']))
                if x is not None:
                    rows[i['id']][n] = round(x * i.get('sign', 1) / 1e9, 3)
        # XDCB dở dang: mẫu cũ ghi ở mã 12300 (cip_old) khi cip trống
        for n, p in enumerate(periods):
            if rows['cip'][n] in (None, 0):
                x = q.get(p, {}).get('12300')
                if x not in (None, 0):
                    rows['cip'][n] = round(x / 1e9, 3)
        ann = raw.get('annual', {}).get(t, {})
        prev_state = None
        for y in years:
            idx = [periods.index(f'{y}Q{k}') for k in range(1, 5) if f'{y}Q{k}' in periods]
            if not idx or all(rows['cfo'][i] is None and rows['cfi'][i] is None for i in idx):
                continue
            a = ann.get(y, {}).get('32000')
            full = len(idx) == 4 and all(f'{y}Q{k}' in periods for k in range(1, 5))
            state = None
            if y == years[-1] and not (a is not None and full) and prev_state == 'q':
                state = 'q_assumed'  # năm đang chạy chưa có số năm: cùng cơ sở quý riêng như năm trước
            if a is not None and full:
                a /= 1e9
                qs = [rows['cfo'][i] for i in idx]
                if None not in qs:
                    if close(sum(qs), a):
                        state = 'q'
                    elif close(qs[3], a) and qs[0] != qs[1]:
                        state = 'ytd'
            prev_state = state
            if state in ('q', 'q_assumed'):
                checks['cf_standalone'] += 1
                if state == 'q_assumed':
                    checks.setdefault('cf_assumed_standalone', []).append({'ticker': t, 'year': y})
            elif state == 'ytd':
                checks['cf_ytd_derived'].append({'ticker': t, 'year': y})
                for k in cf:
                    cur = [rows[k][i] for i in idx]
                    new = [cur[0]] + [None if cur[j] is None or cur[j - 1] is None else round(cur[j] - cur[j - 1], 3) for j in range(1, 4)]
                    for j, i in enumerate(idx):
                        rows[k][i] = new[j]
            else:
                checks['cf_unresolved'].append({'ticker': t, 'year': y, 'annual_cfo': None if a is None else round(a, 1), 'quarters': len(idx)})
                for k in cf:
                    for i in idx:
                        rows[k][i] = None
        data[t] = rows
        last = periods[-1]
        if q.get(last) is None:
            checks['missing_latest'].append(t)
    keep = [{k: i[k] for k in ('id', 'name', 'kind')} for i in items]
    mk = json.loads(RAW_MK.read_text(encoding='utf-8'))
    fin = {'table': 'company_financials', 'unit': 'tỷ đồng', 'source_id': SRC, 'data_type': 'actual', 'captured': raw['captured'],
           'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'periods': periods, 'items': keep,
           'cf_basis': 'quý riêng lẻ (năm trước 2024: null vì số quý VNDirect không khớp số năm)', 'derived': {k: 'q = YTD_q - YTD_{q-1} (chỉ các mã-năm trong checks.cf_ytd_derived; quý 1 giữ nguyên)' for k in cf},
           'shares': {t: v.get('outstanding_shares') for t, v in mk['tickers'].items()}, 'shares_unit': 'cổ phiếu lưu hành, VNDirect 51004',
           'data': data, 'checks': checks, 'stale': raw.get('stale', []), 'missing': raw.get('missing', [])}
    dump(OUT_DIR / 'company_financials.json', fin)

    # Thị trường: P/E, P/B cuối tháng (ngày giao dịch cuối cùng của tháng), vốn hóa mới nhất, cổ tức theo năm, giá gần nhất
    months = sorted({d[:7] for v in mk['tickers'].values() for d in v['daily']})
    lastday = {m: max(d for v in mk['tickers'].values() for d in v['daily'] if d[:7] == m) for m in months}
    val = {'dates': [lastday[m] for m in months], 'tickers': {}}
    price, divs, mcap = {}, {}, {}
    for t, v in mk['tickers'].items():
        pe, pb = [], []
        for m in months:
            days = [d for d in v['daily'] if d[:7] == m]
            r = v['daily'][max(days)] if days else {}
            ok = lambda x: round(x, 2) if isinstance(x, (int, float)) and x > 0 else None
            pe.append(ok(r.get('pe'))); pb.append(ok(r.get('pb')))
        val['tickers'][t] = {'pe': pe, 'pb': pb}
        if v.get('last'):
            price[t] = {'date': v['last']['date'], 'close': v['last']['close_kvnd'], 'unit': 'nghìn VND'}
        if v['daily']:
            ld = max(v['daily'])
            m = v['daily'][ld].get('mcap')
            mcap[t] = {'date': ld, 'value': None if m is None else round(m / 1e9, 1)}
        divs[t] = sorted(({'year': d['div_year'], 'ex_date': d['ex_date'], 'cash_dps_vnd': d['cash_dps_vnd']} for d in v['dividends']), key=lambda d: d['ex_date'] or '')
    out = {'table': 'company_market_metrics', 'captured': mk['captured'], 'units': {'mcap': 'tỷ đồng', 'close': 'nghìn VND', 'cash_dps_vnd': 'VND/cổ phiếu'},
           'price': price, 'dividends': divs, 'valuation': val, 'mcap': {t: x['value'] for t, x in mcap.items()},
           'mcap_date': {t: x['date'] for t, x in mcap.items()}, 'stale': mk.get('stale', []), 'missing': mk.get('missing', []),
           'source_ids': {'valuation': 'VNDIRECT_RATIOS', 'dividends': 'VNDIRECT_EVENTS', 'price': 'VNDIRECT_STOCK_PRICES', 'mcap': 'VNDIRECT_RATIOS'},
           'sources': {'VNDIRECT_RATIOS': 'https://api-finfo.vndirect.com.vn/v4/ratios (51006 P/E, 51012 P/B, 51003 vốn hóa; cuối tháng)',
                       'VNDIRECT_EVENTS': 'https://api-finfo.vndirect.com.vn/v4/events (type DIVIDEND, cổ tức bằng tiền)',
                       'VNDIRECT_STOCK_PRICES': 'https://api-finfo.vndirect.com.vn/v4/stock_prices'},
           'note': 'P/E, P/B, vốn hóa theo VNDirect, cuối tháng; P/E, P/B ≤ 0 = null. Ngày cuối chuỗi là ngày giao dịch gần nhất của tháng hiện tại.'}
    dump(OUT_DIR / 'company_market_metrics.json', out)

    # Đối chiếu tổng tài sản = nợ + VCSH kỳ mới nhất của từng mã
    print('mã   kỳ      TS        Nợ        VCSH      lệch')
    for t, r in data.items():
        for n in range(len(periods) - 1, -1, -1):
            if r['total_assets'][n] is not None:
                a, l, e = r['total_assets'][n], r['liabilities'][n], r['equity'][n]
                gap = None if None in (l, e) else round(a - l - e, 2)
                print(f'{t:<5}{periods[n]}  {a:>10.1f}{(l or 0):>10.1f}{(e or 0):>10.1f}  {gap}')
                break
        else:
            print(t, 'không có BCĐ')
    print('thiếu', periods[-1] + ':', checks['missing_latest'], '| missing:', [m['ticker'] for m in out['missing']])
    print('cf:', checks['cf_standalone'], 'năm quý riêng;', len(checks['cf_ytd_derived']), 'năm lũy kế đã trừ;', len(checks['cf_unresolved']), 'năm null')


if __name__ == '__main__':
    sys.exit(main())
