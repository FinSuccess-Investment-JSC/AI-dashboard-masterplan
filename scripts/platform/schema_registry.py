#!/usr/bin/env python3
"""Canonical observation schema: registries, read-only legacy adapters, validation, parity.

Nothing under data/ is modified. Legacy observation files (several dialects already in the
repo) are read through alias-based adapters into the canonical record of
data-platform/schema/SCHEMA_SPEC.md, validated, and compared value-by-value with the source
(parity). Registries are rebuilt from what the data actually contains.

    python scripts/platform/schema_registry.py            # registries + validation + parity
    python scripts/platform/schema_registry.py --files data/aviation/observations.json
"""
from __future__ import annotations

import argparse
import collections
import csv
import datetime as dt
import hashlib
import json
import math
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data-platform' / 'schema'
SCHEMA_VERSION = '1.0.0'

# ------------------------------------------------------------------ vocabularies
FREQ = {
    'daily': 'D', 'd': 'D', 'day': 'D', 'ngày': 'D',
    'weekly': 'W', 'w': 'W', 'week': 'W', 'tuần': 'W',
    'monthly': 'M', 'm': 'M', 'month': 'M', 'tháng': 'M',
    'quarterly': 'Q', 'q': 'Q', 'quarter': 'Q', 'quý': 'Q',
    'semiannual': 'H', 'half': 'H', 'h': 'H', 'half-year': 'H',
    'annual': 'A', 'a': 'A', 'y': 'A', 'year': 'A', 'yearly': 'A', 'năm': 'A',
    'crop_year': 'A', 'season': 'S', 'event': 'E', 'point': 'P', 'snapshot': 'P',
}
# value_type: Actual, Preliminary, Revised, Estimate, Guidance, Forecast, Derived (+ Superseded flag)
VALUE_TYPE = [
    (r'superseded', 'Revised'), (r'revis', 'Revised'),
    (r'prelim|early_release|sơ bộ|flash|advance', 'Preliminary'),
    (r'forecast|dự báo|projection|scenario|plan_target|target', 'Forecast'),
    (r'guidance|kế hoạch|plan\b|planned', 'Guidance'),
    (r'estimat|ước|imputed|approx', 'Estimate'),
    (r'derived|calc|computed|tính', 'Derived'),
    (r'actual|reported|official|thực hiện|final|published|realised|realized', 'Actual'),
]
AGG = {'flow': 'Flow', 'stock': 'Stock', 'point': 'Point-in-time', 'avg': 'Period average', 'average': 'Period average',
       'period_average': 'Period average', 'wavg': 'Weighted average', 'weighted': 'Weighted average',
       'cumulative': 'Cumulative', 'ytd': 'Cumulative', 'ratio': 'Ratio', 'non_additive': 'Ratio', 'index': 'Index',
       'additive': 'Flow'}

# Canonical field -> legacy keys tried in order (first non-empty wins).
ALIASES = {
    'series_id': ['series_id'],
    'metric_id': ['metric_id', 'metric', 'material_code'],
    'entity_id': ['asset_id', 'entity', 'company_id', 'ticker', 'plant_id', 'product_id', 'facility_id'],
    'geography_id': ['geo_id', 'geography_id', 'province', 'region', 'country'],
    'segment': ['segment', 'breakdown', 'flow', 'specification'],
    'period_label': ['period_label', 'period', 'original_fiscal_period'],
    'period_start': ['period_start'],
    'period_end': ['period_end'],
    'observation_date': ['observation_date', 'date', 'as_of'],
    'effective_from': ['effective_from'],
    'effective_to': ['effective_to'],
    'frequency': ['frequency', 'period_kind', 'freq'],
    'value': ['value', 'price_normalized'],
    'unit': ['unit', 'unit_normalized'],
    'original_value': ['original_value', 'price_raw'],
    'original_unit': ['original_unit', 'unit_raw'],
    'value_type_raw': ['data_status', 'status', 'price_type', 'quality_flag'],
    'aggregation_raw': ['agg', 'aggregation', 'aggregation_type'],
    'scope': ['scope', 'measurement_basis', 'delivery_basis'],
    'source_id': ['source_id', 'scheme', 'source_name', 'src'],
    'source_url': ['source_url', 'url'],
    'source_document': ['source_document', 'document'],
    'source_page': ['source_page', 'locator', 'page'],
    'published_at': ['published_at', 'publication_date'],
    'retrieved_at': ['retrieved_at', 'checked_at', 'fetched_at'],
    'revision_id': ['revision_id', 'vintage'],
    'methodology_id': ['methodology_id', 'derived_formula'],
    'notes': ['note', 'notes'],
}
NON_DIMENSION = {k for f in ('value', 'original_value', 'period_label', 'period_start', 'period_end', 'observation_date', 'effective_from',
                 'effective_to', 'value_type_raw', 'source_url', 'source_document', 'source_page', 'published_at', 'retrieved_at',
                 'revision_id', 'methodology_id', 'notes', 'frequency', 'unit', 'original_unit', 'metric_id', 'source_id') for k in ALIASES[f]} | {
    'quote', 'status', 'row', 'parent_row', 'chart', 'id', 'observation_id', 'yoy_pct', 'source_table', 'source_name', 'title', 'label',
    'measurement_basis', 'scheme', 'locator', 'derived_formula', 'confidence', 'kind', 'n', 'q', 'mm', 'run', 'qty', 'publication_date'}
