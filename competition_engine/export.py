"""Xuất kết quả (CSV / XLSX / zip) từ ĐÚNG run đang hiển thị (snapshot official nếu có). Chống formula injection.

Sheet (spec §9): Leaderboard_Picks, Leaderboard_Members, Picks_Input, Rulebook, Data_Quality, Price_Sources,
Calculation_Metadata, Corporate_Actions. Ô chuỗi bắt đầu bằng = + - @ TAB CR được tiền tố `'`; số (Decimal/int/float) giữ nguyên.
"""
from __future__ import annotations

import csv
import io
import json
import sqlite3
import zipfile
from collections import OrderedDict
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any, Optional

from .db import StoreError, all_rows, d2s, loads, loads_tagged, one, sha256_hex
from .snapshots import resolve_run

FORMULA_TRIGGERS = ("=", "+", "-", "@", "\t", "\r")
SHEETS = ["Leaderboard_Picks", "Leaderboard_Members", "Picks_Input", "Rulebook", "Data_Quality", "Price_Sources",
          "Calculation_Metadata", "Corporate_Actions"]


def sanitize_cell(value: Any) -> Any:
    """Chỉ chuỗi mới có nguy cơ công thức: thêm `'` đầu ô. Số/ngày/None giữ nguyên."""
    if isinstance(value, str) and value.startswith(FORMULA_TRIGGERS):
        return "'" + value
    return value


def _cell(value: Any) -> Any:
    """Chuẩn hóa giá trị dùng chung cho CSV/XLSX (trước khi sanitize)."""
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, sort_keys=True, default=str)
    return value


def _rank_key(row_rank: Optional[int], ident: str):
    return (row_rank is None, row_rank if row_rank is not None else 0, ident)


