#!/usr/bin/env python3
"""Build data/pangasius/web/overview.js (window.PANG_OVERVIEW) for Cá tra › Tổng quan ngành + Tài chính ngành
(Ca-tra/app/pang-overview.js).

Inputs (never retyped by hand):
  data/raw/wi/pangasius/overview/*.json   WiData results saved verbatim ({tool, input, response}) by
                                          scripts/wi_capture_session.py: cá tra thịt trắng 74384 (nghìn đ/kg),
                                          EU27 nhập HS 0304 từ Việt Nam 312081 (EUR) / 310879 (kg),
                                          BCTC quý fs_nonfin (is10 doanh thu thuần, is20 lãi gộp, is62 LNST cổ đông mẹ).
  data/pangasius/industry_exports.json    VASEP: kim ngạch xuất khẩu cá tra theo năm / lũy kế / thị trường (quote + URL mỗi dòng)
  data/pangasius/company_exports.json     BCTN doanh nghiệp: cơ cấu thị trường xuất khẩu cá tra (quote + trang)

    PYTHONUTF8=1 python scripts/build_pangasius_overview.py
"""
import datetime as dt
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'wi' / 'pangasius' / 'overview'
SRC = ROOT / 'data' / 'pangasius'
OUT_JS = SRC / 'web' / 'overview.js'
OUT_JSON = SRC / 'web' / 'overview.json'

FISH, EU_EUR, EU_KG = 74384, 312081, 310879
FIRMS = ['VHC', 'ANV', 'IDI', 'ACL', 'AAM']


def load_raw():
    series = defaultdict(dict)   # indicator_id -> {date: value}
    fs = {}                      # (symbol, year, quarter) -> row dict
    for f in sorted(RAW.glob('*.json')):
        cap = json.loads(f.read_text(encoding='utf-8'))
        resp = cap.get('response') or {}
        data = resp.get('data')
        if cap.get('input', {}).get('endpoint_name') == 'fs_nonfin':
            rows = []
            if isinstance(data, dict) and 'cot' in data:      # dạng bảng gọn: cot + dong
                rows = [dict(zip(data['cot'], r)) for r in data['dong']]
            elif isinstance(data, list):
                rows = data
            for r in rows:
                fs[(r['symbol'], int(r['year']), int(r['quarter']))] = r
            continue
        if not isinstance(data, list):
            continue
        for s in data:
            if not isinstance(s, dict) or 'values' not in s:
                continue
            d = series[s['indicator_id']]
            for v in s['values']:
                if v.get('value') is not None:
                    d[v['date']] = float(v['value'])
    return series, fs


def exports():
    rec = json.loads((SRC / 'industry_exports.json').read_text(encoding='utf-8'))['records']
    tot = [r for r in rec if r['market_code'] == 'TOTAL']
    fy = sorted(([int(r['period']), round(r['export_value_usd'] / 1e6), r['yoy_pct'], r['quote'], r['source_url']]
                 for r in tot if r['period_type'] == 'FY' and r['export_value_usd']), key=lambda x: x[0])
    ytd = sorted(([r['period'], round(r['export_value_usd'] / 1e6) if r['export_value_usd'] else None, r['yoy_pct'], r['quote'], r['source_url']]
                  for r in tot if r['period_type'] == 'YTD'), key=lambda x: x[0])
    # Tăng trưởng lũy kế từ đầu năm 2026 theo thị trường (% so cùng kỳ, VASEP ghi sẵn) — không tự tính từ giá trị.
    names = {'TOTAL': 'Toàn ngành', 'CHN': 'Trung Quốc', 'USA': 'Mỹ', 'EU': 'EU', 'BRA': 'Brazil'}
    mk = {}
    for code, name in names.items():
        pts = sorted(([r['period'], r['yoy_pct'], round(r['export_value_usd'] / 1e6) if r['export_value_usd'] else None, r['quote'], r['source_url']]
                      for r in rec if r['market_code'] == code and r['period_type'] == 'YTD' and r['period'].startswith('2026')
                      and r['yoy_pct'] is not None), key=lambda x: x[0])
        if pts:
            mk[code] = {'name': name, 'pts': pts}
    return {'fy': fy, 'ytd': ytd, 'mkt_ytd': mk}


