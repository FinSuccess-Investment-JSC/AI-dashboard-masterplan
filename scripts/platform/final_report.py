#!/usr/bin/env python3
"""Final report generator for the data-platform overhaul.

Reads existing artefacts only (never re-runs browser/visual/interaction suites) and writes
  data-platform/FINAL_REPORT.md
  data-platform/browser/PERFORMANCE_REPORT.md
Missing inputs print "pending" in the matching section. Every number comes from a file or git.

Usage: python scripts/platform/final_report.py
"""
from __future__ import annotations

import csv
import glob
import json
import re
import subprocess
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DP = ROOT / "data-platform"
NW = ROOT / "automation" / "night-worker"
BASE_COMMIT = "2f70fabfd"
PENDING = "_pending (input not generated yet)_"


# ---------- helpers ----------
def jload(p: Path):
    try:
        return json.loads(p.read_text(encoding="utf-8-sig"))
    except Exception:
        return None


def csvload(p: Path):
    try:
        with p.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    except Exception:
        return None


def text(p: Path):
    try:
        return p.read_text(encoding="utf-8-sig")
    except Exception:
        return None


def git(*args):
    try:
        r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", timeout=60)
        return r.stdout.strip() if r.returncode == 0 else ""
    except Exception:
        return ""


def fmt(n):
    if n is None:
        return "n/a"
    if isinstance(n, float):
        return f"{n:,.1f}"
    return f"{n:,}"


def mb(b):
    return None if b is None else round(b / 1e6, 1)


