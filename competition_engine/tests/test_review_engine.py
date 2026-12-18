"""Rà soát đối kháng (Agent F): engine. `test_bug_*` đỏ trên mã trước khi sửa; `test_ok_*` ghi lại hành vi đúng đã kiểm."""
import random
import time
from decimal import Decimal, ROUND_DOWN, ROUND_UP, getcontext, localcontext

from competition_engine.domain import BenchmarkBasis, PickStatus, RankingMetric
from competition_engine.engine import compute
from competition_engine.engine._util import quantize
from competition_engine.tests.fixtures.engine_builders import (make_benchmark, make_input, make_pick, make_rules, make_security, weekday_calendar)


def _simple_input(**kw):
    sec = make_security("AAA", {"2026-07-01": 3, "2026-09-30": 4})
    bench = make_benchmark({"2026-07-01": 7, "2026-09-30": 11})
    return make_input([make_pick("P1", "M1", "AAA")], [sec], bench, **kw)


def _fingerprint(out):
    p = out.picks[0]
    return (p.stock_return, p.benchmark_return, p.excess_pp, p.relative_return, p.volatility, p.max_drawdown, out.summary["mean_return"])


def test_bug_compute_independent_of_callers_decimal_context():
    """compute thừa kế rounding của luồng gọi -> cùng input cho output khác nhau (3 -> 4 chia không hết)."""
    base = _fingerprint(compute(_simple_input()))
    for mode in (ROUND_DOWN, ROUND_UP):
        with localcontext() as ctx:
            ctx.rounding = mode
            assert _fingerprint(compute(_simple_input())) == base
    assert getcontext().rounding != ROUND_DOWN


def test_bug_quantize_never_returns_negative_zero():
    q = quantize(Decimal("-0.00001"), 4)
    assert q == 0 and not q.is_signed()
    assert quantize(Decimal("-0.0001"), 4) == Decimal("-0.0001")


def test_bug_tiny_negative_return_ranks_equal_to_zero_and_has_no_negative_zero_metric():
    sa = make_security("AAA", {"2026-07-01": 1000000, "2026-09-30": 999999})       # -0.0001% -> metric 0.0000
    sb = make_security("BBB", {"2026-07-01": 100, "2026-09-30": 100})
    out = compute(make_input([make_pick("P1", "M1", "AAA"), make_pick("P2", "M2", "BBB")], [sa, sb]))
    by = {p.pick_id: p for p in out.picks}
    assert by["P1"].rank == by["P2"].rank == 1                                   # đồng hạng sau làm tròn official
    assert not by["P1"].metric_value.is_signed()
    assert all(not m.metric_value.is_signed() for m in out.members)


def test_ok_dense_rank_independent_of_input_order():
    rnd = random.Random(7)
    prices = [(f"S{i:02d}", 100 + i) for i in range(12)]
    secs = [make_security(sid, {"2026-07-01": 100, "2026-09-30": end}) for sid, end in prices]
    picks = [make_pick(f"P{i:02d}", f"M{i % 4}", sid) for i, (sid, _) in enumerate(prices)]
    ranks = []
    for _ in range(5):
        rnd.shuffle(picks)
        out = compute(make_input(picks, secs))
        ranks.append({p.pick_id: p.rank for p in out.picks})
    assert all(r == ranks[0] for r in ranks)


def test_ok_no_price_after_cutoff_is_used():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-14": 110, "2026-09-30": 999})
    bench = make_benchmark({"2026-07-01": 1000, "2026-08-14": 1100, "2026-09-30": 9999})
    out = compute(make_input([make_pick("P1", "M1", "AAA")], [sec], bench, as_of="2026-08-14"))
    p = out.picks[0]
    assert p.stock_return == Decimal("0.1") and p.benchmark_return == Decimal("0.1") and p.price_session.isoformat() == "2026-08-14"
    assert [pt.session.isoformat() for pt in out.series["P1"]][-1] == "2026-08-14"


def test_ok_performance_3000_picks_is_fast_and_deterministic():
    rnd = random.Random(11)
    cal = weekday_calendar()
    sessions = [s.isoformat() for s in cal.between(cal.sessions[0], weekday_calendar().sessions[-1]) if "2026-07-01" <= s.isoformat() <= "2026-09-30"]
    secs = []
    for i in range(300):
        px, prices = 100 + rnd.randint(0, 50), {}
        for s in sessions:
            px = max(1, px + rnd.choice((-1, 0, 1)))
            prices[s] = px
        secs.append(make_security(f"T{i:03d}", prices))
    bench = make_benchmark({s: 1000 + k for k, s in enumerate(sessions)})
    picks = [make_pick(f"P{i:04d}", f"M{i % 150:03d}", f"T{i % 300:03d}", sub=sessions[i % 30]) for i in range(3000)]
    rules = make_rules(ranking_metric=RankingMetric.EXCESS_RETURN_PPT)
    t0 = time.perf_counter()
    out = compute(make_input(picks, secs, bench, rules=rules))
    elapsed = time.perf_counter() - t0
    assert elapsed < 60, f"3000 pick mất {elapsed:.1f}s"
    assert len(out.picks) == 3000 and out.summary["picks"] == 3000 and len(out.members) == 150
    ranked = [p for p in out.picks if p.rank is not None]
    assert ranked and sorted({p.rank for p in ranked}) == list(range(1, len({p.rank for p in ranked}) + 1))      # dense, không hở
    again = compute(make_input(list(reversed(picks)), secs, bench, rules=rules))
    assert {p.pick_id: (p.rank, p.metric_value, p.status) for p in again.picks} == {p.pick_id: (p.rank, p.metric_value, p.status) for p in out.picks}
