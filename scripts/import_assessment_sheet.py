#!/usr/bin/env python3
"""Nhập "Đánh giá ngành" từ Google Sheet analyst điền vào data/sector-assessment/<khóa>.json (30/11/2026).

Sheet: "Finsuccess-Ngành" (Google Sheet nội bộ, chia sẻ trong fisc.vn). ID chỉ ghi trong tác vụ định kỳ, không đặt trong repo.
Tác vụ hằng tuần đọc 3 tab bằng Google Sheets connector (get_values, giá trị hiển thị) rồi lưu thành một file JSON:
    {"overview": [[…], …], "theses": [[…], …], "catalysts": [[…], …]}   # mỗi mảng gồm cả dòng tiêu đề
và chạy:
    python scripts/import_assessment_sheet.py sheet.json            # ghi file ngành có thay đổi
    python scripts/import_assessment_sheet.py sheet.json --dry-run  # chỉ in ngành sẽ đổi

Cột (theo tiêu đề, không theo vị trí, để chèn thêm cột không làm hỏng):
  Tổng quan: Ngành | Mã ngành | Điểm (0–10) | Quan điểm | Kỳ đánh giá | Nhãn | Analyst phụ trách | Ngày cập nhật
  Luận điểm: Ngành | Thứ tự | Tiêu đề luận điểm | Nội dung | Tác động | Số liệu | Catalyst liên quan | Mốc kiểm chứng | Nguồn (tên) | Link nguồn | Ẩn | Người nhập
  Catalyst:  Ngành | Thứ tự | Sự kiện / catalyst | Mốc thời gian | Tác động | Trạng thái | Ghi chú | Nguồn (tên) | Link nguồn | Ẩn | Người nhập
Giữ nguyên `view` (bố cục, tiêu đề ô) của file đang có. Chỉ ghi khi nội dung đổi; khi đổi thì cấp `rev` mới.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data' / 'sector-assessment'
STANCE = {'tích cực': 'positive', 'trung lập': 'neutral', 'tiêu cực': 'negative'}
STATUS = {'sắp tới': 'upcoming', 'đang diễn ra': 'ongoing', 'đã xảy ra': 'done'}
LABEL = {'chính thức': 'official', 'minh họa': 'illustration', 'minh hoạ': 'illustration'}
BLANK_VIEW = {'mode': 'full', 'ratio': '1-2', 'showPeriod': True, 'leftTitle': 'Đánh giá ngành', 'rightTitle': 'Luận điểm chính',
              'catalystTitle': 'Catalyst quan trọng', 'showCatalysts': True}


def table(rows):
    """Mảng giá trị (dòng đầu là tiêu đề) → list dict theo tên cột."""
    if not rows:
        return []
    head = [str(h).strip() for h in rows[0]]
    out = []
    for r in rows[1:]:
        cells = [str(c).strip() if c is not None else '' for c in r] + [''] * (len(head) - len(r))
        if any(cells):
            out.append(dict(zip(head, cells)))
    return out


def col(row, *names):
    for n in names:
        if n in row:
            return row[n]
    return ''


def num(s):
    s = (s or '').strip().replace(',', '.')
    try:
        v = float(s) if s else None
    except ValueError:
        return None
    return int(v) if v is not None and v.is_integer() else v


def order(s):
    v = num(s)
    return v if v is not None else 1e9


def iso(s):
    """dd/mm/yyyy, yyyy-mm-dd → yyyy-mm-dd; khác thì giữ nguyên chữ."""
    s = (s or '').strip()
    m = re.fullmatch(r'(\d{1,2})/(\d{1,2})/(\d{4})', s)
    if m:
        return f'{int(m[3]):04d}-{int(m[2]):02d}-{int(m[1]):02d}'
    return s


def truthy(s):
    return str(s).strip().lower() in ('true', 'x', 'có', 'co', '1', 'ẩn')


def build(sheet):
    ov = table(sheet.get('overview'))
    names = {col(r, 'Ngành'): col(r, 'Mã ngành') for r in ov if col(r, 'Mã ngành')}
    keyof = lambda r: names.get(col(r, 'Ngành'), '')
    out = {}
    for r in ov:
        key = col(r, 'Mã ngành')
        if not re.fullmatch(r'[a-z][a-z0-9_-]{1,40}', key or ''):
            continue
        score = num(col(r, 'Điểm (0–10)', 'Điểm'))
        out[key] = {'score': score if score is None or 0 <= score <= 10 else None,
                    'stance': STANCE.get(col(r, 'Quan điểm').lower(), 'neutral'),
                    'period': col(r, 'Kỳ đánh giá'),
                    'status': LABEL.get(col(r, 'Nhãn').lower(), 'illustration'),
                    'updated': iso(col(r, 'Ngày cập nhật')),
                    'analyst': col(r, 'Analyst phụ trách'),
                    'theses': [], 'catalysts': []}
    for r in sorted(table(sheet.get('theses')), key=lambda r: order(col(r, 'Thứ tự'))):
        k = keyof(r)
        if k not in out or not (col(r, 'Tiêu đề luận điểm') or col(r, 'Nội dung')):
            continue
        out[k]['theses'].append({'title': col(r, 'Tiêu đề luận điểm'), 'text': col(r, 'Nội dung'),
                                 'sign': STANCE.get(col(r, 'Tác động').lower(), 'neutral'), 'data': col(r, 'Số liệu'),
                                 'source': col(r, 'Nguồn (tên)'), 'sourceUrl': col(r, 'Link nguồn'),
                                 'catalyst': col(r, 'Catalyst liên quan'), 'checkpoint': col(r, 'Mốc kiểm chứng'),
                                 'actionLabel': '', 'actionTarget': '', 'hidden': truthy(col(r, 'Ẩn'))})
    for r in sorted(table(sheet.get('catalysts')), key=lambda r: order(col(r, 'Thứ tự'))):
        k = keyof(r)
        if k not in out or not col(r, 'Sự kiện / catalyst'):
            continue
        out[k]['catalysts'].append({'title': col(r, 'Sự kiện / catalyst'), 'when': iso(col(r, 'Mốc thời gian')),
                                    'sign': STANCE.get(col(r, 'Tác động').lower(), 'neutral'),
                                    'status': STATUS.get(col(r, 'Trạng thái').lower(), 'upcoming'), 'note': col(r, 'Ghi chú'),
                                    'source': col(r, 'Nguồn (tên)'), 'sourceUrl': col(r, 'Link nguồn'),
                                    'actionLabel': '', 'actionTarget': '', 'hidden': truthy(col(r, 'Ẩn'))})
    return out


CONTENT = ('score', 'stance', 'period', 'status', 'theses', 'catalysts', 'analyst')


ITEM_DEFAULTS = {'title': '', 'text': '', 'sign': 'neutral', 'data': '', 'source': '', 'sourceUrl': '', 'catalyst': '', 'checkpoint': '',
                 'actionLabel': '', 'actionTarget': '', 'hidden': False, 'when': '', 'status': 'upcoming', 'note': ''}


def strip_ids(items, kind):
    keys = ('title', 'text', 'sign', 'data', 'source', 'sourceUrl', 'catalyst', 'checkpoint', 'actionLabel', 'actionTarget', 'hidden') if kind == 't'         else ('title', 'when', 'sign', 'status', 'note', 'source', 'sourceUrl', 'actionLabel', 'actionTarget', 'hidden')
    return [{k: (bool(t.get(k)) if k == 'hidden' else (t.get(k) if t.get(k) is not None else ITEM_DEFAULTS[k])) for k in keys} for t in items or []]


def merge(old, new, today):
    """Bản ghi mới cho file ngành; None nếu nội dung không đổi."""
    # Sheet không có cột nút "Xem chi tiết" và id: giữ của luận điểm/catalyst cũ cùng tiêu đề.
    for kind in ('theses', 'catalysts'):
        prev = {t.get('title'): t for t in old.get(kind) or []}
        for t in new.get(kind) or []:
            o = prev.get(t['title'])
            if o:
                for k in ('id', 'actionLabel', 'actionTarget'):
                    if not t.get(k) and o.get(k):
                        t[k] = o[k]
    cur = {k: old.get(k) for k in CONTENT}
    cur['theses'], cur['catalysts'] = strip_ids(old.get('theses'), 't'), strip_ids(old.get('catalysts'), 'c')
    nxt = {k: new.get(k) for k in CONTENT}
    nxt['theses'], nxt['catalysts'] = strip_ids(new.get('theses'), 't'), strip_ids(new.get('catalysts'), 'c')
    cur['period'], nxt['period'] = cur.get('period') or '', nxt.get('period') or ''
    if cur.get('analyst') is None and not nxt.get('analyst'):
        nxt['analyst'] = None
    if json.dumps(cur, sort_keys=True, ensure_ascii=False) == json.dumps(nxt, sort_keys=True, ensure_ascii=False):
        return None
    rec = dict(old)
    rec.update({k: v for k, v in nxt.items() if not (k == 'analyst' and v is None)})
    rec['theses'], rec['catalysts'] = new['theses'], new['catalysts']
    rec['schema'] = old.get('schema', 1)
    rec['scoreMax'] = old.get('scoreMax', 10)
    rec['view'] = old.get('view') or dict(BLANK_VIEW)
    rec['updated'] = new.get('updated') or today
    rec['rev'] = dt.datetime.now().strftime('%Y%m%dT%H%M') + '-sheet'
    rec['source'] = 'Google Sheet analyst'
    return rec


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    sheet = json.loads(Path(argv[0]).read_text(encoding='utf-8'))
    dry = '--dry-run' in argv
    today = dt.date.today().isoformat()
    changed = []
    for key, new in build(sheet).items():
        p = DIR / f'{key}.json'
        old = json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
        rec = merge(old, new, today)
        if rec is None:
            continue
        changed.append(f"{key} ({len(new['theses'])} luận điểm, {len(new['catalysts'])} catalyst)")
        if not dry:
            p.write_text(json.dumps(rec, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(('Sẽ đổi' if dry else 'Đã ghi') + f': {len(changed)} ngành' + (' — ' + '; '.join(changed) if changed else ''))
    return 0


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
