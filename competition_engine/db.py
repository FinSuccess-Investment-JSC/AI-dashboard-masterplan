"""SQLite lưu trữ cho cuộc thi chọn cổ phiếu (Agent B).

Nguyên tắc:
- Số tiền / lợi suất lưu dạng chuỗi decimal chính xác (TEXT), đọc lại bằng Decimal: không dùng float.
- Foreign keys luôn bật; không hard delete; raw import / revision dữ liệu / snapshot / audit là append-only
  (chặn bằng trigger ngay trong DB, không chỉ bằng quy ước).
- Migration đơn giản theo `PRAGMA user_version`.
"""
from __future__ import annotations

import hashlib
import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Iterable, Optional

SCHEMA_VERSION = 1
PACKAGE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = PACKAGE_DIR / "var" / "competition.db"
ENV_DB = "COMPETITION_DB"


class StoreError(Exception):
    """Lỗi nghiệp vụ lưu trữ (thông điệp tiếng Việt, hiển thị trực tiếp)."""


# ---------------------------------------------------------------- thời gian / id / hash
_FIXED_CLOCK: Optional[str] = None
_ID_SEED: Optional[str] = None
_ID_COUNTER = 0


def utc_now() -> str:
    """Timestamp UTC dạng ISO có hậu tố Z. Test có thể monkeypatch hàm này."""
    if _FIXED_CLOCK is not None:
        return _FIXED_CLOCK
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def new_id(prefix: str) -> str:
    global _ID_COUNTER
    if _ID_SEED is not None:
        _ID_COUNTER += 1
        return f"{prefix}{hashlib.sha256(f'{_ID_SEED}:{_ID_COUNTER}'.encode()).hexdigest()[:12]}"
    return f"{prefix}{uuid.uuid4().hex[:12]}"


@contextmanager
def deterministic(clock_iso: str, seed: str = "demo"):
    """Đồng hồ cố định + id xác định (dùng cho demo để data/competition/demo/*.json không đổi giữa các lần chạy)."""
    global _FIXED_CLOCK, _ID_SEED, _ID_COUNTER
    saved = (_FIXED_CLOCK, _ID_SEED, _ID_COUNTER)
    _FIXED_CLOCK, _ID_SEED, _ID_COUNTER = clock_iso, seed, 0
    try:
        yield
    finally:
        _FIXED_CLOCK, _ID_SEED, _ID_COUNTER = saved


def sha256_hex(data) -> str:
    if isinstance(data, str):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()


# ---------------------------------------------------------------- decimal / date <-> text
def d2s(value: Optional[Decimal]) -> Optional[str]:
    """Decimal -> chuỗi chính xác (giữ nguyên chữ số, không dạng khoa học)."""
    if value is None:
        return None
    if not isinstance(value, Decimal):
        value = Decimal(str(value))
    if not value.is_finite():
        raise StoreError(f"Không lưu được giá trị decimal không hữu hạn: {value}")
    return format(value, "f")


def s2d(text: Optional[str]) -> Optional[Decimal]:
    if text is None or text == "":
        return None
    try:
        return Decimal(text)
    except InvalidOperation as exc:  # pragma: no cover - DB bị sửa tay
        raise StoreError(f"Chuỗi decimal hỏng trong DB: {text!r}") from exc


def canon_dec(value: Optional[Decimal]) -> Optional[str]:
    """Dạng chuẩn hóa để băm (bỏ số 0 thừa: 1.50 và 1.5 cho cùng một chuỗi)."""
    if value is None:
        return None
    if not isinstance(value, Decimal):
        value = Decimal(str(value))
    if value == 0:
        return "0"
    return format(value.normalize(), "f")


def date2s(value: Optional[date]) -> Optional[str]:
    return value.isoformat() if value is not None else None


def s2date(text: Optional[str]) -> Optional[date]:
    if not text:
        return None
    return date.fromisoformat(text)


