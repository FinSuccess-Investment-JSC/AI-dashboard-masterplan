"""Nối các khối: đồng bộ dữ liệu thị trường vào DB và pipeline demo (sample/ -> data/competition/demo/)."""
from __future__ import annotations

import json
import sqlite3
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any, Optional

from . import audit, competition, imports, marketstore, publish, snapshots
from .db import StoreError, all_rows, connect, deterministic, get_competition, s2date, tx

PACKAGE_DIR = Path(__file__).resolve().parent
SAMPLE_DIR = PACKAGE_DIR / "sample"
REPO_ROOT = PACKAGE_DIR.parent
DEMO_ID = "demo"
DEMO_FINAL_ID = "demo-final"
DEMO_CLOCK = "2030-10-03T00:00:00Z"


def make_provider(kind: str, *, data_dir: Optional[str | Path] = None, demo: bool = False, **kw: Any):
    """csv: thư mục chứa market.csv (+ benchmark.csv, corporate_actions.csv, calendar.csv); vnd: API VND (nhãn Widata)."""
    kind = kind.lower()
    if kind == "csv":
        from competition_engine.market_data.csv_provider import CsvProvider
        if data_dir is None:
            raise StoreError("Provider csv cần --data-dir (thư mục chứa market.csv, benchmark.csv...).")
        return CsvProvider.from_directory(data_dir, suffix="_demo" if demo else "", demo=demo, **kw)
    if kind == "vnd":
        from competition_engine.market_data.vnd_provider import VndProvider
        return VndProvider(**kw)
    raise StoreError("Provider chỉ là csv hoặc vnd.")


def sync_competition(conn: sqlite3.Connection, competition_id: str, provider: Any, *, as_of: Optional[date] = None, actor: str = "cli") -> dict:
    """Tải cửa sổ cần thiết theo pick, kiểm tra chất lượng (market_data.sync), lưu thành data revision bất biến."""
    from competition_engine.market_data.sync import sync_market
    comp = get_competition(conn, competition_id)
    rv = competition.active_rule_version(conn, competition_id, allow_draft=True)
    rules = competition.rules_of(rv)
    picks = snapshots.build_picks(conn, competition_id, None)
    if not picks:
        raise StoreError("Chưa có pick: import trước khi sync.")
    cutoff_as_of = as_of or snapshots.default_as_of(comp)
    bundle, report = sync_market(provider, picks, rules, as_of=cutoff_as_of)
    res = marketstore.store_bundle(conn, competition_id, bundle, report, provider=getattr(provider, "name", "provider"), actor=actor)
    res["issues"] = {"error": report.count("error"), "warning": report.count("warning"), "info": report.count("info")}
    res["window"] = {k: (v.isoformat() if isinstance(v, date) else v) for k, v in bundle.window.items()}
    return res


