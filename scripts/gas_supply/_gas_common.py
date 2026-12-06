"""Helper dùng chung cho petrovietnam_gas.py / pvgas_gas.py (PGV có helper riêng trong pgv_gas.py)."""
import datetime as dt
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data/gas-supply'
NOW = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def write_source(source_id, rows, registry, empty_datasets=()):
    """Ghi observation của một nguồn vào dataset, giữ nguyên observation của nguồn khác (idempotent)."""
    (OUT / 'registry').mkdir(parents=True, exist_ok=True)
    by = {}
    for r in rows:
        by.setdefault(r['dataset'], []).append(r)
    for ds in set(by) | set(empty_datasets):
        p = OUT / f'{ds}.json'
        cur = json.loads(p.read_text(encoding='utf8')) if p.exists() else {'dataset': ds, 'observations': [], 'notes': []}
        keep = [o for o in cur.get('observations', []) if o.get('source_id') != source_id]
        cur.update({'dataset': ds, 'generated_at': NOW, 'observations': keep + by.get(ds, [])})
        p.write_text(json.dumps(cur, ensure_ascii=False, indent=1), encoding='utf8')
    registry['last_successful_retrieval'] = NOW
    (OUT / 'registry' / f'{registry["registry_file"]}.json').write_text(json.dumps(registry, ensure_ascii=False, indent=1), encoding='utf8')


def ob(dataset, series, asset, metric, name, ps, pe, freq, value, unit, basis, scope, status, source_id, url, doc, pubd, note, page=None):
    return {'dataset': dataset, 'series_id': series, 'asset_id': asset, 'metric_id': metric, 'metric_name': name,
            'observation_date': pe, 'period_start': ps, 'period_end': pe, 'original_fiscal_period': None, 'frequency': freq,
            'value': value, 'original_value': value, 'unit': unit, 'original_unit': unit, 'measurement_basis': basis, 'scope': scope,
            'data_status': status, 'source_id': source_id, 'source_url': url, 'source_document': doc, 'source_page': page,
            'publication_date': pubd, 'retrieved_at': NOW, 'revision_id': 'r1', 'note': note}
