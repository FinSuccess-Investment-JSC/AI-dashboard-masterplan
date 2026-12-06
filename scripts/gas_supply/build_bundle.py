#!/usr/bin/env python3
"""Gộp data/gas-supply/*.json (mỗi file = một dataset chuẩn hoá) thành data/gas-tracker.js cho tab "Nguồn cung khí" (Dien/).

Chỉ đọc các file JSON nằm trực tiếp trong data/gas-supply/ (không đọc registry/, raw/, reports/ — đó là backend).
File có khoá "observations" là dataset quan sát; asset_master.json là danh mục tài sản.
Kết quả: window.GAS_TRACKER = {<dataset>: {...}, asset_master: [...], _meta: {...}}.
Không tạo dữ liệu: dataset trống hoặc thiếu thì UI tự ẩn chart.

    python scripts/gas_supply/build_bundle.py
"""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'data' / 'gas-supply'
OUT = ROOT / 'data' / 'gas-tracker.js'
SKIP = {'source_registry', 'source-registry'}


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def obs_end(o):
    return o.get('period_end') or o.get('observation_date') or ''


def main():
    bundle, meta = {}, {}
    for path in sorted(SRC.glob('*.json')):
        name = path.stem
        if name in SKIP:
            continue
        d = load(path)
        if name in ('asset_master', 'assets'):
            bundle['asset_master'] = d.get('assets', d) if isinstance(d, dict) else d
            meta['asset_master'] = {'count': len(bundle['asset_master'])}
            continue
        obs = d if isinstance(d, list) else d.get('observations')
        if not isinstance(obs, list):
            continue
        if not isinstance(d, dict):
            d = {'dataset': name, 'observations': obs}
        bundle[name] = d
        ends = sorted(e for e in (obs_end(o) for o in obs) if e)
        meta[name] = {'count': len(obs), 'first': ends[0] if ends else None, 'last': ends[-1] if ends else None,
                      'generated_at': d.get('generated_at')}
    bundle['_meta'] = {'built_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'datasets': meta}
    OUT.write_text('window.GAS_TRACKER=' + json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(meta)} dataset, {sum(m["count"] for m in meta.values())} dòng')
    return 0


if __name__ == '__main__':
    sys.exit(main())
