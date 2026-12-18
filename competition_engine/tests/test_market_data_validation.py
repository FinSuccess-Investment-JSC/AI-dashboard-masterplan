"""validation.py bắt đúng lỗi; calendar.py phân biệt ngày nghỉ / tạm ngừng / thiếu dữ liệu."""
from datetime import date, timedelta
from decimal import Decimal

from competition_engine.domain import (
    ActionType, BenchmarkBasis, BenchmarkSeries, CorporateAction, PriceBar, SecurityData, TradingCalendar,
)
from competition_engine.market_data.calendar import (
    DayKind, calendar_from_prices, classify_day, stale_sessions,
)
from competition_engine.market_data.validation import RawBar, build_bars, validate_benchmark, validate_security

D = date.fromisoformat


def codes(issues):
    return [i.code for i in issues]


def mk_sec(closes: dict, exchange="HOSE", **kw):
    bars = {D(d): PriceBar(D(d), Decimal(str(c))) for d, c in closes.items()}
    return SecurityData("AAA", "AAA", exchange, bars=bars, **kw)


CAL = TradingCalendar([D(f"2030-07-0{i}") for i in (1, 2, 3, 4, 5)])


def test_duplicate_identical_vs_conflicting():
    rows = [RawBar("AAA", D("2030-07-01"), Decimal(100)), RawBar("AAA", D("2030-07-01"), Decimal(100)),
            RawBar("AAA", D("2030-07-02"), Decimal(100)), RawBar("AAA", D("2030-07-02"), Decimal(105))]
    bars, _, issues = build_bars("AAA", rows)
    assert codes(issues) == ["DUPLICATE_ROW", "DUPLICATE_DATE"]
    assert [i.severity for i in issues] == ["warning", "error"]
    assert bars[D("2030-07-02")].close == Decimal(100)       # giữ dòng đầu


def test_nonpositive_or_missing_close_rejected_not_filled():
    rows = [RawBar("AAA", D("2030-07-01"), Decimal(0)), RawBar("AAA", D("2030-07-02"), Decimal(-3)),
            RawBar("AAA", D("2030-07-03"), None), RawBar("AAA", D("2030-07-04"), Decimal(10), open=Decimal(0), adjusted_close=Decimal(-1))]
    bars, _, issues = build_bars("AAA", rows)
    assert list(bars) == [D("2030-07-04")]
    assert codes(issues).count("INVALID_PRICE") == 3
    assert "INVALID_OPEN" in codes(issues) and "INVALID_ADJUSTED_CLOSE" in codes(issues)
    assert bars[D("2030-07-04")].open is None and bars[D("2030-07-04")].adjusted_close is None


def test_suspended_rows_become_suspended_sessions_not_bars():
    _, susp, issues = build_bars("AAA", [RawBar("AAA", D("2030-07-03"), None, status="SUSPENDED")])
    assert susp == frozenset({D("2030-07-03")}) and not issues


def test_missing_sessions_vs_calendar_and_suspension():
    sec = mk_sec({"2030-07-01": 10000, "2030-07-02": 10000, "2030-07-05": 10000}, suspended_sessions=frozenset({D("2030-07-03")}))
    iss = validate_security(sec, CAL, D("2030-07-01"), D("2030-07-05"))
    miss = [i for i in iss if i.code == "MISSING_SESSION"]
    assert len(miss) == 1 and "2030-07-04" in miss[0].message and "2030-07-03" not in miss[0].message    # 03/07 là tạm ngừng, 04/07 là thiếu
    assert "SUSPENDED_SESSIONS" in codes(iss)


def test_bar_on_non_session_flagged():
    sec = mk_sec({"2030-07-01": 10000, "2030-07-06": 10000})     # 06/07 là Chủ nhật, không có trong lịch
    assert "BAR_ON_NON_SESSION" in codes(validate_security(sec, CAL, D("2030-07-01"), D("2030-07-07"), check_missing=False))


def test_unit_suspect_when_prices_look_like_thousand_dong():
    sec = mk_sec({"2030-07-01": 20.05, "2030-07-02": 20.1, "2030-07-03": 20.0})
    assert "UNIT_SUSPECT" in codes(validate_security(sec, CAL, D("2030-07-01"), D("2030-07-05")))
    ok = mk_sec({"2030-07-01": 20050, "2030-07-02": 20100})
    assert "UNIT_SUSPECT" not in codes(validate_security(ok, CAL, D("2030-07-01"), D("2030-07-05")))


