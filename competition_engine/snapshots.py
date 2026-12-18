"""Calculation runs, đọc/ghi kết quả engine, finalize / correct snapshot official (bất biến).

- `calculate` luôn tạo run MỚI (không ghi đè run cũ, không đụng snapshot đã FINALIZED).
- `finalize` kiểm điều kiện, khóa manifest (SHA-256 của JSON chuẩn hóa) vào official_snapshots.
- `correct` tạo snapshot mới `supersedes_id`, giữ bản cũ + diff.
"""
from __future__ import annotations

import sqlite3
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional

from .audit import record, require_reason
from .competition import active_rule_version, get_rule_version, rules_of
from .db import (StoreError, all_rows, canon_dec, canonical_json, d2s, date2s, dumps_tagged, get_competition, loads, loads_tagged,
                 new_id, one, s2d, s2date, sha256_hex, tx, utc_now)
from .domain import (ENGINE_VERSION, EngineInput, EngineOutput, EntryStatus, Flag, MemberResult, PickInput, PickResult, PickStatus,
                     SeriesPoint)
from .marketstore import latest_revision, load_market

BLOCKING_PICK_STATUSES = ("PENDING", "REVIEW_REQUIRED", "STALE_PROVISIONAL")


class EngineUnavailable(StoreError):
    pass


def _compute(inp: EngineInput) -> EngineOutput:
    try:
        from competition_engine.engine import compute
    except ImportError as exc:  # pragma: no cover - engine do Agent A viết
        raise EngineUnavailable("Chưa có competition_engine.engine.compute (Agent A).") from exc
    return compute(inp)


# ---------------------------------------------------------------- dựng đầu vào engine
_TZ_FALLBACK_HOURS = {"Asia/Ho_Chi_Minh": 7, "Asia/Saigon": 7}


def _competition_tz(name: Optional[str]):
    """Múi giờ của cuộc thi (zoneinfo; Windows thiếu tzdata thì dùng độ lệch cố định cho giờ Việt Nam, còn lại UTC)."""
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(name or "Asia/Ho_Chi_Minh")
    except Exception:  # noqa: BLE001 - thiếu tzdata / tên lạ
        return timezone(timedelta(hours=_TZ_FALLBACK_HOURS.get(name or "Asia/Ho_Chi_Minh", 0)))


def default_as_of(comp: sqlite3.Row, today: Optional[date] = None, *, now: Optional[datetime] = None) -> date:
    """As-of mặc định = min(hôm nay theo múi giờ CỦA CUỘC THI, end_date). `now` (có tzinfo) cho test; không phụ thuộc múi giờ máy."""
    if today is None:
        now = now or datetime.now(timezone.utc)
        today = now.astimezone(_competition_tz(comp["timezone"])).date()
    end = s2date(comp["end_date"])
    return min(today, end)


def build_picks(conn: sqlite3.Connection, competition_id: str, revision_id: Optional[str]) -> list[PickInput]:
    ex_by_sec: dict[str, str] = {}
    if revision_id:
        ex_by_sec = {r["security_id"]: r["exchange"] for r in all_rows(conn, "SELECT security_id, exchange FROM revision_securities WHERE data_revision_id = ?", (revision_id,)) if r["exchange"]}
    sec_ex = {r["id"]: r["exchange"] for r in all_rows(conn, "SELECT id, exchange FROM securities") if r["exchange"]}
    out = []
    for r in all_rows(conn, "SELECT p.*, m.display_name FROM picks p JOIN members m ON m.id = p.member_id WHERE p.competition_id = ? ORDER BY p.submission_date, p.id", (competition_id,)):
        out.append(PickInput(
            pick_id=r["id"], member_id=r["member_id"], member_name=r["display_name"], security_id=r["security_id"], ticker=r["ticker"],
            exchange=r["exchange"] or ex_by_sec.get(r["security_id"]) or sec_ex.get(r["security_id"]) or "",
            submission_date=s2date(r["submission_date"]), submission_timestamp=r["submission_timestamp"],
            official_entry_price=s2d(r["official_entry_price"]), entry_price_source=r["entry_price_source"], thesis=r["thesis"],
            admin_status=PickStatus(r["admin_status"]) if r["admin_status"] else None, admin_reason=r["admin_reason"]))
    return out


def build_engine_input(conn: sqlite3.Connection, competition_id: str, as_of: date, rule_version: sqlite3.Row,
                       revision: sqlite3.Row) -> EngineInput:
    calendar, secs, bench, last = load_market(conn, revision["id"])
    return EngineInput(rules=rules_of(rule_version), calendar=calendar, picks=build_picks(conn, competition_id, revision["id"]),
                       securities=secs, benchmark=bench, requested_as_of=as_of, data_revision=revision["id"],
                       rule_version=f"v{rule_version['version']}", last_available_session=last)