def canonical_json(obj: Any) -> str:
    """JSON chuẩn hóa để băm: khóa sắp xếp, Decimal -> chuỗi chuẩn, date -> ISO."""

    def default(o):
        if isinstance(o, Decimal):
            return canon_dec(o)
        if isinstance(o, (date, datetime)):
            return o.isoformat()
        if isinstance(o, (set, frozenset)):
            return sorted(o)
        raise TypeError(f"Không tuần tự hóa được {type(o).__name__}")

    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False, default=default)


def dumps(obj: Any) -> str:
    """JSON lưu DB (giữ nguyên chữ số Decimal dạng chuỗi)."""

    def default(o):
        if isinstance(o, Decimal):
            return d2s(o)
        if isinstance(o, (date, datetime)):
            return o.isoformat()
        if isinstance(o, (set, frozenset)):
            return sorted(o)
        raise TypeError(f"Không tuần tự hóa được {type(o).__name__}")

    return json.dumps(obj, sort_keys=True, ensure_ascii=False, default=default)


def loads(text: Optional[str], default: Any = None) -> Any:
    if text is None or text == "":
        return default
    return json.loads(text)


# ---------------------------------------------------------------- kết nối / transaction
def resolve_db_path(path: Optional[str | os.PathLike] = None) -> str:
    if path is not None:
        return str(path)
    env = os.environ.get(ENV_DB)
    if env:
        return env
    return str(DEFAULT_DB_PATH)


def connect(path: Optional[str | os.PathLike] = None, *, migrate_db: bool = True) -> sqlite3.Connection:
    target = resolve_db_path(path)
    if target != ":memory:":
        Path(target).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(target, isolation_level=None)  # tự quản transaction bằng SAVEPOINT
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA recursive_triggers = ON")  # để INSERT OR REPLACE cũng kích hoạt trigger chặn DELETE (append-only)
    if target != ":memory:":
        conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA busy_timeout = 5000")
    if migrate_db:
        migrate(conn)
    return conn


_sp_counter = 0


@contextmanager
def tx(conn: sqlite3.Connection):
    """Transaction lồng nhau an toàn (SAVEPOINT). Lỗi -> rollback phần trong khối."""
    global _sp_counter
    _sp_counter += 1
    name = f"sp_{_sp_counter}"
    conn.execute(f"SAVEPOINT {name}")
    try:
        yield conn
    except BaseException:
        conn.execute(f"ROLLBACK TO {name}")
        conn.execute(f"RELEASE {name}")
        raise
    else:
        conn.execute(f"RELEASE {name}")


# ---------------------------------------------------------------- schema
_APPEND_ONLY = [
    # (bảng, thông điệp)
    "audit_events", "source_records", "data_revisions", "market_prices", "benchmark_prices",
    "trading_sessions", "revision_securities", "corporate_actions", "official_snapshots",
    "pick_performance", "pick_daily_series", "member_performance", "pick_entry_resolutions",
    "pick_resolutions",
]
_NO_DELETE = ["competitions", "rule_versions", "members", "member_aliases", "securities",
              "security_identifiers", "picks", "imports", "import_rows", "calculation_runs"]


