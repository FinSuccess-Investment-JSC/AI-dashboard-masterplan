#!/usr/bin/env python3
"""Dữ liệu bổ sung cho tab Toàn ngành của dashboard Phân bón (Phan-bon/), 04/12/2026.
Ghi data/raw/public/fertilizer-extra.json; scripts/build_fertilizer.py đọc file này. Không nội suy, không điền số dự báo.

  python scripts/fetch_fertilizer_extra.py [--cache DIR]

Nguồn (đều công khai):
- World Bank Pink Sheet (CMO-Historical-Data-Monthly.xlsx): chỉ số giá phân bón (Fertilizers), giá urê, DAP, TSP, kali từ 1960; lấy từ 2010.
- NOAA CPC · Oceanic Niño Index (ONI, trung bình trượt 3 tháng; ngưỡng ±0,5 °C).
- World Bank API · AG.CON.FERT.ZS (kg chất dinh dưỡng/ha đất canh tác) cho Việt Nam và các nước so sánh.
- FAOSTAT (bulk, Production_Crops_Livestock): diện tích thu hoạch (Area harvested) Việt Nam từ 2010.
- FAOSTAT (bulk, Inputs_FertilizersNutrient): lượng dùng N, P2O5, K2O (Agricultural Use) Việt Nam.
"""
import argparse, csv, time, datetime as dt, io, json, re, sys, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/fertilizer-extra.json'
UA = {'User-Agent': 'Mozilla/5.0 (research dashboard; public data)'}


def get(url, binary=False, timeout=120):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
    return b if binary else b.decode('utf-8', 'replace')


def wb_cmo(cache):
    page = get('https://www.worldbank.org/en/research/commodity-markets')
    links = sorted(set(re.findall(r'https://thedocs\.worldbank\.org/[^"\']*CMO-Historical-Data-Monthly\.xlsx', page)))
    if not links:
        raise RuntimeError('không thấy link Pink Sheet')
    import openpyxl
    p = cache / 'cmo-monthly.xlsx'
    p.write_bytes(get(links[0], True))
    wb = openpyxl.load_workbook(p, data_only=True, read_only=True)
    out = {}

    def sheet(name, want):
        rows = list(wb[name].iter_rows(values_only=True))
        cols = {}
        for r in rows[:12]:  # tên cột có thể nằm ở một trong các dòng đầu; bỏ dấu * và khoảng trắng
            for c, v in enumerate(r):
                n = re.sub(r'[\s*]+$', '', str(v or '')).strip()
                if n in want and c not in cols.values():
                    cols.setdefault(want[n], c)
        for key, col in cols.items():
            s = {}
            for r in rows:
                m = re.match(r'^(\d{4})M(\d{2})$', str(r[0] or '').strip()) if r else None
                if m and m.group(1) >= '2010' and isinstance(r[col], (int, float)):
                    s[f'{m.group(1)}-{m.group(2)}'] = round(float(r[col]), 2)
            out[key] = s
    sheet('Monthly Prices', {'Urea': 'urea', 'DAP': 'dap', 'TSP': 'tsp', 'Potassium chloride': 'potash'})
    sheet('Monthly Indices', {'Fertilizers': 'fert_index'})
    return {'url': links[0], 'series': out}


