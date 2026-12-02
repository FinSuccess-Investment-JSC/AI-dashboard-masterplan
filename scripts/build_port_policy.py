#!/usr/bin/env python3
"""Build data/port-policy.js (window.PORT_POLICY) from data/port/policy.json after validating it.

data/port/policy.json is the single source for the Cảng & kho bãi tab Chính sách
(Bức tranh ngành › 06, Cang-bien/app/port-policy.js). Add or update a module there, then run:
    PYTHONUTF8=1 python scripts/build_port_policy.py
The build refuses to write when a module breaks the rules below (missing question, insight,
source line, unknown ticker, block id not on the page, numbers in the insight that do not
match the chart data), so a figure cannot appear on the page without its chart.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'port' / 'policy.json'
OUT = ROOT / 'data' / 'port-policy.js'
PAGE = ROOT / 'Cang-bien' / 'index.html'

MODULE_REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'status', 'viz', 'data', 'impacts', 'channels',
                   'tickers', 'explain', 'sources', 'source_line']
STATUS = {'Draft', 'Issued', 'Effective'}
DIRS = {'up', 'down', 'flat'}
VIZ = {'plan', 'cangio', 'law', 'tariff', 'fee'}
# Mã niêm yết theo dõi trên trang Cảng & kho bãi (Tài chính ngành) + VIMC (MVN, cổ đông Cần Giờ).
TICKERS = {'GMD', 'PHP', 'SGP', 'VSC', 'CDN', 'DVP', 'PDN', 'HAH', 'SCS', 'SGN', 'TCL', 'STG', 'MVN'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def vn(v, d=1):
    """Số kiểu Việt Nam: 6,1 · 2.390."""
    s = f'{v:,.{d}f}'.replace(',', '§').replace('.', ',').replace('§', '.')
    return s


def check_numbers(m, errors):
    """Các số trong dòng insight phải khớp dữ liệu chart (tính lại từ data)."""
    mid, D, ins = m['id'], m['data'], m['insight']
    need = []
    if m['viz'] == 'plan':
        nat = next(r for r in D['rows'] if r.get('actual') is not None)
        a = nat['actual']
        lo = (nat['low'] / a) ** 0.2 - 1
        hi = (nat['high'] / a) ** 0.2 - 1
        need.append(f'{vn(lo * 100)}–{vn(hi * 100)}%')
        g4 = next(r for r in D['rows'] if r['label'].startswith('Nhóm 4'))
        s_lo, s_hi = sorted([g4['high'] / nat['high'] * 100, g4['low'] / nat['low'] * 100])
        need.append(f'{round(s_lo)}–{round(s_hi)}%')
    elif m['viz'] == 'tariff':
        rows = {r['label']: r for r in D['rows']}
        new, old = rows['Cái Mép – Thị Vải, Lạch Huyện 2026'], rows['Cái Mép – Thị Vải, Lạch Huyện 2024']
        k1 = next(r for r in D['rows'] if r['label'].startswith('Khu vực I '))
        need.append(f"{new['c20'][0]} USD (+{vn((new['c20'][0] / old['c20'][0] - 1) * 100)}% so {old['c20'][0]} USD)")
        need.append(f"{round((new['c20'][0] / k1['c20'][0] - 1) * 100)}%")
    elif m['viz'] == 'fee':
        waived = [b['value'] for b in D['bars'] if b['kind'] == 'waived']
        if round(sum(waived)) != D['total_waived']:
            errors.append(f'{mid}: tổng miễn {sum(waived)} ≠ total_waived {D["total_waived"]}')
        need.append(vn(D['total_waived'], 0) + ' tỷ đồng')
        y24 = next(b for b in D['bars'] if b['label'] == '2024')
        need.append(vn(round(y24['value']), 0) + ' tỷ đồng năm 2024')
    elif m['viz'] == 'law':
        cur = sum(p[1] for p in D['articles'][0]['parts'])
        new = sum(p[1] for p in D['articles'][-1]['parts'])
        need.append(f'{cur} điều')
        need.append(f'{new} điều (giảm {round((1 - new / cur) * 100)}%)')
        for p in D['procedures']:
            if str(p['value']) not in ins:
                errors.append(f'{mid}: insight thiếu số thủ tục {p["value"]}')
    elif m['viz'] == 'cangio':
        if sum(o['pct'] for o in D['owners']) != 100:
            errors.append(f'{mid}: tỷ lệ sở hữu không cộng đủ 100%')
        need.append(vn(D['capital'], 0) + ' tỷ đồng')
        cap = {c['label']: c['value'] for c in D['capacity']}
        ratio = cap['Cần Giờ 2047'] / cap['Cái Mép hiện nay (sản lượng)']
        if not 2 <= ratio < 3:
            errors.append(f'{mid}: "gấp hơn 2 lần" không khớp ({ratio:.2f})')
    for s in need:
        if s not in ins:
            errors.append(f'{mid}: insight phải chứa "{s}" (tính từ dữ liệu chart)')


def validate(data, page_text):
    errors = []
    if not DATE.match(data.get('as_of', '')):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = {m.get('id'): m for m in data.get('modules', [])}
    groups = data.get('groups', [])
    if not 2 <= len(groups) <= 4:
        errors.append('cần 2–4 nhóm')
    listed = []
    for g in groups:
        if not 2 <= len(g.get('modules', [])) <= 4:
            errors.append(f'nhóm {g.get("id")}: cần 2–4 module')
        for mid in g.get('modules', []):
            if mid not in mods:
                errors.append(f'nhóm {g["id"]}: không có module {mid}')
            listed.append(mid)
    if sorted(listed) != sorted(mods):
        errors.append('mỗi module phải thuộc đúng một nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append('cần 5–10 module')
    blocks = set()
    for mid, m in mods.items():
        for k in MODULE_REQUIRED:
            if not m.get(k) and m.get(k) != 0:
                errors.append(f'{mid}: thiếu {k}')
        if errors:
            continue
        if not m['title'].endswith('?'):
            errors.append(f'{mid}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m['insight']):
            errors.append(f'{mid}: insight phải có con số')
        if m['status'] not in STATUS:
            errors.append(f'{mid}: status lạ {m["status"]}')
        if m['viz'] not in VIZ:
            errors.append(f'{mid}: viz lạ {m["viz"]}')
        for i in m['impacts']:
            if i.get('dir') not in DIRS or not i.get('who'):
                errors.append(f'{mid}: chip tác động sai {i}')
        for t in m['tickers']:
            if t not in TICKERS:
                errors.append(f'{mid}: mã lạ {t}')
        for s in m['sources']:
            if not s.get('label') or not str(s.get('url', '')).startswith('https://'):
                errors.append(f'{mid}: nguồn thiếu nhãn/url')
        if m['block'] in blocks:
            errors.append(f'{mid}: trùng block {m["block"]}')
        blocks.add(m['block'])
        if f'data-block-id="{m["block"]}"' not in page_text:
            errors.append(f'{mid}: {m["block"]} chưa có trên Cang-bien/index.html')
        check_numbers(m, errors)
    return errors


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data, PAGE.read_text(encoding='utf-8'))
    if errors:
        print('\n'.join('LỖI: ' + e for e in errors))
        sys.exit(1)
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    js = ('/* Sinh bởi scripts/build_port_policy.py từ data/port/policy.json — không sửa tay. */\n'
          f'window.PORT_POLICY={body};\n')
    OUT.write_bytes(js.encode('utf-8'))
    print(f'Đã ghi {OUT.relative_to(ROOT)}: {len(data["modules"])} module, {len(data["groups"])} nhóm')


if __name__ == '__main__':
    main()
