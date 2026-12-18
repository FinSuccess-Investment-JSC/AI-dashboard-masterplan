"""Cuộc thi + rule version (tạo, nháp, duyệt, chuyển trạng thái). Thuộc phần lưu trữ của Agent B."""
from __future__ import annotations

import sqlite3
from dataclasses import fields
import re
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Any, Optional

from .audit import record, require_reason
from .db import (StoreError, canonical_json, date2s, dumps, get_competition, loads, new_id, one, s2date, sha256_hex,
                 slug, tx, utc_now, all_rows)
from .domain import (BenchmarkBasis, CashDividendPolicy, CompetitionStatus, EntryPolicy, MemberAggregation, RankingMetric,
                     ReturnBasis, Rules)

ENUM_FIELDS = {
    "entry_policy": EntryPolicy, "return_basis": ReturnBasis, "benchmark_basis": BenchmarkBasis,
    "ranking_metric": RankingMetric, "member_aggregation": MemberAggregation, "cash_dividend_policy": CashDividendPolicy,
}
DATE_FIELDS = {"start_date", "submission_deadline", "end_date"}
RULE_FIELDS = {f.name for f in fields(Rules)}
TRANSITIONS = {
    "DRAFT": {"PROVISIONAL", "REVIEW"}, "PROVISIONAL": {"REVIEW", "DRAFT"}, "REVIEW": {"PROVISIONAL", "FINALIZED"},
    "FINALIZED": set(),
}


# ---------------------------------------------------------------- Rules <-> config_json
def rules_to_config(rules: Rules) -> dict:
    cfg: dict[str, Any] = {}
    for f in fields(Rules):
        v = getattr(rules, f.name)
        if isinstance(v, date):
            v = v.isoformat()
        elif isinstance(v, Decimal):
            v = format(v, "f")
        elif hasattr(v, "value"):
            v = v.value
        elif isinstance(v, tuple):
            v = list(v)
        cfg[f.name] = v
    return cfg


def rules_from_config(cfg: dict) -> Rules:
    kwargs: dict[str, Any] = {}
    for key, value in cfg.items():
        if key not in RULE_FIELDS:
            raise StoreError(f"Khóa luật không hợp lệ: {key}")
        if key in ENUM_FIELDS:
            try:
                value = ENUM_FIELDS[key](value)
            except ValueError as exc:
                raise StoreError(f"Giá trị '{value}' không hợp lệ cho {key}: " + ", ".join(e.value for e in ENUM_FIELDS[key])) from exc
        elif key in DATE_FIELDS:
            value = s2date(value) if value else None
        elif key == "transaction_costs":
            try:
                value = Decimal(str(value))
            except InvalidOperation as exc:
                raise StoreError(f"transaction_costs không hợp lệ: {value!r}") from exc
        elif key == "permitted_exchanges":
            value = tuple(str(x).upper() for x in value)
        elif key in ("official_precision", "max_stale_sessions", "competition_year", "min_picks_per_member") and value is not None:
            value = int(value)
        elif key in ("allow_manual_entry_price", "allow_basis_mismatch_excess"):
            value = bool(value)
        kwargs[key] = value
    return Rules(**kwargs)


def coerce_override(key: str, text: str) -> Any:
    """Chuỗi CLI `key=value` -> giá trị config JSON."""
    if key not in RULE_FIELDS:
        raise StoreError(f"Khóa luật không hợp lệ: {key}")
    if key == "permitted_exchanges":
        return [x.strip().upper() for x in text.split(",") if x.strip()]
    if key in ("allow_manual_entry_price", "allow_basis_mismatch_excess"):
        return text.strip().lower() in ("1", "true", "yes", "y", "co", "có")
    if key in ("min_picks_per_member",) and text.strip().lower() in ("", "none", "null"):
        return None
    return text.strip()