def _schema_sql() -> list[str]:
    stmts: list[str] = []
    stmts.append("""
    CREATE TABLE competitions(
        id TEXT PRIMARY KEY, name TEXT NOT NULL, year INTEGER NOT NULL,
        start_date TEXT, submission_deadline TEXT, end_date TEXT NOT NULL,
        timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
        benchmark_id TEXT NOT NULL DEFAULT 'VNINDEX',
        status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PROVISIONAL','REVIEW','FINALIZED')),
        active_rule_version_id TEXT, official_snapshot_id TEXT,
        demo INTEGER NOT NULL DEFAULT 0 CHECK(demo IN (0,1)),
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE rule_versions(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        version INTEGER NOT NULL, config_json TEXT NOT NULL, config_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','APPROVED','SUPERSEDED')),
        approved_by TEXT, approved_at TEXT, created_at TEXT NOT NULL,
        UNIQUE(competition_id, version))""")
    stmts.append("""
    CREATE TABLE members(
        id TEXT PRIMARY KEY, external_id TEXT UNIQUE, display_name TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE member_aliases(
        id TEXT PRIMARY KEY, alias_norm TEXT NOT NULL UNIQUE,
        member_id TEXT NOT NULL REFERENCES members(id), created_by TEXT, created_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE securities(
        id TEXT PRIMARY KEY, canonical_ticker TEXT NOT NULL, exchange TEXT, currency TEXT NOT NULL DEFAULT 'VND',
        status TEXT NOT NULL DEFAULT 'ACTIVE', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE security_identifiers(
        security_id TEXT NOT NULL REFERENCES securities(id), ticker TEXT NOT NULL, exchange TEXT,
        valid_from TEXT, valid_to TEXT, PRIMARY KEY(security_id, ticker))""")
    stmts.append("""
    CREATE TABLE imports(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        filename TEXT NOT NULL, file_hash TEXT NOT NULL, file_size INTEGER NOT NULL, raw_blob BLOB NOT NULL,
        status TEXT NOT NULL DEFAULT 'PREVIEW' CHECK(status IN ('PREVIEW','COMMITTED','REJECTED')),
        options_json TEXT NOT NULL DEFAULT '{}', summary_json TEXT NOT NULL DEFAULT '{}',
        imported_by TEXT, imported_at TEXT NOT NULL, committed_at TEXT,
        UNIQUE(competition_id, file_hash))""")
    stmts.append("""
    CREATE TABLE import_rows(
        id TEXT PRIMARY KEY, import_id TEXT NOT NULL REFERENCES imports(id), row_no INTEGER NOT NULL,
        raw_json TEXT NOT NULL, row_hash TEXT NOT NULL,
        normalized_json TEXT NOT NULL DEFAULT '{}', validation_json TEXT NOT NULL DEFAULT '[]',
        row_status TEXT NOT NULL CHECK(row_status IN ('OK','NEEDS_REVIEW','ERROR','DUPLICATE')),
        decision TEXT CHECK(decision IN ('APPROVED','REJECTED')), decision_reason TEXT,
        pick_id TEXT, UNIQUE(import_id, row_no))""")
    stmts.append("""
    CREATE TABLE picks(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        member_id TEXT NOT NULL REFERENCES members(id), security_id TEXT NOT NULL REFERENCES securities(id),
        ticker TEXT NOT NULL, exchange TEXT, external_pick_id TEXT, row_key TEXT NOT NULL,
        submission_date TEXT NOT NULL, submission_timestamp TEXT,
        official_entry_price TEXT, entry_price_source TEXT NOT NULL DEFAULT '', thesis TEXT NOT NULL DEFAULT '',
        admin_status TEXT CHECK(admin_status IN ('WITHDRAWN','DISQUALIFIED')), admin_reason TEXT NOT NULL DEFAULT '',
        source_row_id TEXT REFERENCES import_rows(id), created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(competition_id, row_key))""")
    stmts.append("CREATE UNIQUE INDEX ux_picks_external ON picks(competition_id, external_pick_id) WHERE external_pick_id IS NOT NULL")
    stmts.append("CREATE INDEX ix_picks_member ON picks(competition_id, member_id)")
    stmts.append("""
    CREATE TABLE pick_resolutions(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        pick_id TEXT NOT NULL REFERENCES picks(id), resolution_type TEXT NOT NULL,
        reason TEXT NOT NULL CHECK(length(trim(reason)) > 0), actor TEXT NOT NULL, created_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE data_revisions(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id), provider TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ACTIVE', revision_hash TEXT NOT NULL, created_at TEXT NOT NULL,
        window_start TEXT, window_end TEXT, last_session TEXT, benchmark_id TEXT,
        quality_json TEXT NOT NULL DEFAULT '{}', UNIQUE(competition_id, revision_hash))""")
    stmts.append("""
    CREATE TABLE source_records(
        id TEXT PRIMARY KEY, data_revision_id TEXT REFERENCES data_revisions(id), provider TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT '', source_uri TEXT NOT NULL DEFAULT '', retrieved_at TEXT,
        methodology TEXT NOT NULL DEFAULT '', content_hash TEXT NOT NULL DEFAULT '', coverage_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL)""")
    stmts.append("""
    CREATE TABLE trading_sessions(
        data_revision_id TEXT NOT NULL REFERENCES data_revisions(id), session_date TEXT NOT NULL,
        PRIMARY KEY(data_revision_id, session_date))""")
    stmts.append("""
    CREATE TABLE revision_securities(
        data_revision_id TEXT NOT NULL REFERENCES data_revisions(id), security_id TEXT NOT NULL REFERENCES securities(id),
        provider_security_id TEXT, ticker TEXT NOT NULL, exchange TEXT, actions_coverage TEXT NOT NULL DEFAULT 'UNKNOWN',
        suspended_json TEXT NOT NULL DEFAULT '[]', delisted_on TEXT, source_id TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(data_revision_id, security_id))""")
    stmts.append("""
    CREATE TABLE market_prices(
        security_id TEXT NOT NULL REFERENCES securities(id), session_date TEXT NOT NULL,
        data_revision_id TEXT NOT NULL REFERENCES data_revisions(id),
        open TEXT, close TEXT NOT NULL, adjusted_close TEXT, volume INTEGER, currency TEXT NOT NULL DEFAULT 'VND',
        price_basis TEXT NOT NULL DEFAULT 'RAW', source_id TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(security_id, session_date, data_revision_id))""")
    stmts.append("""
    CREATE TABLE benchmark_prices(
        benchmark_id TEXT NOT NULL, session_date TEXT NOT NULL, data_revision_id TEXT NOT NULL REFERENCES data_revisions(id),
        close TEXT NOT NULL, return_basis TEXT NOT NULL DEFAULT 'PRICE', source_id TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(benchmark_id, session_date, data_revision_id))""")
    stmts.append("""
    CREATE TABLE corporate_actions(
        id TEXT NOT NULL, data_revision_id TEXT NOT NULL REFERENCES data_revisions(id),
        security_id TEXT NOT NULL REFERENCES securities(id), action_type TEXT NOT NULL,
        effective_date TEXT NOT NULL, record_date TEXT, terms_json TEXT NOT NULL DEFAULT '{}',
        verified INTEGER NOT NULL DEFAULT 1, source_id TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(id, data_revision_id))""")
    stmts.append("""
    CREATE TABLE calculation_runs(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        rule_version_id TEXT NOT NULL REFERENCES rule_versions(id), data_revision_id TEXT REFERENCES data_revisions(id),
        requested_as_of TEXT NOT NULL, effective_as_of TEXT, price_session TEXT, end_session TEXT,
        engine_version TEXT, status TEXT NOT NULL DEFAULT 'RUNNING' CHECK(status IN ('QUEUED','RUNNING','SUCCEEDED','FAILED')),
        errors TEXT NOT NULL DEFAULT '', summary_json TEXT NOT NULL DEFAULT '{}', warnings_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL, finished_at TEXT)""")
    stmts.append("CREATE INDEX ix_runs_comp ON calculation_runs(competition_id, requested_as_of)")
    stmts.append("""
    CREATE TABLE pick_entry_resolutions(
        run_id TEXT NOT NULL REFERENCES calculation_runs(id), pick_id TEXT NOT NULL REFERENCES picks(id),
        entry_status TEXT NOT NULL, entry_session TEXT, entry_price TEXT, price_basis TEXT NOT NULL DEFAULT 'RAW',
        source_id TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(run_id, pick_id))""")
    stmts.append("""
    CREATE TABLE pick_performance(
        run_id TEXT NOT NULL REFERENCES calculation_runs(id), pick_id TEXT NOT NULL REFERENCES picks(id),
        member_id TEXT NOT NULL, member_name TEXT NOT NULL, ticker TEXT NOT NULL, exchange TEXT NOT NULL DEFAULT '',
        submission_date TEXT NOT NULL, status TEXT NOT NULL, entry_status TEXT NOT NULL,
        entry_session TEXT, entry_price TEXT, entry_price_source TEXT NOT NULL DEFAULT '', entry_reason TEXT NOT NULL DEFAULT '',
        valuation_session TEXT, price_session TEXT, end_price TEXT, holding_sessions INTEGER, holding_days INTEGER,
        stock_return TEXT, benchmark_return TEXT, excess_pp TEXT, relative_return TEXT,
        max_drawdown TEXT, volatility TEXT, metric_value TEXT, rank INTEGER, official INTEGER NOT NULL DEFAULT 0,
        flags_json TEXT NOT NULL DEFAULT '[]', unavailable_json TEXT NOT NULL DEFAULT '{}', ord INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(run_id, pick_id))""")
    stmts.append("""
    CREATE TABLE pick_daily_series(
        run_id TEXT NOT NULL REFERENCES calculation_runs(id), pick_id TEXT NOT NULL REFERENCES picks(id),
        session_date TEXT NOT NULL, holding_index INTEGER NOT NULL, stock_wealth TEXT NOT NULL, benchmark_wealth TEXT,
        raw_return TEXT NOT NULL, excess_pp TEXT, drawdown TEXT NOT NULL,
        PRIMARY KEY(run_id, pick_id, session_date))""")
    stmts.append("""
    CREATE TABLE member_performance(
        run_id TEXT NOT NULL REFERENCES calculation_runs(id), member_id TEXT NOT NULL, member_name TEXT NOT NULL,
        count_total INTEGER NOT NULL, count_valid INTEGER NOT NULL, count_pending INTEGER NOT NULL, count_excluded INTEGER NOT NULL,
        raw_mean TEXT, excess_mean_pp TEXT, win_rate_vs_benchmark TEXT, best_pick_id TEXT, worst_pick_id TEXT,
        mean_holding_sessions TEXT, metric_value TEXT, rank INTEGER, status TEXT NOT NULL, flags_json TEXT NOT NULL DEFAULT '[]',
        ord INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(run_id, member_id))""")
    stmts.append("""
    CREATE TABLE official_snapshots(
        id TEXT PRIMARY KEY, competition_id TEXT NOT NULL REFERENCES competitions(id),
        run_id TEXT NOT NULL REFERENCES calculation_runs(id), generated_at TEXT NOT NULL,
        finalized_by TEXT NOT NULL, approved_by TEXT, manifest_hash TEXT NOT NULL, manifest_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'FINALIZED' CHECK(status IN ('FINALIZED')),
        supersedes_id TEXT REFERENCES official_snapshots(id), reason TEXT NOT NULL DEFAULT '', diff_json TEXT NOT NULL DEFAULT '{}')""")
    stmts.append("""
    CREATE TABLE audit_events(
        id TEXT PRIMARY KEY, actor TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL,
        before_json TEXT, after_json TEXT, reason TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)""")
    stmts.append("CREATE INDEX ix_audit_entity ON audit_events(entity_type, entity_id)")

    # ---- append-only / không hard delete
    for t in _APPEND_ONLY:
        stmts.append(f"CREATE TRIGGER ao_upd_{t} BEFORE UPDATE ON {t} BEGIN SELECT RAISE(ABORT, 'Bảng {t} chỉ được ghi thêm (append-only)'); END")
        stmts.append(f"CREATE TRIGGER ao_del_{t} BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT, 'Bảng {t} chỉ được ghi thêm (append-only)'); END")
    for t in _NO_DELETE:
        stmts.append(f"CREATE TRIGGER nd_del_{t} BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT, 'Không xóa cứng dữ liệu bảng {t}'); END")
    stmts.append("CREATE TRIGGER ao_upd_imports_raw BEFORE UPDATE OF competition_id, filename, file_hash, file_size, raw_blob ON imports "
                 "BEGIN SELECT RAISE(ABORT, 'File import gốc bất biến'); END")
    stmts.append("CREATE TRIGGER ao_upd_import_rows_raw BEFORE UPDATE OF import_id, row_no, raw_json, row_hash ON import_rows "
                 "BEGIN SELECT RAISE(ABORT, 'Dòng import gốc bất biến'); END")
    stmts.append("CREATE TRIGGER ao_upd_runs_done BEFORE UPDATE ON calculation_runs WHEN OLD.status IN ('SUCCEEDED','FAILED') "
                 "BEGIN SELECT RAISE(ABORT, 'Calculation run đã kết thúc, bất biến'); END")
    stmts.append("CREATE TRIGGER ao_upd_rules_approved BEFORE UPDATE OF config_json, config_hash, competition_id, version ON rule_versions "
                 "WHEN OLD.status <> 'DRAFT' BEGIN SELECT RAISE(ABORT, 'Rule version đã duyệt bất biến'); END")
    stmts.append("CREATE TRIGGER fz_upd_picks_final BEFORE UPDATE ON picks "
                 "WHEN (SELECT status FROM competitions WHERE id = OLD.competition_id) = 'FINALIZED' "
                 "BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã FINALIZED: dùng lệnh correct để sửa'); END")
    stmts.append("CREATE TRIGGER fz_ins_picks_final BEFORE INSERT ON picks "
                 "WHEN (SELECT status FROM competitions WHERE id = NEW.competition_id) = 'FINALIZED' "
                 "BEGIN SELECT RAISE(ABORT, 'Cuộc thi đã FINALIZED: không thêm pick'); END")
    return stmts


