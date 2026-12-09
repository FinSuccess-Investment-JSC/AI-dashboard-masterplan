#!/usr/bin/env python3
"""Phase 0 system inventory, data catalog, source registry and lineage.

Everything is discovered from the repository itself so the run can be repeated:
- sectors/pages  : data/site-release.json routes + any folder with an index.html
- tabs/blocks    : static HTML markers (data-tab, data-block-id …); JS-rendered charts
                   are added by scripts/platform/browser_smoke.py (runtime registry)
- data files     : every file under data/ (raw snapshots summarised per folder)
- sources        : updates/registry.json (378 items) + data/update-status.json
- lineage        : source → registry item → data file → page → block, plus the
                   reverse impact map data file → pages/blocks

    python scripts/platform/inventory.py            # writes data-platform/inventory/*
    python scripts/platform/inventory.py --check    # exit 1 if outputs are stale
"""
from __future__ import annotations

import argparse
import collections
import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data-platform' / 'inventory'
DATA = ROOT / 'data'
SKIP_DIRS = {'.git', '.github', '.claude', 'node_modules', 'data', 'scripts', 'tests',
             'updates', 'assets', 'data-platform', 'automation', 'AI_WORKSPACE'}

# Automation classes required by the master task, mapped from the existing tiers.
AUTOMATION = {
    'A': 'FULLY_AUTOMATABLE',          # public script feed run by GitLab CI
    'B': 'AUTHENTICATION_REQUIRED',    # WiData via Claude + the user's Wi account
    'C': 'MANUAL_REVIEW_REQUIRED',     # documents/events read and checked by Claude
    'D': 'PARTIALLY_AUTOMATABLE',      # AI text rewritten after the data changes
    'static': 'MANUAL_REVIEW_REQUIRED',
}
TIER_TO_SOURCE_TIER_HINT = {
    # Reliability tier of the *publisher*, guessed from the domain; reviewed later.
    'gov.vn': 'Tier 1', 'evn.com.vn': 'Tier 1', 'nso.gov.vn': 'Tier 1', 'customs.gov.vn': 'Tier 1',
    'hsx.vn': 'Tier 1', 'hnx.vn': 'Tier 1', 'ssc.gov.vn': 'Tier 1', 'eia.gov': 'Tier 1',
    'usda.gov': 'Tier 1', 'jodidata.org': 'Tier 2', 'worldbank.org': 'Tier 2', 'imf.org': 'Tier 2',
    'worldsteel.org': 'Tier 2', 'noaa.gov': 'Tier 1', 'cmegroup.com': 'Tier 2', 'ice.com': 'Tier 2',
}


def read_json(path: Path):
    return json.loads(path.read_text(encoding='utf-8'))


def git(*args: str) -> str:
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True,
                          encoding='utf-8', errors='replace').stdout.strip()


def strip_tags(s: str) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)).strip()


# ---------------------------------------------------------------- pages

def discover_pages(routes: dict) -> list[dict]:
    pages, seen = [], set()
    for key, folder in routes.items():
        rel = (folder.rstrip('/') + '/index.html') if folder not in ('./', '') else 'index.html'
        pages.append({'route': key, 'folder': folder.rstrip('/') or '.', 'file': rel, 'routed': True})
        seen.add(rel)
    for idx in sorted(ROOT.glob('*/index.html')):
        rel = idx.relative_to(ROOT).as_posix()
        if rel in seen or idx.parent.name in SKIP_DIRS:
            continue
        pages.append({'route': None, 'folder': idx.parent.name, 'file': rel, 'routed': False})
    return pages


