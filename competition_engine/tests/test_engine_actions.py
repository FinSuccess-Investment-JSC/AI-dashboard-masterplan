"""Ca §10 số 7, 8, 9, 10, 11 + đối chiếu adjusted_close, delisting, TOTAL_RETURN coverage."""
from decimal import Decimal

from competition_engine.domain import (
    ActionType, BenchmarkBasis, CashDividendPolicy, CorporateAction, EntryPolicy, PickStatus, ReturnBasis,
)
from competition_engine.engine import compute
from competition_engine.tests.fixtures.engine_builders import (
    D, cash_div, d, make_benchmark, make_input, make_pick, make_rules, make_security, rights, split,
)

PRICES_SPLIT = {"2026-07-01": 100, "2026-08-03": 50, "2026-09-30": 50}
BENCH = {"2026-07-01": 1000, "2026-09-30": 1000}


def one(out, pid="p"):
    return next(p for p in out.picks if p.pick_id == pid)


def run(sec, rules=None, pick=None, bench=None, **kw):
    return compute(make_input([pick or make_pick("p", "m")], [sec], bench, rules=rules, **kw))


def test_7_split_2_for_1_return_zero_not_minus_50():
    sec = make_security("AAA", PRICES_SPLIT, actions=[split("s1", "AAA", "2026-08-03", 2)])
    for basis in (ReturnBasis.PRICE_RETURN, ReturnBasis.TOTAL_RETURN):
        p = one(run(sec, make_rules(return_basis=basis)))
        assert p.status == PickStatus.VALID and p.stock_return == 0, basis
        assert any(f.code == "CORPORATE_ACTION_APPLIED" for f in p.flags)
    # không có sổ action nhưng coverage COMPLETE thì chỉ tin sổ: -50% (nhà cung cấp phải khai action)
    naked = make_security("AAA", PRICES_SPLIT, coverage="UNKNOWN")
    p = one(run(naked))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "SUSPECT_UNRECORDED_ACTION" for f in p.flags)
    assert p.stock_return is None


def test_7b_bonus_shares_multiplier_and_split_with_later_gain():
    bonus = CorporateAction("b1", "AAA", ActionType.BONUS_SHARES, d("2026-08-03"), terms={"share_multiplier": D("1.2")})
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 90, "2026-09-30": 99}, actions=[bonus])
    p = one(run(sec))
    assert p.stock_return == Decimal("0.188")   # 1.2 * 99 / 100 - 1


def test_8_cash_dividend_price_vs_total_no_double_count():
    prices = {"2026-07-01": 100, "2026-08-03": 95, "2026-09-30": 95}
    sec = make_security("AAA", prices, actions=[cash_div("c1", "AAA", "2026-08-03", 5)])
    price = one(run(sec, make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    total_held = one(run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN,
                                         cash_dividend_policy=CashDividendPolicy.CASH_HELD)))
    total_re = one(run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN,
                                       cash_dividend_policy=CashDividendPolicy.REINVEST)))
    assert price.stock_return == Decimal("-0.05")
    assert total_held.stock_return == 0                         # (95 + 5)/100 - 1, cổ tức chỉ tính một lần
    assert abs(total_re.stock_return) < Decimal("1e-25")        # (1 + 5/95) * 95 / 100 - 1
    # cổ tức tính trên cả pick đã có split cùng ngày: units trước sự kiện nhận cổ tức
    sec2 = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 50, "2026-09-30": 50},
                         actions=[cash_div("c1", "AAA", "2026-08-03", 4), split("s1", "AAA", "2026-08-03", 2)])
    p = one(run(sec2, make_rules(return_basis=ReturnBasis.TOTAL_RETURN)))
    assert p.stock_return == Decimal("0.04")                    # 2*50 + 4 = 104
    # cổ tức ngày vào không tính (đã ex), cổ tức sau as_of không tính
    sec3 = make_security("AAA", {"2026-07-01": 100, "2026-09-29": 95, "2026-09-30": 95}, actions=[cash_div("c0", "AAA", "2026-07-01", 5), cash_div("c9", "AAA", "2026-09-30", 1)])
    p = one(run(sec3, make_rules(return_basis=ReturnBasis.TOTAL_RETURN), as_of="2026-09-29"))
    assert p.status == PickStatus.VALID and p.stock_return == Decimal("-0.05")   # cổ tức 30/09 sau as_of 29/09 không tính


def test_8b_total_return_series_includes_cash():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-07-02": 95}, actions=[cash_div("c1", "AAA", "2026-07-02", 5)])
    out = run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN), as_of="2026-07-02")
    assert [x.stock_wealth for x in out.series["p"]] == [Decimal(100), Decimal(100)]


