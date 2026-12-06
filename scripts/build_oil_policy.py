#!/usr/bin/env python3
"""Build data/oil-policy.js (window.OIL_POLICY) from data/oil/policy.json after validating it.

data/oil/policy.json là nguồn duy nhất của tab Chính sách trang Dầu khí (Dau-khi/app/oil-policy.js). Sửa văn bản ở đó rồi chạy:
    python scripts/build_oil_policy.py
Script dừng (không ghi file) khi module thiếu trường, tiêu đề không phải câu hỏi, insight không có số, chart sai dạng,
nguồn không có link hoặc block-id chưa có trong updates/registry.json.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'oil' / 'policy.json'
OUT = ROOT / 'data' / 'oil-policy.js'
REG = ROOT / 'updates' / 'registry.json'

DATE = re.compile(r'^\d{4}-\d{2}(-\d{2})?$')
BLOCK = re.compile(r'^dk-cs-\d{2}$')
REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'chart', 'effects', 'channels', 'explain', 'basis', 'sources']
CHART_TYPES = {'recovery', 'timeline', 'qcbox', 'retail', 'e10', 'taxgantt'}
DIRS = {'up', 'down', 'flat'}
BADGE = {'soon', 'draft'}
BANNED = re.compile(r'model FISC|nội bộ|đối chiếu|cần xác minh|thiếu dữ liệu|chưa xác nhận', re.I)


def chart_errors(key, c):
    t, errs = c.get('type'), []
    if t not in CHART_TYPES:
        return [f'{key}: loại chart lạ {t}']
    for k in ('title', 'source'):
        if not c.get(k):
            errs.append(f'{key}: chart thiếu {k}')
    if t == 'recovery':
        n = len(c.get('categories', []))
        for f in ('recovery', 'recovery_add', 'cit', 'export_tax'):
            if len(c.get(f, [])) != n:
                errs.append(f'{key}: recovery lệch số cột ở {f}')
    elif t == 'timeline':
        rows = [r for ln in c.get('lanes', []) for r in ln.get('rows', [])]
        if len(rows) < 2:
            errs.append(f'{key}: timeline cần ≥2 mốc')
        for r in rows:
            if not (r.get('at') or (r.get('from') and r.get('to'))):
                errs.append(f'{key}: mốc thiếu ngày {r.get("label")}')
            for f in ('at', 'from', 'to', 'old'):
                if r.get(f) and not DATE.match(r[f]):
                    errs.append(f'{key}: ngày lạ {r[f]}')
            if r.get('from') and r.get('to') and r['from'] > r['to']:
                errs.append(f'{key}: khoảng ngược {r["label"]}')
    elif t == 'qcbox':
        if len(c.get('boxes', [])) < 2 or any(not (b.get('pct') and b.get('years')) for b in c['boxes']):
            errs.append(f'{key}: qcbox cần ≥2 ô có pct và years')
    elif t == 'taxgantt':
        for r in c.get('rows', []):
            for b in r.get('bars', []):
                if not (DATE.match(b['from']) and DATE.match(b['to'])) or b['from'] > b['to']:
                    errs.append(f'{key}: thanh sai ngày {r["tax"]} {b}')
        if not c.get('rows'):
            errs.append(f'{key}: taxgantt không có dòng')
    elif t == 'e10' and not c.get('milestones'):
        errs.append(f'{key}: e10 thiếu mốc')
    return errs


def validate(data, registry_blocks=None):
    errors = []
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', data.get('as_of', '')):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = {m.get('id'): m for m in data.get('modules', [])}
    if len(mods) != len(data.get('modules', [])):
        errors.append('trùng id module')
    placed = [k for g in data.get('groups', []) for k in g.get('modules', [])]
    if sorted(placed) != sorted(mods):
        errors.append(f'nhóm và module lệch nhau: {sorted(set(placed) ^ set(mods))}')
    if not 1 <= len(data.get('groups', [])) <= 4:
        errors.append('cần 1–4 nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append('cần 5–10 module')
    blocks = [m.get('block') for m in mods.values()]
    if len(set(blocks)) != len(blocks):
        errors.append('trùng data-block-id')
    for key, m in mods.items():
        for k in REQUIRED:
            if not m.get(k):
                errors.append(f'module {key}: thiếu {k}')
        if not BLOCK.match(m.get('block', '')):
            errors.append(f'module {key}: block-id phải dạng dk-cs-NN')
        if registry_blocks is not None and m.get('block') not in registry_blocks:
            errors.append(f'module {key}: {m.get("block")} chưa có trong updates/registry.json')
        if not str(m.get('title', '')).endswith('?'):
            errors.append(f'module {key}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m.get('insight', '')):
            errors.append(f'module {key}: insight cần con số')
        text = json.dumps({k: m.get(k) for k in ('title', 'insight', 'effects', 'explain', 'basis', 'chart')}, ensure_ascii=False)
        if BANNED.search(text):
            errors.append(f'module {key}: có chữ cấm "{BANNED.search(text).group(0)}"')
        errors += chart_errors(key, m.get('chart', {}))
        for e in m.get('effects', []):
            if e.get('dir') not in DIRS or not e.get('seg') or not e.get('t'):
                errors.append(f'module {key}: chip hướng tác động sai {e}')
        for b in m.get('badges', []):
            if b.get('k') not in BADGE:
                errors.append(f'module {key}: badge lạ')
        for s in m.get('sources', []):
            if not str(s.get('url', '')).startswith('https://') or not s.get('label'):
                errors.append(f'module {key}: link nguồn hỏng {s.get("label")}')
    ids = set(mods)
    for r in data.get('table', []):
        if not (r.get('policy') and r.get('mech') and r.get('who') and r.get('when')) or r.get('go') not in ids:
            errors.append(f'bảng chính sách thiếu trường hoặc go lạ: {r.get("policy")}')
        for t in r.get('who', []):
            if t[1] not in DIRS:
                errors.append(f'bảng chính sách: chiều lạ {t}')
    for c in data.get('catalysts', []):
        if not (c.get('label') and c.get('title') and c.get('so')) or (c.get('d') and not DATE.match(c['d'])):
            errors.append(f'catalyst thiếu trường hoặc ngày lạ: {c.get("title")}')
        for t in c.get('so', []):
            if len(t) != 3 or t[1] not in DIRS:
                errors.append(f'catalyst: dòng so-what lạ {t}')
    dated = [c['d'] for c in data.get('catalysts', []) if c.get('d')]
    if dated != sorted(dated):
        errors.append('catalyst phải xếp theo ngày tăng dần')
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
    OUT.write_bytes(('window.OIL_POLICY=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print(f'{len(data["modules"])} module, {len(data["groups"])} nhóm → {OUT.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
