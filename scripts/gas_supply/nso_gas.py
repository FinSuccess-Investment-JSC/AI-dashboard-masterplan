#!/usr/bin/env python3
"""Cục Thống kê (NSO) -> sản lượng "Khí đốt thiên nhiên dạng khí" (triệu m3).

Pha 1 `fetch`: duyệt kho báo cáo KT-XH hàng tháng, lưu file gốc (xlsx/xls/pdf/doc/docx) vào data/raw/gas-supply/nso/files/,
               manifest data/raw/gas-supply/nso/manifest.json (bài, ngày đăng, file, sha256). Incremental: bỏ qua file đã có.
Pha 2 `extract`: đọc bảng "Một số sản phẩm chủ yếu của ngành công nghiệp", rút dòng khí + header kỳ, ghi
               data/raw/gas-supply/nso/extracted.json (mỗi dòng = 1 quan sát theo từng báo cáo -> lưu revision).
Pha 3 `build`: dựng data/gas-supply/domestic_gas_production_{monthly,annual}.json + registry/nso.json.
    python scripts/gas_supply/nso_gas.py fetch|extract|build|all   [--since 2015]
Không nội suy: tháng không có số trong báo cáo nào = không có quan sát (Missing được liệt kê ở registry).
"""
import sys, re, json, time, hashlib, datetime, urllib.request, urllib.parse
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/nso'; FILES = RAW / 'files'
OUT = ROOT / 'data/gas-supply'
UA = {'User-Agent': 'Mozilla/5.0'}
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
LIST = 'https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/'
ART = re.compile(r'href="(https://www\.nso\.gov\.vn/(?:bai-top|tin-tuc-thong-ke|du-lieu-va-so-lieu-thong-ke)/\d{4}/\d+/[^"]+)"')
ATT = re.compile(r'href="(https://www\.nso\.gov\.vn/wp-content/uploads/[^"]+\.(?:xlsx|xls|pdf|docx|doc))"', re.I)


def get(u, binary=False, t=60):
    for i in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
            return b if binary else b.decode('utf8', 'replace')
        except Exception:
            time.sleep(2 + i)
    return None


def fetch(since):
    RAW.mkdir(parents=True, exist_ok=True); FILES.mkdir(exist_ok=True)
    mf = RAW / 'manifest.json'
    man = json.loads(mf.read_text('utf8')) if mf.exists() else {}
    for p in range(1, 40):
        h = get(LIST + ('' if p == 1 else f'?paged={p}'))
        if not h: break
        urls = sorted(set(ART.findall(h)))
        if not urls: break
        for u in urls:
            if u in man and (man[u].get('published') or man[u].get('skipped')) and (man[u].get('files') or man[u].get('skipped')): continue
            a = get(u)
            if not a: continue
            t = re.search(r'<title>([^<]*)</title>', a); title = (t.group(1) if t else '').replace('&#8211;', '-').strip()
            pub = re.search(r'date-of-issue">[^<]*<span>(\d\d)/(\d\d)/(\d{4})</span>', a)
            ys = re.findall(r'(20\d\d)', title + u)
            if ys and min(int(y) for y in ys[-1:]) < since: man[u] = {'title': title, 'skipped': 'before-since'}; continue
            fl = []
            for f in sorted(set(ATT.findall(a))):
                name = urllib.parse.unquote(f.split('/uploads/')[1]).replace('/', '_')
                dest = FILES / name
                if not dest.exists():
                    b = get(f, True)
                    if b: dest.write_bytes(b)
                if dest.exists():
                    fl.append({'url': f, 'file': name, 'sha256': hashlib.sha256(dest.read_bytes()).hexdigest()})
            man[u] = {'title': title, 'published': f'{pub.group(3)}-{pub.group(2)}-{pub.group(1)}' if pub else None, 'retrieved_at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'files': fl}
            print(p, title[:70], len(fl), flush=True)
        mf.write_text(json.dumps(man, ensure_ascii=False, indent=1), 'utf8')
    mf.write_text(json.dumps(man, ensure_ascii=False, indent=1), 'utf8')



# ----------------------------------------------------------------------------------------------- extract
import unicodedata
GAS = re.compile(r'^\s*kh[ií] đ[ốo]t thi[eê]n nhi[eê]n d[aạ]ng kh[ií]', re.I)
ROMAN = {'i': 1, 'ii': 2, 'iii': 3, 'iv': 4}


def norm(x):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(x))).strip().lower()