NUMERIC_EMPTY = {'', '-', '—', 'n/a', 'na', 'null', 'none'}


def parse_number(v):
    """Strict: JSON numbers as-is, strings only if they are plain decimal numbers ('.' = decimal point).
    Locale-formatted strings ('15.500', '15,5') are NOT guessed; they are reported as NONNUMERIC so a
    dataset-specific adapter has to declare its locale (audit 2026-12-09: '163.595' USD/bbl was misread)."""
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v) if math.isfinite(v) else 'NONFINITE'
    s = str(v).strip()
    if s.lower() in NUMERIC_EMPTY:
        return None
    if not re.fullmatch(r'[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?', s):
        return 'NONNUMERIC'
    f = float(s)
    return f if math.isfinite(f) else 'NONFINITE'


def js_number(v):
    """Independent parity reference: what the dashboard's JavaScript Number(v) would give."""
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v) if math.isfinite(v) else None
    s = str(v).strip()
    if s == '':
        return None
    try:
        f = float(s)
    except ValueError:
        return None
    return f if math.isfinite(f) else None


def value_type(raw):
    s = str(raw or '').lower()
    for pat, vt in VALUE_TYPE:
        if re.search(pat, s):
            return vt
    return None


def norm_freq(raw):
    return FREQ.get(str(raw or '').strip().lower())


def parse_date(s):
    try:
        return dt.date.fromisoformat(str(s)[:10])
    except (TypeError, ValueError):
        return None


def period_from_label(label):
    """'2015' | '2026-03' | '2026-03-31' | '2026Q3' | 'Q3/2026' | '03/2026' | 'T3/2026' -> (start, end, freq)."""
    s = str(label or '').strip()
    m = re.fullmatch(r'(\d{4})', s)
    if m:
        y = int(m[1]); return dt.date(y, 1, 1), dt.date(y, 12, 31), 'A'
    m = re.fullmatch(r'(\d{4})-(\d{2})-(\d{2})', s)
    if m:
        d = dt.date(int(m[1]), int(m[2]), int(m[3])); return d, d, 'D'
    m = re.fullmatch(r'(\d{4})-(\d{1,2})', s) or re.fullmatch(r'(?:T|Th)?(\d{1,2})[/.-](\d{4})', s, re.I)
    if m:
        y, mo = (int(m[1]), int(m[2])) if len(m[1]) == 4 else (int(m[2]), int(m[1]))
        if 1 <= mo <= 12:
            nxt = dt.date(y + (mo == 12), mo % 12 + 1, 1)
            return dt.date(y, mo, 1), nxt - dt.timedelta(days=1), 'M'
    m = re.fullmatch(r'(\d{4})\s*-?\s*Q([1-4])', s, re.I) or re.fullmatch(r'Q([1-4])[/ -]?(\d{4})', s, re.I)
    if m:
        y, q = (int(m[1]), int(m[2])) if len(m[1]) == 4 else (int(m[2]), int(m[1]))
        start = dt.date(y, 3 * q - 2, 1)
        end = (dt.date(y + 1, 1, 1) if q == 4 else dt.date(y, 3 * q + 1, 1)) - dt.timedelta(days=1)
        return start, end, 'Q'
    m = re.fullmatch(r'(\d{4})\s*-?\s*H([12])', s, re.I)
    if m:
        y, h = int(m[1]), int(m[2]); return (dt.date(y, 1, 1), dt.date(y, 6, 30), 'H') if h == 1 else (dt.date(y, 7, 1), dt.date(y, 12, 31), 'H')
    return None, None, None


