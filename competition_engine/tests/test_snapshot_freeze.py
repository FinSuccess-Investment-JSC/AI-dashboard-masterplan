"""Snapshot official: điều kiện finalize, manifest_hash, đóng băng khi calculate lại, correct (supersedes), verify."""
import sqlite3
from datetime import date
from decimal import Decimal

import pytest

from competition_engine import audit, competition, imports, marketstore, publish, snapshots
from competition_engine.db import StoreError, all_rows, canonical_json, loads, sha256_hex
from competition_engine.domain import PickStatus
from competition_engine.snapshots import FinalizeBlocked
from competition_engine.tests._store_helpers import (D, hand_output, import_rows, make_competition, new_db, pick_row, tiny_bundle, weekdays, write_picks_csv)

END = D("2031-07-31")


@pytest.fixture
def env(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    res = import_rows(conn, cid, tmp_path, [pick_row("M001", "A", "XAA", d="2031-07-01", ext="E1"), pick_row("M002", "B", "XBB", d="2031-07-02", ext="E2"),
                                           pick_row("M003", "C", "XCC", d="2031-07-03", ext="E3")])
    ids = res["pick_ids"]
    rev = marketstore.store_bundle(conn, cid, tiny_bundle(weekdays(D("2031-07-01"), END), ("XAA", "XBB", "XCC")), provider="test")
    rv = competition.active_rule_version(conn, cid)
    picks = [(ids[0], "M001", "A", "XAA", D("2031-07-01")), (ids[1], "M002", "B", "XBB", D("2031-07-02")), (ids[2], "M003", "C", "XCC", D("2031-07-03"))]
    returns = {ids[0]: Decimal("0.15"), ids[1]: Decimal("0.12"), ids[2]: Decimal("0.15")}
    return dict(conn=conn, cid=cid, ids=ids, rev=rev["revision_id"], rv=rv["id"], picks=picks, returns=returns)


def run(env, as_of=END, **kw):
    out = hand_output(env["picks"], as_of, returns=kw.get("returns", env["returns"]), status_map=kw.get("status_map"))
    return snapshots.record_run(env["conn"], env["cid"], env["rv"], kw.get("rev", env["rev"]), as_of, out), out


def test_calculate_creates_new_run_each_time_and_roundtrips_output(env):
    r1, out = run(env)
    r2, _ = run(env)
    assert r1 != r2
    loaded = snapshots.load_output(env["conn"], r1)
    assert [p.pick_id for p in loaded.picks] == [p.pick_id for p in out.picks]
    for a, b in zip(loaded.picks, out.picks):
        assert (a.stock_return, a.metric_value, a.excess_pp, a.relative_return, a.rank, a.status, a.entry_price) == \
               (b.stock_return, b.metric_value, b.excess_pp, b.relative_return, b.rank, b.status, b.entry_price)
    assert loaded.summary == out.summary and loaded.effective_as_of == out.effective_as_of
    assert {p.pick_id: p.rank for p in loaded.picks} == {env["ids"][0]: 1, env["ids"][2]: 1, env["ids"][1]: 2}      # đồng hạng dense


def test_finalize_requires_approved_rules(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn, approve=False)
    competition.draft_rules(conn, cid, {}, actor="t")
    res = import_rows(conn, cid, tmp_path, [pick_row(ext="E1")])
    rev = marketstore.store_bundle(conn, cid, tiny_bundle(weekdays(D("2031-07-01"), END)), provider="test")["revision_id"]
    rv = competition.active_rule_version(conn, cid)               # chỉ có bản nháp
    out = hand_output([(res["pick_ids"][0], "M001", "A", "XAA", D("2031-07-01"))], END, returns={res["pick_ids"][0]: Decimal("0.1")})
    run_id = snapshots.record_run(conn, cid, rv["id"], rev, END, out)
    with pytest.raises(FinalizeBlocked) as ei:
        snapshots.finalize(conn, cid, run_id, actor="admin")
    assert any(b["code"] == "RULES_NOT_APPROVED" for b in ei.value.blockers)
    assert conn.execute("SELECT status FROM competitions").fetchone()[0] != "FINALIZED"


def test_finalize_blocked_by_pending_until_resolved(env):
    conn, ids = env["conn"], env["ids"]
    run_id, _ = run(env, status_map={ids[2]: PickStatus.PENDING}, returns={ids[0]: Decimal("0.15"), ids[1]: Decimal("0.12")})
    with pytest.raises(FinalizeBlocked) as ei:
        snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    blockers = ei.value.blockers
    assert [b["code"] for b in blockers] == ["UNRESOLVED_PICK"] and blockers[0]["entity"] == ids[2]
    with pytest.raises(StoreError, match="lý do"):
        audit.add_resolution(conn, ids[2], "ACKNOWLEDGE_EXCLUDED", "admin", "")
    audit.add_resolution(conn, ids[2], "ACKNOWLEDGE_EXCLUDED", "admin", "Không có giá vào do nguồn thiếu; loại khỏi bảng official theo thể lệ")
    res = snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    snap = snapshots.snapshot_row(conn, res["snapshot_id"])
    content = loads(snap["manifest_json"])["content"]
    assert content["qa"]["acknowledged"][0]["pick_id"] == ids[2] and "nguồn thiếu" in content["qa"]["acknowledged"][0]["reason"]   # không loại âm thầm


def test_finalize_blocked_review_required_and_stale_provisional(env):
    ids = env["ids"]
    for st in (PickStatus.REVIEW_REQUIRED, PickStatus.STALE_PROVISIONAL):
        run_id, _ = run(env, status_map={ids[1]: st}, returns={ids[0]: Decimal("0.15"), ids[2]: Decimal("0.15")})
        with pytest.raises(FinalizeBlocked, match="UNRESOLVED_PICK"):
            snapshots.finalize(env["conn"], env["cid"], run_id, actor="admin")


def test_finalize_blocked_before_end_unless_allowed_with_reason(env):
    run_id, _ = run(env, as_of=D("2031-07-20"))
    with pytest.raises(FinalizeBlocked, match="AS_OF_BEFORE_END"):
        snapshots.finalize(env["conn"], env["cid"], run_id, actor="admin")
    with pytest.raises(StoreError, match="lý do"):
        snapshots.finalize(env["conn"], env["cid"], run_id, actor="admin", allow_early=True)
    assert snapshots.finalize(env["conn"], env["cid"], run_id, actor="admin", allow_early=True, reason="Đóng sớm theo quyết định BTC")


def test_finalize_blocked_when_data_newer_or_picks_changed(env):
    conn = env["conn"]
    run_id, _ = run(env)
    # dữ liệu mới hơn run
    b = tiny_bundle(weekdays(D("2031-07-01"), END), ("XAA", "XBB", "XCC"))
    b.securities["XAA"].bars[D("2031-07-31")] = b.securities["XAA"].bars[D("2031-07-31")].__class__(session=D("2031-07-31"), close=Decimal("999"))
    marketstore.store_bundle(conn, env["cid"], b, provider="test")
    with pytest.raises(FinalizeBlocked, match="STALE_RUN"):
        snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    # pick đổi sau run
    run_id2, _ = run(env, rev=marketstore.latest_revision(conn, env["cid"])["id"])
    audit.update_pick(conn, env["ids"][0], {"submission_date": "2031-07-05"}, "admin", "sửa")
    with pytest.raises(FinalizeBlocked, match="PICK_CHANGED_AFTER_RUN"):
        snapshots.finalize(conn, env["cid"], run_id2, actor="admin")
    audit.set_pick_status(conn, env["ids"][1], "WITHDRAWN", "admin", "rút")
    with pytest.raises(FinalizeBlocked) as ei:
        snapshots.finalize(conn, env["cid"], run_id2, actor="admin")
    assert sum(b["code"] == "PICK_CHANGED_AFTER_RUN" for b in ei.value.blockers) == 2


def test_finalize_blocked_by_unresolved_import_and_quality_errors(env, tmp_path):
    conn = env["conn"]
    run_id, _ = run(env)
    prev = imports.preview_import(conn, env["cid"], write_picks_csv(tmp_path / "x.csv", [pick_row("M009", "Z", "XZZ", d="bad", ext="E9")]))
    with pytest.raises(FinalizeBlocked, match="IMPORT_PENDING"):
        snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    imports.reject_import(conn, prev["import_id"], "File sai, loại bỏ")
    assert snapshots.check_finalize(conn, env["cid"], run_id)[0] == []


def test_finalize_blocked_by_data_quality_error(tmp_path):
    from competition_engine.market_data.contracts import QualityIssue, QualityReport
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    res = import_rows(conn, cid, tmp_path, [pick_row(ext="E1")])
    rep = QualityReport(requested=["XAA"], available=["XAA"])
    rep.add(QualityIssue("error", "INVALID_PRICE", "Giá <= 0", "XAA"))
    rev = marketstore.store_bundle(conn, cid, tiny_bundle(weekdays(D("2031-07-01"), END)), rep, provider="test")["revision_id"]
    pid = res["pick_ids"][0]
    run_id = snapshots.record_run(conn, cid, competition.active_rule_version(conn, cid)["id"], rev, END,
                                  hand_output([(pid, "M001", "A", "XAA", D("2031-07-01"))], END, returns={pid: Decimal("0.1")}))
    with pytest.raises(FinalizeBlocked, match="DATA_QUALITY_ERROR"):
        snapshots.finalize(conn, cid, run_id, actor="admin")


def test_finalize_writes_manifest_and_hash_is_reproducible(env):
    conn = env["conn"]
    run_id, out = run(env)
    res = snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    snap = snapshots.snapshot_row(conn, res["snapshot_id"])
    assert snap["status"] == "FINALIZED" and snap["supersedes_id"] is None and snap["finalized_by"] == "admin"
    content = loads(snap["manifest_json"])["content"]
    assert sha256_hex(canonical_json(content)) == snap["manifest_hash"] == res["manifest_hash"]
    assert len(snap["manifest_hash"]) == 64
    assert content["rule_version"]["status"] == "APPROVED" and content["as_of"]["effective"] == "2031-07-31"
    assert [p["pick_id"] for p in content["picks"]] == sorted(env["ids"]) and len(content["members"]) == 3
    comp = conn.execute("SELECT * FROM competitions").fetchone()
    assert comp["status"] == "FINALIZED" and comp["official_snapshot_id"] == snap["id"]
    assert snapshots.verify_snapshot(conn, snap["id"])["ok"] is True
    with pytest.raises(FinalizeBlocked, match="ALREADY_FINALIZED"):
        snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    ev = [e for e in audit.list_events(conn, "competition", env["cid"]) if e["action"] == "FINALIZE"][0]
    assert ev["after"]["manifest_hash"] == snap["manifest_hash"]


def test_snapshot_frozen_after_recalculate_and_provider_refresh(env):
    conn, cid = env["conn"], env["cid"]
    run_id, _ = run(env)
    res = snapshots.finalize(conn, cid, run_id, actor="admin")
    before = [tuple(r) for r in conn.execute("SELECT * FROM official_snapshots")]
    before_perf = [tuple(r) for r in conn.execute("SELECT * FROM pick_performance WHERE run_id = ?", (run_id,))]
    # provider refresh (revision mới, giá khác) + calculate lại với kết quả khác
    b = tiny_bundle(weekdays(D("2031-07-01"), END), ("XAA", "XBB", "XCC"))
    b.securities["XBB"].bars[END] = b.securities["XBB"].bars[END].__class__(session=END, close=Decimal("500"))
    new_rev = marketstore.store_bundle(conn, cid, b, provider="test")["revision_id"]
    run2, _ = run(env, rev=new_rev, returns={env["ids"][0]: Decimal("0.01"), env["ids"][1]: Decimal("0.30"), env["ids"][2]: Decimal("0.02")})
    assert [tuple(r) for r in conn.execute("SELECT * FROM official_snapshots")] == before
    assert [tuple(r) for r in conn.execute("SELECT * FROM pick_performance WHERE run_id = ?", (run_id,))] == before_perf
    comp = conn.execute("SELECT * FROM competitions").fetchone()
    assert comp["status"] == "FINALIZED" and comp["official_snapshot_id"] == res["snapshot_id"]
    # view mặc định vẫn là snapshot official, không phải run mới nhất
    view = publish.build_view(conn, cid)
    assert view["run"]["run_id"] == run_id and view["run"]["is_official"] is True and view["run"]["manifest_hash"] == res["manifest_hash"]
    assert {p["pick_id"]: p["rank"] for p in view["picks"]}[env["ids"][1]] == 2
    hist = publish.build_view(conn, cid, run2)                   # xem run mới = lịch sử/nháp, không official
    assert hist["run"]["is_official"] is False and hist["run"]["manifest_hash"] is None
    assert snapshots.verify_snapshot(conn, res["snapshot_id"])["ok"]


def test_sql_level_immutability_of_snapshot_and_results(env):
    conn = env["conn"]
    run_id, _ = run(env)
    res = snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    for sql in ("UPDATE official_snapshots SET manifest_hash='x'", "DELETE FROM official_snapshots",
                "UPDATE pick_performance SET stock_return='0.99'", "DELETE FROM pick_performance",
                "UPDATE member_performance SET rank=9", "UPDATE calculation_runs SET status='FAILED'", "DELETE FROM calculation_runs",
                "UPDATE pick_daily_series SET stock_wealth='1'", "UPDATE market_prices SET close='1'"):
        with pytest.raises(sqlite3.DatabaseError):
            env["conn"].execute(sql)
    assert snapshots.verify_snapshot(conn, res["snapshot_id"])["ok"]


def test_no_pick_changes_or_import_after_finalize(env, tmp_path):
    conn = env["conn"]
    run_id, _ = run(env)
    snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    with pytest.raises(StoreError, match="FINALIZED"):
        audit.update_pick(conn, env["ids"][0], {"thesis": "x"}, "a", "r")
    with pytest.raises(sqlite3.DatabaseError, match="FINALIZED"):
        conn.execute("UPDATE picks SET thesis='hack' WHERE id=?", (env["ids"][0],))
    with pytest.raises(StoreError, match="FINALIZED"):
        competition.draft_rules(conn, env["cid"], {"max_stale_sessions": 3}, actor="x")


def test_correct_creates_superseding_snapshot_keeps_old(env):
    conn, cid, ids = env["conn"], env["cid"], env["ids"]
    run_id, _ = run(env)
    old = snapshots.finalize(conn, cid, run_id, actor="admin")
    run2, _ = run(env, returns={ids[0]: Decimal("0.15"), ids[1]: Decimal("0.18"), ids[2]: Decimal("0.15")})       # đính chính: pick 2 đổi
    with pytest.raises(StoreError, match="lý do"):
        snapshots.correct(conn, cid, run2, actor="admin", reason="", approved_by="Giám đốc")
    with pytest.raises(StoreError, match="approved_by|người duyệt"):
        snapshots.correct(conn, cid, run2, actor="admin", reason="Sửa giá nguồn", approved_by="")
    with pytest.raises(StoreError, match="run mới"):
        snapshots.correct(conn, cid, run_id, actor="admin", reason="x", approved_by="y")
    new = snapshots.correct(conn, cid, run2, actor="admin", reason="Nguồn hiệu chỉnh giá XBB", approved_by="Giám đốc")
    rows = {r["id"]: r for r in all_rows(conn, "SELECT * FROM official_snapshots")}
    assert len(rows) == 2 and old["snapshot_id"] in rows                                   # bản cũ còn nguyên
    assert rows[new["snapshot_id"]]["supersedes_id"] == old["snapshot_id"] and rows[new["snapshot_id"]]["approved_by"] == "Giám đốc"
    assert rows[old["snapshot_id"]]["manifest_hash"] == old["manifest_hash"] and new["manifest_hash"] != old["manifest_hash"]
    diff = new["diff"]
    assert any(c["pick_id"] == ids[1] and "rank" in c["changes"] for c in diff["picks_changed"])
    assert conn.execute("SELECT official_snapshot_id FROM competitions").fetchone()[0] == new["snapshot_id"]
    view = publish.build_view(conn, cid)
    assert view["run"]["snapshot_id"] == new["snapshot_id"] and [s["supersedes_id"] for s in view["snapshots"]] == [None, old["snapshot_id"]]
    assert snapshots.verify_snapshot(conn, old["snapshot_id"])["ok"] and snapshots.verify_snapshot(conn, new["snapshot_id"])["ok"]


def test_correct_only_after_finalized(env):
    run_id, _ = run(env)
    with pytest.raises(StoreError, match="FINALIZED"):
        snapshots.correct(env["conn"], env["cid"], run_id, actor="a", reason="r", approved_by="b")


def test_identical_content_gives_identical_manifest_hash(env):
    conn, cid = env["conn"], env["cid"]
    run_id, _ = run(env)
    old = snapshots.finalize(conn, cid, run_id, actor="admin")
    run2, _ = run(env)                                           # cùng dữ liệu, cùng kết quả, run_id khác
    new = snapshots.correct(conn, cid, run2, actor="admin", reason="Kiểm tra tái lập", approved_by="b")
    assert new["manifest_hash"] == old["manifest_hash"] and new["diff"]["picks_changed"] == []


def test_failed_run_is_recorded_and_last_good_kept(env, monkeypatch):
    conn, cid = env["conn"], env["cid"]
    good, _ = run(env)

    def boom(inp):
        raise RuntimeError("nguồn lỗi")
    monkeypatch.setattr(snapshots, "_compute", boom)
    with pytest.raises(RuntimeError):
        snapshots.calculate(conn, cid, END, actor="admin")
    failed = conn.execute("SELECT * FROM calculation_runs WHERE status='FAILED'").fetchone()
    assert failed and "nguồn lỗi" in failed["errors"]
    assert snapshots.latest_run(conn, cid)["id"] == good                 # run tốt gần nhất vẫn được dùng để hiển thị
    assert publish.build_view(conn, cid)["run"]["run_id"] == good
