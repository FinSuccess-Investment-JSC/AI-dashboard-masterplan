"""Rà soát đối kháng (Agent F): lỗi thật ở lưu trữ / snapshot / publish / export. Tên test = tên lỗi.

Mỗi test `test_bug_*` ĐỎ trên mã trước khi sửa (xem STATUS.md mục Agent F); các test `test_ok_*` ghi lại hành vi đúng đã kiểm.
"""
import json
import math
import sqlite3
import zipfile
from datetime import date, datetime, timezone
from decimal import Decimal

import pytest

from competition_engine import audit, competition, marketstore, publish, snapshots
from competition_engine.db import StoreError, connect
from competition_engine.snapshots import FinalizeBlocked
from competition_engine.tests._store_helpers import (D, hand_output, import_rows, make_competition, new_db, pick_row, tiny_bundle, weekdays)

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
    returns = {ids[0]: Decimal("0.15"), ids[1]: Decimal("0.12"), ids[2]: Decimal("0.05")}
    return dict(conn=conn, cid=cid, ids=ids, rev=rev["revision_id"], rv=rv["id"], picks=picks, returns=returns, tmp=tmp_path)


def run(env, as_of=END, returns=None):
    out = hand_output(env["picks"], as_of, returns=returns or env["returns"])
    return snapshots.record_run(env["conn"], env["cid"], env["rv"], env["rev"], as_of, out)


# ---------------------------------------------------------------- path traversal
@pytest.mark.parametrize("bad", ["../evil", "..\\evil", "a/b", ".hidden", "x" * 65, "a b"])
def test_bug_competition_id_path_traversal_rejected(tmp_path, bad):
    conn = new_db(tmp_path)
    with pytest.raises(StoreError, match="id cuộc thi"):
        competition.create_competition(conn, name="X", year=2031, end_date="2031-07-31", competition_id=bad, actor="t")


def test_bug_publish_never_writes_outside_out_dir_for_hostile_id(tmp_path, monkeypatch):
    """DB cũ/sửa tay có id '../..': publish không được ghi ngoài thư mục xuất."""
    conn = new_db(tmp_path)
    conn.execute("INSERT INTO competitions(id, name, year, end_date, demo, created_at, updated_at) VALUES('../../escape', 'x', 2031, '2031-07-31', 1, 'n', 'n')")
    monkeypatch.setattr(publish, "build_view", lambda conn, cid, run_id=None: {"schema": 1})
    out = tmp_path / "pub" / "out"
    res = publish.publish(conn, out)
    assert not (tmp_path / "escape").exists()
    assert res["skipped"] and not res["written"]


def test_bug_publish_include_real_refuses_public_data_dir(tmp_path, monkeypatch):
    """--include-real kèm thư mục nằm trong data/ (được commit lên site công khai) phải bị chặn."""
    conn = new_db(tmp_path)
    make_competition(conn, "real1")
    public = tmp_path / "repo" / "data"
    monkeypatch.setattr(publish, "PUBLIC_DATA_DIR", public, raising=False)
    monkeypatch.setattr(publish, "build_view", lambda conn, cid, run_id=None: {"schema": 1})
    with pytest.raises(StoreError, match="THẬT"):
        publish.publish(conn, public / "competition", include_real=True)
    assert not (public / "competition" / "real1").exists()
    publish.publish(conn, tmp_path / "private", include_real=True)        # thư mục ngoài data/: được
    assert (tmp_path / "private" / "real1" / "view.json").is_file()


def test_ok_publish_real_competition_needs_flag(tmp_path, monkeypatch):
    conn = new_db(tmp_path)
    make_competition(conn, "real1")
    monkeypatch.setattr(publish, "build_view", lambda conn, cid, run_id=None: {"schema": 1})
    res = publish.publish(conn, tmp_path / "o")
    assert not res["written"] and "thật" in res["skipped"][0]["reason"]


