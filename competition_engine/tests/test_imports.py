"""Import CSV/XLSX: preview, idempotent, header sai, ngày mơ hồ, trùng/gần trùng, mapping thành viên, dòng lỗi không mất."""
import hashlib
from datetime import date

import pytest

from competition_engine import imports
from competition_engine.db import StoreError, all_rows, loads
from competition_engine.imports import ImportFileError, parse_date, parse_price
from competition_engine.tests._store_helpers import HEADER, import_rows, make_competition, new_db, pick_row, write_picks_csv


@pytest.fixture
def env(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    return conn, cid, tmp_path


def picks(conn):
    return all_rows(conn, "SELECT * FROM picks ORDER BY id")


# ---------------------------------------------------------------- idempotent
def test_import_idempotent_same_file(env):
    conn, cid, tmp = env
    path = write_picks_csv(tmp / "a.csv", [pick_row(ext="E1"), pick_row("M002", "Thành viên B", "XBB", "HNX", "2031-07-10", ext="E2")])
    p1 = imports.preview_import(conn, cid, path)
    assert p1["summary"]["OK"] == 2 and p1["created"] is True
    c1 = imports.commit_import(conn, p1["import_id"])
    assert c1["picks_created"] == 2
    p2 = imports.preview_import(conn, cid, path)            # cùng file -> cùng import, không tạo mới
    assert p2["import_id"] == p1["import_id"] and p2["created"] is False
    c2 = imports.commit_import(conn, p1["import_id"])
    assert c2["picks_created"] == 0 and c2["already_committed"] is True
    assert len(picks(conn)) == 2
    assert conn.execute("SELECT COUNT(*) FROM imports").fetchone()[0] == 1


def test_reimport_changed_file_skips_existing_by_external_id_and_fingerprint(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row(ext="E1"), pick_row("M002", "B", "XBB", "HNX", "2031-07-10")], name="a.csv")
    assert len(picks(conn)) == 2
    # file khác (thêm 1 dòng mới + lặp lại 2 dòng cũ): chỉ dòng mới được thêm
    path = write_picks_csv(tmp / "b.csv", [pick_row(ext="E1"), pick_row("M002", "B", "XBB", "HNX", "2031-07-10"),
                                          pick_row("M003", "C", "XCC", "HOSE", "2031-07-12", ext="E3")])
    prev = imports.preview_import(conn, cid, path)
    assert prev["summary"]["DUPLICATE"] == 2 and prev["summary"]["OK"] == 1
    res = imports.commit_import(conn, prev["import_id"])
    assert res["picks_created"] == 1 and len(picks(conn)) == 3


def test_external_id_conflict_is_error_not_overwrite(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row(ext="E1", d="2031-07-01")], name="a.csv")
    path = write_picks_csv(tmp / "b.csv", [pick_row(ext="E1", d="2031-07-05")])
    prev = imports.preview_import(conn, cid, path)
    assert prev["rows"][0]["row_status"] == "ERROR"
    assert prev["rows"][0]["issues"][0]["code"] == "EXTERNAL_ID_CONFLICT"
    with pytest.raises(StoreError):
        imports.commit_import(conn, prev["import_id"])
    assert picks(conn)[0]["submission_date"] == "2031-07-01"


def test_raw_file_and_sha256_kept(env):
    conn, cid, tmp = env
    path = write_picks_csv(tmp / "a.csv", [pick_row(ext="E1")])
    prev = imports.preview_import(conn, cid, path)
    imp = conn.execute("SELECT * FROM imports WHERE id = ?", (prev["import_id"],)).fetchone()
    assert imp["file_hash"] == hashlib.sha256(path.read_bytes()).hexdigest()
    assert bytes(imp["raw_blob"]) == path.read_bytes()
    raw = loads(conn.execute("SELECT raw_json FROM import_rows").fetchone()[0])
    assert raw["ticker"] == "XAA" and raw["member_name"] == "Thành viên A"       # dòng gốc giữ nguyên, chưa chuẩn hóa


# ---------------------------------------------------------------- header sai
def test_csv_wrong_header_rejected_without_import(env):
    conn, cid, tmp = env
    path = tmp / "bad.csv"
    path.write_text("foo,bar,baz\n1,2,3\n", encoding="utf-8")
    with pytest.raises(ImportFileError, match="Sai header"):
        imports.preview_import(conn, cid, path)
    assert conn.execute("SELECT COUNT(*) FROM imports").fetchone()[0] == 0