def status_of(h):
    if 'sơ bộ' in h: return 'prelim'
    if 'ước tính' in h or 'uớc tính' in h: return 'estimate'
    if 'thực hiện' in h: return 'actual'
    if 'cộng dồn' in h: return 'estimate'
    return None


def hcell(v):
    if isinstance(v, str): return v
    if isinstance(v, (int, float)) and 2000 <= v <= 2100 and float(v).is_integer(): return str(int(v))
    return ''


def classify(rows, ri, report_year):
    """Từ dòng khí rows[ri] -> list (col, kind, status, year, num, label, value). Header = các ô chuỗi phía trên theo cột."""
    r = rows[ri]; out = []
    hdr = {}
    for c in range(2, len(r)):
        hdr[c] = norm(' '.join(hcell(rows[j][c]) for j in range(ri) if len(rows[j]) > c))
    years = [int(y) for h in hdr.values() for y in re.findall(r'(20\d\d)', h)]
    Y = report_year or (max(years) if years else None)
    cols = [c for c in hdr if isinstance(r[c], (int, float)) and hdr[c] and 'so với' not in hdr[c] and '(%)' not in hdr[c]]
    for c in cols:
        h = hdr[c]; st = status_of(h)
        if st is None: continue  # cột tăng trưởng (so với cùng kỳ) hoặc không rõ trạng thái số liệu
        yy = re.search(r'(20\d\d)', h); yr = int(yy.group(1)) if yy else None
        m_cum = re.search(r'(?:cộng dồn|ước tính|sơ bộ|thực hiện)?\s*(\d{1,2})\s*tháng', h)
        mq = re.search(r'qu[ýí]\s*(iv|iii|ii|i)', h)
        m_m = re.search(r'tháng\s*0?(\d{1,2})', h)
        if m_cum and not re.search(r'tháng\s*0?\d', h.replace(m_cum.group(0), '')) and ('tháng năm' in h or 'tháng ' in h) and (re.search(r'\d\s*tháng', h)):
            kind, num = 'cum_months', int(m_cum.group(1))
        elif mq: kind, num = 'quarter', ROMAN[mq.group(1)]
        elif m_m: kind, num = 'month', int(m_m.group(1))
        elif re.search(r'năm', h): kind, num = 'year', None
        else: continue
        out.append(dict(col=c, kind=kind, num=num, status=st, year=yr, label=h, value=float(r[c])))
    # năm: cột tháng/quý không ghi năm -> suy từ năm báo cáo; cột đứng trước cột kỳ báo cáo mà số tháng/quý lớn hơn -> năm trước
    mon = [o for o in out if o['kind'] in ('month', 'quarter')]
    for o in out:
        if o['year'] is None: o['year'] = Y
    if len(mon) >= 2:
        last = mon[-1]
        for o in mon[:-1]:
            if o['kind'] == last['kind'] and o['num'] > last['num'] and o['year'] == last['year'] and not re.search(r'20\d\d', o['label']): o['year'] -= 1
    return out, Y