# ---------------------------------------------------------------- append-only
def test_bug_insert_or_replace_cannot_overwrite_append_only_rows(tmp_path):
    """INSERT OR REPLACE bỏ qua trigger BEFORE DELETE (trừ khi bật recursive_triggers) -> ghi đè audit/snapshot."""
    conn = new_db(tmp_path)
    conn.execute("INSERT INTO audit_events(id, actor, entity_type, entity_id, action, created_at) VALUES('A', 'x', 't', '1', 'a', 'n')")
    with pytest.raises(sqlite3.DatabaseError):
        conn.execute("INSERT OR REPLACE INTO audit_events(id, actor, entity_type, entity_id, action, created_at) VALUES('A', 'evil', 't', '1', 'a', 'n')")
    assert conn.execute("SELECT actor FROM audit_events WHERE id = 'A'").fetchone()[0] == "x"


# ---------------------------------------------------------------- finalize / correct
def test_bug_finalize_blocks_when_pick_entry_price_edited_after_run(env):
    conn, ids = env["conn"], env["ids"]
    run_id = run(env)
    audit.update_pick(conn, ids[0], {"official_entry_price": "123"}, "admin", "chỉnh giá vào sau khi tính")
    with pytest.raises(FinalizeBlocked) as ei:
        snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    assert any(b["code"] == "PICK_CHANGED_AFTER_RUN" and b["entity"] == ids[0] for b in ei.value.blockers)
    run_id2 = run(env)                                    # calculate lại sau khi sửa -> finalize được
    assert snapshots.finalize(conn, env["cid"], run_id2, actor="admin")["run_id"] == run_id2


def test_ok_finalize_allows_thesis_edit_after_run(env):
    conn, ids = env["conn"], env["ids"]
    run_id = run(env)
    audit.update_pick(conn, ids[0], {"thesis": "ghi chú mới"}, "admin", "sửa chữ")
    assert snapshots.finalize(conn, env["cid"], run_id, actor="admin")["run_id"] == run_id


def test_bug_correct_rejects_run_from_earlier_as_of(env):
    """correct dùng allow_early=True -> một run tính đến giữa kỳ có thể thay kết quả đã chốt cuối kỳ."""
    conn = env["conn"]
    final_run = run(env)
    snapshots.finalize(conn, env["cid"], final_run, actor="admin")
    early = run(env, as_of=D("2031-07-15"))
    with pytest.raises(StoreError, match="sớm hơn"):
        snapshots.correct(conn, env["cid"], early, actor="admin", reason="thử", approved_by="boss")
    assert snapshots.current_snapshot(conn, env["cid"])["run_id"] == final_run


def test_ok_manifest_hash_stable_and_verify_after_more_runs(env):
    conn = env["conn"]
    run_id = run(env)
    res = snapshots.finalize(conn, env["cid"], run_id, actor="admin")
    run(env)
    run(env, as_of=D("2031-07-10"))
    assert snapshots.verify_snapshot(conn, res["snapshot_id"])["ok"]
    h1 = snapshots._build_manifest(conn, run_id, [])[1]
    assert h1 == snapshots._build_manifest(conn, run_id, [])[1]


# ---------------------------------------------------------------- data revision
def test_bug_latest_revision_follows_last_sync_when_data_reverts(tmp_path):
    """A -> B -> A: lần sync cuối ra nội dung của A thì revision hiện hành phải là A (trước đây vẫn là B)."""
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    s = weekdays(D("2031-07-01"), END)
    a = marketstore.store_bundle(conn, cid, tiny_bundle(s, ("XAA",)), provider="t")
    b = marketstore.store_bundle(conn, cid, tiny_bundle(s[:-1], ("XAA",)), provider="t")
    a2 = marketstore.store_bundle(conn, cid, tiny_bundle(s, ("XAA",)), provider="t")
    assert a["revision_id"] != b["revision_id"] and a2["revision_id"] == a["revision_id"] and not a2["created"]
    assert marketstore.latest_revision(conn, cid)["id"] == a["revision_id"]


# ---------------------------------------------------------------- rules
def test_bug_can_return_to_previous_rule_config(tmp_path):
    """draft_rules trả lại version SUPERSEDED (không duyệt lại được) khi cấu hình trùng bản cũ."""
    conn = new_db(tmp_path)
    cid = make_competition(conn, approve=False)
    v1 = competition.draft_rules(conn, cid, {"ranking_metric": "RAW_RETURN"}, actor="t")
    competition.approve_rules(conn, cid, v1, "boss")
    v2 = competition.draft_rules(conn, cid, {"ranking_metric": "EXCESS_RETURN_PPT"}, actor="t")
    competition.approve_rules(conn, cid, v2, "boss")
    v3 = competition.draft_rules(conn, cid, {"ranking_metric": "RAW_RETURN"}, actor="t")
    assert v3 not in (v1, v2)
    competition.approve_rules(conn, cid, v3, "boss")
    assert competition.draft_rules(conn, cid, {"ranking_metric": "RAW_RETURN"}, actor="t") == v3      # vẫn idempotent


