"""Kiểm tra chất lượng dữ liệu giá: trùng ngày, close<=0, thiếu phiên so với lịch, đơn vị, nhảy giá nghi corporate action.

Hàm thuần: nhận dữ liệu đã nạp, trả danh sách QualityIssue. Không sửa dữ liệu âm thầm: dòng hỏng bị loại KÈM issue.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from statistics import median
from typing import Iterable, Optional

from competition_engine.domain import (
    ActionType, BenchmarkSeries, CorporateAction, PriceBar, SecurityData, TradingCalendar,
)
from .calendar import DayKind, classify_range
from .contracts import QualityIssue

# Biên độ giá ngày (HOSE ±7%, HNX ±10%, UPCOM ±15%) + dung sai; vượt biên mà không có sự kiện trong sổ => nghi corporate action.
DAILY_LIMIT = {"HOSE": Decimal("0.07"), "HNX": Decimal("0.10"), "UPCOM": Decimal("0.15")}
LIMIT_TOLERANCE = Decimal("0.01")
UNIT_SUSPECT_MEDIAN = Decimal("200")      # median close < 200 VND/cp gần như chắc chắn là nghìn đồng
ADJ_RATIO_TOLERANCE = Decimal("0.001")


@dataclass
class RawBar:
    """Một dòng giá thô đã parse (trước khi gộp vào SecurityData)."""
    ticker: str
    session: date
    close: Optional[Decimal]
    open: Optional[Decimal] = None
    adjusted_close: Optional[Decimal] = None
    volume: Optional[int] = None
    status: str = "TRADED"      # TRADED | SUSPENDED
    where: str = ""             # vị trí dòng trong file / trang API, để báo lỗi


def build_bars(ticker: str, rows: Iterable[RawBar]) -> tuple[dict[date, PriceBar], frozenset, list[QualityIssue]]:
    """Gộp dòng thô thành bars. Trùng ngày giống hệt -> cảnh báo, khác nhau -> LỖI (giữ dòng đầu). close<=0/thiếu -> LỖI, loại dòng."""
    bars: dict[date, PriceBar] = {}
    suspended: set[date] = set()
    issues: list[QualityIssue] = []
    seen: dict[date, RawBar] = {}
    for r in rows:
        ent = f"{ticker}@{r.session.isoformat()}"
        if r.session in seen:
            p = seen[r.session]
            same = (p.close, p.open, p.adjusted_close, p.volume, p.status) == (r.close, r.open, r.adjusted_close, r.volume, r.status)
            if same:
                issues.append(QualityIssue("warning", "DUPLICATE_ROW", f"Dòng trùng hệt ngày {r.session} của {ticker} ({r.where}); giữ một bản.", ent))
            else:
                issues.append(QualityIssue("error", "DUPLICATE_DATE", f"Hai dòng KHÁC NHAU cho {ticker} ngày {r.session} ({r.where}); giữ dòng đầu, cần rà soát nguồn.", ent))
            continue
        seen[r.session] = r
        if r.status == "SUSPENDED":
            suspended.add(r.session)
            if r.close is not None:
                issues.append(QualityIssue("warning", "SUSPENDED_WITH_PRICE", f"{ticker} ngày {r.session} đánh dấu SUSPENDED nhưng có giá; coi là tạm ngừng, bỏ giá.", ent))
            continue
        if r.close is None or r.close <= 0:
            issues.append(QualityIssue("error", "INVALID_PRICE", f"close không hợp lệ ({r.close}) cho {ticker} ngày {r.session} ({r.where}); loại dòng, không điền thay.", ent))
            continue
        op, adj = r.open, r.adjusted_close
        if op is not None and op <= 0:
            issues.append(QualityIssue("warning", "INVALID_OPEN", f"open<=0 cho {ticker} ngày {r.session}; bỏ open.", ent))
            op = None
        if adj is not None and adj <= 0:
            issues.append(QualityIssue("warning", "INVALID_ADJUSTED_CLOSE", f"adjusted_close<=0 cho {ticker} ngày {r.session}; bỏ adjusted_close.", ent))
            adj = None
        bars[r.session] = PriceBar(session=r.session, close=r.close, open=op, adjusted_close=adj, volume=r.volume)
    return bars, frozenset(suspended), issues


def _explaining_actions(actions: list[CorporateAction], lo: date, hi: date) -> list[CorporateAction]:
    """Sự kiện có ex_date trong (lo, hi]."""
    return [a for a in actions if lo < a.ex_date <= hi]


def validate_security(
    sec: SecurityData, calendar: TradingCalendar, start: date, end: date, *, check_missing: bool = True,
) -> list[QualityIssue]:
    issues: list[QualityIssue] = []
    tk = sec.ticker
    in_win = sorted(d for d in sec.bars if start <= d <= end)
    # 1) thiếu phiên so với lịch (không tính phiên mã tạm ngừng, không tính ngày nghỉ)
    if check_missing:
        kinds = classify_range(calendar, sec, start, end)
        miss = [d for d, k in kinds.items() if k == DayKind.MISSING_DATA]
        before = [d for d, k in kinds.items() if k == DayKind.BEFORE_FIRST_DATA]
        if miss:
            issues.append(QualityIssue("warning", "MISSING_SESSION", f"{tk} thiếu giá {len(miss)} phiên thị trường (nguồn không có dòng, không phải ngừng giao dịch): {_fmt_dates(miss)}.", tk))
        if before:
            issues.append(QualityIssue("warning", "NO_DATA_BEFORE_FIRST_BAR", f"{tk} chưa có giá {len(before)} phiên đầu cửa sổ ({_fmt_dates(before)}): chưa niêm yết hoặc nguồn thiếu.", tk))
        susp = [d for d, k in kinds.items() if k == DayKind.SUSPENDED]
        if susp:
            issues.append(QualityIssue("info", "SUSPENDED_SESSIONS", f"{tk} tạm ngừng giao dịch {len(susp)} phiên ({_fmt_dates(susp)}); không điền giá.", tk))
    # 2) bar rơi vào ngày không phải phiên
    off = [d for d in in_win if calendar.sessions and not calendar.is_session(d)]
    if off:
        issues.append(QualityIssue("warning", "BAR_ON_NON_SESSION", f"{tk} có giá vào ngày không phải phiên theo lịch: {_fmt_dates(off)}.", tk))
    # 3) đơn vị
    closes = [sec.bars[d].close for d in in_win]
    if closes and median(closes) < UNIT_SUSPECT_MEDIAN:
        issues.append(QualityIssue("warning", "UNIT_SUSPECT", f"{tk}: close trung vị {median(closes)} < {UNIT_SUSPECT_MEDIAN} VND/cp, nghi giá tính bằng nghìn đồng (chưa đổi sang VND).", tk))
    # 4) nhảy giá bất thường + hệ số điều chỉnh đổi không giải thích được
    limit = DAILY_LIMIT.get(sec.exchange.upper(), Decimal("0.15")) + LIMIT_TOLERANCE
    for prev, cur in zip(in_win, in_win[1:]):
        pb, cb = sec.bars[prev], sec.bars[cur]
        n = max(1, calendar.count_after(prev, cur)) if calendar.sessions else 1
        explained = _explaining_actions(sec.actions, prev, cur)
        ratio = cb.close / pb.close
        if abs(ratio - 1) > (1 + limit) ** n - 1 and not explained:
            issues.append(QualityIssue("warning", "SUSPECTED_CORPORATE_ACTION",
                                       f"{tk} {prev} -> {cur}: giá đổi {float(ratio - 1):+.1%} vượt biên độ sàn {sec.exchange} mà sổ sự kiện không có (actions_coverage={sec.actions_coverage}); nghi chia tách/cổ phiếu thưởng hoặc dữ liệu sai.",
                                       f"{tk}@{cur}"))
        if pb.adjusted_close and cb.adjusted_close:
            r0, r1 = pb.adjusted_close / pb.close, cb.adjusted_close / cb.close
            if abs(r1 / r0 - 1) > ADJ_RATIO_TOLERANCE and not explained:
                issues.append(QualityIssue("warning", "ADJUSTMENT_CHANGE_UNEXPLAINED",
                                           f"{tk} {prev} -> {cur}: tỷ lệ adjusted/close đổi {float(r1 / r0 - 1):+.2%} mà sổ sự kiện không giải thích; adjusted_close chỉ để đối chiếu.",
                                           f"{tk}@{cur}"))
    # 5) sổ sự kiện
    if sec.actions_coverage != "COMPLETE":
        issues.append(QualityIssue("warning", "ACTIONS_COVERAGE_UNKNOWN", f"{tk}: nguồn không cung cấp sổ corporate action (actions_coverage={sec.actions_coverage}); không kết luận cổ tức/chia tách đã đủ.", tk))
    for a in sec.actions:
        if a.action_type in (ActionType.RIGHTS, ActionType.SPINOFF, ActionType.DELISTING, ActionType.MERGER) and start <= a.ex_date <= end:
            issues.append(QualityIssue("info", "ACTION_NEEDS_REVIEW", f"{tk}: {a.action_type.value} ex {a.ex_date} chưa có quy tắc tính tự động -> engine sẽ đặt REVIEW_REQUIRED.", f"{tk}@{a.ex_date}"))
    return issues


def validate_benchmark(bm: Optional[BenchmarkSeries], calendar: TradingCalendar, start: date, end: date) -> list[QualityIssue]:
    if bm is None or not bm.closes:
        return [QualityIssue("error", "BENCHMARK_MISSING", "Không có dữ liệu benchmark trong cửa sổ; excess return sẽ không tính được.", bm.benchmark_id if bm else "")]
    issues: list[QualityIssue] = []
    bad = [d for d, v in bm.closes.items() if v is None or v <= 0]
    if bad:
        issues.append(QualityIssue("error", "INVALID_BENCHMARK_CLOSE", f"{bm.benchmark_id} có close<=0 tại {_fmt_dates(sorted(bad))}.", bm.benchmark_id))
    miss = [d for d in calendar.between(start, end) if d not in bm.closes]
    if miss:
        issues.append(QualityIssue("warning", "BENCHMARK_MISSING_SESSION", f"{bm.benchmark_id} thiếu {len(miss)} phiên so với lịch: {_fmt_dates(miss)}.", bm.benchmark_id))
    off = [d for d in bm.closes if start <= d <= end and calendar.sessions and not calendar.is_session(d)]
    if off:
        issues.append(QualityIssue("warning", "BENCHMARK_ON_NON_SESSION", f"{bm.benchmark_id} có giá ngày không phải phiên: {_fmt_dates(sorted(off))}.", bm.benchmark_id))
    return issues


def _fmt_dates(ds: list[date], limit: int = 6) -> str:
    s = ", ".join(d.isoformat() for d in ds[:limit])
    return s + (f" ... (+{len(ds) - limit})" if len(ds) > limit else "")
