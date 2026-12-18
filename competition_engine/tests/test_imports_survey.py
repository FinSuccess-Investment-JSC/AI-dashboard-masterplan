"""Import thẳng bảng kết quả form khảo sát (SN / Submitted on / Respondents / "Bạn muốn chọn cổ phiếu…" / "Bạn muốn chốt giá cổ phiếu…").

Toàn bộ dữ liệu TỔNG HỢP (tên "(DEMO)", Guest User 100xx, mã AAA..., ngày 2030): repo là site công khai, không dùng tên/mã thật.
Fixture: tests/fixtures/survey_demo.csv và survey_demo.xlsx (cùng nội dung).
"""
import csv
from datetime import date, datetime
from pathlib import Path

import openpyxl
import pytest

from competition_engine import imports, marketstore
from competition_engine.cli import main as cli_main
from competition_engine.db import all_rows, loads
from competition_engine.domain import PickInput
from competition_engine.imports import ImportFileError, split_ticker_cell
from competition_engine.market_data.sync import _exchange_issues
from competition_engine.market_data.vnd_provider import _floor
from competition_engine.tests._store_helpers import make_competition, new_db, tiny_bundle

FIX = Path(__file__).parent / "fixtures"
CSV_FILE, XLSX_FILE = FIX / "survey_demo.csv", FIX / "survey_demo.xlsx"
HEADER = ["SN", "Submitted on", "Respondents", "Bạn muốn chọn cổ phiếu…", "Bạn muốn chốt giá cổ phiếu…"]

# 12 dòng nguồn -> 18 pick hợp lệ (AAA BBB, CCC DDD, EEE FFF, GGG HHH, III JJJ, KKK LLL, MMM NNN, OOO, PPP, QQQ, AAA) + 2 dòng lỗi ("@@@", ô rỗng)
EXPECTED_TICKERS = ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF", "GGG", "HHH", "III", "JJJ", "KKK", "LLL", "MMM", "NNN", "OOO", "PPP", "QQQ", "AAA"]


@pytest.fixture
def env(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn, "s1", year=2030, start="2030-10-01", end="2030-12-31", benchmark="TESTINDEX")
    return conn, cid, tmp_path


def rows_by_ticker(prev):
    return {(r["normalized"]["ticker"], r["raw"].get("SN")): r for r in prev["rows"]}


def codes(row):
    return {i["code"] for i in row["issues"]}


def write_csv(path, header, rows):
    with Path(path).open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    return path


# ---------------------------------------------------------------- tách ô nhiều mã
@pytest.mark.parametrize("cell,expected", [
    ("TVS DHC", ["TVS", "DHC"]),                    # dấu cách
    ("POW & VNM", ["POW", "VNM"]),                  # &
    ("MWG, GVR", ["MWG", "GVR"]),                   # dấu phẩy + cách
    ("AAA;BBB", ["AAA", "BBB"]),                    # chấm phẩy
    ("AAA/BBB", ["AAA", "BBB"]),                    # gạch chéo
    ("AAA và BBB", ["AAA", "BBB"]),                 # từ nối
    ("AAA VÀ BBB", ["AAA", "BBB"]),
    ("AAA\nBBB\r\nCCC", ["AAA", "BBB", "CCC"]),     # xuống dòng
    ("AAA, BBB và CCC & DDD / EEE", ["AAA", "BBB", "CCC", "DDD", "EEE"]),
    ("aaa bbb", ["AAA", "BBB"]),                    # chữ thường -> hoa
    ("CTD", ["CTD"]),                               # một mã
    ("  AAA  ,  ", ["AAA"]),
    ("AAA AAA", ["AAA"]),                           # lặp trong ô -> một mã
    ("", []),
    ("và", []),
])
def test_split_ticker_cell(cell, expected):
    assert split_ticker_cell(cell) == expected


# ---------------------------------------------------------------- nhận diện tiêu đề
def test_header_prefix_mapping_and_survey_detection():
    colmap, ignored = imports.map_headers(HEADER)
    assert colmap == {"source_sn": "SN", "submission_date": "Submitted on", "member_name": "Respondents",
                      "ticker": "Bạn muốn chọn cổ phiếu…", "stated_price_date": "Bạn muốn chốt giá cổ phiếu…"}
    assert ignored == [] and imports.is_survey_layout(colmap)
    # file chuẩn cũ không bị nhận nhầm là khảo sát
    old, _ = imports.map_headers(["member_id", "member_name", "ticker", "submission_date"])
    assert not imports.is_survey_layout(old)


