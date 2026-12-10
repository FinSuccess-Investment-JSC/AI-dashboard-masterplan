#!/usr/bin/env python3
"""Sinh company_financials.json và company_market_metrics.json cho tab "Doanh nghiệp & Quỹ đất" (BĐS dân dụng).

  python scripts/fetch_re_explorer_fin.py [--since 2019-01-01] [--offline]

Nguồn: VNDirect finfo (công khai) financial_statements, ratios, events; tái dùng data/raw/public/fs_re_full_vndirect.json
(fetch_re_financials.py) cho 13 mã đã có, và data/valuation-daily/re.json cho P/E, P/B của 13 mã đó. Các mã còn lại tải mới.
Không bịa số: thiếu thì value = null. Định dạng {"table", "rows"}, mỗi row: ticker, period, metric, value, unit, data_type,
source_id, definition, note. Đơn vị tiền: tỷ đồng. --offline: chỉ dùng dữ liệu đã có trong repo/cache (không gọi API).
"""
import argparse, datetime as dt, json, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_power_financials as fpf  # noqa: E402
from re_fin_items import ITEMS as BASE_ITEMS  # noqa: E402
import re_explorer_overlay as overlay  # noqa: E402

TICKERS = ['VHM', 'NVL', 'KDH', 'NLG', 'DXG', 'PDR', 'DIG', 'CEO', 'HDG', 'HDC', 'NTL', 'TCH', 'VPI', 'AGG', 'TAL', 'KOS',
           'NRC', 'SCR', 'LDG', 'DPG', 'NBB', 'SJS', 'IJC', 'KHG', 'HQC', 'QCG', 'HPX', 'NHA', 'TIG', 'CRE', 'DXS', 'VRE']
EXTRA = [{'id': 'equity_owner', 'model': 1, 'code': 14100, 'kind': 'stock', 'name': 'Vốn chủ sở hữu (mục 410)'}]
ITEMS = BASE_ITEMS + [e for e in EXTRA if e['id'] not in {i['id'] for i in BASE_ITEMS}]
fpf.ITEMS = ITEMS
BASE = 'https://api-finfo.vndirect.com.vn/v4/'
RATIOS = BASE + 'ratios?q=code:{t}~itemCode:51006,51012,51003~reportDate:gte:2019-10-01&sort=reportDate:asc&size=9000&fields=itemCode,value,reportDate'
EVENTS = BASE + 'events?q=code:{t}~locale:VN~type:DIVIDEND~effectiveDate:gte:2019-01-01&size=999'
RAW_FS = ROOT / 'data/raw/public/fs_re_full_vndirect.json'
CACHE_FS = ROOT / 'data/raw/public/fs_re_explorer_vndirect.json'
CACHE_MK = ROOT / 'data/raw/public/market_re_explorer_vndirect.json'
OUT = ROOT / 'data/realestate/explorer'
FIRST, LAST = '2020Q1', '2026Q3'
SRC_FS, SRC_RT, SRC_EV, SRC_VD = 'VNDIRECT_FINFO_FS', 'VNDIRECT_FINFO_RATIOS', 'VNDIRECT_FINFO_EVENTS', 'VALUATION_DAILY_RE'
B = 1e9


def jload(p):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


def jwrite(p, o):
    p.write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


def pshift(p, n):
    y, q = int(p[:4]), int(p[5])
    i = y * 4 + q - 1 + n
    return f'{i // 4}Q{i % 4 + 1}'


def periods():
    out, p = [], FIRST
    while p <= LAST:
        out.append(p)
        p = pshift(p, 1)
    return out


def load_fs(offline, since):
    ids = {i['id']: str(i['code']) for i in ITEMS}
    raw, cache = jload(RAW_FS), jload(CACHE_FS)
    q, an, errs = {}, {}, []
    for t in TICKERS:
        if t in raw.get('quarter', {}) and 'equity_owner' not in ids:  # không dùng nhánh này
            pass
        src = cache.get('quarter', {}).get(t)
        if src is None and t in raw.get('quarter', {}) and all('14100' in v for v in list(raw['quarter'][t].values())[-3:]):
            q[t], an[t] = raw['quarter'][t], raw['annual'].get(t, {})
            continue
        if src is not None:
            q[t], an[t] = src, cache['annual'].get(t, {})
            continue
        if offline:
            errs.append({'ticker': t, 'error': 'offline, chưa có cache'})
            continue
        try:
            q[t], an[t] = fpf.fetch(t, since)
        except Exception as e:
            errs.append({'ticker': t, 'error': str(e)[:200]})
        time.sleep(0.2)
    jwrite(CACHE_FS, {'captured': dt.date.today().isoformat(), 'quarter': {t: q[t] for t in q}, 'annual': {t: an[t] for t in an}})
    return q, an, errs