# ---------------------------------------------------------------- audit
def test_bug_update_pick_exchange_normalized_on_new_security(env):
    conn, ids = env["conn"], env["ids"]
    audit.update_pick(conn, ids[0], {"ticker": "XNEW", "exchange": "hose"}, "admin", "đổi mã")
    assert conn.execute("SELECT exchange FROM securities WHERE id = 'XNEW'").fetchone()[0] == "HOSE"
    with pytest.raises(StoreError, match="Sàn"):
        audit.update_pick(conn, ids[1], {"ticker": "XBAD", "exchange": "NYSE"}, "admin", "sai sàn")
    assert conn.execute("SELECT 1 FROM securities WHERE id = 'XBAD'").fetchone() is None


# ---------------------------------------------------------------- thời gian
def test_bug_default_as_of_uses_competition_timezone_not_machine(tmp_path):
    """18:00 UTC ngày 14/7 = 01:00 ngày 15/7 giờ Việt Nam -> as-of mặc định là 15/7."""
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    comp = conn.execute("SELECT * FROM competitions WHERE id = ?", (cid,)).fetchone()
    now = datetime(2031, 7, 14, 18, 0, tzinfo=timezone.utc)
    assert snapshots.default_as_of(comp, now=now) == date(2031, 7, 15)
    assert snapshots.default_as_of(comp, now=datetime(2032, 1, 1, tzinfo=timezone.utc)) == END      # không vượt end_date


# ---------------------------------------------------------------- publish
def test_bug_publish_num_never_emits_negative_zero():
    for v in (Decimal("-0.0000"), Decimal("-0"), -0.0):
        out = publish.num(v)
        assert out == 0 and math.copysign(1, out) == 1
        assert json.dumps(out) == "0.0"
    assert publish.num(None) is None and publish.num(0) == 0 and publish.num(Decimal("-0.0001")) == -0.0001


def test_bug_rank_history_last_point_is_the_displayed_run(env):
    """Hai run cùng ngày as-of khác kết quả: view của run R2 không được hiện hạng của R3 (run tạo sau)."""
    conn, ids = env["conn"], env["ids"]
    run(env, as_of=D("2031-07-10"))
    r2 = run(env)
    flipped = {ids[0]: Decimal("0.01"), ids[1]: Decimal("0.30"), ids[2]: Decimal("0.02")}
    run(env, returns=flipped)
    view = publish.build_view(conn, env["cid"], r2)
    last = view["rank_history"][-1]
    assert last["as_of"] == "2031-07-31"
    assert last["picks"] == {p["pick_id"]: p["rank"] for p in view["picks"] if p["rank"] is not None}


def test_ok_view_nulls_stay_null(env):
    conn, ids = env["conn"], env["ids"]
    out = hand_output(env["picks"], END, returns={ids[0]: Decimal("0.1")}, status_map={ids[1]: __import__("competition_engine.domain", fromlist=["x"]).PickStatus.PENDING})
    run_id = snapshots.record_run(conn, env["cid"], env["rv"], env["rev"], END, out)
    view = publish.build_view(conn, env["cid"], run_id)
    pend = next(p for p in view["picks"] if p["pick_id"] == ids[1])
    assert pend["stock_return"] is None and pend["excess_pp"] is None and pend["rank"] is None
    json.dumps(view, allow_nan=False)


# ---------------------------------------------------------------- export
INJECTIONS = ["=1+1", "+1+1", "-1+1", "@SUM(A1)", "\t=1+1", "\r=1+1"]


