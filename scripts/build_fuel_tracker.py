"""Vietnam Fuel Distribution Tracker (Dầu khí 05): ghép dữ liệu → data/fuel-tracker.js (window.FUEL) + data/fuel/normalized.csv.
Nguồn:
- data/fuel/raw/*.csv: bộ bổ sung một phần 04/12/2026 (Xang_dau_VN_CSV), giữ nguyên, không sửa.
- data/fuel/import_2015_2018.json: nhập khẩu thành phẩm 2015–2018 từ WiData (lượng = trị giá / giá bình quân).
- data/oil-public-data.js: chuỗi Hải quan 2019+. data/daily-data.js: giá bán lẻ Petrolimex theo kỳ.
- 08/12/2026 (nâng cấp tab 05, chỉ đọc file của tab khác):
  data/fuel/nso-fuel.json (scripts/fetch_fuel_nso.py): sản xuất "Xăng, dầu", xuất khẩu xăng dầu (lượng), vận tải đường bộ;
  data/raw/public/nso-monthly.json: IIP chế biến chế tạo, khách hàng không; data/auto-sales.json: doanh số VAMA;
  data/oil-financials.js: doanh thu, lợi nhuận gộp hợp nhất PLX, OIL theo quý;
  data/fuel/wi/bog_balance_plx_oil.json: số dư Quỹ bình ổn giá trên BCTC hợp nhất PLX, OIL (WiData, fs_nonfin.bs324).
Quy tắc status (README bộ dữ liệu): reported / official_estimate lên chart; reported_approx, reported_lower_bound lên chart kèm cờ;
conflict, exclude_from_PLX, missing, not_applicable không lên chart (vẫn nằm trong normalized.csv). missing = null, không thành 0."""
import csv, io, json, sys
from pathlib import Path

D = Path(__file__).resolve().parents[1] / 'data'
RAW = D / 'fuel' / 'raw'
FIELDS = ['period', 'entity', 'metric', 'product', 'value', 'unit', 'scope', 'source_url', 'publication_date', 'status', 'note']
CHART_OK = {'reported', 'official_estimate', 'reported_approx', 'reported_lower_bound'}
FLAG = {'official_estimate': 'ước thực hiện', 'reported_approx': 'xấp xỉ', 'reported_lower_bound': 'cận dưới'}
SHEETS = {'01_Thi_truong': 'market', '02_San_luong': 'volumes', '03_Cua_hang': 'stores', '04_Gia_the_gioi': 'world',
          '05_Gia_noi_dia': 'domestic', '06_Cau_phan_thue': 'components', '07_Nhap_khau': 'import_by_product'}


def js(name):
    s = io.open(D / name, encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])


def dedupe_key(r):
    return (r['period'], r['entity'], r['metric'], r['product'], r['scope'], r['source_url'], r['unit'], r['value'])


def load_raw():
    """Trả {nhóm: [dòng]} và thống kê; chống trùng theo kỳ, đơn vị, chỉ tiêu, sản phẩm, phạm vi, nguồn."""
    groups, stats = {}, {}
    for sheet, g in SHEETS.items():
        rows, seen, dup = [], set(), 0
        for r in csv.DictReader(io.open(RAW / f'{sheet}.csv', encoding='utf-8-sig', newline='')):
            r = {k: (r.get(k) or '').strip() for k in FIELDS}
            k = dedupe_key(r)
            if k in seen: dup += 1; continue
            seen.add(k)
            r['value'] = float(r['value']) if r['value'] != '' else None
            if r['status'] == 'missing': r['value'] = None  # missing luôn là null
            r['chart'] = r['status'] in CHART_OK and r['value'] is not None
            r['flag'] = FLAG.get(r['status'], '')
            rows.append(r)
        groups[g] = rows
        stats[g] = {'rows': len(rows), 'with_value': sum(r['value'] is not None for r in rows), 'chart': sum(r['chart'] for r in rows), 'duplicates_dropped': dup}
    return groups, stats


def import_monthly():
    old = json.load(io.open(D / 'fuel' / 'import_2015_2018.json', encoding='utf-8'))['records']
    c = js('oil-public-data.js')['customs']['series']
    imp = {}
    for r in old:
        imp[r['m']] = {'value': r['value_musd'], 'qty_kt': round(r['value_musd'] / r['price_usd_kg'], 1), 'basis': 'wi_derived'}
    for m in sorted(c['imp_fuel']):
        if m >= '2019-01' and m in c['imp_fuel_q']:
            imp[m] = {'value': round(c['imp_fuel'][m], 3), 'qty_kt': round(c['imp_fuel_q'][m] / 1000, 1), 'basis': 'customs'}
    months = sorted(imp)
    for m in months:
        imp[m]['price'] = round(imp[m]['value'] / imp[m]['qty_kt'] * 1000, 1)  # USD/tấn
    return {'months': months, 'rows': [imp[m] for m in months]}


def retail_petrolimex():
    dd = js('daily-data.js')

    def find(o):
        if isinstance(o, dict):
            if 'retail_fuel' in o: return o['retail_fuel']
            for v in o.values():
                r = find(v)
                if r: return r
    rf = find(dd)
    return [{k: x[k] for k in ('date', 'e5', 'ron95', 'diesel', 'article_url')} for x in rf['records']]