def parse_overrides(pairs: list[str]) -> dict:
    out: dict[str, Any] = {}
    for p in pairs or []:
        if "=" not in p:
            raise StoreError(f"Cần dạng key=value, nhận '{p}'.")
        k, v = p.split("=", 1)
        out[k.strip()] = coerce_override(k.strip(), v)
    return out


# ---------------------------------------------------------------- cuộc thi
COMPETITION_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$")


def validate_competition_id(cid: str) -> str:
    """id cuộc thi dùng làm tên thư mục/tệp (publish, export): chỉ chữ-số, `_`, `-` (chặn path traversal như `../x`)."""
    if not isinstance(cid, str) or not COMPETITION_ID_RE.match(cid):
        raise StoreError(f"id cuộc thi không hợp lệ (chỉ chữ/số/_/-, tối đa 64 ký tự): {cid!r}")
    return cid


def _iso(value: Any, label: str, required: bool = False) -> Optional[str]:
    if value in (None, ""):
        if required:
            raise StoreError(f"Thiếu {label}.")
        return None
    if isinstance(value, date):
        return value.isoformat()
    try:
        return date.fromisoformat(str(value)).isoformat()
    except ValueError as exc:
        raise StoreError(f"{label} không hợp lệ (cần YYYY-MM-DD): {value!r}") from exc