# ---------------------------------------------------------------- lưu / đọc kết quả
def _flags_json(flags: list[Flag]) -> str:
    return canonical_json([{"code": f.code, "message": f.message, "severity": f.severity} for f in flags])


def _flags_from(text: Optional[str]) -> list[Flag]:
    return [Flag(f["code"], f["message"], f.get("severity", "warning")) for f in loads(text, [])]


def persist_output(conn: sqlite3.Connection, run_id: str, output: EngineOutput) -> None:
    """Ghi kết quả engine vào các bảng của run (gọi trong transaction)."""
    ex_session = date2s
    for i, p in enumerate(output.picks):
        conn.execute(
            "INSERT INTO pick_performance(run_id, pick_id, member_id, member_name, ticker, exchange, submission_date, status, entry_status, "
            "entry_session, entry_price, entry_price_source, entry_reason, valuation_session, price_session, end_price, holding_sessions, "
            "holding_days, stock_return, benchmark_return, excess_pp, relative_return, max_drawdown, volatility, metric_value, rank, official, "
            "flags_json, unavailable_json, ord) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (run_id, p.pick_id, p.member_id, p.member_name, p.ticker, p.exchange, p.submission_date.isoformat(), p.status.value,
             p.entry_status.value, ex_session(p.entry_session), d2s(p.entry_price), p.entry_price_source, p.entry_reason,
             ex_session(p.valuation_session), ex_session(p.price_session), d2s(p.end_price), p.holding_sessions, p.holding_days,
             d2s(p.stock_return), d2s(p.benchmark_return), d2s(p.excess_pp), d2s(p.relative_return), d2s(p.max_drawdown),
             d2s(p.volatility), d2s(p.metric_value), p.rank, 1 if p.official else 0, _flags_json(p.flags),
             canonical_json(p.unavailable), i))
        conn.execute("INSERT INTO pick_entry_resolutions(run_id, pick_id, entry_status, entry_session, entry_price, price_basis, source_id, reason) "
                     "VALUES(?,?,?,?,?,?,?,?)",
                     (run_id, p.pick_id, p.entry_status.value, ex_session(p.entry_session), d2s(p.entry_price), "RAW",
                      p.entry_price_source, p.entry_reason))
    for pick_id, points in output.series.items():
        for pt in points:
            conn.execute("INSERT INTO pick_daily_series(run_id, pick_id, session_date, holding_index, stock_wealth, benchmark_wealth, raw_return, excess_pp, drawdown) "
                         "VALUES(?,?,?,?,?,?,?,?,?)",
                         (run_id, pick_id, pt.session.isoformat(), pt.holding_index, d2s(pt.stock_wealth), d2s(pt.benchmark_wealth),
                          d2s(pt.raw_return), d2s(pt.excess_pp), d2s(pt.drawdown)))
    for i, m in enumerate(output.members):
        conn.execute(
            "INSERT INTO member_performance(run_id, member_id, member_name, count_total, count_valid, count_pending, count_excluded, raw_mean, "
            "excess_mean_pp, win_rate_vs_benchmark, best_pick_id, worst_pick_id, mean_holding_sessions, metric_value, rank, status, flags_json, ord) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (run_id, m.member_id, m.member_name, m.count_total, m.count_valid, m.count_pending, m.count_excluded, d2s(m.raw_mean),
             d2s(m.excess_mean_pp), d2s(m.win_rate_vs_benchmark), m.best_pick_id, m.worst_pick_id, d2s(m.mean_holding_sessions),
             d2s(m.metric_value), m.rank, m.status, _flags_json(m.flags), i))