def monthly_avg(d):
    m = defaultdict(list)
    for k, v in d.items():
        m[k[:7]].append(v)
    return [[k, round(sum(v) / len(v), 3), len(v)] for k, v in sorted(m.items())]


def firms(fs):
    out = {}
    for t in FIRMS:
        q = {}
        for (s, y, k), r in fs.items():
            if s != t:
                continue
            q[f'{y}Q{k}'] = [round(r['is10'] / 1e9, 2) if r.get('is10') is not None else None,
                             round(r['is20'] / 1e9, 2) if r.get('is20') is not None else None,
                             round(r['is62'] / 1e9, 2) if r.get('is62') is not None else None,
                             r.get('consolidation_id'), r.get('audit_status_id')]
        if q:
            out[t] = dict(sorted(q.items()))
    return out


def company_markets():
    d = json.loads((SRC / 'company_exports.json').read_text(encoding='utf-8'))
    rows = defaultdict(list)
    for r in d['records']:
        if r.get('company_export_share_pct') is None or r['ticker'] not in ('VHC', 'IDI'):
            continue
        rows[(r['ticker'], r['period'])].append([r['market_code'], r['market'], r['company_export_share_pct'], r.get('source_name'), r.get('source_page'), r.get('quote')])
    return [{'ticker': t, 'period': p, 'shares': v} for (t, p), v in sorted(rows.items())]


def industry_market_share_2025():
    """VASEP năm 2025: Trung Quốc, Mỹ trong tổng kim ngạch (dùng làm dòng 'Toàn ngành' so với cơ cấu doanh nghiệp)."""
    rec = json.loads((SRC / 'industry_exports.json').read_text(encoding='utf-8'))['records']
    g = {r['market_code']: r for r in rec if r['period'] == '2025' and r['period_type'] == 'FY' and r['export_value_usd']}
    if not all(k in g for k in ('TOTAL', 'CHN', 'USA')):
        return None
    return {'total': g['TOTAL']['export_value_usd'] / 1e6, 'CHN': g['CHN']['export_value_usd'] / 1e6, 'USA': g['USA']['export_value_usd'] / 1e6,
            'quotes': [g[k]['quote'] for k in ('TOTAL', 'CHN', 'USA')]}


def main():
    series, fs = load_raw()
    fish = sorted(series.get(FISH, {}).items())
    eur, kg = series.get(EU_EUR, {}), series.get(EU_KG, {})
    eu = [[k[:7], round(eur[k]), round(kg[k])] for k in sorted(eur) if k in kg and kg[k] > 0]
    out = {
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
        'exports': exports(),
        'fish_w': [[d, v] for d, v in fish],
        'fish_m': monthly_avg(dict(fish)),
        'eu_0304': eu,
        'firms': firms(fs),
        'firm_markets': company_markets(),
        'industry_mkt_2025': industry_market_share_2025(),
    }
    # Kiểm tra: không NaN, tháng tăng dần.
    for k in ('fish_w', 'fish_m', 'eu_0304'):
        ks = [r[0] for r in out[k]]
        assert ks == sorted(ks), k
    txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1, allow_nan=False), encoding='utf-8', newline='\n')
    OUT_JS.write_text('/* scripts/build_pangasius_overview.py — không sửa tay. */\nwindow.PANG_OVERVIEW=' + txt + ';\n', encoding='utf-8', newline='\n')
    print(f"fish {fish[0][0] if fish else '-'}→{fish[-1][0] if fish else '-'} ({len(fish)}) · EU {eu[0][0]}→{eu[-1][0]} · firms {list(out['firms'])} · FY {[r[0] for r in out['exports']['fy']]}")


if __name__ == '__main__':
    main()