@pytest.mark.parametrize("payload", INJECTIONS)
def test_ok_export_formula_injection_all_triggers(env, payload):
    from competition_engine import export
    conn, ids = env["conn"], env["ids"]
    audit.update_pick(conn, ids[0], {"thesis": payload}, "admin", "thử")
    audit.rename_member(conn, "M001", payload, "admin", "thử")
    run(env)
    out = env["tmp"] / "x"
    res = export.export_competition(conn, env["cid"], out, "zip")
    z = zipfile.ZipFile(res["paths"][0])
    csv_text = z.read("Picks_Input.csv").decode("utf-8-sig")
    assert csv_text.count("'" + payload) >= 1 and ("," + payload) not in csv_text
    from openpyxl import load_workbook
    z.extract(next(n for n in z.namelist() if n.endswith(".xlsx")), env["tmp"] / "unz")
    wb = load_workbook(next((env["tmp"] / "unz").glob("*.xlsx")))
    for ws in wb:
        for row in ws.iter_rows():
            for c in row:
                if isinstance(c.value, str):
                    assert c.data_type == "s" and not c.value.startswith(("=", "+", "-", "@", "\t", "\r"))


def test_ok_export_negative_numbers_stay_numeric(env):
    from competition_engine import export
    conn = env["conn"]
    run(env, returns={env["ids"][0]: Decimal("-0.2"), env["ids"][1]: Decimal("0.1"), env["ids"][2]: Decimal("0.05")})
    info, tables = export.build_tables(conn, env["cid"])
    assert any(isinstance(v, Decimal) and v < 0 for row in tables["Leaderboard_Picks"][1] for v in row)
    csv_text = export._csv_text(*tables["Leaderboard_Picks"])
    assert "-0.2" in csv_text and "'-0.2" not in csv_text


def test_bug_xlsx_export_survives_control_characters_in_text(env):
    """Ký tự điều khiển trong thesis (vd \\x0b) làm openpyxl ném IllegalCharacterError -> mất cả export xlsx/zip."""
    from competition_engine import export
    from openpyxl import load_workbook
    conn, ids = env["conn"], env["ids"]
    audit.update_pick(conn, ids[0], {"thesis": "lên\x0bkế hoạch\x00"}, "admin", "thử")
    run(env)
    for fmt in ("xlsx", "zip"):
        res = export.export_competition(conn, env["cid"], env["tmp"] / fmt, fmt)
        assert res["paths"]
    wb = load_workbook(export.export_competition(conn, env["cid"], env["tmp"] / "x2", "xlsx")["paths"][0])
    thesis = [r[10] for r in wb["Picks_Input"].iter_rows(min_row=2, values_only=True) if r[0] == ids[0]][0]
    assert thesis.startswith("lên") and "\x0b" not in thesis


def test_publish_view_has_import_flags_and_submission_fields(tmp_path):
    """Pick từ form khảo sát (thật qua pipeline): view có submission_id, stated_price_text, cờ GUEST_MEMBER / MULTIPLE_SUBMISSIONS."""
    import json
    from datetime import date, datetime, timezone
    from competition_engine import competition, imports, publish, snapshots
    from competition_engine.db import connect, deterministic
    from competition_engine.pipeline import SAMPLE_DIR, make_provider, sync_competition
    survey = tmp_path / "form.csv"
    survey.write_text(
        "SN,Submitted on,Respondents,Bạn muốn chọn cổ phiếu…,Bạn muốn chốt giá cổ phiếu…\n"
        "1,2030/08/10,Guest User 10001,AAA BBB,Thứ hai - 12/08/2030\n"
        "2,2030/08/20,Guest User 10001,CCC,\n"
        "3,2030/08/12,Thành viên Z (DEMO),DDD,\n", encoding="utf-8")
    spec = json.loads((SAMPLE_DIR / "rules_demo.json").read_text(encoding="utf-8"))
    with deterministic("2030-10-03T00:00:00Z", "t"):
        conn = connect(tmp_path / "t.db")
        cid = competition.create_competition(conn, name="T", year=2030, start_date="2030-07-01", end_date="2030-09-30", benchmark_id="DEMOINDEX", competition_id="t", demo=True, actor="t")
        v = competition.draft_rules(conn, cid, {"entry_policy": "PRIOR_FRIDAY_CLOSE"}, actor="t")
        competition.approve_rules(conn, cid, v, "t", "test")
        prev = imports.preview_import(conn, cid, survey, create_members_by_name=True, actor="t")
        imports.commit_import(conn, prev["import_id"], actor="t")
        prov = make_provider("csv", data_dir=SAMPLE_DIR, demo=True, clock=lambda: datetime(2030, 10, 2, 12, 0, tzinfo=timezone.utc))
        sync_competition(conn, cid, prov, as_of=date(2030, 9, 30), actor="t")
        snapshots.calculate(conn, cid, date(2030, 9, 30), actor="t")
        view = publish.build_view(conn, cid)
        conn.close()
    by = {p["ticker"]: p for p in view["picks"]}
    guest = {f["code"] for f in by["AAA"]["flags"]}
    assert {"GUEST_MEMBER", "MULTIPLE_SUBMISSIONS"} <= guest
    assert "MULTIPLE_SUBMISSIONS" not in {f["code"] for f in by["DDD"]["flags"]}
    assert by["AAA"]["submission_id"] == "1" and by["BBB"]["submission_id"] == "1" and by["CCC"]["submission_id"] == "2"
    assert "07/2030" not in (by["AAA"]["stated_price_text"] or "") and "12/08/2030" in (by["AAA"]["stated_price_text"] or "")
    assert by["CCC"]["stated_price_text"] is None


