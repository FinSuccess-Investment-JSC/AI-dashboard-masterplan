"""Tính performance của từng pick (master prompt §3). Hàm thuần, Decimal."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Optional

from competition_engine.domain import (
    BenchmarkBasis, BenchmarkSeries, EntryStatus, Flag, PickInput, PickResult, PickStatus, RankingMetric,
    ReturnBasis, Rules, SecurityData, SeriesPoint, TradingCalendar,
)
from ._util import flag, fmt_date, has_flag
from .corp_actions import (
    build_values, check_adjustment, check_unrecorded_moves, window_action_sessions, window_ledger,
)
from .eligibility import check_pick_eligibility
from .entry import resolve_entry

METRIC_KEYS = ("stock_return", "benchmark_return", "excess_pp", "relative_return",
               "max_drawdown", "volatility", "metric_value")


@dataclass
class RunContext:
    rules: Rules
    calendar: TradingCalendar
    securities: dict
    benchmark: Optional[BenchmarkSeries]     # đã kiểm id/basis; None = không dùng được
    benchmark_note: str                      # lý do benchmark không dùng được
    valuation_session: Optional[date]
    end_session: Optional[date]
    last_available: Optional[date]


def basis_matches(rb: ReturnBasis, bb: BenchmarkBasis) -> bool:
    return (rb == ReturnBasis.PRICE_RETURN and bb == BenchmarkBasis.PRICE) or \
           (rb == ReturnBasis.TOTAL_RETURN and bb == BenchmarkBasis.TOTAL_RETURN)


def max_drawdown(wealths: list[Decimal]) -> Decimal:
    peak = wealths[0]
    worst = Decimal(0)
    for w in wealths:
        if w > peak:
            peak = w
        dd = w / peak - 1
        if dd < worst:
            worst = dd
    return worst


def volatility(daily_returns: list[Decimal]) -> Optional[Decimal]:
    """Độ lệch chuẩn mẫu của return ngày (không annualize). None nếu < 2 return."""
    n = len(daily_returns)
    if n < 2:
        return None
    mean = sum(daily_returns, Decimal(0)) / n
    var = sum(((r - mean) ** 2 for r in daily_returns), Decimal(0)) / (n - 1)
    return var.sqrt()


def _mark_unavailable(res: PickResult, reason: str, keys=METRIC_KEYS) -> None:
    for k in keys:
        res.unavailable.setdefault(k, reason)


def _finish(res: PickResult, status: PickStatus, reason: str, code: str, severity: str = "error",
            keys=METRIC_KEYS) -> tuple[PickResult, list]:
    res.status = status
    res.flags.append(flag(code, reason, severity))
    _mark_unavailable(res, reason, keys)
    return res, []


def evaluate_pick(pick: PickInput, ctx: RunContext) -> tuple[PickResult, list[SeriesPoint]]:
    rules, cal = ctx.rules, ctx.calendar
    sec: Optional[SecurityData] = ctx.securities.get(pick.security_id)
    res = PickResult(
        pick_id=pick.pick_id, member_id=pick.member_id, member_name=pick.member_name, ticker=pick.ticker,
        exchange=pick.exchange or (sec.exchange if sec else ""), submission_date=pick.submission_date,
        status=PickStatus.PENDING, entry_status=EntryStatus.PENDING,
    )
    V = ctx.valuation_session

    # 1) điều kiện tham gia / admin
    elig = check_pick_eligibility(pick, rules, sec)
    if elig is not None:
        status, eflags, reason = elig
        res.status = status
        res.flags.extend(eflags)
        res.entry_status = EntryStatus.REVIEW_REQUIRED if status == PickStatus.REVIEW_REQUIRED else EntryStatus.INELIGIBLE
        _mark_unavailable(res, reason)
        return res, []

    if V is None:
        return _finish(res, PickStatus.PENDING, "Chưa có phiên giao dịch nào tới as-of hiệu lực.", "NO_SESSION", "warning")

    # 2) phiên & giá vào
    est, es, ep, ereason, eflags = resolve_entry(pick, rules, cal, sec, as_of=V, last_available=ctx.last_available)
    res.entry_status = est
    res.entry_session = es
    res.entry_reason = ereason
    res.flags.extend(eflags)
    res.valuation_session = V
    if est != EntryStatus.RESOLVED:
        status = {EntryStatus.PENDING: PickStatus.PENDING, EntryStatus.MISSING_ENTRY: PickStatus.PENDING,
                  EntryStatus.INELIGIBLE: PickStatus.INELIGIBLE,
                  EntryStatus.REVIEW_REQUIRED: PickStatus.REVIEW_REQUIRED}[est]
        res.status = status
        _mark_unavailable(res, ereason)
        return res, []
    E, P0 = es, ep
    manual = has_flag(eflags, "MANUAL_ENTRY_PRICE")
    res.entry_price = P0
    res.entry_price_source = (pick.entry_price_source or "MANUAL") if manual else "CLOSE"
    assert sec is not None or manual  # entry RESOLVED mà không có sec chỉ khi manual

    # 3) delisting
    if sec is not None and sec.delisted_on is not None and sec.delisted_on <= V:
        return _finish(res, PickStatus.REVIEW_REQUIRED,
                       f"Mã bị hủy niêm yết từ {fmt_date(sec.delisted_on)}; chưa có quy tắc thanh toán đã xác minh.",
                       "DELISTING_UNVERIFIED")
    if sec is None:
        return _finish(res, PickStatus.REVIEW_REQUIRED, "Không có dữ liệu giá của mã.", "NO_VALUATION_PRICE")

    # 4) phiên định giá (không forward-fill âm thầm)
    S: Optional[date] = None
    for t in reversed(cal.between(E, V)):
        bar = sec.bars.get(t)
        if bar is not None and t not in sec.suspended_sessions and bar.close > 0:
            S = t
            break
    if S is None:
        return _finish(res, PickStatus.REVIEW_REQUIRED,
                       f"Không có giá định giá nào trong khoảng {fmt_date(E)}–{fmt_date(V)}.", "NO_VALUATION_PRICE")
    stale = S != V
    status = PickStatus.VALID
    if stale:
        n_stale = cal.count_after(S, V)
        why = "tạm ngừng giao dịch" if V in sec.suspended_sessions else "thiếu dữ liệu giá"
        if n_stale <= rules.max_stale_sessions:
            status = PickStatus.STALE_PROVISIONAL
            res.flags.append(flag(
                "STALE_PRICE",
                f"Định giá bằng giá cũ ngày {fmt_date(S)} ({n_stale} phiên stale, {why}); chỉ tạm tính, "
                f"không tính official.", "warning"))
        else:
            return _finish(res, PickStatus.REVIEW_REQUIRED,
                           f"Giá cuối cùng ngày {fmt_date(S)}, {n_stale} phiên stale ({why}) vượt ngưỡng "
                           f"{rules.max_stale_sessions}; không dùng giá cũ, không dùng giá sau mốc as-of.",
                           "STALE_EXCEEDED")
    res.price_session = S

    # 5) corporate action
    ledger, aflags, review = window_ledger(sec, cal, E, S, rules.return_basis)
    all_sessions = window_action_sessions(sec, cal, E, S)
    aflags = list(aflags)
    window = cal.between(E, S)
    if any((sec.bars[t].close <= 0) for t in window if t in sec.bars):
        aflags.append(flag("BAD_PRICE", "Có giá close <= 0 trong cửa sổ nắm giữ.", "error"))
        review = True
    adj_flags = check_adjustment(sec, cal, E, S, all_sessions)
    if adj_flags:
        aflags += adj_flags
        review = True
    if sec.actions_coverage != "COMPLETE":
        res.flags.append(flag("ACTIONS_COVERAGE_UNKNOWN",
                              "Chưa xác nhận đủ dữ liệu corporate action của mã.", "info"))
        unrec = check_unrecorded_moves(sec, cal, E, S, all_sessions)
        if unrec:
            aflags += unrec
            review = True
        if rules.return_basis == ReturnBasis.TOTAL_RETURN:
            aflags.append(flag("TOTAL_RETURN_UNVERIFIED",
                               "TOTAL_RETURN cần sổ corporate action đầy đủ (coverage COMPLETE); không gọi kết quả "
                               "này là total return.", "error"))
            review = True
    if review:
        res.flags.extend(aflags)
        res.status = PickStatus.REVIEW_REQUIRED
        _mark_unavailable(res, "Cần xem xét corporate action/điều chỉnh giá trước khi tính kết quả: "
                          + "; ".join(f.message for f in aflags))
        return res, []

    points, vflags, ok = build_values(sec, cal, E, S, P0, ledger, rules.return_basis, rules.cash_dividend_policy)
    if not ok or not points or points[-1].session != S:
        res.flags.extend(vflags)
        res.status = PickStatus.REVIEW_REQUIRED
        _mark_unavailable(res, "Không dựng được wealth series nhất quán.")
        return res, []
    res.status = status

    # 6) chỉ số cổ phiếu
    res.end_price = sec.bars[S].close
    res.stock_return = points[-1].value / P0 - 1
    res.holding_sessions = cal.count_after(E, S)
    res.holding_days = (S - E).days
    for le in ledger:
        res.flags.append(flag(
            "CORPORATE_ACTION_APPLIED",
            f"{le.action.action_type.value} ex {fmt_date(le.action.ex_date)} được tính trong sổ corporate action.", "info"))

    wealth = [100 * p.value / P0 for p in points]
    res.max_drawdown = max_drawdown(wealth)
    sess_idx = {p.session: i for i, p in enumerate(points)}
    sessions_all = cal.between(E, S)
    daily: list[Decimal] = []
    for a, b in zip(sessions_all, sessions_all[1:]):
        if a in sess_idx and b in sess_idx:
            daily.append(wealth[sess_idx[b]] / wealth[sess_idx[a]] - 1)
    res.volatility = volatility(daily)
    if res.volatility is None:
        res.unavailable["volatility"] = "Dưới 2 return ngày hợp lệ."

    # 7) benchmark cùng cửa sổ
    bench = ctx.benchmark
    manual_diff = manual and (E not in sec.bars or sec.bars[E].close != P0)
    b0: Optional[Decimal] = None
    reason = ""
    if bench is None:
        reason = ctx.benchmark_note or "Không có dữ liệu benchmark."
    elif manual_diff:
        reason = ("Giá vào thủ công khác close phiên vào; không có giá benchmark cùng thời điểm/basis "
                  "nên không so sánh giả tạo.")
    else:
        b0 = bench.closes.get(E)
        if b0 is None or b0 <= 0:
            b0 = None
            reason = f"Thiếu giá benchmark phiên vào {fmt_date(E)}."
    bV: Optional[Decimal] = None
    if b0 is not None:
        bV = bench.closes.get(S)
        if bV is None or bV <= 0:
            bV = None
            reason = f"Thiếu giá benchmark phiên {fmt_date(S)}."
    mismatch = bench is not None and not basis_matches(rules.return_basis, rules.benchmark_basis)
    excess_ok = False
    if stale:
        reason = (f"Giá cổ phiếu stale (ngày {fmt_date(S)}) khác ngày định giá {fmt_date(V)}; "
                  f"không trả excess/benchmark official.")
        _mark_unavailable(res, reason, ("benchmark_return", "excess_pp", "relative_return"))
    elif bV is not None:
        res.benchmark_return = bV / b0 - 1
        if mismatch and not rules.allow_basis_mismatch_excess:
            msg = (f"Basis lệch: cổ phiếu {rules.return_basis.value} vs benchmark {rules.benchmark_basis.value}; "
                   f"không tính excess official (chỉ hiển thị benchmark return).")
            res.flags.append(flag("BASIS_MISMATCH", msg, "warning"))
            _mark_unavailable(res, msg, ("excess_pp", "relative_return"))
        else:
            excess_ok = True
            res.excess_pp = (res.stock_return - res.benchmark_return) * 100
            if 1 + res.benchmark_return > 0:
                res.relative_return = (1 + res.stock_return) / (1 + res.benchmark_return) - 1
            else:
                res.unavailable["relative_return"] = "Mẫu số (1 + benchmark) <= 0."
            if mismatch:
                res.flags.append(flag(
                    "BASIS_MISMATCH",
                    f"Excess so sánh lệch basis ({rules.return_basis.value} vs benchmark "
                    f"{rules.benchmark_basis.value}) được admin cho phép; chỉ mang tính tham khảo.", "warning"))
    else:
        res.flags.append(flag("BENCHMARK_MISSING", reason, "warning"))
        _mark_unavailable(res, reason, ("benchmark_return", "excess_pp", "relative_return"))

    # 8) benchmark bắt buộc cho metric xếp hạng tương đối
    if status == PickStatus.VALID and rules.ranking_metric != RankingMetric.RAW_RETURN:
        need = res.excess_pp if rules.ranking_metric == RankingMetric.EXCESS_RETURN_PPT else res.relative_return
        if need is None:
            if mismatch and not rules.allow_basis_mismatch_excess and res.benchmark_return is not None:
                res.status = PickStatus.REVIEW_REQUIRED
            else:
                res.status = PickStatus.PENDING
            res.flags.append(flag("BENCHMARK_REQUIRED_FOR_RANKING",
                                  "Metric xếp hạng cần benchmark hợp lệ cùng cửa sổ; pick chưa đủ điều kiện official.",
                                  "warning"))
            status = res.status

    # 9) series
    series: list[SeriesPoint] = []
    peak = Decimal(0)
    for p, w in zip(points, wealth):
        peak = max(peak, w)
        bw: Optional[Decimal] = None
        ex: Optional[Decimal] = None
        if b0 is not None:
            bt = bench.closes.get(p.session)
            if bt is not None and bt > 0:
                bw = 100 * bt / b0
        raw_ret = w / 100 - 1
        if bw is not None and excess_ok and status == PickStatus.VALID:
            ex = (raw_ret - (bw / 100 - 1)) * 100
        series.append(SeriesPoint(
            session=p.session, holding_index=cal.count_after(E, p.session), stock_wealth=w,
            benchmark_wealth=bw, raw_return=raw_ret, excess_pp=ex, drawdown=w / peak - 1))
    return res, series