def noaa():
    txt = get('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt')
    seas = ['DJF', 'JFM', 'FMA', 'MAM', 'AMJ', 'MJJ', 'JJA', 'JAS', 'ASO', 'SON', 'OND', 'NDJ']
    rec = {}
    for ln in txt.splitlines()[1:]:
        s = ln.split()
        if len(s) >= 4 and s[0] in seas and s[1].isdigit() and int(s[1]) >= 2010:
            i = seas.index(s[0])  # giữa mùa: DJF = tháng 1; năm của DJF là năm tháng giữa; NDJ giữa là tháng 12
            rec[f'{s[1]}-{i + 1:02d}'] = float(s[3])
    return {'url': 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt', 'unit': '°C (anomaly Niño 3.4, TB trượt 3 tháng)', 'series': rec}


def wb_api():
    c = 'VNM;THA;IDN;CHN;IND;PHL;MYS;BGD'
    url = f'https://api.worldbank.org/v2/country/{c}/indicator/AG.CON.FERT.ZS?format=json&per_page=1000&date=2000:2026'
    d = json.loads(get(url))
    out = {}
    for r in d[1]:
        if r['value'] is not None:
            out.setdefault(r['countryiso3code'], {})[r['date']] = round(r['value'], 1)
    return {'url': 'https://data.worldbank.org/indicator/AG.CON.FERT.ZS', 'unit': 'kg chất dinh dưỡng/ha đất canh tác', 'series': out}


def fao_zip(url):
    z = zipfile.ZipFile(io.BytesIO(get(url, True, 300)))
    name = next(n for n in z.namelist() if n.endswith('.csv') and 'Flag' not in n and 'Area' not in n and 'Item' not in n and 'Element' not in n and 'Symbol' not in n and 'Currenc' not in n)
    return csv.DictReader(io.TextIOWrapper(z.open(name), encoding='latin-1'))


def fao_area():
    items = {'Rice': 'rice', 'Maize (corn)': 'maize', 'Coffee, green': 'coffee', 'Natural rubber in primary forms': 'rubber', 'Pepper (Piper spp.), raw': 'pepper',
             'Cashew nuts, in shell': 'cashew', 'Fruit Primary': 'fruit', 'Vegetables Primary': 'veg', 'Cassava, fresh': 'cassava', 'Sugar cane': 'sugarcane',
             'Tea leaves': 'tea', 'Coconuts, in shell': 'coconut'}
    out, seen = {}, set()
    for r in fao_zip('https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip'):
        if r['Area'] != 'Viet Nam' or r['Element'] != 'Area harvested':
            continue
        seen.add(r['Item'])
        k = items.get(r['Item'])
        if k and r['Value'] and int(r['Year']) >= 2010:
            out.setdefault(k, {})[r['Year']] = float(r['Value'])
    return {'url': 'https://www.fao.org/faostat/en/#data/QCL', 'unit': 'ha (Area harvested)', 'series': out, 'items_seen': sorted(seen)[:0]}


def fao_fert():
    out = {}
    for r in fao_zip('https://bulks-faostat.fao.org/production/Inputs_FertilizersNutrient_E_All_Data_(Normalized).zip'):
        if r['Area'] != 'Viet Nam' or not r['Value']:
            continue
        if 'Agricultural Use' not in r['Element'] and 'Use per area' not in r['Element']:
            continue
        key = f"{r['Item']}|{r['Element']}|{r['Unit']}"
        if int(r['Year']) >= 2010:
            out.setdefault(key, {})[r['Year']] = float(r['Value'])
    return {'url': 'https://www.fao.org/faostat/en/#data/RFN', 'series': out}


REGIONS = {  # vùng: [(tên điểm, vĩ độ, kinh độ)] — điểm lưới đại diện, không phải trạm quan trắc
    'mekong': [('Cần Thơ', 10.03, 105.78), ('Sóc Trăng', 9.6, 105.97)],
    'highland': [('Buôn Ma Thuột', 12.67, 108.04), ('Pleiku', 13.98, 108.0)],
    'southeast': [('Biên Hòa', 10.95, 106.82), ('Đồng Xoài', 11.53, 106.9)],
    'red': [('Hà Nội', 21.03, 105.85), ('Thái Bình', 20.45, 106.34)],
    'central': [('Vinh', 18.67, 105.69), ('Đà Nẵng', 16.05, 108.2)],
}


def rain():
    """Open-Meteo Historical Weather API (tái phân tích ERA5/ERA5-Land, lưới ~9–25 km): tổng mưa tháng, trung bình 2 điểm mỗi vùng.
    Chỉ nhận tháng đủ ngày. Đây là dữ liệu tái phân tích, không phải số trạm của Trung tâm Dự báo KTTV Quốc gia."""
    out = {}
    today = dt.date.today()
    for reg, pts in REGIONS.items():
        per = []
        for name, la, lo in pts:
            url = f'https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date=1991-01-01&end_date={(today - dt.timedelta(days=8)).isoformat()}&daily=precipitation_sum&timezone=Asia%2FBangkok'
            for attempt in range(5):
                try:
                    d = json.loads(get(url, timeout=180))['daily']; break
                except Exception as e:  # noqa: BLE001  (429: chờ rồi thử lại)
                    if attempt == 4:
                        raise
                    time.sleep(70)
            time.sleep(8)
            m = {}
            for t, v in zip(d['time'], d['precipitation_sum']):
                if v is not None:
                    a = m.setdefault(t[:7], [0.0, 0]); a[0] += v; a[1] += 1
            per.append(m)
        ser = {}
        for k in sorted(set.intersection(*[set(m) for m in per])):
            y, mo = int(k[:4]), int(k[5:])
            days = (dt.date(y + (mo == 12), mo % 12 + 1, 1) - dt.date(y, mo, 1)).days
            if all(m[k][1] == days for m in per):
                ser[k] = round(sum(m[k][0] for m in per) / len(per), 1)
        out[reg] = {'points': [p[0] for p in pts], 'series': ser}
    return {'url': 'https://open-meteo.com/en/docs/historical-weather-api', 'unit': 'mm/tháng', 'regions': out}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--cache', default=str(ROOT.parent / 'fert-cache')); a = ap.parse_args()
    cache = Path(a.cache); cache.mkdir(parents=True, exist_ok=True)
    res = {'captured': dt.date.today().isoformat(), 'errors': {}}
    for k, f in (('wb_cmo', lambda: wb_cmo(cache)), ('noaa_oni', noaa), ('wb_fert_ha', wb_api), ('fao_area', fao_area), ('fao_fert', fao_fert), ('rain', rain)):
        try:
            res[k] = f(); print('ok', k, {kk: (len(v) if hasattr(v, '__len__') else 1) for kk, v in res[k].get('series', {}).items()} if k not in ('noaa_oni', 'rain') else '…')
        except Exception as e:  # noqa: BLE001
            res['errors'][k] = repr(e)[:300]; print('LỖI', k, e, file=sys.stderr)
    OUT.write_text(json.dumps(res, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print('->', OUT.relative_to(ROOT))


if __name__ == '__main__':
    sys.exit(main())
