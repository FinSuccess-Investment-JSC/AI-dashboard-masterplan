#!/usr/bin/env python3
"""Dựng data/consensus-<ngành>.js (window.SECTOR_CONSENSUS) cho tab "Định giá · Consensus" của các ngành (03/12/2026, theo khuôn tab của Điện).

    python scripts/build_sector_consensus.py            # mọi ngành có trong SECTORS
    python scripts/build_sector_consensus.py steel dairy

Đầu vào, không gõ tay số nào:
  - Ưu tiên WiData; ngành chưa có dữ liệu WiData thì dùng data/raw/vnd/recommendations.json (scripts/fetch_vnd_recommendations.py, không có dự phóng LNST)
  - data/raw/wi/consensus/*.json   WiData co_reports (giá mục tiêu, khuyến nghị, dự phóng LNST của CTCK) và co_plans (kế hoạch ĐHĐCĐ),
    lưu nguyên văn bằng: python scripts/wi_capture_session.py --session-dir <phiên> --out data/raw/wi/consensus --endpoint co_reports,co_plans
  - data/<ngành>-financials.json   danh sách mã và nhóm doanh nghiệp của ngành (cùng khuôn IndustryFin)
  - data/company-valuation.json    giá, P/E, P/B, vốn hóa theo phiên;  data/valuation-history.json  P/B từng mã theo tuần từ 2018

Quy tắc (ghi cả trong phần "Dữ liệu & phương pháp" của trang):
  - Mỗi (mã, CTCK) lấy báo cáo doanh nghiệp MỚI NHẤT trong 180 ngày gần nhất; giá mục tiêu (GMT) dùng bản đã điều chỉnh nếu có.
  - Mã "đủ đồng thuận" = từ 2 CTCK cùng có GMT; mã chỉ 1 CTCK vẫn vẽ nhưng tô xám và không vào số trung vị.
  - Upside = GMT trung vị ÷ giá − 1. P/B tại GMT = P/B hiện tại × GMT ÷ giá. P/E forward = vốn hóa ÷ LNST năm báo cáo dự phóng trung vị.
  - P/B ngành = P/B gộp các mã của ngành, quyền số = vốn chủ sở hữu hiện tại suy từ vốn hóa ÷ P/B.
"""
import json
import statistics
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'consensus'
WINDOW_DAYS = 180
MIN_CTCK = 2
# khóa → (file tài chính, tên ngành hiển thị trong câu chữ). Thêm ngành: thêm một dòng.
# File tài chính: data/<tên>.json; tên kết thúc bằng '-data' nghĩa là khối tài chính nằm ở khóa 'fin' trong file đó (Cao su, Nông nghiệp, Phân bón, Hóa chất).
SECTORS = {
    'steel': ('steel-financials', 'thép'),
    'dairy': ('dairy-financials', 'sữa'),
    'aviation': ('aviation-financials', 'hàng không'),
    'retail': ('retail-financials', 'bán lẻ'),
    're': ('re-financials', 'bất động sản'),
    'kcn': ('kcn-financials', 'khu công nghiệp'),
    'beer': ('beer-financials', 'bia'),
    'seafood': ('seafood-financials', 'thủy sản'),
    'port': ('port-financials', 'cảng biển'),
    'livestock': ('livestock-financials', 'chăn nuôi'),
    'oil': ('oil-financials', 'dầu khí'),
    'textile': ('textile-financials', 'dệt may'),
    'pharma': ('pharma-financials', 'dược'),
    'plastic': ('plastic-financials', 'nhựa'),
    'auto': ('auto-financials', 'ô tô – xe máy'),
    'sugar': ('sugar-financials', 'đường'),
    'ship': ('ship-financials', 'vận tải biển'),
    'construction': ('construction-financials', 'xây dựng'),
    'telecom': ('telecom-financials', 'viễn thông'),
    'rubber': ('rubber-data', 'cao su'),
    'agri': ('agri-data', 'nông nghiệp'),
    'fertilizer': ('fertilizer-data', 'phân bón'),
    'chloralkali': ('chloralkali-data', 'hóa chất'),
}


def table(resp):
    d = resp.get('data') if isinstance(resp, dict) else None
    if isinstance(d, dict) and 'cot' in d:
        return [dict(zip(d['cot'], r)) for r in d['dong']]
    return d if isinstance(d, list) else []


