#!/usr/bin/env python3
"""Build data/agri-policy.js (window.AGRI_POLICY) from data/agri/policy.json after validating it.

data/agri/policy.json là nguồn duy nhất của tab Chính sách ngành Nông nghiệp
(Bức tranh ngành › 07, Nong-nghiep/app/agri-policy.js). Thêm/sửa văn bản ở đó rồi chạy:
    PYTHONUTF8=1 python scripts/build_agri_policy.py          # kiểm + ghi
    PYTHONUTF8=1 python scripts/build_agri_policy.py --check  # chỉ kiểm (dùng trong test)
Build dừng khi module thiếu phần bắt buộc, nhóm/module lệch nhau, mã ngoài danh sách theo dõi
của trang, hình thiếu số, hoặc link nguồn hỏng.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'agri' / 'policy.json'
OUT = ROOT / 'data' / 'agri-policy.js'
PREFIX = 'window.AGRI_POLICY='

# 25 mã theo dõi ở Tài chính ngành của trang Nông nghiệp (data/agri-data.js › fin.companies).
TICKERS = {'NSC', 'SSC', 'TAR', 'LTG', 'VSF', 'SBT', 'QNS', 'LSS', 'SLS', 'GVR', 'PHR', 'DPR', 'TRC', 'HAG', 'HNG',
           'PAN', 'CAP', 'DBC', 'BAF', 'MML', 'VHC', 'ANV', 'FMC', 'MPC', 'PTB'}
STATUS = {'Draft', 'Issued', 'Effective', 'Expired', 'Superseded'}
DIRS = {'up', 'down', 'flat'}
KINDS = {'direct', 'indirect', 'potential'}
VIZ = {'windows', 'dumbbell', 'progress', 'step', 'pairs', 'milestones', 'hbars'}
MODULE_REQUIRED = ['block', 'short', 'title', 'insight', 'status', 'viz', 'impacts', 'channels', 'tickers', 'detail']
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^nn-cs-\d{2}$')


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_viz(key, v):
    e = []
    t = v.get('type')
    if t not in VIZ:
        return [f'{key}: loại hình lạ {t}']
    for k in ('title', 'source'):
        if not v.get(k):
            e.append(f'{key}: hình thiếu {k}')
    rows = v.get('rows') or v.get('steps') or []
    if not rows:
        e.append(f'{key}: hình không có dữ liệu')
    if t in ('hbars', 'progress'):
        e += [f'{key}: dòng thiếu số {r.get("label")}' for r in rows if not num(r.get('value'))]
    if t == 'pairs':
        e += [f'{key}: dòng thiếu số {r.get("label")}' for r in rows if not (num(r.get('a')) and num(r.get('b')))]
    if t == 'dumbbell':
        for r in rows:
            old = r.get('old') or []
            if len(old) != 2 or not all(num(x) for x in old) or not num(r.get('new')) or old[0] > old[1]:
                e.append(f'{key}: dòng trước/sau sai {r.get("label")}')
    if t == 'windows':
        for r in rows:
            if not (num(r.get('from')) and num(r.get('to')) and r['from'] <= r['to']):
                e.append(f'{key}: khoảng năm sai {r.get("label")}')
    if t == 'step':
        e += [f'{key}: bậc thiếu số' for s in v.get('steps', []) if not (num(s.get('from')) and num(s.get('to')) and num(s.get('v')))]
        e += [f'{key}: cặp thiếu số {p.get("label")}' for p in v.get('pairs', []) if not (num(p.get('a')) and num(p.get('b')))]
    if t == 'milestones':
        for r in rows:
            if not r.get('points') or not all(num(p.get('at')) for p in r['points']):
                e.append(f'{key}: mốc thiếu ngày {r.get("label")}')
    return e


def validate(data):
    errors = []
    if not DATE.match(data.get('as_of', '')):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = data.get('modules', {})
    groups = data.get('groups', [])
    if not 2 <= len(groups) <= 4:
        errors.append(f'cần 2–4 nhóm, đang có {len(groups)}')
    placed = [m for g in groups for m in g.get('modules', [])]
    if sorted(placed) != sorted(mods):
        errors.append(f'nhóm và module lệch nhau: {sorted(set(placed) ^ set(mods))}')
    if len(placed) != len(set(placed)):
        errors.append('một module nằm ở hai nhóm')
    if not 5 <= len(mods) <= 10:
        errors.append(f'cần 5–10 module, đang có {len(mods)}')
    for g in groups:
        if not 2 <= len(g.get('modules', [])) <= 4:
            errors.append(f'nhóm {g.get("id")}: cần 2–4 module')
    blocks = []
    for key, m in mods.items():
        for k in MODULE_REQUIRED:
            if k not in m or (m[k] in ('', None, {}) and k != 'tickers'):
                errors.append(f'module {key}: thiếu {k}')
        blocks.append(m.get('block'))
        if not BLOCK.match(str(m.get('block', ''))):
            errors.append(f'module {key}: data-block-id phải dạng nn-cs-NN')
        if not str(m.get('title', '')).endswith('?'):
            errors.append(f'module {key}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m.get('insight', '')):
            errors.append(f'module {key}: nhận định phải có con số')
        if m.get('status') not in STATUS:
            errors.append(f'module {key}: trạng thái lạ {m.get("status")}')
        for i in m.get('impacts', []):
            if i.get('dir') not in DIRS or not i.get('seg'):
                errors.append(f'module {key}: chip tác động sai {i}')
        for c in m.get('tickers', []):
            if c.get('t') not in TICKERS:
                errors.append(f'module {key}: mã ngoài danh sách theo dõi {c.get("t")}')
            if c.get('k') not in KINDS:
                errors.append(f'module {key}: loại tác động lạ {c.get("k")}')
        errors += check_viz(key, m.get('viz', {}))
        d = m.get('detail', {})
        if not d.get('quick') or not d.get('legal'):
            errors.append(f'module {key}: phần Giải thích & căn cứ thiếu')
        if not d.get('sources'):
            errors.append(f'module {key}: không có nguồn')
        for s in d.get('sources', []):
            if not str(s.get('url', '')).startswith(('http://', 'https://')):
                errors.append(f'module {key}: link nguồn hỏng {s}')
        text = json.dumps(m, ensure_ascii=False)
        for bad in ('cần xác minh', 'thiếu dữ liệu', 'nội bộ', 'model FISC', 'đối chiếu'):
            if bad in text:
                errors.append(f'module {key}: chữ không được hiện trên trang "{bad}"')
    if len(blocks) != len(set(blocks)):
        errors.append('trùng data-block-id')
    return errors


def payload(data):
    return PREFIX + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'


def main(argv):
    data = json.loads(SRC.read_text(encoding='utf-8'))
    errors = validate(data)
    if errors:
        print('\n'.join(errors))
        sys.exit(f'{len(errors)} lỗi trong {SRC.relative_to(ROOT)}; không ghi {OUT.name}')
    text = payload(data)
    if '--check' in argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != text:
            sys.exit(f'{OUT.relative_to(ROOT)} chưa khớp {SRC.relative_to(ROOT)}: chạy scripts/build_agri_policy.py')
        print('ok')
        return
    OUT.write_bytes(text.encode('utf-8'))  # LF cả trên Windows để ?v= khớp bản trên web
    print(f'{len(data["modules"])} module, {len(data["groups"])} nhóm → {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main(sys.argv[1:])
