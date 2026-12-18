"""Audit log + các thao tác sửa dữ liệu CÓ audit (before/after/reason). Mọi sửa đổi pick/thành viên/trạng thái đi qua đây."""
from __future__ import annotations

import sqlite3
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Any, Optional

from .db import (StoreError, all_rows, d2s, dumps, ensure_security, is_valid_ticker, loads, new_id, norm_exchange,
                 norm_name, norm_ticker, one, s2d, tx, utc_now)

PICK_EDITABLE = {"submission_date", "submission_timestamp", "official_entry_price", "entry_price_source", "thesis",
                 "ticker", "exchange", "member_id"}


def require_reason(reason: Optional[str], what: str = "thao tác này") -> str:
    if reason is None or not str(reason).strip():
        raise StoreError(f"Cần nhập lý do cho {what} (ghi vào audit).")
    return str(reason).strip()


def record(conn: sqlite3.Connection, actor: str, entity_type: str, entity_id: str, action: str,
           before: Any = None, after: Any = None, reason: str = "") -> str:
    """Ghi một audit event (append-only). Trả về id."""
    event_id = new_id("AUD-")
    conn.execute(
        "INSERT INTO audit_events(id, actor, entity_type, entity_id, action, before_json, after_json, reason, created_at) "
        "VALUES(?,?,?,?,?,?,?,?,?)",
        (event_id, actor or "system", entity_type, str(entity_id), action,
         dumps(before) if before is not None else None, dumps(after) if after is not None else None,
         reason or "", utc_now()))
    return event_id


def list_events(conn: sqlite3.Connection, entity_type: Optional[str] = None, entity_id: Optional[str] = None,
                limit: int = 200) -> list[dict]:
    sql, params = "SELECT * FROM audit_events", []
    cond = []
    if entity_type:
        cond.append("entity_type = ?"); params.append(entity_type)
    if entity_id:
        cond.append("entity_id = ?"); params.append(str(entity_id))
    if cond:
        sql += " WHERE " + " AND ".join(cond)
    sql += " ORDER BY created_at DESC, rowid DESC LIMIT ?"
    params.append(limit)
    out = []
    for r in all_rows(conn, sql, params):
        out.append({"id": r["id"], "actor": r["actor"], "entity_type": r["entity_type"], "entity_id": r["entity_id"],
                    "action": r["action"], "before": loads(r["before_json"]), "after": loads(r["after_json"]),
                    "reason": r["reason"], "created_at": r["created_at"]})
    return out


# ---------------------------------------------------------------- pick
def _pick_row(conn: sqlite3.Connection, pick_id: str) -> sqlite3.Row:
    row = one(conn, "SELECT * FROM picks WHERE id = ?", (pick_id,))
    if row is None:
        raise StoreError(f"Không có pick '{pick_id}'.")
    return row


def _ensure_not_final(conn: sqlite3.Connection, competition_id: str) -> None:
    status = one(conn, "SELECT status FROM competitions WHERE id = ?", (competition_id,))["status"]
    if status == "FINALIZED":
        raise StoreError("Cuộc thi đã FINALIZED: không sửa trực tiếp, dùng lệnh correct (snapshot mới có supersedes_id).")


def pick_snapshot(row: sqlite3.Row) -> dict:
    return {k: row[k] for k in ("member_id", "ticker", "exchange", "submission_date", "submission_timestamp",
                                "official_entry_price", "entry_price_source", "thesis", "admin_status", "admin_reason")}


def update_pick(conn: sqlite3.Connection, pick_id: str, changes: dict, actor: str, reason: str) -> dict:
    """Sửa trường của pick (ngày, giá, thesis, mã...). Bắt buộc lý do; sinh audit before/after."""
    reason = require_reason(reason, "việc sửa pick")
    bad = set(changes) - PICK_EDITABLE
    if bad:
        raise StoreError("Trường không được sửa: " + ", ".join(sorted(bad)))
    with tx(conn):
        row = _pick_row(conn, pick_id)
        _ensure_not_final(conn, row["competition_id"])
        before = pick_snapshot(row)
        new = dict(before)
        updates: dict[str, Any] = {}
        sec_exchange = row["exchange"]
        if changes.get("exchange"):
            try:
                sec_exchange = norm_exchange(changes["exchange"])
            except ValueError as exc:
                raise StoreError(f"Sàn không hợp lệ: {changes['exchange']!r}") from exc
        for key, value in changes.items():
            if key == "submission_date":
                try:
                    value = date.fromisoformat(str(value)).isoformat()
                except ValueError as exc:
                    raise StoreError(f"Ngày không hợp lệ (cần YYYY-MM-DD): {value!r}") from exc
            elif key == "official_entry_price":
                if value in (None, ""):
                    value = None
                else:
                    try:
                        dec = Decimal(str(value))
                    except InvalidOperation as exc:
                        raise StoreError(f"Giá không hợp lệ: {value!r}") from exc
                    if not dec.is_finite() or dec <= 0:
                        raise StoreError("Giá vào phải > 0.")
                    value = d2s(dec)
            elif key == "ticker":
                value = norm_ticker(value)
                if not is_valid_ticker(value):
                    raise StoreError(f"Mã cổ phiếu không hợp lệ: {value!r}")
                updates["security_id"] = ensure_security(conn, value, sec_exchange)
            elif key == "exchange":
                try:
                    value = norm_exchange(value)
                except ValueError as exc:
                    raise StoreError(f"Sàn không hợp lệ: {value!r}") from exc
            elif key == "member_id":
                if one(conn, "SELECT 1 FROM members WHERE id = ?", (value,)) is None:
                    raise StoreError(f"Không có thành viên '{value}'.")
            updates[key] = value
            new[key] = value
        if not updates:
            return before
        sets = ", ".join(f"{k} = ?" for k in updates) + ", updated_at = ?"
        conn.execute(f"UPDATE picks SET {sets} WHERE id = ?", (*updates.values(), utc_now(), pick_id))
        record(conn, actor, "pick", pick_id, "UPDATE", before, new, reason)
        return new


