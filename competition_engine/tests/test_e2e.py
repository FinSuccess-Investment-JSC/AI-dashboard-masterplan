"""End-to-end (spec §10 test 23): tạo cuộc thi -> import -> sync CSV -> calculate -> publish -> inspect -> finalize -> export -> kiểm giá trị.

Dữ liệu hoàn toàn tổng hợp (mã XAA/XBB/XZZ, chỉ số TESTINDEX). Cần engine (Agent A) và market_data (Agent D).
"""
import csv
import io
import json
import zipfile
from decimal import Decimal
from pathlib import Path

import pytest

pytest.importorskip("competition_engine.engine")
pytest.importorskip("competition_engine.market_data.csv_provider")

from competition_engine import competition, imports, pipeline, publish, snapshots  # noqa: E402
from competition_engine.cli import main  # noqa: E402
from competition_engine.db import connect  # noqa: E402
from competition_engine.tests._store_helpers import D, weekdays  # noqa: E402

Q = Decimal("0.01")
SESS = weekdays(D("2031-07-01"), D("2031-07-31"))
N = len(SESS)
IDX = {d: i for i, d in enumerate(SESS)}


def linear(i, e, p0, p1, before):
    if i < e:
        return before
    return (p0 + (p1 - p0) * (i - e) / (N - 1 - e)).quantize(Q)


def series_xaa():
    return {d: linear(i, 1, Decimal(100), Decimal(115), Decimal(99)) for d, i in IDX.items()}


def series_xbb():
    e = IDX[D("2031-07-11")]
    return {d: linear(i, e, Decimal(80), Decimal(88), Decimal(79)) for d, i in IDX.items()}


def series_bench():
    return {d: linear(i, 1, Decimal(1000), Decimal(1100), Decimal(995)) for d, i in IDX.items()}


