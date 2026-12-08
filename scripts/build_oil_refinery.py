"""Dầu khí › Lọc dầu: dựng bộ dữ liệu lọc dầu và gói data/oil-refinery.js.

- refinery_crude_benchmarks.json: Brent và Dubai bình quân tháng từ World Bank Pink Sheet (cùng một file, cùng kỳ
  bình quân) — tab Dầu thô toàn cầu chỉ có Brent (EIA), Dubai chỉ có từ 09/2024 trong chuỗi KNOC nên không đủ để vẽ chênh lệch.
- refinery_vn_output.json (08/12/2026): sản lượng "Xăng, dầu" và "Khí hoá lỏng (LPG)" sản xuất trong nước theo tháng
  (nghìn tấn) và chỉ số IIP ngành "Sản xuất than cốc, sản phẩm dầu mỏ tinh chế" (% so cùng kỳ), đọc từ biểu số liệu
  kinh tế – xã hội hằng tháng của Cục Thống kê. Dùng lại bộ đọc biểu của scripts/fetch_nso.py (không sửa file đó).
  Mỗi tháng lấy số sơ bộ ở biểu tháng sau; tháng mới nhất là số ước tính. Không dùng số cùng kỳ suy từ tốc độ tăng.
- refinery_us_product_stocks.json (08/12/2026): tồn kho jet fuel (kerosene-type) và dầu nhiên liệu cặn (residual
  fuel oil) của Mỹ theo tuần, EIA. Xăng và distillate dùng chuỗi chung SECTOR_DAILY (scripts/update_daily.py).
- bsr_inventory_breakdown.json, bsr_product_segments.json và các file còn lại trong data/oil/refinery/ viết tay
  từ nguồn đã mở (xem trường source/source_url của từng file).
- Dữ liệu dùng lại, không tạo bản trùng: nhập khẩu dầu thô (OIL_PUBLIC), Singapore crack/EIA/tồn kho (SECTOR_DAILY),
  BCTC hợp nhất BSR theo quý (OIL_FIN).

Chạy: python -X utf8 scripts/build_oil_refinery.py [--pink file.xlsx] [--nso-full] [--skip-nso] [--skip-eia] [--skip-pink] [--cache DIR]
Nguồn nào lỗi thì giữ file cũ của nguồn đó (không ghi đè bằng rỗng) và vẫn gói lại các file còn lại.
"""
import argparse, datetime as dt, hashlib, json, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data' / 'oil' / 'refinery'
PINK = 'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx'
FROM = '2015-01'
UA = 'FinSuccessDashboard/2.0 (public data research)'


def fetch(url, timeout=120):
    url = urllib.parse.quote(url, safe=':/?&=%~')  # tên file NSO có dấu tiếng Việt
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except urllib.error.URLError as e:  # một số máy thiếu chứng chỉ trung gian của nso.gov.vn: dùng curl như fetch_nso.py
        import subprocess
        if 'CERTIFICATE' not in str(e).upper():
            raise
        return subprocess.run(['curl', '-sfL', '-m', str(timeout), '-A', UA, url], check=True, capture_output=True).stdout


def write_json(name, doc):
    (OUT / f'{name}.json').write_bytes(json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode('utf-8'))


def benchmarks(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb['Monthly Prices'].iter_rows(values_only=True))
    updated = str(rows[3][0]) if rows[3] and rows[3][0] else ''
    head = rows[4]
    ib, idub = head.index('Crude oil, Brent'), head.index('Crude oil, Dubai')
    recs = []
    for r in rows[6:]:
        p = r[0]
        if not p or 'M' not in str(p):
            continue
        y, m = str(p).split('M')
        period = f'{y}-{m}'
        if period < FROM:
            continue
        b, d = r[ib], r[idub]
        if not isinstance(b, (int, float)) or not isinstance(d, (int, float)):
            continue
        recs.append({'period': period, 'brent': round(float(b), 2), 'dubai': round(float(d), 2)})
    if len(recs) < 100:
        raise ValueError('Pink Sheet: chuỗi Brent/Dubai quá ngắn')
    return {
        'dataset': 'refinery_crude_benchmarks', 'last_updated': updated.replace('Updated on ', ''),
        'frequency': 'monthly', 'unit': 'USD/thùng',
        'metric_definition': 'Giá dầu thô Brent và Dubai bình quân tháng, danh nghĩa USD',
        'calculation_method': 'Lấy nguyên từ sheet Monthly Prices; chênh lệch Brent − Dubai = Brent − Dubai cùng tháng (tính ở trình duyệt)',
        'geographic_coverage': 'Giá tham chiếu quốc tế, không phải giá dầu BSR hoặc Nghi Sơn thực mua',
        'source': 'World Bank Commodity Price Data (Pink Sheet)', 'source_url': PINK,
        'data_status': 'thực hiện (số lịch sử đã công bố)', 'records': recs,
        'note': 'Pink Sheet không có Oman; chưa có nguồn miễn phí ổn định cho Oman/Murban theo tháng.',
    }