def create_competition(conn: sqlite3.Connection, *, name: str, year: int, end_date: Any, start_date: Any = None,
                       submission_deadline: Any = None, benchmark_id: str = "VNINDEX", timezone: str = "Asia/Ho_Chi_Minh",
                       competition_id: Optional[str] = None, demo: bool = False, actor: str = "cli") -> str:
    """Tạo cuộc thi (idempotent theo id: tạo lại cùng thông tin -> trả về id cũ; khác thông tin -> lỗi)."""
    if not str(name or "").strip():
        raise StoreError("Thiếu tên cuộc thi.")
    if year is None or int(year) < 2000 or int(year) > 2100:
        raise StoreError("Năm thi phải được xác nhận rõ (không mặc định năm hiện tại).")
    end = _iso(end_date, "end_date", required=True)
    start = _iso(start_date, "start_date")
    deadline = _iso(submission_deadline, "submission_deadline")
    if start and start > end:
        raise StoreError("start_date sau end_date.")
    cid = validate_competition_id(competition_id or f"{slug(name)}-{int(year)}")
    with tx(conn):
        existing = one(conn, "SELECT * FROM competitions WHERE id = ?", (cid,))
        if existing:
            same = (existing["name"], existing["year"], existing["end_date"], existing["start_date"], existing["benchmark_id"],
                    existing["submission_deadline"], existing["demo"]) == (name.strip(), int(year), end, start, benchmark_id, deadline, int(demo))
            if not same:
                raise StoreError(f"Cuộc thi '{cid}' đã tồn tại với thông tin khác.")
            return cid
        now = utc_now()
        conn.execute(
            "INSERT INTO competitions(id, name, year, start_date, submission_deadline, end_date, timezone, benchmark_id, demo, created_at, updated_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            (cid, name.strip(), int(year), start, deadline, end, timezone, benchmark_id, int(demo), now, now))
        record(conn, actor, "competition", cid, "CREATE", None,
               {"name": name.strip(), "year": int(year), "end_date": end, "demo": bool(demo)}, "Tạo cuộc thi")
    return cid


def update_competition_dates(conn: sqlite3.Connection, competition_id: str, *, start_date: Any = None, submission_deadline: Any = None,
                             end_date: Any = None, actor: str = "cli", reason: str = "") -> dict:
    """Sửa ngày bắt đầu / hạn nộp / ngày kết thúc (chỉ trường được truyền). Có audit; không sửa khi đã FINALIZED.

    Thể lệ đã duyệt chứa các ngày này nên bị khóa: sau khi sửa phải `rules-draft` + `rules-approve` để có version mới.
    """
    comp = get_competition(conn, competition_id)
    if comp["status"] == "FINALIZED":
        raise StoreError("Cuộc thi đã FINALIZED: không sửa ngày.")
    new = {"start_date": comp["start_date"], "submission_deadline": comp["submission_deadline"], "end_date": comp["end_date"]}
    given = {"start_date": start_date, "submission_deadline": submission_deadline, "end_date": end_date}
    for k, v in given.items():
        if v is not None:
            new[k] = _iso(v, k, required=(k == "end_date"))
    if new["start_date"] and new["start_date"] > new["end_date"]:
        raise StoreError("start_date sau end_date.")
    if new["start_date"] and new["submission_deadline"] and new["submission_deadline"] < new["start_date"]:
        raise StoreError("Hạn nộp trước ngày bắt đầu.")
    old = {k: comp[k] for k in new}
    if new == old:
        return {"changed": False, **new}
    with tx(conn):
        conn.execute("UPDATE competitions SET start_date = ?, submission_deadline = ?, end_date = ?, updated_at = ? WHERE id = ?",
                     (new["start_date"], new["submission_deadline"], new["end_date"], utc_now(), competition_id))
        record(conn, actor, "competition", competition_id, "UPDATE_DATES", old, new, reason or "Sửa ngày cuộc thi")
    return {"changed": True, **new}


def default_config(comp: sqlite3.Row) -> dict:
    return rules_to_config(Rules(
        competition_year=comp["year"], start_date=s2date(comp["start_date"]), submission_deadline=s2date(comp["submission_deadline"]),
        end_date=s2date(comp["end_date"]), timezone=comp["timezone"], benchmark_id=comp["benchmark_id"]))


def draft_rules(conn: sqlite3.Connection, competition_id: str, overrides: Optional[dict] = None, actor: str = "cli") -> int:
    """Tạo rule version DRAFT (mặc định từ thông tin cuộc thi + giá trị mặc định thận trọng). Idempotent theo config_hash."""
    comp = get_competition(conn, competition_id)
    if comp["status"] == "FINALIZED":
        raise StoreError("Cuộc thi đã FINALIZED: không tạo rule version mới.")
    cfg = default_config(comp)
    cfg.update(overrides or {})
    rules = rules_from_config(cfg)                 # kiểm tra hợp lệ
    cfg = rules_to_config(rules)
    h = sha256_hex(canonical_json(cfg))
    with tx(conn):
        # chỉ gộp với bản còn hiệu lực (DRAFT/APPROVED); bản SUPERSEDED không duyệt lại được nên cần version mới để quay về luật cũ
        dup = one(conn, "SELECT version FROM rule_versions WHERE competition_id = ? AND config_hash = ? AND status IN ('DRAFT','APPROVED') "
                        "ORDER BY version DESC LIMIT 1", (competition_id, h))
        if dup:
            return dup["version"]
        version = (one(conn, "SELECT COALESCE(MAX(version),0) AS v FROM rule_versions WHERE competition_id = ?", (competition_id,))["v"]) + 1
        conn.execute("INSERT INTO rule_versions(id, competition_id, version, config_json, config_hash, status, created_at) VALUES(?,?,?,?,?,?,?)",
                     (new_id("RV-"), competition_id, version, dumps(cfg), h, "DRAFT", utc_now()))
        record(conn, actor, "rule_version", f"{competition_id}#v{version}", "DRAFT", None, cfg, "Tạo rule version nháp")
    return version


def approve_rules(conn: sqlite3.Connection, competition_id: str, version: int, approved_by: str, reason: str = "") -> str:
    if not str(approved_by or "").strip():
        raise StoreError("Cần người duyệt (approved_by).")
    comp = get_competition(conn, competition_id)
    if comp["status"] == "FINALIZED":
        raise StoreError("Cuộc thi đã FINALIZED: không đổi luật.")
    with tx(conn):
        rv = one(conn, "SELECT * FROM rule_versions WHERE competition_id = ? AND version = ?", (competition_id, version))
        if rv is None:
            raise StoreError(f"Không có rule version v{version}.")
        if rv["status"] == "APPROVED":
            return rv["id"]
        if rv["status"] != "DRAFT":
            raise StoreError(f"Rule version v{version} ở trạng thái {rv['status']}, không duyệt được.")
        old = one(conn, "SELECT id FROM rule_versions WHERE competition_id = ? AND status = 'APPROVED'", (competition_id,))
        if old:
            conn.execute("UPDATE rule_versions SET status = 'SUPERSEDED' WHERE id = ?", (old["id"],))
        conn.execute("UPDATE rule_versions SET status = 'APPROVED', approved_by = ?, approved_at = ? WHERE id = ?",
                     (approved_by.strip(), utc_now(), rv["id"]))
        conn.execute("UPDATE competitions SET active_rule_version_id = ?, updated_at = ? WHERE id = ?", (rv["id"], utc_now(), competition_id))
        record(conn, approved_by, "rule_version", f"{competition_id}#v{version}", "APPROVE",
               {"status": "DRAFT"}, {"status": "APPROVED", "config_hash": rv["config_hash"]}, reason or "Duyệt rule version")
        return rv["id"]


def get_rule_version(conn: sqlite3.Connection, rule_version_id: str) -> sqlite3.Row:
    rv = one(conn, "SELECT * FROM rule_versions WHERE id = ?", (rule_version_id,))
    if rv is None:
        raise StoreError(f"Không có rule version '{rule_version_id}'.")
    return rv


def active_rule_version(conn: sqlite3.Connection, competition_id: str, *, allow_draft: bool = True) -> sqlite3.Row:
    """Rule đã duyệt đang hiệu lực; nếu chưa có và allow_draft: bản nháp mới nhất (chỉ cho tính DRAFT, không official)."""
    comp = get_competition(conn, competition_id)
    if comp["active_rule_version_id"]:
        return get_rule_version(conn, comp["active_rule_version_id"])
    if allow_draft:
        rv = one(conn, "SELECT * FROM rule_versions WHERE competition_id = ? ORDER BY version DESC LIMIT 1", (competition_id,))
        if rv:
            return rv
    raise StoreError("Cuộc thi chưa có rule version" + ("" if allow_draft else " đã duyệt") + ": chạy `rules-draft` / `rules-approve`.")


def rules_of(rv: sqlite3.Row) -> Rules:
    return rules_from_config(loads(rv["config_json"], {}))


def set_status(conn: sqlite3.Connection, competition_id: str, status: str, actor: str, reason: str = "") -> None:
    """Chuyển trạng thái tường minh. FINALIZED chỉ qua snapshots.finalize."""
    try:
        target = CompetitionStatus(status).value
    except ValueError as exc:
        raise StoreError(f"Trạng thái không hợp lệ: {status}") from exc
    if target == "FINALIZED":
        raise StoreError("Chốt FINALIZED bằng lệnh `finalize` (có kiểm điều kiện + snapshot).")
    with tx(conn):
        comp = get_competition(conn, competition_id)
        if comp["status"] == target:
            return
        if target not in TRANSITIONS[comp["status"]]:
            raise StoreError(f"Không chuyển được {comp['status']} -> {target}.")
        reason = require_reason(reason or "chuyển trạng thái", "việc chuyển trạng thái")
        conn.execute("UPDATE competitions SET status = ?, updated_at = ? WHERE id = ?", (target, utc_now(), competition_id))
        record(conn, actor, "competition", competition_id, "STATUS", {"status": comp["status"]}, {"status": target}, reason)


def list_competitions(conn: sqlite3.Connection) -> list[sqlite3.Row]:
    return all_rows(conn, "SELECT * FROM competitions ORDER BY created_at, rowid")