def build_tables(conn: sqlite3.Connection, competition_id: str, run_id: Optional[str] = None) -> tuple[dict, "OrderedDict[str, tuple[list[str], list[list[Any]]]]"]:
    ctx = resolve_run(conn, competition_id, run_id)
    comp, run, rv, rev, out, snap = ctx["comp"], ctx["run"], ctx["rule_version"], ctx["revision"], ctx["output"], ctx["snapshot"]
    status_label = ("DEMO - " if comp["demo"] else "") + (f"OFFICIAL (snapshot {snap['id']})" if ctx["is_official"] else "DRAFT/PROVISIONAL (chưa phải kết quả official)")
    t: "OrderedDict[str, tuple[list[str], list[list[Any]]]]" = OrderedDict()

    picks = sorted(out.picks, key=lambda p: _rank_key(p.rank, p.pick_id))
    t["Leaderboard_Picks"] = (
        ["rank", "pick_id", "member_id", "member_name", "ticker", "exchange", "submission_date", "entry_session", "entry_price", "valuation_session",
         "price_session", "end_price", "holding_sessions", "holding_days", "stock_return", "benchmark_return", "excess_pp", "relative_return",
         "max_drawdown", "volatility", "metric_value", "status", "official", "flags", "unavailable", "run_id", "as_of", "label"],
        [[p.rank, p.pick_id, p.member_id, p.member_name, p.ticker, p.exchange, p.submission_date, p.entry_session, p.entry_price, p.valuation_session,
          p.price_session, p.end_price, p.holding_sessions, p.holding_days, p.stock_return, p.benchmark_return, p.excess_pp, p.relative_return,
          p.max_drawdown, p.volatility, p.metric_value, p.status.value, p.official, "; ".join(f"{f.code}: {f.message}" for f in p.flags),
          json.dumps(p.unavailable, ensure_ascii=False, sort_keys=True) if p.unavailable else "", run["id"], run["effective_as_of"], status_label]
         for p in picks])
    members = sorted(out.members, key=lambda m: _rank_key(m.rank, m.member_id))
    t["Leaderboard_Members"] = (
        ["rank", "member_id", "member_name", "metric_value", "count_total", "count_valid", "count_pending", "count_excluded", "raw_mean",
         "excess_mean_pp", "win_rate_vs_benchmark", "best_pick_id", "worst_pick_id", "mean_holding_sessions", "status", "flags", "run_id", "as_of", "label"],
        [[m.rank, m.member_id, m.member_name, m.metric_value, m.count_total, m.count_valid, m.count_pending, m.count_excluded, m.raw_mean,
          m.excess_mean_pp, m.win_rate_vs_benchmark, m.best_pick_id, m.worst_pick_id, m.mean_holding_sessions, m.status,
          "; ".join(f"{f.code}: {f.message}" for f in m.flags), run["id"], run["effective_as_of"], status_label] for m in members])

    inp_rows = []
    for r in all_rows(conn, "SELECT p.*, m.display_name, ir.row_no, ir.import_id, i.file_hash, i.filename FROM picks p JOIN members m ON m.id = p.member_id "
                            "LEFT JOIN import_rows ir ON ir.id = p.source_row_id LEFT JOIN imports i ON i.id = ir.import_id "
                            "WHERE p.competition_id = ? ORDER BY p.submission_date, p.id", (competition_id,)):
        inp_rows.append([r["id"], r["external_pick_id"], r["member_id"], r["display_name"], r["ticker"], r["exchange"], r["submission_date"],
                         r["submission_timestamp"], loads_none(r["official_entry_price"]), r["entry_price_source"], r["thesis"], r["admin_status"],
                         r["admin_reason"], r["filename"], r["import_id"], r["row_no"], r["file_hash"]])
    t["Picks_Input"] = (["pick_id", "external_pick_id", "member_id", "member_name", "ticker", "exchange", "submission_date", "submission_timestamp",
                         "official_entry_price", "entry_price_source", "thesis", "admin_status", "admin_reason", "import_file", "import_id",
                         "import_row", "import_file_sha256"], inp_rows)

    cfg = loads(rv["config_json"], {})
    rule_rows = [["rule_version", f"v{rv['version']}"], ["config_hash", rv["config_hash"]], ["rule_status", rv["status"]],
                 ["approved_by", rv["approved_by"]], ["approved_at", rv["approved_at"]], ["tie_policy", "DENSE_RANK"]]
    rule_rows += [[k, v if not isinstance(v, list) else ", ".join(map(str, v))] for k, v in sorted(cfg.items())]
    t["Rulebook"] = (["key", "value"], rule_rows)

    quality = loads(rev["quality_json"], {}) if rev else {}
    dq: list[list[Any]] = []
    cov = quality.get("coverage", {})
    if cov:
        dq.append(["coverage", "requested", "", cov.get("requested")])
        dq.append(["coverage", "available", "", cov.get("available")])
        for m in cov.get("missing", []):
            dq.append(["coverage", "missing", m, "Không có dữ liệu giá"])
    for s in quality.get("stale", []):
        dq.append(["stale", s.get("ticker", ""), s.get("last_session", ""), s.get("reason", "")])
    for i in quality.get("issues", []):
        dq.append(["issue", i.get("severity"), f"{i.get('code')} {i.get('entity') or ''}".strip(), i.get("message")])
    for p in out.picks:
        if p.status.value not in ("VALID",):
            dq.append(["pick_status", p.status.value, p.pick_id, f"{p.ticker} / {p.member_name}: {p.entry_reason}"])
    for w in out.warnings:
        dq.append(["run_warning", w.severity, w.code, w.message])
    t["Data_Quality"] = (["section", "severity_or_key", "entity", "detail"], dq)

    srcs = []
    if rev:
        for s in all_rows(conn, "SELECT * FROM source_records WHERE data_revision_id = ? ORDER BY created_at, rowid", (rev["id"],)):
            srcs.append([s["id"], s["provider"], s["label"], s["source_uri"], s["retrieved_at"], s["methodology"], s["content_hash"], rev["id"], rev["revision_hash"]])
    t["Price_Sources"] = (["source_id", "provider", "label", "source_uri", "retrieved_at", "methodology", "content_hash", "data_revision_id", "revision_hash"], srcs)

    meta = [["competition_id", comp["id"]], ["competition_name", comp["name"]], ["year", comp["year"]], ["competition_status", comp["status"]],
            ["demo", bool(comp["demo"])], ["label", status_label], ["run_id", run["id"]], ["requested_as_of", run["requested_as_of"]],
            ["effective_as_of", run["effective_as_of"]], ["price_session", run["price_session"]], ["end_session", run["end_session"]],
            ["engine_version", run["engine_version"]], ["rule_version", f"v{rv['version']}"], ["rule_hash", rv["config_hash"]],
            ["data_revision_id", rev["id"] if rev else None], ["data_revision_hash", rev["revision_hash"] if rev else None],
            ["is_official", ctx["is_official"]], ["snapshot_id", snap["id"] if snap else None], ["manifest_hash", snap["manifest_hash"] if snap else None],
            ["run_generated_at", run["finished_at"] or run["created_at"]], ["benchmark_id", comp["benchmark_id"]]]
    for k, v in sorted((out.summary or {}).items()):
        meta.append([f"summary.{k}", v])
    t["Calculation_Metadata"] = (["key", "value"], meta)

    ca = []
    if rev:
        for r in all_rows(conn, "SELECT ca.*, s.canonical_ticker FROM corporate_actions ca JOIN securities s ON s.id = ca.security_id WHERE ca.data_revision_id = ? "
                                "ORDER BY ca.effective_date, ca.id", (rev["id"],)):
            terms = loads_tagged(r["terms_json"], {})
            ca.append([r["id"], r["canonical_ticker"], r["action_type"], r["effective_date"], r["record_date"],
                       json.dumps({k: (d2s(v) if isinstance(v, Decimal) else v) for k, v in terms.items()}, ensure_ascii=False, sort_keys=True),
                       bool(r["verified"]), r["source_id"]])
    t["Corporate_Actions"] = (["action_id", "ticker", "action_type", "ex_date", "record_date", "terms", "verified", "source_id"], ca)
    info = {"competition_id": comp["id"], "run_id": run["id"], "is_official": ctx["is_official"], "snapshot_id": snap["id"] if snap else None,
            "manifest_hash": snap["manifest_hash"] if snap else None, "demo": bool(comp["demo"]), "label": status_label}
    return info, t


