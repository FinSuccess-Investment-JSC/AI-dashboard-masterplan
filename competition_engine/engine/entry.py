"""Xác định phiên vào và giá vào của một pick (master prompt §1 'Quy tắc event date / entry session')."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from typing import Optional

from competition_engine.domain import (
    EntryPolicy, EntryStatus, Flag, PickInput, Rules, SecurityData, TradingCalendar,
)
from ._util import flag, fmt_date, to_decimal


def _valid_bar(sec: Optional[SecurityData], session: date):
    if sec is None or session in sec.suspended_sessions:
        return None
    bar = sec.bars.get(session)
    return bar


_WEEKDAYS_VI = ("Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật")


def prior_friday(sub: date) -> date:
    """Thứ Sáu gần nhất không muộn hơn `sub` (nộp T6 -> chính T6 đó; nộp T7/CN -> T6 vừa qua cùng tuần; nộp T2..T5 -> T6 tuần trước)."""
    back = (sub.weekday() - 4) % 7
    return sub - timedelta(days=back)


def resolve_entry(
    pick: PickInput,
    rules: Rules,
    calendar: TradingCalendar,
    sec: Optional[SecurityData],
    as_of: Optional[date] = None,
    last_available: Optional[date] = None,
) -> tuple[EntryStatus, Optional[date], Optional[Decimal], str, list[Flag]]:
    """Trả (entry_status, entry_session, entry_price, entry_reason, flags).

    - SAME_DAY_CLOSE: close ngày đề xuất; ngày nghỉ -> phiên hợp lệ kế tiếp.
    - NEXT_SESSION_CLOSE: close phiên kế tiếp SAU ngày đề xuất (kể cả khi ngày đề xuất là phiên).
    - PRIOR_FRIDAY_CLOSE: close phiên cuối cùng <= thứ Sáu gần nhất KHÔNG MUỘN HƠN ngày nộp (nộp T6 -> chính T6) (T6 nghỉ lễ -> lùi phiên
      trước); giá khai trong form luôn bị bỏ qua; ngày nộp sau ngày kết thúc -> INELIGIBLE.
    - Phiên vào sau ngày kết thúc -> INELIGIBLE. Phiên vào sau as_of/phiên cuối có dữ liệu -> PENDING.
    - Không có giá vào -> MISSING_ENTRY (không backfill từ ngày trước).
    - Giá thủ công chỉ khi rules.allow_manual_entry_price; quy đổi về RAW tại phiên vào nếu khai ADJUSTED.
    """
    flags: list[Flag] = []
    sub = pick.submission_date
    limits = [x for x in (as_of, last_available) if x is not None]
    limit = min(limits) if limits else None

    prior = rules.entry_policy == EntryPolicy.PRIOR_FRIDAY_CLOSE
    if prior:
        fri = prior_friday(sub)
        wd = _WEEKDAYS_VI[sub.weekday()]
        cand = calendar.on_or_before(fri)
        reason = f"Nộp {wd} {fmt_date(sub)} → T6 {fmt_date(fri)}"
        if cand is not None and cand != fri:
            reason += f" (không có phiên → lùi về phiên {fmt_date(cand)})"
        reason += " (PRIOR_FRIDAY_CLOSE)."
        if sub > rules.end_date:
            msg = f"Ngày nộp {fmt_date(sub)} sau ngày kết thúc {fmt_date(rules.end_date)}."
            flags.append(flag("ENTRY_AFTER_END", msg, "error"))
            return EntryStatus.INELIGIBLE, cand, None, f"{reason} {msg}", flags
        if limit is not None and fri > limit:
            # T6 chưa chốt trong dữ liệu/as-of (vd nộp T7/CN trước khi có close T6, hoặc chính hôm nay là T6): KHÔNG lùi về T5 như ngày nghỉ lễ.
            msg = f"T6 {fmt_date(fri)} chưa có giá đóng cửa chốt (dữ liệu/as-of đến {fmt_date(limit)}): chờ."
            flags.append(flag("ENTRY_NOT_REACHED", msg, "info"))
            return EntryStatus.PENDING, cand, None, f"{reason} {msg}", flags
        if cand is None:
            msg = f"Lịch giao dịch chưa có phiên nào không muộn hơn T6 {fmt_date(fri)}."
            flags.append(flag("ENTRY_SESSION_UNKNOWN", msg, "warning"))
            return EntryStatus.PENDING, None, None, f"{reason} {msg}", flags
    elif rules.entry_policy == EntryPolicy.SAME_DAY_CLOSE:
        cand = calendar.on_or_after(sub)
        if cand is None or cand == sub:
            reason = "SAME_DAY_CLOSE: dùng close đúng ngày đề xuất."
        else:
            reason = (f"Ngày đề xuất {fmt_date(sub)} không phải phiên giao dịch "
                      f"-> phiên hợp lệ kế tiếp {fmt_date(cand)} (SAME_DAY_CLOSE).")
    else:
        cand = calendar.after(sub)
        if calendar.is_session(sub):
            reason = (f"NEXT_SESSION_CLOSE: ngày đề xuất {fmt_date(sub)} là phiên giao dịch "
                      f"-> dùng close phiên kế tiếp.")
        else:
            reason = (f"Ngày đề xuất {fmt_date(sub)} không phải phiên giao dịch "
                      f"-> dùng phiên đầu tiên sau đó (NEXT_SESSION_CLOSE).")

    if cand is None:
        if sub >= rules.end_date:
            msg = "Phiên vào nằm sau ngày kết thúc cuộc thi."
            flags.append(flag("ENTRY_AFTER_END", msg, "error"))
            return EntryStatus.INELIGIBLE, None, None, f"{reason} {msg}", flags
        msg = "Lịch giao dịch chưa có phiên vào."
        flags.append(flag("ENTRY_SESSION_UNKNOWN", msg, "warning"))
        return EntryStatus.PENDING, None, None, f"{reason} {msg}", flags

    if cand > rules.end_date:
        msg = f"Phiên vào {fmt_date(cand)} sau ngày kết thúc {fmt_date(rules.end_date)}."
        flags.append(flag("ENTRY_AFTER_END", msg, "error"))
        return EntryStatus.INELIGIBLE, cand, None, f"{reason} {msg}", flags

    if limit is not None and cand > limit:
        msg = f"Phiên vào {fmt_date(cand)} chưa tới (dữ liệu/as-of đến {fmt_date(limit)})."
        flags.append(flag("ENTRY_NOT_REACHED", msg, "info"))
        return EntryStatus.PENDING, cand, None, f"{reason} {msg}", flags

    bar = _valid_bar(sec, cand)
    manual = to_decimal(pick.official_entry_price)

    if prior and manual is not None:
        flags.append(flag("MANUAL_PRICE_IGNORED",
                          "Giá do thành viên khai trong form không được dùng; giá vào là close phiên T6 theo thể lệ.", "info"))
        manual = None
    elif manual is not None and not rules.allow_manual_entry_price:
        flags.append(flag("MANUAL_PRICE_IGNORED",
                          "Có giá vào thủ công nhưng thể lệ không cho phép; dùng close phiên vào.", "info"))
        manual = None

    if manual is not None:
        if manual <= 0:
            msg = "Giá vào thủ công không hợp lệ (<= 0)."
            flags.append(flag("MANUAL_PRICE_INVALID", msg, "error"))
            return EntryStatus.REVIEW_REQUIRED, cand, None, f"{reason} {msg}", flags
        basis = (pick.entry_price_basis or "RAW").upper()
        price = manual
        if basis == "ADJUSTED":
            if bar is not None and bar.adjusted_close and bar.adjusted_close > 0 and bar.close > 0:
                factor = bar.close / bar.adjusted_close
                price = manual * factor
                flags.append(flag("MANUAL_ENTRY_CONVERTED",
                                  f"Giá vào thủ công khai theo giá điều chỉnh, quy đổi về giá raw tại phiên vào "
                                  f"với hệ số {factor.normalize():f}.", "info"))
            else:
                msg = ("Giá vào thủ công khai theo giá điều chỉnh nhưng thiếu close/adjusted_close tại phiên vào "
                       "để quy đổi; không trộn basis.")
                flags.append(flag("MANUAL_PRICE_BASIS_UNKNOWN", msg, "error"))
                return EntryStatus.REVIEW_REQUIRED, cand, None, f"{reason} {msg}", flags
        elif basis != "RAW":
            msg = f"Cơ sở giá vào thủ công '{pick.entry_price_basis}' không nhận diện được."
            flags.append(flag("MANUAL_PRICE_BASIS_UNKNOWN", msg, "error"))
            return EntryStatus.REVIEW_REQUIRED, cand, None, f"{reason} {msg}", flags
        src = pick.entry_price_source or "thủ công"
        flags.append(flag("MANUAL_ENTRY_PRICE", f"Dùng giá vào thủ công được tổ chức chấp nhận (nguồn: {src}).", "info"))
        return EntryStatus.RESOLVED, cand, price, f"{reason} Giá vào: thủ công.", flags

    if bar is None:
        why = "tạm ngừng giao dịch" if (sec is not None and cand in sec.suspended_sessions) else "thiếu dữ liệu giá"
        msg = f"Không có giá close phiên vào {fmt_date(cand)} ({why}); không backfill từ ngày trước."
        flags.append(flag("MISSING_ENTRY_PRICE", msg, "warning"))
        return EntryStatus.MISSING_ENTRY, cand, None, f"{reason} {msg}", flags
    if bar.close <= 0:
        msg = f"Giá close phiên vào {fmt_date(cand)} không hợp lệ (<= 0)."
        flags.append(flag("BAD_ENTRY_PRICE", msg, "error"))
        return EntryStatus.REVIEW_REQUIRED, cand, None, f"{reason} {msg}", flags
    return EntryStatus.RESOLVED, cand, bar.close, reason, flags