def mk_fin(q, an):
    rows, missing = [], {}

    def add(t, p, m, v, unit, dtp, definition, note=None):
        rows.append({'ticker': t, 'period': p, 'metric': m, 'value': None if v is None else round(v, 4), 'unit': unit, 'data_type': dtp,
                     'source_id': SRC_FS, 'definition': definition, 'note': note})
    for t in TICKERS:
        d = q.get(t)
        if not d:
            missing[t] = 'không có BCTC quý'
            continue
        first = min([p for p in d if p >= FIRST] or [LAST])
        get = lambda p, c: (d.get(p) or {}).get(str(c))
        bn = lambda p, c: None if get(p, c) is None else get(p, c) / B
        # CFO/CFI: chỉ tin số quý khi tổng 4 quý khớp số năm (≤1%) hoặc kỳ 2026 chưa có số năm
        cf_ok = {}
        for y in range(2020, 2027):
            a = (an.get(t) or {}).get(str(y), {})
            ps = [f'{y}Q{k}' for k in range(1, 5)]
            if str(y) in an.get(t, {}) and a.get('32000') is not None and all(get(p, 32000) is not None for p in ps):
                s = sum(get(p, 32000) for p in ps)
                cf_ok[y] = abs(s - a['32000']) <= max(0.01 * abs(a['32000']), 1e9)
            else:
                cf_ok[y] = None if y == 2026 else False
        for p in periods():
            if p < first or p not in d:
                continue
            rev, gp, npp, np_, eq, nci, ta = (bn(p, c) for c in (21001, 23100, 23000, 23003, 14000, 14240, 12700))
            cash, sti = bn(p, 11100), bn(p, 11200)
            std, ltd = bn(p, 13110), bn(p, 13340)
            debt = None if std is None or ltd is None else std + ltd
            liquid = None if cash is None else cash + (sti or 0)
            netd = None if debt is None or liquid is None else debt - liquid
            add(t, p, 'revenue', rev, 'tỷ đồng', 'actual', 'Doanh thu thuần (mã 21001), quý riêng lẻ, BCTC hợp nhất')
            add(t, p, 'gross_profit', gp, 'tỷ đồng', 'actual', 'Lợi nhuận gộp (mã 23100)')
            add(t, p, 'npat_parent', npp, 'tỷ đồng', 'actual', 'LNST thuộc cổ đông công ty mẹ (mã 23000)')
            add(t, p, 'gpm', None if not rev or gp is None else gp / rev * 100, '%', 'calculated', 'Lợi nhuận gộp / doanh thu thuần quý', 'công thức')
            add(t, p, 'npm', None if not rev or npp is None else npp / rev * 100, '%', 'calculated', 'LNST cổ đông mẹ / doanh thu thuần quý', 'công thức')
            # TTM
            ps4 = [pshift(p, -k) for k in range(4)]
            ok = all(get(x, 23000) is not None for x in ps4)
            ttm = sum(get(x, 23000) for x in ps4) / B if ok else None
            ttm_all = sum(get(x, 23003) for x in ps4) / B if all(get(x, 23003) is not None for x in ps4) else None
            p0 = pshift(p, -4)
            eq0, nci0, ta0 = bn(p0, 14000), bn(p0, 14240), bn(p0, 12700)
            eqp = None if eq is None or nci is None else eq - nci
            eqp0 = None if eq0 is None or nci0 is None else eq0 - nci0
            roe = None if ttm is None or eqp is None or eqp0 is None or eqp + eqp0 <= 0 else ttm / ((eqp + eqp0) / 2) * 100
            roa = None if ttm_all is None or ta is None or ta0 is None else ttm_all / ((ta + ta0) / 2) * 100
            add(t, p, 'roe_ttm', roe, '%', 'calculated', 'LNST cổ đông mẹ 4 quý / bình quân (VCSH trừ lợi ích CĐKKS) cuối kỳ và cùng kỳ năm trước', 'null nếu thiếu 4 quý hoặc kỳ so sánh')
            add(t, p, 'roa_ttm', roa, '%', 'calculated', 'LNST hợp nhất 4 quý / bình quân tổng tài sản cuối kỳ và cùng kỳ năm trước', 'null nếu thiếu 4 quý hoặc kỳ so sánh')
            add(t, p, 'cash', cash, 'tỷ đồng', 'actual', 'Tiền và tương đương tiền (mã 11100)')
            add(t, p, 'st_invest', sti, 'tỷ đồng', 'actual', 'Đầu tư tài chính ngắn hạn (mã 11200, gồm tiền gửi có kỳ hạn)')
            add(t, p, 'debt', debt, 'tỷ đồng', 'actual', 'Vay và nợ thuê tài chính ngắn + dài hạn (mã 13110 + 13340); gồm trái phiếu phát hành, chưa gồm trái phiếu chuyển đổi/nợ khác nếu BCTC xếp ở khoản khác', 'chưa tách ngân hàng và trái phiếu')
            add(t, p, 'net_debt', netd, 'tỷ đồng', 'calculated', 'Nợ vay - (tiền + đầu tư tài chính ngắn hạn)', 'âm = tiền ròng')
            add(t, p, 'net_debt_equity', None if netd is None or not eq or eq <= 0 else netd / eq, 'lần', 'calculated', 'Nợ ròng / vốn chủ sở hữu hợp nhất (mã 14000)')
            add(t, p, 'equity', eq, 'tỷ đồng', 'actual', 'Vốn chủ sở hữu gồm lợi ích CĐKKS (mã 14000)')
            add(t, p, 'total_assets', ta, 'tỷ đồng', 'actual', 'Tổng tài sản (mã 12700)')
            add(t, p, 'adv_customers', bn(p, 13130), 'tỷ đồng', 'actual', 'Người mua trả tiền trước ngắn hạn (mã 13130), số dư BCĐKT cuối kỳ', 'không đồng nghĩa doanh số chưa ghi nhận')
            ue_s, ue_l = bn(p, 13199), bn(p, 13197)
            add(t, p, 'unearned_revenue', None if ue_s is None and ue_l is None else (ue_s or 0) + (ue_l or 0), 'tỷ đồng', 'actual', 'Doanh thu chưa thực hiện ngắn + dài hạn (mã 13199 + 13197)')
            add(t, p, 'inventory', bn(p, 11400), 'tỷ đồng', 'actual', 'Hàng tồn kho ròng (mã 11400)', 'tổng hàng tồn kho, chưa tách BĐS dở dang/hoàn thành/quyền SDĐ (chỉ có ở thuyết minh)')
            ok_cf = ok_capex = cf_ok.get(int(p[:4]))
            add(t, p, 'capex', None if bn(p, 32100) is None or ok_capex is False else -bn(p, 32100), 'tỷ đồng', 'actual', 'Tiền chi mua sắm, xây dựng TSCĐ và tài sản dài hạn khác (mã 32100), đổi thành số dương')
            add(t, p, 'wip_lt', bn(p, 12450), 'tỷ đồng', 'actual', 'Chi phí SXKD dở dang dài hạn (mã 12450)')
            add(t, p, 'inv_property', bn(p, 12400), 'tỷ đồng', 'actual', 'Bất động sản đầu tư (mã 12400)')
            for m, c, df in (('cfo', 32000, 'LCTT thuần từ hoạt động kinh doanh (mã 32000)'), ('cfi', 33000, 'LCTT thuần từ hoạt động đầu tư (mã 33000)')):
                v = bn(p, c) if ok_cf is not False else None
                add(t, p, m, v, 'tỷ đồng', 'actual', df, None if ok_cf else ('số quý không khớp số năm (lũy kế/không phải quý riêng), để null' if ok_cf is False else 'năm chưa có số năm để đối chiếu'))
            fcf = None
            if ok_cf is not False and bn(p, 32000) is not None and bn(p, 32100) is not None:
                fcf = bn(p, 32000) + bn(p, 32100)
            add(t, p, 'fcf', fcf, 'tỷ đồng', 'calculated', 'CFO + tiền chi mua sắm, xây dựng TSCĐ và tài sản dài hạn khác (mã 32100, số âm)', 'chi đầu tư BĐS để bán nằm trong CFO (hàng tồn kho), không trong capex')
        for m, df in (('inv_wip_bds', 'BĐS dở dang (thuyết minh hàng tồn kho)'), ('inv_finished_bds', 'BĐS hoàn thành (thuyết minh hàng tồn kho)'),
                      ('inv_land_use_right', 'Quyền sử dụng đất để bán (thuyết minh hàng tồn kho)')):
            rows.append({'ticker': t, 'period': LAST, 'metric': m, 'value': None, 'unit': 'tỷ đồng', 'data_type': 'actual', 'source_id': SRC_FS,
                         'definition': df, 'note': 'chưa có: VNDirect/Vietcap chỉ cho hàng tồn kho tổng, cần nhập tay từ thuyết minh BCTC (staging)'})
    return rows, missing


