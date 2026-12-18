"""Lưu trữ SQLite: migration, foreign keys, append-only, round-trip Decimal, transaction."""
import sqlite3
from decimal import Decimal, getcontext

import pytest

from competition_engine import db
from competition_engine.db import StoreError, canon_dec, connect, d2s, dumps_tagged, loads_tagged, s2d
from competition_engine.tests._store_helpers import make_competition, new_db


def test_migration_version_and_idempotent(tmp_path):
    conn = new_db(tmp_path)
    assert db.schema_version(conn) == db.SCHEMA_VERSION == 1
    conn.close()
    conn2 = connect(tmp_path / "t.db")           # mở lại: không migrate lại, không lỗi
    assert db.schema_version(conn2) == 1
    tables = {r[0] for r in conn2.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    for t in ("competitions", "rule_versions", "members", "securities", "picks", "imports", "import_rows", "pick_entry_resolutions",
              "source_records", "data_revisions", "market_prices", "benchmark_prices", "corporate_actions", "calculation_runs",
              "pick_performance", "pick_daily_series", "member_performance", "official_snapshots", "audit_events"):
        assert t in tables, t


def test_future_schema_rejected(tmp_path):
    conn = new_db(tmp_path)
    conn.execute("PRAGMA user_version = 99")
    conn.close()
    with pytest.raises(StoreError, match="mới hơn"):
        connect(tmp_path / "t.db")


def test_foreign_keys_enforced(tmp_path):
    conn = new_db(tmp_path)
    assert conn.execute("PRAGMA foreign_keys").fetchone()[0] == 1
    make_competition(conn)
    with pytest.raises(sqlite3.IntegrityError):
        conn.execute("INSERT INTO picks(id, competition_id, member_id, security_id, ticker, row_key, submission_date, created_at, updated_at) "
                     "VALUES('p','c1','NOPE','NOPE','XAA','k','2031-07-01','t','t')")
    with pytest.raises(sqlite3.IntegrityError):
        conn.execute("INSERT INTO rule_versions(id, competition_id, version, config_json, config_hash, created_at) VALUES('x','khong-co',1,'{}','h','t')")


@pytest.mark.parametrize("text", [
    "0", "0.1", "-0.1", "100", "0.1500", "1E-30", "123456789012345678901234567890.123456789012345678901234567890",
    "-99999999999999999999.99999999999999999999", "0.30000000000000004", "1234.5678", "50000", "0.0000001",
])
def test_decimal_roundtrip_exact(tmp_path, text):
    conn = new_db(tmp_path)
    make_competition(conn)
    value = Decimal(text)
    conn.execute("INSERT INTO members(id, display_name, created_at, updated_at) VALUES('m','n','t','t')")
    conn.execute("INSERT INTO securities(id, canonical_ticker, created_at, updated_at) VALUES('S','S','t','t')")
    conn.execute("INSERT INTO data_revisions(id, competition_id, provider, revision_hash, created_at) VALUES('r','c1','t','h','t')")
    conn.execute("INSERT INTO market_prices(security_id, session_date, data_revision_id, close) VALUES('S','2031-07-01','r',?)", (d2s(value),))
    back = s2d(conn.execute("SELECT close FROM market_prices").fetchone()[0])
    assert back == value
    assert str(back) == str(Decimal(text)) or format(back, "f") == format(value, "f")   # giữ nguyên chữ số, kể cả số 0 thừa


def test_decimal_no_float_drift():
    assert d2s(Decimal("0.1") + Decimal("0.2")) == "0.3"
    assert float("0.1") + float("0.2") != 0.3                    # nhắc: float sai, Decimal-text thì đúng
    assert d2s(Decimal("1E+2")) == "100"
    assert canon_dec(Decimal("1.500")) == canon_dec(Decimal("1.5")) == "1.5"
    assert canon_dec(Decimal("-0")) == "0"
    with pytest.raises(StoreError):
        d2s(Decimal("NaN"))
    prec = getcontext().prec
    big = Decimal("1." + "3" * (prec + 10))                         # dài hơn precision ngữ cảnh vẫn giữ nguyên
    assert s2d(d2s(big)) == big


def test_tagged_json_roundtrip():
    obj = {"a": Decimal("1.2300"), "b": [Decimal("5")], "c": "x", "d": None}
    back = loads_tagged(dumps_tagged(obj))
    assert back["a"] == Decimal("1.2300") and str(back["a"]) == "1.2300" and back["b"] == [Decimal("5")]


@pytest.mark.parametrize("sql", [
    "UPDATE audit_events SET reason='x'", "DELETE FROM audit_events",
])
def test_audit_append_only(tmp_path, sql):
    conn = new_db(tmp_path)
    make_competition(conn)
    assert conn.execute("SELECT COUNT(*) FROM audit_events").fetchone()[0] > 0
    with pytest.raises(sqlite3.DatabaseError, match="append-only"):
        conn.execute(sql)


def test_no_hard_delete_and_raw_immutable(tmp_path):
    conn = new_db(tmp_path)
    make_competition(conn)
    for table in ("competitions", "rule_versions"):
        with pytest.raises(sqlite3.DatabaseError, match="Không xóa cứng"):
            conn.execute(f"DELETE FROM {table}")
    conn.execute("INSERT INTO imports(id, competition_id, filename, file_hash, file_size, raw_blob, imported_at) VALUES('i','c1','f.csv','h',1,x'00','t')")
    conn.execute("INSERT INTO import_rows(id, import_id, row_no, raw_json, row_hash, row_status) VALUES('r','i',2,'{}','h','OK')")
    with pytest.raises(sqlite3.DatabaseError, match="bất biến"):
        conn.execute("UPDATE import_rows SET raw_json='{\"x\":1}' WHERE id='r'")
    with pytest.raises(sqlite3.DatabaseError, match="bất biến"):
        conn.execute("UPDATE imports SET raw_blob = x'01' WHERE id='i'")
    with pytest.raises(sqlite3.DatabaseError, match="Không xóa cứng"):
        conn.execute("DELETE FROM import_rows")
    conn.execute("UPDATE import_rows SET decision='REJECTED', decision_reason='x' WHERE id='r'")   # quyết định review thì được


def test_market_data_revision_immutable(tmp_path):
    conn = new_db(tmp_path)
    make_competition(conn)
    conn.execute("INSERT INTO data_revisions(id, competition_id, provider, revision_hash, created_at) VALUES('r','c1','t','h','t')")
    with pytest.raises(sqlite3.DatabaseError, match="append-only"):
        conn.execute("UPDATE data_revisions SET provider='x'")
    with pytest.raises(sqlite3.DatabaseError, match="append-only"):
        conn.execute("DELETE FROM data_revisions")


def test_rule_version_config_frozen_after_approval(tmp_path):
    conn = new_db(tmp_path)
    make_competition(conn)
    with pytest.raises(sqlite3.DatabaseError, match="bất biến"):
        conn.execute("UPDATE rule_versions SET config_json = '{}' WHERE competition_id='c1'")


def test_tx_rollback_nested(tmp_path):
    conn = new_db(tmp_path)
    make_competition(conn)
    n = conn.execute("SELECT COUNT(*) FROM members").fetchone()[0]
    with pytest.raises(RuntimeError):
        with db.tx(conn):
            conn.execute("INSERT INTO members(id, display_name, created_at, updated_at) VALUES('m1','a','t','t')")
            with db.tx(conn):
                conn.execute("INSERT INTO members(id, display_name, created_at, updated_at) VALUES('m2','b','t','t')")
            raise RuntimeError("lỗi giữa chừng")
    assert conn.execute("SELECT COUNT(*) FROM members").fetchone()[0] == n


def test_competition_create_idempotent_and_requires_year(tmp_path):
    conn = new_db(tmp_path)
    make_competition(conn)
    from competition_engine import competition
    assert competition.create_competition(conn, name="Cuộc thi thử nghiệm", year=2031, end_date="2031-07-31", start_date="2031-07-01",
                                          benchmark_id="TESTINDEX", competition_id="c1") == "c1"
    with pytest.raises(StoreError, match="khác"):
        competition.create_competition(conn, name="Tên khác", year=2031, end_date="2031-07-31", competition_id="c1")
    with pytest.raises(StoreError, match="Năm"):
        competition.create_competition(conn, name="x", year=None, end_date="2031-07-31")
    with pytest.raises(StoreError, match="YYYY-MM-DD"):
        competition.create_competition(conn, name="x", year=2031, end_date="31/07/2031")


def test_deterministic_clock_and_ids():
    with db.deterministic("2030-01-01T00:00:00Z", "s"):
        a = (db.utc_now(), db.new_id("X-"), db.new_id("X-"))
    with db.deterministic("2030-01-01T00:00:00Z", "s"):
        b = (db.utc_now(), db.new_id("X-"), db.new_id("X-"))
    assert a == b and a[1] != a[2]
    assert db.utc_now() != "2030-01-01T00:00:00Z"
