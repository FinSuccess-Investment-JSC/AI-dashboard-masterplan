#!/usr/bin/env python3
"""Dựng bộ dữ liệu dùng chung data/pharma-market.js (window.PHARMA_MARKET) cho Pharmaceutical Market Monitor (03/12/2026).

Đọc dữ liệu thô đã lưu trước khi tính (không gọi mạng):
  data/raw/public/pharma-market/worldbank.json, comtrade.json   ← scripts/fetch_pharma_market.py
  data/raw/public/customs-monthly.json (+history/manual)        ← scripts/fetch_customs.py (nhập khẩu dược phẩm, nguyên phụ liệu dược phẩm)
  data/raw/public/nso-monthly.json                              ← scripts/fetch_nso.py (IIP thuốc, CPI thuốc và dịch vụ y tế)
  data/pharma/market/*.json (số chép tay có trích nguyên văn), data/pharma/hs-map.json
Ghi: data/pharma/market/{worldbank,comtrade-hs,customs-import,nso,coverage}.json (bản chuẩn hóa, đủ metadata mỗi chuỗi) và data/pharma-market.js.
Nguồn lỗi/thiếu thì chuỗi tương ứng bị bỏ, không thay bằng 0, không nội suy. Chạy lại bao nhiêu lần cũng cho cùng kết quả.
"""
import datetime as dt, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/public'
MK = ROOT / 'data/pharma/market'
TODAY = dt.date.today().isoformat()

VN = {  # tên đối tác Comtrade → tiếng Việt (tên chưa có trong bảng giữ nguyên)
    'France': 'Pháp', 'Germany': 'Đức', 'USA': 'Mỹ', 'India': 'Ấn Độ', 'Italy': 'Ý', 'Switzerland': 'Thụy Sĩ', 'Rep. of Korea': 'Hàn Quốc',
    'Japan': 'Nhật Bản', 'China': 'Trung Quốc', 'Singapore': 'Singapore', 'United Kingdom': 'Anh', 'Belgium': 'Bỉ', 'Netherlands': 'Hà Lan',
    'Thailand': 'Thái Lan', 'Spain': 'Tây Ban Nha', 'Australia': 'Úc', 'Ireland': 'Ireland', 'Canada': 'Canada', 'Austria': 'Áo', 'Denmark': 'Đan Mạch',
    'Sweden': 'Thụy Điển', 'Poland': 'Ba Lan', 'Indonesia': 'Indonesia', 'Other Asia, nes': 'Đài Loan (Comtrade ghi "Other Asia")', 'Malaysia': 'Malaysia',
    'Hungary': 'Hungary', 'Portugal': 'Bồ Đào Nha', 'Slovenia': 'Slovenia', 'Bulgaria': 'Bulgaria', 'Turkey': 'Thổ Nhĩ Kỳ', 'Czechia': 'Séc',
    'Israel': 'Israel', 'Greece': 'Hy Lạp', 'Finland': 'Phần Lan', 'Romania': 'Romania', 'Pakistan': 'Pakistan', 'Philippines': 'Philippines',
    'Argentina': 'Argentina', 'Brazil': 'Brazil', 'Mexico': 'Mexico', 'Russian Federation': 'Nga', 'Ukraine': 'Ukraine', 'Cyprus': 'Síp',
    'Norway': 'Na Uy', 'New Zealand': 'New Zealand', 'Hong Kong, China': 'Hồng Kông', 'Cambodia': 'Campuchia', 'Lao People\'s Dem. Rep.': 'Lào',
    'Bangladesh': 'Bangladesh', 'Egypt': 'Ai Cập', 'South Africa': 'Nam Phi', 'Jordan': 'Jordan', 'Lithuania': 'Litva', 'Croatia': 'Croatia',
    'Slovakia': 'Slovakia', 'Luxembourg': 'Luxembourg', 'Myanmar': 'Myanmar', 'Sri Lanka': 'Sri Lanka', 'Saudi Arabia': 'Ả Rập Xê Út',
}
AGG = ('World', 'Areas, nes', 'Free Zones', 'Special Categories', 'Other Europe, nes', 'Other Africa, nes', 'Europe EU, nes', 'EU', 'Bunkers',
       'Br. Antarctic Terr.', 'Neutral Zone', 'Oceania, nes', 'North America and Central America, nes', 'LAIA, nes', 'CACM, nes', 'Western Asia, nes',
       'Northern Africa, nes')


def jl(p, default=None):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def put(p, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='')


def meta(**k):
    k.setdefault('last_updated', TODAY)
    return k


