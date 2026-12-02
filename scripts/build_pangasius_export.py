"""Cá tra › Bức tranh ngành › 02 Xuất khẩu Việt Nam: dựng data/pangasius/web/export.js (window.PANG_EXPORT).

Chạy:  PYTHONUTF8=1 python scripts/build_pangasius_export.py
Chỉ dùng thư viện chuẩn. Mọi con số đọc từ tệp nguồn đã lưu (không gõ lại số):
  data/pangasius/export/vasep_export.json             VASEP: kim ngạch cá tra theo tháng, cơ cấu sản phẩm, vài số cả năm theo thị trường
                                                      (URL + câu nguyên văn từng số; dựng từ bài vasep.com.vn đã tải)
  data/pangasius/industry_exports.json                VASEP: kim ngạch theo thị trường cả năm / lũy kế (bảng dùng chung, chỉ đọc)
  data/pangasius/export/us_foss_vn_pangasius_fillet.json  NOAA FOSS: Mỹ nhập phi lê cá tra đông lạnh từ Việt Nam (HTS 0304620020)
  data/raw/wi/pangasius/export/wi_data_macro_*.json   WiData: EU27 nhập HS 0304 từ Việt Nam, EUR (312081) và kg (310879)
  data/raw/public/fred_EXUSEU_from2021.csv            FRED: tỷ giá USD/EUR bình quân tháng (chỉ đọc)
  data/pangasius/company_market_share.json            VASEP: thị phần doanh nghiệp (chỉ đọc)
  data/pangasius/vhc_group_revenue_monthly.json       VHC IR News: doanh thu theo khu vực (chỉ đọc)
Kiểm tra: % so cùng kỳ VASEP ghi lệch > 5 điểm % so với hai cột tháng đã có thì bỏ điểm % đó (in ra để báo người dùng).
"""
import csv
import glob
import json
import os
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
OUT = P('data', 'pangasius', 'web', 'export.js')


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def r1(x, d=2):
    return None if x is None else round(x, d)