def read_rows_xlsx(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    for ws in wb:
        yield ws.title, [list(r) for r in ws.iter_rows(values_only=True)]


def read_rows_xls(path):
    import xlrd
    from xlrd import book
    book.Book.handle_supbook = lambda self, data: None  # nhiều file xls NSO cũ có bản ghi SUPBOOK hỏng
    wb = xlrd.open_workbook(path)
    for ws in wb.sheets():
        yield ws.name, [[(c if c != '' else None) for c in ws.row_values(i)] for i in range(ws.nrows)]


def extract():
    man = json.loads((RAW / 'manifest.json').read_text('utf8'))
    res, nogas = [], []
    seen = set()
    for url, a in man.items():
        for f in a.get('files', []):
            fn = f['file']; ext = fn.rsplit('.', 1)[-1].lower()
            if ext not in ('xlsx', 'xls') or f['sha256'] in seen: continue
            seen.add(f['sha256']); path = FILES / fn; hit = False
            try:
                it = read_rows_xlsx(path) if ext == 'xlsx' else read_rows_xls(path)
                for sheet, rows in it:
                    for i, r in enumerate(rows):
                        if r and isinstance(r[0], str) and GAS.match(r[0]) and len(r) > 2 and isinstance(r[2], (int, float)):
                            cl, Y = classify(rows, i, None)
                            for o in cl:
                                o.update(file=fn, article=url, published=a.get('published'), title=a.get('title'), sheet=sheet, row=i + 1,
                                         row_label=r[0].strip(), unit=(r[1] or '').strip() if isinstance(r[1], str) else None, report_year=Y,
                                         sha256=f['sha256'], file_url=f['url'])
                                res.append(o)
                            hit = True
            except Exception as e:
                nogas.append({'file': fn, 'error': repr(e)}); continue
            if not hit: nogas.append({'file': fn, 'error': 'no gas row'})
    (RAW / 'extracted.json').write_text(json.dumps({'rows': res, 'no_gas_row': nogas}, ensure_ascii=False, indent=0), 'utf8')
    print('extracted', len(res), 'rows;', len(nogas), 'files without gas row')


# ----------------------------------------------------------------------------------------------- build
import calendar, statistics
STATUS = {'actual': 'Reported actual', 'prelim': 'Official preliminary', 'estimate': 'Official estimated actual'}
BASIS = 'NSO bảng "Một số sản phẩm chủ yếu của ngành công nghiệp": Khí đốt thiên nhiên dạng khí (khí khai thác, đơn vị triệu m3)'
SRC = 'nso_monthly_report'


def build():
    ext = json.loads((RAW / 'extracted.json').read_text('utf8'))['rows']
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    snap = RAW / 'wi_snapshot_20261206.json'
    wi = json.loads(snap.read_text('utf8')) if snap.exists() else {}
    OUT.mkdir(parents=True, exist_ok=True); (OUT / 'registry').mkdir(exist_ok=True); (OUT / 'reports').mkdir(exist_ok=True)
    by, quarters, years = {}, {}, {}
    rk = {}  # kỳ báo cáo của từng file = tháng muộn nhất trong file -> thứ tự revision theo kỳ báo cáo, không theo ngày đăng (kho lưu trữ đăng lại hàng loạt)
    for o in ext:
        if o['kind'] == 'month' and o['year']: rk[o['file']] = max(rk.get(o['file'], (0, 0)), (o['year'], o['num']))
    for o in ext:
        pub = (o.get('published') or '')[:10] or None
        rec = dict(o, pub=pub)
        if o['kind'] == 'month': by.setdefault((o['year'], o['num']), []).append(rec)
        elif o['kind'] == 'quarter' and o['year']: quarters.setdefault((o['year'], o['num']), []).append(rec)
        elif o['kind'] == 'year': years.setdefault(o['year'], []).append(rec)
    for d in (by, quarters, years):
        for k, lst in d.items():
            seen = set(); keep = []
            for r in sorted(lst, key=lambda r: (rk.get(r['file'], (0, 0)), r['file'])):
                if r['file'] in seen: continue
                seen.add(r['file']); keep.append(r)
            d[k] = keep

    def mk(y, m, r, i, latest):
        ps = datetime.date(y, m, 1); pe = datetime.date(y, m, calendar.monthrange(y, m)[1])
        return dict(series_id='vn_gas_production_nso_monthly', asset_id='vn_total', metric_id='natural_gas_production',
                    observation_date=pe.isoformat(), period_start=ps.isoformat(), period_end=pe.isoformat(), original_fiscal_period=None,
                    frequency='monthly', value=round(r['value'], 4), original_value=r['value'], unit='million_m3', original_unit=r.get('unit') or 'Triệu m3',
                    measurement_basis=BASIS, scope='Vietnam national', data_status=STATUS[r['status']], source_id=SRC, source_url=r['file_url'],
                    source_document=r['file'], source_page=f"{r['sheet']}!row{r['row']}; header: {r['label']}", publication_date=r['pub'], retrieved_at=now,
                    revision_id=f"nso-{y}-{m:02d}-r{i}", is_latest=latest, report_article=r['article'])
    latest_obs, revisions = [], []
    for (y, m) in sorted(by):
        lst = by[(y, m)]
        rv = [mk(y, m, r, i, i == len(lst)) for i, r in enumerate(lst, 1)]
        revisions += rv; latest_obs.append(rv[-1])
    nso_months = set(by)
    wifill, wicheck = [], []
    for k, v in (wi.get('monthly') or {}).items():
        y, m = map(int, k.split('-'))
        if (y, m) in nso_months:
            nv = [o for o in latest_obs if o['observation_date'][:7] == k][0]['value']
            if abs(nv - v) > 0.5: wicheck.append({'month': k, 'nso_latest': nv, 'wi': v})
            continue
        continue  # KHÔNG lấp bằng Wi: chuỗi Wi lệch rõ so với số NSO công bố (xem registry); tháng thiếu giữ Missing
        ps = datetime.date(y, m, 1); pe = datetime.date(y, m, calendar.monthrange(y, m)[1])
        wifill.append(dict(series_id='vn_gas_production_nso_monthly', asset_id='vn_total', metric_id='natural_gas_production',
                    observation_date=pe.isoformat(), period_start=ps.isoformat(), period_end=pe.isoformat(), original_fiscal_period=None, frequency='monthly',
                    value=v, original_value=v, unit='million_m3', original_unit=wi['unit'],
                    measurement_basis='WiData macro 82080 (bản sao chỉ tiêu NSO SLSX Khí đốt thiên nhiên dạng khí); file gốc NSO chưa lấy được cho tháng này',
                    scope='Vietnam national', data_status='Official preliminary', source_id=wi['source_id'], source_url='wi_data_macro indicator_id=82080 (WiMCP)',
                    source_document='wi_snapshot_20261206.json', source_page=None, publication_date=None, retrieved_at=wi['retrieved_at'] + 'T00:00:00+00:00',
                    revision_id=f"wi82080-{y}-{m:02d}-r1", is_latest=True, report_article=None))
    monthly = sorted(latest_obs + wifill, key=lambda o: o['observation_date'])
    ms = [o['observation_date'][:7] for o in monthly]
    first, last = ms[0], ms[-1]
    exp = []; y, m = int(first[:4]), int(first[5:])
    while f'{y}-{m:02d}' <= last:
        exp.append(f'{y}-{m:02d}'); m += 1
        if m > 12: m = 1; y += 1
    missing = [e for e in exp if e not in ms]
    lv = {(o['observation_date'][:4], o['observation_date'][5:7]): o['value'] for o in monthly}
    qcheck = []
    for (y, q), lst in sorted(quarters.items()):
        v3 = [lv.get((str(y), f'{mm:02d}')) for mm in range(3 * q - 2, 3 * q + 1)]
        if None in v3: continue
        qv = lst[-1]['value']; qcheck.append({'quarter': f'{y}Q{q}', 'sum3m': round(sum(v3), 2), 'nso_quarter': qv, 'diff': round(sum(v3) - qv, 2)})
    first_pub = []
    for (y, m), l in by.items():
        if l[0]['pub']:
            dd = (datetime.date.fromisoformat(l[0]['pub']) - datetime.date(y, m, calendar.monthrange(y, m)[1])).days
            if 0 <= dd <= 45 and y >= 2021: first_pub.append(dd)  # trước 2021 ngày đăng là ngày đăng lại kho lưu trữ
    lag = {'first_release_days_after_month_end': {'median': statistics.median(first_pub), 'min': min(first_pub), 'max': max(first_pub), 'n': len(first_pub)}} if first_pub else {}

    def aobs(y, v, st, series, src, url, doc, page, pub, unit, ounit, basis, rid, latest=True):
        return dict(series_id=series, asset_id='vn_total', metric_id='natural_gas_production', observation_date=f'{y}-12-31', period_start=f'{y}-01-01', period_end=f'{y}-12-31',
                    original_fiscal_period=None, frequency='annual', value=v, original_value=v, unit=unit, original_unit=ounit, measurement_basis=basis, scope='Vietnam national',
                    data_status=st, source_id=src, source_url=url, source_document=doc, source_page=page, publication_date=pub, retrieved_at=now, revision_id=rid, is_latest=latest, report_article=None)
    annual = []
    for y, lst in sorted(years.items()):
        for i, r in enumerate(lst, 1):
            annual.append(aobs(y, r['value'], STATUS[r['status']], 'vn_gas_production_nso_annual', SRC, r['file_url'], r['file'], f"{r['sheet']}!row{r['row']}; header: {r['label']}", r['pub'],
                               'million_m3', 'Triệu m3', BASIS + ' (cột năm)', f'nso-{y}-annual-r{i}', i == len(lst)))
    for y in sorted({int(k[:4]) for k in ms}):
        mm = [lv.get((str(y), f'{m:02d}')) for m in range(1, 13)]
        if None in mm: continue
        src_ok = all(any(o['observation_date'][:7] == f'{y}-{m:02d}' and o['source_id'] == SRC for o in monthly) for m in range(1, 13))
        annual.append(aobs(y, round(sum(mm), 3), 'Derived from reported data', 'vn_gas_production_nso_annual_sum12m', 'derived_sum_of_monthly', None, None,
                           'tổng 12 tháng dương lịch của domestic_gas_production_monthly' + ('' if src_ok else ' (có tháng lấy từ bản sao Wi)'), None, 'million_m3', 'Triệu m3',
                           'Tổng 12 tháng; không phải số năm chính thức', f'derived-{y}'))
    e = wi.get('eia_via_wi', {})
    for k, v in sorted((e.get('yearly') or {}).items()):
        annual.append(aobs(int(k), v, 'Reported actual', 'vn_dry_gas_production_eia_annual', e['source_id'], 'https://www.eia.gov/international/data/country/VNM (qua WiData industry table 355)',
                           'wi_snapshot_20261206.json', None, None, 'billion_m3', e['unit'], 'EIA International: dry natural gas production (khí khô); định nghĩa KHÁC chỉ tiêu NSO, không cộng/so trực tiếp', f'eia-{k}'))
    annual.sort(key=lambda o: (o['series_id'], o['observation_date']))
    notes = ['observations = bản số liệu mới nhất theo từng kỳ (chart mặc định); revisions = mọi phiên bản đã công bố (ước tính -> thực hiện -> điều chỉnh).',
             'Tháng không có số trong báo cáo NSO nào đã tải thì để Missing (xem registry coverage.missing_months); không nội suy, không lấp bằng WiData vì chuỗi Wi lệch lớn so với số NSO công bố.',
             'publication_date = Ngày đăng trên website NSO; với báo cáo trước 2021 đó là ngày đăng lại kho lưu trữ (2019-2020), không phải ngày phát hành gốc. Revision sắp xếp theo kỳ báo cáo.',
             'Một số tháng NSO công bố trùng giá trị liên tiếp (ví dụ 574,56 cho cả tháng 4 và tháng 5/2026): giữ nguyên theo nguồn.']
    (OUT / 'domestic_gas_production_monthly.json').write_text(json.dumps({'dataset': 'domestic_gas_production_monthly', 'generated_at': now, 'unit': 'million_m3', 'observations': monthly, 'revisions': revisions, 'notes': notes}, ensure_ascii=False, indent=1), 'utf8')
    (OUT / 'domestic_gas_production_annual.json').write_text(json.dumps({'dataset': 'domestic_gas_production_annual', 'generated_at': now, 'observations': annual, 'notes': ['Ba series riêng: vn_gas_production_nso_annual (số NSO), vn_gas_production_nso_annual_sum12m (tổng 12 tháng), vn_dry_gas_production_eia_annual (EIA khí khô, tỷ m3, khác định nghĩa).']}, ensure_ascii=False, indent=1), 'utf8')
    reg = {'sources': [
        {'source_id': SRC, 'source_name': 'Cục Thống kê - Báo cáo tình hình KT-XH hàng tháng (biểu SPCN)', 'source_url': LIST, 'dataset': 'domestic_gas_production_monthly',
         'expected_frequency': 'monthly (kèm quý/năm)', 'historical_start_date': first, 'latest_observation_date': max(o['observation_date'] for o in latest_obs), 'last_successful_retrieval': now,
         'typical_publication_lag': lag, 'coverage': {'months_with_nso_file': len(nso_months), 'months_wi_fill': len(wifill), 'missing_months': missing,
                                                      'quarter_reconciliation_max_abs_diff': max([abs(q['diff']) for q in qcheck], default=None), 'quarter_checks': len(qcheck), 'quarter_diffs_gt_1': [q for q in qcheck if abs(q['diff']) > 1]},
         'access_method': 'HTTP scrape trang kho báo cáo + tải xlsx/xls đính kèm (scripts/gas_supply/nso_gas.py)', 'license_status': 'Dữ liệu công khai của cơ quan thống kê nhà nước; ghi nguồn khi dùng'},
        {'source_id': 'wi_macro_82080', 'source_name': 'WiData macro indicator 82080 (bản sao NSO)', 'source_url': 'WiMCP wi_data_macro', 'dataset': 'domestic_gas_production_monthly', 'expected_frequency': 'monthly',
         'historical_start_date': '2013-01', 'latest_observation_date': max(wi.get('monthly', {'0': 0}).keys()), 'last_successful_retrieval': wi.get('retrieved_at'), 'coverage': {'diffs_vs_nso_gt_0_5': wicheck},
         'access_method': 'MCP (cần phiên có WiMCP; bán tự động)', 'license_status': 'Theo điều khoản WiData; CHỈ đối chiếu, không đưa vào chuỗi chart (lệch NSO)'},
        {'source_id': 'wi_industry_1265367', 'source_name': 'EIA dry gas production qua WiData industry table 355', 'source_url': 'https://www.eia.gov/international/data/country/VNM', 'dataset': 'domestic_gas_production_annual',
         'expected_frequency': 'annual', 'historical_start_date': '2000', 'latest_observation_date': max((e.get('yearly') or {'0': 0}).keys()), 'last_successful_retrieval': e.get('retrieved_at'), 'access_method': 'MCP (bán tự động)', 'license_status': 'EIA công khai; qua Wi'},
        {'source_id': 'nso_local_stats', 'source_name': 'Thống kê địa phương (thongkehochiminh.nso.gov.vn) - đối chiếu theo địa bàn', 'source_url': 'https://thongkehochiminh.nso.gov.vn/', 'dataset': None, 'status': 'chưa ingest (xem reports/data-1.md)'}]}
    (OUT / 'registry/nso.json').write_text(json.dumps(reg, ensure_ascii=False, indent=1), 'utf8')
    print('monthly', len(monthly), 'rev', len(revisions), 'wi-fill', len(wifill), 'annual', len(annual), 'missing', len(missing), 'qchecks', len(qcheck), 'wi-diff', len(wicheck))
    print('first', first, 'last', last, 'lag', lag)
    print('missing months:', missing)


if __name__ == '__main__':
    since = int(sys.argv[sys.argv.index('--since') + 1]) if '--since' in sys.argv else 2013
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('fetch', 'all'): fetch(since)
    if cmd in ('extract', 'all'): extract()
    if cmd in ('build', 'all'): build()