BLOCK_RE = re.compile(r'<(?P<tag>[a-z0-9]+)(?P<attrs>[^>]*\bdata-block-id="(?P<id>[^"]+)"[^>]*)>', re.I)
ATTR_RE = re.compile(r'data-([a-z-]+)="([^"]*)"')
TAB_RE = re.compile(r'<[a-z]+[^>]*class="[^"]*\b(?:majorpane|pane|subpane|tabpane)\b[^"]*"[^>]*data-tab="([^"]+)"', re.I)
TAB_RE2 = re.compile(r'data-(?:tab|pane|subtab)="([^"]+)"')
SCRIPT_RE = re.compile(r'<script[^>]+src="([^"?#]+)')
CSS_RE = re.compile(r'<link[^>]+href="([^"?#]+\.css)')


def parse_page(page: dict) -> dict:
    path = ROOT / page['file']
    html = path.read_text(encoding='utf-8', errors='replace')
    base = path.parent
    scripts = SCRIPT_RE.findall(html)
    data_scripts, app_scripts, external = [], [], []
    for src in scripts:
        if src.startswith('http'):
            external.append(src)
            continue
        target = (base / src).resolve()
        try:
            rel = target.relative_to(ROOT).as_posix()
        except ValueError:
            rel = src
        (data_scripts if rel.startswith('data/') else app_scripts).append(rel)
    blocks = []
    matches = list(BLOCK_RE.finditer(html))
    for n, m in enumerate(matches):
        attrs = dict(ATTR_RE.findall(m.group('attrs')))
        chunk = html[m.end(): matches[n + 1].start() if n + 1 < len(matches) else m.end() + 4000]
        title_m = re.search(r'<h[1-4][^>]*>(.*?)</h[1-4]>', chunk, re.S)
        kinds = [k for k, pat in (('canvas', '<canvas'), ('svg', '<svg'), ('table', '<table'),
                                  ('map', 'leaflet|map-')) if re.search(pat, chunk[:3000], re.I)]
        blocks.append({
            'block_id': m.group('id'),
            'title': strip_tags(title_m.group(1))[:160] if title_m else None,
            'update_kind': attrs.get('update-kind'),
            'cadence': attrs.get('cadence'),
            'refresh_status': attrs.get('refresh-status'),
            'static_markup': kinds or ['container'],
        })
    tabs = sorted(set(TAB_RE.findall(html)) | set(TAB_RE2.findall(html)))
    return {
        **page,
        'bytes': path.stat().st_size,
        'tabs_static': tabs,
        'blocks_static': blocks,
        'data_scripts': data_scripts,
        'app_scripts': app_scripts,
        'external_scripts': external,
        'stylesheets': CSS_RE.findall(html),
    }


def js_data_refs(page: dict) -> set[str]:
    """data/ files referenced from the page's own app scripts (fetch / string paths)."""
    refs = set()
    for rel in page['app_scripts']:
        p = ROOT / rel
        if not p.exists() or p.suffix != '.js':
            continue
        txt = p.read_text(encoding='utf-8', errors='replace')
        for m in re.finditer(r'["\'`](?:\.\./)+data/([A-Za-z0-9_./-]+\.(?:json|js|csv))', txt):
            refs.add('data/' + m.group(1))
    return refs


# ---------------------------------------------------------------- data files

def last_commit_dates() -> dict[str, str]:
    out = git('log', '--format=@%cI', '--name-only', '--', 'data')
    dates, current = {}, None
    for line in out.splitlines():
        if line.startswith('@'):
            current = line[1:]
        elif line and current and line not in dates:
            dates[line] = current
    return dates


def shape_of(obj, depth=0):
    if isinstance(obj, dict):
        return {'type': 'object', 'keys': len(obj), 'sample_keys': list(obj)[:12]}
    if isinstance(obj, list):
        info = {'type': 'array', 'length': len(obj)}
        if obj and isinstance(obj[0], dict):
            info['item_keys'] = list(obj[0])[:12]
        return info
    return {'type': type(obj).__name__}


META_KEYS = re.compile(r'"(source|sources|url|unit|units|updated_at|updatedAt|as_of|asOf|generated_at|retrieved_at)"\s*:')