def loads_none(text: Optional[str]) -> Optional[Decimal]:
    return Decimal(text) if text else None


# ---------------------------------------------------------------- ghi định dạng
def _csv_text(headers: list[str], rows: list[list[Any]]) -> str:
    buf = io.StringIO(newline="")
    w = csv.writer(buf, lineterminator="\n")
    w.writerow([sanitize_cell(_cell(h)) for h in headers])
    for row in rows:
        out = []
        for v in row:
            v = _cell(v)
            if isinstance(v, Decimal):
                out.append(d2s(v))              # số: giữ nguyên chữ số chính xác, KHÔNG tiền tố (kể cả số âm)
            else:
                out.append("" if v is None else sanitize_cell(v))
        w.writerow(out)
    return buf.getvalue()


def _xlsx_text(value: Any) -> Any:
    """Ký tự điều khiển (vd \x0b dán từ Word/PDF) làm openpyxl ném IllegalCharacterError và hỏng cả file xuất: thay bằng U+FFFD."""
    if isinstance(value, str):
        from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
        return ILLEGAL_CHARACTERS_RE.sub("\ufffd", value)
    return value


def _write_xlsx(path: Path, tables) -> None:
    from openpyxl import Workbook
    from openpyxl.styles import Font

    wb = Workbook()
    wb.remove(wb.active)
    for name, (headers, rows) in tables.items():
        ws = wb.create_sheet(name[:31])
        ws.append([sanitize_cell(_xlsx_text(_cell(h))) for h in headers])
        for c in ws[1]:
            c.font = Font(bold=True)
        for row in rows:
            out = []
            for v in row:
                v = _cell(v)
                if isinstance(v, Decimal):
                    v = float(v)
                out.append(sanitize_cell(_xlsx_text(v)))
            ws.append(out)
        for cell_row in ws.iter_rows(min_row=1):
            for c in cell_row:
                if isinstance(c.value, str):
                    c.data_type = "s"           # không bao giờ để openpyxl suy thành công thức
        ws.freeze_panes = "A2"
        for i, h in enumerate(headers, start=1):
            ws.column_dimensions[ws.cell(row=1, column=i).column_letter].width = max(12, min(48, len(str(h)) + 4))
    path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)


def export_competition(conn: sqlite3.Connection, competition_id: str, out: str | Path, fmt: str = "zip", run_id: Optional[str] = None) -> dict:
    """fmt: csv (out = thư mục) | xlsx (out = file hoặc thư mục) | zip (out = file hoặc thư mục). Trả {format, paths, run_id, ...}."""
    fmt = fmt.lower()
    if fmt not in ("csv", "xlsx", "zip"):
        raise StoreError("Định dạng export chỉ là csv, xlsx hoặc zip.")
    info, tables = build_tables(conn, competition_id, run_id)
    out = Path(out)
    stem = f"{competition_id}_{info['run_id']}"
    paths: list[str] = []
    if fmt == "csv":
        out.mkdir(parents=True, exist_ok=True)
        for name, (headers, rows) in tables.items():
            p = out / f"{name}.csv"
            p.write_text(_csv_text(headers, rows), encoding="utf-8-sig", newline="")
            paths.append(str(p))
    elif fmt == "xlsx":
        p = out if out.suffix.lower() == ".xlsx" else out / f"{stem}.xlsx"
        _write_xlsx(p, tables)
        paths.append(str(p))
    else:
        p = out if out.suffix.lower() == ".zip" else out / f"{stem}.zip"
        p.parent.mkdir(parents=True, exist_ok=True)
        files: "OrderedDict[str, bytes]" = OrderedDict()
        for name, (headers, rows) in tables.items():
            files[f"{name}.csv"] = _csv_text(headers, rows).encode("utf-8-sig")
        tmp_xlsx = p.with_suffix(".tmp.xlsx")
        _write_xlsx(tmp_xlsx, tables)
        files[f"{stem}.xlsx"] = tmp_xlsx.read_bytes()
        tmp_xlsx.unlink()
        manifest = dict(info, files={n: sha256_hex(b) for n, b in files.items()}, note="Mọi bảng cùng một run và rule version (spec §9/§24).")
        files["MANIFEST.json"] = json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True).encode("utf-8")
        with zipfile.ZipFile(p, "w", zipfile.ZIP_DEFLATED) as z:
            for name, data in files.items():
                zi = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                zi.compress_type = zipfile.ZIP_DEFLATED
                z.writestr(zi, data)
        paths.append(str(p))
    return dict(info, format=fmt, paths=paths, sheets=list(tables))
