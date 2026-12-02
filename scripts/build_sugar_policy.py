#!/usr/bin/env python3
"""Build data/sugar-policy.js (window.SUGAR_POLICY) from data/sugar/policy.json after validating it.

data/sugar/policy.json là nguồn duy nhất của Bức tranh ngành › 04 Chính sách trang Đường
(Sugar/app/sugar-policy.js). Thêm/sửa văn bản ở đó rồi chạy:
    python scripts/build_sugar_policy.py
Script dừng (không ghi file) khi một module thiếu trường, sai ngày, mã ngoài danh sách,
chart rỗng hoặc nguồn không có link.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'sugar' / 'policy.json'
OUT = ROOT / 'data' / 'sugar-policy.js'
REG = ROOT / 'updates' / 'registry.json'

DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^sugar-cs-\d{2}$')
MODULE_REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'charts', 'dirs', 'channels', 'affected', 'explain', 'basis', 'sources']
CHART_TYPES = {'step', 'timeline', 'hbars', 'combo', 'stack', 'vbars'}
DIRS = {'up', 'down', 'flat'}
EXPOSURE = {'direct', 'indirect', 'potential'}
CHANNELS = {'Giá bán', 'Biên lợi nhuận', 'Sản lượng', 'Doanh thu', 'Chi phí', 'Vốn đầu tư', 'Dòng tiền'}
BADGE = {'soon', 'draft'}
# Chữ trên trang không được có ghi chú nội bộ / chú thích thiếu dữ liệu.
BANNED = re.compile(r'model FISC|nội bộ|đối chiếu|cần xác minh|thiếu dữ liệu|chưa xác nhận', re.I)


def chart_errors(key, c):
    errs = []
    t = c.get('type')
    if t not in CHART_TYPES:
        return [f'{key}: loại chart lạ {t}']
    for k in ('title', 'source'):
        if not c.get(k):
            errs.append(f'{key}: chart thiếu {k}')
    if t == 'step':
        if not c.get('series') or not all(len(s.get('points', [])) >= 2 for s in c['series']):
            errs.append(f'{key}: chart step cần ≥2 điểm mỗi chuỗi')
        for s in c.get('series', []):
            for d, _ in s['points']:
                if not DATE.match(d):
                    errs.append(f'{key}: ngày lạ {d}')
        for m in c.get('marks', []):
            if not DATE.match(m['date']):
                errs.append(f'{key}: mốc ngày lạ {m["date"]}')
    elif t == 'timeline':
        ev = c.get('events', [])
        if len(ev) < 2:
            errs.append(f'{key}: timeline cần ≥2 mốc')
        if [e['date'] for e in ev] != sorted(e['date'] for e in ev):
            errs.append(f'{key}: mốc timeline chưa theo thứ tự ngày')
        for e in ev:
            if not DATE.match(e['date']):
                errs.append(f'{key}: mốc ngày lạ {e["date"]}')
    elif t in ('hbars', 'stack'):
        rows = c.get('rows', [])
        if not rows:
            errs.append(f'{key}: chart không có dòng')
        for r in rows:
            vals = r.get('values', [r.get('value')])
            if any(v is None or not isinstance(v, (int, float)) for v in vals):
                errs.append(f'{key}: giá trị không phải số ở {r.get("label")}')
        if t == 'stack' and any(len(r['values']) != len(c.get('keys', [])) for r in rows):
            errs.append(f'{key}: số cấu phần khác số khóa chú giải')
    elif t == 'combo':
        n = len(c.get('categories', []))
        if not n or any(len(b['values']) != n for b in c.get('bars', [])) or len(c.get('line', {}).get('values', [])) != n:
            errs.append(f'{key}: combo lệch số kỳ')
        bars = c.get('bars', [])
        if len(bars) == 2:  # tỷ lệ = cột 2 / cột 1, làm tròn 0,1 điểm
            for i, (a, b) in enumerate(zip(bars[0]['values'], bars[1]['values'])):
                if abs(round(b / a * 100, 1) - c['line']['values'][i]) > 0.06:
                    errs.append(f'{key}: tỷ lệ kỳ {c["categories"][i]} không khớp {b}/{a}')
    elif t == 'vbars':
        if not c.get('values') or len(c['values']) != len(c.get('categories', [])):
            errs.append(f'{key}: vbars lệch số kỳ')
    return errs


def validate(data, registry_blocks=None):
    errors = []
    if not DATE.match(data.get('as_of', '')):
        errors.append('as_of phải dạng YYYY-MM-DD')
    tickers = set(data.get('tickers', []))
    mods = {m.get('id'): m for m in data.get('modules', [])}
    if len(mods) != len(data.get('modules', [])):
        errors.append('trùng id module')
    placed = [k for g in data.get('groups', []) for k in g.get('modules', [])]
    if sorted(placed) != sorted(mods):
        errors.append(f'nhóm và module lệch nhau: {sorted(set(placed) ^ set(mods))}')
    if not 2 <= len(data.get('groups', [])) <= 4:
        errors.append('cần 2–4 nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append('cần 5–10 module')
    blocks = [m.get('block') for m in mods.values()]
    if len(set(blocks)) != len(blocks):
        errors.append('trùng data-block-id')
    for key, m in mods.items():
        for k in MODULE_REQUIRED:
            if not m.get(k):
                errors.append(f'module {key}: thiếu {k}')
        if not BLOCK.match(m.get('block', '')):
            errors.append(f'module {key}: block-id phải dạng sugar-cs-NN')
        if registry_blocks is not None and m.get('block') not in registry_blocks:
            errors.append(f'module {key}: {m.get("block")} chưa có trong updates/registry.json')
        if not str(m.get('title', '')).endswith('?'):
            errors.append(f'module {key}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m.get('insight', '')):
            errors.append(f'module {key}: insight cần con số')
        text = json.dumps({k: m.get(k) for k in ('title', 'insight', 'dirs', 'explain', 'basis', 'charts')}, ensure_ascii=False)
        if BANNED.search(text):
            errors.append(f'module {key}: có chữ cấm "{BANNED.search(text).group(0)}"')
        for c in m.get('charts', []):
            errors += chart_errors(key, c)
        for d in m.get('dirs', []):
            if d.get('dir') not in DIRS or not d.get('src') or not d.get('label'):
                errors.append(f'module {key}: chip hướng tác động sai {d}')
        for ch in m.get('channels', []):
            if ch not in CHANNELS:
                errors.append(f'module {key}: kênh tài chính lạ {ch}')
        for a in m.get('affected', []):
            if a.get('t') not in tickers:
                errors.append(f'module {key}: mã ngoài danh sách {a.get("t")}')
            if a.get('k') not in EXPOSURE:
                errors.append(f'module {key}: loại tác động lạ {a.get("k")}')
        if m.get('badge') and m['badge'].get('kind') not in BADGE:
            errors.append(f'module {key}: badge lạ')
        for s in m.get('sources', []):
            if not str(s.get('url', '')).startswith('https://'):
                errors.append(f'module {key}: link nguồn hỏng {s.get("name")}')
            if not DATE.match(s.get('date', '')) or s['date'] > data.get('as_of', ''):
                errors.append(f'module {key}: ngày nguồn sai {s.get("date")}')
    return errors


def registry_blocks():
    try:
        reg = json.loads(REG.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    return {b for i in reg.get('items', []) for b in i.get('where', {}).get('blocks', [])}


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data, registry_blocks())
    if errors:
        print('\n'.join(errors))
        print(f'{len(errors)} lỗi trong {SRC.relative_to(ROOT)}; không ghi {OUT.name}', file=sys.stderr)
        return 1
    # LF cả trên Windows để ?v= khớp bản trên web
    OUT.write_bytes(('window.SUGAR_POLICY=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print(f'{len(data["modules"])} module, {len(data["groups"])} nhóm → {OUT.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
