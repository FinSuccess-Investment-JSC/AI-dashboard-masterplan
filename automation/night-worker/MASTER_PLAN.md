# Data platform overhaul — master plan (condensed)

Source: the user's master task of 2026-12-08 ("FULL-SYSTEM DATA ENGINEERING, QUALITY ASSURANCE & AUTOMATION").
Goal: turn the sector dashboards into an investment research data platform — central catalog, per-observation
lineage, automatic detection of missing/wrong/stale data, verified automatic updates, browser-tested dashboards,
extensible to new sectors, resumable across sessions. Upgrade, not redesign: keep UI, URLs, charts and analysis.

| Phase | Content | Outputs (data-platform/…) |
|---|---|---|
| P0 Discovery | inventory, lineage, baseline, browser baseline, task queue, checkpointing, unattended execution | inventory/*, browser/*, automation/night-worker/* |
| P1 Data integrity | DQ engine over 100% of series, formula audit + tests, cross-sector consistency, source validation, evidence-backed P0/P1 fixes | quality/* (DATA_QUALITY_REPORT.md, *_ISSUES.csv, MISSING_PERIODS.csv, SOURCE_VALIDATION.csv, FORMULA_AUDIT.csv, DATA_CORRECTIONS.csv, DATA_COVERAGE_BY_SECTOR.csv) |
| P2 Schema | canonical observation schema, metric/unit/methodology registries, validators, read-only legacy adapters, pilots Điện → Dầu khí → VLXD with 100% parity, then batches | schema/* , MIGRATION_PARITY_REPORT.md |
| P3 Automation | one adapter interface on top of the existing `refresh_release.py`/`polling_policy.py`/`update_scheduler.py`, quarantine, last-known-good, revisions, backfill | crawler logs, revisions, quarantine |
| P4 QA | interaction + visual regression + performance, CI wiring | browser/* |
| P5 Monitoring | Data Operations Center (separate page) from real logs | ops page |
| P6 Final | full regression, before/after, GitLab MR (not merged) | final report |

Existing foundations reused (do not rebuild): `updates/registry.json` (378 source items with tier, schedule,
page/blocks/file), `data/update-status.json`, `scripts/refresh_release.py`, `scripts/polling_policy.py`,
`scripts/update_scheduler.py`, `scripts/check_evidence.py` + `data/*/evidence.json`, GitLab CI `refresh`/`hydro` jobs,
Mac launchd VN runner for VN-only sources (EVN reservoirs, FIA, Hanoi DoC).

Reference sector for format/flow: Điện (`Dien/`).
Rules: `NIGHT_WORKER_RULES.md`. Live state: `TASK_QUEUE.json`, `EXECUTION_STATE.json`, `CHECKPOINT.md`.
