"""CSV provider: đọc giá / benchmark / corporate action / lịch từ file CSV (sample/*.csv hoặc thư mục của người dùng).

Cột `market`: security (mã), session (YYYY-MM-DD), open, close, adjusted_close, volume; tùy chọn exchange, status (TRADED|SUSPENDED).
  close = giá đóng cửa RAW (VND/cổ phiếu). Nếu file ghi nghìn đồng, truyền price_multiplier=1000.
  Dòng status=SUSPENDED = phiên thị trường nhưng mã tạm ngừng; KHÔNG có dòng = nguồn thiếu (bị báo MISSING_SESSION, không điền).
Cột `benchmark`: benchmark_id, session, close, basis (PRICE|TOTAL_RETURN).
Cột `corporate_actions`: action_id, ticker, action_type, ex_date, record_date, cash_per_share, share_multiplier, terms_json, verified, source_id.
Cột `calendar`: session_date, is_trading, note.
Cột `picks`: như spec §2 (member_id, member_name, ticker, exchange, submission_date, ..., external_pick_id), chấp nhận tiêu đề tiếng Việt.

security_id = mã viết hoa (MVP, chưa có định danh bền vững khi đổi mã; xem docs/DATA_DICTIONARY.md).
"""
from __future__ import annotations

import csv
import json
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Callable, Iterable, Optional

from competition_engine.domain import (
    ActionType, BenchmarkBasis, BenchmarkSeries, CorporateAction, PickInput, SecurityData, TradingCalendar,
)
from .calendar import calendar_from_prices, read_calendar_file
from .contracts import ProviderError, QualityIssue, sha256_bytes
from .validation import RawBar, build_bars

_ALIASES = {
    "security": ("security", "ticker", "ma", "mã", "mã cp", "ma cp", "security_id", "symbol", "code"),
    "session": ("session", "date", "ngay", "ngày", "session_date", "tradingdate"),
    "close": ("close", "gia dong cua", "giá đóng cửa"),
    "adjusted_close": ("adjusted_close", "adj_close", "adclose"),
    "ticker": ("ticker", "ma", "mã", "mã cp", "ma cp", "security", "symbol", "code"),
    "member_name": ("member_name", "thành viên", "thanh vien", "member"),
    "submission_date": ("submission_date", "ngày chọn", "ngay chon", "ngay_chon"),
    "official_entry_price": ("official_entry_price", "giá chọn", "gia chon", "entry_price"),
    "thesis": ("thesis", "ghi chú", "ghi chu", "note"),
}


def _norm_header(h: str) -> str:
    return (h or "").strip().lower().lstrip("﻿")


def _rows(path: Path) -> list[dict]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return [{_norm_header(k): (v.strip() if isinstance(v, str) else v) for k, v in row.items() if k is not None} for row in reader]


def _pick(row: dict, key: str) -> str:
    for name in _ALIASES.get(key, (key,)):
        v = row.get(_norm_header(name))
        if v not in (None, ""):
            return v
    return ""


def parse_date(s: str) -> date:
    """Chấp nhận YYYY-MM-DD hoặc dd/mm/yyyy (4 chữ số năm). Còn lại -> ValueError (không đoán định dạng mơ hồ)."""
    s = (s or "").strip()
    if len(s) == 10 and s[4] == "-" and s[7] == "-":
        return date.fromisoformat(s)
    if len(s) == 10 and s[2] == "/" and s[5] == "/":
        return date(int(s[6:]), int(s[3:5]), int(s[:2]))
    raise ValueError(f"ngày không hợp lệ hoặc mơ hồ: {s!r} (dùng YYYY-MM-DD hoặc dd/mm/yyyy)")


def parse_decimal(s: str) -> Optional[Decimal]:
    s = (s or "").strip()
    if s == "":
        return None
    try:
        v = Decimal(s)
    except InvalidOperation:
        raise ValueError(f"số không hợp lệ: {s!r}") from None
    if not v.is_finite():
        raise ValueError(f"số không hữu hạn: {s!r}")
    return v


def _truthy(s: str) -> bool:
    return (s or "").strip().lower() in ("1", "true", "yes", "y", "t", "có", "co")


