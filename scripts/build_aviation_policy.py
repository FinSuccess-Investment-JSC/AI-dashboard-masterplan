#!/usr/bin/env python3
"""Build data/aviation-policy.js (window.AVIATION_POLICY) từ data/aviation/policy.json sau khi kiểm.

data/aviation/policy.json là nguồn duy nhất của Hàng không › Bức tranh ngành › Chính sách (Hang-khong/app/aviation-policy.js).
Thêm/sửa văn bản ở đó rồi chạy:  PYTHONUTF8=1 python scripts/build_aviation_policy.py
Build từ chối ghi khi thiếu trường, nhóm và module lệch nhau, mã ngoài danh sách theo dõi, link nguồn hỏng, hoặc chart thiếu dữ liệu.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'aviation' / 'policy.json'
OUT = ROOT / 'data' / 'aviation-policy.js'

TICKERS = {"HVN", "VJC", "ACV", "SCS", "NCT", "SAS", "SGN", "AST"}  # 8 mã theo dõi của trang Hàng không
DIRS = {'up', 'down', 'flat'}
KINDS = {'dumbbell', 'hbar', 'regime', 'bars', 'steps', 'share100'}
REQUIRED = ['id', 'block', 'short', 'title', 'insight', 'viz', 'impacts', 'channels', 'tickers', 'explain', 'sources']
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^hk-cs-\d{2}$')


def validate(data):
    errors = []
    if not DATE.match(data.get('as_of', '')):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = {m.get('id'): m for m in data.get('modules', [])}
    placed = [i for g in data.get('groups', []) for i in g.get('modules', [])]
    if sorted(placed) != sorted(mods):
        errors.append(f'nhóm và module lệch nhau: {sorted(set(placed) ^ set(mods))}')
    if not 2 <= len(data.get('groups', [])) <= 4:
        errors.append('cần 2–4 nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append('cần 5–10 module')
    blocks = set()
    for key, m in mods.items():
        for k in REQUIRED:
            if k not in m:
                errors.append(f'module {key}: thiếu {k}')
        b = m.get('block', '')
        if not BLOCK.match(b):
            errors.append(f'module {key}: block "{b}" phải dạng hk-cs-NN')
        if b in blocks:
            errors.append(f'module {key}: trùng block {b}')
        blocks.add(b)
        if not re.search(r'\d', m.get('insight', '')):
            errors.append(f'module {key}: insight phải có con số')
        if not str(m.get('title', '')).rstrip().endswith('?'):
            errors.append(f'module {key}: tiêu đề phải là câu hỏi')
        for t in m.get('tickers', []):
            if t.get('t') not in TICKERS:
                errors.append(f'module {key}: mã ngoài danh sách theo dõi {t}')
        for i in m.get('impacts', []):
            if i.get('dir') not in DIRS:
                errors.append(f'module {key}: hướng tác động lạ {i.get("dir")}')
        for s in m.get('sources', []):
            if not str(s.get('url', '')).startswith(('http://', 'https://')):
                errors.append(f'module {key}: link nguồn hỏng')
        if not m.get('viz'):
            errors.append(f'module {key}: thiếu chart')
        for v in m.get('viz', []):
            if v.get('kind') not in KINDS:
                errors.append(f'module {key}: loại chart lạ {v.get("kind")}')
            if not v.get('source'):
                errors.append(f'module {key}: chart "{v.get("title")}" thiếu Nguồn')
            n = len(v.get('categories', []))
            for s in v.get('series', []):
                if len(s.get('values', [])) != n:
                    errors.append(f'module {key}: chuỗi "{s.get("name")}" lệch số cột')
    return errors


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data)
    if errors:
        print('\n'.join(errors))
        sys.exit(f'{len(errors)} lỗi trong {SRC.relative_to(ROOT)}; không ghi {OUT.name}')
    out = {k: v for k, v in data.items() if k != 'note'}
    OUT.write_bytes(('window.AVIATION_POLICY=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))  # LF cả trên Windows
    print(f'{len(data["modules"])} module → {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