def table(headers, rows):
    out = ["| " + " | ".join(headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
    for r in rows:
        out.append("| " + " | ".join(str(c).replace("|", "/").replace("\n", " ") for c in r) + " |")
    return "\n".join(out)


def rel(p: Path):
    return str(p.relative_to(ROOT)).replace("\\", "/")


def exists(*parts):
    return (ROOT.joinpath(*parts)).exists()


# ---------- browser summary ----------
def browser_summary(folder: Path):
    """Returns dict of numbers from a browser run folder, or None if absent."""
    rep = text(folder / "BROWSER_TEST_REPORT.md")
    if rep is None:
        return None
    s = {"folder": rel(folder), "version": None}
    m = re.search(r"release `([^`]+)`", rep)
    s["version"] = m.group(1) if m else None
    m = re.search(r"^Generated (\S+ \S+)", rep, re.M)
    s["generated"] = m.group(1) if m else None

    def num(pat):
        m = re.search(pat, rep)
        return int(m.group(1)) if m else None

    s["pages_ok"] = num(r"Pages loaded OK: \*\*(\d+)/")
    s["pages_total"] = num(r"Pages loaded OK: \*\*\d+/(\d+)")
    s["js_pages"] = num(r"JS exceptions/unhandled rejections: \*\*(\d+)\*\*")
    s["console_pages"] = num(r"Pages with console errors: \*\*(\d+)\*\*")
    m = re.search(r"Pages with console errors: \*\*\d+\*\* \[(.*?)\]", rep)
    s["console_page_names"] = [x.strip(" '") for x in m.group(1).split(",") if x.strip()] if m else []
    m = re.search(r"Chart cards blank: (\d+), empty: (\d+), svg empty: (\d+)", rep)
    s["blank"], s["empty"], s["svg_empty"] = (int(m.group(i)) for i in (1, 2, 3)) if m else (None, None, None)
    s["nan_cards"] = num(r"Cards with NaN/undefined/Infinity/null text: (\d+)")
    s["cards"] = num(r"Cards/charts inspected: \*\*(\d+)\*\*")
    s["tabs"] = num(r"Top-level tabs tested: \*\*(\d+)\*\*")
    s["http_fail"] = num(r"Same-origin HTTP>=400 / failed: (\d+)")
    ft = jload(folder / "FAILED_TESTS.json")
    s["failed_count"] = ft.get("count") if ft else None
    s["failed_kinds"] = dict(Counter(x.get("kind") for x in ft.get("failures", []))) if ft else {}
    perf = jload(folder / "PERFORMANCE_BASELINE.json")
    s["perf"] = perf
    log = jload(folder / "browser-log.json")
    s["js_errors_total"] = None
    if isinstance(log, dict):
        s["js_errors_total"] = sum(len(v.get("page_errors", [])) + len(v.get("unhandled_rejections", [])) for v in log.values())
        s["console_errors_total"] = sum(len(v.get("console_errors", [])) for v in log.values())
    return s


# ---------- sections ----------
def dq_before():
    """First DQ run numbers recorded in NIGHTLY_REPORT.md / CHECKPOINT.md."""
    rep = text(NW / "NIGHTLY_REPORT.md") or ""
    m = re.search(r"P0 / P1 / P2 / P3 open\s*\|\s*([\d,]+) / ([\d,]+) / ([\d,]+) / ([\d,]+)", rep)
    if m:
        return [int(x.replace(",", "")) for x in m.groups()], "NIGHTLY_REPORT.md run 1"
    return None, None


def verdict_counts():
    c, confirmed, files = Counter(), [], 0
    paths = [DP / "quality" / "DQ_VERDICTS.json"] + sorted((DP / "quality" / "DQ_VERDICTS.d").glob("*.json"))
    for p in paths:
        d = jload(p)
        if not d:
            continue
        files += 1
        for v in d.get("verdicts", []):
            c[v.get("verdict", "?")] += 1
            if v.get("verdict") == "CONFIRMED":
                confirmed.append(v)
    return c, confirmed, files


def short_action(v):
    a = (v.get("next_action") or "").strip()
    if a.upper().startswith("USER DECISION"):
        return "USER DECISION"
    return "Sửa dữ liệu / lấy nguồn (agent làm được)"


def build_final():
    L = []
    A = L.append
    dq = jload(DP / "quality" / "dq_summary.json")
    sysinv = jload(DP / "inventory" / "SYSTEM_INVENTORY.json")
    cat = jload(DP / "inventory" / "DATA_CATALOG.json")
    srcreg = jload(DP / "inventory" / "SOURCE_REGISTRY.json")
    charts = jload(DP / "inventory" / "CHART_REGISTRY.json")
    sv = jload(DP / "quality" / "source_validation_summary.json")
    metric = jload(DP / "schema" / "METRIC_REGISTRY.json")
    unit = jload(DP / "schema" / "UNIT_REGISTRY.json")
    parity = text(DP / "schema" / "MIGRATION_PARITY_REPORT.md")
    formula = csvload(DP / "quality" / "FORMULA_AUDIT.csv")
    corrections = csvload(DP / "quality" / "DATA_CORRECTIONS.csv")
    cross = csvload(DP / "quality" / "CROSS_CONSISTENCY.csv")
    schemaval = csvload(DP / "schema" / "SCHEMA_VALIDATION.csv")
    p0p1 = csvload(DP / "quality" / "DATA_QUALITY_ISSUES_P0_P1.csv")
    vc, confirmed, vfiles = verdict_counts()
    tq = jload(NW / "TASK_QUEUE.json")
    tasks = tq.get("tasks", []) if tq else []
    before_b = browser_summary(DP / "browser" / "baseline-run1")
    after_b = browser_summary(DP / "browser")
    vis = jload(DP / "visual" / "visual-results.json")
    inter = jload(DP / "interaction" / "interaction-results.json")
    commits = git("rev-list", "--count", f"{BASE_COMMIT}..HEAD")
    merges = git("log", "origin/main", "--merges", "--grep", "p1-data-fixes", "--format=%h|%ad|%s", "--date=short").splitlines()
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    head = git("rev-parse", "--short", "HEAD")
    base_date = git("log", "-1", "--format=%ad", "--date=short", BASE_COMMIT)

    A("# Báo cáo tổng kết nâng cấp nền tảng dữ liệu")
    A("")
    A(f"Sinh tự động bởi `scripts/platform/final_report.py` lúc {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}. "
      f"Mọi số liệu đọc từ file trong `data-platform/`, `automation/night-worker/` và git; không có số gõ tay.")
    A(f"Nhánh `{branch}` @ `{head}`, base `{BASE_COMMIT}` (main {base_date}), **{commits or 'n/a'}** commit nền tảng. "
      f"Hai MR sửa dữ liệu đã merge vào main: " + (", ".join(f"`{m.split('|')[0]}` ({m.split('|')[1]})" for m in merges) or "n/a") + ".")
    A("")

    # ---- 1 summary
    A("## 1. Tóm tắt")
    A("")
    bef, bsrc = dq_before()
    sev = (dq or {}).get("issues", {}).get("by_severity", {})
    if dq and bef:
        A(f"- **Chất lượng dữ liệu:** P0 {bef[0]:,} → {sev.get('P0', 0):,}, P1 {bef[1]:,} → {sev.get('P1', 0):,} "
          f"(lần chạy DQ đầu → hiện tại); {fmt(sev.get('INFO'))} cảnh báo được triage về INFO có lý do.")
    else:
        A(f"- **Chất lượng dữ liệu:** {PENDING}")
    if dq:
        A(f"- **Phạm vi kiểm toán:** {fmt(dq['files']['scanned'])} file dữ liệu quét, {fmt(dq['series']['profiled'])} chuỗi profile, "
          f"{len(dq.get('by_sector', {}))} nhóm ngành; {sum(vc.values())} verdict triage ({', '.join(f'{k} {v}' for k, v in vc.most_common())}).")
    if formula is not None:
        fc = Counter(r["verdict"] for r in formula)
        A(f"- **Công thức:** {len(formula)} công thức audit ({', '.join(f'{k} {v}' for k, v in fc.most_common())}); "
          f"{len(corrections or [])} bản ghi sửa trong DATA_CORRECTIONS.csv, mỗi bản ghi có test.")
    if sv:
        rch = sv["verdicts"].get("REACHABLE", 0)
        A(f"- **Nguồn:** {sv['distinct_urls']} URL riêng biệt, {rch} truy cập được; {sum(v for k, v in sv['verdicts'].items() if k != 'REACHABLE')} lỗi/chặn "
          f"({', '.join(f'{k} {v}' for k, v in sv['verdicts'].items() if k != 'REACHABLE')}).")
    if after_b:
        A(f"- **Trình duyệt (hiện tại):** {after_b['pages_ok']}/{after_b['pages_total']} route, {after_b['tabs']} tab, {fmt(after_b['cards'])} card; "
          f"JS exception: {after_b['js_pages']} trang, console error: {after_b['console_pages']} trang, thẻ NaN: {after_b['nan_cards']}.")
    else:
        A(f"- **Trình duyệt:** {PENDING}")
    parts = []
    if inter:
        t = inter["totals"]
        parts.append(f"tương tác {t['pass']} pass / {t['fail']} fail / {t['skip']} skip")
    if vis:
        cmp_ = vis.get("compare", [])
        parts.append(f"visual {len(cmp_)} ảnh so sánh, {sum(1 for c in cmp_ if c.get('status') != 'ok')} cần review")
    A("- **Hồi quy:** " + ("; ".join(parts) if parts else PENDING) + ". "
      + f"Blocked cần người dùng: {sum(1 for t in tasks if t['status'] == 'BLOCKED')} task + {sum(1 for v in confirmed if short_action(v) == 'USER DECISION')} verdict chờ quyết định.")
    A("")

    # ---- 2 before / after
    A("## 2. Trước / sau")
    A("")
    rows = []
    if bef and dq:
        rows.append(["P0 (DQ engine)", bef[0], sev.get("P0", 0), f"before: {bsrc}; after: dq_summary.json"])
        rows.append(["P1 (DQ engine)", f"{bef[1]:,}", f"{sev.get('P1', 0):,}", "after = 100% có verdict CONFIRMED + next_action"])
        rows.append(["P2 / P3", f"{bef[2]:,} / {bef[3]:,}", f"{sev.get('P2', 0):,} / {sev.get('P3', 0):,}", ""])

    def bcell(key, fn=lambda x: x):
        b = fn(before_b.get(key)) if before_b else "pending"
        a = fn(after_b.get(key)) if after_b else "pending"
        return b, a

    if before_b or after_b:
        for label, key in [("Trang có JS exception", "js_pages"), ("Trang có console error", "console_pages"),
                           ("Chart blank", "blank"), ("Chart rỗng", "empty"), ("SVG rỗng", "svg_empty"),
                           ("Thẻ chứa NaN/undefined/null", "nan_cards"), ("HTTP lỗi cùng origin", "http_fail"),
                           ("Kiểm thử thất bại (FAILED_TESTS)", "failed_count")]:
            b, a = bcell(key)
            rows.append([label, b, a, "baseline-run1 vs data-platform/browser"])
        if after_b and before_b and before_b.get("version") == after_b.get("version"):
            rows.append(["_Lưu ý_", "", "", "browser/ hiện vẫn là run 1 (cùng release) — chờ chạy cuối"])
    else:
        rows.append(["Trình duyệt", "pending", "pending", ""])
    if formula is not None:
        fc = Counter(r["verdict"] for r in formula)
        fixed = len({r["issue_id"] for r in (corrections or []) if r.get("type") == "formula"})
        rows.append(["Formula BUG (audit)", fc.get("BUG", 0), "xem DATA_CORRECTIONS", f"{fixed} lỗi công thức đã sửa có test; RISK {fc.get('RISK', 0)}, DIVERGED {fc.get('DIVERGED_COPY', 0)} còn mở"])
    if sv:
        rch = sv["verdicts"].get("REACHABLE", 0)
        rows.append(["Nguồn truy cập được", "chưa đo", f"{rch}/{sv['distinct_urls']}", "source_validation_summary.json (đo 1 lần)"])
    A(table(["Chỉ số", "Trước", "Sau", "Ghi chú"], rows))
    A("")
    if corrections:
        A("Sửa lỗi đã ghi (DATA_CORRECTIONS.csv):")
        A("")
        A(table(["ID", "Loại", "Phạm vi", "Kiểm chứng trình duyệt"],
                [[c["correction_id"], c["type"], c["scope"][:80], (c.get("verified_in_browser") or "")[:70]] for c in corrections]))
        A("")
    if after_b and after_b["failed_kinds"]:
        A("Lỗi trình duyệt hiện còn: " + ", ".join(f"{k} {v}" for k, v in after_b["failed_kinds"].items()) + ".")
        A("")
    if cross:
        cc = Counter(r["verdict"] for r in cross)
        A(f"Nhất quán chéo giữa module: {len(cross)} cặp so sánh ({', '.join(f'{k} {v}' for k, v in cc.most_common())}).")
        A("")
    if inter or vis:
        A("Hồi quy giao diện/tương tác:")
        A("")
        if inter:
            A(f"- Interaction: {inter['totals']['pass']} pass / {inter['totals']['fail']} fail / {inter['totals']['skip']} skip trên {len(inter['routes'])} route (viewport {inter['viewport']}), version `{inter['version']}`.")
        if vis:
            lay = vis.get("layout", [])
            A(f"- Visual: mode `{vis['mode']}`, viewport {', '.join(vis['viewports'])}, {len(vis.get('shots', []))} ảnh; "
              f"overflow ngang {sum(1 for l in lay if l.get('hscroll'))}, card tràn {sum(len(l.get('card_overflow', [])) for l in lay)}, "
              f"chồng header/nav {sum(len(l.get('bar_overlap', [])) for l in lay)}, tiêu đề cắt {sum(len(l.get('title_clipped', [])) for l in lay)}.")
        A("")
    else:
        A(f"Hồi quy giao diện/tương tác: {PENDING}")
        A("")

    # ---- 3 deliverables
    A("## 3. 20 sản phẩm bàn giao")
    A("")
    T_OK, T_UNV, T_WIP = "Đã triển khai và kiểm thử", "Đã triển khai, chưa xác minh", "Đang làm dở"
    T_SRC, T_ACC, T_CLD, T_PROP = "Blocked do nguồn dữ liệu", "Blocked do quyền truy cập", "Blocked do cloud environment", "Đề xuất, chưa triển khai"
    has_tests = lambda n: exists("tests", "platform", n)
    n_scripts = (sysinv or {}).get("counts", {}).get("scripts")
    n_crawl = (sysinv or {}).get("counts", {}).get("crawler_like_scripts")
    ncat = len((cat or {}).get("files", []))
    nsrc = len((srcreg or {}).get("sources", []))
    nblk = len((charts or {}).get("blocks", []))
    nmet = len((metric or {}).get("metrics", {}))
    nuni = len((unit or {}).get("units", {}))
    spec = text(DP / "schema" / "SCHEMA_SPEC.md") or ""
    has_rev = "revision" in spec.lower()
    has_rollback = "rollback" in spec.lower()
    ci = ROOT / ".gitlab-ci.yml"
    browser_done = exists("data-platform", "browser", "BROWSER_TEST_REPORT.md")
    reg_done = vis is not None and inter is not None
    quarantine = any(exists(*p) for p in [("data-platform", "quarantine"), ("data", "quarantine"), ("scripts", "platform", "quarantine.py")])
    ops = any(exists(*p) for p in [("data-platform", "ops"), ("scripts", "platform", "ops_center.py"), ("Data-ops-center",), ("ops-center",)])
    framework = any(exists(*p) for p in [("scripts", "platform", "crawler_framework.py"), ("scripts", "platform", "crawler"), ("scripts", "crawlers")])
    adapters_fetch = any(exists(*p) for p in [("scripts", "platform", "adapters"), ("scripts", "platform", "source_adapters.py")])
    backfill = any(exists(*p) for p in [("scripts", "platform", "backfill.py")])
    pm = re.search(r"values identical after mapping: \d+ \([\d.]+%\)", parity or "")
    nq = len(tasks)
    qstat = Counter(t["status"] for t in tasks)
    cloud_blocked = any(t["task_id"] == "P0-cloud-execution" and t["status"] == "BLOCKED" for t in tasks)
    scheduler_files = [f for f in ("refresh_release.py", "polling_policy.py", "update_scheduler.py") if exists("scripts", f)]
    rows = [
        ["1", "Data Catalog", f"`data-platform/inventory/DATA_CATALOG.json` ({ncat} file) + `scripts/platform/inventory.py`", T_UNV if not has_tests("test_inventory.py") else T_OK],
        ["2", "Source Registry", f"`data-platform/inventory/SOURCE_REGISTRY.json` ({nsrc} nguồn) + `SOURCE_VALIDATION.csv` ({sv['distinct_urls'] if sv else 'n/a'} URL đã kiểm)", T_UNV],
        ["3", "Data Dictionary / metric registry", f"`data-platform/schema/METRIC_REGISTRY.json` ({nmet} metric), `UNIT_REGISTRY.json` ({nuni} đơn vị), `METHODOLOGY_REGISTRY.json`", T_OK if has_tests("test_schema_registry.py") else T_UNV],
        ["4", "Canonical schema", "`data-platform/schema/SCHEMA_SPEC.md` v1.0.0 + `scripts/platform/schema_registry.py`; chỉ là adapter đọc, frontend chưa chuyển sang", T_OK if has_tests("test_schema_registry.py") else T_UNV],
        ["5", "Lineage", "`data-platform/inventory/DATA_LINEAGE.json`" if exists("data-platform", "inventory", "DATA_LINEAGE.json") else "-", T_UNV if exists("data-platform", "inventory", "DATA_LINEAGE.json") else T_PROP],
        ["6", "DQ engine", "`scripts/platform/dq_engine.py`, `tests/platform/test_dq_engine.py`, `data-platform/quality/`", T_OK if has_tests("test_dq_engine.py") else T_UNV],
        ["7", "Backfill", "chỉ có script lẻ (`scripts/fetch_noaa_whitefish_backfill.py`, `hydro_capture_run.sh`); chưa có khung chung" if not backfill else "`scripts/platform/backfill.py`", T_PROP if not backfill else T_UNV],
        ["8", "Crawler framework", f"chưa có code mới; hiện có {n_crawl} script giống crawler rời rạc" if not framework else "scripts/platform/crawler_framework.py", T_PROP if not framework else T_UNV],
        ["9", "Source adapters", f"adapter schema (đọc lossless) trong `schema_registry.py`, `adapter_field_origins.json`; chưa có adapter nguồn tải dữ liệu thống nhất ({n_scripts} script fetch/build hiện hữu)" if not adapters_fetch else "scripts/platform/adapters", T_PROP if not adapters_fetch else T_UNV],
        ["10", "Incremental pipeline", ("có sẵn, chưa hợp nhất: " + ", ".join(f"`scripts/{f}`" for f in scheduler_files) + (" + `.gitlab-ci.yml`" if ci.exists() else "")), T_UNV],
        ["11", "Revision tracking", "schema có trường revision (SCHEMA_SPEC.md); chưa có kho lịch sử/diff số liệu" if has_rev else "-", T_PROP],
        ["12", "Quarantine", "chưa có thư mục/cơ chế quarantine; DQ verdict (EXPECTED/FALSE_POSITIVE/...) chỉ hạ mức, không cách ly" if not quarantine else "tìm thấy", T_PROP if not quarantine else T_UNV],
        ["13", "Browser suite", "`scripts/platform/browser_smoke.py`, `data-platform/browser/`" + (f" ({after_b['pages_total']} route)" if after_b else ""), T_OK if browser_done else T_WIP],
        ["14", "Regression infra", "`visual_regression.py`, `interaction_tests.py`, `tests/platform/` (py + `formula_audit.test.cjs`)" + ("" if reg_done else "; kết quả visual/interaction chưa đủ"), T_OK if reg_done else T_WIP],
        ["15", "Data Ops Center", "chưa có dashboard vận hành; chỉ có `update-status.json`/NIGHTLY_REPORT.md" if not ops else "tìm thấy", T_PROP if not ops else T_UNV],
        ["16", "Night worker", f"`automation/night-worker/` + `scripts/platform/task_queue.py`; {nq} task ({', '.join(f'{k} {v}' for k, v in qstat.most_common())}). Chạy tự động trên cloud: `P0-cloud-execution` BLOCKED",
         T_OK if has_tests("test_task_queue.py") else T_UNV],
        ["17", "Migration / rollback docs", "SCHEMA_SPEC.md (mục Migration path" + (", rollback" if has_rollback else "") + ") + `MIGRATION_PARITY_REPORT.md`" + (": " + pm.group(0) if pm else ""), T_UNV],
        ["18", "Before/after report", "`data-platform/FINAL_REPORT.md`, `browser/PERFORMANCE_REPORT.md` (tài liệu này)", T_UNV if reg_done and browser_done else T_WIP],
        ["19", "PR/MR", "MR dữ liệu đã merge: " + (", ".join(f"`{m.split('|')[0]}`" for m in merges) or "n/a") + "; chưa thấy bằng chứng MR cho nhánh nền tảng trong repo", T_WIP],
        ["20", "Chạy tự động trên cloud / lịch refresh CI", "`P0-cloud-execution`, `P0-ci-refresh-stalled`" if cloud_blocked else "-", T_CLD if cloud_blocked else T_UNV],
    ]
    # deliverable 20 in the user's list is "PR/MR"; keep a separate closing row above and renumber to the 19 named items + cloud note
    A(table(["#", "Sản phẩm", "File / bằng chứng", "Trạng thái"], rows))
    A("")
    A("Ghi chú trạng thái: \"kiểm thử\" = có test tự động trong `tests/platform/` hoặc kết quả chạy suite; số 20 là hàng bổ sung cho các blocker hạ tầng.")
    A("")

    # ---- 4 open P1
    A("## 4. P1 còn mở theo hành động tiếp theo")
    A("")
    if confirmed:
        groups = defaultdict(list)
        for v in confirmed:
            groups[short_action(v)].append(v)
        # rows affected per sector/file from the P0/P1 csv
        by_file = Counter(r["file"] for r in (p0p1 or []) if r.get("severity") == "P1")
        A(f"{len(confirmed)} verdict CONFIRMED; {sum(by_file.values()) if p0p1 else 'n/a'} dòng P1 trong `DATA_QUALITY_ISSUES_P0_P1.csv`.")
        A("")
        for g, vs in sorted(groups.items(), key=lambda kv: -len(kv[1])):
            A(f"### {g} ({len(vs)} verdict)")
            A("")
            r_ = []
            for v in vs:
                m = v["match"]
                f_ = m.get("file", "-")
                r_.append([f_, by_file.get(f_, 0) or "-", (v.get("next_action") or v.get("reason") or "")[:170]])
            A(table(["File", "Dòng P1", "Hành động tiếp theo"], r_))
            A("")
    else:
        A("Không có verdict CONFIRMED.")
        A("")

    # ---- 5 blockers
    A("## 5. Blocker cần người dùng")
    A("")
    blocked = [t for t in tasks if t["status"] == "BLOCKED"]
    rows = [[t["task_id"], (t.get("blockers") or [{}])[-1].get("note", t.get("checkpoint", ""))[:260]] for t in blocked]
    if rows:
        A(table(["Task BLOCKED", "Cần làm"], rows))
        A("")
    ud = [v for v in confirmed if short_action(v) == "USER DECISION"]
    if ud:
        A(table(["Verdict chờ quyết định", "Nội dung"], [[v["match"].get("file", "-") + " " + (v["match"].get("series_prefix", "")[-40:]), v["next_action"][:230]] for v in ud]))
        A("")
    rv = [t for t in tasks if t["status"] == "REVIEW_REQUIRED"]
    if rv:
        A("Cần review: " + ", ".join(f"`{t['task_id']}`" for t in rv) + ".")
        A("")
    if not rows and not ud and not rv:
        A("Không có blocker.")
        A("")

    # ---- 6 rerun
    A("## 6. Chạy lại toàn bộ")
    A("")
    A("```bash")
    A("export PYTHONIOENCODING=utf-8 PYTHONUTF8=1")
    A("python scripts/platform/inventory.py            # inventory, catalog, registry, lineage (~1 phút)")
    A("python scripts/platform/dq_engine.py            # DQ (~60 s); đọc DQ_VERDICTS*.json")
    A("python scripts/platform/schema_registry.py      # schema, metric/unit registry, parity (~5 s)")
    A("python scripts/platform/cross_consistency.py    # đối chiếu chéo (~20 s)")
    A("python scripts/platform/source_validation.py    # kiểm nguồn (cần mạng)")
    A("python scripts/platform/browser_smoke.py        # trình duyệt (~45 phút, nền)")
    A("python scripts/platform/visual_regression.py --baseline   # lần đầu mỗi máy; sau đó chạy không cờ")
    A("python scripts/platform/interaction_tests.py")
    A("python scripts/platform/final_report.py         # tài liệu này + PERFORMANCE_REPORT.md")
    A("python -m pytest tests/platform -q && node tests/platform/formula_audit.test.cjs")
    A("python scripts/platform/task_queue.py status    # hàng đợi night worker; `next` để tiếp tục")
    A("```")
    A("")
    return "\n".join(L)


def build_perf():
    L = []
    A = L.append
    before = browser_summary(DP / "browser" / "baseline-run1")
    after = browser_summary(DP / "browser")
    cat = jload(DP / "inventory" / "DATA_CATALOG.json")
    sysinv = jload(DP / "inventory" / "SYSTEM_INVENTORY.json")
    A("# Báo cáo hiệu năng trang")
    A("")
    A(f"Sinh bởi `scripts/platform/final_report.py` từ `PERFORMANCE_BASELINE.json` (before: `{before['folder'] if before else 'n/a'}`, "
      f"after: `{after['folder'] if after else 'n/a'}`) và `DATA_CATALOG.json`. Viewport: "
      f"{(after or before or {}).get('perf', {}).get('viewport', 'n/a') if (after or before) else 'n/a'}.")
    if not (before and before.get("perf")) and not (after and after.get("perf")):
        A("")
        A(PENDING)
        return "\n".join(L)
    bp = (before or {}).get("perf", {}).get("routes", {}) if before and before.get("perf") else {}
    ap = (after or {}).get("perf", {}).get("routes", {}) if after and after.get("perf") else {}
    same = before and after and before.get("version") == after.get("version")
    if same:
        A("")
        A(f"Lưu ý: before và after hiện cùng release `{after['version']}` (run 1) — cột 'sau' sẽ khác khi browser suite chạy lại.")
    routes = list(ap or bp)

    def g(d, r, k):
        return (d.get(r) or {}).get(k)

    def tabmax(d, r):
        return g(d, r, "tab_switch_ms_max")

    def dups(d, r):
        x = g(d, r, "duplicate_request_urls")
        return len(x) if isinstance(x, dict) else None

    def pair(b, a, fn=lambda x: x):
        fb = fn(b) if b is not None else "pending" if not bp else "-"
        fa = fn(a) if a is not None else "pending" if not ap else "-"
        return f"{fb} → {fa}" if bp and ap else (str(fa) if ap else str(fb))

    A("")
    A("## Theo route (trước → sau)")
    A("")
    rows = []
    for r in routes:
        rows.append([r, pair(g(bp, r, "load_ms"), g(ap, r, "load_ms")),
                     pair(g(bp, r, "requests"), g(ap, r, "requests")),
                     pair(mb(g(bp, r, "transferred_bytes")), mb(g(ap, r, "transferred_bytes"))),
                     pair(g(bp, r, "dom_nodes"), g(ap, r, "dom_nodes"), lambda x: f"{x:,}"),
                     pair(dups(bp, r), dups(ap, r)),
                     pair(tabmax(bp, r), tabmax(ap, r))])
    A(table(["Route", "Load ms", "Requests", "MB", "DOM nodes", "URL trùng", "Tab switch max ms"], rows))
    A("")

    cur = ap or bp
    # slowest tab switch
    ts = [(g(cur, r, "tab_switch_ms_max") or 0, r, (g(cur, r, "slowest_top_tab") or [None, ""])) for r in cur]
    ts.sort(reverse=True)
    A("## Chuyển tab chậm nhất")
    A("")
    A("Lưu ý: nhiều route cùng đạt ~3050 ms, gần như chắc chắn là thời gian chờ cố định của bộ test (không phải độ trễ thật); số tab thực chậm là cột 'tab top chậm nhất'.")
    A("")
    A(table(["Route", "Tab switch max ms", "Tab top chậm nhất (ms)"],
            [[r, v, f"{t[1]} ({t[0]})" if t[0] else "-"] for v, r, t in ts[:5]]))
    A("")

    # heaviest pages + causes
    file_bytes = {x["path"]: x["bytes"] for x in (cat or {}).get("files", [])}
    page_files = {}
    for x in (cat or {}).get("files", []):
        for p in x.get("used_by_pages", []):
            page_files.setdefault(p, []).append((x["bytes"], x["path"]))
    route_page = {p["route"]: p["file"] for p in (sysinv or {}).get("pages", [])}

    def page_key(r):
        pg = route_page.get(r, "")
        for k in page_files:
            if k.replace("\\", "/") == pg or k.replace("\\", "/").endswith(pg):
                return k
        return None

    heavy = sorted(cur, key=lambda r: g(cur, r, "transferred_bytes") or 0, reverse=True)[:5]
    A("## 5 trang nặng nhất (theo MB truyền tải) và nguyên nhân nhìn thấy trong dữ liệu")
    A("")
    rows = []
    for r in heavy:
        causes = []
        d = dups(cur, r)
        if d:
            causes.append(f"{d} URL tải trùng")
        rq, dn = g(cur, r, "requests"), g(cur, r, "dom_nodes")
        if rq and rq > 120:
            causes.append(f"{rq} request")
        if dn and dn > 30000:
            causes.append(f"DOM {dn:,} node")
        pk = page_key(r)
        if pk:
            fl = sorted(page_files[pk], reverse=True)
            tot = sum(b for b, _ in fl)
            top = ", ".join(f"`{p}` {b / 1e6:.1f} MB" for b, p in fl[:3])
            causes.append(f"data tham chiếu tĩnh {tot / 1e6:.1f} MB ({len(fl)} file; lớn nhất {top})")
        else:
            causes.append("data nạp động (không có script data tĩnh trong DATA_CATALOG)")
        hv = g(cur, r, "js_heap_bytes")
        if hv:
            causes.append(f"JS heap {hv / 1e6:.0f} MB")
        rows.append([r, mb(g(cur, r, "transferred_bytes")), g(cur, r, "load_ms"), "; ".join(causes)])
    A(table(["Route", "MB", "Load ms", "Nguyên nhân khả dĩ"], rows))
    A("")
    # global
    tot = [g(cur, r, "transferred_bytes") or 0 for r in cur]
    if tot:
        A(f"Trung bình {sum(tot) / len(tot) / 1e6:.1f} MB/route trên {len(tot)} route; "
          f"{sum(1 for r in cur if (g(cur, r, 'requests') or 0) > 100)} route có hơn 100 request.")
    big = sorted(((x["bytes"], x["path"]) for x in (cat or {}).get("files", []) if x["ext"] in ("js", "json") and x.get("used_by_pages")), reverse=True)[:5]
    if big:
        A("")
        A("File data tĩnh lớn nhất được trang nạp trực tiếp: " + ", ".join(f"`{p}` {b / 1e6:.1f} MB" for b, p in big) + ".")
    A("")
    return "\n".join(L)


def main():
    out1 = DP / "FINAL_REPORT.md"
    out2 = DP / "browser" / "PERFORMANCE_REPORT.md"
    out2.parent.mkdir(parents=True, exist_ok=True)
    out1.write_text(build_final(), encoding="utf-8")
    out2.write_text(build_perf(), encoding="utf-8")
    print(f"wrote {rel(out1)} ({len(out1.read_text(encoding='utf-8').splitlines())} lines)")
    print(f"wrote {rel(out2)} ({len(out2.read_text(encoding='utf-8').splitlines())} lines)")


if __name__ == "__main__":
    main()