MIGRATIONS = {1: _schema_sql}


def schema_version(conn: sqlite3.Connection) -> int:
    return conn.execute("PRAGMA user_version").fetchone()[0]


def migrate(conn: sqlite3.Connection) -> int:
    current = schema_version(conn)
    if current > SCHEMA_VERSION:
        raise StoreError(f"DB có schema v{current} mới hơn code (v{SCHEMA_VERSION}).")
    for version in range(current + 1, SCHEMA_VERSION + 1):
        with tx(conn):
            for stmt in MIGRATIONS[version]():
                conn.execute(stmt)
            conn.execute(f"PRAGMA user_version = {version}")
    return schema_version(conn)


# ---------------------------------------------------------------- tiện ích truy vấn
def one(conn: sqlite3.Connection, sql: str, params: Iterable = ()) -> Optional[sqlite3.Row]:
    return conn.execute(sql, tuple(params)).fetchone()


def all_rows(conn: sqlite3.Connection, sql: str, params: Iterable = ()) -> list[sqlite3.Row]:
    return conn.execute(sql, tuple(params)).fetchall()


def get_competition(conn: sqlite3.Connection, competition_id: str) -> sqlite3.Row:
    row = one(conn, "SELECT * FROM competitions WHERE id = ?", (competition_id,))
    if row is None:
        raise StoreError(f"Không có cuộc thi '{competition_id}'.")
    return row