def load_output(conn: sqlite3.Connection, run_id: str) -> EngineOutput:
    run = get_run(conn, run_id)
    picks = []
    for r in all_rows(conn, "SELECT * FROM pick_performance WHERE run_id = ? ORDER BY ord", (run_id,)):
        picks.append(PickResult(
            pick_id=r["pick_id"], member_id=r["member_id"], member_name=r["member_name"], ticker=r["ticker"], exchange=r["exchange"],
            submission_date=s2date(r["submission_date"]), status=PickStatus(r["status"]), entry_status=EntryStatus(r["entry_status"]),
            entry_session=s2date(r["entry_session"]), entry_price=s2d(r["entry_price"]), entry_price_source=r["entry_price_source"],
            entry_reason=r["entry_reason"], valuation_session=s2date(r["valuation_session"]), price_session=s2date(r["price_session"]),
            end_price=s2d(r["end_price"]), holding_sessions=r["holding_sessions"], holding_days=r["holding_days"],
            stock_return=s2d(r["stock_return"]), benchmark_return=s2d(r["benchmark_return"]), excess_pp=s2d(r["excess_pp"]),
            relative_return=s2d(r["relative_return"]), max_drawdown=s2d(r["max_drawdown"]), volatility=s2d(r["volatility"]),
            metric_value=s2d(r["metric_value"]), rank=r["rank"], official=bool(r["official"]), flags=_flags_from(r["flags_json"]),
            unavailable=loads(r["unavailable_json"], {})))
    series: dict[str, list[SeriesPoint]] = {}
    for r in all_rows(conn, "SELECT * FROM pick_daily_series WHERE run_id = ? ORDER BY pick_id, session_date", (run_id,)):
        series.setdefault(r["pick_id"], []).append(SeriesPoint(
            session=s2date(r["session_date"]), holding_index=r["holding_index"], stock_wealth=s2d(r["stock_wealth"]),
            benchmark_wealth=s2d(r["benchmark_wealth"]), raw_return=s2d(r["raw_return"]), excess_pp=s2d(r["excess_pp"]),
            drawdown=s2d(r["drawdown"])))
    members = []
    for r in all_rows(conn, "SELECT * FROM member_performance WHERE run_id = ? ORDER BY ord", (run_id,)):
        members.append(MemberResult(
            member_id=r["member_id"], member_name=r["member_name"], count_total=r["count_total"], count_valid=r["count_valid"],
            count_pending=r["count_pending"], count_excluded=r["count_excluded"], raw_mean=s2d(r["raw_mean"]),
            excess_mean_pp=s2d(r["excess_mean_pp"]), win_rate_vs_benchmark=s2d(r["win_rate_vs_benchmark"]),
            best_pick_id=r["best_pick_id"], worst_pick_id=r["worst_pick_id"], mean_holding_sessions=s2d(r["mean_holding_sessions"]),
            metric_value=s2d(r["metric_value"]), rank=r["rank"], status=r["status"], flags=_flags_from(r["flags_json"])))
    return EngineOutput(
        effective_as_of=s2date(run["effective_as_of"]), price_session=s2date(run["price_session"]), end_session=s2date(run["end_session"]),
        picks=picks, members=members, series=series, summary=loads_tagged(run["summary_json"], {}),
        warnings=_flags_from(run["warnings_json"]), engine_version=run["engine_version"] or ENGINE_VERSION)


def get_run(conn: sqlite3.Connection, run_id: str) -> sqlite3.Row:
    run = one(conn, "SELECT * FROM calculation_runs WHERE id = ?", (run_id,))
    if run is None:
        raise StoreError(f"Không có run '{run_id}'.")
    return run


def latest_run(conn: sqlite3.Connection, competition_id: str, status: str = "SUCCEEDED") -> Optional[sqlite3.Row]:
    return one(conn, "SELECT * FROM calculation_runs WHERE competition_id = ? AND status = ? ORDER BY created_at DESC, rowid DESC LIMIT 1",
               (competition_id, status))


def record_run(conn: sqlite3.Connection, competition_id: str, rule_version_id: str, revision_id: Optional[str],
               requested_as_of: date, output: EngineOutput, *, actor: str = "system") -> str:
    """Lưu một run SUCCEEDED từ EngineOutput có sẵn (dùng cho calculate và cho test dựng tay)."""
    run_id = new_id("RUN-")
    with tx(conn):
        conn.execute("INSERT INTO calculation_runs(id, competition_id, rule_version_id, data_revision_id, requested_as_of, status, created_at) VALUES(?,?,?,?,?,?,?)",
                     (run_id, competition_id, rule_version_id, revision_id, requested_as_of.isoformat(), "RUNNING", utc_now()))
        persist_output(conn, run_id, output)
        conn.execute("UPDATE calculation_runs SET status = 'SUCCEEDED', effective_as_of = ?, price_session = ?, end_session = ?, engine_version = ?, "
                     "summary_json = ?, warnings_json = ?, finished_at = ? WHERE id = ?",
                     (date2s(output.effective_as_of), date2s(output.price_session), date2s(output.end_session), output.engine_version,
                      dumps_tagged(output.summary), _flags_json(output.warnings), utc_now(), run_id))
        record(conn, actor, "calculation_run", run_id, "SUCCEEDED", None,
               {"requested_as_of": requested_as_of.isoformat(), "effective_as_of": date2s(output.effective_as_of), "picks": len(output.picks)}, "Tính xong")
    return run_id