def nso_fuel():
    f = D / 'fuel' / 'nso-fuel.json'
    return json.load(io.open(f, encoding='utf-8')) if f.exists() else {'series': {}, 'status': {}}


def supply_monthly(im):
    """5.1 Cân đối nguồn cung theo tháng, cùng đơn vị nghìn tấn: sản xuất (NSO) + nhập khẩu (Hải quan) − xuất khẩu.
    Kiểm tra trước khi dùng (sai thì để null, không nội suy, không gán 0):
    - sản xuất tháng m có hai số: (a) số sơ bộ/ước tính trong biểu tháng m, m+1; (b) mức cùng kỳ NSO tính lại, suy từ cột % so cùng kỳ
      của biểu tháng m+12 (cơ sở đã điều chỉnh, là số WiData dùng). Biểu NSO đôi khi chép nguyên số của tháng trước (vd biểu T4/2025
      lặp số T3/2025) nên số trùng hệt tháng liền trước bị loại. Có cả (a) và (b): lệch ≤ 15% thì dùng (b), lệch hơn thì để trống;
      chỉ có một số (12 tháng gần nhất chỉ có (a)) thì dùng số đó;
    - xuất khẩu: ưu tiên lượng Hải quan (customs exp_fuel_q nếu có); không có thì lấy số SƠ BỘ của biểu Hàng hóa xuất khẩu NSO,
      chỉ khi lượng nhập khẩu xăng dầu cùng biểu, cùng cột khớp số Hải quan trong ±3% (xác nhận đúng cột, đúng số chính thức).
    Nguồn cung ròng chỉ tính khi đủ cả ba vế."""
    n = nso_fuel()
    S, ST = n['series'], n['status']
    prod, pst, ly = S.get('fuel_output', {}), ST.get('fuel_output', {}), S.get('fuel_output_ly', {})
    cs = js('oil-public-data.js')['customs']['series']
    imp = {m: r['qty_kt'] for m, r in zip(im['months'], im['rows']) if r.get('basis') == 'customs'}
    exp_c = {m: v / 1000 for m, v in cs.get('exp_fuel_q', {}).items()}
    ne, nst, ni = S.get('fuel_export_q', {}), ST.get('fuel_export_q', {}), S.get('fuel_import_q_nso', {})
    months = sorted(m for m in set(prod) | set(imp) if m >= '2019-01')
    dup = lambda d, m: d.get(m) is not None and d.get(ym_back(m, 1)) is not None and abs(d[m] - d[ym_back(m, 1)]) < 1e-3
    rows, dropped = [], []
    for m in months:
        a = prod.get(m) if not dup(prod, m) else None
        b = ly.get(m) if not dup(ly, m) else None
        i = imp.get(m)
        if a is not None and b is not None:
            p, pst_m = (b, 'nso_cung_ky') if abs(a / b - 1) <= 0.15 else (None, '')
        elif b is not None:
            p, pst_m = b, 'nso_cung_ky'
        elif a is not None:
            p, pst_m = a, pst.get(m, '')
        else:
            p, pst_m = None, ''
        if p is None and (prod.get(m) is not None or ly.get(m) is not None):
            dropped.append(m)
        if m in exp_c:
            e, es = exp_c[m], 'customs'
        elif m in ne and i and ni.get(m) and abs(ni[m] / i - 1) <= 0.03 and not float(ne[m]).is_integer():
            e, es = ne[m], 'nso_so_bo'
        else:
            e, es = None, ''
        rows.append({'m': m, 'prod': round(p, 1) if p is not None else None, 'prod_st': pst_m,
                     'imp': i, 'exp': round(e, 1) if e is not None else None, 'exp_src': es,
                     'net': round(p + i - e, 1) if None not in (p, i, e) else None})
    return {'rows': rows, 'unit': 'nghìn tấn', 'prod_dropped': dropped, 'retrieved_at': n.get('retrieved_at', ''),
            'method': 'Nguồn cung ròng = sản xuất xăng, dầu (NSO) + nhập khẩu xăng dầu (Hải quan) − xuất khẩu xăng dầu (Hải quan hoặc số sơ bộ NSO đã kiểm chéo); nghìn tấn. Không phải tiêu thụ thực tế: chưa trừ thay đổi tồn kho.'}


def ym_back(m, k=12):
    y, mm = int(m[:4]), int(m[5:])
    t = y * 12 + mm - 1 - k
    return f'{t // 12}-{t % 12 + 1:02d}'


def yoy_levels(d):
    return {m: round((v / d[ym_back(m)] - 1) * 100, 2) for m, v in d.items() if d.get(ym_back(m))}


