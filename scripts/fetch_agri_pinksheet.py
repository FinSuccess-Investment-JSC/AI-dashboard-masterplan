#!/usr/bin/env python3
"""World Bank Pink Sheet (giá hàng hóa theo tháng, USD danh nghĩa) cho dashboard Nông nghiệp (Nong-nghiep/, S10).

Lấy link CMO-Historical-Data-Monthly.xlsx từ trang Pink Sheet (link đổi theo phiên bản tháng), đọc sheet "Monthly Prices"
cho 27 benchmark của bộ dữ liệu nền (data/agri/seed-observations.csv, nguồn WB_PINK_NOV26), từ 01/2010.
Tên chuỗi và đơn vị lấy nguyên từ workbook (hàng 5–6); "**" của World Bank giữ trong name_wb (chuỗi có ghi chú thay đổi
định nghĩa/nguồn ở phụ lục). Đây là giá tham chiếu báo giá quốc tế, không phải đơn giá thực hiện của Hải quan.

    python scripts/fetch_agri_pinksheet.py        # ghi data/raw/public/agri-pinksheet.json

Lỗi tải hoặc thiếu cột → giữ file cũ, thoát mã 1. Lưu checksum SHA-256 của file XLSX và thời điểm tải.
"""
import hashlib
import io
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import openpyxl
import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/agri-pinksheet.json'
PAGE = 'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/world-bank-commodities-price-data-the-pink-sheet'
UA = {'User-Agent': 'Mozilla/5.0 (compatible; FinSuccess-dashboard/1.0)'}
FIRST = '2010-01'
# khóa -> (tên cột trong workbook, tên trong CSV nền, tên tiếng Việt, nhóm)
SERIES = {
    'coffee_arabica': ('Coffee, Arabica', 'Coffee, Arabica', 'Cà phê Arabica', 'coffee'),
    'coffee_robusta': ('Coffee, Robusta', 'Coffee, Robusta', 'Cà phê Robusta', 'coffee'),
    'tea_avg': ('Tea, avg 3 auctions', 'Tea, average', 'Chè, bình quân 3 sàn đấu giá', 'tea'),
    'cocoa': ('Cocoa', 'Cocoa', 'Ca cao', 'other'),
    'coconut_oil': ('Coconut oil', 'Coconut oil', 'Dầu dừa', 'oilseed'),
    'fish_meal': ('Fish meal', 'Fish meal', 'Bột cá', 'feed'),
    'palm_oil': ('Palm oil', 'Palm oil', 'Dầu cọ', 'oilseed'),
    'soybean_meal': ('Soybean meal', 'Soybean meal', 'Khô đậu tương', 'feed'),
    'soybean_oil': ('Soybean oil', 'Soybean oil', 'Dầu đậu tương', 'oilseed'),
    'soybeans': ('Soybeans', 'Soybeans', 'Đậu tương', 'feed'),
    'maize': ('Maize', 'Maize', 'Ngô', 'feed'),
    'rice_th5': ('Rice, Thai 5%', 'Rice, Thailand 5%', 'Gạo Thái Lan 5% tấm', 'rice'),
    'rice_th25': ('Rice, Thai 25%', 'Rice, Thailand 25%', 'Gạo Thái Lan 25% tấm', 'rice'),
    'rice_vn5': ('Rice, Viet Namese 5%', 'Rice, Vietnam 5%', 'Gạo Việt Nam 5% tấm', 'rice'),
    'wheat_hrw': ('Wheat, US HRW', 'Wheat, U.S., HRW **', 'Lúa mì Mỹ HRW', 'feed'),
    'banana_eu': ('Banana, Europe', 'Bananas, EU', 'Chuối, thị trường châu Âu', 'fruit'),
    'sugar_world': ('Sugar, world', 'Sugar, World', 'Đường thế giới', 'sugar'),
    'brent': ('Crude oil, Brent', 'Crude oil, Brent', 'Dầu Brent', 'energy'),
    'gas_eu': ('Natural gas, Europe', 'Natural gas, Europe **', 'Khí tự nhiên châu Âu', 'energy'),
    'logs_sea': ('Logs, Malaysian', 'Logs, S.E. Asia', 'Gỗ tròn Đông Nam Á (Malaysia)', 'wood'),
    'cotton': ('Cotton, A Index', 'Cotton', 'Bông (Cotton A Index)', 'other'),
    'rubber_rss3': ('Rubber, RSS3', 'Rubber, RSS3', 'Cao su RSS 3', 'rubber'),
    'rubber_tsr20': ('Rubber, TSR20 **', 'Rubber, TSR20 **', 'Cao su TSR 20', 'rubber'),
    'dap': ('DAP', 'DAP', 'Phân DAP', 'fert'),
    'kcl': ('Potassium chloride **', 'Potassium chloride **', 'Kali clorua (MOP)', 'fert'),
    'tsp': ('TSP', 'TSP', 'Phân TSP', 'fert'),
    'urea': ('Urea', 'Urea, E. Europe **', 'Urê', 'fert'),
}
UNIT = {'($/kg)': 'USD/kg', '($/mt)': 'USD/tấn', '($/bbl)': 'USD/thùng', '($/mmbtu)': 'USD/MMBtu', '($/cubic meter)': 'USD/m³'}


