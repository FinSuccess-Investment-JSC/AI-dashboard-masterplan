"""Sổ corporate action và dựng wealth series từ RAW close (không phụ thuộc adjusted_close của vendor).

Quy ước: units khởi đầu = 1 tại phiên vào. Tại ex_date (phiên > phiên vào):
  - cash dividend (chỉ TOTAL_RETURN): tiền = units_trước_sự_kiện * cash_per_share;
      CASH_HELD cộng vào cash, REINVEST mua thêm units tại close ex_date.
  - split/bonus/stock dividend: units *= share_multiplier (áp dụng cả hai basis).
  - RIGHTS đã verified có ratio_pct + subscription_price: điều chỉnh theo giá lý thuyết sau phát hành (TERP) -> units *= m,
      m = P_cum*(1+r)/(P_cum+r*K), P_cum = close phiên liền trước ex, r = ratio_pct/100, K = giá phát hành. Không giả định cổ đông
      mua thêm (không thêm tiền). Cùng cách điều chỉnh giá của vendor/sàn; chưa verified hoặc thiếu terms -> REVIEW.
  - SPINOFF/DELISTING/MERGER, action chưa verified, terms hỏng -> cần REVIEW.
Giá trị tại t = units*close(t) + cash. Chỉ nhìn action có hiệu lực trong (entry, last_session].
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Optional

from competition_engine.domain import (
    ActionType, CashDividendPolicy, CorporateAction, Flag, PriceBar, ReturnBasis, SecurityData, TradingCalendar,
)
from ._util import flag, fmt_date, to_decimal

MULT_TYPES = (ActionType.STOCK_SPLIT, ActionType.BONUS_SHARES, ActionType.STOCK_DIVIDEND)
ADDITIVE_TYPES = (ActionType.BONUS_SHARES, ActionType.STOCK_DIVIDEND)   # cùng ngày ex: cộng tỷ lệ
REVIEW_TYPES = (ActionType.RIGHTS, ActionType.SPINOFF, ActionType.DELISTING, ActionType.MERGER)
ADJ_TOLERANCE = Decimal("0.0005")                 # sai số tương đối cho phép khi so adj/raw
SUSPECT_MOVE_BAND = (Decimal("0.84"), Decimal("1.16"))  # close/close_trước ngoài dải này mà không có action => nghi thiếu action


@dataclass
class LedgerEntry:
    session: date                 # phiên có hiệu lực (ex_date hoặc phiên giao dịch kế tiếp nếu ex_date là ngày nghỉ)
    action: CorporateAction
    multiplier: Decimal = Decimal(1)
    cash_per_share: Decimal = Decimal(0)


@dataclass
class ValuePoint:
    session: date
    value: Decimal                # units*close + cash (trên 1 cổ phiếu ban đầu)
    units: Decimal
    cash: Decimal


def rights_multiplier(a: CorporateAction, sec: SecurityData, eff: date) -> Optional[Decimal]:
    """Hệ số units tương đương điều chỉnh TERP cho quyền mua; None nếu thiếu/sai terms hoặc giá phát hành không thấp hơn giá cum."""
    r = to_decimal(a.terms.get("ratio_pct"))
    k = to_decimal(a.terms.get("subscription_price"))
    if r is None or k is None or r <= 0 or k <= 0:
        return None
    prior = [t for t in sec.bars if t < eff and t not in sec.suspended_sessions and sec.bars[t].close > 0]
    if not prior:
        return None
    p = sec.bars[max(prior)].close
    if k >= p:
        return None
    r = r / Decimal(100)
    return p * (1 + r) / (p + r * k)


def window_ledger(
    sec: SecurityData, calendar: TradingCalendar, entry: date, last_session: date,
    basis: Optional[ReturnBasis] = None,
) -> tuple[list[LedgerEntry], list[Flag], bool]:
    """Action có hiệu lực trong (entry, last_session]. Trả (ledger, flags, needs_review)."""
    ledger: list[LedgerEntry] = []
    flags: list[Flag] = []
    review = False
    for a in sorted(sec.actions, key=lambda x: (x.ex_date, x.action_id)):
        eff = calendar.on_or_after(a.ex_date)
        if eff is None or not (entry < eff <= last_session):
            continue
        label = f"{a.action_type.value} ex {fmt_date(a.ex_date)}"
        if a.action_type == ActionType.RIGHTS and a.verified:
            m = rights_multiplier(a, sec, eff)
            if m is None:
                flags.append(flag("RIGHTS_UNVERIFIED", f"{label}: thiếu/sai ratio_pct, subscription_price hoặc không có giá cum để điều chỉnh TERP; cần admin duyệt, engine không đoán.", "error"))
                review = True
            else:
                ledger.append(LedgerEntry(eff, a, multiplier=m))
            continue
        if a.action_type in REVIEW_TYPES:
            code = f"{a.action_type.value}_UNVERIFIED"
            flags.append(flag(code, f"{label}: chưa có quy tắc xử lý đã xác minh; cần admin duyệt, engine không đoán.", "error"))
            review = True
            continue
        if not a.verified and a.action_type == ActionType.CASH_DIVIDEND and basis == ReturnBasis.PRICE_RETURN:
            # Cổ tức tiền mặt không đổi PRICE_RETURN: sự kiện chưa xác minh không ảnh hưởng kết quả, chỉ ghi chú.
            flags.append(flag("CASH_DIVIDEND_IGNORED_PRICE_RETURN", f"{label}: cổ tức tiền mặt không tính trong PRICE_RETURN (chưa cần xác minh).", "info"))
            continue
        if not a.verified:
            flags.append(flag("ACTION_UNVERIFIED", f"{label}: dữ liệu sự kiện chưa được xác minh.", "error"))
            review = True
            continue
        if a.action_type in MULT_TYPES:
            m = to_decimal(a.terms.get("share_multiplier"))
            if m is None or m <= 0:
                flags.append(flag("ACTION_TERMS_INVALID", f"{label}: thiếu/sai share_multiplier.", "error"))
                review = True
                continue
            ledger.append(LedgerEntry(eff, a, multiplier=m))
        elif a.action_type == ActionType.CASH_DIVIDEND:
            c = to_decimal(a.terms.get("cash_per_share"))
            if c is None or c < 0:
                flags.append(flag("ACTION_TERMS_INVALID", f"{label}: thiếu/sai cash_per_share.", "error"))
                review = True
                continue
            ledger.append(LedgerEntry(eff, a, cash_per_share=c))
        else:  # loại mới chưa biết
            flags.append(flag("ACTION_UNVERIFIED", f"{label}: loại sự kiện chưa được hỗ trợ.", "error"))
            review = True
    return ledger, flags, review


def _bar(sec: SecurityData, t: date) -> Optional[PriceBar]:
    if t in sec.suspended_sessions:
        return None
    return sec.bars.get(t)


def build_values(
    sec: SecurityData, calendar: TradingCalendar, entry: date, last_session: date, entry_price: Decimal,
    ledger: list[LedgerEntry], basis: ReturnBasis, policy: CashDividendPolicy,
) -> tuple[list[ValuePoint], list[Flag], bool]:
    """Wealth (giá trị) theo từng phiên có giá. Trả (points, flags, ok)."""
    by_session: dict[date, list[LedgerEntry]] = {}
    for le in ledger:
        by_session.setdefault(le.session, []).append(le)
    units = Decimal(1)
    cash = Decimal(0)
    points: list[ValuePoint] = []
    flags: list[Flag] = []
    for t in calendar.between(entry, last_session):
        bar = _bar(sec, t)
        if t > entry:
            evs = by_session.get(t, [])
            if evs:
                pre_units = units
                cash_amt = Decimal(0)
                if basis == ReturnBasis.TOTAL_RETURN:
                    cash_amt = sum((e.cash_per_share for e in evs), Decimal(0)) * pre_units
                # Thưởng/cổ tức bằng cổ phiếu cùng ngày ex cùng tính trên số cổ phiếu hiện hữu => CỘNG tỷ lệ (100:5 + 100:25 = 100:30, hệ số 1,30,
                # không phải 1,05*1,25). Chia/gộp cổ phiếu và quyền mua (TERP) vẫn nhân.
                stock_like = [e for e in evs if e.action.action_type in ADDITIVE_TYPES]
                units *= 1 + sum((e.multiplier - 1 for e in stock_like), Decimal(0))
                for e in evs:
                    if e.action.action_type not in ADDITIVE_TYPES:
                        units *= e.multiplier
                if cash_amt:
                    if policy == CashDividendPolicy.REINVEST:
                        if bar is None or bar.close <= 0:
                            flags.append(flag("REINVEST_PRICE_MISSING",
                                              f"Thiếu giá close ngày ex {fmt_date(t)} để tái đầu tư cổ tức tiền mặt.", "error"))
                            return points, flags, False
                        units += cash_amt / bar.close
                    else:
                        cash += cash_amt
        if bar is None:
            if t == entry:
                points.append(ValuePoint(t, entry_price, units, cash))  # giá vào thủ công, không có bar phiên vào
            continue
        points.append(ValuePoint(t, units * bar.close + cash, units, cash))
    return points, flags, True


def check_adjustment(
    sec: SecurityData, calendar: TradingCalendar, entry: date, last_session: date, ledger_sessions: set,
) -> list[Flag]:
    """Đối chiếu adj/raw của vendor: đổi mà sổ action không giải thích => UNVERIFIED_ADJUSTMENT."""
    flags: list[Flag] = []
    prev_t: Optional[date] = None
    prev_ratio: Optional[Decimal] = None
    for t in calendar.between(entry, last_session):
        bar = _bar(sec, t)
        if bar is None or not bar.adjusted_close or bar.close <= 0 or bar.adjusted_close <= 0:
            continue
        ratio = bar.adjusted_close / bar.close
        if prev_ratio is not None and abs(ratio / prev_ratio - 1) > ADJ_TOLERANCE:
            explained = any(prev_t < s <= t for s in ledger_sessions)
            if not explained:
                flags.append(flag(
                    "UNVERIFIED_ADJUSTMENT",
                    f"adjusted_close của vendor đổi so với close tại {fmt_date(t)} nhưng sổ corporate action "
                    f"không giải thích; không dùng adjusted_close làm total return, cần kiểm tra.", "error"))
                break
        prev_t, prev_ratio = t, ratio
    return flags


def check_unrecorded_moves(
    sec: SecurityData, calendar: TradingCalendar, entry: date, last_session: date, ledger_sessions: set,
) -> list[Flag]:
    """Khi sổ action chưa đầy đủ (coverage != COMPLETE): biến động close liên phiên quá lớn mà không có action => nghi thiếu."""
    lo, hi = SUSPECT_MOVE_BAND
    prev: Optional[PriceBar] = None
    for t in calendar.between(entry, last_session):
        bar = _bar(sec, t)
        if bar is None or bar.close <= 0:
            continue
        if prev is not None:
            r = bar.close / prev.close
            # action có hiệu lực ở phiên t, hoặc trong khoảng trống giữa hai bar liên tiếp, đều giải thích được
            explained = any(prev.session < s <= t for s in ledger_sessions)
            if (r < lo or r > hi) and not explained:
                return [flag("SUSPECT_UNRECORDED_ACTION",
                             f"Close đổi {((r - 1) * 100):.1f}% tại {fmt_date(t)} mà sổ corporate action chưa đầy đủ "
                             f"(coverage chưa COMPLETE); có thể thiếu split/bonus, cần kiểm tra.", "error")]
        prev = bar
    return []


def window_action_sessions(sec: SecurityData, calendar: TradingCalendar, entry: date, last_session: date) -> set:
    """Mọi phiên có action (kể cả loại chưa xử lý) trong (entry, last_session]."""
    out = set()
    for a in sec.actions:
        eff = calendar.on_or_after(a.ex_date)
        if eff is not None and entry < eff <= last_session:
            out.add(eff)
    return out