def test_9_rights_without_method_is_review_not_guessed():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 90, "2026-09-30": 95}, actions=[rights("r1", "AAA", "2026-08-03")])
    p = one(run(sec, bench=make_benchmark(BENCH)))
    assert p.status == PickStatus.REVIEW_REQUIRED and not p.official and p.rank is None
    assert p.stock_return is None and p.metric_value is None
    assert any(f.code == "RIGHTS_UNVERIFIED" for f in p.flags)
    # RIGHTS ngoài cửa sổ nắm giữ (trước ngày vào / sau as_of) thì không ảnh hưởng
    before = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 95}, actions=[rights("r1", "AAA", "2026-06-15")])
    assert one(run(before)).status == PickStatus.VALID
    after = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 95}, actions=[rights("r1", "AAA", "2026-09-15")])
    assert one(run(after, as_of="2026-08-03")).status == PickStatus.VALID


def test_9b_other_unsupported_actions_and_unverified():
    for t in (ActionType.SPINOFF, ActionType.MERGER, ActionType.DELISTING):
        a = CorporateAction("x", "AAA", t, d("2026-08-03"))
        sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 90, "2026-09-30": 95}, actions=[a])
        p = one(run(sec))
        assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == f"{t.value}_UNVERIFIED" for f in p.flags)
    unverified = CorporateAction("u", "AAA", ActionType.STOCK_SPLIT, d("2026-08-03"), terms={"share_multiplier": 2}, verified=False)
    sec = make_security("AAA", PRICES_SPLIT, actions=[unverified])
    p = one(run(sec))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "ACTION_UNVERIFIED" for f in p.flags)
    bad = CorporateAction("b", "AAA", ActionType.STOCK_SPLIT, d("2026-08-03"), terms={})
    assert one(run(make_security("AAA", PRICES_SPLIT, actions=[bad]))).status == PickStatus.REVIEW_REQUIRED


def test_delisted_in_window_review():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 95}, delisted_on="2026-08-20")
    p = one(run(sec))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "DELISTING_UNVERIFIED" for f in p.flags)
    assert not any(f.code == "DELISTING_UNVERIFIED" for f in one(run(sec, as_of="2026-08-19")).flags)


def test_10_manual_entry_price_consistent_basis():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120},
                        adjusted={"2026-07-01": 50, "2026-09-30": 120})        # vendor điều chỉnh 2:1 ở giữa nhưng không khai action
    bench = make_benchmark(BENCH)
    # 1) thể lệ không cho manual -> bỏ qua, dùng close
    p = one(run(sec, make_rules(), make_pick("p", "m", official_entry_price=D(90)), bench))
    assert p.entry_price == D(100) and p.entry_price_source == "CLOSE"
    assert any(f.code == "MANUAL_PRICE_IGNORED" for f in p.flags)
    # 2) manual RAW: lợi suất tính từ giá manual, benchmark không so giả tạo
    rules = make_rules(allow_manual_entry_price=True)
    clean = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})
    p = one(run(clean, rules, make_pick("p", "m", official_entry_price=D(80), entry_price_source="Thể lệ"), bench))
    assert p.entry_price == D(80) and p.entry_price_source == "Thể lệ"
    assert p.stock_return == Decimal("0.5") and p.benchmark_return is None and p.excess_pp is None
    assert "benchmark_return" in p.unavailable and p.status == PickStatus.VALID
    # manual bằng close thì benchmark vẫn so được
    p = one(run(clean, rules, make_pick("p", "m", official_entry_price=D(100)), bench))
    assert p.stock_return == Decimal("0.2") and p.benchmark_return == 0
    # 3) manual khai theo giá điều chỉnh -> quy đổi về raw bằng close/adjusted tại phiên vào
    adj_clean = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120}, adjusted={"2026-07-01": 100, "2026-09-30": 120})
    adj_conv = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120}, adjusted={"2026-07-01": 50, "2026-09-30": 60})
    p = one(run(adj_conv, rules, make_pick("p", "m", official_entry_price=D(40), entry_price_basis="ADJUSTED"), bench))
    assert p.entry_price == D(80)                       # 40 * 100/50
    assert p.stock_return == Decimal("0.5") and any(f.code == "MANUAL_ENTRY_CONVERTED" for f in p.flags)
    # 4) khai ADJUSTED nhưng không có adjusted_close để quy đổi -> REVIEW, không trộn basis
    p = one(run(clean, rules, make_pick("p", "m", official_entry_price=D(40), entry_price_basis="ADJUSTED"), bench))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "MANUAL_PRICE_BASIS_UNKNOWN" for f in p.flags)
    assert p.entry_price is None and p.stock_return is None
    assert adj_clean  # (fixture dùng cho đọc giả)


