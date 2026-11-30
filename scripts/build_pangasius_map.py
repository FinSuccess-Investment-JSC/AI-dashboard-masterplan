#!/usr/bin/env python3
"""Dựng data/pangasius-map.js (window.PANGASIUS_MAP) cho Bản đồ xuất khẩu cá tra (Ca-tra › Bức tranh ngành › Thị trường xuất khẩu).

Đầu vào nhập tay, mỗi dòng có nguồn (data/pangasius/):
  industry_exports.json        kim ngạch cá tra Việt Nam theo thị trường (VASEP, Hải quan)
  company_exports.json         cơ cấu thị trường xuất khẩu cá tra của từng doanh nghiệp (BCTN, ĐHĐCĐ)
  company_market_share.json    thị phần doanh nghiệp trong xuất khẩu cá tra (toàn ngành / tại một thị trường)
  market_access.json           tối đa 3 yếu tố tiếp cận thị trường có số và nguồn (thuế, quy định)
  companies.json, market_metadata.json

Quy tắc (người dùng chốt 30/11/2026): không tự tạo số, null giữ null, không phân bổ khối xuống nước, không cộng nước với khối chứa nó,
không hiện CHN và CHN_HKG cùng kỳ, số tính toán ghi data_status 'calculated*' kèm công thức. Lỗi dữ liệu → dừng build.
Danh sách dữ liệu còn thiếu ghi vào data/pangasius/audit.md (nội bộ, không hiện trên trang).

    python scripts/build_pangasius_map.py
"""
import json, datetime
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'pangasius'
OUT = ROOT / 'data' / 'pangasius-map.js'
AUDIT = SRC / 'audit.md'
STATUSES = {'reported', 'reported_rounded', 'calculated', 'calculated_approximate', 'presence_only', 'plan'}