def test_csv_missing_required_column(env):
    conn, cid, tmp = env
    path = tmp / "bad.csv"
    path.write_text("member_name,ticker\nA,XAA\n", encoding="utf-8")                   # thiếu cột ngày
    with pytest.raises(ImportFileError, match="submission_date"):
        imports.preview_import(conn, cid, path)


def test_xlsx_wrong_header_and_unsupported(env):
    openpyxl = pytest.importorskip("openpyxl")
    conn, cid, tmp = env
    wb = openpyxl.Workbook(); ws = wb.active
    ws.append(["Cột A", "Cột B"]); ws.append(["x", "y"])
    p = tmp / "bad.xlsx"; wb.save(p)
    with pytest.raises(ImportFileError, match="Sai header"):
        imports.preview_import(conn, cid, p)
    (tmp / "x.pdf").write_bytes(b"%PDF")
    with pytest.raises(ImportFileError, match="chưa hỗ trợ"):
        imports.preview_import(conn, cid, tmp / "x.pdf")
    (tmp / "broken.xlsx").write_bytes(b"not a zip")
    with pytest.raises(ImportFileError, match="XLSX"):
        imports.preview_import(conn, cid, tmp / "broken.xlsx")


def test_vietnamese_headers_csv_and_xlsx(env):
    openpyxl = pytest.importorskip("openpyxl")
    conn, cid, tmp = env
    csv_path = tmp / "vn.csv"
    csv_path.write_text("Thành viên,Mã CP,Ngày chọn,Giá chọn,Ghi chú\nNguyễn A,xaa ,2031-07-01,\"50,000.5\",luận điểm\n", encoding="utf-8")
    prev = imports.preview_import(conn, cid, csv_path, member_map={"Nguyễn A": "M001"})
    row = prev["rows"][0]
    assert row["row_status"] == "OK", row["issues"]
    n = row["normalized"]
    assert n["ticker"] == "XAA" and n["submission_date"] == "2031-07-01" and n["official_entry_price"] == "50000.5" and n["thesis"] == "luận điểm"
    assert prev["summary"]["mapped_columns"]["member_name"] == "Thành viên"
    # XLSX thật: ô ngày là datetime, giá là số
    from datetime import datetime
    wb = openpyxl.Workbook(); ws = wb.active
    ws.append(["Thành viên", "Mã CP", "Ngày chọn", "Giá chọn", "Ghi chú"])
    ws.append(["Trần B", "xbb", datetime(2031, 7, 10), 25500, "ghi chú"])
    ws.append([None, None, None, None, None])               # dòng trống bị bỏ qua
    p = tmp / "vn.xlsx"; wb.save(p)
    prev2 = imports.preview_import(conn, cid, p, member_map={"Trần B": "M002"})
    r2 = prev2["rows"][0]
    assert r2["row_status"] == "OK", r2["issues"]
    assert r2["normalized"]["submission_date"] == "2031-07-10" and r2["normalized"]["official_entry_price"] == "25500"
    assert prev2["summary"]["total"] == 1 and prev2["summary"]["blank_rows"] == 1


# ---------------------------------------------------------------- ngày mơ hồ
@pytest.mark.parametrize("text,fmt,expected,code", [
    ("2031-07-01", None, date(2031, 7, 1), None),
    ("2031/7/1", None, date(2031, 7, 1), None),
    ("20310701", None, date(2031, 7, 1), None),
    ("13/07/2031", None, date(2031, 7, 13), None),          # 13 > 12 -> chỉ có thể là ngày
    ("07/13/2031", None, date(2031, 7, 13), None),
    ("05/05/2031", None, date(2031, 5, 5), None),
    ("01/07/2031", None, None, "DATE_AMBIGUOUS"),
    ("01/07/2031", "dmy", date(2031, 7, 1), None),
    ("01/07/2031", "mdy", date(2031, 1, 7), None),
    ("01/07/31", None, None, "DATE_AMBIGUOUS"),
    ("01/07/31", "dmy", date(2031, 7, 1), None),
    ("31/07/01", "ymd", date(2031, 7, 1), None),
    ("01/07/31", "DD/MM/YY", date(2031, 7, 1), None),
    ("31/02/2031", "dmy", None, "INVALID_DATE"),
    ("abc", None, None, "INVALID_DATE"),
    ("", None, None, "MISSING_DATE"),
    ("2031-07-01 09:30:00", None, date(2031, 7, 1), None),
])
def test_parse_date(text, fmt, expected, code):
    d, c, _ = parse_date(text, imports.normalize_date_format(fmt))
    assert (d, c) == (expected, code)