def test_vendor_adjusted_close_change_unexplained_flags_unverified_adjustment():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 100, "2026-09-30": 110},
                        adjusted={"2026-07-01": 100, "2026-08-03": 98, "2026-09-30": 107.8})
    p = one(run(sec))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "UNVERIFIED_ADJUSTMENT" for f in p.flags)
    # được giải thích bởi sổ action -> không cờ; và KHÔNG dùng adjusted_close làm total return
    explained = make_security("AAA", {"2026-07-01": 100, "2026-08-03": 98, "2026-09-30": 98},
                              actions=[cash_div("c", "AAA", "2026-08-03", 2)],
                              adjusted={"2026-07-01": 98, "2026-08-03": 98, "2026-09-30": 98})
    p = one(run(explained, make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    assert p.status == PickStatus.VALID and p.stock_return == Decimal("-0.02")   # raw, không phải adj (0%)


def test_11_basis_mismatch_no_official_excess_by_default():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    bench = make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100}, basis=BenchmarkBasis.PRICE)
    rules = make_rules(return_basis=ReturnBasis.TOTAL_RETURN, benchmark_basis=BenchmarkBasis.PRICE)
    p = one(run(sec, rules, bench=bench))      # coverage COMPLETE
    assert p.stock_return == Decimal("0.15") and p.benchmark_return == Decimal("0.10")
    assert p.excess_pp is None and p.relative_return is None
    assert any(f.code == "BASIS_MISMATCH" for f in p.flags) and p.official     # raw vẫn official
    assert all(s.excess_pp is None for s in compute(make_input([make_pick("p", "m")], [sec], bench, rules=rules)).series["p"])
    # xếp hạng theo excess -> không official vì mismatch
    from competition_engine.domain import RankingMetric
    rules_x = make_rules(return_basis=ReturnBasis.TOTAL_RETURN, benchmark_basis=BenchmarkBasis.PRICE,
                         ranking_metric=RankingMetric.EXCESS_RETURN_PPT)
    p = one(run(sec, rules_x, bench=bench))
    assert not p.official and p.status == PickStatus.REVIEW_REQUIRED
    # admin cho phép -> tính excess nhưng gắn nhãn
    rules_ok = make_rules(return_basis=ReturnBasis.TOTAL_RETURN, benchmark_basis=BenchmarkBasis.PRICE,
                          allow_basis_mismatch_excess=True)
    p = one(run(sec, rules_ok, bench=bench))
    assert p.excess_pp == Decimal(5) and any(f.code == "BASIS_MISMATCH" for f in p.flags)


