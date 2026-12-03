#!/usr/bin/env python3
"""Dựng data/power-consensus.js (window.POWER_CONSENSUS) cho tab Điện › Tài chính ngành › Định giá · Consensus (03/12/2026).

Đầu vào, không gõ tay số nào:
  - data/raw/wi/power-consensus/*.json  WiData co_reports (giá mục tiêu, khuyến nghị, dự phóng LNST của CTCK) và co_plans (kế hoạch ĐHĐCĐ),
    lưu nguyên văn bằng scripts/wi_capture_session.py --endpoint co_reports,co_plans
  - data/company-valuation.json  giá, P/E, P/B, vốn hóa theo phiên
  - data/valuation-history.json  P/B từng mã theo tuần từ 2018
  - data/company-quarterly.json  danh sách 18 doanh nghiệp điện niêm yết và nhóm

Quy tắc (ghi cả trong phần "Dữ liệu & phương pháp" của trang):
  - Mỗi (mã, CTCK) lấy báo cáo doanh nghiệp MỚI NHẤT trong 180 ngày gần nhất; giá mục tiêu (GMT) dùng bản đã điều chỉnh nếu có.
  - Mã "có đồng thuận" = từ 2 CTCK cùng có GMT; mã chỉ 1 CTCK vẫn vẽ nhưng tô xám và không vào số trung vị.
  - Upside = GMT trung vị ÷ giá đóng cửa − 1. P/B tại GMT = P/B hiện tại × GMT ÷ giá. P/E forward 2026 = vốn hóa ÷ LNST 2026 dự phóng trung vị.
  - P/B ngành = P/B gộp 18 mã, quyền số = vốn chủ sở hữu hiện tại suy từ vốn hóa ÷ P/B; mã chưa niêm yết ở tuần đó thì bỏ khỏi tuần đó.
"""
import json
import statistics
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'power-consensus'
OUT = ROOT / 'data' / 'power-consensus.js'
WINDOW_DAYS = 180
MIN_CTCK = 2
GROUPS = ['Nhiệt điện', 'Thủy điện & đa ngành', 'Năng lượng tái tạo', 'Lưới, xây lắp & thiết bị']


def table(resp):
    d = resp.get('data') if isinstance(resp, dict) else None
    if isinstance(d, dict) and 'cot' in d:
        return [dict(zip(d['cot'], r)) for r in d['dong']]
    return d if isinstance(d, list) else []