def resolve_competition_id(conn: sqlite3.Connection, competition_id: Optional[str]) -> str:
    if competition_id:
        get_competition(conn, competition_id)
        return competition_id
    rows = all_rows(conn, "SELECT id FROM competitions ORDER BY created_at, rowid")
    if len(rows) == 1:
        return rows[0]["id"]
    if not rows:
        raise StoreError("Chưa có cuộc thi nào: chạy `create-competition` trước.")
    raise StoreError("Có nhiều cuộc thi, chỉ định --competition: " + ", ".join(r["id"] for r in rows))


# ---------------------------------------------------------------- chuẩn hóa chuỗi / thực thể dùng chung
import re as _re
import unicodedata as _ud

_TICKER_RE = _re.compile(r"^[A-Z0-9]{2,10}$")
EXCHANGE_ALIASES = {"HOSE": "HOSE", "HSX": "HOSE", "HOSE.": "HOSE", "HNX": "HNX", "UPCOM": "UPCOM", "UPCOM.": "UPCOM"}


def norm_ticker(raw: Any) -> str:
    return _re.sub(r"\s+", "", str(raw or "")).upper()


def is_valid_ticker(ticker: str) -> bool:
    return bool(_TICKER_RE.match(ticker or ""))


def norm_exchange(raw: Any) -> Optional[str]:
    """None nếu rỗng; ValueError nếu không nhận ra."""
    text = _re.sub(r"\s+", "", str(raw or "")).upper()
    if not text:
        return None
    if text in EXCHANGE_ALIASES:
        return EXCHANGE_ALIASES[text]
    raise ValueError(text)