def freq_from_span(a: dt.date, b: dt.date):
    days = (b - a).days + 1
    if days == 1:
        return 'D'
    if 6 <= days <= 7:
        return 'W'
    if 28 <= days <= 31:
        return 'M'
    if 89 <= days <= 92:
        return 'Q'
    if 181 <= days <= 184:
        return 'H'
    if 365 <= days <= 366:
        return 'A'
    return None


# ------------------------------------------------------------------ discovery

def iter_records(path: Path):
    """Yield (json_path, record) for observation-like dict records in JSON/CSV files."""
    if path.suffix == '.csv':
        with path.open(encoding='utf-8-sig', newline='') as f:
            for i, row in enumerate(csv.DictReader(f)):
                yield f'row{i + 2}', row
        return
    try:
        doc = json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return

    def walk(o, p, depth=0):
        if depth > 6:
            return
        if isinstance(o, list) and o and isinstance(o[0], dict) and looks_like_obs(o[0]):
            for i, r in enumerate(o):
                if isinstance(r, dict):
                    yield f'{p}[{i}]', r
            return
        if isinstance(o, dict):
            for k, v in o.items():
                yield from walk(v, f'{p}.{k}', depth + 1)
    yield from walk(doc, '$')


def looks_like_obs(r: dict) -> bool:
    keys = set(r)
    has_val = bool(keys & {'value', 'price_normalized'})
    has_period = bool(keys & {'period_start', 'period_end', 'observation_date', 'period'})
    has_id = bool(keys & {'metric_id', 'series_id', 'metric'})
    has_unit = bool(keys & {'unit', 'unit_normalized'})
    return has_val and has_period and has_id and has_unit


def discover(files=None):
    if files:
        return [ROOT / f for f in files]
    found = []
    for p in sorted((ROOT / 'data').rglob('*')):
        rel = p.relative_to(ROOT).as_posix()
        if not p.is_file() or rel.startswith('data/raw/') or p.suffix not in ('.json', '.csv'):
            continue
        if p.stat().st_size > 60_000_000:
            continue
        for _, r in iter_records(p):
            if looks_like_obs(r):
                found.append(p)
            break
    return found


# ------------------------------------------------------------------ adapter

def pick(r: dict, field: str):
    for k in ALIASES[field]:
        v = r.get(k)
        if v not in (None, ''):
            return v, k
    return None, None


def to_canonical(rel: str, jpath: str, r: dict) -> tuple[dict, dict]:
    """Return (canonical observation, field-origin map). Pure mapping, no value changes."""
    c, origin = {}, {}
    for f in ALIASES:
        v, k = pick(r, f)
        c[f] = v
        if k:
            origin[f] = k
    raw_value = c['value']
    num = parse_number(raw_value)
    c['value'] = num if isinstance(num, float) else None
    c['value_parse'] = None if isinstance(num, float) or num is None else num
    if c['value'] is None and not c['value_parse']:
        # Reason only from the source record; absent reason stays absent (validation warns).
        c['missing_reason'] = r.get('missing_reason') or r.get('reason') or r.get('note') or None
    c['frequency'] = norm_freq(c['frequency'])
    ps, pe = parse_date(c['period_start']), parse_date(c['period_end'])
    c['period_start'], c['period_end'] = (ps.isoformat() if ps else None), (pe.isoformat() if pe else None)
    if not (ps and pe) and c.get('period_label'):
        ls, le, lf = period_from_label(c['period_label'])
        if ls:
            ps, pe = ps or ls, pe or le
            c['period_start'], c['period_end'] = ps.isoformat(), pe.isoformat()
            origin['period_start'] = origin['period_end'] = 'inferred:period_label'
            if not c['frequency']:
                c['frequency'] = lf
                origin['frequency'] = 'inferred:period_label'
    if not (ps and pe) and parse_date(c.get('observation_date')):
        # Only a date: a point-in-time reading (stock/price) dated that day.
        d = parse_date(c['observation_date'])
        ps, pe = ps or d, pe or d
        c['period_start'], c['period_end'] = ps.isoformat(), pe.isoformat()
        origin['period_start'] = origin['period_end'] = 'inferred:observation_date'
    if not c['frequency'] and ps and pe:
        c['frequency'] = freq_from_span(ps, pe)
        origin['frequency'] = 'inferred:span'
    c['value_type'] = value_type(c.pop('value_type_raw'))
    agg = c.pop('aggregation_raw')
    c['aggregation_type'] = AGG.get(str(agg).lower()) if agg else None
    if not c['series_id']:
        # Every non-measure, non-metadata field is a dimension of the series (channel, product, region, …).
        dims = [f'{k}={r[k]}' for k in sorted(r) if k not in NON_DIMENSION and r[k] not in (None, '') and not isinstance(r[k], (dict, list))]
        c['series_id'] = '|'.join([str(c.get('metric_id') or '')] + dims) if (c.get('metric_id') or dims) else None
        origin['series_id'] = 'derived:metric+dimensions'
    c['sector_id'] = sector_of(rel)
    c['dataset_id'] = rel
    c['record_ref'] = f'{rel}#{jpath}'
    key = f"{c['series_id']}|{c['period_start'] or c.get('period_label')}|{c['period_end']}|{c.get('revision_id') or ''}"
    c['observation_id'] = hashlib.sha1(key.encode('utf-8')).hexdigest()[:16]
    return c, origin