class CsvProvider:
    """Provider đọc CSV. Đọc file một lần khi dùng lần đầu; mọi lỗi dòng được ghi vào `self.issues` (không ném lỗi, trừ thiếu file bắt buộc)."""

    name = "csv"

    def __init__(
        self,
        market: Path | str,
        benchmark: Optional[Path | str] = None,
        corporate_actions: Optional[Path | str] = None,
        calendar: Optional[Path | str] = None,
        *,
        price_multiplier: Decimal | int = 1,
        actions_coverage: Optional[str] = None,
        demo: bool = False,
        source_label: Optional[str] = None,
        clock: Optional[Callable[[], datetime]] = None,
    ):
        self.market_path = Path(market)
        self.benchmark_path = Path(benchmark) if benchmark else None
        self.actions_path = Path(corporate_actions) if corporate_actions else None
        self.calendar_path = Path(calendar) if calendar else None
        self.price_multiplier = Decimal(price_multiplier)
        self.demo = demo
        # Có file sổ sự kiện => người cấp file cam kết đã đủ; không có => UNKNOWN. Ghi đè bằng tham số.
        self.actions_coverage = actions_coverage or ("COMPLETE" if self.actions_path else "UNKNOWN")
        self.source_label = source_label or ("DEMO (dữ liệu tổng hợp)" if demo else "CSV người dùng")
        self._clock = clock or (lambda: datetime.now(timezone.utc))
        self.issues: list[QualityIssue] = []
        self._loaded = False
        self._securities: dict[str, SecurityData] = {}
        self._bench: dict[str, BenchmarkSeries] = {}
        self._actions: dict[str, list[CorporateAction]] = {}
        self._content_hash = ""
        self._retrieved_at = ""

    # ---- dựng nhanh từ thư mục -------------------------------------------------
    @classmethod
    def from_directory(cls, directory: Path | str, suffix: str = "", **kw) -> "CsvProvider":
        d = Path(directory)

        def find(stem: str, required: bool = False) -> Optional[Path]:
            for name in (f"{stem}{suffix}.csv", f"{stem}.csv"):
                if (d / name).is_file():
                    return d / name
            if required:
                raise ProviderError(f"Không thấy file {stem}{suffix}.csv trong {d}.")
            return None

        return cls(find("market", True), find("benchmark"), find("corporate_actions"), find("calendar"), **kw)

    @classmethod
    def demo_provider(cls, **kw) -> "CsvProvider":
        return cls.from_directory(Path(__file__).resolve().parent.parent / "sample", suffix="_demo", demo=True, **kw)

    # ---- nạp -----------------------------------------------------------------------
    def _load(self) -> None:
        if self._loaded:
            return
        self._loaded = True
        files = [p for p in (self.market_path, self.benchmark_path, self.actions_path, self.calendar_path) if p]
        for p in files:
            if not p.is_file():
                raise ProviderError(f"Không đọc được file dữ liệu: {p.name}.")
        self._content_hash = sha256_bytes(*[p.name.encode() + b"\0" + p.read_bytes() for p in sorted(files, key=lambda x: x.name)])
        self._retrieved_at = self._clock().astimezone(timezone.utc).isoformat(timespec="seconds")
        self._load_actions()
        self._load_market()
        self._load_benchmark()

    def _load_market(self) -> None:
        by_tk: dict[str, list[RawBar]] = {}
        exch: dict[str, str] = {}
        for i, row in enumerate(_rows(self.market_path), start=2):
            where = f"{self.market_path.name}:{i}"
            tk = _pick(row, "security").upper()
            try:
                if not tk:
                    raise ValueError("thiếu mã")
                session = parse_date(_pick(row, "session"))
                mult = self.price_multiplier
                close, op, adj = (parse_decimal(_pick(row, k)) for k in ("close", "open", "adjusted_close"))
                close, op, adj = (None if v is None else v * mult for v in (close, op, adj))
                vol_s = _pick(row, "volume")
                vol = int(Decimal(vol_s)) if vol_s else None
            except (ValueError, InvalidOperation) as e:
                self.issues.append(QualityIssue("error", "UNPARSEABLE_ROW", f"Dòng giá lỗi ({where}): {e}; loại dòng.", tk or where))
                continue
            status = (row.get("status") or "TRADED").upper()
            if status not in ("TRADED", "SUSPENDED"):
                self.issues.append(QualityIssue("warning", "UNKNOWN_STATUS", f"status {status!r} lạ ({where}); coi là TRADED.", tk))
                status = "TRADED"
            ex = (row.get("exchange") or "").upper()
            if ex:
                if exch.setdefault(tk, ex) != ex:
                    self.issues.append(QualityIssue("warning", "EXCHANGE_CONFLICT", f"{tk} có hai sàn khác nhau trong file ({exch[tk]} / {ex}); giữ {exch[tk]}.", tk))
            by_tk.setdefault(tk, []).append(RawBar(tk, session, close, op, adj, vol, status, where))
        for tk, raw in by_tk.items():
            bars, susp, issues = build_bars(tk, raw)
            self.issues.extend(issues)
            self._securities[tk] = SecurityData(
                security_id=tk, ticker=tk, exchange=exch.get(tk, ""), bars=bars, actions=list(self._actions.get(tk, [])),
                actions_coverage=self.actions_coverage, suspended_sessions=susp,
                delisted_on=next((a.ex_date for a in self._actions.get(tk, []) if a.action_type == ActionType.DELISTING), None),
                source_id=f"csv:{self.market_path.name}",
            )

    def _load_benchmark(self) -> None:
        if not self.benchmark_path:
            return
        grouped: dict[str, dict[date, Decimal]] = {}
        basis: dict[str, BenchmarkBasis] = {}
        for i, row in enumerate(_rows(self.benchmark_path), start=2):
            where = f"{self.benchmark_path.name}:{i}"
            bid = (row.get("benchmark_id") or "").strip().upper()
            try:
                if not bid:
                    raise ValueError("thiếu benchmark_id")
                d = parse_date(_pick(row, "session"))
                v = parse_decimal(_pick(row, "close"))
                if v is None:
                    raise ValueError("thiếu close")
            except ValueError as e:
                self.issues.append(QualityIssue("error", "UNPARSEABLE_BENCHMARK_ROW", f"Dòng benchmark lỗi ({where}): {e}; loại dòng.", bid or where))
                continue
            if v <= 0:
                self.issues.append(QualityIssue("error", "INVALID_BENCHMARK_CLOSE", f"Benchmark {bid} ngày {d} có close<=0 ({where}); loại dòng.", bid))
                continue
            g = grouped.setdefault(bid, {})
            if d in g:
                kind = "DUPLICATE_ROW" if g[d] == v else "DUPLICATE_DATE"
                self.issues.append(QualityIssue("warning" if g[d] == v else "error", kind, f"Benchmark {bid} trùng ngày {d} ({where}); giữ dòng đầu.", bid))
                continue
            g[d] = v
            b = (row.get("basis") or "PRICE").upper()
            basis.setdefault(bid, BenchmarkBasis.TOTAL_RETURN if b == "TOTAL_RETURN" else BenchmarkBasis.PRICE)
        for bid, closes in grouped.items():
            self._bench[bid] = BenchmarkSeries(bid, basis[bid], closes, source_id=f"csv:{self.benchmark_path.name}")

    def _load_actions(self) -> None:
        if not self.actions_path:
            return
        for i, row in enumerate(_rows(self.actions_path), start=2):
            where = f"{self.actions_path.name}:{i}"
            tk = _pick(row, "ticker").upper()
            try:
                at = ActionType((row.get("action_type") or "").upper())
                ex = parse_date(row.get("ex_date", ""))
                rec = parse_date(row["record_date"]) if row.get("record_date") else None
                terms: dict = {}
                if row.get("terms_json"):
                    terms.update(json.loads(row["terms_json"]))
                cash, mult = parse_decimal(row.get("cash_per_share", "")), parse_decimal(row.get("share_multiplier", ""))
                if cash is not None:
                    terms["cash_per_share"] = cash * self.price_multiplier
                if mult is not None:
                    terms["share_multiplier"] = mult
                if at == ActionType.CASH_DIVIDEND and cash is None:
                    raise ValueError("CASH_DIVIDEND thiếu cash_per_share")
                if at in (ActionType.STOCK_SPLIT, ActionType.BONUS_SHARES, ActionType.STOCK_DIVIDEND) and (mult is None or mult <= 0):
                    raise ValueError(f"{at.value} thiếu share_multiplier>0")
                if not tk:
                    raise ValueError("thiếu ticker")
            except (ValueError, KeyError, json.JSONDecodeError) as e:
                self.issues.append(QualityIssue("error", "UNPARSEABLE_ACTION_ROW", f"Dòng corporate action lỗi ({where}): {e}; loại dòng.", tk or where))
                continue
            self._actions.setdefault(tk, []).append(CorporateAction(
                action_id=(row.get("action_id") or f"{tk}-{at.value}-{ex}"), security_id=tk, action_type=at, ex_date=ex, record_date=rec,
                terms=terms, verified=_truthy(row.get("verified", "true")), source_id=row.get("source_id") or f"csv:{self.actions_path.name}"))

    # ---- MarketDataProvider --------------------------------------------------------
    def get_calendar(self, start: date, end: date) -> TradingCalendar:
        self._load()
        if self.calendar_path:
            sessions, _ = read_calendar_file(self.calendar_path)
        else:
            sessions = list(calendar_from_prices(self._bench.get(next(iter(self._bench), "")), self._securities).sessions)
            self.issues.append(QualityIssue("info", "CALENDAR_INFERRED", "Không có file lịch: lịch suy ra từ ngày có giá benchmark/đa số mã.", "calendar"))
        return TradingCalendar(d for d in sessions if start <= d <= end)

    def get_securities(self, tickers: Iterable[str], start: date, end: date) -> dict[str, SecurityData]:
        self._load()
        out: dict[str, SecurityData] = {}
        for t in tickers:
            tk = t.strip().upper()
            sec = self._securities.get(tk)
            if sec is None:
                continue
            out[tk] = SecurityData(
                security_id=sec.security_id, ticker=sec.ticker, exchange=sec.exchange,
                bars={d: b for d, b in sec.bars.items() if start <= d <= end},
                actions=[a for a in sec.actions if start <= a.ex_date <= end],
                actions_coverage=sec.actions_coverage,
                suspended_sessions=frozenset(d for d in sec.suspended_sessions if start <= d <= end),
                delisted_on=sec.delisted_on if sec.delisted_on and sec.delisted_on <= end else None,
                source_id=sec.source_id)
        return out

    def get_benchmark(self, benchmark_id: str, start: date, end: date) -> BenchmarkSeries:
        self._load()
        bid = benchmark_id.strip().upper()
        src = self._bench.get(bid)
        if src is None:
            self.issues.append(QualityIssue("error", "BENCHMARK_MISSING", f"Không có benchmark {bid} trong file.", bid))
            return BenchmarkSeries(bid, BenchmarkBasis.PRICE, {}, source_id="csv:missing")
        return BenchmarkSeries(bid, src.basis, {d: v for d, v in src.closes.items() if start <= d <= end}, src.source_id)

    def metadata(self) -> dict:
        self._load()
        return {
            "provider": self.name,
            "source": self.source_label,
            "demo": self.demo,
            "methodology": "CSV do dự án/người dùng cung cấp. close = giá đóng cửa RAW (VND/cp); adjusted_close của nguồn chỉ để đối chiếu; "
                           "không forward-fill; phiên thiếu dòng = thiếu dữ liệu, status=SUSPENDED = tạm ngừng giao dịch.",
            "retrieved_at": self._retrieved_at,
            "content_hash": self._content_hash,
            "files": [p.name for p in (self.market_path, self.benchmark_path, self.actions_path, self.calendar_path) if p],
            "actions_coverage": self.actions_coverage,
            "price_unit": "VND/cp",
        }

    def known_tickers(self) -> list[str]:
        self._load()
        return sorted(self._securities)


