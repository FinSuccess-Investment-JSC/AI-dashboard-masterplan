#!/usr/bin/env python3
"""Dựng data/beer-overview.js (window.BEER_OVERVIEW) và data/dairy-overview.js (window.DAIRY_OVERVIEW)
cho Tổng quan ngành (#mt1) của Bia và Sữa (02/12/2026).

  python scripts/build_sector_overview_bs.py          # kiểm + ghi cả hai ngành
  python scripts/build_sector_overview_bs.py beer     # chỉ Bia

Đầu vào nhập tay (mỗi dòng có source_name, source_url https, last_verified yyyy-mm-dd):
  data/<beer|dairy>/overview/plans.json    kế hoạch 2026 theo mã (doanh thu, LNST) — thực hiện đọc ở trang từ BCTC quý
  data/<beer|dairy>/overview/targets.json  mục tiêu quy hoạch / chiến lược ngành theo năm
  data/<beer|dairy>/overview/chain.json    doanh nghiệp theo khâu (khâu × hệ doanh nghiệp; mã niêm yết hoặc null)
Kiểm (lỗi thì dừng, không ghi đè bản cũ): khóa trùng, thiếu nguồn / nguồn không https, ngày sai, giá trị không phải số dương,
khâu không tồn tại, mã niêm yết không có trong data/<ngành>-financials.json. Số dẫn xuất (% kế hoạch, cơ cấu chi phí) tính ở trang.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SECTORS = {'beer': 'BEER_OVERVIEW', 'dairy': 'DAIRY_OVERVIEW'}
METRICS = {'revenue', 'npat'}


def load(sector, name):
    return json.loads((ROOT / f'data/{sector}/overview/{name}').read_text(encoding='utf-8'))


def check_src(o, where, errs):
    if not o.get('source_name'):
        errs.append(f'{where}: thiếu source_name')
    if not str(o.get('source_url', '')).startswith('https://'):
        errs.append(f'{where}: source_url không https')
    lv = str(o.get('last_verified', ''))
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', lv):
        errs.append(f'{where}: last_verified sai')
    else:
        try:
            dt.date.fromisoformat(lv)
        except ValueError:
            errs.append(f'{where}: last_verified không phải ngày')


def tickers(sector):
    f = ROOT / f'data/{sector}-financials.json'
    return {c['ticker'] for c in json.loads(f.read_text(encoding='utf-8'))['companies']} if f.exists() else set()


def validate(sector):
    errs = []
    plans, targets, chain = load(sector, 'plans.json'), load(sector, 'targets.json'), load(sector, 'chain.json')
    known = tickers(sector)
    seen = set()
    for o in plans['rows']:
        k = (o.get('ticker'), o.get('metric'), o.get('period'))
        w = f'plans {k}'
        if k in seen:
            errs.append(f'{w}: trùng')
        seen.add(k)
        if o.get('metric') not in METRICS:
            errs.append(f'{w}: metric lạ')
        if not re.fullmatch(r'\d{4}', str(o.get('period'))):
            errs.append(f'{w}: kỳ sai')
        if not isinstance(o.get('value'), (int, float)) or o['value'] <= 0:
            errs.append(f'{w}: giá trị không hợp lệ')
        if known and o.get('ticker') not in known:
            errs.append(f'{w}: mã không có trong BCTC quý')
        check_src(o, w, errs)
    seen = set()
    for o in targets['rows']:
        k = (o.get('metric'), o.get('year'))
        w = f'targets {k}'
        if k in seen:
            errs.append(f'{w}: trùng')
        seen.add(k)
        if not isinstance(o.get('year'), int) or not 2000 <= o['year'] <= 2060:
            errs.append(f'{w}: năm sai')
        if not isinstance(o.get('value'), (int, float)) or o['value'] <= 0:
            errs.append(f'{w}: giá trị không hợp lệ')
        if not o.get('unit'):
            errs.append(f'{w}: thiếu đơn vị')
        check_src(o, w, errs)
    stages = {s['id'] for s in chain['stages']}
    check_src(chain, 'chain', errs)
    lanes, names = set(), set()
    for ln in chain['lanes']:
        if ln['id'] in lanes:
            errs.append(f'chain lane trùng {ln["id"]}')
        lanes.add(ln['id'])
        for n in ln['nodes']:
            w = f'chain {ln["id"]}/{n.get("name")}'
            if n.get('stage') not in stages:
                errs.append(f'{w}: khâu không tồn tại')
            key = (n.get('stage'), n.get('name'))
            if key in names:
                errs.append(f'{w}: trùng')
            names.add(key)
            if n.get('ticker') and known and n['ticker'] not in known:
                errs.append(f'{w}: mã không có trong BCTC quý')
            if 'herd' in n and (not isinstance(n['herd'], int) or n['herd'] <= 0 or not str(n.get('herd_src', '')).startswith('https://')):
                errs.append(f'{w}: đàn bò thiếu số hoặc nguồn')
    return errs, {'plans': plans['rows'], 'plans_note': plans.get('note', ''), 'targets': targets['rows'], 'targets_note': targets.get('note', ''), 'chain': chain}


def build(only=None):
    out = {}
    for sector, var in SECTORS.items():
        if only and sector != only:
            continue
        errs, data = validate(sector)
        if errs:
            print(f'[{sector}] lỗi, không ghi:\n  ' + '\n  '.join(errs), file=sys.stderr)
            return 1
        out[sector] = (var, data)
    for sector, (var, data) in out.items():
        payload = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), **data}
        txt = f'/* Sinh bởi scripts/build_sector_overview_bs.py từ data/{sector}/overview/*.json — không sửa tay. */\nwindow.{var} = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n'
        (ROOT / f'data/{sector}-overview.js').write_text(txt, encoding='utf-8', newline='\n')
        print(f'[{sector}] ghi data/{sector}-overview.js: {len(data["plans"])} kế hoạch, {len(data["targets"])} mục tiêu, {sum(len(l["nodes"]) for l in data["chain"]["lanes"])} nút chuỗi')
    return 0


if __name__ == '__main__':
    sys.exit(build(sys.argv[1] if len(sys.argv) > 1 else None))