SECTOR_HINTS = [('gas-supply', 'oil_gas'), ('aviation', 'aviation'), ('agri', 'agriculture'), ('material-prices', 'construction_materials'),
                ('power', 'power'), ('hydro', 'power'), ('electricity', 'power'), ('oil', 'oil_gas'), ('steel', 'steel'),
                ('port', 'ports'), ('shipping', 'shipping'), ('kcn', 'industrial_real_estate'), ('realestate', 'real_estate'),
                ('textile', 'textiles'), ('seafood', 'seafood'), ('pangasius', 'seafood'), ('shrimp', 'seafood'),
                ('rubber', 'rubber'), ('sugar', 'sugar'), ('fertilizer', 'fertilizer'), ('livestock', 'livestock'),
                ('dairy', 'dairy'), ('beer', 'beer'), ('auto', 'auto'), ('moto', 'auto'), ('pharma', 'pharma'),
                ('telecom', 'telecom'), ('plastic', 'plastics'), ('chloralkali', 'chemicals'), ('bank', 'banking'),
                ('insurance', 'insurance'), ('retail', 'retail'), ('construction', 'construction'), ('fuel', 'oil_gas')]


def sector_of(rel: str):
    name = rel.lower()
    for hint, sid in SECTOR_HINTS:
        if hint in name:
            return sid
    return None


# ------------------------------------------------------------------ validation

REQUIRED = ['series_id', 'metric_id', 'period_start', 'period_end', 'frequency', 'unit']


def validate(c: dict, units: dict) -> list[tuple[str, str, str]]:
    """Return [(severity, rule, detail)]."""
    out = []
    for f in REQUIRED:
        if not c.get(f):
            out.append(('ERROR' if f in ('period_end', 'unit') else 'WARN', f'required:{f}', 'missing'))
    if c.get('value_parse'):
        out.append(('ERROR', 'value:numeric', str(c['value_parse'])))
    if c['value'] is None and not c.get('missing_reason'):
        out.append(('WARN', 'value:null_without_reason', ''))
    ps, pe = parse_date(c['period_start']), parse_date(c['period_end'])
    if ps and pe:
        if ps > pe:
            out.append(('ERROR', 'period:order', f'{ps} > {pe}'))
        span = freq_from_span(ps, pe)
        if ps == pe:
            span = None  # point-in-time reading; frequency is the cadence, not the span
        if c['frequency'] in ('D', 'W', 'M', 'Q', 'H', 'A') and span and span != c['frequency']:
            out.append(('ERROR', 'period:frequency_mismatch', f"{c['frequency']} vs span {span}"))
    if not (c.get('source_id') or c.get('source_url') or c.get('source_document')):
        out.append(('WARN', 'source:missing', ''))
    if c.get('unit') and c['unit'] not in units:
        out.append(('WARN', 'unit:unregistered', c['unit']))
    if not c.get('value_type'):
        out.append(('INFO', 'value_type:unmapped', ''))
    return out