def pq(date):
    return f'{date[:4]}Q{(int(date[5:7]) - 1) // 3 + 1}'


def mk_market(offline):
    cache = jload(CACHE_MK)
    vd = jload(ROOT / 'data/valuation-daily/re.json')
    rows, missing, stale = [], {}, []
    for t in TICKERS:
        daily, divs = {}, None
        if t in vd.get('tickers', {}):
            for i, dte in enumerate(vd['dates']):
                for k in ('pe', 'pb'):
                    v = vd['tickers'][t].get(k, [None] * 0)
                    if i < len(v) and v[i] is not None:
                        daily.setdefault(dte, {})[k] = v[i]
        ent = cache.get(t)
        if ent is None and not offline:
            try:
                ent = {'daily': {}, 'dividends': []}
                for r in fpf.http(RATIOS.format(t=t))['data']:
                    k = {'51006': 'pe', '51012': 'pb', '51003': 'mcap'}[str(int(float(r['itemCode'])))]
                    ent['daily'].setdefault(r['reportDate'], {})[k] = r['value']
                ent['dividends'] = [{'ex_date': e.get('effectiveDate'), 'pay_date': e.get('actualDate') or e.get('expiredDate'), 'dps': e.get('dividend'),
                                     'div_year': e.get('divYear'), 'note': e.get('note')} for e in fpf.http(EVENTS.format(t=t))['data']]
                time.sleep(0.2)
            except Exception as e:
                stale.append({'ticker': t, 'error': str(e)[:200]})
                ent = None
        if ent:
            cache[t] = ent
            for dte, v in ent['daily'].items():
                for k in ('pe', 'pb'):  # ưu tiên valuation-daily nếu đã có
                    if k in v and dte not in daily:
                        daily[dte] = dict(daily.get(dte, {}), **{k: v[k]})
                    elif k in v and k not in daily.get(dte, {}):
                        daily[dte][k] = v[k]
            divs = ent['dividends']
        if not daily:
            missing[t] = 'không có P/E, P/B, vốn hóa'
        by_q = {}
        for dte in sorted(daily):
            by_q[pq(dte)] = (dte, daily[dte])
        mc = {}
        for dte, v in ((ent or {}).get('daily') or {}).items():
            if 'mcap' in v:
                mc[dte] = v['mcap']
        mcq = {pq(d): (d, mc[d]) for d in sorted(mc)}
        for p in periods():
            dte, v = by_q.get(p, (None, {}))
            for m, un, df in (('pe', 'lần', 'P/E (giá / EPS 4 quý gần nhất), giá trị cuối quý'), ('pb', 'lần', 'P/B, giá trị cuối quý')):
                x = v.get(m)
                rows.append({'ticker': t, 'period': p, 'metric': m, 'value': x if x is None else round(x, 4), 'unit': un, 'data_type': 'actual',
                             'source_id': SRC_VD if t in vd.get('tickers', {}) else SRC_RT, 'definition': df, 'as_of_date': dte, 'note': None if x is not None else 'không có số công bố'})
            md, mv = mcq.get(p, (None, None))
            rows.append({'ticker': t, 'period': p, 'metric': 'market_cap', 'value': None if mv is None else round(mv / B, 2), 'unit': 'tỷ đồng', 'data_type': 'actual',
                         'source_id': SRC_RT, 'definition': 'Vốn hóa thị trường cuối quý (VNDirect ratios 51003)', 'as_of_date': md, 'note': None if mv is not None else 'không có số công bố'})
        if daily:
            dl = max(daily)
            for m in ('pe', 'pb'):
                rows.append({'ticker': t, 'period': 'latest', 'metric': m, 'value': daily[dl].get(m), 'unit': 'lần', 'data_type': 'actual', 'source_id': SRC_VD if t in vd.get('tickers', {}) else SRC_RT,
                             'definition': 'Giá trị ngày gần nhất', 'as_of_date': dl, 'note': None})
        if mc:
            ml = max(mc)
            rows.append({'ticker': t, 'period': 'latest', 'metric': 'market_cap', 'value': round(mc[ml] / B, 2), 'unit': 'tỷ đồng', 'data_type': 'actual', 'source_id': SRC_RT,
                         'definition': 'Vốn hóa ngày gần nhất', 'as_of_date': ml, 'note': None})
        for dv in divs or []:
            if dv.get('ex_date') and dv.get('dps'):  # dividend = đồng/cổ phiếu (cổ tức tiền mặt); cổ tức cổ phiếu không có số này
                rows.append({'ticker': t, 'period': pq(dv['ex_date']), 'metric': 'cash_dps_vnd', 'value': dv['dps'], 'unit': 'VND/cổ phiếu', 'data_type': 'actual', 'source_id': SRC_EV,
                             'definition': 'Cổ tức tiền mặt theo ngày giao dịch không hưởng quyền', 'ex_date': dv['ex_date'], 'pay_date': dv.get('pay_date'), 'dividend_year': dv.get('div_year'), 'note': dv.get('note')})
    jwrite(CACHE_MK, cache)
    return rows, missing, stale


