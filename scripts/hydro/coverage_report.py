#!/usr/bin/env python3
"""Data Coverage Report của Hydropower Generation Monitor: đọc data/hydro/*.json, ghi data/hydro/COVERAGE.md.

Mỗi nhà máy một dòng cho mỗi tần suất có số: khoảng thời gian, số quan sát, số kỳ thiếu (tháng/quý/năm giữa kỳ đầu và kỳ cuối), có doanh thu/thủy văn/Qc không.
Chạy:  python scripts/hydro/coverage_report.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
H = ROOT / 'data' / 'hydro'
SKIP = {'plan'}


def month_index(k):
    return int(k[:4]) * 12 + int(k[5:7]) - 1


def missing(freq, keys):
    ks = sorted(keys)
    if len(ks) < 2:
        return 0
    if freq == 'month':
        return month_index(ks[-1]) - month_index(ks[0]) + 1 - len(ks)
    if freq == 'quarter':
        q = lambda k: int(k[:4]) * 4 + (int(k[5:7]) - 1) // 3
        return q(ks[-1]) - q(ks[0]) + 1 - len({q(k) for k in ks})
    if freq == 'year':
        return int(ks[-1][:4]) - int(ks[0][:4]) + 1 - len({k[:4] for k in ks})
    from datetime import date
    d0, d1 = date.fromisoformat(ks[0]), date.fromisoformat(ks[-1])
    return (d1 - d0).days + 1 - len(set(ks))


def main():
    rows = []
    for f in sorted(H.glob('*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        if 'generation' not in d:
            continue
        names = {p['plant_id']: p.get('name') or p.get('plant_name') for p in d['plants']}
        agg = {p['plant_id'] for p in d['plants'] if p.get('status') == 'aggregate' or p.get('aggregate_of')}
        hyd = {r['plant_id'] for r in (d.get('hydrology') if isinstance(d.get('hydrology'), list) else []) if any(r.get(k) is not None for k in ('upstream_level_m', 'inflow_m3s', 'rainfall_mm', 'total_discharge_m3s'))}
        rev = {r['plant_id'] for r in d.get('revenue', []) if r.get('revenue_vnd') is not None or r.get('revenue_bn') is not None}
        if isinstance(d.get('hydrology'), dict) and d['hydrology'].get('plant_id'):
            hyd.add(d['hydrology']['plant_id'])
        qc = {r['plant_id'] for r in d['generation'] if r.get('qc_gwh') is not None}
        grp = {}
        for r in d['generation']:
            if r.get('status') in SKIP or (r.get('generation_gwh') is None and r.get('commercial_generation_gwh') is None):
                continue
            grp.setdefault((r['plant_id'], r['frequency'], r.get('kind', '')), []).append(r['period_start'])
        for (pid, freq, kind), ks in sorted(grp.items()):
            rows.append((','.join(d.get('tickers', [])), names.get(pid, pid) + (' (tổng hợp)' if pid in agg else ''), f.stem, freq, kind, min(ks), max(ks), len(ks), missing(freq, ks),
                         'có' if pid in rev else '—', 'có' if pid in hyd else '—', 'có' if pid in qc else '—'))
    out = ['# Hydropower Generation Monitor — Data Coverage Report', '', f'Sinh tự động bởi scripts/hydro/coverage_report.py. Số kỳ thiếu = kỳ nằm giữa kỳ đầu và kỳ cuối nhưng nguồn không có số (không coi là 0).', '',
           '| Mã | Nhà máy | Nguồn (file) | Tần suất | Loại sản lượng | Từ | Đến | Số quan sát | Kỳ thiếu | Doanh thu | Thủy văn | Qc |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
    out += ['| ' + ' | '.join(str(x) for x in r) + ' |' for r in rows]
    (H / 'COVERAGE.md').write_text('\n'.join(out) + '\n', encoding='utf-8', newline='\n')
    print(len(rows), 'dòng')


if __name__ == '__main__':
    main()
