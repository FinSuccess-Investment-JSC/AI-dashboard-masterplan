#!/usr/bin/env python3
"""Build data/xd-policy.js (window.XD_POLICY) from data/construction/policy.json after validating it.

data/construction/policy.json là nguồn duy nhất cho Xây dựng › Chính sách (Xay-dung/app/xd-policy.js): 3 nhóm theo chuỗi giá trị,
mỗi module = câu hỏi + nhận định có số + một hoặc hai chart. Chart có trường "derive" lấy số từ data/construction-public-data.json
(vốn NSNN thực hiện, Cục Thống kê); các chỗ {v26} {g26}... trong nhận định được thay bằng số tính ra.
Thêm văn bản / số mới: sửa JSON rồi chạy
    PYTHONUTF8=1 python scripts/build_construction_policy.py
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'construction' / 'policy.json'
PUB = ROOT / 'data' / 'construction-public-data.json'
OUT = ROOT / 'data' / 'xd-policy.js'
PREFIX = 'window.XD_POLICY='

DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^xd-cs-\d{2}$')
DIRS = {'up', 'down', 'flat'}
KINDS = {'direct', 'indirect', 'potential'}
VIZ = {'steps', 'bars', 'hbars', 'gantt', 'timeline'}
TICKERS = {'CTD', 'HBC', 'VCG', 'FCN', 'DPG', 'C4G', 'LCG', 'HHV', 'CII', 'HUT', 'HT1', 'BCC', 'VLB', 'KSB', 'DHA', 'PLC', 'VGC', 'HPG'}
BADGES = {'Dự thảo', 'Có hiệu lực', 'Sắp hiệu lực', 'Sắp hết hạn', 'Đang tạm hoãn'}
CHANNELS = {'Doanh thu', 'Chi phí', 'Biên', 'Vốn đầu tư', 'Sản lượng', 'Dòng tiền'}
# Quy tắc trình bày đã chốt: không ghi chú nội bộ, không chú thích thiếu dữ liệu trên trang.
BANNED = ['nội bộ', 'model fisc', 'đối chiếu', 'cần xác minh', 'thiếu dữ liệu', 'chưa xác minh']
MODULE_REQUIRED = ['id', 'group', 'block', 'short', 'title', 'insight', 'viz', 'impacts', 'channels', 'tickers', 'explain', 'legal', 'sources']


def _series(key):
    d = json.loads(PUB.read_text(encoding='utf-8'))['blocks']['macro']['series'][key]
    return {r['date']: r['value'] for r in d['records']}


def vi(v, d=1):
    return f'{v:,.{d}f}'.replace(',', '#').replace('.', ',').replace('#', '.')


def derive(data):
    """Bản đã tính: số từ NSO thay vào chart (derive) và nhận định; không sửa file nguồn."""
    out = json.loads(json.dumps(data))
    inv, yoy = _series('pub_inv'), _series('pub_inv_yoy')
    y26 = int(data['as_of'][:4])
    last_m = max(int(k[5:7]) for k in inv if k.startswith(str(y26)))
    t10 = {y: sum(v for k, v in inv.items() if k.startswith(str(y)) and int(k[5:7]) <= last_m) / 1000 for y in range(y26 - 4, y26 + 1)}
    nq_days = (date.fromisoformat('2027-02-28') - date.fromisoformat(data['as_of'])).days
    stats = {
        'v26': vi(t10[y26]), 'x22': vi(t10[y26] / t10[y26 - 4]), 'g26': vi((t10[y26] / t10[y26 - 1] - 1) * 100),
        'y02': vi(yoy[f'{y26}-02-01']), 'y10': vi(yoy[f'{y26}-{last_m:02d}-01']), 'm10': vi(inv[f'{y26}-{last_m:02d}-01'] / 1000),
        'nq_days': str(nq_days),
    }
    for m in out['modules']:
        for key in ('viz', 'viz2'):
            v = m.get(key)
            if not v or 'derive' not in v:
                continue
            if v['derive'] == 'pub_inv_10t':
                v['x'] = [f'T1–T{last_m}/{y}' for y in t10]
                v['series'][0]['values'] = [round(t10[y], 1) for y in t10]
            elif v['derive'] == 'pub_inv_yoy':
                ms = [k for k in sorted(yoy) if k.startswith(str(y26)) and int(k[5:7]) >= 2]
                v['x'] = [f'T{int(k[5:7])}' for k in ms]
                v['series'][0]['values'] = [round(yoy[k], 1) for k in ms]
            del v['derive']
        for k, val in stats.items():
            m['insight'] = m['insight'].replace('{' + k + '}', val)
    return out



def _viz_errors(mid, v, n_src):
    errors = []
    t = v.get('type')
    if t not in VIZ:
        return [f'{mid}: loại chart không hỗ trợ: {t}']
    if not v.get('title'):
        errors.append(f'{mid}: chart thiếu tiêu đề')
    src = v.get('src') or []
    if not src or any(not isinstance(i, int) or i < 0 or i >= n_src for i in src):
        errors.append(f'{mid}: chart phải chỉ tới nguồn có trong sources')
    if t in ('steps', 'bars') and 'derive' not in v:
        x = v.get('x') or []
        if not x or not v.get('series'):
            errors.append(f'{mid}: chart thiếu trục x hoặc chuỗi')
        for s in v.get('series', []):
            vals = s.get('values') or []
            if len(vals) != len(x):
                errors.append(f'{mid}: chuỗi "{s.get("name")}" có {len(vals)} giá trị, trục x có {len(x)}')
            if any(not isinstance(a, (int, float)) for a in vals):
                errors.append(f'{mid}: chuỗi "{s.get("name")}" có giá trị không phải số')
            if 'low' in s and (len(s['low']) != len(x) or any(lo is not None and lo > hi for lo, hi in zip(s['low'], vals))):
                errors.append(f'{mid}: dải thấp–cao không hợp lệ')
    if t == 'hbars':
        if not v.get('rows') or any(not isinstance(r.get('value'), (int, float)) for r in v['rows']):
            errors.append(f'{mid}: thanh ngang thiếu giá trị số')
    if t == 'gantt':
        for r in v.get('rows', []):
            if not DATE.match(r.get('start') or '') or (r.get('end') is not None and not DATE.match(r['end'])):
                errors.append(f'{mid}: mốc gantt phải dạng YYYY-MM-DD')
            elif r.get('end') and r['end'] < r['start']:
                errors.append(f'{mid}: "{r.get("label")}" kết thúc trước khi bắt đầu')
    if t == 'timeline':
        pts = v.get('points') or []
        if any(not DATE.match(p.get('date') or '') for p in pts):
            errors.append(f'{mid}: mốc timeline phải dạng YYYY-MM-DD')
        if [p['date'] for p in pts] != sorted(p['date'] for p in pts):
            errors.append(f'{mid}: mốc timeline phải theo thứ tự thời gian')
    return errors


def validate(data):
    errors = []
    as_of = data.get('as_of', '')
    if not DATE.match(as_of):
        errors.append('as_of phải dạng YYYY-MM-DD')
    mods = data.get('modules', [])
    ids = [m.get('id') for m in mods]
    if len(ids) != len(set(ids)):
        errors.append('trùng id module')
    if not 5 <= len(mods) <= 10:
        errors.append('tổng số module phải 5–10')
    blocks = [m.get('block') for m in mods]
    if len(blocks) != len(set(blocks)):
        errors.append('trùng data-block-id')
    groups = data.get('groups', [])
    if not 2 <= len(groups) <= 4:
        errors.append('số nhóm phải 2–4')
    listed = []
    for g in groups:
        if not 2 <= len(g.get('modules', [])) <= 4:
            errors.append(f'nhóm {g.get("id")}: mỗi nhóm 2–4 module')
        for mid in g.get('modules', []):
            if mid not in ids:
                errors.append(f'nhóm {g.get("id")}: module {mid} không tồn tại')
            listed.append(mid)
    if sorted(listed) != sorted(ids):
        errors.append('mỗi module phải thuộc đúng một nhóm')
    gid = {g['id'] for g in groups}
    for a, mid in (data.get('aliases') or {}).items():
        if mid not in ids:
            errors.append(f'link cũ {a} trỏ tới module không có: {mid}')
    for m in mods:
        mid = m.get('id', '?')
        for k in MODULE_REQUIRED:
            if not m.get(k):
                errors.append(f'{mid}: thiếu {k}')
        if m.get('group') not in gid:
            errors.append(f'{mid}: nhóm không tồn tại')
        if not BLOCK.match(m.get('block') or ''):
            errors.append(f'{mid}: data-block-id phải dạng xd-cs-NN')
        if not (m.get('title') or '').endswith('?'):
            errors.append(f'{mid}: tiêu đề phải là câu hỏi')
        if not re.search(r'\d', m.get('insight') or ''):
            errors.append(f'{mid}: nhận định phải có con số')
        if m.get('badge') and m['badge'] not in BADGES:
            errors.append(f'{mid}: badge không hợp lệ')
        for i in m.get('impacts', []):
            if i.get('dir') not in DIRS or not i.get('seg'):
                errors.append(f'{mid}: chip tác động phải có phân khúc và hướng up/down/flat')
        for c in m.get('channels', []):
            if c not in CHANNELS:
                errors.append(f'{mid}: kênh tài chính lạ: {c}')
        for t in m.get('tickers', []):
            if t.get('t') not in TICKERS or t.get('k') not in KINDS:
                errors.append(f'{mid}: mã/loại tác động không hợp lệ: {t}')
        srcs = m.get('sources', [])
        for s in srcs:
            if s.get('url') and not s['url'].startswith('https://'):
                errors.append(f'{mid}: nguồn phải https')
            if not DATE.match(s.get('date') or '') or s['date'] > as_of:
                errors.append(f'{mid}: ngày mở nguồn không hợp lệ: {s.get("label")}')
        for key in ('viz', 'viz2'):
            if m.get(key):
                errors.extend(_viz_errors(mid, m[key], len(srcs)))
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
    built = derive(data)
    left = [m['id'] for m in built['modules'] if re.search(r'\{[a-z_0-9]+\}', m['insight'])]
    if left:
        print('còn chỗ {…} chưa thay số trong nhận định:', left)
        return 1
    text = PREFIX + json.dumps(built, ensure_ascii=False, separators=(',', ':')) + ';\n'
    OUT.write_bytes(text.encode('utf-8'))
    print(f'wrote {OUT.relative_to(ROOT)} · {len(built["modules"])} module')
    return 0


if __name__ == '__main__':
    sys.exit(main())