def test_ambiguous_date_flow_needs_admin_format(env):
    conn, cid, tmp = env
    path = write_picks_csv(tmp / "a.csv", [pick_row(d="01/07/31", ext="E1"), pick_row("M002", "B", "XBB", d="10/07/31", ext="E2")])
    prev = imports.preview_import(conn, cid, path)
    assert prev["summary"]["ERROR"] == 2 and all(r["issues"][0]["code"] == "DATE_AMBIGUOUS" for r in prev["rows"])
    with pytest.raises(StoreError):
        imports.commit_import(conn, prev["import_id"])
    assert picks(conn) == []
    prev2 = imports.preview_import(conn, cid, path, date_format="dmy")                  # admin chọn định dạng -> đánh giá lại
    assert prev2["import_id"] == prev["import_id"] and prev2["summary"]["OK"] == 2
    assert [r["normalized"]["submission_date"] for r in prev2["rows"]] == ["2031-07-01", "2031-07-10"]
    res = imports.commit_import(conn, prev["import_id"])
    assert res["picks_created"] == 2


@pytest.mark.parametrize("text,expected,code", [
    ("50000", "50000", None), ("50,000", None, "PRICE_AMBIGUOUS"), ("50.000.000", "50000000", None), ("25500.5", "25500.5", None),
    ("1,234.5", "1234.5", None), ("1.234,5", "1234.5", None), ("", None, None), ("25.500", None, "PRICE_AMBIGUOUS"),
    ("abc", None, "INVALID_PRICE"), ("-5", None, "INVALID_PRICE"), ("0", None, "INVALID_PRICE"), ("50.000đ", None, "PRICE_AMBIGUOUS"),
])
def test_parse_price(text, expected, code):
    d, c, _ = parse_price(text)
    assert c == code and (str(d) if d is not None else None) == expected


# ---------------------------------------------------------------- dòng lỗi không mất
def test_bad_rows_stay_in_preview(env):
    conn, cid, tmp = env
    rows = [pick_row(ext="E1"),
            pick_row("M002", "B", "", "HNX", "2031-07-10"),                 # thiếu mã
            pick_row("M003", "C", "XCC", "NYSE", "2031-07-10"),             # sàn sai
            pick_row("M004", "D", "X C", "HOSE", "2031-07-10"),             # mã có khoảng trắng giữa -> chuẩn hóa thành XC (hợp lệ)
            pick_row("M005", "E", "XEE", "HOSE", "ngày xấu"),
            pick_row("M006", "F", "XFF", "HOSE", "2031-07-10", price="abc"),
            {"member_id": "", "member_name": "", "ticker": "XGG", "submission_date": "2031-07-10"}]
    path = write_picks_csv(tmp / "a.csv", rows)
    prev = imports.preview_import(conn, cid, path)
    assert prev["summary"]["total"] == len(rows)                           # không mất dòng nào
    by_no = {r["row_no"]: r for r in prev["rows"]}
    codes = {n: [i["code"] for i in r["issues"]] for n, r in by_no.items()}
    assert "MISSING_TICKER" in codes[3] and "INVALID_EXCHANGE" in codes[4] and "INVALID_DATE" in codes[6]
    assert "INVALID_PRICE" in codes[7] and "MISSING_MEMBER" in codes[8]
    assert by_no[5]["normalized"]["ticker"] == "XC"
    with pytest.raises(StoreError, match="dòng lỗi"):
        imports.commit_import(conn, prev["import_id"])
    part = imports.commit_import(conn, prev["import_id"], allow_partial=True)         # admin chấp nhận commit phần sạch
    assert part["picks_created"] == 2 and part["unresolved_rows"] == 5
    assert conn.execute("SELECT COUNT(*) FROM import_rows").fetchone()[0] == len(rows)  # dòng lỗi vẫn còn nguyên trong import
    # đã commit một phần -> không còn 'COMMITTED sạch', finalize sẽ bị chặn (xem test_snapshot_freeze)


def test_after_cutoff_and_before_start_need_review(env):
    conn, cid, tmp = env
    path = write_picks_csv(tmp / "a.csv", [pick_row(d="2031-08-02", ext="E1"), pick_row("M002", "B", "XBB", d="2031-06-20", ext="E2")])
    prev = imports.preview_import(conn, cid, path)
    assert [r["row_status"] for r in prev["rows"]] == ["NEEDS_REVIEW", "NEEDS_REVIEW"]
    assert {r["issues"][0]["code"] for r in prev["rows"]} == {"AFTER_CUTOFF", "BEFORE_START"}