# ---- picks ----------------------------------------------------------------------------
def load_picks(path: Path | str, *, price_multiplier: Decimal | int = 1) -> tuple[list[PickInput], list[QualityIssue]]:
    """Đọc picks CSV theo spec §2 (không thay thế import-preview của lớp lưu trữ). security_id = mã viết hoa.

    Dòng lỗi (thiếu thành viên/mã/ngày, ngày mơ hồ, số sai) -> issue và bị loại, không mất âm thầm.
    pick_id = external_pick_id nếu có, ngược lại P<dòng>. Không gộp hai người trùng tên: member_id thiếu thì dùng tên gốc làm member_id.
    """
    p = Path(path)
    picks: list[PickInput] = []
    issues: list[QualityIssue] = []
    seen_ids: set[str] = set()
    for i, row in enumerate(_rows(p), start=2):
        where = f"{p.name}:{i}"
        try:
            name = _pick(row, "member_name")
            tk = _pick(row, "ticker").upper()
            if not name and not row.get("member_id"):
                raise ValueError("thiếu thành viên")
            if not tk:
                raise ValueError("thiếu mã")
            sub = parse_date(_pick(row, "submission_date"))
            price = parse_decimal(_pick(row, "official_entry_price"))
            if price is not None:
                price *= Decimal(price_multiplier)
        except ValueError as e:
            issues.append(QualityIssue("error", "UNPARSEABLE_PICK_ROW", f"Dòng pick lỗi ({where}): {e}; loại dòng.", where))
            continue
        pid = row.get("external_pick_id") or f"P{i}"
        if pid in seen_ids:
            issues.append(QualityIssue("error", "DUPLICATE_PICK_ID", f"pick_id {pid} trùng ({where}); loại dòng.", pid))
            continue
        seen_ids.add(pid)
        picks.append(PickInput(
            pick_id=pid, member_id=row.get("member_id") or name, member_name=name or row.get("member_id", ""),
            security_id=tk, ticker=tk, exchange=(row.get("exchange") or "").upper(), submission_date=sub,
            submission_timestamp=row.get("submission_timestamp") or None, official_entry_price=price,
            entry_price_source=row.get("entry_price_source", ""), thesis=_pick(row, "thesis")))
    return picks, issues