def catalog_data(pages: list[dict], registry_items: list[dict]) -> tuple[list[dict], dict]:
    used_by = collections.defaultdict(set)
    for p in pages:
        for rel in p['data_scripts']:
            used_by[rel].add(p['file'])
        for rel in js_data_refs(p):
            used_by[rel].add(p['file'])
    reg_by_file = collections.defaultdict(list)
    for it in registry_items:
        w = it.get('where') or {}
        for f in [w.get('file'), *(w.get('files') or [])]:
            if f:
                reg_by_file[f.split('#')[0]].append(it['id'])
    dates = last_commit_dates()
    entries, raw = [], collections.defaultdict(lambda: {'files': 0, 'bytes': 0, 'latest': None})
    for path in sorted(DATA.rglob('*')):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        if rel.startswith('data/raw/'):
            parts = rel.split('/')
            key = '/'.join(parts[:3]) if len(parts) > 3 else rel
            r = raw[key]
            r['files'] += 1
            r['bytes'] += path.stat().st_size
            r['latest'] = max(filter(None, [r['latest'], path.stem]))
            continue
        blob = path.read_bytes()
        entry = {
            'path': rel,
            'ext': path.suffix.lstrip('.'),
            'bytes': len(blob),
            'sha256': hashlib.sha256(blob).hexdigest(),
            'last_commit': dates.get(rel),
            'twin': None,
            'layer': 'gold-legacy',
            'used_by_pages': sorted(used_by.get(rel, ())),
            'registry_items': sorted(set(reg_by_file.get(rel, []))),
            'has_metadata_fields': bool(META_KEYS.search(blob[:200000].decode('utf-8', 'replace'))),
            'parse': None,
            'shape': None,
        }
        twin = path.with_suffix('.json' if path.suffix == '.js' else '.js')
        if path.suffix in ('.js', '.json') and twin.exists():
            entry['twin'] = twin.relative_to(ROOT).as_posix()
        if path.suffix == '.json':
            try:
                entry['shape'] = shape_of(json.loads(blob.decode('utf-8')))
                entry['parse'] = 'json'
            except Exception as exc:  # noqa: BLE001 - recorded, not hidden
                entry['parse'] = f'error: {type(exc).__name__}'
        elif path.suffix == '.js':
            txt = blob.decode('utf-8', 'replace')
            m = re.match(r'\s*(?:/\*.*?\*/\s*|//[^\n]*\n\s*)*(?:window\.|var |const |let )([A-Za-z0-9_$.]+)\s*=\s*', txt, re.S)
            entry['global'] = m.group(1) if m else None
            entry['parse'] = 'js-assignment' if m else 'js-code'
        entries.append(entry)
    # Which pipeline scripts read or write each file (basename or data/-relative path).
    script_text = {p.relative_to(ROOT).as_posix(): p.read_text(encoding='utf-8', errors='replace')
                   for p in (ROOT / 'scripts').rglob('*') if p.is_file() and p.suffix in ('.py', '.sh', '.js', '.mjs', '.cjs')
                   and 'scripts/platform/' not in p.as_posix()}
    for e in entries:
        rel_in_data = e['path'][len('data/'):]
        stem = Path(e['path']).name
        parent = Path(rel_in_data).parent.as_posix()
        hits = [s for s, t in script_text.items() if rel_in_data in t or (len(stem) > 12 and stem in t)]
        if not hits and parent not in ('.', ''):
            # Folder read by glob (e.g. data/beer/demand/*.json): weaker, marked as such.
            leaf, top = parent.split('/')[-1], parent.split('/')[0]
            hits = [s + ' (folder)' for s, t in script_text.items()
                    if parent in t or (f"'{leaf}'" in t and top in t) or (f'"{leaf}"' in t and top in t)]
        e['used_by_scripts'] = hits[:20]
    # A .js twin is a browser wrapper of the .json: the JSON is the canonical copy.
    twin_used = {e['twin'] for e in entries if e['used_by_pages'] and e['twin']}
    for e in entries:
        if e['used_by_pages'] or e['path'] in twin_used:
            e['layer'] = 'gold' if e['ext'] == 'json' or not e['twin'] else 'gold-wrapper'
        elif e['used_by_scripts']:
            e['layer'] = 'silver'
        else:
            e['layer'] = 'unreferenced'
        if '/evidence' in e['path'] or e['path'].endswith('evidence.json'):
            e['layer'] = 'evidence'
    return entries, {k: v for k, v in sorted(raw.items())}