# ---------- Cục Thống kê: xăng dầu, LPG sản xuất trong nước ----------
NSO_SPEC = {
    'fuel_output': ('prod', r'^xăng,? dầu', 'cur'),
    'lpg_output': ('prod', r'^khí hóa lỏng|^khí hoá lỏng', 'cur'),
    'iip_refined_yoy': ('iip', r'^sản xuất than cốc', 'yoy'),
    'fuel_output_ytd': ('prod', r'^xăng,? dầu', 'ytd'),
    'lpg_output_ytd': ('prod', r'^khí hóa lỏng|^khí hoá lỏng', 'ytd'),
}
NSO_NAMES = {'fuel_output': ('Xăng, dầu các loại', 'nghìn tấn'), 'lpg_output': ('Khí hoá lỏng (LPG)', 'nghìn tấn'),
             'iip_refined_yoy': ('IIP sản xuất than cốc, sản phẩm dầu mỏ tinh chế', '% so cùng kỳ'),
             'fuel_output_ytd': ('Xăng, dầu các loại · cộng dồn từ đầu năm', 'nghìn tấn'),
             'lpg_output_ytd': ('Khí hoá lỏng (LPG) · cộng dồn từ đầu năm', 'nghìn tấn')}


def nso_workbooks():
    """URL biểu tháng: danh sách sẵn có trong data/raw/public/nso-monthly.json (CI fetch_nso cập nhật) + năm hiện tại."""
    sys.path.insert(0, str(Path(__file__).parent))
    import fetch_nso as F
    urls = set()
    raw = ROOT / 'data/raw/public/nso-monthly.json'
    if raw.exists():
        urls |= set(json.loads(raw.read_text(encoding='utf-8')).get('files', {}).values())
    try:
        urls |= set(F.list_workbooks(first_year=dt.date.today().year))
    except Exception as e:  # danh sách media lỗi: dùng danh sách đã có
        print('NSO media list:', e, file=sys.stderr)
    return F, sorted(urls)


