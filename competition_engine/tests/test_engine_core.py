"""Ca kiểm thử §10 số 1, 2, 4, 5, 6, 12, 14, 18, 19 + chỉ số cơ bản (engine)."""
from datetime import date
from decimal import Decimal

import pytest

from competition_engine.domain import EntryPolicy, EntryStatus, PickStatus, RankingMetric
from competition_engine.engine import compute, resolve_entry
from competition_engine.tests.fixtures.engine_builders import (
    D, cash_div, d, make_benchmark, make_input, make_pick, make_rules, make_security, weekday_calendar,
)


def by_id(out, pid):
    return next(p for p in out.picks if p.pick_id == pid)


def simple_input(**kw):
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    bench = make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100})
    return make_input([make_pick("p1", "m1")], [sec], bench, **kw)


def test_1_stock_return_15pct():
    out = compute(simple_input())
    p = by_id(out, "p1")
    assert p.status == PickStatus.VALID and p.official
    assert p.entry_price == D(100) and p.end_price == D(115)
    assert p.stock_return == Decimal("0.15")


def test_2_benchmark_excess_relative():
    p = by_id(compute(simple_input()), "p1")
    assert p.benchmark_return == Decimal("0.10")
    assert p.excess_pp == Decimal("5")
    assert abs(p.relative_return - (Decimal("1.15") / Decimal("1.10") - 1)) < Decimal("1e-25")
    assert abs(p.relative_return - Decimal("0.0454545")) < Decimal("1e-6")


def test_holding_sessions_vs_days():
    p = by_id(compute(simple_input()), "p1")
    assert p.holding_sessions == 65   # 13 tuần x 5 phiên, theo lịch phiên
    assert p.holding_days == 91       # ngày lịch
    assert p.entry_session == d("2026-07-01") and p.valuation_session == d("2026-09-30")
    assert p.price_session == d("2026-09-30")


def test_4_staggered_entries_use_own_benchmark_windows():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 120, "2026-09-30": 150})
    bench = make_benchmark({"2026-07-01": 1000, "2026-08-03": 1200, "2026-09-30": 1260})
    picks = [make_pick("early", "m1", sub="2026-07-01"), make_pick("late", "m2", sub="2026-08-03")]
    out = compute(make_input(picks, [sec], bench))
    e, l = by_id(out, "early"), by_id(out, "late")
    assert e.stock_return == Decimal("0.5") and e.benchmark_return == Decimal("0.26")
    assert l.stock_return == Decimal("0.25") and l.benchmark_return == Decimal("0.05")
    assert e.excess_pp == Decimal("24") and l.excess_pp == Decimal("20")
    assert e.holding_sessions > l.holding_sessions


def test_5_non_trading_submission_resolves_per_policy():
    cal = weekday_calendar()
    sec = make_security("AAA", {"2026-07-03": 100, "2026-07-06": 105, "2026-07-07": 110})
    rules_same = make_rules(entry_policy=EntryPolicy.SAME_DAY_CLOSE)
    rules_next = make_rules(entry_policy=EntryPolicy.NEXT_SESSION_CLOSE)
    fri, sat = make_pick("f", "m", sub="2026-07-03"), make_pick("s", "m", sub="2026-07-04")
    r = resolve_entry(fri, rules_same, cal, sec)
    assert r[:3] == (EntryStatus.RESOLVED, d("2026-07-03"), D(100))
    r = resolve_entry(fri, rules_next, cal, sec)  # ngày đề xuất là phiên -> phiên kế tiếp
    assert r[:3] == (EntryStatus.RESOLVED, d("2026-07-06"), D(105))
    for rules in (rules_same, rules_next):          # ngày nghỉ -> phiên đầu tiên sau đó, có lý do
        st, es, ep, reason, _ = resolve_entry(sat, rules, cal, sec)
        assert (st, es, ep) == (EntryStatus.RESOLVED, d("2026-07-06"), D(105))
        assert "không phải phiên giao dịch" in reason
    # ngày lễ ở giữa tuần
    cal_h = weekday_calendar(holidays=["2026-07-06"])
    st, es, _, reason, _ = resolve_entry(make_pick("h", "m", sub="2026-07-06"), rules_same, cal_h, sec)
    assert es == d("2026-07-07") and "kế tiếp" in reason