def build_wb():
    wb = jl(RAW / 'pharma-market/worldbank.json')
    if not wb:
        return {}
    out = {}
    for code, s in wb['series'].items():
        recs = {y: v for y, v in (s.get('records') or {}).items() if v is not None}
        if not recs:
            continue
        ys = sorted(recs)
        out[code] = meta(series_id=code, indicator_name=s['name'], frequency='annual', unit=s['unit'], geographic_scope='Việt Nam',
                         data_definition=s['name'] + ('; giá hiện hành' if 'USD' in s['unit'] else ''), source_url=s.get('url'),
                         source_document='World Bank Open Data (' + ('WDI' if code.startswith('SP.') else 'WHO GHED qua WDI') + ')',
                         publication_date=s.get('lastupdated'), data_status='actual', records=[[int(y), recs[y]] for y in ys],
                         first=ys[0], last=ys[-1], n=len(ys), fetch_status=s.get('status'))
    return out


def build_comtrade():
    ct = jl(RAW / 'pharma-market/comtrade.json')
    hm = jl(ROOT / 'data/pharma/hs-map.json')
    if not ct:
        return {}
    groups = hm['groups']
    out = {'source': ct['source'], 'url': ct['url'], 'hs_map': hm['codes'], 'excluded': hm['excluded'], 'fetched_at': ct.get('fetched_at'), 'years': {}}
    cells = ct['cells']
    years = sorted({k.split('|')[0] for k, c in cells.items() if c['rows']})
    for y in years:
        yo = {}
        for g, codes in groups.items():
            for flow in ('M', 'X'):
                tot, partners = 0.0, {}
                got = False
                for c in codes:
                    cell = cells.get(f'{y}|{c}')
                    if not cell or not cell['rows']:
                        continue
                    got = True
                    for fl, pc, pdesc, val, wt in cell['rows']:
                        if fl != flow or val is None:
                            continue
                        if pc == 0:
                            tot += val
                        elif pdesc and pdesc not in AGG and not pdesc.endswith(', nes'):
                            partners[pdesc] = partners.get(pdesc, 0.0) + val
                if got and tot:
                    top = sorted(partners.items(), key=lambda kv: -kv[1])
                    yo[f'{g}_{flow}'] = {'total': round(tot / 1e6, 3), 'partners': [[VN.get(n, n), round(v / 1e6, 3)] for n, v in top[:25]],
                                         'listed': round(sum(partners.values()) / 1e6, 3)}
        if yo:
            out['years'][y] = yo
    out['unit'] = 'triệu USD'
    out['definition'] = ('Kim ngạch theo mã HS 4 số do Việt Nam báo cáo cho UN Comtrade (nhập khẩu giá CIF, xuất khẩu giá FOB), theo năm; '
                         'nhóm "active" cộng HS 2936, 2937, 2939, 2941. Khác phạm vi với nhóm hàng "dược phẩm", "nguyên phụ liệu dược phẩm" của Hải quan.')
    return out


def build_customs():
    d = jl(RAW / 'customs-monthly.json')
    if not d:
        return {}
    S = d['series']
    for extra in ('customs-history.json', 'customs-manual.json'):
        e = jl(RAW / extra) or {}
        for k, months in (e.get('series') or {}).items():
            for m, v in months.items():
                S.setdefault(k, {}).setdefault(m, v)
    out = {}
    names = {'import_drugs': 'Nhập khẩu dược phẩm (nhóm hàng Hải quan "dược phẩm")', 'import_api': 'Nhập khẩu nguyên phụ liệu dược phẩm (nhóm hàng Hải quan)'}
    for k, nm in names.items():
        s = S.get(k) or {}
        if not s:
            continue
        ms = sorted(s)
        allm = [f'{y}-{m:02d}' for y in range(int(ms[0][:4]), int(ms[-1][:4]) + 1) for m in range(1, 13) if ms[0] <= f'{y}-{m:02d}' <= ms[-1]]
        out[k] = meta(series_id=k, indicator_name=nm, frequency='monthly', unit='triệu USD', geographic_scope='Việt Nam (nhập khẩu từ mọi nước)',
                      data_definition='Trị giá nhập khẩu theo tháng (không phải lũy kế) của nhóm hàng Hải quan; thiếu tháng = null',
                      source_url=d['url'], source_document='Cục Hải quan, số liệu thống kê xuất nhập khẩu hằng tháng (biểu nhóm hàng)', publication_date=None,
                      data_status='actual', records=[[m, s.get(m)] for m in allm], first=ms[0], last=ms[-1], n=len(ms), missing=[m for m in allm if m not in s])
    return out