def load_raw():
    """Trả về (báo cáo, kế hoạch, tập mã đã hỏi WiData ở co_reports). Ngành chỉ dựng khi mọi mã của nó đã được hỏi, tránh bản nửa vời."""
    reports, plans, asked = {}, {}, set()
    for f in sorted(RAW.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        ep = cap['input'].get('endpoint_name')
        if ep == 'co_reports':
            try:
                asked |= {x.strip() for x in json.loads(cap['input'].get('filters') or '{}').get('symbol', '').split(',') if x.strip()}
            except ValueError:
                pass
        for r in table(cap['response']):
            if ep == 'co_reports':
                reports[(r['symbol'], r['source'], r['recommendation_date'], r.get('report_title'))] = r
            elif ep == 'co_plans':
                plans[(r['symbol'], r['year'])] = r
    return list(reports.values()), plans, asked


VND = ROOT / 'data' / 'raw' / 'vnd' / 'recommendations.json'
VND_REC = {'BUY': 'MUA', 'HOLD': 'TRUNG LẬP', 'SELL': 'BÁN'}


def load_vnd():
    """Khuyến nghị từ API VNDirect (scripts/fetch_vnd_recommendations.py), đổi về cùng khuôn với co_reports của WiData. Không có dự phóng LNST."""
    if not VND.exists():
        return {}
    out = {}
    for code, rows in json.loads(VND.read_text(encoding='utf-8')).get('tickers', {}).items():
        out[code] = [{'symbol': code, 'source': r['firm'], 'report_title': None, 'recommendation': VND_REC.get(r.get('type'), 'KHÁC'),
                      'recommendation_date': r['reportDate'], 'target_price': r['targetPrice'] * 1000 if r.get('targetPrice') else None,
                      'target_price_adjusted': None, 'net_income_forecast': None, 'net_income_forecast_n1': None} for r in rows]
    return out


def med(v):
    v = [x for x in v if x is not None]
    return statistics.median(v) if v else None


def build(key, reports, plans, asked, vnd, cv, vh):
    fin_name, label = SECTORS[key]
    fin = json.loads((ROOT / 'data' / f'{fin_name}.json').read_text(encoding='utf-8'))
    if fin_name.endswith('-data'):
        fin = fin['fin']
    firms = [(c['ticker'], c['group']) for c in fin['companies']]
    groups = [{'id': g['id'], 'label': g['label'], 'color': g.get('color') or '#9AA3BD'} for g in fin['groups']]
    tick = {t for t, _ in firms}
    rep = [r for r in reports if r['symbol'] in tick]
    source_name = 'WiData'
    if not (tick <= asked and rep):
        # Chưa có đủ dữ liệu WiData cho ngành này: dùng khuyến nghị VNDirect nếu đã lấy đủ mọi mã của ngành.
        if tick <= set(vnd):
            rep = [r for t in tick for r in vnd[t]]
            source_name = 'VNDirect'
        elif not tick <= asked:
            print(f'{key}: chưa có dữ liệu CTCK đủ mọi mã ({", ".join(sorted(tick - asked - set(vnd))[:6])}…), bỏ qua (tab Consensus chưa bật)')
            return
        else:
            print(f'{key}: chưa có báo cáo CTCK, bỏ qua (tab Consensus chưa bật)')
            return
    as_of = max([r['recommendation_date'] for r in rep] + [cv['latest_observation']])
    since = (date.fromisoformat(as_of) - timedelta(days=WINDOW_DAYS)).isoformat()
    latest = {}
    for r in sorted(rep, key=lambda r: (r['recommendation_date'], r.get('report_title') or '')):
        if r['recommendation_date'] < since or r['recommendation_date'] > as_of:
            continue
        latest[(r['symbol'], r['source'])] = r

    companies = []
    for sym, grp in firms:
        v = cv['companies'].get(sym) or {}
        close, pe, pb, cap = v.get('close'), v.get('pe'), v.get('pb'), v.get('market_cap')
        reps = sorted((r for (s, _), r in latest.items() if s == sym), key=lambda r: r['recommendation_date'], reverse=True)
        gm_rows = [((r.get('target_price_adjusted') or r.get('target_price')) / 1000.0, r) for r in reps if (r.get('target_price_adjusted') or r.get('target_price'))]
        g = [x for x, _ in gm_rows]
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

    weight = {c['ticker']: c['market_cap'] / c['pb'] for c in companies if c['market_cap'] and c['pb'] and c['pb'] > 0}
    hist = {s: {d: pbv for d, pev, pbv in vh['tickers'].get(s, []) if pbv and pbv > 0} for s in weight}
    dates = sorted({d for h in hist.values() for d in h})
    need = max(1, min(6, (len(weight) + 1) // 2))
    series = []
    for d in dates:
        ws = [(weight[s], hist[s][d]) for s in weight if d in hist[s]]
        if len(ws) >= need:
            series.append([d, round(sum(w * p for w, p in ws) / sum(w for w, _ in ws), 3), len(ws)])
    if series and cv['latest_observation'] > series[-1][0]:
        ws = [(weight[s], cv['companies'][s]['pb']) for s in weight if cv['companies'].get(s, {}).get('pb')]
        series.append([cv['latest_observation'], round(sum(w * p for w, p in ws) / sum(w for w, _ in ws), 3), len(ws)])

    cov = [c for c in companies if c['consensus'] and c['pb_target']]
    wsum = sum(weight[c['ticker']] for c in cov) or 1
    pb_now_cov = sum(weight[c['ticker']] * c['pb'] for c in cov) / wsum if cov else None
    pb_tgt_cov = sum(weight[c['ticker']] * c['pb_target'] for c in cov) / wsum if cov else None
    pe_pairs = [(c['market_cap'], c['market_cap'] / c['pe']) for c in companies if c['market_cap'] and c['pe'] and c['pe'] > 0]
    pe_sector = sum(m for m, _ in pe_pairs) / sum(e for _, e in pe_pairs) if pe_pairs else None
    pb_all = sum(weight[s] * cv['companies'][s]['pb'] for s in weight if cv['companies'].get(s, {}).get('pb')) / sum(weight.values()) if weight else None
    cap_all = sum(c['market_cap'] for c in companies if c['market_cap'])
    out = {
        'schema': 1, 'sector': key, 'sector_label': label, 'source_name': source_name, 'as_of': as_of, 'window_days': WINDOW_DAYS, 'min_ctck': MIN_CTCK, 'valuation_date': cv['latest_observation'],
        'source': ('WiData co_reports (CTCK)' if source_name == 'WiData' else 'VNDirect finfo v4/recommendations (CTCK)') + ', WiData co_plans (kế hoạch ĐHĐCĐ); giá, P/E, P/B, vốn hóa theo phiên',
        'groups': groups, 'companies': companies,
        'sector_stats': {'pb_series': series, 'pb_now': round(pb_all, 3) if pb_all else None, 'pe_ttm': round(pe_sector, 2) if pe_sector else None,
                         'pb_now_covered': round(pb_now_cov, 3) if pb_now_cov else None, 'pb_target_covered': round(pb_tgt_cov, 3) if pb_tgt_cov else None,
                         'covered_n': len(cov), 'covered_cap_pct': round(sum(c['market_cap'] for c in cov) / cap_all * 100, 1) if cov and cap_all else None,
                         'target_date': f'{date.fromisoformat(as_of).year}-12-31'},
    }
    path = ROOT / 'data' / f'consensus-{key}.js'
    path.write_text('window.SECTOR_CONSENSUS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'{key} [{source_name}]: {len(companies)} mã, {sum(c["n_ctck"] > 0 for c in companies)} mã có GMT, {len(cov)} mã đủ đồng thuận; P/B ngành {pb_all and round(pb_all, 2)}x; {len(series)} điểm tuần; as_of {as_of}')


def main():
    keys = sys.argv[1:] or list(SECTORS)
    reports, plans, asked = load_raw()
    vnd = load_vnd()
    cv = json.loads((ROOT / 'data' / 'company-valuation.json').read_text(encoding='utf-8'))
    vh = json.loads((ROOT / 'data' / 'valuation-history.json').read_text(encoding='utf-8'))
    for k in keys:
        build(k, reports, plans, asked, vnd, cv, vh)


if __name__ == '__main__':
    main()
