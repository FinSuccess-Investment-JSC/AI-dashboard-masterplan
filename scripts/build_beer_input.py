#!/usr/bin/env python3
"""Dựng data/beer-input.js (window.BEER_INPUT) cho Bia › Bức tranh ngành › Đầu vào & chi phí (02/12/2026).

  python scripts/build_beer_input.py            # kiểm + ghi từ data/beer/input/*.json
  python scripts/build_beer_input.py --fetch    # làm mới 4 chuỗi giá FRED (IMF) vào prices.json rồi build

Đầu vào (nhập tay / tải từ nguồn công khai, mỗi chuỗi hay quan sát có source_name, source_url, last_verified):
  prices.json          giá tháng lúa mạch, nhôm, gạo, đường (IMF qua FRED) + tỷ giá trung tâm USD/VND (NHNN qua WiData)
  malt_imports.json    nhập khẩu malt HS 1107 của Việt Nam theo năm và nước (UN Comtrade, Việt Nam khai báo)
  cost_structure.json  chi phí sản xuất, kinh doanh theo yếu tố SAB, BHN (thuyết minh BCTC/BCTN, qua WiData)
  tax_scenario.json    thuế suất TTĐB 2026–2031, VAT 10% và giả định minh họa cơ cấu giá bia
Kiểm tra (lỗi thì dừng, không ghi đè bản cũ): khóa trùng, thiếu nguồn hoặc nguồn không https, kỳ sai định dạng,
giá trị không phải số dương, tổng nước nhập malt vượt dòng Tổng, thiếu yếu tố chi phí. Chỉ số, tỷ trọng tính ở trang.
"""
import datetime as dt, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/beer/input'
OUT_JS = ROOT / 'data/beer-input.js'
TODAY = dt.date.today().isoformat()
FRED = {'barley': 'PBARLUSDM', 'aluminum': 'PALUMUSDM', 'rice': 'PRICENPQUSDM', 'sugar': 'PSUGAISAUSDM'}
ELEMENTS = ('materials', 'labor', 'depreciation', 'services', 'other')


def load(name):
    return json.loads((IN / name).read_text(encoding='utf-8'))


def fetch_fred(prices):
    for s in prices['series']:
        sid = FRED.get(s['key'])
        if not sid:
            continue
        with urllib.request.urlopen(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}', timeout=60) as r:
            lines = r.read().decode('utf-8').splitlines()[1:]
        recs = []
        for ln in lines:
            d, v = ln.split(',')
            if d >= '2018-01-01' and v not in ('', '.'):
                recs.append({'period': d[:7], 'value': round(float(v), 4)})
        if len(recs) < len(s['records']):
            raise SystemExit(f'{sid}: chuỗi mới ngắn hơn bản cũ, dừng')
        s['records'], s['last_verified'] = recs, TODAY
    (IN / 'prices.json').write_text(json.dumps(prices, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')


def check_src(o, where, errs):
    if not o.get('source_name'):
        errs.append(f'{where}: thiếu source_name')
    if not str(o.get('source_url', '')).startswith('https://'):
        errs.append(f'{where}: source_url không https')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(o.get('last_verified', ''))):
        errs.append(f'{where}: last_verified sai')


def build():
    errs = []
    prices, malt, cost, tax = load('prices.json'), load('malt_imports.json'), load('cost_structure.json'), load('tax_scenario.json')

    keys = set()
    for s in prices['series']:
        if s['key'] in keys:
            errs.append(f'chuỗi trùng {s["key"]}')
        keys.add(s['key'])
        check_src(s, s['key'], errs)
        seen = set()
        for r in s['records']:
            if not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', r['period']):
                errs.append(f'{s["key"]}: kỳ sai {r["period"]}')
            if r['period'] in seen:
                errs.append(f'{s["key"]}: kỳ trùng {r["period"]}')
            seen.add(r['period'])
            if not isinstance(r['value'], (int, float)) or r['value'] <= 0:
                errs.append(f'{s["key"]} {r["period"]}: giá trị không hợp lệ')
        if [r['period'] for r in s['records']] != sorted(seen):
            errs.append(f'{s["key"]}: kỳ không theo thứ tự')

    seen, tot = set(), {}
    for o in malt['observations']:
        k = (o['year'], o['partner_code'])
        if k in seen:
            errs.append(f'malt trùng {k}')
        seen.add(k)
        check_src(o, f'malt {k}', errs)
        if o['value_usd'] < 0 or o['net_weight_kg'] < 0:
            errs.append(f'malt {k}: âm')
        if o['partner_code'] != 0:
            t = tot.setdefault(o['year'], [0, 0])
            t[0] += o['value_usd']; t[1] += o['net_weight_kg']
    for y, (v, w) in tot.items():
        row = next((o for o in malt['observations'] if o['year'] == y and o['partner_code'] == 0), None)
        if not row:
            errs.append(f'malt {y}: thiếu dòng Tổng')
        elif v > row['value_usd'] * 1.001 or w > row['net_weight_kg'] * 1.001:
            errs.append(f'malt {y}: cộng các nước vượt Tổng')

    seen = set()
    for o in cost['observations']:
        k = (o['ticker'], o['year'], o['element'])
        if k in seen:
            errs.append(f'chi phí trùng {k}')
        seen.add(k)
        check_src(o, f'chi phí {k}', errs)
        if o['element'] not in ELEMENTS:
            errs.append(f'chi phí {k}: yếu tố lạ')
        if not isinstance(o['value_vnd'], (int, float)) or o['value_vnd'] <= 0:
            errs.append(f'chi phí {k}: giá trị không hợp lệ')
    for tk, y in {(t, y) for t, y, _ in seen}:
        if any((tk, y, e) not in seen for e in ELEMENTS):
            errs.append(f'chi phí {tk} {y}: thiếu yếu tố')

    yrs = [o['year'] for o in tax['ttdb']]
    if len(yrs) != len(set(yrs)):
        errs.append('thuế TTĐB: năm trùng')
    for o in tax['ttdb']:
        check_src(o, f'TTĐB {o["year"]}', errs)
    check_src(tax['vat'], 'VAT', errs)

    if errs:
        print('build_beer_input: dữ liệu không đạt, giữ bản cũ:', '; '.join(errs))
        return 1
    payload = {'schema': 1, 'built_at': TODAY, 'prices': prices['series'], 'malt': malt['observations'],
               'cost_elements': cost['elements'], 'cost': cost['observations'], 'tax': tax}
    OUT_JS.write_text('/* Sinh bởi scripts/build_beer_input.py — không sửa tay. */\nwindow.BEER_INPUT = '
                      + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'build_beer_input: {len(prices["series"])} chuỗi giá, {len(malt["observations"])} dòng malt, {len(cost["observations"])} dòng chi phí')
    return 0


def main(argv):
    if '--fetch' in argv:
        fetch_fred(load('prices.json'))
    return build()


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
