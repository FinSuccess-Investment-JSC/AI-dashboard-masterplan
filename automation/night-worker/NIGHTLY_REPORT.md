# Nightly report

## Run 1 — 2026-12-08 23:30 → 2026-12-09 ~01:30 ICT (local session, Remote Control)

Branch `data-platform-overhaul` (GitLab `origin`), base `2f70fabfd` (main 2026-12-08). Numbers below come from the
generated files, not estimates.

| # | Item | Result |
|---|---|---|
| 1 | Phase | P0 done; P1 triage done; P2 schema batch 1 done |
| 2 | Tasks completed | P0-inventory, P0-browser-baseline, P0-dq-engine, P2-schema-spec |
| 3 | Sectors audited | 30/30 routed pages (+ unrouted data files) — DQ engine + triage verdicts |
| 4 | Datasets audited | 888 data files scanned, 323 with time series, 38,033 series profiled |
| 5 | P0 / P1 / P2 / P3 open | 0 / 433 / 1,648 / 2,912 (19,696 triaged to INFO with a written reason) |
| 6 | P1 confirmed by triage | 40 CONFIRMED verdicts (+ next action each) — `data-platform/quality/triage/*.md` |
| 7 | Fixes shipped (with tests, browser-verified) | 5 correction records, `DATA_CORRECTIONS.csv`: profit-growth sign with loss base (25 copies, P0), ratios on negative equity/EBITDA (26 copies, P1), chart %Δ YoY by label (29 copies), NaN gantt bars (shipping, chloralkali) |
| 8 | Formula audit | 47 formulas: 19 OK, 11 BUG (8 fixed), 11 RISK, 5 diverged copies |
| 9 | Sources verified | 134 distinct URLs: 114 reachable, 2 × 404, 7 × 403, 4 walls (not bypassed) |
| 10 | Crawlers | not started (P3); existing tier-A feeds reused, CI refresh stalled since 12-04 |
| 11 | Schema | canonical v1.0.0; adapters over 70 legacy datasets / 19,752 records, value parity 100 % |
| 12 | Browser | 31/31 routes, 113 tabs, 639 sub-tab states, 4,245 cards; 0 JS exceptions after fixes |
| 13 | Tests | `tests/platform`: 35 Python pass; `formula_audit.test.cjs` 33 pass; existing JS tests pass |

### Blockers (user action)
- `P0-ci-refresh-stalled`: no `fisc-data-bot` commit on main since 2026-12-04 16:23 — check GitLab CI/CD › Schedules.
- `P0-cloud-execution`: unattended runs need a GitLab-runner job with a subscription token, or a GitHub exception.

### Next
1. P1 CONFIRMED items with highest page impact: Bank quarterly tables (167 rows), Nông nghiệp CAP Q3, Viễn thông MFS,
   Thép rebar/HRC monitors, fertilizer ZCE feed not in CI.
2. `P1-cf-da-zero` (depreciation coded 0 in some financials), F-SV-01, formula RISK review.
3. `P2-pilot-power` (canonical JSONL next to legacy file, parity + browser).