def set_pick_status(conn: sqlite3.Connection, pick_id: str, status: Optional[str], actor: str, reason: str) -> None:
    """status: 'WITHDRAWN' | 'DISQUALIFIED' | None (khôi phục). Có lý do + audit."""
    if status not in (None, "WITHDRAWN", "DISQUALIFIED"):
        raise StoreError("Trạng thái pick admin chỉ là WITHDRAWN, DISQUALIFIED hoặc khôi phục.")
    reason = require_reason(reason, "việc đổi trạng thái pick")
    with tx(conn):
        row = _pick_row(conn, pick_id)
        _ensure_not_final(conn, row["competition_id"])
        before = pick_snapshot(row)
        conn.execute("UPDATE picks SET admin_status = ?, admin_reason = ?, updated_at = ? WHERE id = ?",
                     (status, reason if status else "", utc_now(), pick_id))
        after = dict(before, admin_status=status, admin_reason=reason if status else "")
        record(conn, actor, "pick", pick_id, "SET_STATUS" if status else "REINSTATE", before, after, reason)


def add_resolution(conn: sqlite3.Connection, pick_id: str, resolution_type: str, actor: str, reason: str) -> str:
    """Admin ghi nhận đã xử lý pick PENDING/REVIEW (vd loại khỏi bảng official kèm lý do). Điều kiện cho finalize."""
    reason = require_reason(reason, "việc xử lý pick tồn đọng")
    with tx(conn):
        row = _pick_row(conn, pick_id)
        _ensure_not_final(conn, row["competition_id"])
        res_id = new_id("RES-")
        conn.execute("INSERT INTO pick_resolutions(id, competition_id, pick_id, resolution_type, reason, actor, created_at) "
                     "VALUES(?,?,?,?,?,?,?)",
                     (res_id, row["competition_id"], pick_id, resolution_type, reason, actor, utc_now()))
        record(conn, actor, "pick", pick_id, "RESOLVE", None,
               {"resolution_id": res_id, "type": resolution_type}, reason)
        return res_id


# ---------------------------------------------------------------- thành viên
def rename_member(conn: sqlite3.Connection, member_id: str, display_name: str, actor: str, reason: str) -> None:
    reason = require_reason(reason, "việc đổi tên thành viên")
    with tx(conn):
        row = one(conn, "SELECT * FROM members WHERE id = ?", (member_id,))
        if row is None:
            raise StoreError(f"Không có thành viên '{member_id}'.")
        conn.execute("UPDATE members SET display_name = ?, updated_at = ? WHERE id = ?", (display_name.strip(), utc_now(), member_id))
        record(conn, actor, "member", member_id, "RENAME", {"display_name": row["display_name"]},
               {"display_name": display_name.strip()}, reason)


def map_alias(conn: sqlite3.Connection, name: str, member_id: str, actor: str, reason: str = "") -> None:
    """Admin ánh xạ một tên (trong file nguồn) vào member_id cụ thể. Không tự gộp: mỗi alias trỏ đúng một thành viên."""
    key = norm_name(name)
    if not key:
        raise StoreError("Tên rỗng.")
    reason = require_reason(reason or "ánh xạ tên thành viên", "việc ánh xạ tên")
    with tx(conn):
        if one(conn, "SELECT 1 FROM members WHERE id = ?", (member_id,)) is None:
            raise StoreError(f"Không có thành viên '{member_id}'.")
        existing = one(conn, "SELECT member_id FROM member_aliases WHERE alias_norm = ?", (key,))
        if existing:
            if existing["member_id"] == member_id:
                return
            raise StoreError(f"Tên '{name}' đã ánh xạ vào thành viên {existing['member_id']}; không ghi đè âm thầm.")
        conn.execute("INSERT INTO member_aliases(id, alias_norm, member_id, created_by, created_at) VALUES(?,?,?,?,?)",
                     (new_id("ALS-"), key, member_id, actor, utc_now()))
        record(conn, actor, "member", member_id, "MAP_ALIAS", None, {"alias": name}, reason)
