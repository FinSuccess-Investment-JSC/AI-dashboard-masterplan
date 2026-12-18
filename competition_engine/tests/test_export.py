"""Export CSV/XLSX/zip: đủ sheet, chống formula injection, cùng run với view.json, số chính xác."""
import csv
import io
import json
import zipfile
from decimal import Decimal

import pytest

from competition_engine import audit, competition, export, marketstore, publish, snapshots
from competition_engine.export import FORMULA_TRIGGERS, SHEETS, sanitize_cell
from competition_engine.tests._store_helpers import (D, hand_output, import_rows, make_competition, new_db, pick_row, tiny_bundle, weekdays)

END = D("2031-07-31")
EVIL = "=HYPERLINK(\"http://evil\",\"x\")"


@pytest.fixture
def env(tmp_path):
    conn = new_db(tmp_path)
    cid = make_competition(conn)
    res = import_rows(conn, cid, tmp_path, [
        pick_row("M001", "+SUM(A1)", "XAA", d="2031-07-01", ext="E1", thesis=EVIL),
        pick_row("M002", "-cmd|' /C calc'!A0", "XBB", d="2031-07-02", ext="E2", thesis="@SUM(1+1)"),
        pick_row("M003", "Bình thường", "XCC", d="2031-07-03", ext="E3", thesis="\tTAB đầu dòng")])
    ids = res["pick_ids"]
    rev = marketstore.store_bundle(conn, cid, tiny_bundle(weekdays(D("2031-07-01"), END), ("XAA", "XBB", "XCC")), provider="test")["revision_id"]
    picks = [(ids[0], "M001", "+SUM(A1)", "XAA", D("2031-07-01")), (ids[1], "M002", "-cmd|' /C calc'!A0", "XBB", D("2031-07-02")),
             (ids[2], "M003", "Bình thường", "XCC", D("2031-07-03"))]
    out = hand_output(picks, END, returns={ids[0]: Decimal("0.15"), ids[1]: Decimal("-0.0525"), ids[2]: Decimal("0.0000")})
    run_id = snapshots.record_run(conn, cid, competition.active_rule_version(conn, cid)["id"], rev, END, out)
    return dict(conn=conn, cid=cid, ids=ids, run=run_id, tmp=tmp_path)


def read_csv_text(text):
    return list(csv.DictReader(io.StringIO(text.lstrip("\ufeff"))))


def test_sanitize_cell_rules():
    for ch in ("=", "+", "-", "@", "\t", "\r"):
        assert sanitize_cell(ch + "abc") == "'" + ch + "abc"
    assert sanitize_cell("bình thường") == "bình thường" and sanitize_cell("") == ""
    assert sanitize_cell(-5) == -5 and sanitize_cell(Decimal("-0.1")) == Decimal("-0.1") and sanitize_cell(None) is None   # số âm KHÔNG bị tiền tố
    assert FORMULA_TRIGGERS == ("=", "+", "-", "@", "\t", "\r")


def test_csv_export_all_sheets_and_injection(env, tmp_path):
    audit.update_pick(env["conn"], env["ids"][2], {"thesis": "\tTAB đầu dòng\r"}, "admin", "thử tab (import tự trim nên sửa qua audit)")
    res = export.export_competition(env["conn"], env["cid"], tmp_path / "csv", "csv")
    names = {p.split("\\")[-1].split("/")[-1] for p in res["paths"]}
    assert names == {f"{s}.csv" for s in SHEETS}
    inp = read_csv_text((tmp_path / "csv" / "Picks_Input.csv").read_text(encoding="utf-8"))
    by_ticker = {r["ticker"]: r for r in inp}
    assert by_ticker["XAA"]["thesis"] == "'" + EVIL and by_ticker["XAA"]["member_name"] == "'+SUM(A1)"
    assert by_ticker["XBB"]["member_name"].startswith("'-cmd") and by_ticker["XBB"]["thesis"] == "'@SUM(1+1)"
    assert by_ticker["XCC"]["thesis"].startswith("'\t")
    # không ô chuỗi nào bắt đầu bằng ký tự nguy hiểm (trừ số)
    for name in SHEETS:
        for row in read_csv_text((tmp_path / "csv" / f"{name}.csv").read_text(encoding="utf-8")):
            for v in row.values():
                if v and v[0] in "=+-@\t\r":
                    try:
                        Decimal(v)
                    except Exception:  # noqa: BLE001
                        pytest.fail(f"Ô nguy hiểm không được tiền tố ở {name}: {v!r}")


def test_numbers_stay_exact_and_negative_unprefixed(env, tmp_path):
    export.export_competition(env["conn"], env["cid"], tmp_path / "csv", "csv")
    rows = read_csv_text((tmp_path / "csv" / "Leaderboard_Picks.csv").read_text(encoding="utf-8"))
    by = {r["pick_id"]: r for r in rows}
    assert by[env["ids"][1]]["stock_return"] == "-0.0525" and by[env["ids"][1]]["metric_value"] == "-0.0525"
    assert by[env["ids"][0]]["stock_return"] == "0.15" and by[env["ids"][0]]["rank"] == "1"
    assert [r["rank"] for r in rows] == ["1", "2", "3"]                         # sắp theo hạng, không phụ thuộc thứ tự nhập
    assert by[env["ids"][2]]["stock_return"] == "0.0000"                       # 0 thật là 0, không rỗng
    assert all(r["run_id"] == env["run"] and r["as_of"] == "2031-07-31" for r in rows)
    assert "DRAFT/PROVISIONAL" in rows[0]["label"]