def norm_name(raw: Any) -> str:
    """Khóa so khớp tên: bỏ khoảng trắng thừa, không phân biệt hoa thường/dấu (chỉ dùng để dò alias, KHÔNG để gộp)."""
    text = _re.sub(r"\s+", " ", str(raw or "")).strip().casefold()
    text = _ud.normalize("NFKD", text.replace("đ", "d"))
    return "".join(c for c in text if not _ud.combining(c))


def slug(text: str) -> str:
    base = _re.sub(r"[^a-z0-9]+", "-", norm_name(text)).strip("-")
    return base or "x"


def ensure_security(conn: sqlite3.Connection, ticker: str, exchange: Optional[str] = None) -> str:
    """security_id bền vững = ticker chuẩn hóa (MVP); bảng security_identifiers giữ lịch sử mã."""
    ticker = norm_ticker(ticker)
    row = one(conn, "SELECT id, exchange FROM securities WHERE id = ?", (ticker,))
    now = utc_now()
    if row is None:
        conn.execute("INSERT INTO securities(id, canonical_ticker, exchange, created_at, updated_at) VALUES(?,?,?,?,?)",
                     (ticker, ticker, exchange, now, now))
        conn.execute("INSERT INTO security_identifiers(security_id, ticker, exchange) VALUES(?,?,?)", (ticker, ticker, exchange))
    elif exchange and not row["exchange"]:
        conn.execute("UPDATE securities SET exchange=?, updated_at=? WHERE id=?", (exchange, now, ticker))
        conn.execute("UPDATE security_identifiers SET exchange=? WHERE security_id=? AND ticker=?", (exchange, ticker, ticker))
    return ticker


# ---------------------------------------------------------------- JSON có thẻ kiểu (giữ Decimal/date chính xác khi lưu rồi đọc lại)
def dumps_tagged(obj: Any) -> str:
    def default(o):
        if isinstance(o, Decimal):
            return {"$dec": d2s(o)}
        if isinstance(o, datetime):
            return {"$dt": o.isoformat()}
        if isinstance(o, date):
            return {"$date": o.isoformat()}
        if isinstance(o, (set, frozenset)):
            return sorted(o)
        raise TypeError(f"Không tuần tự hóa được {type(o).__name__}")

    return json.dumps(obj, sort_keys=True, ensure_ascii=False, default=default)


def _tag_hook(d: dict):
    if len(d) == 1:
        if "$dec" in d:
            return Decimal(d["$dec"])
        if "$date" in d:
            return date.fromisoformat(d["$date"])
        if "$dt" in d:
            return datetime.fromisoformat(d["$dt"])
    return d


def loads_tagged(text: Optional[str], default: Any = None) -> Any:
    if text is None or text == "":
        return default
    return json.loads(text, object_hook=_tag_hook)
