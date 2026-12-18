"""Ca §10 số 13: stale/suspension không forward-fill âm thầm, không dùng giá sau cutoff."""
from decimal import Decimal

from competition_engine.domain import PickStatus
from competition_engine.engine import compute
from competition_engine.tests.fixtures.engine_builders import (
    D, d, make_benchmark, make_input, make_pick, make_rules, make_security,
)

# 30/09 (cutoff) không có giao dịch; giá cuối 28/09; 01/10 (sau cutoff) có giá "tương lai" rất khác
PRICES = {"2026-07-01": 100, "2026-09-25": 110, "2026-09-28": 120, "2026-10-01": 999}
BENCH = {"2026-07-01": 1000, "2026-09-28": 1100, "2026-09-30": 1100}


def run(max_stale, suspended=(), pid="p"):
    sec = make_security("AAA", PRICES, suspended=suspended)
    return compute(make_input([make_pick(pid, "m1")], [sec], make_benchmark(BENCH),
                              rules=make_rules(max_stale_sessions=max_stale), as_of="2026-09-30"))


def test_stale_within_policy_is_provisional_and_flagged():
    out = run(2)
    p = out.picks[0]
    assert p.status == PickStatus.STALE_PROVISIONAL and not p.official and p.rank is None
    assert p.valuation_session == d("2026-09-30") and p.price_session == d("2026-09-28")
    assert p.end_price == D(120) and p.stock_return == Decimal("0.2")        # không dùng 999 của 01/10
    assert any(f.code == "STALE_PRICE" and "2 phiên" in f.message for f in p.flags)
    # không trả excess official khi ngày giá khác ngày benchmark
    assert p.excess_pp is None and p.benchmark_return is None and p.relative_return is None
    assert "excess_pp" in p.unavailable and "stale" in p.unavailable["excess_pp"]
    assert all(pt.excess_pp is None for pt in out.series["p"])
    assert out.series["p"][-1].session == d("2026-09-28")                    # không điểm giả cho 25..30/09 bị thiếu
    assert out.members[0].status == "PROVISIONAL" and out.members[0].rank is None
    assert out.summary["stale_provisional"] == 1 and out.summary["valid"] == 0


def test_stale_beyond_policy_is_review_and_no_return():
    out = run(1)
    p = out.picks[0]
    assert p.status == PickStatus.REVIEW_REQUIRED and not p.official
    assert p.stock_return is None and p.end_price is None            # không coi 0% hay dùng giá cũ
    assert any(f.code == "STALE_EXCEEDED" for f in p.flags)
    assert "stock_return" in p.unavailable


def test_suspended_session_is_reported_as_suspension():
    out = run(2, suspended=["2026-09-30"])
    p = out.picks[0]
    assert p.status == PickStatus.STALE_PROVISIONAL
    assert any("tạm ngừng" in f.message for f in p.flags)
    # bar bị đánh dấu suspended thì không được dùng làm giá
    out = run(5, suspended=["2026-09-28"])
    p = out.picks[0]
    assert p.price_session == d("2026-09-25") and p.end_price == D(110)


def test_suspended_on_entry_session_missing_entry():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 110}, suspended=["2026-07-01"])
    out = compute(make_input([make_pick("p", "m1")], [sec], None))
    p = out.picks[0]
    assert p.status == PickStatus.PENDING and p.entry_price is None and "tạm ngừng" in p.entry_reason


def test_fresh_price_on_cutoff_is_valid_with_matched_benchmark():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})
    out = compute(make_input([make_pick("p", "m1")], [sec], make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100})))
    assert out.picks[0].status == PickStatus.VALID and out.picks[0].excess_pp == Decimal(10)
