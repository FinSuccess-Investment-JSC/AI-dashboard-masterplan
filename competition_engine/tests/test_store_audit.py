"""Mọi sửa đổi sinh audit_events có before/after/reason; không sửa sau FINALIZED."""
import pytest

from competition_engine import audit
from competition_engine.db import StoreError, all_rows, loads
from competition_engine.tests._store_helpers import import_rows, make_competition, new_db, pick_row


@pytest.fixture
def env(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    res = import_rows(conn, cid, tmp_path, [pick_row(ext="E1", price="50000"), pick_row("M002", "B", "XBB", "HNX", "2031-07-10", ext="E2")])
    return conn, cid, res["pick_ids"]


def test_update_pick_audited_with_before_after_reason(env):
    conn, cid, ids = env
    audit.update_pick(conn, ids[0], {"submission_date": "2031-07-02", "thesis": "mới", "official_entry_price": "51000"}, "admin1", "Sửa theo xác nhận của thành viên")
    ev = audit.list_events(conn, "pick", ids[0])[0]
    assert ev["action"] == "UPDATE" and ev["actor"] == "admin1" and "xác nhận" in ev["reason"]
    assert ev["before"]["submission_date"] == "2031-07-01" and ev["after"]["submission_date"] == "2031-07-02"
    assert ev["before"]["official_entry_price"] == "50000" and ev["after"]["official_entry_price"] == "51000"
    row = conn.execute("SELECT * FROM picks WHERE id=?", (ids[0],)).fetchone()
    assert row["submission_date"] == "2031-07-02" and row["thesis"] == "mới"


def test_update_requires_reason_and_valid_values(env):
    conn, cid, ids = env
    with pytest.raises(StoreError, match="lý do"):
        audit.update_pick(conn, ids[0], {"thesis": "x"}, "a", "  ")
    with pytest.raises(StoreError, match="YYYY-MM-DD"):
        audit.update_pick(conn, ids[0], {"submission_date": "01/07/2031"}, "a", "r")
    with pytest.raises(StoreError, match="không được sửa"):
        audit.update_pick(conn, ids[0], {"competition_id": "x"}, "a", "r")
    with pytest.raises(StoreError, match="Giá"):
        audit.update_pick(conn, ids[0], {"official_entry_price": "-1"}, "a", "r")
    # không đổi gì khi lỗi
    assert conn.execute("SELECT submission_date FROM picks WHERE id=?", (ids[0],)).fetchone()[0] == "2031-07-01"


def test_set_status_and_reinstate(env):
    conn, cid, ids = env
    audit.set_pick_status(conn, ids[1], "WITHDRAWN", "admin", "Thành viên rút")
    assert conn.execute("SELECT admin_status FROM picks WHERE id=?", (ids[1],)).fetchone()[0] == "WITHDRAWN"
    audit.set_pick_status(conn, ids[1], None, "admin", "Rút nhầm, khôi phục")
    assert conn.execute("SELECT admin_status FROM picks WHERE id=?", (ids[1],)).fetchone()[0] is None
    acts = [e["action"] for e in audit.list_events(conn, "pick", ids[1])]
    assert acts[:2] == ["REINSTATE", "SET_STATUS"]
    with pytest.raises(StoreError):
        audit.set_pick_status(conn, ids[1], "BOGUS", "a", "r")
    with pytest.raises(StoreError, match="lý do"):
        audit.set_pick_status(conn, ids[1], "DISQUALIFIED", "a", "")


def test_no_edit_after_finalized(env):
    conn, cid, ids = env
    conn.execute("UPDATE competitions SET status='FINALIZED' WHERE id=?", (cid,))
    with pytest.raises(StoreError, match="FINALIZED"):
        audit.update_pick(conn, ids[0], {"thesis": "x"}, "a", "r")
    with pytest.raises(StoreError, match="FINALIZED"):
        audit.set_pick_status(conn, ids[0], "WITHDRAWN", "a", "r")


def test_alias_never_silently_overwritten(env):
    conn, cid, ids = env
    audit.map_alias(conn, "Nguyễn A", "M001", "admin")
    audit.map_alias(conn, "nguyen a", "M001", "admin")                       # cùng đích: không lỗi, không nhân đôi
    with pytest.raises(StoreError, match="đã ánh xạ"):
        audit.map_alias(conn, "Nguyễn A", "M002", "admin")
    assert conn.execute("SELECT COUNT(*) FROM member_aliases").fetchone()[0] == 1


def test_rename_member_audited(env):
    conn, cid, ids = env
    audit.rename_member(conn, "M001", "Tên mới", "admin", "Sửa chính tả")
    ev = audit.list_events(conn, "member", "M001")[0]
    assert ev["action"] == "RENAME" and ev["after"]["display_name"] == "Tên mới" and ev["before"]["display_name"] == "Thành viên A"