@pytest.mark.parametrize("header", [
    ["sn", "submitted on", "respondents", "bạn muốn chọn cổ phiếu", "bạn muốn chốt giá cổ phiếu"],
    ["SN", "SUBMITTED ON", "RESPONDENTS", "BAN MUON CHON CO PHIEU", "BAN MUON CHOT GIA CO PHIEU"],
    ["Sn", "Submitted On", "Respondents", "Bạn muốn chọn cổ phiếu vào danh sách thi đấu?", "Bạn muốn chốt giá cổ phiếu vào ngày nào? (Tùy chọn)"],
    ["SN", "Submitted on", "Respondents", "Bạn muốn chọn cổ phiếu...", "Bạn muốn chốt giá cổ phiếu..."],
], ids=["lower", "upper-nodiacritic", "long-question", "ascii-ellipsis"])
def test_header_variants_give_same_result(env, header):
    conn, cid, tmp = env
    rows = [["1", "2030/10/05", "Thành viên A (DEMO)", "AAA BBB", "Thứ hai - 07/10/2030"],
            ["2", "2030/10/06", "Guest User 10001", "CCC", ""]]
    prev = imports.preview_import(conn, cid, write_csv(tmp / "h.csv", header, rows), create_members_by_name=True)
    s = prev["summary"]
    assert s["layout"] == "survey" and s["source_rows"] == 2 and s["picks_generated"] == 3 and s["OK"] == 3
    assert [r["normalized"]["external_pick_id"] for r in prev["rows"]] == ["1-AAA", "1-BBB", "2-CCC"]
    assert prev["rows"][0]["normalized"]["submission_date"] == "2030-10-05"
    assert prev["rows"][0]["normalized"]["stated_price_date"] == "2030-10-07"


def test_non_survey_file_does_not_split_cells(env):
    """File chuẩn cũ: ô 'AAA BBB' không được tách (hành vi cũ giữ nguyên: bỏ khoảng trắng)."""
    conn, cid, tmp = env
    path = write_csv(tmp / "old.csv", ["member_id", "ticker", "submission_date"], [["M1", "AAA BBB", "2030-10-05"]])
    prev = imports.preview_import(conn, cid, path)
    assert len(prev["rows"]) == 1 and prev["rows"][0]["normalized"]["ticker"] == "AAABBB"
    assert prev["summary"].get("layout") is None and "_pick_token" not in prev["rows"][0]["raw"]


