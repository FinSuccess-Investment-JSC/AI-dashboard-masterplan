#!/usr/bin/env python3
"""USDA FAS PSD (CSV zip, không cần khoá) → data/raw/public/usda-psd-feed.json (Chăn nuôi, 08/12/2026).

Cân đối cung cầu theo niên vụ của nguyên liệu thức ăn chăn nuôi (ngô, lúa mì, đậu tương, khô đậu tương) cho thế giới và
các nước chính, kèm đàn heo, đàn nái và thịt heo của Việt Nam. Số gốc của USDA (nghìn tấn, nghìn con), không quy đổi.

Trạng thái mỗi niên vụ theo quy ước công bố của USDA: niên vụ mới nhất của từng mặt hàng = dự báo (projection),
niên vụ liền trước = ước tính (estimate), các niên vụ trước nữa = số thực hiện. Ghi kèm tháng phát hành của từng dòng.
Lỗi tải → giữ file cũ (mã 0 nếu đã có file).

    python3 scripts/fetch_usda_psd_feed.py
"""
import csv
import datetime as dt
import io
import json
import subprocess
import sys
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/usda-psd-feed.json'
BASE = 'https://apps.fas.usda.gov/psdonline/downloads/'
PAGE = 'https://apps.fas.usda.gov/psdonline/app/index.html#/app/downloads'
FILES = {'psd_grains_pulses_csv': {'Corn': 'corn', 'Wheat': 'wheat'},
         'psd_oilseeds_csv': {'Oilseed, Soybean': 'soybeans', 'Meal, Soybean': 'soymeal'},
         'psd_livestock_csv': {'Meat, Swine': 'pork'}}  # đàn heo Việt Nam trong PSD chỉ đến 2007 nên không lấy
ATTRS = {'Production': 'production', 'Domestic Consumption': 'consumption', 'Feed Dom. Consumption': 'feed_use', 'Exports': 'exports',
         'Imports': 'imports', 'Ending Stocks': 'ending_stocks', 'Beginning Stocks': 'beginning_stocks',
         'Sow Beginning Stocks': 'sow_beginning_stocks', 'Total Slaughter': 'slaughter'}
COUNTRIES = {'Vietnam': 'vietnam', 'United States': 'us', 'Brazil': 'brazil', 'Argentina': 'argentina', 'China': 'china'}
SINCE = 2005


def download(name):
    last = None
    for i in range(3):
        try:
            return subprocess.run(['curl', '-sfL', '-m', '180', BASE + name + '.zip'], check=True, capture_output=True).stdout
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(5 * (i + 1))
    raise RuntimeError(f'{name}: {last}')


def main():
    data, units = {}, {}
    try:
        for name, wanted in FILES.items():
            z = zipfile.ZipFile(io.BytesIO(download(name)))
            fn = [n for n in z.namelist() if n.lower().endswith('.csv')][0]
            for r in csv.DictReader(io.TextIOWrapper(z.open(fn), encoding='utf-8-sig')):
                com, c, a = wanted.get(r['Commodity_Description']), COUNTRIES.get(r['Country_Name']), ATTRS.get(r['Attribute_Description'])
                if not com or not a or int(r['Market_Year']) < SINCE:
                    continue
                my, v, rel = int(r['Market_Year']), float(r['Value']), f"{r['Calendar_Year']}-{int(r['Month'] or 0):02d}"
                # Thế giới = tổng mọi nước trong PSD (cách USDA tính); bỏ khối cũ EU-15, Liên Xô để không đếm trùng.
                if r['Country_Code'] not in ('E2', 'UR'):
                    w = data.setdefault(com, {}).setdefault('world', {}).setdefault(my, {'my': my, 'release': rel})
                    w[a] = w.get(a, 0.0) + v
                    w['release'] = max(w['release'], rel)
                if c:
                    data.setdefault(com, {}).setdefault(c, {}).setdefault(my, {'my': my, 'release': rel})[a] = v
                units[com] = r['Unit_Description'].strip('() ')
    except Exception as e:  # noqa: BLE001
        if OUT.exists():
            print('usda-psd-feed: giữ file cũ;', e)
            return 0
        raise
    out = {'source': 'USDA FAS · Production, Supply and Distribution (PSD Online)', 'url': PAGE, 'files': [BASE + n + '.zip' for n in FILES],
           'checked': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'units': units,
           'world': 'tổng mọi nước trong PSD (không gồm khối cũ EU-15, Liên Xô)',
           'status_rule': 'niên vụ mới nhất của từng mặt hàng = dự báo; liền trước = ước tính; còn lại = thực hiện (quy ước công bố USDA)',
           'series': {}}
    for com, by_c in data.items():
        last = max(my for rows in by_c.values() for my in rows)
        out['series'][com] = {c: [{**v, 'status': 'forecast' if my == last else 'estimate' if my == last - 1 else 'actual'}
                                  for my, v in sorted(rows.items())] for c, rows in by_c.items()}
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('usda-psd-feed:', {k: (len(v.get('world', v.get('vietnam', []))), units.get(k)) for k, v in out['series'].items()})
    return 0


if __name__ == '__main__':
    sys.exit(main())