def test_xlsx_export_no_formulas_and_values(env, tmp_path):
    openpyxl = pytest.importorskip("openpyxl")
    p = tmp_path / "x.xlsx"
    export.export_competition(env["conn"], env["cid"], p, "xlsx")
    wb = openpyxl.load_workbook(p)               # data_only=False: nếu có công thức sẽ thấy data_type 'f'
    assert wb.sheetnames == SHEETS
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                assert c.data_type != "f", f"{ws.title}!{c.coordinate} bị hiểu thành công thức: {c.value!r}"
    ws = wb["Picks_Input"]
    headers = [c.value for c in ws[1]]
    rows = [dict(zip(headers, [c.value for c in r])) for r in ws.iter_rows(min_row=2)]
    thesis = {r["ticker"]: r["thesis"] for r in rows}
    assert thesis["XAA"] == "'" + EVIL and thesis["XBB"] == "'@SUM(1+1)"
    lb = wb["Leaderboard_Picks"]
    lh = [c.value for c in lb[1]]
    lrows = [dict(zip(lh, [c.value for c in r])) for r in lb.iter_rows(min_row=2)]
    sr = {r["pick_id"]: r["stock_return"] for r in lrows}
    assert sr[env["ids"][1]] == pytest.approx(-0.0525) and isinstance(sr[env["ids"][1]], float)


def test_zip_export_manifest_and_hashes(env, tmp_path):
    import hashlib
    res = export.export_competition(env["conn"], env["cid"], tmp_path / "out", "zip")
    z = zipfile.ZipFile(res["paths"][0])
    names = set(z.namelist())
    assert {f"{s}.csv" for s in SHEETS} <= names and "MANIFEST.json" in names and any(n.endswith(".xlsx") for n in names)
    man = json.loads(z.read("MANIFEST.json"))
    assert man["run_id"] == env["run"] and man["is_official"] is False
    for name, digest in man["files"].items():
        assert hashlib.sha256(z.read(name)).hexdigest() == digest
    # zip xác định: xuất lại cho cùng byte
    res2 = export.export_competition(env["conn"], env["cid"], tmp_path / "out2", "zip")
    assert zipfile.ZipFile(res2["paths"][0]).read("Leaderboard_Picks.csv") == z.read("Leaderboard_Picks.csv")


def test_export_and_view_come_from_same_run(env, tmp_path):
    """Test 24: biểu đồ/export/leaderboard cùng một run + rule; không tính lại độc lập."""
    export.export_competition(env["conn"], env["cid"], tmp_path / "csv", "csv")
    view = publish.build_view(env["conn"], env["cid"])
    rows = read_csv_text((tmp_path / "csv" / "Leaderboard_Picks.csv").read_text(encoding="utf-8"))
    vp = {p["pick_id"]: p for p in view["picks"]}
    for r in rows:
        assert float(r["stock_return"]) == pytest.approx(vp[r["pick_id"]]["stock_return"]) and int(r["rank"]) == vp[r["pick_id"]]["rank"]
        assert r["run_id"] == view["run"]["run_id"]
    meta = {r["key"]: r["value"] for r in read_csv_text((tmp_path / "csv" / "Calculation_Metadata.csv").read_text(encoding="utf-8"))}
    assert meta["run_id"] == view["run"]["run_id"] and meta["rule_hash"] == view["rules"]["hash"] and meta["engine_version"] == view["run"]["engine_version"]
    rb = {r["key"]: r["value"] for r in read_csv_text((tmp_path / "csv" / "Rulebook.csv").read_text(encoding="utf-8"))}
    assert rb["ranking_metric"] == view["rules"]["ranking_metric"] and rb["config_hash"] == view["rules"]["hash"]


def test_export_official_label_after_finalize_and_run_selection(env, tmp_path):
    conn, cid = env["conn"], env["cid"]
    res = snapshots.finalize(conn, cid, env["run"], actor="admin")
    export.export_competition(conn, cid, tmp_path / "csv", "csv")
    meta = {r["key"]: r["value"] for r in read_csv_text((tmp_path / "csv" / "Calculation_Metadata.csv").read_text(encoding="utf-8"))}
    assert meta["is_official"] == "TRUE" and meta["manifest_hash"] == res["manifest_hash"] and "OFFICIAL" in meta["label"]
    with pytest.raises(Exception, match="run"):
        export.export_competition(conn, cid, tmp_path / "bad", "csv", run_id="RUN-khong-co")
    with pytest.raises(Exception, match="csv, xlsx"):
        export.export_competition(conn, cid, tmp_path / "bad", "pdf")


def test_demo_competition_is_labelled(tmp_path):
    conn = new_db(tmp_path)
    competition.create_competition(conn, name="Demo", year=2031, end_date="2031-07-31", competition_id="d", demo=True)
    v = competition.draft_rules(conn, "d", {}); competition.approve_rules(conn, "d", v, "t")
    res = import_rows(conn, "d", tmp_path, [pick_row(ext="E1")])
    rev = marketstore.store_bundle(conn, "d", tiny_bundle(weekdays(D("2031-07-01"), END)), provider="test")["revision_id"]
    pid = res["pick_ids"][0]
    snapshots.record_run(conn, "d", competition.active_rule_version(conn, "d")["id"], rev, END, hand_output([(pid, "M001", "A", "XAA", D("2031-07-01"))], END, returns={pid: Decimal("0.1")}))
    assert export.build_tables(conn, "d")[0]["label"].startswith("DEMO")
    assert publish.build_view(conn, "d")["demo"] is True