def demand_indicators():
    """5.6 Chỉ báo nhu cầu (không phải sản lượng tiêu thụ xăng dầu): % so cùng kỳ theo tháng."""
    n = nso_fuel()['series']
    pub = json.load(io.open(D / 'raw' / 'public' / 'nso-monthly.json', encoding='utf-8'))['series']
    auto = json.load(io.open(D / 'auto-sales.json', encoding='utf-8'))['vama']['reported']
    NSO = 'https://www.nso.gov.vn/'
    out = {
        'road_tkm': ('Luân chuyển hàng hóa đường bộ', 'tấn.km', n.get('road_freight_tkm_yoy', {}), 'NSO công bố', NSO),
        'road_t': ('Vận chuyển hàng hóa đường bộ', 'tấn', n.get('road_freight_t_yoy', {}), 'NSO công bố', NSO),
        'road_paxkm': ('Luân chuyển hành khách đường bộ', 'lượt khách.km', n.get('road_paxkm_yoy', {}), 'NSO công bố', NSO),
        'air_pax': ('Hành khách vận chuyển bằng đường hàng không', 'lượt khách', yoy_levels(pub.get('air_pax', {})), 'tính từ số NSO các tháng', NSO),
        'iip_mfg': ('IIP công nghiệp chế biến, chế tạo', 'chỉ số', {m: v for m, v in pub.get('iip_mfg_yoy', {}).items()}, 'NSO công bố', NSO),
        'vama': ('Doanh số ô tô (thành viên VAMA báo cáo)', 'xe', yoy_levels(auto), 'tính từ số VAMA các tháng; thành viên VAMA thay đổi theo thời gian', 'https://vama.org.vn/'),
    }
    return {k: {'name': a, 'unit': u, 'basis': b, 'url': url, 'yoy': dict(sorted((m, v) for m, v in d.items() if m >= '2019-01'))}
            for k, (a, u, d, b, url) in out.items() if d}


def company_fin():
    """5.13 Doanh thu, lợi nhuận gộp HỢP NHẤT PLX và OIL theo quý (tỷ đồng); gồm cả mảng ngoài xăng dầu nên không chia cho sản lượng."""
    F = js('oil-financials.js')
    out = {'periods': F['periods'], 'source': F['source'], 'url': F['url'], 'captured': F.get('captured', '')}
    for t in ('PLX', 'OIL'):
        d = F['data'].get(t, {})
        out[t] = {k: d.get(k) for k in ('revenue', 'gross')}
    return out


def bog_balance():
    """5.14 Số dư Quỹ bình ổn giá cuối quý trên BCTC hợp nhất PLX, OIL (tỷ đồng). Số dư tại doanh nghiệp, không phải số dư toàn quốc;
    không tách trích lập, chi sử dụng (nguồn chỉ có số dư)."""
    f = D / 'fuel' / 'wi' / 'bog_balance_plx_oil.json'
    if not f.exists():
        return None
    w = json.load(io.open(f, encoding='utf-8'))
    cols, rows = w['result']['data']['cot'], w['result']['data']['dong']
    i = {c: k for k, c in enumerate(cols)}
    per = {}
    for r in rows:
        if r[i['bs324']] is None:
            continue
        per.setdefault(f"{r[i['year']]}Q{r[i['quarter']]}", {})[r[i['symbol']]] = round(r[i['bs324']] / 1e9, 1)
    ps = sorted(per)
    return {'periods': ps, 'PLX': [per[p].get('PLX') for p in ps], 'OIL': [per[p].get('OIL') for p in ps],
            'captured': w.get('captured', ''), 'source': 'WiData · BCTC hợp nhất (fs_nonfin, khoản mục Quỹ bình ổn giá, bs324)'}


def build():
    groups, stats = load_raw()
    out = dict(groups)
    out['import_monthly'] = import_monthly()
    out['supply'] = supply_monthly(out['import_monthly'])
    out['demand'] = demand_indicators()
    out['fin'] = company_fin()
    out['bog_balance'] = bog_balance()
    out['retail'] = retail_petrolimex()
    out['stats'] = stats
    out['asof'] = max([out['import_monthly']['months'][-1]] + [r['m'] for r in out['supply']['rows'] if r['prod'] is not None])
    return out


def write(o):
    slim = dict(o)  # bản cho trình duyệt: bỏ dòng missing/not_applicable (vẫn nằm đủ trong normalized.csv)
    for g in SHEETS.values():
        slim[g] = [r for r in o[g] if r['status'] not in ('missing', 'not_applicable')]
    io.open(D / 'fuel-tracker.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(slim, ensure_ascii=False))
    io.open(D / 'fuel-tracker.js', 'w', encoding='utf-8', newline='\n').write('window.FUEL=' + json.dumps(slim, ensure_ascii=False) + ';\n')
    with io.open(D / 'fuel' / 'normalized.csv', 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['group'] + FIELDS + ['chart'])
        for g in SHEETS.values():
            for r in o[g]:
                w.writerow([g] + [('' if r[k] is None else r[k]) for k in FIELDS] + [int(r['chart'])])


if __name__ == '__main__':
    o = build()
    if '--check' in sys.argv:
        bad = [r for g in SHEETS.values() for r in o[g] if r['status'] == 'missing' and r['value'] is not None]
        assert not bad, 'missing phải là null'
        print('ok', o['stats'])
    else:
        write(o)
        im = o['import_monthly']
        print(im['months'][0], im['months'][-1], len(o['retail']), json.dumps(o['stats'], ensure_ascii=False))
