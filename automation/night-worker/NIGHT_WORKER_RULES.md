# Night worker — rules for every session

Read this first, then `CHECKPOINT.md`, then run `python scripts/platform/task_queue.py next`.

## Where the work lives
- Remote: GitLab `origin` (`gitlab.fisc.vn/finsuccess/AI-dashboard-masterplan`). Never push to the `github` remote.
- Branch: `data-platform-overhaul`. Always `git fetch origin && git rebase origin/data-platform-overhaul` before work.
  Merge `origin/main` into it only at the start of a run (the data bot commits to main daily).
- Never merge into `main`, never force-push, never deploy. Review happens through a GitLab Merge Request.

## Loop
1. `task_queue.py next` → resume a RUNNING task first, else the highest-priority runnable one.
   A live lock (< 6 h) means another session is working: stop.
2. `task_queue.py start <id>`; do ONE batch (one sector, one module, one adapter).
3. Validate + run the tests that the batch touches (`python -m pytest tests/platform` at least).
4. `task_queue.py batch <id> --done "<what>"` (or `done` when acceptance criteria are all met).
5. Regenerate inventory if data files changed: `python scripts/platform/inventory.py`.
6. Commit (message starts with `platform:`), push, then `git ls-remote origin data-platform-overhaul` must show the commit.
7. Append a line to `RUN_HISTORY.json` and update `CHECKPOINT.md` + `NIGHTLY_REPORT.md` with numbers from files, not estimates.
8. Next batch if quota allows. Push after every batch — usage limits stop sessions without warning.

## Data integrity (non-negotiable)
- No invented, interpolated, forecast-filled or placeholder values. Missing stays null with a reason.
- Never turn missing into 0; never join series of different definitions without a note.
- Fixes need the source document, before/after values in `data-platform/quality/DATA_CORRECTIONS.csv`, and a regression test.
- Outliers are signals, not proof. When unsure → `REVIEW_REQUIRED`, not an edit.
- UI: keep layout, charts, URLs, navigation. Duplicate/low-value charts → review list, never delete.

## Limits
- Do not enable extra usage or paid APIs, do not bypass CAPTCHA/paywall/login/429.
- Blocked task: `task_queue.py block <id> --note "<reason>"` and move to an independent task; never loop on it.
- Secrets only from CI variables / credential helper; never write tokens to files or logs.
- Model use: Sonnet subagents for mechanical batches, the main model for schema/migration decisions and P0 fixes; ≤ 3 agents at once.