def test_total_return_needs_complete_action_coverage():
    sec = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115}, coverage="UNKNOWN")
    p = one(run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN)))
    assert p.status == PickStatus.REVIEW_REQUIRED and any(f.code == "TOTAL_RETURN_UNVERIFIED" for f in p.flags)
    # PRICE_RETURN với coverage UNKNOWN: vẫn tính, chỉ có cờ info
    p = one(run(sec, make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    assert p.status == PickStatus.VALID and any(f.code == "ACTIONS_COVERAGE_UNKNOWN" and f.severity == "info" for f in p.flags)


def test_unverified_cash_dividend_ignored_in_price_return_but_blocks_total_return():
    """Dữ liệu thật 18/12/2026: cổ tức tiền (nguồn VND chưa xác minh) không được chặn pick PRICE_RETURN; TOTAL_RETURN vẫn cần xác minh."""
    prices = {"2026-07-01": 100, "2026-08-03": 95, "2026-09-30": 95}
    div = CorporateAction("c1", "AAA", ActionType.CASH_DIVIDEND, d("2026-08-03"), terms={"cash_per_share": 5}, verified=False)
    sec = make_security("AAA", prices, actions=[div])
    price = one(run(sec, make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    assert price.status == PickStatus.VALID and price.stock_return == D("-0.05")
    total = one(run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN)))
    assert total.status == PickStatus.REVIEW_REQUIRED


def test_unverified_stock_split_still_needs_review_in_price_return():
    sec = make_security("AAA", PRICES_SPLIT, actions=[CorporateAction("s9", "AAA", ActionType.STOCK_SPLIT, d("2026-08-03"), terms={"share_multiplier": 2}, verified=False)])
    assert one(run(sec, make_rules(return_basis=ReturnBasis.PRICE_RETURN))).status == PickStatus.REVIEW_REQUIRED


def test_rights_issue_terp_adjustment_when_verified():
    """Quyền mua đã xác minh: điều chỉnh TERP (không giả định mua thêm). SCL thật: giá thô -10,9% nhưng sau điều chỉnh ~ -3,4%."""
    prices = {"2026-07-01": 100, "2026-08-03": 94, "2026-09-30": 94}      # ex 3/8: cum 100 -> TERP 92,5 (r=20%, K=50)
    ev = CorporateAction("r1", "AAA", ActionType.RIGHTS, d("2026-08-03"), terms={"ratio_pct": D("20"), "subscription_price": D("50")}, verified=True)
    p = one(run(make_security("AAA", prices, actions=[ev]), make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    m = D(100) * D("1.2") / (D(100) + D("0.2") * D(50))                        # 120/110
    assert p.status == PickStatus.VALID
    assert abs(p.stock_return - (D(94) * m / D(100) - 1)) < D("1e-12")
    assert p.stock_return > D("0.025")                                         # đổi chiều so với giá thô -6%


def test_rights_issue_unverified_or_bad_terms_needs_review():
    prices = {"2026-07-01": 100, "2026-08-03": 94, "2026-09-30": 94}
    good = {"ratio_pct": D("20"), "subscription_price": D("50")}
    for terms, verified in ((good, False), ({"ratio_pct": D("20")}, True), ({"ratio_pct": D("20"), "subscription_price": D("100")}, True)):
        ev = CorporateAction("r1", "AAA", ActionType.RIGHTS, d("2026-08-03"), terms=terms, verified=verified)
        assert one(run(make_security("AAA", prices, actions=[ev]))).status == PickStatus.REVIEW_REQUIRED, (terms, verified)


def test_same_day_bonus_and_stock_dividend_add_not_compound():
    """HDB thật 09/10/2026: thưởng 100:5 + cổ tức 100:25 cùng ngày ex = 100:30 (hệ số 1,30), không phải 1,05*1,25 = 1,3125."""
    prices = {"2026-07-01": 130, "2026-08-03": 100, "2026-09-30": 100}
    acts = [CorporateAction("b", "AAA", ActionType.BONUS_SHARES, d("2026-08-03"), terms={"share_multiplier": D("1.05")}),
            CorporateAction("s", "AAA", ActionType.STOCK_DIVIDEND, d("2026-08-03"), terms={"share_multiplier": D("1.25")})]
    p = one(run(make_security("AAA", prices, actions=acts), make_rules(return_basis=ReturnBasis.PRICE_RETURN)))
    assert p.status == PickStatus.VALID and p.stock_return == 0          # 1,30 * 100 / 130 - 1 = 0


def test_total_return_includes_verified_cash_dividend_nt2_like():
    """NT2 thật: giá vào 22.300, cổ tức 1.000đ ngày ex, giá cuối 22.750 => (giá cuối + 1.000)/22.300 - 1 (CASH_HELD): chênh so với giá thô đúng bằng 1.000/22.300."""
    from datetime import date as _d, timedelta as _td
    prices, day = {}, _d(2026, 10, 2)
    while day <= _d(2026, 12, 17):
        if day.weekday() < 5:
            prices[day.isoformat()] = 22300 if day < _d(2026, 10, 29) else (22750 if day == _d(2026, 12, 17) else 22900)
        day += _td(days=1)
    div = CorporateAction("c", "NT2", ActionType.CASH_DIVIDEND, d("2026-10-29"), terms={"cash_per_share": D(1000)}, verified=True)
    sec = make_security("NT2", prices, actions=[div], coverage="COMPLETE")
    total = one(run(sec, make_rules(return_basis=ReturnBasis.TOTAL_RETURN, entry_policy=EntryPolicy.PRIOR_FRIDAY_CLOSE, end_date=d("2026-12-31")), pick=make_pick("p", "m", "NT2", sub="2026-10-06"), as_of="2026-12-17"))
    assert total.status == PickStatus.VALID and abs(total.stock_return - ((total.end_price + 1000) / D(22300) - 1)) < D("1e-12") and total.end_price in (D(22750), D(22900))
    price = one(run(sec, make_rules(return_basis=ReturnBasis.PRICE_RETURN, entry_policy=EntryPolicy.PRIOR_FRIDAY_CLOSE, end_date=d("2026-12-31")), pick=make_pick("p", "m", "NT2", sub="2026-10-06"), as_of="2026-12-17"))
    assert abs(price.stock_return - (price.end_price / D(22300) - 1)) < D("1e-12") and total.stock_return - price.stock_return == D(1000) / D(22300)   # chênh đúng cổ tức/giá vào