# ---------------------------------------------------------------- sources

def domain(url: str | None) -> str | None:
    m = re.match(r'https?://([^/]+)', url or '')
    return m.group(1).lower().removeprefix('www.') if m else None


def reliability_hint(url: str | None) -> str:
    d = domain(url) or ''
    for suffix, tier in TIER_TO_SOURCE_TIER_HINT.items():
        if d == suffix or d.endswith('.' + suffix) or d.endswith(suffix):
            return tier
    if d.endswith('.gov.vn') or d.endswith('.gov'):
        return 'Tier 1'
    return 'Unverified'


def build_sources(registry: dict, status: dict) -> list[dict]:
    feed_status = status.get('sources', {})
    out = []
    for it in registry['items']:
        src = it.get('source') or {}
        tier = it.get('tier')
        state = it.get('status')
        automation = AUTOMATION.get(tier, 'MANUAL_REVIEW_REQUIRED')
        if state == 'manual':
            automation = 'MANUAL_REVIEW_REQUIRED'
        elif state in ('todo', 'blocked'):
            automation = 'SOURCE_UNAVAILABLE' if state == 'blocked' else automation
        if it.get('runner') == 'vn':
            automation += '|LOCAL_ONLY_VN_IP'
        feeds = it.get('sources') or []
        fs = [feed_status[f] for f in feeds if f in feed_status]
        out.append({
            'source_id': it['id'],
            'source_name': src.get('name'),
            'source_url': src.get('url'),
            'domain': domain(src.get('url')),
            'reliability_tier_hint': reliability_hint(src.get('url')),
            'title': it.get('title'),
            'pipeline_tier': tier,
            'automation_class': automation,
            'registry_status': state,
            'update_frequency': (it.get('schedule') or {}).get('type'),
            'schedule': it.get('schedule'),
            'expected_publication_schedule': it.get('publication'),
            'access_method': 'script' if tier == 'A' else ('wi-mcp' if tier == 'B' else 'claude-read'),
            'responsible_adapter': it.get('how') or it.get('job'),
            'page': (it.get('where') or {}).get('page'),
            'blocks': (it.get('where') or {}).get('blocks') or [],
            'data_file': (it.get('where') or {}).get('file'),
            'feeds': feeds,
            'crawler_status': ('ok' if fs and all(f.get('status') == 'ok' for f in fs)
                               else ('error' if any(f.get('status') != 'ok' for f in fs) else None)),
            'latest_available_period': max((f.get('latest_observation') or '' for f in fs), default=None) or None,
            'last_successful_run': max((f.get('last_success_at') or '' for f in fs), default=None) or None,
            'fallback_source': None,
            'license_or_usage_restrictions': None,
        })
    return out


# ---------------------------------------------------------------- lineage

def build_lineage(pages, catalog, sources):
    by_page_blocks = collections.defaultdict(set)
    for p in pages:
        for b in p['blocks_static']:
            by_page_blocks[p['file']].add(b['block_id'])
    edges, impact = [], collections.defaultdict(lambda: {'pages': set(), 'blocks': set(), 'sources': set()})
    for s in sources:
        node_src = f"source:{s['source_id']}"
        if s['data_file']:
            f = s['data_file'].split('#')[0]
            edges.append({'from': node_src, 'to': f'file:{f}', 'kind': 'produces'})
            impact[f]['sources'].add(s['source_id'])
            if s['page']:
                impact[f]['pages'].add(s['page'])
            impact[f]['blocks'].update(s['blocks'])
        for b in s['blocks']:
            edges.append({'from': node_src, 'to': f"block:{s['page']}#{b}", 'kind': 'feeds_block'})
    for e in catalog:
        for page in e['used_by_pages']:
            edges.append({'from': f"file:{e['path']}", 'to': f'page:{page}', 'kind': 'loaded_by'})
            impact[e['path']]['pages'].add(page)
    for p in pages:
        for b in p['blocks_static']:
            edges.append({'from': f"page:{p['file']}", 'to': f"block:{p['file']}#{b['block_id']}", 'kind': 'contains'})
    impact_out = {k: {kk: sorted(vv) for kk, vv in v.items()} for k, v in sorted(impact.items())}
    return {'edges': edges, 'impact_by_data_file': impact_out}


