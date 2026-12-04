"""Vietnam Fuel Distribution Tracker (Dầu khí 05): ghép dữ liệu → data/fuel-tracker.js (window.FUEL).
Nhập khẩu xăng dầu: 2015–2018 từ WiData (data/fuel/import_2015_2018.json; lượng = trị giá / giá bình quân),
2019+ từ chuỗi Hải quan trong data/oil-public-data.js. Giá bán lẻ: Petrolimex trong data/daily-data.js."""
import io, json
from pathlib import Path
D = Path(__file__).resolve().parents[1] / 'data'

def js(name):
    s = io.open(D / name, encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])

def build():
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
    dd = js('daily-data.js')
    def find(o):
        if isinstance(o, dict):
            if 'retail_fuel' in o: return o['retail_fuel']
            for v in o.values():
                r = find(v)
                if r: return r
    rf = find(dd)
    retail = [{k: x[k] for k in ('date', 'e5', 'ron95', 'diesel')} for x in rf['records']]
    out = {'import_monthly': {'months': months, 'rows': [imp[m] for m in months]}, 'retail': retail,
           'consumption_2025': {'consumption_mt': 26.4, 'supply_mt': 28.6, 'unit': 'triệu m3/tấn', 'note': 'ước năm 2025, Bộ Công Thương'}}
    return out

if __name__ == '__main__':
    o = build()
    io.open(D / 'fuel-tracker.json', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False))
    io.open(D / 'fuel-tracker.js', 'w', encoding='utf-8').write('window.FUEL=' + json.dumps(o, ensure_ascii=False) + ';\n')
    r = o['import_monthly']; print(r['months'][0], r['months'][-1], r['rows'][-1], len(o['retail']))
