"""Tổng hợp thành viên: trung bình đơn giản từng pick (stock-picking score, không phải NAV danh mục)."""
from __future__ import annotations

from decimal import Decimal
from typing import Optional

from competition_engine.domain import (
    Flag, MemberAggregation, MemberResult, PickResult, PickStatus, RankingMetric, Rules,
)
from ._util import flag, quantize
from .ranking import dense_ranks

_EXCLUDED = (PickStatus.REVIEW_REQUIRED, PickStatus.INELIGIBLE, PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED)
# Loại trừ có chủ đích và có lý do (luật/admin) -> không chặn OFFICIAL; còn lại (pending/stale/review) thì chặn.
_NON_BLOCKING = (PickStatus.VALID, PickStatus.INELIGIBLE, PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED)


def _mean(xs: list[Decimal]) -> Optional[Decimal]:
    return sum(xs, Decimal(0)) / len(xs) if xs else None


def aggregate_members(results: list[PickResult], rules: Rules) -> tuple[list[MemberResult], list[Flag]]:
    groups: dict[str, list[PickResult]] = {}
    for r in results:
        groups.setdefault(r.member_id, []).append(r)
    members: list[MemberResult] = []
    warnings: list[Flag] = []
    for mid, picks in groups.items():
        picks = sorted(picks, key=lambda p: (p.ticker, p.pick_id))
        m = MemberResult(
            member_id=mid, member_name=picks[0].member_name, count_total=len(picks),
            count_valid=sum(p.status == PickStatus.VALID for p in picks),
            count_pending=sum(p.status in (PickStatus.PENDING, PickStatus.STALE_PROVISIONAL) for p in picks),
            count_excluded=sum(p.status in _EXCLUDED for p in picks),
        )
        included = [p for p in picks if p.status in (PickStatus.VALID, PickStatus.STALE_PROVISIONAL)
                    and p.stock_return is not None]
        m.raw_mean = _mean([p.stock_return for p in included])
        ex = [p.excess_pp for p in included if p.excess_pp is not None]
        m.excess_mean_pp = _mean(ex)
        if ex:
            m.win_rate_vs_benchmark = Decimal(sum(1 for e in ex if e > 0)) / len(ex)
        if included:
            ordered = sorted(included, key=lambda p: (p.stock_return, p.ticker, p.pick_id))
            m.worst_pick_id = ordered[0].pick_id
            best_val = ordered[-1].stock_return
            m.best_pick_id = sorted([p for p in included if p.stock_return == best_val],
                                    key=lambda p: (p.ticker, p.pick_id))[0].pick_id
            m.mean_holding_sessions = _mean([Decimal(p.holding_sessions) for p in included
                                             if p.holding_sessions is not None])
        prec = rules.official_precision
        if rules.ranking_metric == RankingMetric.RAW_RETURN and m.raw_mean is not None:
            m.metric_value = quantize(m.raw_mean, prec)
        elif rules.ranking_metric == RankingMetric.EXCESS_RETURN_PPT and m.excess_mean_pp is not None:
            m.metric_value = quantize(m.excess_mean_pp / 100, prec) * 100
        elif rules.ranking_metric == RankingMetric.RELATIVE_RETURN:
            rel = [p.relative_return for p in included if p.relative_return is not None]
            if rel:
                m.metric_value = quantize(_mean(rel), prec)

        blockers = [p for p in picks if p.status not in _NON_BLOCKING]
        reasons: list[str] = []
        if blockers:
            m.flags.append(flag("MEMBER_INCOMPLETE",
                                f"{len(blockers)}/{len(picks)} pick chưa đủ điều kiện official (pending/stale/cần xem xét); "
                                f"điểm chỉ tính trên pick đã có, không loại pick lỗi để làm đẹp.", "warning"))
            reasons.append("incomplete")
        n_dropped = sum(p.status in (PickStatus.INELIGIBLE, PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED) for p in picks)
        if n_dropped:
            m.flags.append(flag("MEMBER_PICKS_EXCLUDED",
                                f"{n_dropped} pick bị loại/rút theo luật hoặc admin (xem lý do từng pick).", "info"))
        if rules.member_aggregation == MemberAggregation.ONE_PICK_PER_MEMBER:
            live = [p for p in picks if p.status not in (PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED)]
            if len(live) > 1:
                msg = (f"Thể lệ chỉ cho 1 pick/thành viên nhưng có {len(live)} pick; engine không tự chọn pick tốt nhất, "
                       f"cần admin xử lý.")
                m.flags.append(flag("ONE_PICK_VIOLATION", msg, "error"))
                warnings.append(flag("ONE_PICK_VIOLATION", f"{m.member_name}: {msg}", "error"))
                reasons.append("one_pick")
        if rules.min_picks_per_member is not None and m.count_valid < rules.min_picks_per_member:
            m.flags.append(flag("MIN_PICKS_NOT_MET",
                                f"Chỉ {m.count_valid} pick hợp lệ, thể lệ yêu cầu tối thiểu {rules.min_picks_per_member}.",
                                "warning"))
            reasons.append("min_picks")
        if m.count_valid == 0:
            reasons.append("no_valid")
        m.status = "OFFICIAL" if not reasons and m.metric_value is not None else "PROVISIONAL"
        members.append(m)

    ranks = dense_ranks([m.metric_value for m in members if m.status == "OFFICIAL"])
    for m in members:
        if m.status == "OFFICIAL":
            m.rank = ranks[m.metric_value]
    members.sort(key=lambda m: (m.rank is None, m.rank or 0, m.member_name, m.member_id))
    return members, warnings