def load_raw():
    reports, plans = [], {}
    for f in sorted(RAW.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        ep = cap['input'].get('endpoint_name')
        rows = table(cap['response'])
        if ep == 'co_reports':
            reports += rows
        elif ep == 'co_plans':
            for r in rows:
                plans[(r['symbol'], r['year'])] = r
    return reports, plans


def med(v):
    v = [x for x in v if x is not None]
    return statistics.median(v) if v else None


def main():
    reports, plans = load_raw()
    cv = json.loads((ROOT / 'data' / 'company-valuation.json').read_text(encoding='utf-8'))
    vh = json.loads((ROOT / 'data' / 'valuation-history.json').read_text(encoding='utf-8'))
    cq = json.loads((ROOT / 'data' / 'company-quarterly.json').read_text(encoding='utf-8'))
    firms = [(c['symbol'], c['group']) for c in cq['companies'] if c.get('sector') == 'power']
    as_of = max(r['recommendation_date'] for r in reports) if reports else cv['latest_observation']
    as_of = max(as_of, cv['latest_observation'])
    since = (date.fromisoformat(as_of) - timedelta(days=WINDOW_DAYS)).isoformat()

    # Báo cáo mới nhất của từng (mã, CTCK) trong cửa sổ.
    latest = {}
    for r in sorted(reports, key=lambda r: (r['recommendation_date'], r.get('report_title') or '')):
        if r['recommendation_date'] < since or r['recommendation_date'] > as_of:
            continue
        latest[(r['symbol'], r['source'])] = r

    companies = []
    for sym, grp in firms:
        v = cv['companies'].get(sym) or {}
        close, pe, pb, cap = v.get('close'), v.get('pe'), v.get('pb'), v.get('market_cap')
        reps = sorted((r for (s, _), r in latest.items() if s == sym), key=lambda r: r['recommendation_date'], reverse=True)
        gmt = [((r.get('target_price_adjusted') or r.get('target_price')) / 1000.0, r) for r in reps if (r.get('target_price_adjusted') or r.get('target_price'))]
        g = [x for x, _ in gmt]
        n = len(g)
        recs = defaultdict(int)
        for r in reps:
            recs[r['recommendation']] += 1
        lnst = [r['net_income_forecast'] for r in reps if r.get('net_income_forecast') is not None]
        gm = med(g) if g else None
        lm = med(lnst) if lnst else None
        plan = plans.get((sym, 2026)) or {}
        companies.append({
            'ticker': sym, 'group': grp, 'close': close, 'pe': pe, 'pb': pb, 'market_cap': cap, 'val_date': v.get('date'),
            'n_ctck': n, 'consensus': n >= MIN_CTCK,
            'rec': {'mua': recs['MUA'], 'trung_lap': recs['TRUNG LẬP'], 'ban': recs['BÁN'], 'khac': recs['KHÁC']},
            'gmt': round(gm, 3) if gm is not None else None, 'gmt_low': round(min(g), 3) if g else None, 'gmt_high': round(max(g), 3) if g else None,
            'upside': round((gm / close - 1) * 100, 2) if gm and close else None,
            'pb_target': round(pb * gm / close, 3) if gm and close and pb else None,
            'lnst26f': round(lm, 1) if lm is not None else None, 'n_lnst': len(lnst),
            'pe_fwd': round(cap / lm, 2) if lm and lm > 0 and cap else None,
            'plan_lnst26': plan.get('planned_profit_after_tax'),
            'reports': [{'ctck': r['source'], 'date': r['recommendation_date'], 'rec': r['recommendation'], 'title': r.get('report_title'),
                         'gmt': round((r.get('target_price_adjusted') or r.get('target_price')) / 1000.0, 3) if (r.get('target_price_adjusted') or r.get('target_price')) else None,
                         'lnst26f': r.get('net_income_forecast'), 'lnst27f': r.get('net_income_forecast_n1')} for r in reps],
        })

    # P/B ngành theo tuần: trung bình P/B các mã quyền số = vốn chủ sở hữu hiện tại (vốn hóa ÷ P/B).
    weight = {c['ticker']: c['market_cap'] / c['pb'] for c in companies if c['market_cap'] and c['pb'] and c['pb'] > 0}
    hist = {s: {d: pbv for d, pev, pbv in vh['tickers'].get(s, []) if pbv and pbv > 0} for s in weight}
    dates = sorted({d for h in hist.values() for d in h})
    series = []
    for d in dates:
        ws = [(weight[s], hist[s][d]) for s in weight if d in hist[s]]
        if len(ws) >= 6:
            series.append([d, round(sum(w * p for w, p in ws) / sum(w for w, _ in ws), 3), len(ws)])
    # Điểm mới nhất theo phiên (company-valuation) nếu mới hơn tuần cuối.
    if series and cv['latest_observation'] > series[-1][0]:
        ws = [(weight[s], cv['companies'][s]['pb']) for s in weight if cv['companies'].get(s, {}).get('pb')]
        series.append([cv['latest_observation'], round(sum(w * p for w, p in ws) / sum(w for w, _ in ws), 3), len(ws)])

    cov = [c for c in companies if c['consensus'] and c['pb_target']]
    wsum = sum(weight[c['ticker']] for c in cov) or 1
    pb_now_cov = sum(weight[c['ticker']] * c['pb'] for c in cov) / wsum if cov else None
    pb_tgt_cov = sum(weight[c['ticker']] * c['pb_target'] for c in cov) / wsum if cov else None
    # P/E TTM ngành gộp: tổng vốn hóa ÷ tổng lợi nhuận TTM (vốn hóa ÷ P/E), mã lỗ bỏ.
    pe_pairs = [(c['market_cap'], c['market_cap'] / c['pe']) for c in companies if c['market_cap'] and c['pe'] and c['pe'] > 0]
    pe_sector = sum(m for m, _ in pe_pairs) / sum(e for _, e in pe_pairs) if pe_pairs else None
    pb_all = sum(weight[s] * cv['companies'][s]['pb'] for s in weight if cv['companies'].get(s, {}).get('pb')) / sum(weight.values())

    out = {
        'schema': 1, 'as_of': as_of, 'window_days': WINDOW_DAYS, 'min_ctck': MIN_CTCK, 'valuation_date': cv['latest_observation'],
        'source': 'WiData co_reports (CTCK), co_plans (kế hoạch ĐHĐCĐ); giá, P/E, P/B, vốn hóa theo phiên',
        'groups': GROUPS, 'companies': companies,
        'sector': {'pb_series': series, 'pb_now': round(pb_all, 3), 'pe_ttm': round(pe_sector, 2) if pe_sector else None,
                   'pb_now_covered': round(pb_now_cov, 3) if pb_now_cov else None, 'pb_target_covered': round(pb_tgt_cov, 3) if pb_tgt_cov else None,
                   'covered_n': len(cov), 'covered_cap_pct': round(sum(c['market_cap'] for c in cov) / sum(c['market_cap'] for c in companies if c['market_cap']) * 100, 1) if cov else None,
                   'target_date': f'{date.fromisoformat(as_of).year}-12-31'},
    }
    OUT.write_text('window.POWER_CONSENSUS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'{len(companies)} mã, {sum(c["n_ctck"] > 0 for c in companies)} mã có GMT, {len(cov)} mã đủ đồng thuận; P/B ngành {pb_all:.2f}x; {len(series)} điểm tuần; as_of {as_of}')


if __name__ == '__main__':
    main()
