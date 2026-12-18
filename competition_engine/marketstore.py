"""Ghi gói dữ liệu thị trường vào DB dưới dạng revision bất biến và đọc lại thành đầu vào engine.

`store_bundle` nhận MarketBundle của market_data (Agent D) hoặc bất kỳ đối tượng cùng hình dạng. Cùng nội dung -> cùng revision_hash
(idempotent); nội dung đổi -> revision mới, revision cũ giữ nguyên để tái lập kết quả cũ.
"""
from __future__ import annotations

import sqlite3
from datetime import date
from decimal import Decimal
from typing import Any, Optional

from .audit import record
from .db import (dumps_tagged, loads_tagged, StoreError, all_rows, canon_dec, canonical_json, d2s, date2s, dumps, ensure_security, get_competition, loads,
                 new_id, one, s2d, s2date, sha256_hex, tx, utc_now)
from .domain import (ActionType, BenchmarkBasis, BenchmarkSeries, CorporateAction, PriceBar, SecurityData, TradingCalendar)


# ---------------------------------------------------------------- terms (giữ Decimal chính xác)
def encode_terms(terms: dict) -> str:
    return dumps_tagged(terms or {})


def decode_terms(text: Optional[str]) -> dict:
    return loads_tagged(text, {})


# ---------------------------------------------------------------- băm nội dung gói
def bundle_content(bundle: Any, benchmark_id: str) -> dict:
    sec = {}
    for sid, sd in sorted(bundle.securities.items()):
        sec[sid] = {
            "ticker": sd.ticker, "exchange": sd.exchange, "coverage": sd.actions_coverage,
            "suspended": sorted(d.isoformat() for d in sd.suspended_sessions),
            "delisted_on": date2s(sd.delisted_on),
            "bars": {d.isoformat(): [canon_dec(b.open), canon_dec(b.close), canon_dec(b.adjusted_close), b.volume]
                     for d, b in sorted(sd.bars.items())},
            "actions": sorted([[a.action_id, a.action_type.value, a.ex_date.isoformat(), date2s(a.record_date),
                                {k: (canon_dec(v) if isinstance(v, Decimal) else v) for k, v in a.terms.items()}, a.verified]
                               for a in sd.actions], key=lambda x: (x[2], x[0])),
        }
    bench = None
    if bundle.benchmark is not None:
        bench = {"id": bundle.benchmark.benchmark_id, "basis": bundle.benchmark.basis.value,
                 "closes": {d.isoformat(): canon_dec(v) for d, v in sorted(bundle.benchmark.closes.items())}}
    return {"calendar": [d.isoformat() for d in bundle.calendar.sessions], "securities": sec, "benchmark": bench,
            "benchmark_id": benchmark_id, "last_available_session": date2s(bundle.last_available_session)}


def _quality_dict(quality: Any) -> dict:
    if quality is None:
        return {}
    if hasattr(quality, "to_dict"):
        return quality.to_dict()
    return dict(quality)