def build_nso():
    d = jl(RAW / 'nso-monthly.json')
    if not d:
        return {}
    out = {}
    spec = {'iip_pharma': ('IIP sản xuất thuốc, hóa dược và dược liệu: tháng so cùng tháng năm trước', 'yoy_pct',
                           'NSO công bố chỉ số cùng kỳ năm trước = 100; giá trị lưu = chỉ số − 100, tức tăng trưởng % so cùng kỳ'),
            'iip_pharma_ytd': ('IIP sản xuất thuốc, hóa dược và dược liệu: lũy kế từ đầu năm so cùng kỳ', 'ytd_yoy_pct', 'Cột lũy kế chính thức của NSO, chỉ số cùng kỳ = 100 trừ 100; tháng 1 = chính tháng 1'),
            'cpi_health_yoy': ('CPI nhóm thuốc và dịch vụ y tế: so cùng tháng năm trước (gồm cả giá dịch vụ khám chữa bệnh)', 'yoy_pct', 'Tỷ lệ NSO công bố (so cùng kỳ năm trước), dùng trực tiếp; không tính từ chỉ số vì kỳ gốc đổi từ T1/2025'),
            'cpi_health': ('CPI nhóm thuốc và dịch vụ y tế (gồm cả giá dịch vụ khám chữa bệnh)', 'index_2024', 'Chỉ số giá, kỳ gốc 2024 = 100; các tháng trước 2025 dựng ngược từ CPI so cùng kỳ')}
    for k, (nm, basis, dfn) in spec.items():
        s = d['series'].get(k) or {}
        if k == 'iip_pharma_ytd':
            for m, v in (d['series'].get('iip_pharma') or {}).items():
                if m.endswith('-01'):
                    s.setdefault(m, v)
        if not s:
            continue
        ms = sorted(s)
        out[k] = meta(series_id=k, indicator_name=nm, frequency='monthly', unit='%' if basis != 'index_2024' else 'chỉ số', basis=basis, data_definition=dfn,
                      geographic_scope='Việt Nam', source_url=d['files'].get(ms[-1]) or d['url'], source_document='Cục Thống kê (NSO), biểu số liệu kinh tế – xã hội hằng tháng',
                      publication_date=None, data_status='actual', records=[[m, s[m]] for m in ms], first=ms[0], last=ms[-1], n=len(ms))
    return out


def curated(name):
    return (jl(MK / name) or {}).get('observations', [])


def main():
    wb, ct, cu, ns = build_wb(), build_comtrade(), build_customs(), build_nso()
    put(MK / 'worldbank.json', wb)
    put(MK / 'comtrade-hs.json', ct)
    put(MK / 'customs-import.json', cu)
    put(MK / 'nso.json', ns)
    cur = {n: curated(n + '.json') for n in ('market-size', 'channel-mix', 'capita-spend', 'bhyt')}
    cov = []
    for blk in (wb, cu, ns):
        for k, s in blk.items():
            cov.append({'dataset': k, 'name': s['indicator_name'], 'frequency': s['frequency'], 'first': s['first'], 'last': s['last'], 'n': s['n'], 'missing': s.get('missing', []), 'source': s['source_document']})
    if ct.get('years'):
        ys = sorted(ct['years'])
        cov.append({'dataset': 'comtrade-hs', 'name': 'Nhập/xuất khẩu theo mã HS và nước đối tác (UN Comtrade)', 'frequency': 'annual', 'first': ys[0], 'last': ys[-1], 'n': len(ys), 'missing': [str(y) for y in range(int(ys[0]), int(ys[-1]) + 1) if str(y) not in ct['years']], 'source': ct['source']})
    for n, rows in cur.items():
        if rows:
            ps = sorted(r['period'] for r in rows)
            cov.append({'dataset': n, 'name': n, 'frequency': 'annual', 'first': ps[0], 'last': ps[-1], 'n': len(rows), 'missing': [], 'source': 'chép tay có trích nguyên văn'})
    put(MK / 'coverage.json', {'built': TODAY, 'datasets': cov})
    bundle = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'worldbank': wb, 'comtrade': ct, 'customs': cu, 'nso': ns, 'curated': cur, 'coverage': cov}
    text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'data/pharma-market.js').write_text('window.PHARMA_MARKET = ' + text.replace('<', '\\u003c') + ';\n', encoding='utf-8', newline='')
    print('pharma-market.js', len(text) // 1024, 'KB;', ', '.join(f"{c['dataset']}:{c['n']}" for c in cov))
    return 0


if __name__ == '__main__':
    sys.exit(main())
