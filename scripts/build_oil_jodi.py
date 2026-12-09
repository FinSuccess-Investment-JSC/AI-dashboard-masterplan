"""JODI Oil + JODI Gas theo quốc gia cho dashboard Dầu khí (08/12/2026).

Dùng cho Bức tranh ngành › 06 Vận tải (xuất khẩu dầu thô, sản phẩm, LNG/LPG), 03 Dầu thô toàn cầu (cầu sản phẩm,
tồn kho) và 07 Dòng chảy thương mại (nhập khẩu dầu thô, LNG theo nước). Ghi data/oil-jodi.json và data/oil-jodi.js.

Nguồn (công khai, miễn phí, không cần tài khoản):
- JODI Oil: CSV năm primary (dầu thô) và secondary (sản phẩm) tại jodidata.org/oil/database/data-downloads.aspx.
- JODI Gas: GAS_world_NewFormat.zip (toàn bộ lịch sử) lấy theo danh sách file của trang jodidata.org/gas/database/data-downloads.aspx.

Quy tắc: giữ nguyên mã đánh giá (ASSESSMENT_CODE 1/2/3) từng ô; ô '-' / 'x' / trống là KHÔNG có số (không gán 0, không
nội suy). Mỗi nước chỉ có những tháng nước đó công bố. Không cộng đơn vị khác nhau (KBD, KBBL, KTONS, triệu m³ khí).

Chạy lại được: lần đầu tải 2015 → nay; các lần sau chỉ tải hai năm gần nhất của JODI Oil (thay toàn bộ ô của hai năm
đó vì JODI sửa số cũ) và file JODI Gas đầy đủ. Lỗi tải / lỗi cấu trúc: dừng, không ghi đè dữ liệu cũ.
--cache-dir DIR: đọc file đã tải trong DIR (primary_YYYY.csv, secondary_YYYY.csv, gas.zip) nếu có, tải thiếu thì lưu vào đó.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import sys
import time
import zipfile

import requests

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / 'data' / 'oil-jodi.json'
OUT_JS = ROOT / 'data' / 'oil-jodi.js'
UA = 'FinSuccessDashboard/2.0 (public data research)'
OIL_PAGE = 'https://www.jodidata.org/oil/database/data-downloads.aspx'
GAS_PAGE = 'https://www.jodidata.org/gas/database/data-downloads.aspx'
OIL_BASE = 'https://www.jodidata.org/_resources/files/downloads/oil-data/annual-csv/'
GAS_LIST = 'https://api.publisher.jodidata.org/web/files/gas'  # API mà trang tải về JODI Gas dùng để liệt kê file
GAS_FILE = 'https://www.jodidata.org/jodi-publisher/gas/{pid}/{name}'
FIRST_YEAR = 2015
COLS = {'REF_AREA', 'TIME_PERIOD', 'ENERGY_PRODUCT', 'FLOW_BREAKDOWN', 'UNIT_MEASURE', 'OBS_VALUE', 'ASSESSMENT_CODE'}
DIGITS = {'KBD': 1, 'KBBL': 0, 'KTONS': 1, 'M3': 1}

# id → (bảng, [sản phẩm], luồng, đơn vị, [nước]). Danh sách nước = các nước lớn có chuỗi công khai; nước không có số bị bỏ.
SPEC = {
    'crude_exp': ('primary', ['CRUDEOIL'], 'TOTEXPSB', 'KBD',
                  ['SA', 'IQ', 'AE', 'KW', 'US', 'RU', 'CA', 'BR', 'NO', 'KZ', 'NG', 'AO', 'MX', 'GY', 'GB', 'DZ', 'AZ', 'MY', 'IR', 'QA', 'OM', 'LY']),
    'crude_imp': ('primary', ['CRUDEOIL'], 'TOTIMPSB', 'KBD',
                  ['CN', 'US', 'IN', 'KR', 'JP', 'DE', 'ES', 'IT', 'NL', 'FR', 'GB', 'TH', 'SG', 'TW', 'CA', 'TR', 'MY', 'ID', 'PH', 'AU']),
    'crude_stock': ('primary', ['CRUDEOIL'], 'CLOSTLV', 'KBBL',
                    ['US', 'JP', 'KR', 'IN', 'SA', 'DE', 'FR', 'IT', 'ES', 'NL', 'GB', 'CA', 'TR', 'TW', 'TH']),
    'prod_stock': ('secondary', ['TOTPRODS'], 'CLOSTLV', 'KBBL',
                   ['US', 'JP', 'KR', 'IN', 'SA', 'DE', 'FR', 'IT', 'ES', 'NL', 'GB', 'CA', 'TR', 'TW', 'TH']),
    'demand': ('secondary', ['TOTPRODS', 'GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'LPG', 'NAPHTHA'], 'TOTDEMO', 'KBD',
               ['US', 'CN', 'IN', 'JP', 'KR', 'ID', 'TH', 'PH', 'BN', 'MY', 'SG', 'VN', 'SA', 'DE']),
    'prod_exp': ('secondary', ['TOTPRODS', 'GASOLINE', 'GASDIES', 'JETKERO', 'RESFUEL', 'NAPHTHA', 'LPG'], 'TOTEXPSB', 'KBD',
                 ['SA', 'KW', 'AE', 'BH', 'IN', 'KR', 'SG', 'CN', 'MY', 'JP', 'TW', 'TH', 'BN', 'US', 'NL', 'RU']),
    'lpg_imp': ('secondary', ['LPG'], 'TOTIMPSB', 'KTONS', ['CN', 'IN', 'JP', 'KR', 'US', 'MX', 'TR', 'PH', 'TH', 'TW', 'MY', 'ID', 'VN']),
    'lpg_exp': ('secondary', ['LPG'], 'TOTEXPSB', 'KTONS', ['US', 'KW', 'SA', 'AE', 'QA', 'NO', 'AU', 'NL', 'CN', 'MY', 'KZ', 'DZ']),
    'lng_imp': ('gas', ['NATGAS'], 'IMPLNG', 'M3', ['CN', 'JP', 'KR', 'IN', 'TW', 'FR', 'ES', 'NL', 'IT', 'TR', 'GB', 'BE', 'DE', 'PL', 'KW', 'EG', 'MY', 'TH', 'SG', 'PH', 'HK']),
    'lng_imp_t': ('gas', ['NATGAS'], 'IMPLNG', 'KTONS', ['CN', 'TW', 'TH', 'SG', 'MY', 'PH', 'HK']),
    'lng_exp': ('gas', ['NATGAS'], 'EXPLNG', 'M3', ['US', 'QA', 'AU', 'MY', 'NG', 'DZ', 'TT', 'NO', 'CA', 'BN', 'PE', 'ID', 'RU']),
    'lng_exp_t': ('gas', ['NATGAS'], 'EXPLNG', 'KTONS', ['MY', 'ID', 'BN', 'PE']),
}


def session():
    s = requests.Session()
    s.headers.update({'User-Agent': UA})
    return s


def fetch(s, url, cache: pathlib.Path | None, name: str, allow_404=False):
    if cache and (cache / name).is_file() and (cache / name).stat().st_size > 1000:
        return (cache / name).read_bytes()
    r = s.get(url, timeout=180)
    if allow_404 and r.status_code == 404:
        return None
    r.raise_for_status()
    if cache:
        cache.mkdir(parents=True, exist_ok=True)
        (cache / name).write_bytes(r.content)
    time.sleep(1)  # giới hạn tốc độ
    return r.content


def wanted(table):
    out = {}
    for sid, (tb, prods, flow, unit, ctys) in SPEC.items():
        if tb != table:
            continue
        for p in prods:
            out[(p, flow, unit)] = (sid, set(ctys))
    return out


def parse(raw: bytes, table: str, cells: dict, year: int | None = None):
    reader = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))
    if not COLS.issubset(reader.fieldnames or []):
        raise ValueError(f'JODI {table}: cấu trúc CSV đổi')
    want, n = wanted(table), 0
    for row in reader:
        hit = want.get((row['ENERGY_PRODUCT'], row['FLOW_BREAKDOWN'], row['UNIT_MEASURE']))
        if not hit or row['REF_AREA'] not in hit[1]:
            continue
        month = row['TIME_PERIOD']
        if len(month) != 7 or month < f'{FIRST_YEAR}-01':
            continue
        if year is not None and int(month[:4]) != year:
            raise ValueError(f'JODI {table} {year}: kỳ {month} lệch năm file')
        value = row['OBS_VALUE'].strip()
        if value in ('-', 'x', ''):
            continue  # không có số ≠ 0
        q = row['ASSESSMENT_CODE'].strip()
        if q not in ('1', '2', '3'):
            raise ValueError(f'JODI {table}: mã đánh giá lạ {q!r}')
        v = float(value)
        if not -1e7 < v < 1e7:
            raise ValueError(f'JODI {table}: số ngoài khoảng {v}')
        key = (hit[0], row['ENERGY_PRODUCT'], row['REF_AREA'])
        if month in cells.setdefault(key, {}):
            raise ValueError(f'JODI {table}: trùng ô {key} {month}')
        cells[key][month] = (v, q)
        n += 1
    return n


def load_old():
    if not OUT_JSON.is_file():
        return None, {}
    old = json.loads(OUT_JSON.read_text(encoding='utf-8'))
    months, cells = old['months'], {}
    for sid, ds in old['datasets'].items():
        for prod, ctys in ds['series'].items():
            for cc, s in ctys.items():
                cells[(sid, prod, cc)] = {months[i]: (v, s['q'][i]) for i, v in enumerate(s['v']) if v is not None}
    return old, cells


def build(args):
    s, cache = session(), (pathlib.Path(args.cache_dir) if args.cache_dir else None)
    today = dt.date.today()
    old, old_cells = (None, {}) if args.full else load_old()
    first_old = min((m for c in old_cells.values() for m in c), default=None)
    years = list(range(today.year - 1, today.year + 1)) if (first_old and first_old <= f'{FIRST_YEAR}-01') else list(range(FIRST_YEAR, today.year + 1))
    cells, digests, fetched = {}, {}, set()
    for table in ('primary', 'secondary'):
        for y in years:
            name = f'{table}year{y}.csv' if y == today.year else f'{y}.csv'
            raw = fetch(s, OIL_BASE + f'{table}/{name}', cache, f'{table}_{y}.csv', allow_404=(y == today.year))
            if raw is None:
                continue  # tháng 1: file năm mới có thể chưa có
            parse(raw, table, cells, y)
            digests[f'{table}_{y}'] = hashlib.sha256(raw).hexdigest()
            fetched.add(y)
    # JODI Gas: một file toàn bộ lịch sử
    lst = s.get(GAS_LIST, timeout=60)
    lst.raise_for_status()
    info = lst.json()
    name = next(f['filename'] for f in info['files'] if f.get('format') == 'CSV')
    zraw = fetch(s, GAS_FILE.format(pid=info['publicationId'], name=name), cache, 'gas.zip')
    with zipfile.ZipFile(io.BytesIO(zraw)) as z:
        member = next(n for n in z.namelist() if n.lower().endswith('.csv'))
        graw = z.read(member)
    parse(graw, 'gas', cells)
    digests['gas'] = hashlib.sha256(zraw).hexdigest()
    # Gộp: năm JODI Oil đã tải thay toàn bộ ô năm đó; năm không tải giữ số cũ. JODI Gas luôn thay toàn bộ.
    gas_ids = {sid for sid, sp in SPEC.items() if sp[0] == 'gas'}
    merged = {}
    for key, ms in old_cells.items():
        if key[0] in gas_ids or key[0] not in SPEC:
            continue
        keep = {m: v for m, v in ms.items() if int(m[:4]) not in fetched}
        if keep:
            merged[key] = keep
    for key, ms in cells.items():
        merged.setdefault(key, {}).update(ms)
    all_months = sorted({m for ms in merged.values() for m in ms})
    if not all_months or all_months[-1] > today.strftime('%Y-%m'):
        raise ValueError('JODI: kỳ dữ liệu bất thường')
    months = [f'{y}-{m:02d}' for y in range(FIRST_YEAR, int(all_months[-1][:4]) + 1) for m in range(1, 13)]
    months = [m for m in months if m <= all_months[-1]]
    datasets = {}
    for sid, (tb, prods, flow, unit, ctys) in SPEC.items():
        series = {}
        for p in prods:
            row = {}
            for cc in ctys:
                ms = merged.get((sid, p, cc))
                if not ms or len(ms) < 6:
                    continue
                d = DIGITS[unit]
                row[cc] = {'v': [round(ms[m][0], d) if m in ms else None for m in months],
                           'q': ''.join(ms[m][1] if m in ms else '.' for m in months),
                           'first': min(ms), 'last': max(ms), 'n': len(ms)}
                if d == 0:
                    row[cc]['v'] = [int(x) if x is not None else None for x in row[cc]['v']]
            if row:
                series[p] = row
        datasets[sid] = {'table': tb, 'flow': flow, 'unit': unit, 'series': series}
    must = [('crude_exp', 'CRUDEOIL', 'SA'), ('crude_imp', 'CRUDEOIL', 'CN'), ('demand', 'TOTPRODS', 'US'), ('lng_imp', 'NATGAS', 'JP'), ('lng_exp', 'NATGAS', 'US')]
    for sid, p, cc in must:
        if cc not in datasets[sid]['series'].get(p, {}):
            raise ValueError(f'JODI: thiếu chuỗi bắt buộc {sid}/{p}/{cc}')
    out = {
        'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'source': {'oil': {'name': 'JODI Oil World Database', 'url': OIL_PAGE},
                   'gas': {'name': 'JODI Gas World Database', 'url': GAS_PAGE},
                   'assessment_url': 'https://www.jodidata.org/oil/support/user-guide/assessments.aspx',
                   'manual_url': 'https://www.jodidata.org/_resources/files/downloads/manuals/jodi-oil-2nd-manual.pdf'},
        'status': 'reported', 'frequency': 'monthly', 'publication': 'JODI Oil cập nhật quanh ngày 17–20 hằng tháng; JODI Gas hằng tháng',
        'assessment': {'1': 'kết quả đánh giá cho thấy mức so sánh được hợp lý', '2': 'cần xem metadata / dùng thận trọng', '3': 'chưa được đánh giá', '.': 'không có số công bố'},
        'units': {'KBD': 'nghìn thùng/ngày', 'KBBL': 'nghìn thùng (tồn kho cuối tháng)', 'KTONS': 'nghìn tấn/tháng', 'M3': 'triệu m³ khí/tháng'},
        'definitions': {
            'TOTDEMO': 'Demand (JODI): giao/bán cho thị trường nội địa + nhiên liệu dùng trong nhà máy lọc dầu + nhiên liệu tàu biển và máy bay quốc tế (bunker). Không phải tiêu dùng cuối cùng của hộ gia đình và doanh nghiệp.',
            'CLOSTLV': 'Closing stocks (JODI): tồn kho đầu nguồn cuối tháng trên lãnh thổ quốc gia, gồm kho của nhà nhập khẩu, nhà máy lọc dầu, tổ chức dự trữ và chính phủ. Không tách thương mại/chính phủ; một số nước chỉ báo cáo một phần.',
            'TOTEXPSB': 'Exports (JODI): toàn bộ xuất khẩu qua biên giới, gồm cả đường ống; không phải khối lượng chở bằng tàu.',
            'TOTIMPSB': 'Imports (JODI): toàn bộ nhập khẩu qua biên giới, gồm cả đường ống.',
            'IMPLNG': 'JODI Gas: nhập khẩu dạng LNG (tách khỏi khí đường ống IMPPIP).',
            'EXPLNG': 'JODI Gas: xuất khẩu dạng LNG (tách khỏi khí đường ống EXPPIP).'},
        'months': months, 'datasets': datasets, 'raw_sha256': digests,
        'method': 'Lọc ENERGY_PRODUCT/FLOW_BREAKDOWN/UNIT_MEASURE theo từng bộ; giữ ASSESSMENT_CODE từng ô (chuỗi q, "." = không có số). Không quy đổi đơn vị, không cộng nước, không điền tháng thiếu.',
    }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache-dir')
    ap.add_argument('--full', action='store_true', help='tải lại toàn bộ từ 2015, bỏ qua dữ liệu cũ')
    args = ap.parse_args()
    try:
        out = build(args)
    except Exception as e:  # lỗi nguồn: giữ nguyên file cũ
        print(f'JODI: lỗi, giữ dữ liệu cũ: {e}', file=sys.stderr)
        sys.exit(1)
    if OUT_JSON.is_file():
        old = json.loads(OUT_JSON.read_text(encoding='utf-8'))
        if old.get('datasets') == out['datasets'] and old.get('months') == out['months']:
            print('oil-jodi: không có số mới, giữ nguyên file')
            return
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_bytes((text + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_JODI=' + text + ';\n').encode('utf-8'))
    n = sum(len(c) for d in out['datasets'].values() for c in d['series'].values())
    print(f'oil-jodi: {len(out["months"])} tháng {out["months"][0]}…{out["months"][-1]}, {n} chuỗi nước × sản phẩm, {OUT_JS.stat().st_size // 1024} KB')
    for sid, d in out['datasets'].items():
        last = max((s['last'] for c in d['series'].values() for s in c.values()), default='—')
        counts = ', '.join(f'{p}:{len(c)}' for p, c in d['series'].items())  # tách riêng: CI chạy Python 3.11, không lồng nháy cùng loại trong f-string
        print(f'  {sid}: {counts} · mới nhất {last}')


if __name__ == '__main__':
    main()