# ---------------------------------------------------------------- demo
def _build_demo_competition(conn, sample_dir: Path, spec: dict, cid: str, name_suffix: Optional[str], finalize: bool, log: list[str]) -> str:
    """Dựng một cuộc thi demo từ sample/. finalize=True: xử lý có lý do các pick PENDING/REVIEW rồi khóa snapshot (chỉ để minh họa trạng thái FINALIZED, vẫn demo:true)."""
    name = (spec.get("competition_name") or "Cuộc thi chọn cổ phiếu DEMO 2030") + (name_suffix or "")
    cid = competition.create_competition(conn, name=name,
                                         year=spec.get("competition_year", 2030), start_date=spec.get("start_date", "2030-07-01"),
                                         submission_deadline=spec.get("submission_deadline"), end_date=spec.get("end_date", "2030-09-30"),
                                         benchmark_id=spec.get("benchmark_id", "DEMOINDEX"), competition_id=cid, demo=True, actor="demo")
    overrides = {k: v for k, v in spec.items() if k in competition.RULE_FIELDS and k not in ("start_date", "submission_deadline", "end_date", "competition_year")}
    v = competition.draft_rules(conn, cid, overrides, actor="demo")
    competition.approve_rules(conn, cid, v, "demo", "Luật demo (dữ liệu tổng hợp)")
    log.append(f"Cuộc thi demo '{cid}', rule v{v}.")
    prev = imports.preview_import(conn, cid, sample_dir / "picks_demo.csv", actor="demo")
    for row in prev["rows"]:
        if row["row_status"] == "NEEDS_REVIEW":
            imports.decide_row(conn, prev["import_id"], row["row_no"], "APPROVED",
                               "DEMO: giữ dòng để minh họa trạng thái INELIGIBLE/sát hạn", actor="demo")
    commit = imports.commit_import(conn, prev["import_id"], actor="demo")
    log.append(f"Import: {commit['picks_created']} pick (preview: {prev['summary']['OK']} OK, {prev['summary']['NEEDS_REVIEW']} cần review).")
    provider = make_provider("csv", data_dir=sample_dir, demo=True, clock=lambda: datetime(2030, 10, 2, 12, 0, tzinfo=timezone.utc))
    end = date.fromisoformat("2030-09-30")
    sync = sync_competition(conn, cid, provider, as_of=end, actor="demo")
    log.append(f"Sync CSV: revision {sync['revision_id']} ({'mới' if sync['created'] else 'không đổi'}), lỗi dữ liệu: {sync['issues']['error']}.")
    # nhiều mốc tính để có lịch sử xếp hạng (rank_history), mốc cuối = hết kỳ
    marks = ["2030-08-16", "2030-09-06", "2030-09-20", "2030-09-30"]
    last = None
    for m in marks:
        last = snapshots.calculate(conn, cid, date.fromisoformat(m), actor="demo")
    log.append(f"Tính {len(marks)} mốc, mốc cuối effective_as_of={last['effective_as_of']}.")
    if finalize:
        blockers, _ = snapshots.check_finalize(conn, cid, last["run_id"])
        for b in blockers:
            if b["code"] == "UNRESOLVED_PICK":
                pid = _pick_id_from_message(b["message"])
                audit.add_resolution(conn, pid, "ACKNOWLEDGED", "demo",
                                     "DEMO: admin xác nhận loại khỏi bảng official (thiếu giá vào / cần xem xét quyền mua) để minh họa quy trình chốt.")
        snap = snapshots.finalize(conn, cid, last["run_id"], actor="demo", reason="DEMO: chốt kết quả minh họa")
        log.append(f"Finalize demo: snapshot {snap['snapshot_id']}.")
    return cid


def _pick_id_from_message(message: str) -> str:
    return message.split("Pick ", 1)[1].split(" ", 1)[0]


def run_demo(out_dir: Optional[str | Path] = None, db_path: Optional[str | Path] = None, *, sample_dir: Optional[Path] = None) -> dict:
    """Chạy toàn bộ pipeline trên sample/ với dữ liệu TỔNG HỢP: tạo cuộc thi -> import -> sync CSV -> tính (nhiều mốc) -> publish.

    Xác định (đồng hồ + id cố định) nên chạy lại cho cùng kết quả byte-by-byte. Hai cuộc thi demo=True: 'demo' (PROVISIONAL) và 'demo-final' (đã chốt, để minh họa snapshot khóa).
    """
    sample_dir = Path(sample_dir or SAMPLE_DIR)
    out_dir = Path(out_dir) if out_dir else REPO_ROOT / "data" / "competition"
    db_path = Path(db_path) if db_path else PACKAGE_DIR / "var" / "demo.db"
    if db_path != Path(":memory:") and db_path.exists():
        for suffix in ("", "-wal", "-shm"):
            p = Path(str(db_path) + suffix)
            if p.exists():
                p.unlink()
    log: list[str] = []
    with deterministic(DEMO_CLOCK, "demo"):
        conn = connect(db_path)
        try:
            spec = json.loads((sample_dir / "rules_demo.json").read_text(encoding="utf-8")) if (sample_dir / "rules_demo.json").is_file() else {}
            ids = [_build_demo_competition(conn, sample_dir, spec, DEMO_ID, None, False, log),
                   _build_demo_competition(conn, sample_dir, spec, DEMO_FINAL_ID, " (đã chốt)", True, log)]
            res = publish.publish(conn, out_dir, ids)
        finally:
            conn.close()
    return {"competition_id": DEMO_ID, "log": log, "publish": res, "db": str(db_path)}
