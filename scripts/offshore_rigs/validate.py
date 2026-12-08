#!/usr/bin/env python3
"""Kiểm tra chất lượng. Không tự sửa số; chỉ gắn/nâng quality_flag và ghi vấn đề.

reconcile(): với mỗi (tháng, loại giàn) Westwood, đối chiếu
    committed / (committed + marketed available)               ≈ marketed committed utilisation công bố
    committed / (committed + marketed available + cold-stacked) ≈ total utilisation công bố
  Utilisation công bố làm tròn số nguyên → dung sai 1,0 điểm %. Khớp cả hai → các chỉ tiêu trạng thái của kỳ đó
  chuyển DEFINITION_UNCLEAR → VERIFIED (định nghĩa suy ra từ số, ghi trong source_definition). Lệch → NEEDS_REVIEW.
check(): miền giá trị, quan hệ phạm vi, trùng khóa, đơn vị, kỳ thiếu, thay đổi định nghĩa, biến động bất thường.
"""
from __future__ import annotations

import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA_STATUS, FREQUENCY, QUALITY, RIG_TYPE, SCHEMA, obs_key  # noqa: E402

TOL = 1.0
STATUS_METRICS = {'committed_rigs', 'committed_rigs_monthly_average', 'marketed_available_rigs', 'cold_stacked_rigs', 'marketed_committed_utilisation', 'total_fleet_utilisation'}
COUNT_METRICS = {'committed_rigs', 'committed_rigs_monthly_average', 'marketed_available_rigs', 'cold_stacked_rigs', 'marketed_fleet', 'total_fleet', 'rig_count',
                 'new_contracts', 'new_contract_days', 'total_rigs', 'marketed_rigs', 'contracted_rigs', 'offshore_rig_count'}
PCT_LEVEL = {'marketed_committed_utilisation', 'total_fleet_utilisation', 'marketed_utilisation', 'available_rig_ratio', 'cold_stacked_ratio'}


def reconcile(rows: list[dict]) -> list[dict]:
    g = defaultdict(dict)
    for o in rows:
        if o['frequency'] == 'MONTHLY' and o['metric'] in STATUS_METRICS and o['data_status'] == 'REPORTED':
            g[(o['source_provider'], o['period_date'], o['rig_type'], o['region'])][o['metric']] = o
    results = []
    for (prov, period, rt, region), m in sorted(g.items()):
        c, a, cs = (m.get(k) for k in ('committed_rigs', 'marketed_available_rigs', 'cold_stacked_rigs'))
        basis = 'committed_rigs'
        if c is None and m.get('committed_rigs_monthly_average'):
            c, basis = m['committed_rigs_monthly_average'], 'committed_rigs_monthly_average'   # kỳ Westwood ghi "averaged"
        mu, tu = m.get('marketed_committed_utilisation'), m.get('total_fleet_utilisation')
        res = {'period': period, 'rig_type': rt, 'provider': prov, 'basis': basis}
        ok_m = ok_t = None
        if c and a and mu:
            calc = 100 * c['value'] / (c['value'] + a['value'])
            res['marketed_calc'], res['marketed_reported'] = round(calc, 2), mu['value']
            ok_m = abs(calc - mu['value']) <= TOL
        if c and a and cs and tu:
            calc = 100 * c['value'] / (c['value'] + a['value'] + cs['value'])
            res['total_calc'], res['total_reported'] = round(calc, 2), tu['value']
            ok_t = abs(calc - tu['value']) <= TOL
        res['ok_marketed'], res['ok_total'] = ok_m, ok_t
        if ok_m and ok_t:
            for o in m.values():
                if o['quality_flag'] == 'DEFINITION_UNCLEAR':
                    o['quality_flag'] = 'VERIFIED'
                    o['source_definition'] = (o['source_definition'] or '') + ' Đối chiếu số kỳ này khớp (±1 điểm %).'
        elif ok_m is False or ok_t is False:
            for o in m.values():
                o['quality_flag'] = 'NEEDS_REVIEW'
            # kỳ có committed "averaged": utilisation tính trên bình quân, không đối chiếu được với số tại thời điểm
        results.append(res)
    return results


def _expected_months(first: str, last: str) -> list[str]:
    y, m = int(first[:4]), int(first[5:7])
    out = []
    while f'{y}-{m:02d}' <= last[:7]:
        out.append(f'{y}-{m:02d}')
        y, m = (y + (m == 12), m % 12 + 1)
    return out