def main():
    V = load(P('data', 'pangasius', 'export', 'vasep_export.json'))['records']
    IE = load(P('data', 'pangasius', 'industry_exports.json'))['records']
    warn = []

    # 1) Kim ngạch theo tháng (triệu USD) + % so cùng kỳ VASEP ghi.
    mon = {r['period']: r for r in V if r['metric'] == 'value' and r['market_code'] == 'TOTAL' and r['period_type'] == 'M'}
    rows = []
    for m in sorted(mon):
        r = mon[m]
        yoy = r['yoy_pct']
        prev = mon.get(f'{int(m[:4]) - 1}{m[4:]}')
        if yoy is not None and prev:
            calc = (r['value_musd'] / prev['value_musd'] - 1) * 100
            if abs(calc - yoy) > 5:
                warn.append(f'{m}: VASEP ghi {yoy:+g}% nhưng {r["value_musd"]:g} so {prev["value_musd"]:g} = {calc:+.1f}% → bỏ điểm %')
                yoy = None
        rows.append([m, r['value_musd'], yoy])
    monthly = {'rows': rows, 'columns': ['month', 'value_musd', 'yoy_pct_reported']}

    # 2) Cả năm toàn ngành (VASEP, industry_exports.json).
    annual = sorted([[r['period'], r['export_value_usd'] / 1e6, r['yoy_pct']] for r in IE
                     if r['market_code'] == 'TOTAL' and r['period_type'] == 'FY' and r['export_value_usd']])

    # 3) Thị trường chính theo năm (triệu USD).
    names = {'CHN_HKG': 'Trung Quốc & Hồng Kông', 'USA': 'Mỹ', 'CPTPP': 'Khối CPTPP', 'BRA': 'Brazil', 'EU': 'EU', 'MEX': 'Mexico'}
    fy = {k: {} for k in names}
    for r in IE:
        if r['period_type'] == 'FY' and r['market_code'] in fy and r.get('export_value_usd') and not r.get('hidden'):
            fy[r['market_code']][r['period']] = r['export_value_usd'] / 1e6
    for r in V:
        if r['period_type'] == 'FY' and r['metric'] == 'value' and r['market_code'] in fy:
            fy[r['market_code']].setdefault(r['period'], r['value_musd'])
    years = sorted({y for s in fy.values() for y in s})
    markets_fy = {'years': years, 'series': [[k, names[k], [r1(fy[k].get(y)) for y in years]] for k in names if fy[k]]}

    # 4) Thị trường kỳ gần nhất: lũy kế 9T/2026 và cả năm 2025 (các thị trường không chồng lấn nhau; không gồm khối CPTPP).
    def view(period, ptype, label, codes):
        T = next(r for r in IE if r['market_code'] == 'TOTAL' and r['period'] == period and r['period_type'] == ptype)
        out = []
        for r in IE:
            if r['period'] == period and r['period_type'] == ptype and r['market_code'] in codes and r.get('export_value_usd') and not r.get('hidden'):
                out.append([r['market_code'], codes[r['market_code']], r1(r['export_value_usd'] / 1e6, 1), r['yoy_pct']])
        out.sort(key=lambda x: -x[2])
        return {'key': period, 'label': label, 'total': T['export_value_usd'] / 1e6, 'total_yoy': T['yoy_pct'], 'rows': out}
    latest = [
        view('2026-09', 'YTD', '9T/2026', {'CHN': 'Trung Quốc', 'USA': 'Mỹ', 'ASEAN': 'ASEAN', 'EU': 'EU', 'BRA': 'Brazil',
                                           'TWN': 'Đài Loan', 'IND': 'Ấn Độ', 'KOR': 'Hàn Quốc'}),
        view('2025', 'FY', 'Năm 2025', {'CHN': 'Trung Quốc', 'USA': 'Mỹ', 'ASEAN': 'ASEAN', 'MIDEAST': 'Trung Đông', 'BRA': 'Brazil',
                                        'EU': 'EU', 'MEX': 'Mexico', 'GBR': 'Anh', 'COL': 'Colombia', 'JPN': 'Nhật Bản'}),
    ]

    # 5) Cơ cấu sản phẩm (triệu USD).
    plab = {('2023-08', 'YTD'): '8T/2023', ('2024-07', 'YTD'): '7T/2024', ('2025', 'FY'): 'Năm 2025', ('2026-01', 'M'): 'T1/2026'}
    prod = {}
    for r in V:
        if r['metric'] in ('hs0304', 'hs03_other', 'hs16'):
            prod.setdefault((r['period'], r['period_type']), {})[r['metric']] = r['value_musd']
    products = [[plab[k], p['hs0304'], p['hs03_other'], p['hs16']] for k, p in sorted(prod.items()) if len(p) == 3]

    # 6) Giá: Mỹ (FOSS, phi lê cá tra đông lạnh từ VN) và EU (HS 0304 từ VN, EUR → USD theo FRED).
    F = load(P('data', 'pangasius', 'export', 'us_foss_vn_pangasius_fillet.json'))
    us = [[m, v, kg] for m, v, kg, _ in F['rows'] if kg]
    fx = {}
    with open(P('data', 'raw', 'public', 'fred_EXUSEU_from2021.csv'), encoding='utf-8') as f:
        for row in csv.DictReader(f):
            try:
                fx[row['observation_date'][:7]] = float(row['EXUSEU'])
            except ValueError:
                pass
    eur, kg = {}, {}
    for fn in glob.glob(P('data', 'raw', 'wi', 'pangasius', 'export', 'wi_data_macro_*.json')):
        for s in load(fn)['response']['data']:
            tgt = eur if s['indicator_id'] == 312081 else kg if s['indicator_id'] == 310879 else None
            if tgt is not None:
                for x in s['values']:
                    tgt[x['date'][:7]] = x['value']
    eu = [[m, eur[m] * fx[m], kg[m]] for m in sorted(eur) if m in kg and m in fx and kg[m]]
    price = {'us': us, 'eu': eu, 'columns': ['month', 'value_usd', 'kg']}

    # 7) Thị phần doanh nghiệp (VASEP).
    S = load(P('data', 'pangasius', 'company_market_share.json'))['records']
    vnames = {'TOTAL': 'Toàn ngành', 'CHN': 'Sang Trung Quốc', 'USA': 'Sang Mỹ', 'EGY': 'Sang Ai Cập'}
    firms = []
    for code in ('TOTAL', 'CHN', 'USA', 'EGY'):
        rs = [r for r in S if r['scope_market'] == code]
        if not rs:
            continue
        # kỳ mới nhất của phạm vi đó mà VASEP nêu từ 3 doanh nghiệp trở lên (cùng kỳ)
        groups = {}
        for r in rs:
            groups.setdefault((r['period'], r['period_type'], r['period_label']), []).append(r)
        ok = [k for k, g in groups.items() if len(g) >= 3]
        if not ok:
            continue
        rs = groups[max(ok)]
        rs.sort(key=lambda r: -r['share_pct'])
        firms.append({'key': code, 'label': vnames[code], 'period': rs[0]['period_label'],
                      'rows': [[r['company'], r['ticker'], r['share_pct']] for r in rs]})

    # 8) VHC: doanh thu toàn tập đoàn theo khu vực (tỷ VND, sơ bộ).
    H = load(P('data', 'pangasius', 'vhc_group_revenue_monthly.json'))['records']
    vhc_rows = [[r['market'], r['value_vnd_bn_oct2025'], r['value_vnd_bn_sep2026'], r['value_vnd_bn']]
                for r in H if r['period'] == '2026-10' and r.get('value_vnd_bn') is not None]
    vhc = {'periods': ['T10/2025', 'T9/2026', 'T10/2026'], 'rows': vhc_rows}

    data = {'updated': date.today().isoformat(), 'monthly': monthly, 'annual': annual, 'markets_fy': markets_fy,
            'markets_latest': latest, 'products': products, 'price': price, 'firms': firms, 'vhc': vhc}
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Tạo bởi scripts/build_pangasius_export.py — không sửa tay. */\n')
        f.write('window.PANG_EXPORT = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{OUT}: tháng {rows[0][0]}→{rows[-1][0]} ({len(rows)}), năm {annual[0][0]}→{annual[-1][0]}, '
          f'Mỹ giá {us[0][0]}→{us[-1][0]}, EU {eu[0][0]}→{eu[-1][0]}, sản phẩm {len(products)} kỳ, DN {len(firms)} phạm vi, VHC {len(vhc_rows)} khu vực')
    for w in warn:
        print('  ! ' + w)


if __name__ == '__main__':
    main()
