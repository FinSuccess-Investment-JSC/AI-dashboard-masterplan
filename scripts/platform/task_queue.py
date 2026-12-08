#!/usr/bin/env python3
"""Persistent task queue for the data-platform overhaul (night worker).

State lives in automation/night-worker/ and is committed + pushed after every batch,
so any later session (local, GitLab runner or cloud) can resume without the chat.

    python scripts/platform/task_queue.py seed              # (re)build queue, keeps statuses
    python scripts/platform/task_queue.py next              # highest-priority runnable task
    python scripts/platform/task_queue.py start ID          # mark RUNNING + take the lock
    python scripts/platform/task_queue.py done ID --note "…" [--batch "…"]
    python scripts/platform/task_queue.py block ID --note "…"
    python scripts/platform/task_queue.py review ID --note "…"
    python scripts/platform/task_queue.py batch ID --done "…"   # record a finished batch
    python scripts/platform/task_queue.py status            # summary table
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NW = ROOT / 'automation' / 'night-worker'
QUEUE = NW / 'TASK_QUEUE.json'
STATE = NW / 'EXECUTION_STATE.json'
HISTORY = NW / 'RUN_HISTORY.json'
INVENTORY = ROOT / 'data-platform' / 'inventory' / 'SYSTEM_INVENTORY.json'
STATUSES = ('QUEUED', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED', 'BLOCKED', 'REVIEW_REQUIRED')
PRIORITY = {'P0': 0, 'P1': 1, 'P2': 2, 'P3': 3, 'P4': 4, 'P5': 5, 'P6': 6}
LOCK_TTL_HOURS = 6


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def load(path: Path, default):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def save(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def head() -> str:
    return subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def task(tid, phase, desc, priority, acceptance, deps=(), sector=None, tab=None, files=(), batches=()):
    return {
        'task_id': tid, 'phase': phase, 'sector_id': sector, 'tab_id': tab,
        'description': desc, 'priority': priority, 'status': 'QUEUED',
        'dependencies': list(deps), 'acceptance_criteria': list(acceptance),
        'affected_files': list(files), 'checkpoint': None,
        'completed_batches': [], 'remaining_batches': list(batches),
        'last_commit': None, 'retry_count': 0, 'blockers': [], 'updated_at': None,
    }


def blueprint() -> list[dict]:
    """The full plan. Sector tasks are generated from the discovered routes."""
    inv = load(INVENTORY, {'pages': []})
    sectors = [(p['route'], p['folder']) for p in inv['pages'] if p.get('route') and p['route'] != 'home']
    T = []
    # ---- Phase 0: discovery & baseline
    T += [
        task('P0-inventory', 'P0', 'Script-generated system inventory, data catalog, source registry, lineage, baseline report', 'P0',
             ['scripts/platform/inventory.py re-runnable', 'data-platform/inventory/* generated', 'counts come from script, not estimates'],
             files=['scripts/platform/inventory.py', 'data-platform/inventory/']),
        task('P0-browser-baseline', 'P0', 'Real-browser smoke + chart integrity baseline over every route and tab', 'P0',
             ['every route opened in Chromium', 'every tab activated', 'per-chart instance/blank/NaN check', 'report + screenshots'],
             files=['scripts/platform/browser_smoke.py', 'data-platform/browser/']),
        task('P0-dq-engine', 'P0', 'Re-runnable Data Quality Engine: series detection, coverage, missing periods, duplicates, staleness', 'P0',
             ['scripts/platform/dq_engine.py', 'unit tests pass', 'data-platform/quality/* generated', '3 spot-checks against raw files'],
             files=['scripts/platform/dq_engine.py', 'tests/platform/', 'data-platform/quality/']),
        task('P0-ci-refresh-stalled', 'P0', 'GitLab scheduled refresh: no fisc-data-bot commit since 2026-12-04 16:23 — check schedules/runner/REFRESH_ENABLED', 'P0',
             ['root cause known', 'refresh pipeline green again'], files=['.gitlab-ci.yml']),
        task('P0-cloud-execution', 'P0', 'Unattended execution when the user PC is off (GitLab runner + claude -p with subscription token, or cloud routine)', 'P0',
             ['user picked option', 'scheduled run verified with id + next run time', 'resume from checkpoint proven by an independent session'],
             files=['.gitlab-ci.yml', 'automation/night-worker/']),
    ]
    # ---- Phase 1: data integrity, one triage task per discovered sector
    for route, folder in sectors:
        T.append(task(f'P1-dq-{route}', 'P1', f'Triage DQ issues for {folder}: verify each P0/P1 against the source, fix with audit trail + regression test, else record reason',
                      'P1', ['every P0/P1 issue of the sector has a verdict', 'fixes logged in DATA_CORRECTIONS.csv with before/after + source',
                             'no fabricated or interpolated values', 'related tests pass'],
                      deps=['P0-dq-engine', 'P0-browser-baseline'], sector=route, files=[folder]))
    T += [
        task('P1-formula-audit', 'P1', 'Audit shared calc modules (data-math.js, industry-fin, peer-valuation, YoY/MoM/QoQ/TTM/CAGR/margins) + unit tests incl. missing/zero-denominator edge cases', 'P1',
             ['FORMULA_AUDIT.csv', 'tests for normal/missing/edge cases', 'no silent nearest-period fallback'], deps=['P0-inventory']),
        task('P1-cross-consistency', 'P1', 'Same-definition series across sectors (Brent, coal, USD/VND, steel price, power output) use one canonical dataset', 'P1',
             ['list of duplicated series with diff stats', 'canonical source chosen or kept separate with reason'], deps=['P0-dq-engine']),
        task('P1-source-validation', 'P1', 'Reachability + content check of every registry source URL; reliability tier review', 'P1',
             ['SOURCE_VALIDATION.csv for all registry items', 'no CAPTCHA/paywall bypass'], deps=['P0-inventory']),
    ]
    # ---- Phase 2: schema
    T += [
        task('P2-schema-spec', 'P2', 'Canonical schema spec + metric/unit/methodology registries + JSON-schema validators', 'P2',
             ['SCHEMA_SPEC.md', 'METRIC_REGISTRY.json', 'UNIT_REGISTRY.json', 'METHODOLOGY_REGISTRY.json', 'validator tests'], deps=['P0-dq-engine']),
        task('P2-legacy-adapters', 'P2', 'Read-only adapters legacy file → canonical observations (no change to frontend files)', 'P2',
             ['adapters for every detected shape', 'round-trip parity test'], deps=['P2-schema-spec']),
        task('P2-pilot-power', 'P2', 'Pilot migration Điện (reference sector): canonical observations + parity report', 'P2',
             ['MIGRATION_PARITY_REPORT.md 100% points match', 'charts unchanged in browser test', 'rollback documented'], deps=['P2-legacy-adapters'], sector='power'),
        task('P2-pilot-oil', 'P2', 'Pilot migration Dầu khí (daily/weekly market series)', 'P2', ['parity 100%', 'charts unchanged'], deps=['P2-pilot-power'], sector='oil'),
        task('P2-pilot-materials', 'P2', 'Pilot migration VLXD (quarterly regional prices, PDF sources)', 'P2', ['parity 100%', 'charts unchanged'], deps=['P2-pilot-power'], sector='materials'),
    ]
    # ---- Phase 3: automation on top of the existing refresh_release / update_scheduler
    T += [
        task('P3-framework', 'P3', 'Unify existing feeds behind one adapter interface (discover/fetch/parse/normalize/validate/persist/report), reuse refresh_release.py + polling_policy.py', 'P3',
             ['no regression in existing tier-A feeds', 'fetch log with status/hash/size'], deps=['P2-schema-spec']),
        task('P3-quarantine-revisions', 'P3', 'Quarantine failed validations, keep last-known-good, record revisions (old/new/diff)', 'P3',
             ['quarantine test', 'revision log test'], deps=['P3-framework']),
        task('P3-backfill-gaps', 'P3', 'Backfill missing periods found by DQ engine for automatable sources, sector by sector', 'P3',
             ['each backfilled point has source + retrieved_at', 'coverage before/after'], deps=['P3-framework', 'P0-dq-engine']),
    ]
    # ---- Phase 4-6
    T += [
        task('P4-interaction-visual', 'P4', 'Interaction tests (filters, legends, tickers, period selectors) + visual regression at 1920/1440/1366/tablet/mobile', 'P4',
             ['baseline screenshots', 'diff tool distinguishes data vs layout change'], deps=['P0-browser-baseline']),
        task('P4-ci', 'P4', 'Wire platform tests into GitLab CI (fast tests every push, browser suite nightly)', 'P4',
             ['CI job green', 'runner time budget respected'], deps=['P0-browser-baseline', 'P0-dq-engine']),
        task('P5-ops-center', 'P5', 'Data Operations Center page (separate, not in sector nav) built from inventory/DQ/browser outputs', 'P5',
             ['all KPIs computed from logs', 'drill-down system→sector→chart→dataset→source'], deps=['P0-dq-engine', 'P0-browser-baseline']),
        task('P6-final', 'P6', 'Full regression, before/after report, Merge Request on GitLab for review', 'P6',
             ['full suite run', 'final report with implemented/verified/blocked split', 'MR opened, not merged'], deps=['P4-ci', 'P5-ops-center']),
    ]
    return T


def cmd_seed(_):
    old = {t['task_id']: t for t in load(QUEUE, {'tasks': []})['tasks']}
    tasks = []
    for t in blueprint():
        prev = old.get(t['task_id'])
        if prev:  # keep progress, refresh definition
            for k in ('status', 'checkpoint', 'completed_batches', 'remaining_batches', 'last_commit', 'retry_count', 'blockers', 'updated_at'):
                t[k] = prev.get(k, t[k])
        tasks.append(t)
    for tid, prev in old.items():  # never drop a task silently
        if tid not in {t['task_id'] for t in tasks}:
            prev['status'] = prev.get('status') if prev.get('status') == 'COMPLETED' else 'PAUSED'
            tasks.append(prev)
    save(QUEUE, {'updated_at': now(), 'tasks': tasks})
    print(f'{len(tasks)} tasks')


def _find(q, tid):
    for t in q['tasks']:
        if t['task_id'] == tid:
            return t
    sys.exit(f'unknown task {tid}')


def runnable(q):
    done = {t['task_id'] for t in q['tasks'] if t['status'] == 'COMPLETED'}
    return sorted((t for t in q['tasks'] if t['status'] in ('QUEUED', 'PAUSED') and set(t['dependencies']) <= done),
                  key=lambda t: (PRIORITY.get(t['priority'], 9), t['task_id']))


def cmd_next(_):
    q = load(QUEUE, {'tasks': []})
    st = load(STATE, {})
    lock = st.get('lock')
    if lock:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(lock['since'])).total_seconds() / 3600
        if age < LOCK_TTL_HOURS:
            print(json.dumps({'locked_by': lock}, ensure_ascii=False))
            return
    running = [t for t in q['tasks'] if t['status'] == 'RUNNING']
    if running:  # interrupted session: resume it first
        print(json.dumps({'resume': running[0]}, ensure_ascii=False, indent=1))
        return
    r = runnable(q)
    print(json.dumps({'next': r[0] if r else None}, ensure_ascii=False, indent=1))


def _set(args, status):
    q = load(QUEUE, {'tasks': []})
    t = _find(q, args.id)
    t['status'] = status
    t['updated_at'] = now()
    t['last_commit'] = head()
    note = getattr(args, 'note', None)
    if note:
        if status == 'BLOCKED':
            t['blockers'].append({'at': now(), 'note': note})
        t['checkpoint'] = note
    if status == 'FAILED':
        t['retry_count'] += 1
    if getattr(args, 'batch', None):
        t['completed_batches'].append({'at': now(), 'batch': args.batch, 'commit': head()})
        if args.batch in t['remaining_batches']:
            t['remaining_batches'].remove(args.batch)
    q['updated_at'] = now()
    save(QUEUE, q)
    st = load(STATE, {})
    if status == 'RUNNING':
        st['lock'] = {'task_id': t['task_id'], 'since': now(), 'host': args.host}
        st['current_task'] = t['task_id']
    elif st.get('lock', {}).get('task_id') == t['task_id']:
        st.pop('lock', None)
        st['current_task'] = None
    st['last_update'] = now()
    st['last_commit'] = head()
    save(STATE, st)
    print(f"{t['task_id']} -> {status}")


def cmd_batch(args):
    q = load(QUEUE, {'tasks': []})
    t = _find(q, args.id)
    t['completed_batches'].append({'at': now(), 'batch': args.done, 'commit': head()})
    if args.done in t['remaining_batches']:
        t['remaining_batches'].remove(args.done)
    t['checkpoint'] = args.done
    t['updated_at'] = now()
    save(QUEUE, q)
    print('batch recorded')


def cmd_status(_):
    q = load(QUEUE, {'tasks': []})
    from collections import Counter
    c = Counter(t['status'] for t in q['tasks'])
    print(dict(c))
    for t in q['tasks']:
        if t['status'] != 'QUEUED':
            print(f"{t['status']:<16} {t['task_id']:<28} {t.get('checkpoint') or ''}"[:160])


def main(argv=None):
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('seed')
    sub.add_parser('next')
    sub.add_parser('status')
    for name in ('start', 'done', 'block', 'review', 'fail', 'pause'):
        p = sub.add_parser(name)
        p.add_argument('id')
        p.add_argument('--note')
        p.add_argument('--batch')
        p.add_argument('--host', default='local')
    b = sub.add_parser('batch')
    b.add_argument('id')
    b.add_argument('--done', required=True)
    args = ap.parse_args(argv)
    mapping = {'start': 'RUNNING', 'done': 'COMPLETED', 'block': 'BLOCKED', 'review': 'REVIEW_REQUIRED', 'fail': 'FAILED', 'pause': 'PAUSED'}
    if args.cmd in mapping:
        _set(args, mapping[args.cmd])
    else:
        {'seed': cmd_seed, 'next': cmd_next, 'status': cmd_status, 'batch': cmd_batch}[args.cmd](args)


if __name__ == '__main__':
    main()