def norm(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip()


def main():
    page = requests.get(PAGE, headers=UA, timeout=60).text
    m = re.search(r'https://thedocs\.worldbank\.org/en/doc/[^"\']+/CMO-Historical-Data-Monthly\.xlsx', page)
    if not m:
        raise SystemExit('Pink Sheet: không thấy link CMO-Historical-Data-Monthly.xlsx')
    url = m.group(0)
    r = requests.get(url, headers=UA, timeout=120)
    r.raise_for_status()
    ws = openpyxl.load_workbook(io.BytesIO(r.content), read_only=True, data_only=True)['Monthly Prices']
    rows = list(ws.iter_rows(values_only=True))
    updated = next((str(x[0]) for x in rows[:6] if x and x[0] and str(x[0]).startswith('Updated on')), None)
    hdr, units = [norm(h) for h in rows[4]], rows[5]
    out = {'schema': 1, 'source': 'World Bank Commodity Price Data (The Pink Sheet), monthly prices in nominal US dollars',
           'page': PAGE, 'file': url, 'sha256': hashlib.sha256(r.content).hexdigest(), 'bytes': len(r.content),
           'retrieved_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'updated': updated,
           'locator': 'sheet "Monthly Prices", hàng 5 = tên chuỗi, hàng 6 = đơn vị', 'series': {}}
    for key, (wb, csv_name, vi, grp) in SERIES.items():
        try:
            j = hdr.index(norm(wb))
        except ValueError:
            raise SystemExit(f'Pink Sheet: thiếu cột "{wb}"')
        pts = []
        for row in rows[6:]:
            p = str(row[0] or '')
            if not re.fullmatch(r'\d{4}M\d{2}', p):
                continue
            ym = p[:4] + '-' + p[5:]
            v = row[j]
            if ym >= FIRST and isinstance(v, (int, float)):
                pts.append([ym, round(float(v), 4)])
        if len(pts) < 120:
            raise SystemExit(f'Pink Sheet {wb}: quá ít kỳ ({len(pts)})')
        out['series'][key] = {'name_wb': wb, 'name_csv': csv_name, 'name': vi, 'group': grp,
                              'unit': UNIT.get(norm(units[j]), norm(units[j])), 'raw_unit': norm(units[j]), 'points': pts}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print('agri pinksheet', len(out['series']), 'chuỗi', updated, {k: v['points'][-1] for k, v in list(out['series'].items())[:4]})


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:
        print('agri pinksheet error:', e)
        sys.exit(1)