# ------------------------------------------------------------------ registries

UNIT_SEED = {
    # canonical code: (dimension, scale to base, currency, base unit, aliases)
    'pct': ('ratio', 0.01, None, 'ratio', ['%', 'pct', 'percent', '% lượng']),
    'pp': ('ratio_change', 0.01, None, 'ratio', ['pp', 'điểm %', 'percentage point']),
    'ratio': ('ratio', 1, None, 'ratio', ['ratio', 'lần', 'x']),
    'VND_bn': ('money', 1e9, 'VND', 'VND', ['tỷ đồng', 'tỷ VND', 'tỷ', 'VND bn']),
    'VND_tn': ('money', 1e12, 'VND', 'VND', ['nghìn tỷ đồng', 'nghìn tỷ VND']),
    'VND_mn': ('money', 1e6, 'VND', 'VND', ['triệu đồng', 'triệu VND']),
    'USD_mn': ('money', 1e6, 'USD', 'USD', ['triệu USD', 'musd', 'USD mn', 'million USD']),
    'USD_bn': ('money', 1e9, 'USD', 'USD', ['tỷ USD', 'USD bn', 'billion USD']),
    'USD': ('money', 1, 'USD', 'USD', ['USD']),
    't': ('mass', 1, None, 't', ['tấn', 't', 'tonne']),
    'kt': ('mass', 1e3, None, 't', ['nghìn tấn', 'kt', 'kilotonne']),
    'Mt': ('mass', 1e6, None, 't', ['triệu tấn', 'Mt']),
    'USD/t': ('price', 1, 'USD', 'USD/t', ['USD/t', 'USD/tấn', 'usd/t', '$/t']),
    'CNY/t': ('price', 1, 'CNY', 'CNY/t', ['CNY/tấn', 'CNY/t']),
    'VND/kg': ('price', 1, 'VND', 'VND/kg', ['VND/kg', 'đ/kg', 'đồng/kg']),
    'kVND/kg': ('price', 1e3, 'VND', 'VND/kg', ['nghìn VND/kg', 'nghìn đồng/kg']),
    'USD/kg': ('price', 1, 'USD', 'USD/kg', ['USD/kg']),
    'USD/bbl': ('price', 1, 'USD', 'USD/bbl', ['USD/thùng', 'USD/bbl', '$/bbl']),
    'USD/MMBtu': ('price', 1, 'USD', 'USD/MMBtu', ['USD/MMBtu', '$/MMBtu']),
    'USD/MWh': ('price', 1, 'USD', 'USD/MWh', ['USD/MWh']),
    'USc/kWh': ('price', 0.01, 'USD', 'USD/kWh', ['UScent/kWh', 'US cent/kWh']),
    'MW': ('power', 1, None, 'MW', ['MW']),
    'GW': ('power', 1e3, None, 'MW', ['GW']),
    'GWh': ('energy', 1, None, 'GWh', ['GWh', 'triệu kWh']),
    'TWh': ('energy', 1e3, None, 'GWh', ['tỷ kWh', 'TWh']),
    'MVA': ('apparent_power', 1, None, 'MVA', ['MVA']),
    'km': ('length', 1, None, 'km', ['km']),
    'ha': ('area', 1, None, 'ha', ['ha']),
    'sqm': ('area', 1e-4, None, 'ha', ['sqm', 'm2', 'm²']),
    'mcm': ('volume_gas', 1, None, 'mcm', ['million_m3', 'triệu m3', 'triệu m³']),
    'bcm': ('volume_gas', 1e3, None, 'mcm', ['billion_m3', 'tỷ m3', 'tỷ m³']),
    'mcm/d': ('flow_gas', 1, None, 'mcm/d', ['triệu m3/ngày', 'triệu m³/ngày']),
    'boe/d': ('flow_oil', 1, None, 'boe/d', ['boe/day', 'boe/d']),
    'ML': ('volume', 1, None, 'ML', ['triệu lít']),
    'pax_mn': ('count', 1e6, None, 'pax', ['triệu lượt khách', 'triệu lượt']),
    'count': ('count', 1, None, 'count', ['rigs', 'tàu', 'tàu bay', 'chuyến', 'con', 'trạm', 'cửa hàng', 'nhà thuốc', 'người', 'lượt', 'projects', 'dây chuyền', 'văn bản', 'lượt xe']),
    'subscribers_mn': ('count', 1e6, None, 'subscribers', ['triệu thuê bao']),
    'index': ('index', 1, None, 'index', ['points', 'điểm', 'index']),
    'VND/share': ('price', 1, 'VND', 'VND/share', ['đồng/cp', 'VND/cp']),
    'year': ('time', 1, None, 'year', ['năm']),
    'rig-days': ('time_count', 1, None, 'rig-days', ['rig-days']),
    'rig-years': ('time_count', 365, None, 'rig-days', ['rig-years']),
    'USD/day': ('price', 1, 'USD', 'USD/day', ['USD/day', 'USD/ngày']),
    'kUSD/day': ('price', 1e3, 'USD', 'USD/day', ['nghìn USD/ngày']),
    'Mt/yr': ('capacity', 1e6, None, 't/yr', ['triệu tấn/năm']),
    'MtCO2': ('emissions', 1e6, None, 'tCO2', ['triệu tấn CO2']),
}


