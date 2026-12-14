#!/usr/bin/env python
"""Ghép trường liên kết chart gốc (source_chart, transform_note) từ scripts/cycle_configs/<key>.py vào data/cycle/<key>.json|.js CÓ SẴN.

Không chạy lại builder: không tính lại số, không cần mạng/market.json, giữ nguyên rows/views/validation/built_at. Idempotent.
Dùng: python -X utf8 scripts/cycle_link_merge.py <key> [<key>...] [--check]   (--check: chỉ báo khác biệt, không ghi; thoát 1 nếu có khác biệt)
Cho cả drivers[].source_chart nếu config khai."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from sector_cycle_build import load_config  # noqa: E402

FIELDS = ('source_chart', 'transform_note')


def merge(key, root=ROOT, check=False):
    cfg = load_config(key)
    jp, jsp = root / 'data' / 'cycle' / f'{key}.json', root / 'data' / 'cycle' / f'{key}.js'
    out = json.loads(jp.read_text(encoding='utf-8'))
    spec = {i['id']: i for i in cfg.get('indicators', []) if i.get('id')}
    dspec = {d['id']: d for d in cfg.get('drivers', []) if d.get('id')}
    changed, assigned = 0, 0

    def apply(target, src):
        nonlocal changed, assigned
        for f in FIELDS:
            v = src.get(f)
            if v is None:
                if f in target:
                    del target[f]
                    changed += 1
            else:
                if target.get(f) != v:
                    target[f] = v
                    changed += 1
        assigned += 1 if src.get('source_chart') is not None else 0

    for ind in out.get('indicators', []):
        if ind.get('id') in spec:
            apply(ind, spec[ind['id']])
    for d in out.get('drivers', []):
        if d.get('id') in dspec:
            apply(d, dspec[d['id']])
    if changed and not check:
        js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
        jp.write_text(js, encoding='utf-8')
        jsp.write_text(f'window.SECTOR_CYCLE=window.SECTOR_CYCLE||{{}};window.SECTOR_CYCLE[{json.dumps(key)}]={js};\n', encoding='utf-8')
    return {'key': key, 'changed': changed, 'assigned': assigned}


def main(argv):
    check = '--check' in argv
    keys = [a for a in argv if not a.startswith('--')]
    if not keys:
        print(__doc__)
        return 2
    diff = False
    for k in keys:
        r = merge(k, check=check)
        print(f"{r['key']}: {r['assigned']} chỉ báo/driver có source_chart, {r['changed']} thay đổi{' (chỉ kiểm)' if check else ''}")
        diff = diff or bool(r['changed'])
    return 1 if (check and diff) else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