# ---------------------------------------------------------------- trùng / gần trùng / cùng mã khác người
def test_two_members_same_ticker_are_independent_picks(env):
    conn, cid, tmp = env
    res = import_rows(conn, cid, tmp, [pick_row("M001", "A", "XAA", d="2031-07-01"), pick_row("M002", "B", "XAA", d="2031-07-15"),
                                       pick_row("M003", "C", "XAA", d="2031-07-01")])
    assert res["picks_created"] == 3
    rows = picks(conn)
    assert {r["member_id"] for r in rows} == {"M001", "M002", "M003"} and {r["ticker"] for r in rows} == {"XAA"}
    assert len({r["id"] for r in rows}) == 3
    assert conn.execute("SELECT COUNT(*) FROM securities").fetchone()[0] == 1       # dùng chung một security


def test_near_duplicate_requires_review_not_auto_removed(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row(d="2031-07-01")], name="a.csv")
    path = write_picks_csv(tmp / "b.csv", [pick_row(d="2031-07-02", thesis="khác")])      # cùng thành viên + mã, lệch 1 ngày
    prev = imports.preview_import(conn, cid, path)
    row = prev["rows"][0]
    assert row["row_status"] == "NEEDS_REVIEW" and row["issues"][0]["code"] == "NEAR_DUPLICATE"
    with pytest.raises(StoreError, match="chờ review"):
        imports.commit_import(conn, prev["import_id"])
    with pytest.raises(StoreError, match="lý do"):
        imports.decide_row(conn, prev["import_id"], row["row_no"], "APPROVED", "")
    imports.decide_row(conn, prev["import_id"], row["row_no"], "APPROVED", "Hai đề xuất độc lập, thành viên xác nhận")
    res = imports.commit_import(conn, prev["import_id"])
    assert res["picks_created"] == 1 and len(picks(conn)) == 2
    ev = all_rows(conn, "SELECT * FROM audit_events WHERE action = 'APPROVED'")
    assert ev and "độc lập" in ev[0]["reason"]


def test_near_duplicate_reject(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row(d="2031-07-01")], name="a.csv")
    path = write_picks_csv(tmp / "b.csv", [pick_row(d="2031-07-03")])
    prev = imports.preview_import(conn, cid, path)
    imports.decide_row(conn, prev["import_id"], 2, "REJECTED", "Trùng đề xuất cũ")
    res = imports.commit_import(conn, prev["import_id"])
    assert res["picks_created"] == 0 and len(picks(conn)) == 1


def test_identical_rows_in_file_without_id_need_review(env):
    conn, cid, tmp = env
    path = write_picks_csv(tmp / "a.csv", [pick_row(), pick_row()])
    prev = imports.preview_import(conn, cid, path)
    assert [r["row_status"] for r in prev["rows"]] == ["OK", "NEEDS_REVIEW"]
    imports.decide_row(conn, prev["import_id"], 3, "APPROVED", "Hai lần chọn riêng")
    assert imports.commit_import(conn, prev["import_id"])["picks_created"] == 2
    assert imports.commit_import(conn, prev["import_id"])["picks_created"] == 0            # idempotent
    same = imports.preview_import(conn, cid, write_picks_csv(tmp / "a2.csv", [pick_row(), pick_row()]))      # cùng byte -> cùng import
    assert same["import_id"] == prev["import_id"] and same["created"] is False
    prev2 = imports.preview_import(conn, cid, write_picks_csv(tmp / "a3.csv", [pick_row(), pick_row(), pick_row("M002", "B", "XBB", d="2031-07-20")]))
    assert [r["row_status"] for r in prev2["rows"]] == ["DUPLICATE", "DUPLICATE", "OK"]    # file mới: hai dòng cũ không nhân đôi


def test_approve_error_row_refused(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, write_picks_csv(tmp / "a.csv", [pick_row(d="xx")]))
    with pytest.raises(StoreError, match="NEEDS_REVIEW"):
        imports.decide_row(conn, prev["import_id"], 2, "APPROVED", "ép")


