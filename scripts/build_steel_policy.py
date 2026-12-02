#!/usr/bin/env python3
"""Kiểm data/steel/policy.json rồi ghi data/steel-policy.js (window.STEEL_POLICY).

Nguồn duy nhất của Bức tranh ngành › 05 Chính sách trang Thép (Thep/app/steel-policy.js).
Thêm/sửa văn bản trong JSON, rồi chạy: PYTHONUTF8=1 python scripts/build_steel_policy.py
Build từ chối ghi khi module thiếu phần bắt buộc hoặc số trên chart không hợp lệ.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'steel' / 'policy.json'
OUT = ROOT / 'data' / 'steel-policy.js'
REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'chart', 'impacts', 'channels', 'tickers', 'quick', 'pitfall', 'basis']
TYPES = {'ranges', 'columns', 'gantt', 'stack', 'lines'}
DIRS = {'up', 'down', 'flat'}
KINDS = {'direct', 'indirect', 'potential'}
MONTH = re.compile(r'^\d{4}-\d{2}$')
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def validate(d):
    e = []
    if not DATE.match(d.get('as_of', '')):
        e.append('as_of phải dạng YYYY-MM-DD')
    mods = {m.get('id'): m for m in d.get('modules', [])}
    if len(mods) != len(d.get('modules', [])):
        e.append('trùng id module')
    if not 5 <= len(mods) <= 10:
        e.append('số module phải từ 5 đến 10')
    listed = [k for g in d.get('groups', []) for k in g['modules']]
    if sorted(listed) != sorted(mods):
        e.append('groups phải liệt kê đúng các module một lần')
    blocks = [m.get('block') for m in mods.values()]
    if len(set(blocks)) != len(blocks):
        e.append('trùng data-block-id')
    tick = set(d.get('tickers', []))
    for k, m in mods.items():
        for f in REQUIRED:
            if not m.get(f):
                e.append(f'{k}: thiếu {f}')
        if not re.search(r'\d', m.get('insight', '')):
            e.append(f'{k}: insight phải có con số')
        c = m.get('chart') or {}
        if c.get('type') not in TYPES:
            e.append(f'{k}: loại chart không hợp lệ')
        if not (c.get('sources') or []):
            e.append(f'{k}: chart thiếu nguồn')
        for s in c.get('sources') or []:
            if not str(s.get('url', '')).startswith('https://'):
                e.append(f'{k}: nguồn thiếu https')
        for i in m.get('impacts') or []:
            if i.get('dir') not in DIRS:
                e.append(f'{k}: dir tác động sai')
        for t in m.get('tickers') or []:
            if t.get('t') not in tick or t.get('k') not in KINDS:
                e.append(f'{k}: mã {t.get("t")} không hợp lệ')
        t = c.get('type')
        if t == 'ranges':
            for r in c.get('rows', []):
                if not r['low'] <= r['high'] or r['low'] < 0:
                    e.append(f'{k}: dải {r["label"]} sai')
        elif t == 'stack':
            for r in c.get('rows', []):
                if len(r['values']) != len(c['parts']):
                    e.append(f'{k}: stack {r["label"]} lệch số phần')
        elif t in ('columns', 'lines') and k != '1.2':
            n = len(c.get('cats', []))
            for s in c.get('series', []):
                if len(s['values']) != n:
                    e.append(f'{k}: chuỗi {s["name"]} lệch số mốc')
        elif t == 'gantt':
            for x in (c.get('from'), c.get('to')):
                if not MONTH.match(x or ''):
                    e.append(f'{k}: gantt from/to sai')
            for r in c.get('rows', []):
                for x in (r.get('start'), r.get('end'), r.get('est_end')):
                    if x and x != 'before' and not MONTH.match(x):
                        e.append(f'{k}: gantt {r["label"]} ngày sai')
    return e


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errs = validate(d)
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    body = 'window.STEEL_POLICY=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n'
    OUT.write_bytes(body.encode('utf-8'))
    print(f'ghi {OUT.relative_to(ROOT)}: {len(d["modules"])} module')
    return 0


if __name__ == '__main__':
    sys.exit(main())