# ---------------------------------------------------------------- 1 dòng -> N pick
def test_one_source_row_many_picks_and_bad_rows_not_lost(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    s = prev["summary"]
    assert s["layout"] == "survey" and s["source_rows"] == 12 and s["picks_generated"] == 18 and s["unknown_ticker_rows"] == 2
    assert s["total"] == 20 and s["OK"] == 18 and s["ERROR"] == 2
    ok = [r for r in prev["rows"] if r["row_status"] == "OK"]
    assert [r["normalized"]["ticker"] for r in ok] == EXPECTED_TICKERS
    # mã lạ + ô rỗng nằm trong dòng lỗi, không mất
    bad = [r for r in prev["rows"] if r["row_status"] == "ERROR"]
    assert {(r["raw"]["_pick_token"], tuple(sorted(codes(r) - {"GUEST_MEMBER", "EXCHANGE_UNRESOLVED"}))) for r in bad} == {
        ("@@@", ("INVALID_TICKER",)), ("", ("MISSING_TICKER",))}
    # mỗi pick giữ dòng nguồn + số thứ tự trong ô; row_no là số thứ tự dòng import duy nhất
    assert [r["row_no"] for r in prev["rows"]] == list(range(1, 21))
    first = prev["rows"][0]
    assert first["raw"]["_src_line"] == 2 and first["raw"]["_pick_index"] == 1 and first["raw"]["_pick_count"] == 2
    assert first["raw"]["Respondents"] == "Thành viên A (DEMO)" and first["raw"]["SN"] == "1"      # dòng gốc nguyên vẹn
    # ô xuống dòng
    assert [r["normalized"]["ticker"] for r in prev["rows"] if r["raw"]["SN"] == "7"] == ["MMM", "NNN"]
    # chữ thường -> hoa
    assert [r["normalized"]["ticker"] for r in prev["rows"] if r["raw"]["SN"] == "8"] == ["OOO"]


def test_external_pick_id_and_fingerprint_per_pick(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    n = {(r["raw"]["SN"], r["normalized"]["ticker"]): r["normalized"] for r in prev["rows"] if r["row_status"] == "OK"}
    assert n[("1", "AAA")]["external_pick_id"] == "1-AAA" and n[("1", "BBB")]["external_pick_id"] == "1-BBB"
    assert n[("1", "AAA")]["fingerprint"] != n[("1", "BBB")]["fingerprint"]
    assert n[("1", "AAA")]["row_key"] == "ext:1-AAA"
    fps = [x["fingerprint"] for x in n.values()]
    assert len(set(fps)) == len(fps)


# ---------------------------------------------------------------- idempotent
def test_import_idempotent_and_incremental(env):
    conn, cid, tmp = env
    p1 = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    c1 = imports.commit_import(conn, p1["import_id"], allow_partial=True)
    assert c1["picks_created"] == 18 and c1["unresolved_rows"] == 2
    # chạy lại cùng file: cùng import, không tạo thêm pick
    p2 = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    assert p2["import_id"] == p1["import_id"] and p2["created"] is False
    c2 = imports.commit_import(conn, p1["import_id"], allow_partial=True)
    assert c2["picks_created"] == 0
    assert conn.execute("SELECT COUNT(*) FROM picks").fetchone()[0] == 18
    # xuất lại form có thêm dòng mới (SN 13): chỉ pick mới được thêm, 18 pick cũ báo DUPLICATE_EXISTING
    lines = CSV_FILE.read_text(encoding="utf-8-sig").splitlines(keepends=True)
    more = tmp / "export2.csv"
    more.write_text("".join(lines) + '13,2030/10/11,Thành viên J (DEMO),"RRR, SSS",\n', encoding="utf-8")
    p3 = imports.preview_import(conn, cid, more, create_members_by_name=True)
    assert p3["import_id"] != p1["import_id"]
    dup = [r for r in p3["rows"] if r["row_status"] == "DUPLICATE"]
    assert len(dup) == 18 and all("DUPLICATE_EXISTING" in codes(r) for r in dup)
    c3 = imports.commit_import(conn, p3["import_id"], allow_partial=True)
    assert c3["picks_created"] == 2
    ext = sorted(r["external_pick_id"] for r in all_rows(conn, "SELECT external_pick_id FROM picks"))
    assert len(ext) == 20 and "13-RRR" in ext and "13-SSS" in ext and len(set(ext)) == 20


def test_members_unmapped_without_option_rows_kept(env):
    """Không có cột member_id: tên phải được admin ánh xạ hoặc bật tạo theo tên; không mất dòng nào."""
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE)
    s = prev["summary"]
    assert s["total"] == 20 and s["OK"] == 0
    assert all("MEMBER_UNMAPPED" in codes(r) for r in prev["rows"] if r["raw"]["Respondents"])
    # ánh xạ tên -> member_id có sẵn: gộp các pick cùng tên về member đó
    prev2 = imports.preview_import(conn, cid, CSV_FILE, member_map={"Thành viên A (DEMO)": "M-A"}, create_members_by_name=True)
    a = [r for r in prev2["rows"] if r["raw"]["Respondents"] == "Thành viên A (DEMO)"]
    assert {r["normalized"]["member_id"] for r in a} == {"M-A"} and len(a) == 3


# ---------------------------------------------------------------- thành viên
def test_guest_members_distinct_with_warning(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    guests = [r for r in prev["rows"] if r["raw"]["Respondents"].startswith("Guest User")]
    assert guests and all("GUEST_MEMBER" in codes(r) for r in guests)
    assert not any("GUEST_MEMBER" in codes(r) for r in prev["rows"] if not r["raw"]["Respondents"].startswith("Guest"))
    ids = {r["normalized"]["member_id"] for r in guests}
    assert len(ids) == 2                                         # Guest User 10001 và 10002 là hai thành viên riêng
    assert prev["summary"]["warning_members"]["GUEST_MEMBER"] == 2
    # guest không chặn commit
    commit = imports.commit_import(conn, prev["import_id"], allow_partial=True)
    assert commit["picks_created"] == 18
    names = {r["display_name"] for r in all_rows(conn, "SELECT display_name FROM members")}
    assert {"Guest User 10001", "Guest User 10002"} <= names


def test_same_name_twice_keeps_both_picks_with_warning(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    a = [r for r in prev["rows"] if r["raw"]["Respondents"] == "Thành viên A (DEMO)"]
    assert [r["normalized"]["ticker"] for r in a] == ["AAA", "BBB", "PPP"]
    assert all("MULTIPLE_SUBMISSIONS" in codes(r) and r["row_status"] == "OK" for r in a)    # chỉ cảnh báo, không chặn/gộp/bỏ
    assert len({r["normalized"]["member_id"] for r in a}) == 1
    others = [r for r in prev["rows"] if r["raw"]["Respondents"] == "Thành viên B (DEMO)"]
    assert not any("MULTIPLE_SUBMISSIONS" in codes(r) for r in others)
    assert prev["summary"]["warning_members"]["MULTIPLE_SUBMISSIONS"] == 1
    imports.commit_import(conn, prev["import_id"], allow_partial=True)
    mid = a[0]["normalized"]["member_id"]
    assert conn.execute("SELECT COUNT(*) FROM picks WHERE member_id = ?", (mid,)).fetchone()[0] == 3


def test_same_member_same_ticker_same_day_from_two_rows_needs_review(env):
    conn, cid, tmp = env
    rows = [["1", "2030/10/05", "Thành viên A (DEMO)", "AAA", ""], ["2", "2030/10/05", "Thành viên A (DEMO)", "AAA, BBB", ""]]
    prev = imports.preview_import(conn, cid, write_csv(tmp / "d.csv", HEADER, rows), create_members_by_name=True)
    by = {r["normalized"]["external_pick_id"]: r for r in prev["rows"]}
    assert by["1-AAA"]["row_status"] == "OK" and by["2-BBB"]["row_status"] == "OK"
    assert by["2-AAA"]["row_status"] == "NEEDS_REVIEW" and "NEAR_DUPLICATE" in codes(by["2-AAA"])
    assert all("MULTIPLE_SUBMISSIONS" in codes(r) for r in prev["rows"])


def test_duplicate_ticker_inside_one_cell(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    r = [x for x in prev["rows"] if x["raw"]["SN"] == "11"]
    assert len(r) == 1 and r[0]["row_status"] == "OK" and "DUPLICATE_TICKER_IN_CELL" in codes(r[0])


# ---------------------------------------------------------------- ngày, giờ
def test_date_formats_year_first_and_timestamp(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    by = {r["raw"]["SN"]: r["normalized"] for r in prev["rows"] if r["row_status"] == "OK"}
    assert by["1"]["submission_date"] == "2030-10-05" and by["1"]["submission_timestamp"] is None
    assert by["11"]["submission_date"] == "2030-10-10" and by["11"]["submission_timestamp"] == "2030-10-10 08:30:15"
    # dd/mm/yyyy vẫn theo date_format; năm-trước không mơ hồ và không cần date_format
    assert imports.parse_date("2030/10/05", None)[0] == date(2030, 10, 5)
    assert imports.parse_date("2030-10-05", None)[0] == date(2030, 10, 5)
    assert imports.parse_date("2030/10/05 08:30", None)[0] == date(2030, 10, 5)
    assert imports.parse_date("05/10/2030", "dmy")[0] == date(2030, 10, 5)
    assert imports.parse_date("05/10/2030", None)[1] == "DATE_AMBIGUOUS"
    assert imports.time_of_date_cell("2030/10/05 08:30") == "08:30" and imports.time_of_date_cell("2030/10/05") is None
    # timestamp được commit vào pick
    imports.commit_import(conn, prev["import_id"], allow_partial=True)
    ts = conn.execute("SELECT submission_timestamp FROM picks WHERE external_pick_id = '11-AAA'").fetchone()[0]
    assert ts == "2030-10-10 08:30:15"


def test_slash_date_ambiguous_is_an_error_not_guessed(env):
    conn, cid, tmp = env
    rows = [["1", "05/10/2030", "Thành viên A (DEMO)", "AAA", ""]]
    path = write_csv(tmp / "amb.csv", HEADER, rows)
    prev = imports.preview_import(conn, cid, path, create_members_by_name=True)
    assert "DATE_AMBIGUOUS" in codes(prev["rows"][0])
    prev = imports.preview_import(conn, cid, path, date_format="dmy", create_members_by_name=True)
    assert prev["rows"][0]["row_status"] == "OK" and prev["rows"][0]["normalized"]["submission_date"] == "2030-10-05"


# ---------------------------------------------------------------- cột "chốt giá" chỉ tham khảo
def test_stated_price_date_is_reference_only(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    by = {(r["raw"]["SN"], r["normalized"]["ticker"]): r["normalized"] for r in prev["rows"] if r["row_status"] == "OK"}
    n = by[("1", "AAA")]
    assert n["stated_price_date"] == "2030-10-07" and n["stated_price_text"] == "Thứ hai - 07/10/2030"
    assert "Thứ hai - 07/10/2030" in n["thesis"] and "không dùng" in n["thesis"]
    # không ảnh hưởng ngày/giá vào
    assert n["submission_date"] == "2030-10-05" and n["official_entry_price"] is None and n["entry_price_source"] == ""
    # trống -> không ghi chú
    e = by[("2", "CCC")]
    assert e["stated_price_date"] is None and e["thesis"] == ""
    imports.commit_import(conn, prev["import_id"], allow_partial=True)
    row = conn.execute("SELECT thesis, submission_date, official_entry_price FROM picks WHERE external_pick_id = '1-BBB'").fetchone()
    assert "07/10/2030" in row["thesis"] and row["submission_date"] == "2030-10-05" and row["official_entry_price"] is None


def test_stated_price_date_unparseable_is_warning_only(env):
    conn, cid, tmp = env
    rows = [["1", "2030/10/05", "Thành viên A (DEMO)", "AAA", "cuối tuần này"]]
    prev = imports.preview_import(conn, cid, write_csv(tmp / "s.csv", HEADER, rows), create_members_by_name=True)
    r = prev["rows"][0]
    assert r["row_status"] == "OK" and "STATED_PRICE_DATE_UNPARSED" in codes(r) and "cuối tuần này" in r["normalized"]["thesis"]


# ---------------------------------------------------------------- sàn
def test_blank_exchange_is_allowed_with_warning_until_market_data_knows(env):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, CSV_FILE, create_members_by_name=True)
    assert prev["summary"]["OK"] == 18                                   # thiếu sàn không chặn import
    assert prev["summary"]["warnings"]["EXCHANGE_UNRESOLVED"] >= 18
    assert all("EXCHANGE_UNRESOLVED" in codes(r) for r in prev["rows"] if r["row_status"] == "OK")
    imports.commit_import(conn, prev["import_id"], allow_partial=True)
    assert conn.execute("SELECT COUNT(*) FROM picks WHERE exchange IS NOT NULL").fetchone()[0] == 0
    # dữ liệu thị trường (provider biết sàn) điền securities.exchange -> import sau không còn cảnh báo cho mã đó
    marketstore.store_bundle(conn, cid, tiny_bundle([date(2030, 10, 7), date(2030, 10, 8)], tickers=("AAA",)), provider="test", actor="test")
    rows = [["20", "2030/10/09", "Thành viên K (DEMO)", "AAA ZZZ", ""]]
    prev2 = imports.preview_import(conn, cid, write_csv(tmp / "n.csv", HEADER, rows), create_members_by_name=True)
    by = {r["normalized"]["ticker"]: r for r in prev2["rows"]}
    assert "EXCHANGE_UNRESOLVED" not in codes(by["AAA"]) and "EXCHANGE_UNRESOLVED" in codes(by["ZZZ"])


def test_sync_warns_when_no_source_knows_exchange():
    mk = lambda tk, ex: PickInput(pick_id=f"p-{tk}", member_id="m", member_name="m", security_id=tk, ticker=tk, exchange=ex, submission_date=date(2030, 10, 5))  # noqa: E731
    sd = lambda tk, ex: type("S", (), {"exchange": ex})()  # noqa: E731
    secs = {"AAA": sd("AAA", "HOSE"), "BBB": sd("BBB", "")}
    issues = _exchange_issues([mk("AAA", ""), mk("BBB", ""), mk("CCC", ""), mk("DDD", "HNX"), mk("BBB", "")], secs)
    assert sorted(i.entity for i in issues) == ["BBB", "CCC"]                # AAA: nguồn biết; DDD: pick ghi sàn; BBB không lặp
    assert {i.code for i in issues} == {"EXCHANGE_UNRESOLVED"} and {i.severity for i in issues} == {"warning"}


def test_vnd_floor_label_normalized():
    assert _floor("HOSE") == "HOSE" and _floor("hsx") == "HOSE" and _floor(" UPCoM ") == "UPCOM" and _floor("HNX") == "HNX"
    assert _floor(None) == "" and _floor("XYZ") == "XYZ"


# ---------------------------------------------------------------- XLSX = CSV
def _norm_view(prev):
    return [(r["row_no"], r["row_status"], r["normalized"]["ticker"], r["normalized"].get("external_pick_id"), r["normalized"]["member_name"],
             r["normalized"]["submission_date"], r["normalized"]["submission_timestamp"], r["normalized"]["thesis"], sorted(codes(r)))
            for r in prev["rows"]]


def test_xlsx_equals_csv(tmp_path):
    results = []
    for f in (CSV_FILE, XLSX_FILE):
        conn = new_db(tmp_path, f"{f.suffix[1:]}.db")
        cid = make_competition(conn, "s1", year=2030, start="2030-10-01", end="2030-12-31", benchmark="TESTINDEX")
        prev = imports.preview_import(conn, cid, f, create_members_by_name=True)
        results.append((prev["summary"], _norm_view(prev)))
        conn.close()
    (s_csv, v_csv), (s_xlsx, v_xlsx) = results
    assert v_csv == v_xlsx
    for k in ("total", "OK", "ERROR", "source_rows", "picks_generated", "unknown_ticker_rows", "warnings", "warning_members", "layout"):
        assert s_csv[k] == s_xlsx[k], k


def test_xlsx_native_cells_dates_numbers_and_multiline(env):
    """Ô ngày kiểu datetime thật, SN là số, ô nhiều mã xuống dòng trong Excel."""
    conn, cid, tmp = env
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(HEADER)
    ws.append([1, datetime(2030, 10, 5, 8, 30, 0), "Thành viên A (DEMO)", "AAA\nBBB", None])
    ws.append([2.0, datetime(2030, 10, 6), "Guest User 10003", "CCC & DDD", "Thứ ba - 08/10/2030"])
    path = tmp / "native.xlsx"
    wb.save(path)
    prev = imports.preview_import(conn, cid, path, create_members_by_name=True)
    got = [(r["normalized"]["external_pick_id"], r["normalized"]["submission_date"], r["normalized"]["submission_timestamp"]) for r in prev["rows"]]
    assert got == [("1-AAA", "2030-10-05", "2030-10-05 08:30:00"), ("1-BBB", "2030-10-05", "2030-10-05 08:30:00"),
                   ("2-CCC", "2030-10-06", None), ("2-DDD", "2030-10-06", None)]
    assert all(r["row_status"] == "OK" for r in prev["rows"])


# ---------------------------------------------------------------- mã lạ
@pytest.mark.parametrize("token,valid", [("AAA", True), ("A1", True), ("AB12CD", True), ("E1VFVN30", False), ("A", False), ("@@@", False), ("12", False), ("ABCDEFG", False)])
def test_ticker_token_validation(env, token, valid):
    conn, cid, tmp = env
    prev = imports.preview_import(conn, cid, write_csv(tmp / "t.csv", HEADER, [["1", "2030/10/05", "Thành viên A (DEMO)", f"AAA {token}", ""]]),
                                  create_members_by_name=True)
    row = [r for r in prev["rows"] if r["raw"]["_pick_token"] == token]
    if token == "AAA":
        assert len(row) == 1
        return
    assert len(row) == 1 and (row[0]["row_status"] == "OK") is valid
    if not valid:
        assert "INVALID_TICKER" in codes(row[0])
        assert "Mã lạ" in next(i["message"] for i in row[0]["issues"] if i["code"] == "INVALID_TICKER")


def test_header_missing_still_reports_error(env):
    conn, cid, tmp = env
    path = write_csv(tmp / "bad.csv", ["SN", "Respondents"], [["1", "Thành viên A (DEMO)"]])
    with pytest.raises(ImportFileError):
        imports.preview_import(conn, cid, path)


# ---------------------------------------------------------------- CLI
def test_cli_import_preview_summary(tmp_path, capsys):
    db = tmp_path / "cli.db"
    conn = new_db(tmp_path, "cli.db")
    cid = make_competition(conn, "s1", year=2030, start="2030-10-01", end="2030-12-31", benchmark="TESTINDEX")
    conn.close()
    rc = cli_main(["--db", str(db), "import-preview", "-c", cid, str(CSV_FILE), "--create-members-by-name"])
    out = capsys.readouterr().out
    assert rc == 0
    assert "12 dòng nguồn -> 18 pick sinh ra" in out and "2 mã lạ/thiếu mã" in out
    assert "GUEST_MEMBER" in out and "MULTIPLE_SUBMISSIONS" in out and "EXCHANGE_UNRESOLVED" in out and "DUPLICATE_TICKER_IN_CELL" in out
    assert "nguồn dòng 2, 1-AAA" in out
    assert "@@@" not in out or "INVALID_TICKER" in out