def test_6_after_end_ineligible_and_entry_on_end_session_zero():
    sec = make_security("AAA", {"2026-09-30": 100, "2026-10-01": 500, "2026-10-02": 900})
    bench = make_benchmark({"2026-09-30": 1000, "2026-10-01": 2000})
    # SAME_DAY: nộp đúng phiên cuối -> vào ngày cuối, 0 phiên, 0%
    out = compute(make_input([make_pick("end", "m1", sub="2026-09-30")], [sec], bench, as_of="2026-12-31"))
    p = by_id(out, "end")
    assert p.status == PickStatus.VALID
    assert p.holding_sessions == 0 and p.holding_days == 0
    assert p.stock_return == Decimal(0) and p.stock_return is not None
    assert p.excess_pp == Decimal(0) and p.volatility is None and p.max_drawdown == Decimal(0)
    assert out.effective_as_of == d("2026-09-30")       # không chạy tới ngày yêu cầu, không dùng giá sau cutoff
    assert out.end_session == d("2026-09-30")
    assert len(out.series["end"]) == 1 and out.series["end"][0].stock_wealth == Decimal(100)
    # NEXT_SESSION: nộp phiên cuối -> phiên vào sau ngày kết thúc -> INELIGIBLE
    rules = make_rules(entry_policy=EntryPolicy.NEXT_SESSION_CLOSE)
    out = compute(make_input([make_pick("late", "m1", sub="2026-09-30"), make_pick("sat", "m2", sub="2026-10-03")],
                             [sec], bench, rules=rules, as_of="2026-12-31"))
    for pid in ("late", "sat"):
        p = by_id(out, pid)
        assert p.status == PickStatus.INELIGIBLE and p.entry_status == EntryStatus.INELIGIBLE
        assert p.stock_return is None and p.rank is None


def test_effective_as_of_min_of_requested_end_and_data():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-14": 110})
    out = compute(make_input([make_pick("p", "m")], [sec], None, as_of="2026-09-30"))
    assert out.effective_as_of == d("2026-08-14")        # phiên cuối có dữ liệu
    assert any(w.code == "AS_OF_ADJUSTED" for w in out.warnings)
    out = compute(make_input([make_pick("p", "m")], [sec], None, as_of="2026-08-01"))
    assert out.effective_as_of == d("2026-08-01")
    # as_of 01/08 (thứ Bảy) -> phiên định giá 31/07 không có giá, max_stale=0 -> REVIEW, không backfill
    assert by_id(out, "p").status == PickStatus.REVIEW_REQUIRED and out.price_session == d("2026-07-31")
    out = compute(make_input([make_pick("p", "m")], [sec], None, as_of="2026-12-31", last_available_session=d("2026-08-03")))
    assert out.effective_as_of == d("2026-08-03")


def test_as_of_before_end_does_not_use_later_prices():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 110, "2026-09-30": 400})
    out = compute(make_input([make_pick("p", "m")], [sec], None, as_of="2026-08-03"))
    p = by_id(out, "p")
    assert p.end_price == D(110) and p.stock_return == Decimal("0.1")


def test_12_missing_entry_is_null_and_zero_is_valid():
    sec = make_security("AAA", {"2026-06-30": 90, "2026-07-02": 100, "2026-09-30": 100})   # thiếu giá 01/07
    zero = make_security("BBB", {"2026-07-01": 50, "2026-09-30": 50})
    picks = [make_pick("miss", "m1", sid="AAA"), make_pick("zero", "m2", sid="BBB")]
    out = compute(make_input(picks, [sec, zero], None))
    miss, z = by_id(out, "miss"), by_id(out, "zero")
    assert miss.status == PickStatus.PENDING and miss.entry_status == EntryStatus.MISSING_ENTRY
    assert miss.entry_price is None and miss.stock_return is None and "stock_return" in miss.unavailable
    assert not miss.official and miss.rank is None                # không backfill bằng giá 30/06
    assert z.status == PickStatus.VALID and z.stock_return == Decimal(0) and z.official and z.rank == 1


def test_entry_not_reached_is_pending():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-07-15": 110})
    out = compute(make_input([make_pick("f", "m", sub="2026-09-01")], [sec], None, as_of="2026-07-15"))
    p = by_id(out, "f")
    assert p.status == PickStatus.PENDING and p.entry_status == EntryStatus.PENDING
    assert p.entry_session == d("2026-09-01") and p.entry_price is None


