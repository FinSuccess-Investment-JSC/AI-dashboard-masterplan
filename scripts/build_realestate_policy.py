#!/usr/bin/env python3
"""Build data/realestate-policy.js (window.RE_POLICY) from data/realestate/policy.json after validating it.

data/realestate/policy.json is the single source for Bất động sản dân cư › Bức tranh ngành › 05 Chính sách
(Bat-dong-san/app/re-policy-tab.js): 4 nhóm theo chuỗi giá trị, mỗi module = câu hỏi + nhận định có số + một chart.
Thêm văn bản / số mới: sửa JSON rồi chạy
    PYTHONUTF8=1 python scripts/build_realestate_policy.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'realestate' / 'policy.json'
OUT = ROOT / 'data' / 'realestate-policy.js'
PREFIX = 'window.RE_POLICY='

DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^bds-cs-\d{2}$')
DIRS = {'up', 'down', 'flat', 'mixed'}
KINDS = {'direct', 'indirect', 'potential'}
VIZ = {'ranges', 'step', 'beforeafter', 'status', 'lifecycle', 'collect', 'txmarks', 'noxh', 'growth', 'bonds'}
BADGE_KINDS = {'on', 'soon', 'draft', 'exp', 'hold'}
# Quy tắc trình bày đã chốt: không ghi chú nội bộ, không chú thích thiếu dữ liệu trên trang.
BANNED = ['nội bộ', 'model fisc', 'đối chiếu', 'cần xác minh', 'thiếu dữ liệu', 'chưa xác minh']
REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'viz', 'dirs', 'channels', 'tickers', 'explain', 'src', 'sources']


def validate(d):
    errors = []
    if not DATE.match(d.get('as_of') or ''):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods, groups = d.get('modules') or [], d.get('groups') or []
    ids = [m.get('id') for m in mods]
    if len(set(ids)) != len(ids):
        errors.append('trùng id module')
    if not 5 <= len(mods) <= 10:
        errors.append(f'cần 5–10 module, có {len(mods)}')
    in_groups = [i for g in groups for i in g.get('modules', [])]
    if sorted(in_groups) != sorted(ids):
        errors.append('mọi module phải nằm đúng một nhóm')
    for a, mid in (d.get('legacy_keys') or {}).items():
        if mid not in ids:
            errors.append(f'link cũ {a} trỏ tới module không có: {mid}')
    tickers = set(d.get('tickers') or [])
    blocks = [m.get('block') for m in mods]
    if len(set(blocks)) != len(blocks):
        errors.append('trùng data-block-id')
    for m in mods:
        mid = m.get('id', '?')
        for k in REQUIRED:
            if not m.get(k):
                errors.append(f'{mid}: thiếu {k}')
        if not BLOCK.match(m.get('block') or ''):
            errors.append(f'{mid}: data-block-id phải dạng bds-cs-NN')
        if not (m.get('title') or '').endswith('?'):
            errors.append(f'{mid}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m.get('insight') or ''):
            errors.append(f'{mid}: nhận định phải có con số')
        if (m.get('viz') or {}).get('type') not in VIZ:
            errors.append(f'{mid}: loại chart không hỗ trợ')
        if not (m.get('viz') or {}).get('title'):
            errors.append(f'{mid}: chart thiếu tiêu đề')
        for b in m.get('badges', []):
            if b.get('k') not in BADGE_KINDS or not b.get('t'):
                errors.append(f'{mid}: badge không hợp lệ')
        for i in m.get('dirs', []):
            if i.get('dir') not in DIRS or not i.get('t'):
                errors.append(f'{mid}: chip tác động phải có phân khúc và hướng')
        for t in m.get('tickers', []):
            if t.get('t') not in tickers or t.get('k') not in KINDS:
                errors.append(f'{mid}: mã/loại tác động không hợp lệ: {t}')
        for key in ('src', 'sources'):
            for s in m.get(key, []):
                if not s.get('label') or (s.get('url') and not s['url'].startswith('https://')):
                    errors.append(f'{mid}: nguồn ({key}) phải có nhãn và https')
        if m.get('table'):
            t = m['table']
            if any(len(r) != len(t['head']) for r in t['rows']):
                errors.append(f'{mid}: bảng lệch cột')
        text = json.dumps(m, ensure_ascii=False).lower()
        for w in BANNED:
            if w in text:
                errors.append(f'{mid}: có chữ không được hiện trên trang: "{w}"')
    return errors


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data)
    if errors:
        print('\n'.join(errors))
        return 1
    text = PREFIX + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    OUT.write_bytes(text.encode('utf-8'))
    print(f'wrote {OUT.relative_to(ROOT)} · {len(data["modules"])} module')
    return 0


if __name__ == '__main__':
    sys.exit(main())
