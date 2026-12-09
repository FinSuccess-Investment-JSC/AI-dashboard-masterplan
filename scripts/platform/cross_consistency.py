#!/usr/bin/env python3
"""Cross-dataset consistency: the same benchmark stored in several files must agree.

Series are grouped by concept (keyword rules on the series path, unit hint) and compared
pairwise on overlapping periods of the same frequency. Differences are evidence for review,
not auto-fixes: two files may legitimately differ (spot vs futures, monthly average vs
month-end, different source). Output: data-platform/quality/CROSS_CONSISTENCY.csv + .md

    python scripts/platform/cross_consistency.py
"""
from __future__ import annotations

import collections
import csv
import itertools
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import dq_engine as dq  # noqa: E402

OUT = ROOT / 'data-platform' / 'quality'
# concept -> (include regex on series path, exclude regex)
CONCEPTS = {
    'brent_price': (r'brent', r'futures|curve|spread|crack|cot|diff|share|vol|yoy|mom|chg|pct'),
    'wti_price': (r'\bwti\b|wti[_.\]]', r'futures|curve|spread|crack|cot|diff|cushing|yoy|mom|chg|pct'),
    'henry_hub': (r'henry', r'futures|curve|yoy|pct'),
    'jkm_lng': (r'jkm', r'futures|curve|yoy|pct|history'),
    'coal_newcastle': (r'newcastle', r'futures|curve|yoy|pct'),
    'usd_vnd': (r'usd_?vnd|usdvnd|tỷ giá|ty_gia|fx_usd|exchange_rate', r'yoy|pct|chg'),
    'hrc_price': (r'\bhrc\b.*price|hrc_price|price.*\bhrc\b', r'yoy|pct|chg|spread|import|export|qty|volume|capacity'),
    'urea_price': (r'urea', r'yoy|pct|qty|volume|capacity|export|import|share'),
    'vn_power_output': (r'vn_power|power_output|san_luong_dien|electricity_output|total_generation', r'yoy|pct|share|plan'),
}


def series_values(rel):
    kind, payload = dq.load_file(str(ROOT / rel))
    if kind in ('unparsed_js', 'invalid_json', 'unreadable'):
        return []
    if kind == 'js':
        out = []
        for name, doc in payload.items():
            out += dq.extract_series(doc, '$' + name)
        return out
    if kind == 'csv':
        return dq.det_records(payload, '$', None) or []
    return dq.extract_series(payload)


def keyed(rs):
    """{(freq, key): value} using the engine's own period parser; non-numeric dropped."""
    periods = [dq.parse_period(l) for l in rs.labels]
    freq = dq.infer_frequency([p for p in periods if p])
    freq = freq[0] if isinstance(freq, tuple) else freq
    out = {}
    for p, v in zip(periods, rs.values):
        if p is None or not isinstance(v, (int, float)) or isinstance(v, bool):
            continue
        try:
            out[dq.key_of(p, freq)] = float(v)
        except Exception:  # noqa: BLE001
            continue
    return freq, out


def main():
    files, _ = dq.collect_files(str(ROOT))
    files = [f for f in files if f.endswith(('.json', '.js', '.csv')) and not f.startswith('data/raw/')
             and not (f.endswith('.js') and f[:-3] + '.json' in files)]
    groups = collections.defaultdict(list)
    for rel in files:
        lower_rel = rel.lower()
        for rs in series_values(rel):
            path = (rel + '#' + rs.path).lower()
            for concept, (inc, exc) in CONCEPTS.items():
                if re.search(inc, path) and not re.search(exc, path):
                    freq, vals = keyed(rs)
                    if len(vals) >= 3:
                        groups[concept].append((rel, rs.path, freq, vals))
    rows = []
    for concept, members in groups.items():
        for (fa, pa, qa, va), (fb, pb, qb, vb) in itertools.combinations(members, 2):
            if fa == fb or qa != qb:
                continue  # same file variants are not cross-dataset; different frequency not comparable
            common = sorted(set(va) & set(vb))
            if len(common) < 3:
                continue
            diffs = [abs(va[k] - vb[k]) / max(abs(va[k]), abs(vb[k]), 1e-9) for k in common]
            exact = sum(1 for d in diffs if d < 1e-6)
            med = sorted(diffs)[len(diffs) // 2]
            ratio = [vb[k] / va[k] for k in common if va[k]]
            scale_hint = ''
            if ratio:
                r = sorted(ratio)[len(ratio) // 2]
                for s, name in ((1000, 'x1000'), (0.001, '/1000'), (1e6, 'x1e6'), (1e-6, '/1e6'), (100, 'x100'), (0.01, '/100')):
                    if abs(r / s - 1) < 0.02:
                        scale_hint = name
            verdict = ('IDENTICAL' if exact == len(common) else 'SCALE_DIFF' if scale_hint else
                       'CLOSE' if med < 0.01 else 'DIFFERENT')
            worst = max(common, key=lambda k: abs(va[k] - vb[k]) / max(abs(va[k]), abs(vb[k]), 1e-9))
            rows.append({'concept': concept, 'frequency': qa, 'file_a': fa, 'series_a': pa, 'file_b': fb, 'series_b': pb,
                         'overlap': len(common), 'identical': exact, 'median_rel_diff': round(med, 6), 'verdict': verdict,
                         'scale_hint': scale_hint, 'worst_period': dq.key_label(qa, worst), 'a_at_worst': va[worst], 'b_at_worst': vb[worst]})
    OUT.mkdir(parents=True, exist_ok=True)
    cols = ['concept', 'frequency', 'verdict', 'overlap', 'identical', 'median_rel_diff', 'scale_hint', 'file_a', 'series_a', 'file_b',
            'series_b', 'worst_period', 'a_at_worst', 'b_at_worst']
    rows.sort(key=lambda r: (r['concept'], {'DIFFERENT': 0, 'SCALE_DIFF': 1, 'CLOSE': 2, 'IDENTICAL': 3}[r['verdict']], -r['overlap']))
    with (OUT / 'CROSS_CONSISTENCY.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)
    c = collections.Counter((r['concept'], r['verdict']) for r in rows)
    L = ['# Cross-dataset consistency', '', 'Same benchmark in different files, compared on overlapping periods of the same frequency.',
         'DIFFERENT is a review signal, not proof of error (spot vs average, source, scope).', '',
         '| concept | series found | files | IDENTICAL | CLOSE (<1%) | SCALE_DIFF | DIFFERENT |', '|---|---:|---:|---:|---:|---:|---:|']
    for concept in CONCEPTS:
        m = groups.get(concept, [])
        L.append(f"| {concept} | {len(m)} | {len({x[0] for x in m})} | {c[(concept, 'IDENTICAL')]} | {c[(concept, 'CLOSE')]} | "
                 f"{c[(concept, 'SCALE_DIFF')]} | {c[(concept, 'DIFFERENT')]} |")
    L += ['', '## DIFFERENT pairs (largest overlap first, up to 25)', '']
    for r in [r for r in rows if r['verdict'] == 'DIFFERENT'][:25]:
        L.append(f"- {r['concept']} {r['frequency']}: `{r['file_a']}#{r['series_a'][:60]}` vs `{r['file_b']}#{r['series_b'][:60]}` — "
                 f"overlap {r['overlap']}, median diff {r['median_rel_diff']:.2%}, worst {r['worst_period']}: {r['a_at_worst']} vs {r['b_at_worst']}")
    (OUT / 'CROSS_CONSISTENCY.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
    print('\n'.join(L[:16]))


if __name__ == '__main__':
    main()
