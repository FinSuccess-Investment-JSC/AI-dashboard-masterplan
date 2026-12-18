"""Dựng view.json + index.json (schema 1, xem DESIGN.md) từ DB. Mọi số lấy từ run đã lưu; UI không tính lại."""
from __future__ import annotations

import json
import os
import sqlite3
import tempfile
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any, Optional

from .competition import COMPETITION_ID_RE
from .db import PACKAGE_DIR, StoreError, all_rows, get_competition, loads, loads_tagged, one, s2date
from .domain import PickStatus
from .snapshots import list_snapshots, resolve_run

SCHEMA = 1
DEFAULT_OUT = "data/competition"
PUBLIC_DATA_DIR = PACKAGE_DIR.parent / "data"      # thư mục dữ liệu được commit lên site công khai: cuộc thi thật không được ghi vào đây
LOCAL_REAL_DIR = PUBLIC_DATA_DIR / "competition" / "_real"   # ngoại lệ duy nhất: thư mục xem cục bộ đã được .gitignore (không bao giờ được git theo dõi)


def num(value: Any) -> Optional[float]:
    if value is None:
        return None
    if isinstance(value, Decimal):
        value = float(value)
    elif isinstance(value, bool) or not isinstance(value, (int, float)):
        return value
    return 0.0 if value == 0 and isinstance(value, float) else value      # -0.0 -> 0.0 (JSON không nên có "-0.0")