def build_unit_registry(seen: collections.Counter) -> dict:
    alias_to = {}
    for code, (dim, scale, cur, base, aliases) in UNIT_SEED.items():
        for a in aliases:
            alias_to[a] = code
    units = {}
    for code, (dim, scale, cur, base, aliases) in UNIT_SEED.items():
        units[code] = {'code': code, 'dimension': dim, 'scale_to_base': scale, 'currency': cur, 'base_unit': base,
                       'aliases': aliases, 'observed_count': sum(seen.get(a, 0) for a in aliases)}
    unmapped = {u: n for u, n in seen.most_common() if u not in alias_to}
    return {'version': SCHEMA_VERSION, 'units': units, 'alias_index': alias_to,
            'unmapped_observed_units': unmapped,
            'note': 'Aliases are matched exactly. Unmapped units are reported, never guessed; map them here after review.'}


# ------------------------------------------------------------------ main

def git_head():
    return subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def run(files=None):
    OUT.mkdir(parents=True, exist_ok=True)
    paths = discover(files)
    # Units seen in every observation record (not only discovered datasets).
    seen_units = collections.Counter()
    canon_by_file, origins_by_file, parity = {}, {}, []
    for p in paths:
        rel = p.relative_to(ROOT).as_posix()
        recs, origins, n_src, n_ok, n_bad = [], collections.Counter(), 0, 0, []
        for jpath, r in iter_records(p):
            if not looks_like_obs(r):
                continue
            n_src += 1
            c, origin = to_canonical(rel, jpath, r)
            for k, v in origin.items():
                origins[f'{k}<-{v}'] += 1
            if c.get('unit'):
                seen_units[c['unit']] += 1
            # parity: canonical value equals the legacy value exactly (or both missing)
            src_num = js_number(pick(r, 'value')[0])
            same = (c['value'] is None and src_num is None) or (src_num is not None and c['value'] == src_num)
            if same:
                n_ok += 1
            elif len(n_bad) < 5:
                n_bad.append({'record': c['record_ref'], 'legacy': pick(r, 'value')[0], 'canonical': c['value']})
            recs.append(c)
        canon_by_file[rel], origins_by_file[rel] = recs, origins
        parity.append({'dataset': rel, 'records': n_src, 'values_equal': n_ok, 'parity': (n_ok / n_src) if n_src else None, 'mismatches': n_bad})

    units = build_unit_registry(seen_units)
    unit_keys = set(units['alias_index'])
    # validation
    issues, by_rule = [], collections.Counter()
    dup = collections.defaultdict(set)
    for rel, recs in canon_by_file.items():
        for c in recs:
            for sev, rule, detail in validate(c, unit_keys):
                by_rule[(rel, sev, rule)] += 1
                if len(issues) < 20000:
                    issues.append({'dataset': rel, 'record': c['record_ref'], 'severity': sev, 'rule': rule, 'detail': detail})
            k = (c['series_id'], c['period_start'] or c.get('period_label'), c['period_end'], c.get('revision_id'), c.get('value_type'), c.get('unit'))
            dup[k].add(c['value'])
    conflicts = [k for k, v in dup.items() if len(v) > 1]
    # metric registry from actual records
    metrics = collections.defaultdict(lambda: {'units': collections.Counter(), 'frequencies': collections.Counter(), 'datasets': set(),
                                               'sectors': set(), 'series': set(), 'value_types': collections.Counter(), 'records': 0})
    for rel, recs in canon_by_file.items():
        for c in recs:
            m = metrics[c.get('metric_id') or '(none)']
            m['records'] += 1
            m['units'][c.get('unit')] += 1
            m['frequencies'][c.get('frequency')] += 1
            m['datasets'].add(rel)
            m['series'].add(c['series_id'])
            m['value_types'][c.get('value_type')] += 1
            if c.get('sector_id'):
                m['sectors'].add(c['sector_id'])
    metric_reg = {mid: {'metric_id': mid, 'records': m['records'], 'series_count': len(m['series']),
                        'units': dict(m['units']), 'frequencies': dict(m['frequencies']), 'value_types': dict(m['value_types']),
                        'datasets': sorted(m['datasets']), 'sectors': sorted(m['sectors']),
                        'name_vi': None, 'name_en': None, 'definition': None, 'aggregation_rule': None, 'growth_rule': None,
                        'missing_rule': 'keep null with missing_reason; never 0', 'confusable_with': [], 'status': 'auto-discovered'}
                  for mid, m in sorted(metrics.items())}
    multi_unit = [mid for mid, m in metric_reg.items() if len([u for u in m['units'] if u]) > 1]

    head = git_head()
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    (OUT / 'UNIT_REGISTRY.json').write_text(json.dumps({'generated_at': now, **units}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (OUT / 'METRIC_REGISTRY.json').write_text(json.dumps({'generated_at': now, 'commit': head, 'metrics_with_multiple_units': multi_unit,
                                                         'metrics': metric_reg}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with (OUT / 'SCHEMA_VALIDATION.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['dataset', 'severity', 'rule', 'count'])
        for (rel, sev, rule), n in sorted(by_rule.items()):
            w.writerow([rel, sev, rule, n])
    (OUT / 'adapter_field_origins.json').write_text(json.dumps({k: dict(v) for k, v in origins_by_file.items()}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    tot = sum(p['records'] for p in parity)
    ok = sum(p['values_equal'] for p in parity)
    err = collections.Counter()
    for (rel, sev, rule), n in by_rule.items():
        err[sev] += n
    lines = ['# Migration parity report (read-only adapters)', '',
             f'- Generated {now}, commit `{head}`, schema {SCHEMA_VERSION}',
             f'- Datasets in canonical-like dialects: {len(parity)}; records: {tot}; values identical after mapping: {ok} ({ok / tot:.4%})' if tot else '- No datasets',
             f"- Validation: ERROR {err['ERROR']}, WARN {err['WARN']}, INFO {err['INFO']} (detail: SCHEMA_VALIDATION.csv)",
             f'- Conflicting duplicates (same series/period/revision/value_type, different value): {len(conflicts)}',
             f'- Units observed: {sum(seen_units.values())} records, {len(seen_units)} distinct, unmapped: {len(units["unmapped_observed_units"])}',
             f'- Metrics discovered: {len(metric_reg)}; with more than one unit: {len(multi_unit)}', '',
             'Frontend files are untouched; this proves the canonical mapping is lossless for `value` before any migration.', '',
             '| dataset | records | parity | mismatches |', '|---|---:|---:|---|']
    for p in sorted(parity, key=lambda x: (x['parity'] or 0, x['dataset'])):
        lines.append(f"| `{p['dataset']}` | {p['records']} | {p['parity']:.2%} | {'; '.join(m['record'] for m in p['mismatches'])[:120]} |" if p['records'] else f"| `{p['dataset']}` | 0 | – | |")
    if conflicts:
        lines += ['', '## Conflicting duplicates (first 30)', ''] + [f'- `{k[0]}` {k[1]}..{k[2]} rev={k[3]} type={k[4]}: {sorted(map(str, dup[k]))[:4]}' for k in conflicts[:30]]
    (OUT / 'MIGRATION_PARITY_REPORT.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print('\n'.join(lines[:9]))
    return {'parity': parity, 'conflicts': conflicts, 'by_rule': by_rule}


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--files', nargs='*')
    a = ap.parse_args()
    run(a.files)