# ---------------------------------------------------------------- ghi
def store_bundle(conn: sqlite3.Connection, competition_id: str, bundle: Any, quality: Any = None, *, provider: str = "csv",
                 actor: str = "cli") -> dict:
    """-> {revision_id, created, revision_hash}."""
    comp = get_competition(conn, competition_id)
    content = bundle_content(bundle, comp["benchmark_id"])
    rev_hash = sha256_hex(canonical_json(content))
    meta = dict(getattr(bundle, "metadata", {}) or {})
    with tx(conn):
        dup = one(conn, "SELECT id FROM data_revisions WHERE competition_id = ? AND revision_hash = ?", (competition_id, rev_hash))
        if dup:
            record(conn, actor, "data_revision", dup["id"], "SYNC_UNCHANGED", None, {"revision_hash": rev_hash}, "Đồng bộ lại: dữ liệu không đổi")
            return {"revision_id": dup["id"], "created": False, "revision_hash": rev_hash}
        rev_id = "REV-" + rev_hash[:12]
        if one(conn, "SELECT 1 FROM data_revisions WHERE id = ?", (rev_id,)):
            rev_id = new_id("REV-")
        window = dict(getattr(bundle, "window", {}) or {})
        sessions = bundle.calendar.sessions
        qd = _quality_dict(quality)
        qd["bundle_data_revision"] = getattr(bundle, "data_revision", "")
        conn.execute(
            "INSERT INTO data_revisions(id, competition_id, provider, status, revision_hash, created_at, window_start, window_end, last_session, benchmark_id, quality_json) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            (rev_id, competition_id, meta.get("provider") or provider, "ACTIVE", rev_hash, utc_now(),
             str(window.get("start") or (sessions[0].isoformat() if sessions else "")) or None,
             str(window.get("end") or (sessions[-1].isoformat() if sessions else "")) or None,
             date2s(bundle.last_available_session), comp["benchmark_id"], dumps(qd)))
        src_id = new_id("SRC-")
        conn.execute("INSERT INTO source_records(id, data_revision_id, provider, label, source_uri, retrieved_at, methodology, content_hash, coverage_json, created_at) "
                     "VALUES(?,?,?,?,?,?,?,?,?,?)",
                     (src_id, rev_id, meta.get("provider") or provider, str(meta.get("source") or ""),
                      ", ".join(meta.get("files") or []) if isinstance(meta.get("files"), (list, tuple)) else str(meta.get("source_uri") or ""),
                      str(meta.get("retrieved_at") or ""), str(meta.get("methodology") or ""), str(meta.get("content_hash") or ""),
                      dumps({"actions_coverage": meta.get("actions_coverage"), "demo": meta.get("demo"), "window": window,
                             "price_unit": meta.get("price_unit")}), utc_now()))
        for d in sessions:
            conn.execute("INSERT INTO trading_sessions(data_revision_id, session_date) VALUES(?,?)", (rev_id, d.isoformat()))
        for pid, sd in sorted(bundle.securities.items()):
            sid = ensure_security(conn, sd.ticker, sd.exchange or None)
            conn.execute("INSERT INTO revision_securities(data_revision_id, security_id, provider_security_id, ticker, exchange, actions_coverage, "
                         "suspended_json, delisted_on, source_id) VALUES(?,?,?,?,?,?,?,?,?)",
                         (rev_id, sid, pid, sd.ticker, sd.exchange or None, sd.actions_coverage,
                          dumps(sorted(d.isoformat() for d in sd.suspended_sessions)), date2s(sd.delisted_on), sd.source_id or ""))
            for d, b in sorted(sd.bars.items()):
                conn.execute("INSERT INTO market_prices(security_id, session_date, data_revision_id, open, close, adjusted_close, volume, source_id) "
                             "VALUES(?,?,?,?,?,?,?,?)",
                             (sid, d.isoformat(), rev_id, d2s(b.open), d2s(b.close), d2s(b.adjusted_close), b.volume, sd.source_id or ""))
            used: set[str] = set()
            for a in sd.actions:
                aid = a.action_id
                while aid in used:
                    aid += "'"
                used.add(aid)
                conn.execute("INSERT INTO corporate_actions(id, data_revision_id, security_id, action_type, effective_date, record_date, terms_json, verified, source_id) "
                             "VALUES(?,?,?,?,?,?,?,?,?)",
                             (aid, rev_id, sid, a.action_type.value, a.ex_date.isoformat(), date2s(a.record_date), encode_terms(a.terms),
                              1 if a.verified else 0, a.source_id or ""))
        if bundle.benchmark is not None:
            for d, v in sorted(bundle.benchmark.closes.items()):
                conn.execute("INSERT INTO benchmark_prices(benchmark_id, session_date, data_revision_id, close, return_basis, source_id) VALUES(?,?,?,?,?,?)",
                             (bundle.benchmark.benchmark_id, d.isoformat(), rev_id, d2s(v), bundle.benchmark.basis.value, bundle.benchmark.source_id or ""))
        record(conn, actor, "data_revision", rev_id, "SYNC", None,
               {"revision_hash": rev_hash, "securities": len(bundle.securities), "sessions": len(sessions)}, "Đồng bộ dữ liệu thị trường")
    return {"revision_id": rev_id, "created": True, "revision_hash": rev_hash}