def calculate(conn: sqlite3.Connection, competition_id: str, as_of: Optional[date] = None, *, actor: str = "cli",
              revision_id: Optional[str] = None) -> dict:
    """Chạy engine trên dữ liệu hiện có. Lỗi -> run FAILED, giữ nguyên run tốt gần nhất + snapshot."""
    comp = get_competition(conn, competition_id)
    rv = active_rule_version(conn, competition_id, allow_draft=True)
    revision = one(conn, "SELECT * FROM data_revisions WHERE id = ?", (revision_id,)) if revision_id else latest_revision(conn, competition_id)
    if revision is None:
        raise StoreError("Chưa có dữ liệu thị trường: chạy `sync` trước.")
    if not one(conn, "SELECT 1 FROM picks WHERE competition_id = ?", (competition_id,)):
        raise StoreError("Chưa có pick nào: import danh sách trước.")
    as_of = as_of or default_as_of(comp)
    run_id = new_id("RUN-")
    with tx(conn):
        conn.execute("INSERT INTO calculation_runs(id, competition_id, rule_version_id, data_revision_id, requested_as_of, status, created_at) VALUES(?,?,?,?,?,?,?)",
                     (run_id, competition_id, rv["id"], revision["id"], as_of.isoformat(), "RUNNING", utc_now()))
    try:
        inp = build_engine_input(conn, competition_id, as_of, rv, revision)
        out = _compute(inp)
        with tx(conn):
            persist_output(conn, run_id, out)
            conn.execute("UPDATE calculation_runs SET status = 'SUCCEEDED', effective_as_of = ?, price_session = ?, end_session = ?, engine_version = ?, "
                         "summary_json = ?, warnings_json = ?, finished_at = ? WHERE id = ?",
                         (date2s(out.effective_as_of), date2s(out.price_session), date2s(out.end_session), out.engine_version,
                          dumps_tagged(out.summary), _flags_json(out.warnings), utc_now(), run_id))
            record(conn, actor, "calculation_run", run_id, "SUCCEEDED", None,
                   {"requested_as_of": as_of.isoformat(), "effective_as_of": date2s(out.effective_as_of), "picks": len(out.picks),
                    "rule_version": rv["version"], "data_revision": revision["id"]}, "Tính xong")
            if comp["status"] == "DRAFT" and rv["status"] == "APPROVED":
                conn.execute("UPDATE competitions SET status = 'PROVISIONAL', updated_at = ? WHERE id = ?", (utc_now(), competition_id))
                record(conn, actor, "competition", competition_id, "STATUS", {"status": "DRAFT"}, {"status": "PROVISIONAL"}, "Có kết quả tạm tính đầu tiên")
    except Exception as exc:  # noqa: BLE001
        with tx(conn):
            conn.execute("UPDATE calculation_runs SET status = 'FAILED', errors = ?, finished_at = ? WHERE id = ?",
                         (f"{type(exc).__name__}: {exc}", utc_now(), run_id))
            record(conn, actor, "calculation_run", run_id, "FAILED", None, {"error": f"{type(exc).__name__}: {exc}"}, "Tính lỗi; giữ kết quả tốt gần nhất")
        raise
    return {"run_id": run_id, "requested_as_of": as_of, "effective_as_of": out.effective_as_of, "summary": out.summary,
            "rule_status": rv["status"], "data_revision": revision["id"]}


# ---------------------------------------------------------------- manifest
def _pick_core(p: PickResult) -> dict:
    return {"pick_id": p.pick_id, "member_id": p.member_id, "ticker": p.ticker, "submission_date": p.submission_date.isoformat(),
            "status": p.status.value, "entry_status": p.entry_status.value, "entry_session": date2s(p.entry_session), "entry_price": p.entry_price,
            "price_session": date2s(p.price_session), "end_price": p.end_price, "stock_return": p.stock_return,
            "benchmark_return": p.benchmark_return, "excess_pp": p.excess_pp, "relative_return": p.relative_return,
            "metric_value": p.metric_value, "rank": p.rank, "official": p.official, "flags": sorted(f.code for f in p.flags)}


def _member_core(m: MemberResult) -> dict:
    return {"member_id": m.member_id, "count_total": m.count_total, "count_valid": m.count_valid, "count_pending": m.count_pending,
            "count_excluded": m.count_excluded, "raw_mean": m.raw_mean, "excess_mean_pp": m.excess_mean_pp, "metric_value": m.metric_value,
            "rank": m.rank, "status": m.status}