# ---------------------------------------------------------------- thành viên
def test_name_only_rows_need_mapping_and_never_auto_merge(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row("M001", "Nguyễn Văn A", "XAA")], name="a.csv")
    # file chỉ có tên: trùng tên với M001 nhưng KHÔNG tự gộp
    path = tmp / "b.csv"
    path.write_text("Thành viên,Mã CP,Ngày chọn\nNguyễn Văn A,XBB,2031-07-10\n", encoding="utf-8")
    prev = imports.preview_import(conn, cid, path)
    issue = prev["rows"][0]["issues"][0]
    assert issue["code"] == "MEMBER_UNMAPPED" and "M001" in issue["message"] and "không tự gộp" in issue["message"]
    # admin ánh xạ -> vào M001; alias được lưu cho lần sau
    prev = imports.preview_import(conn, cid, path, member_map={"Nguyễn Văn A": "M001"})
    assert prev["rows"][0]["normalized"]["member_id"] == "M001"
    imports.commit_import(conn, prev["import_id"])
    assert conn.execute("SELECT COUNT(*) FROM member_aliases").fetchone()[0] == 1
    path2 = tmp / "c.csv"
    path2.write_text("Thành viên,Mã CP,Ngày chọn\nNguyễn  Văn A,XCC,2031-07-20\n", encoding="utf-8")      # tên viết lệch khoảng trắng
    prev3 = imports.preview_import(conn, cid, path2)
    assert prev3["rows"][0]["row_status"] == "OK" and prev3["rows"][0]["normalized"]["member_id"] == "M001"


def test_same_name_different_ids_stay_separate(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row("M001", "Nguyễn Văn A", "XAA"), pick_row("M002", "Nguyễn Văn A", "XBB", d="2031-07-02")])
    members = all_rows(conn, "SELECT id, display_name FROM members ORDER BY id")
    assert [(m["id"], m["display_name"]) for m in members] == [("M001", "Nguyễn Văn A"), ("M002", "Nguyễn Văn A")]


def test_create_members_by_name_explicit_option(env):
    conn, cid, tmp = env
    path = tmp / "b.csv"
    path.write_text("Thành viên,Mã CP,Ngày chọn\nLê C,XAA,2031-07-03\nLê C,XBB,2031-07-20\n", encoding="utf-8")
    prev = imports.preview_import(conn, cid, path, create_members_by_name=True)
    ids = {r["normalized"]["member_id"] for r in prev["rows"]}
    assert len(ids) == 1 and next(iter(ids)).startswith("N-")
    imports.commit_import(conn, prev["import_id"])
    assert conn.execute("SELECT COUNT(*) FROM members").fetchone()[0] == 1


def test_member_name_mismatch_and_conflict_need_review(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row("M001", "Nguyễn Văn A", "XAA")], name="a.csv")
    prev = imports.preview_import(conn, cid, write_picks_csv(tmp / "b.csv", [pick_row("M001", "Người Khác", "XBB", d="2031-07-10")]))
    assert prev["rows"][0]["row_status"] == "NEEDS_REVIEW" and prev["rows"][0]["issues"][0]["code"] == "MEMBER_NAME_MISMATCH"
    prev = imports.preview_import(conn, cid, write_picks_csv(tmp / "c.csv", [pick_row("M009", "A1", "XAA", d="2031-07-11"), pick_row("M009", "A2", "XBB", d="2031-07-12")]))
    assert any(i["code"] == "MEMBER_NAME_CONFLICT" for r in prev["rows"] for i in r["issues"])


def test_exchange_aliases_and_ticker_normalization(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, write_picks_csv(tmp / "a.csv", [pick_row(ticker=" xaa ", exch="hsx"), pick_row("M002", "B", "xbb", "hnx", "2031-07-02")]))
    assert [(r["normalized"]["ticker"], r["normalized"]["exchange"]) for r in prev["rows"]] == [("XAA", "HOSE"), ("XBB", "HNX")]


def test_import_audit_trail_and_finalized_block(env):
    conn, cid, tmp = env
    import_rows(conn, cid, tmp, [pick_row(ext="E1")])
    actions = {r["action"] for r in all_rows(conn, "SELECT action FROM audit_events")}
    assert {"PREVIEW", "COMMIT", "IMPORT_CREATE"} <= actions
    conn.execute("UPDATE competitions SET status='FINALIZED' WHERE id=?", (cid,))
    path = write_picks_csv(tmp / "n.csv", [pick_row("M002", "B", "XBB", d="2031-07-10", ext="E9")])
    prev = imports.preview_import(conn, cid, path)
    with pytest.raises(StoreError, match="FINALIZED"):
        imports.commit_import(conn, prev["import_id"])


def test_reject_import(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, write_picks_csv(tmp / "a.csv", [pick_row()]))
    with pytest.raises(StoreError, match="lý do"):
        imports.reject_import(conn, prev["import_id"], "")
    imports.reject_import(conn, prev["import_id"], "Nhầm file")
    with pytest.raises(StoreError, match="reject"):
        imports.commit_import(conn, prev["import_id"])
