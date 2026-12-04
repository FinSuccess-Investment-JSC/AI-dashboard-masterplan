#!/usr/bin/env python3
"""Dựng data/shrimp-policy.js (window.SHRIMP_POLICY) cho Tôm › Bức tranh ngành › Chính sách từ data/shrimp/policy.json (03/12/2026).

Nguồn gốc số: Federal Register (ITA, lệnh CBPG A-552-802 và CVD), USTR, sắc lệnh của Tổng thống Mỹ, chuyên san EVFTA ngành thủy sản
(Trung tâm WTO/VASEP). Văn bản mới: sửa data/shrimp/policy.json rồi chạy

    python scripts/build_shrimp_policy.py
"""
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/shrimp/policy.json'
OUT = ROOT / 'data/shrimp-policy.js'
DAY = re.compile(r'^\d{4}-\d{2}-\d{2}$')
DOC = re.compile(r'^\d{4}-\d{5}$')


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def validate(d):
    e = []
    if not DAY.match(d.get('as_of', '')):
        e.append('as_of')
    if not num(d.get('wide')):
        e.append('wide')
    last = ''
    for r in d.get('ad_periods', []):
        if not (DOC.match(r['doc']) and DAY.match(r['date'])):
            e.append('ad_periods ' + r['p'])
        if r['sep'] is not None and not num(r['sep']):
            e.append('ad_periods sep ' + r['p'])
        if r['p'] <= last:
            e.append('ad_periods thứ tự ' + r['p'])
        last = r['p']
    names = {r['p'] for r in d.get('ad_periods', [])}
    for x in d.get('ad_exporters', []):
        for p, (v, doc) in x['pts'].items():
            if p not in names or not num(v) or not DOC.match(doc):
                e.append('ad_exporters ' + x['k'] + ' ' + p)
    for r in d.get('cvd', {}).get('rows', []):
        if r['c'] not in d['countries'] or not num(r['v']):
            e.append('cvd ' + r['name'])
    for c, segs in d.get('tariff', {}).items():
        if c not in d['countries']:
            e.append('tariff ' + c)
        days = [s[0] for s in segs]
        if days != sorted(days) or not all(DAY.match(x) for x in days):
            e.append('tariff thứ tự ' + c)
        for s in segs:
            if not num(s[1]) or s[2] not in d['tariff_kinds']:
                e.append('tariff đoạn ' + c + ' ' + s[0])
    for x in d.get('fta', {}).get('eu', []):
        if not num(x['from']) or not DAY.match(x['zero']):
            e.append('fta ' + x['k'])
    return e


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errs = validate(d)
    if errs:
        raise SystemExit('Lỗi dữ liệu: ' + '; '.join(errs))
    body = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    OUT.write_bytes(('/* Sinh tự động từ data/shrimp/policy.json bằng scripts/build_shrimp_policy.py — không sửa tay. */\nwindow.SHRIMP_POLICY=' + body + ';\n').encode('utf-8'))
    print('đã ghi', OUT.relative_to(ROOT))


if __name__ == '__main__':
    main()