FIN_COLS = {'revenue': ('revenue_bn', 1), 'gross_profit': ('gross_profit_bn', 1), 'npat_parent': ('npat_parent_bn', 1), 'total_assets': ('total_assets_bn', 1),
            'equity': ('equity_bn', 1), 'cash': ('cash_bn', 1), 'st_invest': ('st_invest_bn', 1), 'debt': ('debt_total_bn', 1), 'net_debt': ('net_debt_bn', 1),
            'net_debt_equity': ('net_debt_equity', 1), 'adv_customers': ('buyer_prepay_bn', 1), 'inventory': ('inventory_bn', 1),
            'unearned_revenue': ('unearned_rev_bn', 1), 'cfo': ('cfo_bn', 1), 'cfi': ('cfi_bn', 1), 'fcf': ('fcf_bn', 1), 'capex': ('capex_bn', 1),
            'roe_ttm': ('roe', 0.01), 'roa_ttm': ('roa', 0.01), 'gpm': ('gpm', 0.01), 'npm': ('npm', 0.01), 'wip_lt': ('wip_lt_bn', 1), 'inv_property': ('inv_property_bn', 1)}
NULL_COLS = ['debt_bank_bn', 'debt_bond_bn', 'inv_wip_bn', 'inv_finished_bn', 'inv_land_bn', 'capitalized_interest_bn']