def manifest_core(conn: sqlite3.Connection, run_id: str) -> dict:
    """Phần manifest tái dựng được từ bảng bất biến của run (không gồm run_id/thời gian)."""
    run = get_run(conn, run_id)
    comp = get_competition(conn, run["competition_id"])
    rv = get_rule_version(conn, run["rule_version_id"])
    rev = one(conn, "SELECT * FROM data_revisions WHERE id = ?", (run["data_revision_id"],)) if run["data_revision_id"] else None
    out = load_output(conn, run_id)
    sources = []
    if rev:
        sources = sorted(({"label": s["label"], "content_hash": s["content_hash"], "provider": s["provider"]}
                          for s in all_rows(conn, "SELECT * FROM source_records WHERE data_revision_id = ?", (rev["id"],))),
                         key=lambda x: (x["provider"], x["content_hash"]))
    return {
        "competition": {"id": comp["id"], "name": comp["name"], "year": comp["year"], "end_date": comp["end_date"],
                        "benchmark_id": comp["benchmark_id"]},
        "rule_version": {"version": rv["version"], "config_hash": rv["config_hash"], "status": rv["status"], "config": loads(rv["config_json"], {})},
        "engine_version": run["engine_version"],
        "data_revision": {"revision_hash": rev["revision_hash"] if rev else None, "provider": rev["provider"] if rev else None,
                          "last_session": rev["last_session"] if rev else None, "sources": sources},
        "as_of": {"requested": run["requested_as_of"], "effective": run["effective_as_of"], "price_session": run["price_session"],
                  "end_session": run["end_session"]},
        "summary": out.summary,
        "picks": sorted((_pick_core(p) for p in out.picks), key=lambda x: x["pick_id"]),
        "members": sorted((_member_core(m) for m in out.members), key=lambda x: x["member_id"]),
    }


def _qa_section(blockers_ack: list[dict]) -> list[dict]:
    return sorted(blockers_ack, key=lambda x: (x["pick_id"], x["status"]))


def _latest_resolution(conn: sqlite3.Connection, pick_id: str) -> Optional[sqlite3.Row]:
    return one(conn, "SELECT * FROM pick_resolutions WHERE pick_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1", (pick_id,))