def test_unexplained_jump_flagged_and_explained_jump_not():
    sec = mk_sec({"2030-07-01": 100000, "2030-07-02": 50000})        # -50% trong một phiên
    assert "SUSPECTED_CORPORATE_ACTION" in codes(validate_security(sec, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))
    act = CorporateAction("a1", "AAA", ActionType.STOCK_SPLIT, D("2030-07-02"), terms={"share_multiplier": Decimal(2)})
    sec2 = mk_sec({"2030-07-01": 100000, "2030-07-02": 50000}, actions=[act], actions_coverage="COMPLETE")
    assert "SUSPECTED_CORPORATE_ACTION" not in codes(validate_security(sec2, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))


def test_jump_within_exchange_limit_not_flagged():
    sec = mk_sec({"2030-07-01": 100000, "2030-07-02": 106500})       # +6,5% trên HOSE (biên 7%)
    assert "SUSPECTED_CORPORATE_ACTION" not in codes(validate_security(sec, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))
    up = mk_sec({"2030-07-01": 100000, "2030-07-02": 112000}, exchange="HOSE")   # +12% > 7%+1%
    assert "SUSPECTED_CORPORATE_ACTION" in codes(validate_security(up, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))
    hnx = mk_sec({"2030-07-01": 100000, "2030-07-02": 109000}, exchange="HNX")   # +9% <= 10%+1%
    assert "SUSPECTED_CORPORATE_ACTION" not in codes(validate_security(hnx, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))


def test_adjustment_factor_change_without_action_flagged():
    bars = {D("2030-07-01"): PriceBar(D("2030-07-01"), Decimal(10000), adjusted_close=Decimal(10000)),
            D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal(10000), adjusted_close=Decimal(9000))}
    sec = SecurityData("AAA", "AAA", "HOSE", bars=bars)
    assert "ADJUSTMENT_CHANGE_UNEXPLAINED" in codes(validate_security(sec, CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False))


def test_unknown_actions_coverage_warned():
    iss = validate_security(mk_sec({"2030-07-01": 10000}), CAL, D("2030-07-01"), D("2030-07-01"), check_missing=False)
    assert "ACTIONS_COVERAGE_UNKNOWN" in codes(iss)


def test_rights_marked_for_review():
    a = CorporateAction("r1", "AAA", ActionType.RIGHTS, D("2030-07-03"))
    iss = validate_security(mk_sec({"2030-07-01": 10000}, actions=[a], actions_coverage="COMPLETE"), CAL, D("2030-07-01"), D("2030-07-05"), check_missing=False)
    assert "ACTION_NEEDS_REVIEW" in codes(iss)


def test_benchmark_validation():
    assert codes(validate_benchmark(None, CAL, D("2030-07-01"), D("2030-07-05"))) == ["BENCHMARK_MISSING"]
    empty = BenchmarkSeries("X", BenchmarkBasis.PRICE, {})
    assert codes(validate_benchmark(empty, CAL, D("2030-07-01"), D("2030-07-05"))) == ["BENCHMARK_MISSING"]
    bm = BenchmarkSeries("X", BenchmarkBasis.PRICE, {D("2030-07-01"): Decimal(1000), D("2030-07-02"): Decimal(0), D("2030-07-06"): Decimal(1000)})
    c = codes(validate_benchmark(bm, CAL, D("2030-07-01"), D("2030-07-07")))
    assert "INVALID_BENCHMARK_CLOSE" in c and "BENCHMARK_MISSING_SESSION" in c and "BENCHMARK_ON_NON_SESSION" in c


def test_calendar_from_prices_prefers_benchmark_else_majority():
    bm = BenchmarkSeries("X", BenchmarkBasis.PRICE, {D("2030-07-01"): Decimal(1), D("2030-07-02"): Decimal(1)})
    assert calendar_from_prices(bm).sessions == [D("2030-07-01"), D("2030-07-02")]
    a = mk_sec({"2030-07-01": 1, "2030-07-02": 1, "2030-07-03": 1})
    b = SecurityData("BBB", "BBB", "HNX", bars={D("2030-07-01"): PriceBar(D("2030-07-01"), Decimal(1)), D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal(1))})
    cal = calendar_from_prices(None, {"AAA": a, "BBB": b}, min_share=1.0)
    assert cal.sessions == [D("2030-07-01"), D("2030-07-02")]      # 03/07 chỉ có 1/2 mã -> không phải phiên


def test_classify_delisted_and_stale():
    sec = mk_sec({"2030-07-01": 10000, "2030-07-02": 10000}, delisted_on=D("2030-07-04"))
    assert classify_day(D("2030-07-03"), CAL, sec) == DayKind.MISSING_DATA
    assert classify_day(D("2030-07-04"), CAL, sec) == DayKind.DELISTED
    assert stale_sessions(CAL, sec, D("2030-07-05")) == (D("2030-07-02"), 3)
    assert stale_sessions(CAL, mk_sec({}), D("2030-07-05")) is None
