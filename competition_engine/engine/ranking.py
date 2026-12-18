"""Metric xếp hạng pick và dense rank (master prompt §3.5)."""
from __future__ import annotations

from decimal import Decimal
from typing import Optional

from competition_engine.domain import PickResult, PickStatus, RankingMetric, Rules
from ._util import quantize


def metric_from_values(metric: RankingMetric, stock_return: Optional[Decimal], excess_pp: Optional[Decimal],
                       relative_return: Optional[Decimal], precision: int) -> Optional[Decimal]:
    """Giá trị metric đã làm tròn theo official_precision (ROUND_HALF_EVEN).

    RAW/RELATIVE: phân số làm tròn `precision` chữ số. EXCESS_RETURN_PPT: làm tròn phần bù (phân số) rồi nhân 100
    (đơn vị điểm %), để cùng độ chính xác với return dạng phân số.
    """
    if metric == RankingMetric.RAW_RETURN:
        return None if stock_return is None else quantize(stock_return, precision)
    if metric == RankingMetric.EXCESS_RETURN_PPT:
        return None if excess_pp is None else quantize(excess_pp / 100, precision) * 100
    return None if relative_return is None else quantize(relative_return, precision)


def dense_ranks(values: list[Decimal]) -> dict[Decimal, int]:
    """Điểm cao hơn = hạng tốt hơn; bằng nhau (sau làm tròn) = đồng hạng; hạng kế tiếp liền sau (1,2,2,3)."""
    return {v: i + 1 for i, v in enumerate(sorted(set(values), reverse=True))}


def rank_picks(results: list[PickResult], rules: Rules) -> list[PickResult]:
    """Gán metric_value / official / rank rồi trả danh sách theo thứ tự hiển thị ổn định.

    Rank dense trên TOÀN BỘ pick official; không phụ thuộc phân trang/lọc. Thứ tự phụ (ticker, member_id,
    pick_id) chỉ để hiển thị ổn định, không phá đồng hạng.
    """
    for r in results:
        r.rank = None
        r.metric_value = None
        r.official = False
        if r.status in (PickStatus.VALID, PickStatus.STALE_PROVISIONAL):
            r.metric_value = metric_from_values(rules.ranking_metric, r.stock_return, r.excess_pp,
                                                r.relative_return, rules.official_precision)
            if r.metric_value is None:
                r.unavailable.setdefault("metric_value", "Chưa tính được metric xếp hạng.")
        r.official = r.status == PickStatus.VALID and r.metric_value is not None
    ranks = dense_ranks([r.metric_value for r in results if r.official])
    for r in results:
        if r.official:
            r.rank = ranks[r.metric_value]
    return sorted(results, key=lambda r: (r.rank is None, r.rank or 0, r.ticker, r.member_id, r.pick_id))