def test_14_missing_benchmark_raw_valid_excess_null():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    out = compute(make_input([make_pick("p", "m")], [sec], None))
    p = by_id(out, "p")
    assert p.status == PickStatus.VALID and p.official and p.rank == 1 and p.metric_value == Decimal("0.1500")
    assert p.benchmark_return is None and p.excess_pp is None and p.relative_return is None
    assert {"benchmark_return", "excess_pp", "relative_return"} <= set(p.unavailable)
    assert any(f.code == "BENCHMARK_MISSING" for f in p.flags)
    # benchmark thiếu đúng phiên cuối: vẫn raw hợp lệ
    bench = make_benchmark({"2026-07-01": 1000})
    p = by_id(compute(make_input([make_pick("p", "m")], [sec], bench)), "p")
    assert p.official and p.excess_pp is None and "30/09/2026" in p.unavailable["excess_pp"]
    # nếu thể lệ xếp hạng theo excess thì không official khi thiếu benchmark
    rules = make_rules(ranking_metric=RankingMetric.EXCESS_RETURN_PPT)
    p = by_id(compute(make_input([make_pick("p", "m")], [sec], None, rules=rules)), "p")
    assert p.stock_return == Decimal("0.15") and not p.official and p.rank is None
    assert p.status == PickStatus.PENDING and p.metric_value is None


def test_benchmark_id_or_basis_mismatch_with_rules_is_unusable():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    bench = make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100}, benchmark_id="HNX")
    out = compute(make_input([make_pick("p", "m")], [sec], bench))
    assert by_id(out, "p").excess_pp is None and any(w.code == "BENCHMARK_ID_MISMATCH" for w in out.warnings)


def test_18_same_ticker_independent_picks():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 130, "2026-09-30": 156})
    bench = make_benchmark({"2026-07-01": 1000, "2026-08-03": 1100, "2026-09-30": 1210})
    picks = [make_pick("a", "m1", sub="2026-07-01"), make_pick("b", "m2", sub="2026-08-03"),
             make_pick("c", "m3", sub="2026-07-01")]
    out = compute(make_input(picks, [sec], bench))
    a, b, c = by_id(out, "a"), by_id(out, "b"), by_id(out, "c")
    assert a.stock_return == Decimal("0.56") and b.stock_return == Decimal("0.2")
    assert a.benchmark_return == Decimal("0.21") and b.benchmark_return == Decimal("0.1")
    assert a.entry_session != b.entry_session
    assert a.stock_return == c.stock_return and a.rank == c.rank == 1 and b.rank == 2
    assert {m.member_id for m in out.members} == {"m1", "m2", "m3"}


def test_19_future_action_does_not_change_earlier_window_and_is_reproducible():
    prices = {"2026-07-01": 100, "2026-08-14": 110, "2026-09-30": 120}
    base = make_security("AAA", prices)
    with_future = make_security("AAA", prices, actions=[cash_div("c1", "AAA", "2026-09-10", 2)])
    ins = lambda s: make_input([make_pick("p", "m")], [s], None, as_of="2026-08-14")  # noqa: E731
    o1, o2, o3 = compute(ins(base)), compute(ins(with_future)), compute(ins(with_future))
    p1, p2 = by_id(o1, "p"), by_id(o2, "p")
    assert (p1.stock_return, p1.end_price, p1.status, p1.holding_sessions) == \
           (p2.stock_return, p2.end_price, p2.status, p2.holding_sessions)
    assert o2.series == o1.series == o3.series
    assert by_id(o3, "p").flags == p2.flags
    # cùng action nhưng as_of sau ex_date thì mới tác động (TOTAL_RETURN)
    from competition_engine.domain import ReturnBasis
    rules = make_rules(return_basis=ReturnBasis.TOTAL_RETURN)
    o = compute(make_input([make_pick("p", "m")], [with_future], None, rules=rules, as_of="2026-09-30"))
    assert by_id(o, "p").stock_return == Decimal("0.22")   # (120 + 2)/100 - 1


def test_series_normalized_100_at_entry_with_no_pre_entry_points():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-07-02": 110, "2026-07-03": 99, "2026-07-06": 121})
    bench = make_benchmark({"2026-07-01": 1000, "2026-07-02": 1010, "2026-07-03": 1020, "2026-07-06": 1030})
    out = compute(make_input([make_pick("p", "m", sub="2026-07-03")], [sec], bench, as_of="2026-07-06"))
    pts = out.series["p"]
    assert [x.session for x in pts] == [d("2026-07-03"), d("2026-07-06")]       # không có điểm trước entry
    assert pts[0].stock_wealth == Decimal(100) and pts[0].benchmark_wealth == Decimal(100)
    assert pts[0].holding_index == 0 and pts[1].holding_index == 1
    assert abs(pts[1].stock_wealth - Decimal(12100) / 99) < Decimal("1e-20")
    assert abs(pts[1].raw_return - (Decimal(121) / 99 - 1)) < Decimal("1e-20")
    assert pts[1].drawdown == Decimal(0) and pts[1].excess_pp is not None