# ---------------------------------------------------------------- điều kiện finalize
def check_finalize(conn: sqlite3.Connection, competition_id: str, run_id: str, *, allow_early: bool = False,
                   correction: bool = False) -> tuple[list[dict], list[dict]]:
    """-> (blockers, acknowledged). Mỗi phần tử {code, message, entity}. Blockers rỗng = được phép finalize."""
    comp = get_competition(conn, competition_id)
    run = get_run(conn, run_id)
    blockers: list[dict] = []
    acknowledged: list[dict] = []

    def block(code, message, entity=""):
        blockers.append({"code": code, "message": message, "entity": entity})

    if run["competition_id"] != competition_id:
        block("WRONG_COMPETITION", "Run không thuộc cuộc thi này.", run_id)
        return blockers, acknowledged
    if comp["status"] == "FINALIZED" and not correction:
        block("ALREADY_FINALIZED", "Cuộc thi đã FINALIZED; dùng `correct` để tạo snapshot thay thế.", competition_id)
    if run["status"] != "SUCCEEDED":
        block("RUN_NOT_SUCCEEDED", f"Run {run_id} ở trạng thái {run['status']}.", run_id)
        return blockers, acknowledged
    rv = get_rule_version(conn, run["rule_version_id"])
    if rv["status"] != "APPROVED" or comp["active_rule_version_id"] != rv["id"]:
        block("RULES_NOT_APPROVED", "Run chưa dùng rule version đã duyệt đang hiệu lực (rules-approve rồi calculate lại).", rv["id"])
    latest = latest_revision(conn, competition_id)
    if latest is None or run["data_revision_id"] != latest["id"]:
        block("STALE_RUN", "Có dữ liệu thị trường mới hơn run này: calculate lại trước khi finalize.", run_id)
    if not allow_early and s2date(run["requested_as_of"]) < s2date(comp["end_date"]):
        block("AS_OF_BEFORE_END", f"Run tính đến {run['requested_as_of']}, trước ngày kết thúc {comp['end_date']} (dùng --allow-early nếu có lý do).", run_id)
    # pick trong DB khớp run
    out = load_output(conn, run_id)
    by_id = {p.pick_id: p for p in out.picks}
    db_picks = all_rows(conn, "SELECT * FROM picks WHERE competition_id = ?", (competition_id,))
    if not db_picks:
        block("NO_PICKS", "Chưa có pick nào.", competition_id)
    for r in db_picks:
        p = by_id.get(r["id"])
        if p is None:
            block("PICK_NOT_IN_RUN", f"Pick {r['id']} được thêm sau run: calculate lại.", r["id"])
            continue
        admin = r["admin_status"]
        if (admin and p.status.value != admin) or (not admin and p.status.value in ("WITHDRAWN", "DISQUALIFIED")) \
                or p.ticker != r["ticker"] or p.submission_date.isoformat() != r["submission_date"] or p.member_id != r["member_id"]:
            block("PICK_CHANGED_AFTER_RUN", f"Pick {r['id']} đã đổi sau run: calculate lại.", r["id"])
    # sửa pick (giá vào, mã, ngày nộp, thành viên...) SAU khi run này chạy -> kết quả run đã cũ so với dữ liệu pick hiện tại
    run_ev = one(conn, "SELECT MAX(rowid) AS r FROM audit_events WHERE entity_type = 'calculation_run' AND entity_id = ? AND action = 'SUCCEEDED'", (run_id,))
    if run_ev is not None and run_ev["r"] is not None:
        edited: set[str] = set()
        for ev in all_rows(conn, "SELECT a.entity_id, a.before_json, a.after_json FROM audit_events a JOIN picks p ON p.id = a.entity_id "
                                 "WHERE a.entity_type = 'pick' AND a.action IN ('UPDATE','SET_STATUS','REINSTATE') AND a.rowid > ? AND p.competition_id = ?",
                           (run_ev["r"], competition_id)):
            before, after = loads(ev["before_json"], {}) or {}, loads(ev["after_json"], {}) or {}
            if any(k != "thesis" and after.get(k) != before.get(k) for k in after):
                edited.add(ev["entity_id"])
        already = {b["entity"] for b in blockers if b["code"] == "PICK_CHANGED_AFTER_RUN"}
        for pid in sorted(edited - already):
            block("PICK_CHANGED_AFTER_RUN", f"Pick {pid} đã được sửa sau khi run này chạy: calculate lại.", pid)
    for p in out.picks:
        if p.status.value in BLOCKING_PICK_STATUSES:
            res = _latest_resolution(conn, p.pick_id)
            if res is None:
                block("UNRESOLVED_PICK", f"Pick {p.pick_id} ({p.ticker}, {p.member_name}) đang {p.status.value}: cần admin xử lý có lý do.", p.pick_id)
            else:
                acknowledged.append({"pick_id": p.pick_id, "status": p.status.value, "resolution": res["resolution_type"],
                                     "reason": res["reason"], "actor": res["actor"]})
    for p in out.picks:
        if p.status.value in ("WITHDRAWN", "DISQUALIFIED"):
            r = one(conn, "SELECT admin_reason FROM picks WHERE id = ?", (p.pick_id,))
            acknowledged.append({"pick_id": p.pick_id, "status": p.status.value, "resolution": "ADMIN_STATUS", "reason": r["admin_reason"] if r else "",
                                 "actor": ""})
    # import tồn đọng
    for imp in all_rows(conn, "SELECT id, status FROM imports WHERE competition_id = ? AND status <> 'REJECTED'", (competition_id,)):
        if imp["status"] == "PREVIEW":
            block("IMPORT_PENDING", f"Import {imp['id']} chưa commit (hoặc cần reject có lý do).", imp["id"])
            continue
        n = one(conn, "SELECT COUNT(*) AS n FROM import_rows WHERE import_id = ? AND pick_id IS NULL AND (row_status = 'ERROR' OR "
                      "(row_status = 'NEEDS_REVIEW' AND decision IS NULL))", (imp["id"],))["n"]
        if n:
            block("IMPORT_UNRESOLVED", f"Import {imp['id']} còn {n} dòng lỗi/chờ review chưa xử lý.", imp["id"])
    # chất lượng dữ liệu
    rev = one(conn, "SELECT * FROM data_revisions WHERE id = ?", (run["data_revision_id"],)) if run["data_revision_id"] else None
    if rev:
        by_ticker: dict[str, list[sqlite3.Row]] = {}
        for r in db_picks:
            by_ticker.setdefault(r["ticker"], []).append(r)
        for iss in loads(rev["quality_json"], {}).get("issues", []):
            if iss.get("severity") != "error":
                continue
            entity = str(iss.get("entity", ""))
            related = by_ticker.get(entity.split("@")[0], [])
            # lỗi dữ liệu của mã mà mọi pick đã được admin xử lý (rút/loại/ghi nhận có lý do) thì không chặn nữa, nhưng vẫn ghi vào QA
            if related and all(r["admin_status"] or _latest_resolution(conn, r["id"]) for r in related):
                acknowledged.append({"pick_id": ",".join(r["id"] for r in related), "status": "DATA_QUALITY_ERROR", "resolution": "PICKS_RESOLVED",
                                     "reason": f"{iss.get('code')}: {iss.get('message')}", "actor": ""})
                continue
            block("DATA_QUALITY_ERROR", f"{iss.get('code')}: {iss.get('message')}", entity)
    for w in out.warnings:
        if w.severity == "error":
            block("RUN_WARNING_ERROR", f"{w.code}: {w.message}", run_id)
    return blockers, acknowledged


# ---------------------------------------------------------------- snapshot
def snapshot_row(conn: sqlite3.Connection, snapshot_id: str) -> sqlite3.Row:
    row = one(conn, "SELECT * FROM official_snapshots WHERE id = ?", (snapshot_id,))
    if row is None:
        raise StoreError(f"Không có snapshot '{snapshot_id}'.")
    return row


def current_snapshot(conn: sqlite3.Connection, competition_id: str) -> Optional[sqlite3.Row]:
    comp = get_competition(conn, competition_id)
    return snapshot_row(conn, comp["official_snapshot_id"]) if comp["official_snapshot_id"] else None


