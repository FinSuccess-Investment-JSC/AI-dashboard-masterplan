#!/usr/bin/env python3
"""Build data/pharma-policy.js (window.PHARMA_POLICY) from data/pharma/policy.json after validating it.

data/pharma/policy.json là nguồn duy nhất của Bức tranh ngành › 05 Chính sách trang Dược & y tế
(Duoc/app/pharma-policy.js). Thêm/sửa văn bản ở đó rồi chạy:
    PYTHONUTF8=1 python scripts/build_pharma_policy.py
Build từ chối ghi khi: thiếu trường của module, nhóm và module lệch nhau, mã ngoài danh sách theo dõi,
link nguồn hỏng, hoặc một số trên chart tĩnh không có trong đoạn trích evidence (trừ dòng ghi calc = tự tính).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'pharma' / 'policy.json'
OUT = ROOT / 'data' / 'pharma-policy.js'

# 8 mã theo dõi của trang Dược (data/pharma-financials.json).
TICKERS = {'DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN', 'FRT', 'TNH'}
DIRS = {'up', 'down', 'flat'}
CHART_TYPES = {'timeline', 'incentive', 'tender_groups', 'packages', 'bars', 'dumbbell'}
MODULE_REQUIRED = ['block', 'short', 'title', 'chart', 'impacts', 'channels', 'tickers', 'detail', 'src_line', 'sources']
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^duoc-cs-\d{2}$')


def digits(text):
    return re.sub(r'[.,\s]', '', str(text))


def num_tokens(v):
    """Các cách viết một số trên trang: 142985, 910,984 → 910984, 2.399 → 2399."""
    if isinstance(v, float) and not v.is_integer():
        return {digits(f'{v:.3f}'.rstrip('0')), digits(str(v))}
    return {str(int(v))}


def validate(data):
    errors = []
    as_of = data.get('as_of', '')
    if not DATE.match(as_of):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = data.get('modules', {})
    placed = [m for g in data.get('groups', []) for m in g.get('modules', [])]
    if sorted(placed) != sorted(mods):
        errors.append(f'nhóm và module lệch nhau: {sorted(set(placed) ^ set(mods))}')
    if not 2 <= len(data.get('groups', [])) <= 4:
        errors.append('cần 2–4 nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append('cần 5–10 module')
    gids = {g['id'] for g in data.get('groups', [])}
    ev = {e['id']: e for e in data.get('evidence', [])}
    if len(ev) != len(data.get('evidence', [])):
        errors.append('evidence trùng id')
    for e in ev.values():
        if not str(e.get('url', '')).startswith(('http://', 'https://')):
            errors.append(f'evidence {e["id"]}: link hỏng')
        if not e.get('quote'):
            errors.append(f'evidence {e["id"]}: thiếu quote')
        if not DATE.match(e.get('opened_at', '')):
            errors.append(f'evidence {e["id"]}: opened_at sai')
    blocks = set()
    for key, m in mods.items():
        for k in MODULE_REQUIRED:
            if k not in m:
                errors.append(f'module {key}: thiếu {k}')
        b = m.get('block', '')
        if not BLOCK.match(b):
            errors.append(f'module {key}: block "{b}" phải dạng duoc-cs-NN')
        if b in blocks:
            errors.append(f'module {key}: trùng block {b}')
        blocks.add(b)
        if not m.get('insight') and m.get('chart', {}).get('type') not in ('incentive', 'tender_groups'):
            errors.append(f'module {key}: thiếu insight (chỉ chart tự tính mới được để trống)')
        if m.get('insight') and not re.search(r'\d', m['insight']):
            errors.append(f'module {key}: insight phải có con số')
        if not str(m.get('title', '')).rstrip().endswith('?'):
            errors.append(f'module {key}: tiêu đề phải là câu hỏi')
        for t in m.get('tickers', []):
            if t not in TICKERS:
                errors.append(f'module {key}: mã ngoài danh sách theo dõi {t}')
        for i in m.get('impacts', []):
            if i.get('dir') not in DIRS:
                errors.append(f'module {key}: hướng tác động lạ {i.get("dir")}')
        for s in m.get('sources', []):
            if not str(s.get('url', '')).startswith(('http://', 'https://')):
                errors.append(f'module {key}: link nguồn hỏng')
        c = m.get('chart', {})
        if c.get('type') not in CHART_TYPES:
            errors.append(f'module {key}: loại chart lạ {c.get("type")}')
        if c.get('type') == 'timeline':
            for it in c.get('items', []):
                if not DATE.match(it.get('date', '')):
                    errors.append(f'module {key}: ngày mốc sai {it.get("date")}')
                if it.get('grp') not in gids:
                    errors.append(f'module {key}: nhóm mốc lạ {it.get("grp")}')
                if it.get('ev') not in ev:
                    errors.append(f'module {key}: mốc {it.get("date")} thiếu evidence')
                elif digits(it['date'][8:10] + it['date'][5:7]) not in digits(ev[it['ev']]['quote']) and it['date'][:4] not in ev[it['ev']]['quote'] and str(int(it['date'][8:10])) not in ev[it['ev']]['quote']:
                    errors.append(f'module {key}: ngày {it["date"]} không thấy trong evidence {it["ev"]}')
        if c.get('type') == 'incentive':
            q = digits(ev.get(c.get('ev'), {}).get('quote', ''))
            for k in ('capital', 'disburse'):
                if str(c.get(k)) not in q:
                    errors.append(f'module {key}: ngưỡng {k} {c.get(k)} không có trong evidence')
        for r in c.get('rows', []):
            if r.get('calc'):
                continue
            q = digits(ev.get(r.get('ev'), {}).get('quote', ''))
            if not q:
                errors.append(f'module {key}: dòng {r.get("label")} thiếu evidence')
                continue
            vals = [r[k] for k in ('value', 'before', 'after') if isinstance(r.get(k), (int, float))]
            for v in vals:
                if v and not any(t in q for t in num_tokens(v)) and not (v % 1000 == 0 and str(int(v // 1000)) in q):
                    errors.append(f'module {key}: số {v} ({r.get("label")}) không có trong evidence {r.get("ev")}')
    return errors


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data)
    if errors:
        print('\n'.join(errors))
        sys.exit(f'{len(errors)} lỗi trong {SRC.relative_to(ROOT)}; không ghi {OUT.name}')
    out = dict(data)
    out.pop('about', None)
    OUT.write_bytes(('window.PHARMA_POLICY=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))  # LF cả trên Windows
    print(f'{len(data["modules"])} module, {len(data["evidence"])} đoạn trích → {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
