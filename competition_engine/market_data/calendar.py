"""Lịch phiên giao dịch: dựng từ file lịch hoặc từ dữ liệu giá/benchmark, và phân loại từng ngày của một mã.

Phân biệt rõ (spec §3.7): ngày nghỉ thị trường  /  mã bị tạm ngừng  /  thiếu dữ liệu nguồn  /  đã hủy niêm yết.
Không bao giờ forward-fill.
"""
from __future__ import annotations

import csv
from datetime import date, timedelta
from enum import Enum
from pathlib import Path
from typing import Iterable, Optional

from competition_engine.domain import BenchmarkSeries, SecurityData, TradingCalendar


class DayKind(str, Enum):
    NON_SESSION = "NON_SESSION"            # ngày nghỉ thị trường (cuối tuần, lễ): không phải phiên
    TRADED = "TRADED"                      # có giá
    SUSPENDED = "SUSPENDED"                # phiên thị trường nhưng mã tạm ngừng giao dịch
    MISSING_DATA = "MISSING_DATA"          # phiên thị trường, mã không bị ngừng, nhưng nguồn thiếu dòng giá
    BEFORE_FIRST_DATA = "BEFORE_FIRST_DATA"  # trước dòng giá đầu tiên (có thể chưa niêm yết hoặc nguồn thiếu đầu kỳ)
    DELISTED = "DELISTED"                  # từ ngày hủy niêm yết


def calendar_from_sessions(sessions: Iterable[date]) -> TradingCalendar:
    return TradingCalendar(sessions)


def read_calendar_file(path: Path | str) -> tuple[list[date], list[date]]:
    """Đọc CSV lịch (session_date,is_trading,note) -> (các phiên, các ngày không giao dịch). Cột ngày chấp nhận `session_date` hoặc `date`."""
    sessions: list[date] = []
    off: list[date] = []
    with Path(path).open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            raw = (row.get("session_date") or row.get("date") or "").strip()
            if not raw:
                continue
            d = date.fromisoformat(raw)
            flag = (row.get("is_trading") or "1").strip().lower()
            (sessions if flag in ("1", "true", "yes", "y", "t") else off).append(d)
    return sessions, off


def calendar_from_file(path: Path | str, start: Optional[date] = None, end: Optional[date] = None) -> TradingCalendar:
    sessions, _ = read_calendar_file(path)
    return TradingCalendar(d for d in sessions if (start is None or d >= start) and (end is None or d <= end))


def calendar_from_prices(
    benchmark: Optional[BenchmarkSeries] = None,
    securities: Optional[dict[str, SecurityData]] = None,
    min_share: float = 0.5,
) -> TradingCalendar:
    """Dựng lịch từ dữ liệu: ưu tiên ngày có giá benchmark; nếu không có benchmark thì ngày mà >= min_share số mã có giá.

    Chỉ là suy luận: ngày thị trường mở mà nguồn thiếu cả benchmark lẫn đa số mã sẽ bị coi là ngày nghỉ. Ưu tiên file lịch khi có.
    """
    if benchmark is not None and benchmark.closes:
        return TradingCalendar(benchmark.closes.keys())
    securities = securities or {}
    counts: dict[date, int] = {}
    for sec in securities.values():
        for d in sec.bars:
            counts[d] = counts.get(d, 0) + 1
    need = max(1, int(len(securities) * min_share + 0.999999)) if securities else 1
    return TradingCalendar(d for d, c in counts.items() if c >= need)


def classify_day(d: date, calendar: TradingCalendar, sec: SecurityData) -> DayKind:
    if not calendar.is_session(d):
        return DayKind.NON_SESSION
    if sec.delisted_on is not None and d >= sec.delisted_on:
        return DayKind.DELISTED
    if d in sec.bars:
        return DayKind.TRADED
    if d in sec.suspended_sessions:
        return DayKind.SUSPENDED
    if sec.bars and d < min(sec.bars):
        return DayKind.BEFORE_FIRST_DATA
    return DayKind.MISSING_DATA


def classify_range(calendar: TradingCalendar, sec: SecurityData, start: date, end: date) -> dict[date, DayKind]:
    """Phân loại mọi PHIÊN trong [start, end] (ngày nghỉ không xuất hiện)."""
    return {d: classify_day(d, calendar, sec) for d in calendar.between(start, end)}


def missing_sessions(calendar: TradingCalendar, sec: SecurityData, start: date, end: date) -> list[date]:
    """Các phiên mà mã không bị ngừng giao dịch nhưng nguồn không có giá (gồm cả trước dòng giá đầu tiên trong cửa sổ)."""
    out = []
    for d, kind in classify_range(calendar, sec, start, end).items():
        if kind in (DayKind.MISSING_DATA, DayKind.BEFORE_FIRST_DATA):
            out.append(d)
    return out


def inferred_holidays(calendar: TradingCalendar, start: date, end: date) -> list[date]:
    """Các ngày thứ Hai-thứ Sáu trong [start,end] không phải phiên => ngày nghỉ lễ suy ra từ lịch (chỉ để hiển thị)."""
    out, d = [], start
    while d <= end:
        if d.weekday() < 5 and not calendar.is_session(d):
            out.append(d)
        d += timedelta(days=1)
    return out


def stale_sessions(calendar: TradingCalendar, sec: SecurityData, valuation: date) -> Optional[tuple[date, int]]:
    """(phiên giá cuối <= valuation, số phiên thị trường đã trôi qua kể từ đó). None nếu chưa có giá nào."""
    last = None
    for d in sec.bars:
        if d <= valuation and (last is None or d > last):
            last = d
    if last is None:
        return None
    return last, calendar.count_after(last, valuation)