def list_snapshots(conn: sqlite3.Connection, competition_id: str) -> list[sqlite3.Row]:
    return all_rows(conn, "SELECT * FROM official_snapshots WHERE competition_id = ? ORDER BY generated_at, rowid", (competition_id,))


def _build_manifest(conn: sqlite3.Connection, run_id: str, acknowledged: list[dict]) -> tuple[dict, str]:
    content = manifest_core(conn, run_id)
    content["qa"] = {"acknowledged": _qa_section(acknowledged)}
    text = canonical_json(content)
    return content, sha256_hex(text)


def finalize(conn: sqlite3.Connection, competition_id: str, run_id: Optional[str] = None, *, actor: str = "cli",
             allow_early: bool = False, reason: str = "") -> dict:
    comp = get_competition(conn, competition_id)
    if run_id is None:
        run = latest_run(conn, competition_id)
        if run is None:
            raise StoreError("Chưa có run thành công: chạy `calculate` trước.")
        run_id = run["id"]
    with tx(conn):
        blockers, ack = check_finalize(conn, competition_id, run_id, allow_early=allow_early)
        if blockers:
            raise FinalizeBlocked(blockers)
        if allow_early:
            require_reason(reason, "việc finalize sớm (--allow-early)")
        content, mh = _build_manifest(conn, run_id, ack)
        snap_id = new_id("SNAP-")
        now = utc_now()
        conn.execute("INSERT INTO official_snapshots(id, competition_id, run_id, generated_at, finalized_by, manifest_hash, manifest_json, status, reason) "
                     "VALUES(?,?,?,?,?,?,?,?,?)",
                     (snap_id, competition_id, run_id, now, actor, mh, canonical_json({"content": content, "run_id": run_id, "generated_at": now}),
                      "FINALIZED", reason or "Finalize"))
        conn.execute("UPDATE competitions SET status = 'FINALIZED', official_snapshot_id = ?, updated_at = ? WHERE id = ?", (snap_id, now, competition_id))
        record(conn, actor, "competition", competition_id, "FINALIZE", {"status": comp["status"]},
               {"status": "FINALIZED", "snapshot_id": snap_id, "run_id": run_id, "manifest_hash": mh}, reason or "Finalize")
    return {"snapshot_id": snap_id, "manifest_hash": mh, "run_id": run_id}


class FinalizeBlocked(StoreError):
    def __init__(self, blockers: list[dict]):
        self.blockers = blockers
        super().__init__("Không finalize được:\n" + "\n".join(f"  - [{b['code']}] {b['message']}" for b in blockers))


def _diff_runs(conn: sqlite3.Connection, old_run: str, new_run: str) -> dict:
    old, new = load_output(conn, old_run), load_output(conn, new_run)
    op, np_ = {p.pick_id: p for p in old.picks}, {p.pick_id: p for p in new.picks}
    fields = ("status", "rank", "metric_value", "stock_return", "benchmark_return", "excess_pp", "entry_price", "end_price")
    changed = []
    for pid in sorted(set(op) & set(np_)):
        ch = {}
        for f in fields:
            a, b = getattr(op[pid], f), getattr(np_[pid], f)
            a, b = (a.value if hasattr(a, "value") else a), (b.value if hasattr(b, "value") else b)
            if (canon_dec(a) if isinstance(a, Decimal) else a) != (canon_dec(b) if isinstance(b, Decimal) else b):
                ch[f] = [canon_dec(a) if isinstance(a, Decimal) else a, canon_dec(b) if isinstance(b, Decimal) else b]
        if ch:
            changed.append({"pick_id": pid, "changes": ch})
    om, nm = {m.member_id: m for m in old.members}, {m.member_id: m for m in new.members}
    mchanged = []
    for mid in sorted(set(om) & set(nm)):
        ch = {}
        for f in ("rank", "metric_value", "status"):
            a, b = getattr(om[mid], f), getattr(nm[mid], f)
            if (canon_dec(a) if isinstance(a, Decimal) else a) != (canon_dec(b) if isinstance(b, Decimal) else b):
                ch[f] = [canon_dec(a) if isinstance(a, Decimal) else a, canon_dec(b) if isinstance(b, Decimal) else b]
        if ch:
            mchanged.append({"member_id": mid, "changes": ch})
    return {"picks_changed": changed, "members_changed": mchanged, "picks_added": sorted(set(np_) - set(op)),
            "picks_removed": sorted(set(op) - set(np_))}


