"""Engine tính performance cuộc thi chọn cổ phiếu. Hàm thuần: không mạng/DB/file/date.today()."""
from __future__ import annotations

from decimal import Context, Decimal, ROUND_HALF_EVEN, localcontext
from typing import Optional

from competition_engine.domain import (
    ENGINE_VERSION, EngineInput, EngineOutput, Flag, PickResult, PickStatus,
)
from ._util import flag
from .eligibility import effective_as_of
from .entry import resolve_entry
from .members import aggregate_members
from .performance import RunContext, basis_matches, evaluate_pick
from .ranking import rank_picks

__all__ = ["compute", "resolve_entry"]


def _median(xs: list[Decimal]) -> Optional[Decimal]:
    if not xs:
        return None
    s = sorted(xs)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def build_summary(picks: list[PickResult], n_members: int) -> dict:
    valid = [p for p in picks if p.status == PickStatus.VALID and p.stock_return is not None]
    returns = [p.stock_return for p in valid]
    with_ex = [p for p in valid if p.excess_pp is not None]
    count = lambda st: sum(p.status == st for p in picks)  # noqa: E731
    denom = sum(p.status not in (PickStatus.WITHDRAWN, PickStatus.DISQUALIFIED, PickStatus.INELIGIBLE) for p in picks)
    return {
        "members": n_members,
        "picks": len(picks),
        "valid": count(PickStatus.VALID),
        "stale_provisional": count(PickStatus.STALE_PROVISIONAL),
        "pending": count(PickStatus.PENDING),
        "review_required": count(PickStatus.REVIEW_REQUIRED),
        "ineligible": count(PickStatus.INELIGIBLE),
        "excluded": count(PickStatus.WITHDRAWN) + count(PickStatus.DISQUALIFIED),
        "mean_return": sum(returns, Decimal(0)) / len(returns) if returns else None,
        "median_return": _median(returns),
        "pct_beating_benchmark": (Decimal(sum(p.excess_pp > 0 for p in with_ex)) / len(with_ex)) if with_ex else None,
        "coverage": (Decimal(count(PickStatus.VALID)) / denom) if denom else None,
    }


def _compute(inp: EngineInput) -> EngineOutput:
    rules = inp.rules
    ids = [p.pick_id for p in inp.picks]
    if len(ids) != len(set(ids)):
        raise ValueError("pick_id bị trùng trong EngineInput.picks")

    eff, valuation, end_session, warnings = effective_as_of(
        rules, inp.requested_as_of, inp.calendar, inp.securities, inp.benchmark, inp.last_available_session)

    bench = inp.benchmark
    note = ""
    if bench is None:
        note = "Không có dữ liệu benchmark."
        warnings.append(flag("BENCHMARK_MISSING", note, "warning"))
    elif bench.benchmark_id != rules.benchmark_id:
        note = f"Benchmark cung cấp ({bench.benchmark_id}) khác benchmark của thể lệ ({rules.benchmark_id})."
        warnings.append(flag("BENCHMARK_ID_MISMATCH", note, "error"))
        bench = None
    elif bench.basis != rules.benchmark_basis:
        note = (f"Basis dữ liệu benchmark ({bench.basis.value}) khác thể lệ ({rules.benchmark_basis.value}).")
        warnings.append(flag("BENCHMARK_BASIS_DATA_MISMATCH", note, "error"))
        bench = None
    if bench is not None and not basis_matches(rules.return_basis, rules.benchmark_basis):
        warnings.append(flag(
            "BASIS_MISMATCH",
            f"Cổ phiếu {rules.return_basis.value} vs benchmark {rules.benchmark_basis.value}: "
            + ("excess hiển thị có nhãn lệch basis (admin cho phép)." if rules.allow_basis_mismatch_excess
               else "không tính excess official."), "warning"))

    ctx = RunContext(rules=rules, calendar=inp.calendar, securities=inp.securities, benchmark=bench,
                     benchmark_note=note, valuation_session=valuation, end_session=end_session,
                     last_available=inp.last_available_session)
    results: list[PickResult] = []
    series: dict = {}
    for pick in inp.picks:
        res, pts = evaluate_pick(pick, ctx)
        results.append(res)
        series[pick.pick_id] = pts

    ranked = rank_picks(results, rules)
    members, mwarn = aggregate_members(ranked, rules)
    warnings.extend(mwarn)
    return EngineOutput(
        effective_as_of=eff, price_session=valuation, end_session=end_session, picks=ranked, members=members,
        series=series, summary=build_summary(ranked, len(members)), warnings=warnings,
        engine_version=ENGINE_VERSION)


def compute(inp: EngineInput) -> EngineOutput:
    """Tính toàn bộ kết quả từ EngineInput. Thuần và tái lập: cùng input -> cùng output."""
    # Context tường minh (không thừa kế rounding/traps của luồng gọi) để cùng input -> cùng output bất kể cấu hình decimal bên ngoài.
    with localcontext(Context(prec=50, rounding=ROUND_HALF_EVEN)):
        return _compute(inp)