# ---------------------------------------------------------------- đọc
def latest_revision(conn: sqlite3.Connection, competition_id: str) -> Optional[sqlite3.Row]:
    """Revision của lần sync gần nhất. Sync lại ra nội dung cũ (A -> B -> A) vẫn phải coi A là mới nhất: xét theo
    audit SYNC/SYNC_UNCHANGED (rowid tăng đơn điệu, append-only); chưa có audit thì rơi về thứ tự tạo revision."""
    row = one(conn, "SELECT r.* FROM data_revisions r JOIN audit_events a ON a.entity_type = 'data_revision' AND a.entity_id = r.id "
                    "AND a.action IN ('SYNC', 'SYNC_UNCHANGED') WHERE r.competition_id = ? ORDER BY a.rowid DESC LIMIT 1", (competition_id,))
    if row is not None:
        return row
    return one(conn, "SELECT * FROM data_revisions WHERE competition_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1", (competition_id,))


def load_market(conn: sqlite3.Connection, revision_id: str) -> tuple[TradingCalendar, dict[str, SecurityData], Optional[BenchmarkSeries], Optional[date]]:
    rev = one(conn, "SELECT * FROM data_revisions WHERE id = ?", (revision_id,))
    if rev is None:
        raise StoreError(f"Không có data revision '{revision_id}'.")
    calendar = TradingCalendar(s2date(r["session_date"]) for r in all_rows(conn, "SELECT session_date FROM trading_sessions WHERE data_revision_id = ?", (revision_id,)))
    secs: dict[str, SecurityData] = {}
    for r in all_rows(conn, "SELECT * FROM revision_securities WHERE data_revision_id = ?", (revision_id,)):
        secs[r["security_id"]] = SecurityData(
            security_id=r["security_id"], ticker=r["ticker"], exchange=r["exchange"] or "", actions_coverage=r["actions_coverage"],
            suspended_sessions=frozenset(s2date(x) for x in loads(r["suspended_json"], [])), delisted_on=s2date(r["delisted_on"]),
            source_id=r["source_id"])
    for r in all_rows(conn, "SELECT * FROM market_prices WHERE data_revision_id = ?", (revision_id,)):
        sd = secs.get(r["security_id"])
        if sd is not None:
            sd.bars[s2date(r["session_date"])] = PriceBar(session=s2date(r["session_date"]), close=s2d(r["close"]), open=s2d(r["open"]),
                                                          adjusted_close=s2d(r["adjusted_close"]), volume=r["volume"])
    for r in all_rows(conn, "SELECT * FROM corporate_actions WHERE data_revision_id = ? ORDER BY effective_date, id", (revision_id,)):
        sd = secs.get(r["security_id"])
        if sd is not None:
            sd.actions.append(CorporateAction(action_id=r["id"], security_id=r["security_id"], action_type=ActionType(r["action_type"]),
                                              ex_date=s2date(r["effective_date"]), record_date=s2date(r["record_date"]),
                                              terms=decode_terms(r["terms_json"]), verified=bool(r["verified"]), source_id=r["source_id"]))
    bench = None
    brows = all_rows(conn, "SELECT * FROM benchmark_prices WHERE data_revision_id = ? ORDER BY session_date", (revision_id,))
    if brows:
        bench = BenchmarkSeries(benchmark_id=brows[0]["benchmark_id"], basis=BenchmarkBasis(brows[0]["return_basis"]),
                                closes={s2date(r["session_date"]): s2d(r["close"]) for r in brows}, source_id=brows[0]["source_id"])
    return calendar, secs, bench, s2date(rev["last_session"])