# ---------------------------------------------------------------- main

def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(OUT))
    args = ap.parse_args(argv)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    release = read_json(DATA / 'site-release.json')
    registry = read_json(ROOT / 'updates' / 'registry.json')
    status = read_json(DATA / 'update-status.json')
    pages = [parse_page(p) for p in discover_pages(release['routes'])]
    catalog, raw = catalog_data(pages, registry['items'])
    sources = build_sources(registry, status)
    lineage = build_lineage(pages, catalog, sources)

    commit = git('rev-parse', 'HEAD')
    now = datetime.now(timezone.utc).isoformat(timespec='seconds')
    scripts = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'scripts').rglob('*') if p.is_file())
    tests = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / 'tests').rglob('*') if p.is_file())
    crawler_like = [s for s in scripts if re.search(r'(fetch|crawl|scrape|feed|ingest|capture|download)', s)]
    app_js = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob('*/app/*.js'))
    sector_pages = [p for p in pages if p['route'] != 'home']
    block_ids_with_registry = {(s['page'], b) for s in sources for b in s['blocks']}
    static_blocks = [(p['file'], b['block_id']) for p in pages for b in p['blocks_static']]

    inventory = {
        'generated_at': now,
        'commit': commit,
        'counts': {
            'routed_sector_pages': sum(1 for p in sector_pages if p['routed']),
            'unrouted_pages': sum(1 for p in pages if not p['routed']),
            'static_tabs': sum(len(p['tabs_static']) for p in pages),
            'static_blocks': len(static_blocks),
            'registry_blocks': len(block_ids_with_registry),
            'data_files': len(catalog),
            'data_files_json': sum(1 for e in catalog if e['ext'] == 'json'),
            'data_files_js': sum(1 for e in catalog if e['ext'] == 'js'),
            'data_files_by_layer': dict(collections.Counter(e['layer'] for e in catalog)),
            'raw_snapshot_folders': len(raw),
            'raw_snapshot_files': sum(r['files'] for r in raw.values()),
            'registry_items': len(sources),
            'scripts': len(scripts),
            'crawler_like_scripts': len(crawler_like),
            'tests': len(tests),
            'app_js_modules': len(app_js),
        },
        'technologies': {
            'frontend': 'Static HTML + vanilla JS, Chart.js 4.4.1 (cdnjs), data as window globals (data/*.js) and JSON',
            'pipeline': 'Python 3 scripts (scripts/), GitLab CI (.gitlab-ci.yml) refresh at 07:30/15:30 VN, launchd VN runner on Mac for VN-only sources',
            'tests': 'Python unittest/pytest (tests/test_*.py), Node (tests/*.cjs), Playwright (tests/site-navigation.cjs)',
            'hosting': 'GitHub Pages (synced from GitLab main by sync-github job)',
        },
        'pages': [{k: v for k, v in p.items() if k not in ('blocks_static',)} | {'static_block_count': len(p['blocks_static'])} for p in pages],
        'crawler_like_scripts': crawler_like,
    }
    chart_registry = {
        'generated_at': now, 'commit': commit,
        'note': 'Static markup only. JS-rendered charts are merged from data-platform/browser/CHART_INTEGRITY_REPORT.csv.',
        'blocks': [{'page': p['file'], 'route': p['route'], **b,
                    'registry_sources': sorted(s['source_id'] for s in sources if s['page'] == p['file'] and b['block_id'] in s['blocks'])}
                   for p in pages for b in p['blocks_static']],
        'registry_only_blocks': sorted(f'{pg}#{b}' for pg, b in block_ids_with_registry - set(static_blocks)),
    }
    files = {
        'SYSTEM_INVENTORY.json': inventory,
        'DATA_CATALOG.json': {'generated_at': now, 'commit': commit, 'files': catalog, 'raw_snapshots': raw},
        'CHART_REGISTRY.json': chart_registry,
        'SOURCE_REGISTRY.json': {'generated_at': now, 'commit': commit, 'derived_from': 'updates/registry.json + data/update-status.json', 'sources': sources},
        'DATA_LINEAGE.json': {'generated_at': now, 'commit': commit, **lineage},
    }
    for name, obj in files.items():
        (out / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (out / 'BASELINE_REPORT.md').write_text(baseline_md(inventory, catalog, sources, raw, status), encoding='utf-8')
    print(json.dumps(inventory['counts'], indent=1))
    return 0


def baseline_md(inv, catalog, sources, raw, status) -> str:
    c = inv['counts']
    auto = collections.Counter(s['automation_class'].split('|')[0] for s in sources)
    tiers = collections.Counter(s['pipeline_tier'] for s in sources)
    rel = collections.Counter(s['reliability_tier_hint'] for s in sources)
    feeds_bad = {k: v for k, v in status.get('sources', {}).items() if v.get('status') != 'ok'}
    unused = [e['path'] for e in catalog if e['layer'] == 'unreferenced']
    no_meta = sum(1 for e in catalog if e['ext'] == 'json' and not e['has_metadata_fields'])
    lines = [
        '# Baseline report (Phase 0)', '',
        f"- Generated: {inv['generated_at']}  ",
        f"- Base commit: `{inv['commit']}`  ",
        '- Regenerate: `python scripts/platform/inventory.py`', '',
        '## Counts (script-counted)', '',
        '| Item | Count |', '|---|---:|',
        *[f'| {k} | {v} |' for k, v in c.items()], '',
        '## Sources by pipeline tier', '',
        *[f'- {k}: {v}' for k, v in sorted(tiers.items(), key=lambda x: str(x[0]))], '',
        '## Automation class', '',
        *[f'- {k}: {v}' for k, v in auto.most_common()], '',
        '## Publisher reliability hint (domain-based, to be reviewed)', '',
        *[f'- {k}: {v}' for k, v in rel.most_common()], '',
        f"## Public feed status (data/update-status.json, run_at {status.get('run_at')})", '',
        f"- Feeds tracked: {len(status.get('sources', {}))}, not ok: {len(feeds_bad)}",
        *[f"  - {k}: {v.get('status')} — {v.get('error')}" for k, v in feeds_bad.items()], '',
        '## Data hygiene signals', '',
        f'- JSON files without any source/unit/updated metadata field: {no_meta}',
        f'- Data files referenced by no page, app script or pipeline script: {len(unused)} (orphan candidates — review, never auto-delete)',
        *[f'  - `{p}`' for p in unused[:40]],
        ('  - …' if len(unused) > 40 else ''), '',
        '## Pages', '',
        '| Route | File | Static tabs | Static blocks | Data scripts |', '|---|---|---:|---:|---:|',
        *[f"| {p['route'] or '(unrouted)'} | `{p['file']}` | {len(p['tabs_static'])} | {p['static_block_count']} | {len(p['data_scripts'])} |" for p in inv['pages']],
        '', 'Runtime chart counts, JS errors, load times and screenshots: see `data-platform/browser/`.',
        'Series coverage and missing periods: see `data-platform/quality/`.', '',
    ]
    return '\n'.join(lines)


if __name__ == '__main__':
    sys.exit(main())