def wide_fin(rows):
    out, defs, notes = {}, {}, {}
    for r in rows:
        if r['metric'] not in FIN_COLS:
            continue
        col, k = FIN_COLS[r['metric']]
        o = out.setdefault((r['ticker'], r['period']), {'ticker': r['ticker'], 'period': r['period'], 'basis': 'Q', **{c: None for c in [v[0] for v in FIN_COLS.values()] + NULL_COLS}})
        o[col] = None if r['value'] is None else (round(r['value'] * k, 6) if k != 1 else r['value'])
        defs[col] = r['definition']
    res = []
    for o in out.values():
        o.update({'published': None, 'data_type': 'actual', 'source_id': SRC_FS, 'definition': 'Số liệu BCTC hợp nhất quý (VNDirect finfo); cột calculated xem definitions',
                  'note': 'số null = nguồn không có/không đáng tin; debt_bank_bn, debt_bond_bn, inv_*_bn, capitalized_interest_bn chưa có từ API (thuyết minh)'})
        if o.get('revenue_bn') is not None and o['revenue_bn'] < 0:
            # Doanh thu thuần quý âm: số do VNDirect ghi đúng như nguồn (không phải lỗi tách lũy kế), thường do hoàn/hủy hợp đồng, hàng bán bị trả lại hoặc điều chỉnh kỳ.
            # Giữ nguyên số gốc để không giấu; tỷ lệ gpm/npm không có ý nghĩa nên đặt null. Cần đối chiếu BCTC gốc.
            o['gpm'] = o['npm'] = None
            o['note'] += '; DOANH THU QUÝ ÂM theo nguồn VNDirect (hoàn/hủy hợp đồng hoặc điều chỉnh), giữ nguyên số gốc, chưa đối chiếu BCTC gốc; gpm/npm để null, không dùng để tính tăng trưởng'
        res.append(o)
    defs.update({'debt_bank_bn': 'chưa có (cần thuyết minh vay)', 'debt_bond_bn': 'chưa có (cần thuyết minh vay)', 'inv_wip_bn': 'BĐS dở dang, thuyết minh hàng tồn kho: chưa có',
                 'inv_finished_bn': 'BĐS hoàn thành, thuyết minh: chưa có', 'inv_land_bn': 'Quyền SDĐ để bán, thuyết minh: chưa có', 'capitalized_interest_bn': 'thuyết minh: chưa có'})
    return res, defs