def test_drawdown_and_volatility():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-07-02": 120, "2026-07-03": 90, "2026-07-06": 99})
    out = compute(make_input([make_pick("p", "m")], [sec], None, as_of="2026-07-06"))
    p = by_id(out, "p")
    assert p.max_drawdown == Decimal(90) / 120 - 1             # -25%
    assert p.volatility is not None and p.volatility > 0
    assert [round(x.drawdown, 6) for x in out.series["p"]] == [0, 0, round(Decimal(-0.25), 6), round(Decimal(99) / 120 - 1, 6)]
    # một return ngày -> volatility None, không phải 0
    sec2 = make_security("AAA", {"2026-07-01": 100, "2026-07-02": 120})
    p2 = by_id(compute(make_input([make_pick("p", "m")], [sec2], None, as_of="2026-07-02")), "p")
    assert p2.volatility is None and "volatility" in p2.unavailable


def test_admin_withdrawn_and_ineligible_exchange_and_deadline():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 110})
    picks = [
        make_pick("w", "m1", admin_status=PickStatus.WITHDRAWN, admin_reason="Thành viên rút"),
        make_pick("x", "m2", exchange="NASDAQ"),
        make_pick("late", "m3", sub="2026-07-01"),
    ]
    rules = make_rules(submission_deadline=d("2026-06-30"))
    out = compute(make_input(picks, [sec], None, rules=rules))
    assert by_id(out, "w").status == PickStatus.WITHDRAWN and "Thành viên rút" in by_id(out, "w").flags[0].message
    assert by_id(out, "x").status == PickStatus.INELIGIBLE
    assert by_id(out, "late").status == PickStatus.INELIGIBLE
    assert out.summary["picks"] == 3 and out.summary["excluded"] == 1 and out.summary["ineligible"] == 2


def test_duplicate_pick_id_rejected():
    sec = make_security("AAA", {"2026-07-01": 100})
    with pytest.raises(ValueError):
        compute(make_input([make_pick("p", "m1"), make_pick("p", "m2")], [sec], None))


def test_unknown_security_is_pending_missing_entry():
    out = compute(make_input([make_pick("p", "m", sid="ZZZ")], [], None))
    p = by_id(out, "p")
    assert p.status == PickStatus.PENDING and p.entry_status == EntryStatus.MISSING_ENTRY


def test_resolve_entry_statuses_standalone():
    cal = weekday_calendar()
    rules = make_rules()
    sec = make_security("AAA", {"2026-07-01": 100})
    assert resolve_entry(make_pick("p", "m", sub="2026-10-05"), rules, cal, sec)[0] == EntryStatus.INELIGIBLE
    assert resolve_entry(make_pick("p", "m", sub="2026-07-08"), rules, cal, sec)[0] == EntryStatus.MISSING_ENTRY
    assert resolve_entry(make_pick("p", "m", sub="2026-07-08"), rules, cal, sec, as_of=d("2026-07-02"))[0] == EntryStatus.PENDING
    assert resolve_entry(make_pick("p", "m", sub="2026-07-01"), rules, cal, None)[0] == EntryStatus.MISSING_ENTRY
    # lịch kết thúc trước end_date: chưa biết phiên vào -> PENDING chứ không INELIGIBLE
    short = weekday_calendar(end="2026-07-10")
    st, es, _, _, _ = resolve_entry(make_pick("p", "m", sub="2026-07-10"),
                                    make_rules(entry_policy=EntryPolicy.NEXT_SESSION_CLOSE), short, sec)
    assert st == EntryStatus.PENDING and es is None


def test_compute_is_pure_and_uses_decimal_only():
    import copy
    inp = simple_input()
    snapshot = copy.deepcopy(inp)
    out = compute(inp)
    assert inp.picks == snapshot.picks and inp.securities == snapshot.securities and inp.benchmark == snapshot.benchmark
    p = by_id(out, "p1")
    for name in ("entry_price", "end_price", "stock_return", "benchmark_return", "excess_pp", "relative_return",
                 "max_drawdown", "metric_value"):
        assert isinstance(getattr(p, name), Decimal), name
    assert compute(simple_input()).picks == out.picks            # tái lập