def nso_output(cache, full=False):
    F, urls = nso_workbooks()
    F.SPEC.clear(); F.SPEC.update(NSO_SPEC)  # chỉ đọc các dòng của tab Lọc dầu (biến trong module, file gốc không đổi)
    path = OUT / 'refinery_vn_output.json'
    old = json.loads(path.read_text(encoding='utf-8')) if path.exists() and not full else None
    cache.mkdir(parents=True, exist_ok=True)
    cell, rank, read = {}, {}, set()
    if old:  # tháng đã đọc: giữ nguyên với hạng cũ, chỉ đọc biểu mới
        read = set(old.get('files_read', []))
        for k, s in old['series'].items():
            for m, v in s['values'].items():
                cell[(k, m)] = (v, s['status'].get(m), s['files'].get(m))
                rank[(k, m)] = tuple(s.get('rank', {}).get(m, (0, 0, 0)))
    parsed = []
    for u in urls:
        if u in read:
            continue
        f = cache / u.split('uploads/')[1].replace('/', '_')
        try:
            if not f.exists():
                f.write_bytes(fetch(u)); time.sleep(0.6)
            rm, vals = F.parse(f)
        except Exception as e:
            print('NSO skip', u, e, file=sys.stderr)
            continue
        read.add(u)
        if rm and vals:
            parsed.append((rm, u, vals))
    # biểu mới hơn thắng; trong một biểu tháng trước (sơ bộ) đứng trên tháng hiện tại (ước tính)
    for (y, m), u, vals in sorted(parsed, key=lambda x: (x[0], x[1])):
        cur, prev = f'{y}-{m:02d}', '%d-%02d' % F.ym_prev(y, m)
        for key, v in vals.items():
            for slot, month, st in (('cur', cur, 'ước tính'), ('prev', prev, 'sơ bộ')):
                x = v.get(slot)
                if x is None:
                    continue
                r = (y, m, 1 if slot == 'prev' else 0)
                if r > rank.get((key, month), (0, 0, -1)):
                    rank[(key, month)] = r
                    cell[(key, month)] = (round(x, 3), st, u)
    if not cell:
        raise ValueError('NSO: không đọc được biểu nào')
    series = {}
    for key, (name, unit) in NSO_NAMES.items():
        ms = sorted(m for k, m in cell if k == key)
        series[key] = {'name': name, 'unit': unit, 'values': {m: cell[(key, m)][0] for m in ms},
                       'status': {m: cell[(key, m)][1] for m in ms}, 'files': {m: cell[(key, m)][2] for m in ms},
                       'rank': {m: list(rank[(key, m)]) for m in ms}}
    # Biểu NSO đôi khi chép nguyên số tháng trước sang tháng sau (vd T3, T4/2025 cùng 1.405,846): đánh dấu, trình duyệt để trống.
    for key in ('fuel_output', 'lpg_output'):
        v, flags = series[key]['values'], {}
        ms = sorted(v)
        for a, b in zip(ms, ms[1:]):
            if abs(v[a] - v[b]) < 0.005:
                flags[b] = 'trùng nguyên số tháng trước trong biểu NSO'
        series[key]['flags'] = flags
    # Đối chiếu lũy kế chính thức với số tháng (cùng biểu NSO nhưng nhiều tháng bị sửa lệch, vd lũy kế xăng dầu 9T/2021 16.830
    # so với cộng 9 tháng 9.181): chỉ đánh dấu để trình duyệt để trống, không sửa số.
    for key in ('fuel_output', 'lpg_output'):
        v, f, yk = series[key]['values'], series[key]['flags'], key + '_ytd'
        if yk not in series:
            continue
        y, fy = series[yk]['values'], {}
        for m in sorted(y):
            yr, mo = m[:4], int(m[5:])
            if mo == 1 and m in v and y[m] and abs(v[m] - y[m]) / y[m] > 0.25:
                f[m] = fy[m] = 'số tháng 1 và lũy kế tháng 1 trong hai biểu NSO lệch nhau quá 25%'
        for m in sorted(y):
            yr, mo = m[:4], int(m[5:])
            if m in fy:
                continue
            prev = [k for k in sorted(y) if k[:4] == yr and k < m and k not in fy]
            if prev and y[m] <= y[prev[-1]]:
                fy[m] = 'lũy kế không tăng so với tháng trước trong năm'
                continue
            ks = ['%s-%02d' % (yr, i) for i in range(1, mo + 1)]
            if all(k in v and k not in f for k in ks):
                tot = sum(v[k] for k in ks)
                if tot and abs(y[m] - tot) / tot > 0.08:
                    fy[m] = 'lệch quá 8%% so với cộng số các tháng (%.0f)' % tot
        series[yk]['flags'] = fy
    if len(series['fuel_output']['values']) < 24:
        raise ValueError('NSO: chuỗi xăng dầu quá ngắn (%d tháng)' % len(series['fuel_output']['values']))
    return {
        'dataset': 'refinery_vn_output', 'last_updated': dt.date.today().isoformat(), 'frequency': 'monthly',
        'metric_definition': 'Sản phẩm công nghiệp chủ yếu: "Xăng, dầu" (tên cũ "Xăng, dầu các loại") và "Khí hoá lỏng (LPG)" sản xuất trong nước, nghìn tấn; chỉ số sản xuất công nghiệp ngành sản xuất than cốc, sản phẩm dầu mỏ tinh chế so cùng kỳ',
        'calculation_method': 'Mỗi tháng lấy số sơ bộ trong biểu của tháng sau; tháng mới nhất là số ước tính của Cục Thống kê. YoY, lũy kế, 12 tháng tính ở trình duyệt từ số tháng; không nội suy tháng thiếu.',
        'geographic_coverage': 'Việt Nam, toàn ngành (không tách nhà máy, không tách xăng/diesel/Jet). LPG gồm cả nhà máy xử lý khí, không chỉ nhà máy lọc dầu.',
        'source': 'Cục Thống kê · biểu số liệu kinh tế – xã hội hằng tháng (Sản phẩm công nghiệp chủ yếu, Chỉ số sản xuất công nghiệp)',
        'source_url': 'https://www.nso.gov.vn/', 'data_status': 'thực hiện (sơ bộ) và ước tính tháng gần nhất',
        'series': series, 'files_read': sorted(read),
    }


# ---------- EIA: tồn kho jet fuel, dầu nhiên liệu cặn của Mỹ (tuần) ----------
EIA_STOCKS = {'jet': ('WKJSTUS1', 'Tồn kho jet fuel (kerosene-type) Mỹ'), 'resid': ('WRESTUS1', 'Tồn kho dầu nhiên liệu cặn (residual fuel oil) Mỹ')}