@pytest.fixture
def data_dir(tmp_path):
    d = tmp_path / "data"
    d.mkdir()
    with (d / "market.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["security", "exchange", "session", "open", "close", "adjusted_close", "volume", "status"])
        for tk, ex, ser in (("XAA", "HOSE", series_xaa()), ("XBB", "HNX", series_xbb())):
            for s, c in ser.items():
                w.writerow([tk, ex, s.isoformat(), c, c, c, 1000000, "TRADED"])
    with (d / "benchmark.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["benchmark_id", "session", "close", "basis"])
        for s, c in series_bench().items():
            w.writerow(["TESTINDEX", s.isoformat(), c, "PRICE"])
    (d / "calendar.csv").write_text("session_date,is_trading,note\n" + "".join(f"{s.isoformat()},1,\n" for s in SESS), encoding="utf-8")
    (d / "corporate_actions.csv").write_text("action_id,ticker,action_type,ex_date,record_date,cash_per_share,share_multiplier,terms_json,verified,source_id\n", encoding="utf-8")
    return d


@pytest.fixture
def picks_file(tmp_path):
    p = tmp_path / "Danh-sach.csv"
    p.write_text(
        "member_id,member_name,ticker,exchange,submission_date,official_entry_price,thesis,external_pick_id\n"
        "M001,Thành viên A,XAA,HOSE,2031-07-01,,Chọn đầu kỳ,P1\n"
        "M002,Thành viên B,XBB,HNX,2031-07-10,,Chọn giữa kỳ,P2\n"
        "M003,Thành viên C,XAA,HOSE,2031-07-15,,Cùng mã XAA nhưng ngày khác,P3\n"
        "M004,Thành viên D,XZZ,HOSE,2031-07-02,,Mã không có dữ liệu giá,P4\n", encoding="utf-8")
    return p


def cli(capsys, *args):
    code = main([str(a) for a in args])
    cap = capsys.readouterr()
    return code, cap.out, cap.err


def expected_return(series, entry, end="2031-07-31"):
    return series[D(end)] / series[D(entry)] - 1


def check_view_schema(v):
    """Khớp DESIGN.md §view.json (schema 1)."""
    assert v["schema"] == 1 and isinstance(v["demo"], bool)
    assert set(v["competition"]) >= {"id", "name", "year", "status", "start_date", "end_date", "timezone", "benchmark_id"}
    assert set(v["rules"]) >= {"version", "hash", "status", "entry_policy", "return_basis", "benchmark_basis", "ranking_metric", "member_aggregation",
                               "tie_policy", "official_precision", "max_stale_sessions", "cash_dividend_policy"} and v["rules"]["tie_policy"] == "DENSE_RANK"
    assert set(v["run"]) >= {"run_id", "requested_as_of", "effective_as_of", "price_session", "end_session", "data_revision", "engine_version",
                             "generated_at", "is_official", "snapshot_id", "manifest_hash"}
    assert set(v["summary"]) >= {"members", "picks", "valid", "stale_provisional", "pending", "review_required", "ineligible", "excluded",
                                 "mean_return", "median_return", "pct_beating_benchmark", "coverage"}
    pick_keys = {"pick_id", "rank", "metric_value", "member_id", "member_name", "ticker", "exchange", "submission_date", "entry_session", "entry_price",
                 "entry_price_source", "entry_reason", "valuation_session", "price_session", "end_price", "holding_sessions", "holding_days",
                 "stock_return", "benchmark_return", "excess_pp", "relative_return", "max_drawdown", "volatility", "status", "official", "thesis",
                 "flags", "unavailable", "corporate_actions"}
    for p in v["picks"]:
        assert set(p) >= pick_keys
        for f in p["flags"]:
            assert set(f) == {"code", "message", "severity"}
    for m in v["members"]:
        assert set(m) >= {"member_id", "member_name", "rank", "metric_value", "count_total", "count_valid", "count_pending", "count_excluded", "raw_mean",
                          "excess_mean_pp", "win_rate_vs_benchmark", "best_pick_id", "worst_pick_id", "mean_holding_sessions", "status", "flags"}
    for pid, pts in v["series"].items():
        assert pid in {p["pick_id"] for p in v["picks"]}
        for pt in pts:
            assert set(pt) == {"d", "h", "stock_wealth", "benchmark_wealth", "raw_return", "excess_pp", "drawdown"}
    for b in v["benchmark_series"]:
        assert set(b) == {"d", "close"}
    for r in v["rank_history"]:
        assert set(r) == {"as_of", "picks", "members"}
    assert set(v["data_quality"]) >= {"coverage", "stale", "sources", "issues", "last_sync"}
    assert set(v["data_quality"]["coverage"]) == {"requested", "available", "missing"}
    for s in v["snapshots"]:
        assert set(s) >= {"id", "generated_at", "status", "manifest_hash", "supersedes_id", "reason"}
    json.dumps(v, allow_nan=False)                                                    # JSON hợp lệ, không NaN/Infinity


def test_cli_end_to_end(tmp_path, data_dir, picks_file, capsys):
    db = tmp_path / "e2e.db"
    base = ["--db", db, "--actor", "tester"]
    code, out, err = cli(capsys, *base, "create-competition", "--name", "Cuộc thi E2E", "--year", 2031, "--end-date", "2031-07-31",
                         "--start-date", "2031-07-01", "--benchmark", "TESTINDEX", "--id", "e2e")
    assert code == 0, err
    assert cli(capsys, *base, "rules-draft")[0] == 0
    assert cli(capsys, *base, "rules-approve", "--version", 1, "--by", "BTC")[0] == 0

    # ---- import (preview không ghi pick)
    code, out, err = cli(capsys, *base, "import-preview", picks_file)
    assert code == 0 and "OK 4" in out, out
    conn = connect(db)
    assert conn.execute("SELECT COUNT(*) FROM picks").fetchone()[0] == 0
    import_id = conn.execute("SELECT id FROM imports").fetchone()[0]
    conn.close()
    assert cli(capsys, *base, "import-commit", import_id)[0] == 0
    assert "không có gì mới" in cli(capsys, *base, "import-commit", import_id)[1]          # idempotent

    # ---- sync CSV + calculate
    code, out, err = cli(capsys, *base, "sync", "--provider", "csv", "--data-dir", data_dir, "--as-of", "2031-07-31")
    assert code == 0, err
    assert "không đổi" in cli(capsys, *base, "sync", "--provider", "csv", "--data-dir", data_dir, "--as-of", "2031-07-31")[1]
    code, out, err = cli(capsys, *base, "calculate", "--as-of", "2031-07-31")
    assert code == 0, err

    conn = connect(db)
    view = publish.build_view(conn, "e2e")
    check_view_schema(view)
    by_member = {p["member_id"]: p for p in view["picks"]}
    # ---- kiểm giá trị: P1 vào 02/07 giá 100 -> 115 = +15%; benchmark 1000 -> 1100 = +10%; vượt trội +5 điểm %
    p1 = by_member["M001"]
    assert p1["status"] == "VALID" and p1["entry_session"] == "2031-07-02" and p1["entry_price"] == 100 and p1["end_price"] == 115
    assert p1["stock_return"] == pytest.approx(0.15) and p1["benchmark_return"] == pytest.approx(0.10)
    assert p1["excess_pp"] == pytest.approx(5.0) and p1["relative_return"] == pytest.approx(1.15 / 1.10 - 1)
    assert p1["holding_sessions"] == N - 2
    # P2 / P3 có cửa sổ riêng (cùng benchmark nhưng tính từ phiên vào của chính nó)
    p2, p3 = by_member["M002"], by_member["M003"]
    assert p2["entry_session"] == "2031-07-11" and p3["entry_session"] == "2031-07-16"
    assert Decimal(str(p2["stock_return"])).quantize(Decimal("0.0001")) == expected_return(series_xbb(), "2031-07-11").quantize(Decimal("0.0001"))
    assert Decimal(str(p3["stock_return"])).quantize(Decimal("0.0001")) == expected_return(series_xaa(), "2031-07-16").quantize(Decimal("0.0001"))
    assert p2["benchmark_return"] == pytest.approx(float(series_bench()[D("2031-07-31")] / series_bench()[D("2031-07-11")] - 1))
    assert (p1["rank"], p2["rank"], p3["rank"]) == (1, 2, 3)                      # +15% > +10% > +7.3%
    # XZZ không có dữ liệu giá: không bịa số
    p4 = by_member["M004"]
    assert p4["status"] in ("PENDING", "REVIEW_REQUIRED") and p4["stock_return"] is None and p4["rank"] is None and p4["official"] is False
    assert p4["flags"] or p4["unavailable"]
    mem = {m["member_id"]: m for m in view["members"]}
    assert mem["M001"]["rank"] == 1 and mem["M004"]["rank"] is None and mem["M004"]["status"] == "PROVISIONAL"
    assert view["competition"]["status"] == "PROVISIONAL" and view["run"]["is_official"] is False and view["snapshots"] == []
    assert "XZZ" in view["data_quality"]["coverage"]["missing"] and view["data_quality"]["coverage"]["requested"] == 3
    assert [b["d"] for b in view["benchmark_series"]][0] == "2031-07-02" and view["benchmark_series"][-1]["close"] == 1100
    assert len(view["series"][p1["pick_id"]]) == N - 1
    conn.close()

    # ---- publish: cuộc thi thật không ra site công khai nếu không có cờ
    out_dir = tmp_path / "pub"
    code, out, err = cli(capsys, *base, "publish", "--out", out_dir)
    assert code == 1 and "thật" in out
    code, out, err = cli(capsys, *base, "publish", "--out", out_dir, "--include-real")
    assert code == 0
    pub = json.loads((out_dir / "e2e" / "view.json").read_text(encoding="utf-8"))
    check_view_schema(pub)
    idx = json.loads((out_dir / "index.json").read_text(encoding="utf-8"))
    assert idx == {"schema": 1, "competitions": [{"id": "e2e", "name": "Cuộc thi E2E", "year": 2031, "status": "PROVISIONAL", "demo": False, "view": "e2e/view.json"}]}
    assert "(không đổi)" in cli(capsys, *base, "publish", "--out", out_dir, "--include-real")[1]          # idempotent

    # ---- inspect
    code, out, err = cli(capsys, *base, "inspect", "--pick", p1["pick_id"])
    assert code == 0 and "XAA" in out and "VALID" in out and "15.00%" in out
    code, out, err = cli(capsys, *base, "inspect", "--pick", p4["pick_id"])
    assert code == 0 and p4["status"] in out
    assert cli(capsys, *base, "inspect", "--pick", "PK-khong-co")[0] == 1

    # ---- finalize bị chặn vì pick XZZ chưa xử lý; sửa bằng audit rồi mới được
    code, out, err = cli(capsys, *base, "finalize")
    assert code == 1 and "UNRESOLVED_PICK" in err
    code, out, err = cli(capsys, *base, "finalize", "--check")
    assert code == 1 and p4["pick_id"] in out
    with pytest.raises(SystemExit):                                              # thiếu --reason -> argparse từ chối
        main([str(x) for x in (*base, "pick-status", p4["pick_id"], "--status", "WITHDRAWN")])
    capsys.readouterr()
    code, out, err = cli(capsys, *base, "pick-status", p4["pick_id"], "--status", "WITHDRAWN", "--reason", "Mã không có dữ liệu; BTC loại theo thể lệ")
    assert code == 0, err
    code, out, err = cli(capsys, *base, "finalize")
    assert code == 1 and "PICK_CHANGED_AFTER_RUN" in err                       # phải tính lại sau khi đổi trạng thái pick
    assert cli(capsys, *base, "calculate", "--as-of", "2031-07-31")[0] == 0
    code, out, err = cli(capsys, *base, "finalize", "--reason", "Chốt kết quả")
    assert code == 0 and "manifest_hash" in out, err

    conn = connect(db)
    snap = snapshots.current_snapshot(conn, "e2e")
    assert snap is not None and conn.execute("SELECT status FROM competitions").fetchone()[0] == "FINALIZED"
    official_view = publish.build_view(conn, "e2e")
    assert official_view["run"]["is_official"] is True and official_view["run"]["manifest_hash"] == snap["manifest_hash"]
    assert {p["member_id"]: p["status"] for p in official_view["picks"]}["M004"] == "WITHDRAWN"
    check_view_schema(official_view)
    conn.close()
    assert cli(capsys, *base, "verify")[0] == 0

    # ---- calculate lại sau finalize: snapshot đóng băng, view mặc định vẫn official
    assert cli(capsys, *base, "calculate", "--as-of", "2031-07-30")[0] == 0
    conn = connect(db)
    assert snapshots.current_snapshot(conn, "e2e")["id"] == snap["id"]
    again = publish.build_view(conn, "e2e")
    assert again["run"]["run_id"] == official_view["run"]["run_id"] and again["run"]["effective_as_of"] == "2031-07-31"
    conn.close()
    assert cli(capsys, *base, "finalize")[0] == 1                               # không finalize lần hai
    assert cli(capsys, *base, "import-commit", import_id)[0] == 0              # commit lại import cũ vẫn là no-op

    # ---- export và so khớp với view
    out_zip = tmp_path / "exp"
    code, out, err = cli(capsys, *base, "export", "--format", "zip", "--out", out_zip)
    assert code == 0, err
    z = zipfile.ZipFile(next(out_zip.glob("*.zip")))
    rows = list(csv.DictReader(io.StringIO(z.read("Leaderboard_Picks.csv").decode("utf-8-sig"))))
    ev = {r["pick_id"]: r for r in rows}
    for p in official_view["picks"]:
        r = ev[p["pick_id"]]
        assert r["status"] == p["status"] and (r["rank"] == "" if p["rank"] is None else int(r["rank"]) == p["rank"])
        if p["stock_return"] is not None:
            assert float(r["stock_return"]) == pytest.approx(p["stock_return"], abs=1e-12)
    assert ev[p1["pick_id"]]["stock_return"] == "0.15" or Decimal(ev[p1["pick_id"]]["stock_return"]) == Decimal("0.15")
    man = json.loads(z.read("MANIFEST.json"))
    assert man["is_official"] is True and man["manifest_hash"] == snap["manifest_hash"]
    meta = {r["key"]: r["value"] for r in csv.DictReader(io.StringIO(z.read("Calculation_Metadata.csv").decode("utf-8-sig")))}
    assert meta["run_id"] == official_view["run"]["run_id"] and meta["manifest_hash"] == snap["manifest_hash"]
    # audit có dấu vết đầy đủ
    code, out, err = cli(capsys, *base, "audit-log", "--limit", 200)
    assert code == 0 and "FINALIZE" in out and "IMPORT_CREATE" in out and "SET_STATUS" in out


def test_cli_errors_have_nonzero_exit(tmp_path, capsys):
    db = tmp_path / "e.db"
    code, out, err = cli(capsys, "--db", db, "calculate")
    assert code == 1 and "Chưa có cuộc thi" in err
    assert cli(capsys, "--db", db, "create-competition", "--name", "x", "--year", 2031, "--end-date", "2031-07-31", "--id", "a")[0] == 0
    assert cli(capsys, "--db", db, "create-competition", "--name", "y", "--year", 2031, "--end-date", "2031-07-31", "--id", "b")[0] == 0
    code, out, err = cli(capsys, "--db", db, "calculate")
    assert code == 1 and "nhiều cuộc thi" in err
    assert cli(capsys, "--db", db, "calculate", "--as-of", "2031-07-31")[0] == 1
    assert cli(capsys, "--db", db, "import-preview", tmp_path / "khong-co.csv", "-c", "a")[0] == 1
    assert cli(capsys, "--db", db, "rules-draft", "-c", "a", "--set", "ranking_metric=SAI")[0] == 1
    assert cli(capsys, "--db", db, "rules-approve", "-c", "a", "--version", 9, "--by", "x")[0] == 1


def test_sync_csv_idempotent_and_post_cutoff_not_used(tmp_path, data_dir, picks_file):
    conn = connect(tmp_path / "s.db")
    competition.create_competition(conn, name="S", year=2031, end_date="2031-07-31", start_date="2031-07-01", benchmark_id="TESTINDEX", competition_id="s")
    competition.approve_rules(conn, "s", competition.draft_rules(conn, "s", {}), "BTC")
    prev = imports.preview_import(conn, "s", picks_file)
    imports.commit_import(conn, prev["import_id"])
    prov = pipeline.make_provider("csv", data_dir=data_dir)
    r1 = pipeline.sync_competition(conn, "s", prov, as_of=D("2031-07-31"))
    r2 = pipeline.sync_competition(conn, "s", pipeline.make_provider("csv", data_dir=data_dir), as_of=D("2031-07-31"))
    assert r1["created"] is True and r2["created"] is False and r1["revision_id"] == r2["revision_id"]
    assert conn.execute("SELECT COUNT(*) FROM data_revisions").fetchone()[0] == 1
    # as-of sớm hơn: dữ liệu sau cutoff không vào DB
    r3 = pipeline.sync_competition(conn, "s", pipeline.make_provider("csv", data_dir=data_dir), as_of=D("2031-07-20"))
    assert r3["created"] is True
    last = conn.execute("SELECT MAX(session_date) FROM market_prices WHERE data_revision_id = ?", (r3["revision_id"],)).fetchone()[0]
    assert last == "2031-07-18"                                                      # 20/07 là Chủ nhật -> phiên cuối là thứ Sáu 18/07
    src = conn.execute("SELECT * FROM source_records WHERE data_revision_id = ?", (r1["revision_id"],)).fetchone()
    assert src["content_hash"] and src["methodology"]
    conn.close()


def test_demo_pipeline_deterministic_and_schema(tmp_path):
    out1, out2 = tmp_path / "o1", tmp_path / "o2"
    pipeline.run_demo(out1, tmp_path / "d1.db")
    pipeline.run_demo(out2, tmp_path / "d2.db")
    v1 = (out1 / "demo" / "view.json").read_bytes()
    assert v1 == (out2 / "demo" / "view.json").read_bytes() and (out1 / "index.json").read_bytes() == (out2 / "index.json").read_bytes()
    view = json.loads(v1)
    check_view_schema(view)
    assert view["demo"] is True and view["competition"]["status"] == "PROVISIONAL" and view["run"]["is_official"] is False
    assert view["competition"]["id"] == "demo" and view["summary"]["picks"] == 13 and len(view["rank_history"]) == 4
    statuses = {p["status"] for p in view["picks"]}
    assert {"VALID", "INELIGIBLE", "PENDING"} <= statuses                               # sample bao phủ các trạng thái
    idx = json.loads((out1 / "index.json").read_text(encoding="utf-8"))
    assert idx["competitions"][0]["id"] == "demo" and idx["competitions"][0]["demo"] is True and idx["competitions"][0]["view"] == "demo/view.json"
    # rank_history khớp với kết quả cuối
    last = view["rank_history"][-1]
    assert last["as_of"] == view["run"]["effective_as_of"] and last["picks"] == {p["pick_id"]: p["rank"] for p in view["picks"] if p["rank"] is not None}


def test_demo_final_snapshot_locked_and_idempotent(tmp_path):
    """Demo thứ hai được chốt: FINALIZED + official, vẫn demo:true; chạy lại cho cùng bytes."""
    import json
    from competition_engine.pipeline import run_demo
    out1, out2 = tmp_path / "a", tmp_path / "b"
    run_demo(out_dir=out1, db_path=tmp_path / "d1.db")
    run_demo(out_dir=out2, db_path=tmp_path / "d2.db")
    v = json.loads((out1 / "demo-final" / "view.json").read_text(encoding="utf-8"))
    assert v["demo"] is True and v["competition"]["status"] == "FINALIZED" and v["run"]["is_official"] is True
    assert v["run"]["snapshot_id"] and v["run"]["manifest_hash"]
    assert any(m["status"] == "OFFICIAL" for m in v["members"])
    assert not any(p["official"] for p in v["picks"] if p["status"] in ("PENDING", "REVIEW_REQUIRED", "INELIGIBLE"))
    assert (out1 / "demo-final" / "view.json").read_bytes() == (out2 / "demo-final" / "view.json").read_bytes()
    idx = json.loads((out1 / "index.json").read_text(encoding="utf-8"))
    assert {c["id"] for c in idx["competitions"]} == {"demo", "demo-final"}