def test_anonymize_view_masks_names_ids_and_guests_everywhere():
    """Publish công khai: không còn tên/slug gốc ở bất kỳ chỗ nào (pick, member, rank_history), Guest User ẩn số."""
    import json
    from competition_engine.publish import anonymize_view, mask_name
    assert mask_name("Trần Minh Anh") == "Trần M. A." and mask_name("Mai Lê") == "Mai L."
    view = {"members": [{"member_id": "N-nguyen-van-a-1234", "member_name": "Nguyễn Văn A"}, {"member_id": "N-guest-user-10001-ab12", "member_name": "Guest User 10001"}],
            "picks": [{"member_id": "N-nguyen-van-a-1234", "member_name": "Nguyễn Văn A", "ticker": "AAA"}, {"member_id": "N-guest-user-10001-ab12", "member_name": "Guest User 10001", "ticker": "BBB"}],
            "rank_history": [{"as_of": "2026-12-17", "members": {"N-nguyen-van-a-1234": 1, "N-guest-user-10001-ab12": 2}}]}
    out = anonymize_view(view)
    text = json.dumps(out, ensure_ascii=False)
    for leak in ("Nguyễn Văn A", "nguyen-van-a", "10001", "Guest User"):
        assert leak not in text, leak
    assert [m["member_name"] for m in out["members"]] == ["Nguyễn V. A.", "Khách ẩn danh 1"]
    assert set(out["rank_history"][0]["members"]) == {m["member_id"] for m in out["members"]}


def test_update_competition_dates_audited_and_needs_new_rule_version(tmp_path):
    """Sửa hạn nộp có audit; thể lệ đã duyệt không tự đổi (phải rules-draft/approve version mới); ngày bất hợp lý bị chặn."""
    import pytest
    from competition_engine import competition
    from competition_engine.db import StoreError, connect, one
    conn = connect(str(tmp_path / "t.db"))
    cid = competition.create_competition(conn, name="Thi thử", year=2030, end_date="2030-12-31", competition_id="thi-thu")
    v1 = competition.draft_rules(conn, cid)
    competition.approve_rules(conn, cid, v1, "Admin", "test duyệt thể lệ đầu tiên")
    assert competition.update_competition_dates(conn, cid, submission_deadline="2030-10-06", actor="admin")["changed"] is True
    assert competition.update_competition_dates(conn, cid, submission_deadline="2030-10-06")["changed"] is False
    assert one(conn, "SELECT submission_deadline FROM competitions WHERE id = ?", (cid,))["submission_deadline"] == "2030-10-06"
    assert one(conn, "SELECT COUNT(*) AS n FROM audit_events WHERE action = 'UPDATE_DATES'")["n"] == 1
    v2 = competition.draft_rules(conn, cid)
    assert v2 == v1 + 1                                          # deadline đổi => config_hash khác => version mới
    with pytest.raises(StoreError):
        competition.update_competition_dates(conn, cid, start_date="2031-01-01")          # start sau end
    with pytest.raises(StoreError):
        competition.update_competition_dates(conn, cid, start_date="2030-10-10", submission_deadline="2030-10-06")