def correct(conn: sqlite3.Connection, competition_id: str, run_id: str, *, actor: str, reason: str, approved_by: str) -> dict:
    """Snapshot thay thế (supersedes_id) từ một run mới; snapshot cũ giữ nguyên."""
    reason = require_reason(reason, "việc correct snapshot")
    approved_by = require_reason(approved_by, "người duyệt correct (approved_by)")
    comp = get_competition(conn, competition_id)
    if comp["status"] != "FINALIZED" or not comp["official_snapshot_id"]:
        raise StoreError("Chỉ correct được cuộc thi đã FINALIZED (đã có snapshot official).")
    old = snapshot_row(conn, comp["official_snapshot_id"])
    if old["run_id"] == run_id:
        raise StoreError("Cần một run mới (calculate lại sau khi có dữ liệu hiệu chỉnh), không phải run của snapshot hiện tại.")
    new_run, old_run = get_run(conn, run_id), get_run(conn, old["run_id"])
    if s2date(new_run["requested_as_of"]) < s2date(old_run["requested_as_of"]):
        raise StoreError(f"Run hiệu chỉnh tính đến {new_run['requested_as_of']}, sớm hơn run của snapshot hiện tại ({old_run['requested_as_of']}): "
                         "correct không được thay kết quả chốt bằng số liệu của một mốc sớm hơn.")
    with tx(conn):
        blockers, ack = check_finalize(conn, competition_id, run_id, allow_early=True, correction=True)
        if blockers:
            raise FinalizeBlocked(blockers)
        diff = _diff_runs(conn, old["run_id"], run_id)
        content, mh = _build_manifest(conn, run_id, ack)
        snap_id = new_id("SNAP-")
        now = utc_now()
        conn.execute("INSERT INTO official_snapshots(id, competition_id, run_id, generated_at, finalized_by, approved_by, manifest_hash, manifest_json, status, "
                     "supersedes_id, reason, diff_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                     (snap_id, competition_id, run_id, now, actor, approved_by, mh,
                      canonical_json({"content": content, "run_id": run_id, "generated_at": now}), "FINALIZED", old["id"], reason, canonical_json(diff)))
        conn.execute("UPDATE competitions SET official_snapshot_id = ?, updated_at = ? WHERE id = ?", (snap_id, now, competition_id))
        record(conn, actor, "competition", competition_id, "CORRECT", {"snapshot_id": old["id"], "manifest_hash": old["manifest_hash"]},
               {"snapshot_id": snap_id, "manifest_hash": mh, "supersedes_id": old["id"], "approved_by": approved_by, "diff": diff}, reason)
    return {"snapshot_id": snap_id, "supersedes_id": old["id"], "manifest_hash": mh, "diff": diff, "run_id": run_id}


def verify_snapshot(conn: sqlite3.Connection, snapshot_id: str) -> dict:
    """Kiểm manifest_hash: băm lại nội dung đã lưu + tái dựng từ bảng bất biến của run, so khớp."""
    snap = snapshot_row(conn, snapshot_id)
    stored = loads(snap["manifest_json"], {}).get("content", {})
    ok_hash = sha256_hex(canonical_json(stored)) == snap["manifest_hash"]
    core = loads(canonical_json(manifest_core(conn, snap["run_id"])), {})
    stored_core = {k: v for k, v in stored.items() if k != "qa"}
    ok_core = core == stored_core
    return {"snapshot_id": snapshot_id, "hash_ok": ok_hash, "content_matches_run": ok_core, "ok": ok_hash and ok_core}


# ---------------------------------------------------------------- chọn run để hiển thị / xuất (dùng chung publish + export)
def resolve_run(conn: sqlite3.Connection, competition_id: str, run_id: Optional[str] = None) -> dict:
    """Mặc định: snapshot official hiện hành nếu có, không thì run SUCCEEDED mới nhất. Mọi biểu đồ/export dùng đúng run này."""
    comp = get_competition(conn, competition_id)
    snap = current_snapshot(conn, competition_id)
    if run_id is None:
        if snap is not None:
            run_id = snap["run_id"]
        else:
            run = latest_run(conn, competition_id)
            if run is None:
                raise StoreError("Chưa có run thành công: chạy `calculate` trước.")
            run_id = run["id"]
    run = get_run(conn, run_id)
    if run["competition_id"] != competition_id:
        raise StoreError(f"Run {run_id} không thuộc cuộc thi {competition_id}.")
    if run["status"] != "SUCCEEDED":
        raise StoreError(f"Run {run_id} ở trạng thái {run['status']}, không dùng để hiển thị.")
    official = snap is not None and snap["run_id"] == run_id
    rv = get_rule_version(conn, run["rule_version_id"])
    rev = one(conn, "SELECT * FROM data_revisions WHERE id = ?", (run["data_revision_id"],)) if run["data_revision_id"] else None
    return {"comp": comp, "run": run, "rule_version": rv, "revision": rev, "snapshot": snap if official else None,
            "is_official": official, "output": load_output(conn, run_id)}
