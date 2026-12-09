# Checkpoint

Branch `data-platform-overhaul` on GitLab `origin`. Worktree used locally: `../wt-platform`.
Resume: read `NIGHT_WORKER_RULES.md`, then `python scripts/platform/task_queue.py status` and `… next`.

## 2026-12-09 — run 1 (local session, user PC on, Remote Control)
- Done: `P0-inventory` — `scripts/platform/inventory.py` → `data-platform/inventory/` (30 routed sector pages + 3 unrouted,
  248 static tab markers, 684 static blocks, 1056 data files: 262 gold / 96 gold wrappers / 653 silver / 24 evidence / 21 orphan
  candidates, 718 raw snapshots, 378 registry sources, 454 scripts, 106 crawler-like).
- Running: `P0-browser-baseline` (`scripts/platform/browser_smoke.py`), `P0-dq-engine` (`scripts/platform/dq_engine.py`).
- Blocked (user action):
  - `P0-ci-refresh-stalled`: no `fisc-data-bot` commit on `main` since 2026-12-04 16:23 +07 → check GitLab CI/CD › Schedules.
  - `P0-cloud-execution`: unattended runs need either GitLab runner + `claude -p` with a subscription token in a masked CI
    variable, or a GitHub `claude/` branch exception. Remote Control only works while the PC is on.
- Task queue: 50 tasks (per-sector DQ triage generated from discovered routes).

## 2026-12-09 ~01:30 — end of run 1
- Done: P0-inventory, P0-browser-baseline, P0-dq-engine, P2-schema-spec. P1 triage of all sectors (49 verdict files).
- Fixes: COR-0001..0005 in `data-platform/quality/DATA_CORRECTIONS.csv` (each with test + browser check).
- Open P1 = 433 rows = 40 CONFIRMED verdicts → per-sector tasks `P1-dq-*` are PAUSED with the count and next action.
- Review needed: `P1-cross-consistency` (canonical Brent/USDVND), formula RISK rows.
- Resume with `python scripts/platform/task_queue.py next`. Regenerate: inventory.py, dq_engine.py (≈60 s),
  schema_registry.py (≈5 s), cross_consistency.py (≈20 s), browser_smoke.py (≈45 min, background).

## 2026-12-09 ~07:00 — P1 fix batch 1
- Data fixes on branch `p1-data-fixes`, GitLab MR !166 (not merged): fertilizer ZCE + CI, valuation 900 sessions,
  oil customs 38 months + NSO 7 months (parser fixes + tests), DOSM rubber, Affinity TCE, Drewry WCI, Cát Lái 2024,
  HCMC Q3/2026, KCN 6M/Q2 segments, TNG 2025. 527 tests pass; 8 pages browser-checked.
- Reclassified with evidence (platform branch): bank/insurance legacy blocks hidden by embed (LEGACY_HIDDEN → P3),
  MFS annual-only, LTG delisted, VJS no longer quoted → P1 433 → 202 (before MR !166 is merged).
- Open, need user/source: NTL Q3 (only VNDirect has it; comparison uses stockanalysis — mixing sources needs a decision),
  CAP Q3 (not filed on VNDirect), SIP 6M/2026 PDF, Cát Lái 2025 (no primary source), 2026-03 oil import revision
  (1,476.29 vs stored 1,455.39), DRL Sep/Oct not published by company, steel rebar/HRC monitors (tier C manual),
  fuel annual 2025, FBX gaps (label only).
- After MR !166 merges: rebase this branch on main, rerun dq_engine.py, close verdicts that are now fixed.
- 2026-12-09 07:10: MR !166 merged into main (0f88553a, user request), synced to GitHub and live (release 20261208T234612Z-p1-data).
  Platform branch merged main (6e8e091). DQ after merge: P0 4 / P1 3,936 — almost all from new VLXD files on main, queued as P1-dq-new-vlxd-files.
- 2026-12-09 07:40: new VLXD files triaged (P1-dq-new-vlxd-files done); post-MR !166 verdicts (after-mr166.json).
  DQ now P0 0 / P1 122, all CONFIRMED with next_action: agri CAP Q3 (46), KCN balances Q2–Q3 (20), steel rebar monitor (20),
  fuel annual 2025 (12), HRC premium (8), NTL Q3 (8, source decision), HCMC USD-basis remnants (4), Cát Lái 2025, vn_power_daily solar.
- 2026-12-09 08:00: P1 batch 2 → MR !167 (p1-data-fixes-2, not merged): KCN balances KBC/NTC/LHG/SIP, VSA T4–T6/2026,
  input prices T5/2026, HRC premium T9–T10/2026. Verdicts: EVN solar split (definition change), VPA 2025 not published,
  fuel 2025 not disclosed / PV OIL PDF 403, CAP fiscal-year mismatch. DQ P1 119 before !167.
- Open: user decision on second source (WiData via capture) for CAP/NTL; VSA T7–T11 reports; HRC Nov (paywall);
  PV OIL BCTN 2025 manual read; GitLab refresh schedule still stopped since 2026-12-04.