def coverage_of(rows: list[dict], freq: str) -> dict:
    periods = sorted({o['period_date'] for o in rows if o['period_date']})
    if not periods:
        return {'first': None, 'last': None, 'expected': 0, 'have': 0, 'missing': [], 'coverage_pct': None}
    if freq == 'MONTHLY':
        exp = _expected_months(periods[0], periods[-1])
        have = sorted({p[:7] for p in periods})
    elif freq == 'WEEKLY':
        d0, d1 = date.fromisoformat(periods[0]), date.fromisoformat(periods[-1])
        exp = [(d0 + timedelta(days=7 * i)).isoformat() for i in range((d1 - d0).days // 7 + 1)]
        have = periods
    else:
        return {'first': periods[0], 'last': periods[-1], 'expected': None, 'have': len(periods), 'missing': [], 'coverage_pct': None}
    miss = sorted(set(exp) - set(have))
    return {'first': periods[0], 'last': periods[-1], 'expected': len(exp), 'have': len(set(have) & set(exp)), 'missing': miss,
            'coverage_pct': round(100 * len(set(have) & set(exp)) / len(exp), 1) if exp else None}


def check(rows: list[dict]) -> dict:
    issues = []

    def add(level, code, msg, o=None):
        issues.append({'level': level, 'code': code, 'message': msg, **({'key': list(obs_key(o)), 'url': o['source_url']} if o else {})})

    for o in rows:
        if set(o) != set(SCHEMA):
            add('error', 'schema', f'trường không khớp schema: {set(o) ^ set(SCHEMA)}', o)
            continue
        if o['frequency'] not in FREQUENCY or o['rig_type'] not in RIG_TYPE or o['data_status'] not in DATA_STATUS or o['quality_flag'] not in QUALITY:
            add('error', 'enum', f"giá trị enum lạ: {o['frequency']}/{o['rig_type']}/{o['data_status']}/{o['quality_flag']}", o)
        v = o['value']
        if v is None and o['data_status'] != 'MISSING':
            add('error', 'null', 'value rỗng nhưng không đánh dấu MISSING', o)
            continue
        if not isinstance(v, (int, float)):
            add('error', 'type', f'value không phải số: {v!r}', o)
            continue
        if o['metric'] in PCT_LEVEL and not (0 <= v <= 100):
            add('error', 'range', f'{o["metric"]} ngoài 0–100%: {v}', o)
        if o['metric'] in COUNT_METRICS and v < 0:
            add('error', 'negative', f'{o["metric"]} âm: {v}', o)
        if o['data_status'] == 'REPORTED' and not (o['source_url'] and o['source_excerpt']):
            add('error', 'provenance', 'số công bố thiếu link hoặc đoạn trích gốc', o)
    # trùng khóa
    for k, n in Counter(obs_key(o) for o in rows).items():
        if n > 1:
            issues.append({'level': 'error', 'code': 'duplicate', 'message': f'trùng {n} lần', 'key': list(k)})
    # đơn vị nhất quán theo chỉ tiêu
    units = defaultdict(set)
    for o in rows:
        units[o['metric']].add(o['unit'])
    for m, u in units.items():
        if len(u) > 1:
            issues.append({'level': 'error', 'code': 'unit', 'message': f'{m} có nhiều đơn vị: {sorted(map(str, u))}'})
    # quan hệ phạm vi (cùng nguồn, kỳ, loại giàn)
    g = defaultdict(dict)
    for o in rows:
        if o['frequency'] == 'MONTHLY':
            g[(o['source_provider'], o['period_date'], o['rig_type'], o['region'])][o['metric']] = o['value']
    for k, m in g.items():
        if 'committed_rigs' in m and 'marketed_fleet' in m and m['committed_rigs'] > m['marketed_fleet']:
            issues.append({'level': 'error', 'code': 'scope', 'message': f'committed > marketed fleet {k}'})
        if 'marketed_fleet' in m and 'total_fleet' in m and m['marketed_fleet'] > m['total_fleet']:
            issues.append({'level': 'error', 'code': 'scope', 'message': f'marketed > total fleet {k}'})
        if 'contracted_rigs' in m and 'marketed_rigs' in m and m['contracted_rigs'] > m['marketed_rigs']:
            issues.append({'level': 'error', 'code': 'scope', 'message': f'contracted > marketed {k}'})
    # thay đổi định nghĩa: committed "averaged" xen giữa số tại thời điểm
    avg = sorted({o['period_date'][:7] for o in rows if o['metric'] == 'committed_rigs_monthly_average'})
    if avg:
        issues.append({'level': 'info', 'code': 'definition_change', 'message': f'Westwood ghi committed jack-up "averaged" (bình quân tháng) ở các kỳ {avg[0]} → {avg[-1]} ({len(avg)} kỳ); tách metric committed_rigs_monthly_average, không nối với committed_rigs.'})
    wording = defaultdict(set)
    for o in rows:
        if o['metric'] == 'marketed_committed_utilisation' and o['source_excerpt']:
            low = o['source_excerpt'].lower()
            wording['marketed utilisation (không có chữ committed)' if 'marketed utilisation' in low else 'marketed committed utilisation'].add(o['period_date'][:7])
    if len(wording) > 1:
        for w, ps in wording.items():
            issues.append({'level': 'info', 'code': 'definition_wording', 'message': f'Cách gọi "{w}": {len(ps)} kỳ, {min(ps)} → {max(ps)}. Số vẫn đối chiếu theo committed / marketed.'})
    # biến động bất thường tuần (chỉ cảnh báo)
    wk = defaultdict(dict)
    for o in rows:
        if o['metric'] == 'rig_count':
            wk[o['rig_type']][o['period_date']] = o['value']
    for rt, s in wk.items():
        P = sorted(s)
        for a, b in zip(P, P[1:]):
            if (date.fromisoformat(b) - date.fromisoformat(a)).days == 7 and abs(s[b] - s[a]) >= 10:
                issues.append({'level': 'warning', 'code': 'jump', 'message': f'{rt} rig count đổi {s[b] - s[a]:+d} giàn trong một tuần ({a} → {b}); không sửa, cần xem nguồn.'})
    return {'issues': issues, 'errors': sum(i['level'] == 'error' for i in issues), 'warnings': sum(i['level'] == 'warning' for i in issues)}