def wide_mk(rows):
    out, divs = {}, []
    cm = {'pe': 'pe_ttm', 'pb': 'pb', 'market_cap': 'market_cap_bn'}
    for r in rows:
        if r['metric'] == 'cash_dps_vnd':
            divs.append({'ticker': r['ticker'], 'period': r['period'], 'as_of': None, 'market_cap_bn': None, 'pe_ttm': None, 'pb': None, 'p_rnav': None, 'cash_dps_vnd': r['value'],
                         'ex_date': r['ex_date'], 'pay_date': r['pay_date'], 'dividend_year': r['dividend_year'], 'data_type': 'actual', 'published': None, 'source_id': SRC_EV,
                         'definition': 'Cổ tức tiền mặt VND/cổ phiếu theo ngày giao dịch không hưởng quyền (VNDirect events)', 'note': r['note']})
            continue
        o = out.setdefault((r['ticker'], r['period']), {'ticker': r['ticker'], 'period': None if r['period'] == 'latest' else r['period'], 'as_of': None, 'market_cap_bn': None, 'pe_ttm': None, 'pb': None,
                           'p_rnav': None, 'cash_dps_vnd': None, 'ex_date': None, 'pay_date': None, 'dividend_year': None, 'data_type': 'actual', 'published': None,
                           'source_id': r['source_id'], 'definition': 'P/E, P/B cuối kỳ (VNDirect ratios 51006, 51012; ticker có trong valuation-daily/re.json lấy từ đó); vốn hóa ratios 51003', 'note': None})
        o[cm[r['metric']]] = r['value']
        if r.get('as_of_date'):
            o['as_of'] = r['as_of_date']
    res = [o for o in out.values() if o['as_of']] + divs
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2019-01-01')
    ap.add_argument('--offline', action='store_true')
    a = ap.parse_args()
    q, an, errs = load_fs(a.offline, a.since)
    frows, fmiss = mk_fin(q, an)
    frows, fdefs = wide_fin(frows)
    frows = overlay.apply_overlay('company_financials', frows, OUT)  # giữ cột nhập tay (thuyết minh) đã nạp từ staging
    mrows, mmiss, mstale = mk_market(a.offline)
    mrows = overlay.apply_overlay('company_market_metrics', wide_mk(mrows), OUT)  # cổ tức/P-RNAV nhập tay
    cap = dt.date.today().isoformat()
    srcs = [{'source_id': SRC_FS, 'title': 'VNDirect finfo financial_statements (BCTC hợp nhất theo quý)', 'publisher': 'VNDirect', 'doc_type': 'BCTC', 'url': BASE + 'financial_statements', 'accessed': cap},
            {'source_id': SRC_RT, 'title': 'VNDirect finfo ratios (P/E 51006, P/B 51012, vốn hóa 51003)', 'publisher': 'VNDirect', 'doc_type': 'IR', 'url': BASE + 'ratios', 'accessed': cap},
            {'source_id': SRC_EV, 'title': 'VNDirect finfo events (cổ tức tiền mặt)', 'publisher': 'VNDirect', 'doc_type': 'CBTT', 'url': BASE + 'events', 'accessed': cap},
            {'source_id': SRC_VD, 'title': 'data/valuation-daily/re.json (P/E, P/B ngày, VNDirect ratios)', 'publisher': 'VNDirect', 'doc_type': 'IR', 'url': BASE + 'ratios', 'accessed': cap}]
    jwrite(OUT / 'company_financials.json', {'table': 'company_financials', 'captured': cap, 'unit': 'tỷ đồng', 'periods': periods(), 'sources': srcs[:1], 'definitions': fdefs, 'missing': fmiss, 'errors': errs, 'rows': frows})
    jwrite(OUT / 'company_market_metrics.json', {'table': 'company_market_metrics', 'captured': cap, 'sources': srcs[1:], 'missing': mmiss, 'errors': mstale, 'rows': mrows})
    print(len(frows), 'dòng tài chính;', len(mrows), 'dòng thị trường; thiếu BCTC:', fmiss, '; thiếu thị trường:', mmiss, '; lỗi:', errs, mstale)


if __name__ == '__main__':
    sys.exit(main())