def _json_safe(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return num(obj)
    if isinstance(obj, date):
        return obj.isoformat()
    if isinstance(obj, dict):
        return {k: _json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_json_safe(v) for v in obj]
    return obj


def _iso(d: Optional[date]) -> Optional[str]:
    return d.isoformat() if d else None


def _flags(flags) -> list[dict]:
    return [{"code": f.code, "message": f.message, "severity": f.severity} for f in flags]


def _rank_history(conn: sqlite3.Connection, competition_id: str, run) -> list[dict]:
    """Xếp hạng theo từng ngày tính (cùng rule version, tới ngày của run hiện tại); rỗng nếu < 2 mốc."""
    rows = all_rows(conn, "SELECT id, effective_as_of FROM calculation_runs WHERE competition_id = ? AND status = 'SUCCEEDED' AND rule_version_id = ? "
                          "AND effective_as_of IS NOT NULL AND effective_as_of <= ? ORDER BY effective_as_of, created_at, rowid",
                    (competition_id, run["rule_version_id"], run["effective_as_of"]))
    latest: dict[str, str] = {}
    for r in rows:
        latest[r["effective_as_of"]] = r["id"]
    if run["effective_as_of"]:
        latest[run["effective_as_of"]] = run["id"]      # mốc của chính run đang xem phải dùng đúng run đó (không phải run tạo sau cùng ngày)
    if len(latest) < 2:
        return []
    out = []
    for as_of in sorted(latest)[-60:]:
        rid = latest[as_of]
        picks = {r["pick_id"]: r["rank"] for r in all_rows(conn, "SELECT pick_id, rank FROM pick_performance WHERE run_id = ? AND rank IS NOT NULL", (rid,))}
        members = {r["member_id"]: r["rank"] for r in all_rows(conn, "SELECT member_id, rank FROM member_performance WHERE run_id = ? AND rank IS NOT NULL", (rid,))}
        out.append({"as_of": as_of, "picks": picks, "members": members})
    return out


def _corporate_actions(conn: sqlite3.Connection, revision_id: Optional[str], security_id: str, start: Optional[date], end: Optional[date]) -> list[dict]:
    if not revision_id or start is None or end is None:
        return []
    out = []
    for r in all_rows(conn, "SELECT * FROM corporate_actions WHERE data_revision_id = ? AND security_id = ? AND effective_date > ? AND effective_date <= ? "
                            "ORDER BY effective_date, id", (revision_id, security_id, start.isoformat(), end.isoformat())):
        out.append({"type": r["action_type"], "ex_date": r["effective_date"], "terms": _json_safe(loads_tagged(r["terms_json"], {}))})
    return out


def _data_quality(conn: sqlite3.Connection, ctx: dict, picks_json: list[dict]) -> dict:
    comp, run, rev, out = ctx["comp"], ctx["run"], ctx["revision"], ctx["output"]
    tickers = sorted({r["ticker"] for r in all_rows(conn, "SELECT ticker FROM picks WHERE competition_id = ?", (comp["id"],))})
    available: set[str] = set()
    if rev:
        available = {r["ticker"] for r in all_rows(conn, "SELECT DISTINCT rs.ticker FROM revision_securities rs JOIN market_prices mp "
                                                          "ON mp.security_id = rs.security_id AND mp.data_revision_id = rs.data_revision_id "
                                                          "WHERE rs.data_revision_id = ?", (rev["id"],))}
    missing = [t for t in tickers if t not in available]
    quality = loads(rev["quality_json"], {}) if rev else {}
    issues = [dict(i) for i in quality.get("issues", [])]
    for p in out.picks:
        if p.status not in (PickStatus.VALID, PickStatus.INELIGIBLE, PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED):
            issues.append({"severity": "warning", "code": f"PICK_{p.status.value}", "entity": p.pick_id,
                           "message": f"Pick {p.pick_id} ({p.ticker}, {p.member_name}) đang {p.status.value}" + (f": {p.entry_reason}" if p.entry_reason else "")})
    for w in out.warnings:
        issues.append({"severity": w.severity, "code": w.code, "message": w.message, "entity": ""})
    pending_imports = all_rows(conn, "SELECT id, status FROM imports WHERE competition_id = ? AND status = 'PREVIEW'", (comp["id"],))
    for imp in pending_imports:
        issues.append({"severity": "warning", "code": "IMPORT_PENDING", "message": f"Import {imp['id']} chưa commit.", "entity": imp["id"]})
    if rev is None:
        issues.append({"severity": "error", "code": "NO_DATA_REVISION", "message": "Run không gắn data revision.", "entity": ""})
    stale = [dict(s) for s in quality.get("stale", [])]
    for p in out.picks:
        if p.status == PickStatus.STALE_PROVISIONAL or any(f.code == "STALE_PRICE" for f in p.flags):
            stale.append({"ticker": p.ticker, "pick_id": p.pick_id, "last_session": _iso(p.price_session), "valuation_session": _iso(p.valuation_session),
                          "reason": "Định giá bằng giá cũ (stale), chỉ tạm tính."})
    sources = []
    if rev:
        for s in all_rows(conn, "SELECT * FROM source_records WHERE data_revision_id = ? ORDER BY created_at, rowid", (rev["id"],)):
            sources.append({"id": s["id"], "label": s["label"], "provider": s["provider"], "methodology": s["methodology"],
                            "retrieved_at": s["retrieved_at"], "content_hash": s["content_hash"]})
    return {"coverage": {"requested": len(tickers), "available": len([t for t in tickers if t in available]), "missing": missing},
            "stale": stale, "sources": sources, "issues": issues, "last_sync": rev["created_at"] if rev else None}


def mask_name(name: str) -> str:
    """Tên rút gọn để đưa lên site công khai: họ giữ nguyên, các tên đệm/tên chỉ còn chữ cái đầu ("Trần Minh Anh" -> "Trần M. A.")."""
    parts = str(name or "").split()
    if not parts:
        return "Ẩn danh"
    if len(parts) == 1:
        return parts[0][0] + "."
    return " ".join([parts[0]] + [w[0].upper() + "." for w in parts[1:]])


def anonymize_view(view: dict) -> dict:
    """Che danh tính thành viên trong view.json: tên rút gọn, Guest User -> "Khách ẩn danh N", member_id (có chứa slug tên) -> "TV-NN".

    Thay trên chuỗi JSON để phủ mọi chỗ (pick, member, rank_history, cờ...). Có rà lại: còn sót tên/slug gốc thì báo lỗi, không ghi.
    """
    people = {}
    for src in (view.get("members", []), view.get("picks", [])):
        for x in src:
            people.setdefault(x["member_id"], x["member_name"])
    ids = sorted(people)
    id_map = {mid: f"TV-{i + 1:02d}" for i, mid in enumerate(ids)}
    name_map: dict[str, str] = {}
    used: dict[str, int] = {}
    guests = 0
    for mid in ids:
        name = people[mid]
        if name.strip().lower().startswith("guest user"):
            guests += 1
            masked = f"Khách ẩn danh {guests}"
        else:
            masked = mask_name(name)
        used[masked] = used.get(masked, 0) + 1
        if used[masked] > 1:
            masked = f"{masked} ({used[masked]})"
        name_map[name] = masked
    text = json.dumps(view, ensure_ascii=False)
    for old in sorted(name_map, key=len, reverse=True):
        text = text.replace(json.dumps(old, ensure_ascii=False)[1:-1], name_map[old])
    for old in sorted(id_map, key=len, reverse=True):
        text = text.replace(old, id_map[old])
    leaks = [x for x in list(name_map) + ids if x and x in text]
    if leaks:
        raise StoreError("Che danh tính chưa sạch, còn sót: " + ", ".join(sorted(set(leaks))[:5]))
    return json.loads(text)


def build_view(conn: sqlite3.Connection, competition_id: str, run_id: Optional[str] = None) -> dict:
    ctx = resolve_run(conn, competition_id, run_id)
    comp, run, rv, rev, out, snap = ctx["comp"], ctx["run"], ctx["rule_version"], ctx["revision"], ctx["output"], ctx["snapshot"]
    cfg = loads(rv["config_json"], {})
    thesis = {r["id"]: r["thesis"] for r in all_rows(conn, "SELECT id, thesis FROM picks WHERE competition_id = ?", (competition_id,))}
    sec_of = {r["id"]: r["security_id"] for r in all_rows(conn, "SELECT id, security_id FROM picks WHERE competition_id = ?", (competition_id,))}
    ext_of = {r["id"]: r["external_pick_id"] for r in all_rows(conn, "SELECT id, external_pick_id FROM picks WHERE competition_id = ?", (competition_id,))}

    def submission_id(pid: str, ticker: str) -> Optional[str]:
        ext = ext_of.get(pid) or ""
        suffix = "-" + ticker
        # Chỉ file form khảo sát có external_pick_id dạng "<SN>-<MÃ>"; file chuẩn (mỗi dòng một pick) thì không có khái niệm "lần nộp".
        return ext[:-len(suffix)] if ext.endswith(suffix) and len(ext) > len(suffix) else None

    subs_by_member: dict[str, set] = {}
    for p in out.picks:
        sid = submission_id(p.pick_id, p.ticker)
        if sid:
            subs_by_member.setdefault(p.member_id, set()).add(sid)

    def import_flags(p) -> list[dict]:
        extra = []
        if (p.member_name or "").strip().lower().startswith("guest user"):
            extra.append({"code": "GUEST_MEMBER", "message": "Tài khoản Guest User: danh tính không ổn định, admin cần ánh xạ thành viên thật.", "severity": "warning"})
        if len(subs_by_member.get(p.member_id, ())) > 1:
            extra.append({"code": "MULTIPLE_SUBMISSIONS", "message": "Thành viên nộp nhiều lần (nhiều dòng form); mọi pick đều được giữ, admin quyết định cách tính.", "severity": "info"})
        if not (p.exchange or "").strip():
            extra.append({"code": "EXCHANGE_UNRESOLVED", "message": "Chưa xác định sàn giao dịch của mã.", "severity": "warning"})
        have = {f.code for f in p.flags}
        return [f for f in extra if f["code"] not in have]

    def stated_price(text: str) -> Optional[str]:
        marker = "[Form] Ngày chốt giá khai báo:"
        if marker not in (text or ""):
            return None
        tail = text.split(marker, 1)[1].split("(tham khảo", 1)[0].strip()
        return tail or None

    picks = []
    for p in out.picks:
        picks.append({
            "pick_id": p.pick_id, "rank": p.rank, "metric_value": num(p.metric_value), "member_id": p.member_id, "member_name": p.member_name,
            "ticker": p.ticker, "exchange": p.exchange, "submission_date": p.submission_date.isoformat(), "entry_session": _iso(p.entry_session),
            "entry_price": num(p.entry_price), "entry_price_source": p.entry_price_source, "entry_reason": p.entry_reason,
            "valuation_session": _iso(p.valuation_session), "price_session": _iso(p.price_session), "end_price": num(p.end_price),
            "holding_sessions": p.holding_sessions, "holding_days": p.holding_days, "stock_return": num(p.stock_return),
            "benchmark_return": num(p.benchmark_return), "excess_pp": num(p.excess_pp), "relative_return": num(p.relative_return),
            "max_drawdown": num(p.max_drawdown), "volatility": num(p.volatility), "status": p.status.value, "entry_status": p.entry_status.value,
            "official": p.official, "thesis": thesis.get(p.pick_id, ""), "flags": _flags(p.flags) + import_flags(p), "unavailable": dict(p.unavailable),
            "external_pick_id": ext_of.get(p.pick_id), "submission_id": submission_id(p.pick_id, p.ticker), "stated_price_text": stated_price(thesis.get(p.pick_id, "")),
            "corporate_actions": _corporate_actions(conn, run["data_revision_id"], sec_of.get(p.pick_id, p.ticker), p.entry_session, p.price_session)})
    members = [{
        "member_id": m.member_id, "member_name": m.member_name, "rank": m.rank, "metric_value": num(m.metric_value),
        "count_total": m.count_total, "count_valid": m.count_valid, "count_pending": m.count_pending, "count_excluded": m.count_excluded,
        "raw_mean": num(m.raw_mean), "excess_mean_pp": num(m.excess_mean_pp), "win_rate_vs_benchmark": num(m.win_rate_vs_benchmark),
        "best_pick_id": m.best_pick_id, "worst_pick_id": m.worst_pick_id, "mean_holding_sessions": num(m.mean_holding_sessions),
        "status": m.status, "flags": _flags(m.flags)} for m in out.members]
    series = {pid: [{"d": pt.session.isoformat(), "h": pt.holding_index, "stock_wealth": num(pt.stock_wealth), "benchmark_wealth": num(pt.benchmark_wealth),
                     "raw_return": num(pt.raw_return), "excess_pp": num(pt.excess_pp), "drawdown": num(pt.drawdown)} for pt in pts]
              for pid, pts in sorted(out.series.items())}
    entries = [p.entry_session for p in out.picks if p.entry_session]
    bench_series = []
    if rev:
        lo = min(entries).isoformat() if entries else (comp["start_date"] or "0000-01-01")
        hi = out.effective_as_of.isoformat() if out.effective_as_of else comp["end_date"]
        bench_series = [{"d": r["session_date"], "close": num(Decimal(r["close"]))} for r in
                        all_rows(conn, "SELECT session_date, close FROM benchmark_prices WHERE data_revision_id = ? AND benchmark_id = ? "
                                       "AND session_date >= ? AND session_date <= ? ORDER BY session_date", (rev["id"], comp["benchmark_id"], lo, hi))]
    view = {
        "schema": SCHEMA, "demo": bool(comp["demo"]),
        "competition": {"id": comp["id"], "name": comp["name"], "year": comp["year"], "status": comp["status"], "start_date": comp["start_date"],
                        "end_date": comp["end_date"], "timezone": comp["timezone"], "benchmark_id": comp["benchmark_id"]},
        "rules": {"version": f"v{rv['version']}", "hash": rv["config_hash"], "status": rv["status"], "entry_policy": cfg.get("entry_policy"),
                  "return_basis": cfg.get("return_basis"), "benchmark_basis": cfg.get("benchmark_basis"), "ranking_metric": cfg.get("ranking_metric"),
                  "member_aggregation": cfg.get("member_aggregation"), "tie_policy": "DENSE_RANK", "official_precision": cfg.get("official_precision"),
                  "max_stale_sessions": cfg.get("max_stale_sessions"), "cash_dividend_policy": cfg.get("cash_dividend_policy")},
        "run": {"run_id": run["id"], "requested_as_of": run["requested_as_of"], "effective_as_of": run["effective_as_of"],
                "price_session": run["price_session"], "end_session": run["end_session"],
                "data_revision": rev["revision_hash"][:16] if rev else None, "engine_version": run["engine_version"],
                "generated_at": run["finished_at"] or run["created_at"], "is_official": ctx["is_official"],
                "snapshot_id": snap["id"] if snap else None, "manifest_hash": snap["manifest_hash"] if snap else None},
        "summary": _json_safe(out.summary),
        "picks": picks, "members": members, "series": series, "benchmark_series": bench_series,
        "rank_history": _rank_history(conn, competition_id, run),
        "snapshots": [{"id": s["id"], "generated_at": s["generated_at"], "status": s["status"], "manifest_hash": s["manifest_hash"],
                       "supersedes_id": s["supersedes_id"], "reason": s["reason"], "run_id": s["run_id"],
                       "current": s["id"] == comp["official_snapshot_id"]} for s in list_snapshots(conn, competition_id)],
    }
    view["data_quality"] = _data_quality(conn, ctx, picks)
    return view


def _atomic_write(path: Path, text: str) -> bool:
    """Ghi nguyên tử; trả False nếu nội dung không đổi (publish idempotent, không làm bẩn git)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file() and path.read_text(encoding="utf-8") == text:
        return False
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=path.name + ".", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    return True


def _is_within(path: Path, parent: Path) -> bool:
    try:
        Path(os.path.abspath(path)).relative_to(os.path.abspath(parent))
        return True
    except ValueError:
        return False


def publish(conn: sqlite3.Connection, out_dir: str | Path = DEFAULT_OUT, competition_ids: Optional[list[str]] = None, *,
            include_real: bool = False, anonymize: bool = False) -> dict:
    """Ghi <out>/<id>/view.json + <out>/index.json. Cuộc thi thật (demo=0) chỉ publish khi include_real=True."""
    out_dir = Path(out_dir)
    if include_real and not anonymize and _is_within(out_dir, PUBLIC_DATA_DIR) and not _is_within(out_dir, LOCAL_REAL_DIR):
        raise StoreError(f"Không publish cuộc thi THẬT vào {out_dir} (nằm trong {PUBLIC_DATA_DIR}, thư mục được commit lên site công khai) khi chưa che danh tính: "
                         "thêm --anonymize-names (tên rút gọn), hoặc dùng --out ngoài git (vd competition_engine/var/publish) / data/competition/_real (đã gitignore).")
    comps = all_rows(conn, "SELECT * FROM competitions ORDER BY created_at, rowid")
    if competition_ids:
        comps = [c for c in comps if c["id"] in competition_ids]
        missing = set(competition_ids) - {c["id"] for c in comps}
        if missing:
            raise StoreError("Không có cuộc thi: " + ", ".join(sorted(missing)))
    written, skipped = [], []
    entries = []
    for c in comps:
        if not COMPETITION_ID_RE.match(str(c["id"])):
            skipped.append({"id": c["id"], "reason": "id cuộc thi không hợp lệ (chỉ chữ/số/_/-): không dùng làm tên thư mục được."})
            continue
        if not c["demo"] and not include_real:
            skipped.append({"id": c["id"], "reason": "Cuộc thi thật: không publish ra site công khai (dùng --include-real và thư mục ngoài git)."})
            continue
        try:
            view = build_view(conn, c["id"])
            if anonymize and not c["demo"]:
                view = anonymize_view(view)
        except StoreError as exc:
            skipped.append({"id": c["id"], "reason": str(exc)})
            continue
        text = json.dumps(view, ensure_ascii=False, indent=1, allow_nan=False) + "\n"
        changed = _atomic_write(out_dir / c["id"] / "view.json", text)
        written.append({"id": c["id"], "path": str(out_dir / c["id"] / "view.json"), "changed": changed})
        entries.append({"id": c["id"], "name": c["name"], "year": c["year"], "status": c["status"], "demo": bool(c["demo"]), "view": f"{c['id']}/view.json"})
    index_path = out_dir / "index.json"
    existing: list[dict] = []
    if index_path.is_file():
        try:
            existing = json.loads(index_path.read_text(encoding="utf-8")).get("competitions", [])
        except (ValueError, OSError):
            existing = []
    keep = [e for e in existing if e.get("id") not in {x["id"] for x in entries} and (out_dir / str(e.get("view", ""))).is_file()]
    merged = sorted(keep + entries, key=lambda e: (bool(e.get("demo")), -int(e.get("year") or 0), e.get("id")))
    if entries or index_path.is_file():
        _atomic_write(index_path, json.dumps({"schema": SCHEMA, "competitions": merged}, ensure_ascii=False, indent=1) + "\n")
    return {"written": written, "skipped": skipped, "index": str(index_path)}
