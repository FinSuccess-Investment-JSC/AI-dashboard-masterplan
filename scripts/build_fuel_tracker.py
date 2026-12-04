"""Vietnam Fuel Distribution Tracker (Dầu khí 05): ghép dữ liệu → data/fuel-tracker.js (window.FUEL) + data/fuel/normalized.csv.
Nguồn:
- data/fuel/raw/*.csv: bộ bổ sung một phần 04/12/2026 (Xang_dau_VN_CSV), giữ nguyên, không sửa.
- data/fuel/import_2015_2018.json: nhập khẩu thành phẩm 2015–2018 từ WiData (lượng = trị giá / giá bình quân).
- data/oil-public-data.js: chuỗi Hải quan 2019+. data/daily-data.js: giá bán lẻ Petrolimex theo kỳ.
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


def build():
    groups, stats = load_raw()
    out = dict(groups)
    out['import_monthly'] = import_monthly()
    out['retail'] = retail_petrolimex()
    out['stats'] = stats
    out['asof'] = '2026-12-04'
    return out


def write(o):
    slim = dict(o)  # bản cho trình duyệt: bỏ dòng missing/not_applicable (vẫn nằm đủ trong normalized.csv)
    for g in SHEETS.values():
        slim[g] = [r for r in o[g] if r['status'] not in ('missing', 'not_applicable')]
    io.open(D / 'fuel-tracker.json', 'w', encoding='utf-8').write(json.dumps(slim, ensure_ascii=False))
    io.open(D / 'fuel-tracker.js', 'w', encoding='utf-8').write('window.FUEL=' + json.dumps(slim, ensure_ascii=False) + ';\n')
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
