#!/usr/bin/env python3
"""Tải BCTC quý + giá/định giá/cổ tức của 21 mã cho tab "Doanh nghiệp & Quỹ đất" (BĐS KCN › Bức tranh ngành).

  python scripts/fetch_kcn_explorer_fin.py [--since 2019-01-01]

Ghi:
  data/raw/public/fs_kcn_explorer_vndirect.json   BCTC quý/năm (đồng) theo mã khoản mục VNDirect finfo, ITEMS của KCN + khoản mục thêm
  data/raw/public/market_kcn_explorer_vndirect.json  P/E, P/B, vốn hóa theo ngày (mọi mã), cổ tức tiền mặt, giá đóng cửa gần nhất
Tái dùng fetch_power_financials.fetch (không sửa script cũ). Mã lỗi giữ dữ liệu lần trước và ghi vào 'stale'; mã không có dữ liệu ghi vào 'missing'.
Nguồn: https://api-finfo.vndirect.com.vn/v4/{financial_statements,ratios,events,stock_prices}
"""
import argparse, datetime as dt, json, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_power_financials as fpf  # noqa: E402
from kcn_fin_items import ITEMS as KCN_ITEMS  # noqa: E402

BASE = 'https://api-finfo.vndirect.com.vn/v4/'
TICKERS = ['KBC', 'IDC', 'VGC', 'BCM', 'SIP', 'SZC', 'NTC', 'LHG', 'GVR', 'PHR', 'DPR', 'D2D', 'TIP', 'SZL', 'SNZ',
           'ITA', 'TID', 'SZG', 'HPI', 'IDV', 'DTD']
# Khoản mục thêm (mã kiểm trên KBC, IDC, BCM, GVR, D2D, SZL quý 3/2026, 09/12/2026)
EXTRA = [
    {'id': 'trading_sec', 'model': 1, 'code': 11210, 'kind': 'stock', 'name': 'Chứng khoán kinh doanh'},
    {'id': 'htm_st', 'model': 1, 'code': 412320, 'kind': 'stock', 'name': 'Đầu tư nắm giữ đến ngày đáo hạn ngắn hạn (tiền gửi có kỳ hạn)'},
    {'id': 'lt_invest', 'model': 1, 'code': 12500, 'kind': 'stock', 'name': 'Đầu tư tài chính dài hạn'},
    {'id': 'inv_assoc', 'model': 1, 'code': 12520, 'kind': 'stock', 'name': 'Đầu tư vào công ty liên doanh, liên kết'},
    {'id': 'equity_owner', 'model': 1, 'code': 14100, 'kind': 'stock', 'name': 'Vốn chủ sở hữu (mục 410)'},
]
ITEMS = KCN_ITEMS + [e for e in EXTRA if e['id'] not in {i['id'] for i in KCN_ITEMS}]
fpf.ITEMS = ITEMS  # fetch() đọc ITEMS toàn cục của module power
OUT_FS = ROOT / 'data/raw/public/fs_kcn_explorer_vndirect.json'
OUT_MK = ROOT / 'data/raw/public/market_kcn_explorer_vndirect.json'
RATIOS = BASE + 'ratios?q=code:{t}~itemCode:51006,51012,51003~reportDate:gte:2018-01-01&sort=reportDate:asc&size=9000&fields=itemCode,value,reportDate'
EVENTS = BASE + 'events?q=code:{t}~locale:VN~type:DIVIDEND~effectiveDate:gte:2015-01-01&size=999'
PRICE = BASE + 'stock_prices?q=code:{t}&size=2&sort=date:desc'
SHARES = BASE + 'ratios?q=code:{t}~itemCode:51004,51025~reportDate:gte:2026-01-01&sort=reportDate:desc&size=10&fields=itemCode,value,reportDate'


def load(p):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


def write(p, obj):
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


def market(t):
    daily = {}
    for r in fpf.http(RATIOS.format(t=t))['data']:
        k = {'51006': 'pe', '51012': 'pb', '51003': 'mcap'}[str(int(float(r['itemCode'])))]
        daily.setdefault(r['reportDate'], {})[k] = r['value']
    divs = [{'ex_date': e.get('effectiveDate'), 'pay_date': e.get('actualDate') or e.get('expiredDate'), 'div_year': e.get('divYear'),
             'cash_dps_vnd': e.get('dividend'), 'note': e.get('note'), 'news_id': e.get('newsId')}
            for e in fpf.http(EVENTS.format(t=t))['data']]
    px = fpf.http(PRICE.format(t=t))['data']
    last = {'date': px[0]['date'], 'close_kvnd': px[0]['close'], 'adj_close_kvnd': px[0].get('adClose')} if px else None
    sh = fpf.http(SHARES.format(t=t))['data']
    shares = next((x['value'] for x in sh if str(int(float(x['itemCode']))) == '51004'), None)
    return {'daily': dict(sorted(daily.items())), 'dividends': divs, 'last': last, 'outstanding_shares': shares}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2019-01-01')
    a = ap.parse_args()
    ofs, omk = load(OUT_FS), load(OUT_MK)
    q, an, mk, stale, missing = {}, {}, {}, [], []
    for t in TICKERS:
        try:
            q[t], an[t] = fpf.fetch(t, a.since)
            if not q[t]:
                raise ValueError('không có dữ liệu quý')
        except Exception as e:
            if t in ofs.get('quarter', {}):
                q[t], an[t] = ofs['quarter'][t], ofs.get('annual', {}).get(t, {})
                stale.append({'ticker': t, 'part': 'fs', 'error': str(e)[:200]})
            else:
                missing.append({'ticker': t, 'part': 'fs', 'error': str(e)[:200]})
        try:
            mk[t] = market(t)
            if not mk[t]['daily']:
                raise ValueError('không có P/E, P/B')
        except Exception as e:
            if t in omk.get('tickers', {}):
                mk[t] = omk['tickers'][t]
                stale.append({'ticker': t, 'part': 'market', 'error': str(e)[:200]})
            else:
                missing.append({'ticker': t, 'part': 'market', 'error': str(e)[:200]})
        print(t, len(q.get(t, {})), 'quý;', len(mk.get(t, {}).get('daily', {})), 'ngày;', len(mk.get(t, {}).get('dividends', [])), 'cổ tức', file=sys.stderr)
        time.sleep(0.2)
    cap = dt.date.today().isoformat()
    write(OUT_FS, {'captured': cap, 'source': 'VNDirect finfo · financial_statements (BCTC hợp nhất; quý, năm)', 'url': BASE + 'financial_statements',
                   'unit': 'VND', 'since': a.since, 'items': ITEMS, 'quarter': q, 'annual': an, 'stale': stale, 'missing': missing})
    write(OUT_MK, {'captured': cap, 'source': 'VNDirect finfo · ratios (51006 P/E, 51012 P/B, 51003 vốn hóa; theo ngày), events (type DIVIDEND), stock_prices',
                   'urls': {'ratios': BASE + 'ratios', 'events': BASE + 'events', 'prices': BASE + 'stock_prices'},
                   'units': {'mcap': 'VND', 'cash_dps_vnd': 'VND/cổ phiếu', 'close_kvnd': 'nghìn VND'}, 'tickers': mk, 'stale': stale, 'missing': missing})
    print('xong:', len(q), 'mã BCTC;', len(stale), 'stale;', len(missing), 'missing')


if __name__ == '__main__':
    sys.exit(main())
