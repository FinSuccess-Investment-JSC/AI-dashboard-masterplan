"""Điều kiện tham gia của pick và as_of hiệu lực của lần chạy."""
from __future__ import annotations

from datetime import date
from typing import Optional

from competition_engine.domain import (
    BenchmarkSeries, Flag, PickInput, PickStatus, Rules, SecurityData, TradingCalendar,
)
from ._util import flag, fmt_date


def effective_as_of(
    rules: Rules,
    requested: date,
    calendar: TradingCalendar,
    securities: dict[str, SecurityData],
    benchmark: Optional[BenchmarkSeries],
    last_available: Optional[date],
) -> tuple[date, Optional[date], Optional[date], list[Flag]]:
    """Trả (effective_as_of, valuation_session, end_session, flags).

    effective = min(requested, end_date, phiên cuối có dữ liệu). Không bao giờ nhìn giá sau mốc này.
    valuation_session = phiên giao dịch gần nhất không muộn hơn effective.
    """
    flags: list[Flag] = []
    cap = min(requested, rules.end_date)
    if last_available is not None:
        last = last_available
    else:
        dates = [d for s in securities.values() for d in s.bars]
        if benchmark is not None:
            dates += list(benchmark.closes)
        last = max(dates) if dates else None
    eff = cap if last is None else min(cap, last)
    valuation = calendar.on_or_before(eff)
    end_session = calendar.on_or_before(rules.end_date)
    if eff < requested:
        if eff == rules.end_date or (cap == rules.end_date and eff == cap):
            why = "cuộc thi đã kết thúc (end_date)"
        else:
            why = "phiên cuối có dữ liệu"
        flags.append(flag("AS_OF_ADJUSTED",
                          f"As-of hiệu lực {fmt_date(eff)} thay vì {fmt_date(requested)} ({why}).", "info"))
    if valuation is None:
        flags.append(flag("NO_SESSION", "Lịch giao dịch chưa có phiên nào tới as-of hiệu lực.", "warning"))
    return eff, valuation, end_session, flags


def check_pick_eligibility(
    pick: PickInput, rules: Rules, sec: Optional[SecurityData],
) -> Optional[tuple[PickStatus, list[Flag], str]]:
    """None nếu qua mọi kiểm tra; ngược lại (status, flags, lý do)."""
    if pick.admin_status in (PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED):
        label = "Rút lại" if pick.admin_status == PickStatus.WITHDRAWN else "Bị loại"
        reason = f"{label} do admin" + (f": {pick.admin_reason}" if pick.admin_reason else " (chưa ghi lý do).")
        return pick.admin_status, [flag(f"ADMIN_{pick.admin_status.value}", reason, "info")], reason

    exch = (pick.exchange or (sec.exchange if sec else "") or "").strip().upper()
    permitted = tuple(x.strip().upper() for x in rules.permitted_exchanges)
    if permitted:
        if not exch:
            msg = "Không xác định được sàn của mã; cần admin xác nhận."
            return PickStatus.REVIEW_REQUIRED, [flag("EXCHANGE_UNKNOWN", msg, "error")], msg
        if exch not in permitted:
            msg = f"Sàn {exch} không thuộc danh sách sàn được phép ({', '.join(permitted)})."
            return PickStatus.INELIGIBLE, [flag("EXCHANGE_NOT_PERMITTED", msg, "error")], msg

    if rules.submission_deadline is not None and pick.submission_date > rules.submission_deadline:
        msg = (f"Ngày đề xuất {fmt_date(pick.submission_date)} sau hạn nộp "
               f"{fmt_date(rules.submission_deadline)}.")
        return PickStatus.INELIGIBLE, [flag("SUBMITTED_AFTER_DEADLINE", msg, "error")], msg

    if rules.start_date is not None and pick.submission_date < rules.start_date:
        msg = (f"Ngày đề xuất {fmt_date(pick.submission_date)} trước ngày mở nhận đề xuất "
               f"{fmt_date(rules.start_date)}; cần admin xác nhận.")
        return PickStatus.REVIEW_REQUIRED, [flag("SUBMITTED_BEFORE_START", msg, "error")], msg
    return None