def eia_stocks():
    import xlrd
    out = {}
    for key, (code, name) in EIA_STOCKS.items():
        url = f'https://www.eia.gov/dnav/pet/hist_xls/{code}w.xls'
        raw = fetch(url)
        w = xlrd.open_workbook(file_contents=raw)
        sh = w.sheet_by_index(1)
        if str(sh.cell_value(1, 1)).upper() != code.upper():
            raise ValueError('EIA series identity mismatch ' + code)
        if 'thousand barrels' not in str(sh.cell_value(2, 1)).lower():
            raise ValueError('EIA unit mismatch ' + code)
        recs = []
        for i in range(3, sh.nrows):
            d, v = sh.cell_value(i, 0), sh.cell_value(i, 1)
            if not isinstance(d, (int, float)) or not isinstance(v, (int, float)):
                continue
            d = xlrd.xldate_as_datetime(d, w.datemode).date().isoformat()
            if d < '2010-01-01':
                continue
            if v < 0:
                raise ValueError('Negative EIA stock')
            recs.append([d, round(v / 1000, 3)])
        if len(recs) < 300:
            raise ValueError('EIA history too short ' + code)
        out[key] = {'name': name, 'code': code, 'source_url': url, 'records': recs, 'raw_sha256': hashlib.sha256(raw).hexdigest()}
        time.sleep(0.5)
    return {'dataset': 'refinery_us_product_stocks', 'last_updated': max(s['records'][-1][0] for s in out.values()),
            'frequency': 'weekly (tuần kết thúc thứ Sáu)', 'unit': 'triệu thùng',
            'metric_definition': 'Tồn kho cuối tuần của Mỹ theo EIA Weekly Petroleum Status Report',
            'calculation_method': 'Nghìn thùng ÷ 1.000; so TB 5 năm, YoY, thay đổi tuần tính ở trình duyệt',
            'geographic_coverage': 'Hoa Kỳ (không phải châu Á)', 'source': 'EIA', 'source_url': 'https://www.eia.gov/petroleum/supply/weekly/',
            'data_status': 'thực hiện (số tuần công bố)', 'series': out}


def slim(name, doc):
    """Bản gói cho trình duyệt: bỏ trường chỉ dùng khi chạy lại script."""
    doc = json.loads(json.dumps(doc))
    doc.pop('files_read', None)
    for s in (doc.get('series') or {}).values():
        if isinstance(s, dict):
            s.pop('raw_sha256', None); s.pop('rank', None)
            if 'files' in s and s['files']:
                m = max(s['files']); s['latest_file'] = [m, s['files'][m]]; s.pop('files')
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pink', nargs='?', help='file Pink Sheet đã tải (tùy chọn)')
    ap.add_argument('--pink', dest='pink_opt')
    ap.add_argument('--nso-full', action='store_true', help='đọc lại toàn bộ biểu NSO')
    ap.add_argument('--skip-nso', action='store_true')
    ap.add_argument('--skip-eia', action='store_true')
    ap.add_argument('--skip-pink', action='store_true')
    ap.add_argument('--cache', default=str(Path(tempfile.gettempdir()) / 'nso-cache-refinery'))
    a = ap.parse_args()
    ok = {}
    if not a.skip_pink:
        try:
            path = a.pink_opt or a.pink
            if not path:
                path = Path(tempfile.mkdtemp()) / 'pink.xlsx'
                path.write_bytes(fetch(PINK, 300))
            bm = benchmarks(path)
            write_json('refinery_crude_benchmarks', bm); ok['pink'] = bm['records'][-1]['period']
        except Exception as e:
            print('Pink Sheet lỗi, giữ file cũ:', e, file=sys.stderr)
    if not a.skip_nso:
        try:
            vn = nso_output(Path(a.cache), a.nso_full)
            write_json('refinery_vn_output', vn); f = vn['series']['fuel_output']['values']; ok['nso'] = (len(f), min(f), max(f))
        except Exception as e:
            print('NSO lỗi, giữ file cũ:', e, file=sys.stderr)
    if not a.skip_eia:
        try:
            st = eia_stocks()
            write_json('refinery_us_product_stocks', st); ok['eia'] = st['last_updated']
        except Exception as e:
            print('EIA lỗi, giữ file cũ:', e, file=sys.stderr)
    bundle = {f.stem: slim(f.stem, json.loads(f.read_text(encoding='utf-8'))) for f in sorted(OUT.glob('*.json'))}
    js = 'window.OIL_REFINERY = ' + json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (ROOT / 'data' / 'oil-refinery.js').write_bytes(js.encode('utf-8'))
    print('ok', ok, 'files', list(bundle))


if __name__ == '__main__':
    main()