def load(name, default=None):
    p = SRC / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def main():
    meta = load('market_metadata.json')
    M = meta['markets']
    companies = load('companies.json')
    ind = load('industry_exports.json', {'records': []})['records']
    com = load('company_exports.json', {'records': [], 'totals': []})
    share = load('company_market_share.json', {'records': []})['records']
    access = load('market_access.json', {'records': []})['records']
    errors, gaps = [], []

    def check(r, kind):
        code = r.get('market_code')
        if code not in M:
            errors.append(f'{kind}: mã thị trường lạ {code} ({r.get("market")})')
        if r.get('data_status') not in STATUSES:
            errors.append(f'{kind}: data_status lạ {r.get("data_status")} ({code} {r.get("period")})')
        if not r.get('source_url'):
            errors.append(f'{kind}: thiếu nguồn {code} {r.get("period")}')

    # --- Toàn ngành ---
    seen = set()
    for r in ind:
        check(r, 'industry')
        k = (r['period'], r['period_type'], r['market_code'])
        if k in seen:
            errors.append(f'industry trùng {k}')
        seen.add(k)
    by_period = defaultdict(list)
    for r in ind:
        by_period[(r['period'], r['period_type'])].append(r)
    for (per, pt), rows in by_period.items():
        codes = {r['market_code'] for r in rows}
        if {'CHN', 'CHN_HKG'} <= codes and not any(r.get('hidden') for r in rows if r['market_code'] in ('CHN', 'CHN_HKG')):
            errors.append(f'industry {per} {pt}: có cả CHN và CHN_HKG — ẩn một dòng (hidden: true)')
        total = next((r for r in rows if r['market_code'] == 'TOTAL'), None)
        for r in rows:
            v, y = r.get('export_value_usd'), r.get('yoy_pct')
            if total and total.get('export_value_usd') and v is not None and r['market_code'] != 'TOTAL':
                r['industry_share_pct'] = round(v / total['export_value_usd'] * 100, 2)
                r['industry_share_status'] = 'calculated'
            if v is not None and y is not None and y > -100:
                prior = v / (1 + y / 100)
                r['prior_value_usd'] = round(prior)
                r['delta_usd'] = round(v - prior)
                r['delta_status'] = 'calculated'
            for g in M.get(r['market_code'], {}).get('in', []):
                if g in codes:
                    r['overlaps'] = g  # nước nằm trong khối cũng có số cùng kỳ: không cộng hai dòng
    # --- Doanh nghiệp ---
    tickers = {c['ticker'] for c in companies['listed']}
    totals = {(t['ticker'], t['period'], t['period_type']): t for t in com.get('totals', [])}
    seen = set()
    for r in com['records']:
        check(r, 'company')
        if r['ticker'] not in tickers:
            errors.append(f'company: mã lạ {r["ticker"]}')
        k = (r['ticker'], r['period'], r['period_type'], r['market_code'])
        if k in seen:
            errors.append(f'company trùng {k}')
        seen.add(k)
        t = totals.get((r['ticker'], r['period'], r['period_type']))
        if r.get('export_value_usd') is None and r.get('company_export_share_pct') is not None and not r.get('share_qualifier') and t and t.get('export_value_usd'):
            r['export_value_usd'] = round(t['export_value_usd'] * r['company_export_share_pct'] / 100)
            r['value_status'] = 'calculated_approximate'
            r['calculation'] = f'{t["export_value_usd"]:,} × {r["company_export_share_pct"]}%'.replace(',', '.')
    sums = defaultdict(float)
    for r in com['records']:
        if r.get('company_export_share_pct') is not None and M.get(r['market_code'], {}).get('type') != 'group' or r['market_code'] in ('OTHER',):
            sums[(r['ticker'], r['period'], r['period_type'])] += r.get('company_export_share_pct') or 0
    for k, s in sums.items():
        if s > 100.6:
            errors.append(f'company {k}: tổng tỷ trọng {s:.1f}% > 100%')
    for c in companies['listed']:
        if not any(r['ticker'] == c['ticker'] and r.get('company_export_share_pct') is not None for r in com['records']):
            gaps.append(f'{c["ticker"]}: chưa có tỷ trọng thị trường xuất khẩu cá tra có nguồn' + (' (chỉ có danh sách nước/khu vực hiện diện)' if any(r['ticker'] == c['ticker'] for r in com['records']) else ''))
    for r in share:
        if not r.get('source_url'):
            errors.append(f'share: thiếu nguồn {r}')
    for r in access:
        if not r.get('source_url'):
            errors.append(f'access: thiếu nguồn {r}')
    if errors:
        raise SystemExit('Lỗi dữ liệu:\n  ' + '\n  '.join(errors))

    periods = sorted({(r['period'], r['period_type'], r.get('period_label') or r['period']) for r in ind + com['records']})
    out = {'built': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'origin': meta['origin'], 'markets': M,
           'companies': companies, 'industry': ind, 'company': com['records'], 'company_totals': com.get('totals', []),
           'share': share, 'access': access}
    js = '/* Dựng bởi scripts/build_pangasius_map.py từ data/pangasius/*.json — không sửa tay. */\nwindow.PANGASIUS_MAP=' + \
         json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    OUT.write_text(js, encoding='utf-8', newline='\n')
    gaps += [g for g in load('gaps.json', {'gaps': []})['gaps']]
    AUDIT.write_text('# Bản đồ xuất khẩu cá tra — dữ liệu còn thiếu (nội bộ, không hiện trên trang)\n\n'
                     f'Dựng lúc {out["built"]}. Kỳ có số: ' + ', '.join(f'{p[2]} ({p[1]})' for p in periods) + '\n\n' +
                     '\n'.join(f'- {g}' for g in gaps) + '\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT).as_posix(), f'{len(ind)} dòng ngành, {len(com["records"])} dòng DN, {len(share)} thị phần, {len(gaps)} mục thiếu')


if __name__ == '__main__':
    main()
