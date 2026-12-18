"""Ca §10 số 3, 15, 16 (+ ONE_PICK_PER_MEMBER, summary)."""
from decimal import Decimal

from competition_engine.domain import MemberAggregation, PickStatus, RankingMetric
from competition_engine.engine import compute
from competition_engine.tests.fixtures.engine_builders import (
    D, d, make_benchmark, make_input, make_pick, make_rules, make_security,
)


def close(a, b, tol="1e-20"):
    return abs(a - b) < Decimal(tol)


def by_id(out, pid):
    return next(p for p in out.picks if p.pick_id == pid)


def mem(out, mid):
    return next(m for m in out.members if m.member_id == mid)


def test_3_raw_vs_excess_ranking_differ():
    # A thắng raw (+15 > +12) nhưng B thắng excess: hai pick vào ngày khác nhau nên benchmark cửa sổ riêng
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    b = make_security("BBB", {"2026-08-03": 100, "2026-09-30": 112})
    bench = make_benchmark({"2026-07-01": 1000, "2026-08-03": 1134.020618556701, "2026-09-30": 1100})
    picks = [make_pick("A", "mA", sid="AAA", sub="2026-07-01"), make_pick("B", "mB", sid="BBB", sub="2026-08-03")]
    raw = compute(make_input(picks, [a, b], bench, rules=make_rules(ranking_metric=RankingMetric.RAW_RETURN)))
    exc = compute(make_input(picks, [a, b], bench, rules=make_rules(ranking_metric=RankingMetric.EXCESS_RETURN_PPT)))
    rel = compute(make_input(picks, [a, b], bench, rules=make_rules(ranking_metric=RankingMetric.RELATIVE_RETURN)))
    assert (by_id(raw, "A").rank, by_id(raw, "B").rank) == (1, 2)
    assert by_id(raw, "A").stock_return == Decimal("0.15") and by_id(raw, "B").stock_return == Decimal("0.12")
    assert by_id(exc, "B").excess_pp > by_id(exc, "A").excess_pp
    assert (by_id(exc, "A").rank, by_id(exc, "B").rank) == (2, 1)
    assert (by_id(rel, "A").rank, by_id(rel, "B").rank) == (2, 1)
    assert raw.picks[0].pick_id == "A" and exc.picks[0].pick_id == "B"          # thứ tự hiển thị theo rank


def test_3b_exact_numbers_raw_vs_excess():
    # Số đúng như spec: A +15%/bench +10% => +5pp ; B +12%/bench -3% => +15pp
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 115})
    b = make_security("BBB", {"2026-07-02": 100, "2026-09-30": 112})
    # B: benchmark 1134.02.. (02/07) -> 1100 (30/09) = -3%
    bench = make_benchmark({"2026-07-01": 1000, "2026-07-02": Decimal("1134.020618556701030927835052"),
                            "2026-09-30": 1100})
    picks = [make_pick("A", "mA", sid="AAA", sub="2026-07-01"), make_pick("B", "mB", sid="BBB", sub="2026-07-02")]
    out = compute(make_input(picks, [a, b], bench))
    assert by_id(out, "A").excess_pp == Decimal(5)
    assert abs(by_id(out, "B").benchmark_return - Decimal("-0.03")) < Decimal("1e-20")
    assert abs(by_id(out, "B").excess_pp - Decimal(15)) < Decimal("1e-17")


def test_15_member_score_is_mean_of_picks_and_incomplete_is_provisional():
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})        # +20%
    b = make_security("BBB", {"2026-08-03": 200, "2026-09-30": 180})        # -10%
    c = make_security("CCC", {"2026-07-01": 10, "2026-09-30": 11})          # +10% (thành viên khác)
    bench = make_benchmark({"2026-07-01": 1000, "2026-08-03": 1050, "2026-09-30": 1100})
    picks = [make_pick("p1", "m1", sid="AAA", sub="2026-07-01"), make_pick("p2", "m1", sid="BBB", sub="2026-08-03"),
             make_pick("p3", "m2", sid="CCC", sub="2026-07-01")]
    out = compute(make_input(picks, [a, b, c], bench))
    m1, m2 = mem(out, "m1"), mem(out, "m2")
    assert m1.raw_mean == Decimal("0.05") and m1.metric_value == Decimal("0.0500")     # (0.2 - 0.1)/2
    assert m1.status == "OFFICIAL" and m1.count_total == 2 and m1.count_valid == 2
    assert m1.best_pick_id == "p1" and m1.worst_pick_id == "p2"
    ex1 = by_id(out, "p1").excess_pp
    ex2 = by_id(out, "p2").excess_pp
    assert close(m1.excess_mean_pp, (ex1 + ex2) / 2)
    assert m1.win_rate_vs_benchmark == Decimal("0.5")
    assert m1.mean_holding_sessions == Decimal(by_id(out, "p1").holding_sessions + by_id(out, "p2").holding_sessions) / 2
    assert m2.raw_mean == Decimal("0.1") and (m2.rank, m1.rank) == (1, 2)

    # thêm pick thiếu giá vào: thành viên PROVISIONAL, điểm tính trên pick đã có, không loại bỏ pick lỗi để làm đẹp
    d_ = make_security("DDD", {"2026-09-30": 5})
    picks2 = picks + [make_pick("p4", "m2", sid="DDD", sub="2026-07-01")]
    out2 = compute(make_input(picks2, [a, b, c, d_], bench))
    m2b = mem(out2, "m2")
    assert m2b.status == "PROVISIONAL" and m2b.rank is None and m2b.count_total == 2
    assert m2b.count_valid == 1 and m2b.count_pending == 1 and m2b.raw_mean == Decimal("0.1")
    assert any(f.code == "MEMBER_INCOMPLETE" for f in m2b.flags)
    assert mem(out2, "m1").rank == 1                      # chỉ thành viên OFFICIAL được xếp hạng
    # pick lỗi/loại bị admin không chặn official nhưng được đếm
    picks3 = picks + [make_pick("p5", "m1", sid="AAA", admin_status=PickStatus.WITHDRAWN, admin_reason="Rút")]
    m1c = mem(compute(make_input(picks3, [a, b, c], bench)), "m1")
    assert m1c.status == "OFFICIAL" and m1c.count_total == 3 and m1c.count_excluded == 1


def test_15b_member_with_review_pick_is_provisional():
    from competition_engine.tests.fixtures.engine_builders import rights
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})
    r = make_security("RRR", {"2026-07-01": 100, "2026-08-03": 90, "2026-09-30": 95}, actions=[rights("r", "RRR", "2026-08-03")])
    out = compute(make_input([make_pick("p1", "m1", sid="AAA"), make_pick("p2", "m1", sid="RRR")], [a, r], None))
    m = mem(out, "m1")
    assert m.status == "PROVISIONAL" and m.count_excluded == 1 and m.raw_mean == Decimal("0.2")


def test_16_dense_rank_ties_at_official_precision_and_stable_order():
    prices = {
        "T1": (100, Decimal("112.344")),    # 0.12344 -> 0.1234
        "T2": (100, Decimal("112.341")),    # 0.12341 -> 0.1234  (đồng hạng)
        "T3": (100, 130),                    # 0.30   -> hạng 1
        "T4": (100, 105),                    # 0.05   -> hạng 3 (dense)
        "T5": (100, 105),                    # đồng hạng 3
    }
    secs = [make_security(t, {"2026-07-01": a, "2026-09-30": b}) for t, (a, b) in prices.items()]
    picks = [make_pick(f"p_{t}", f"m_{t}", sid=t) for t in prices]
    out = compute(make_input(picks, secs, None))
    ranks = {p.ticker: p.rank for p in out.picks}
    assert ranks == {"T3": 1, "T1": 2, "T2": 2, "T4": 3, "T5": 3}
    assert by_id(out, "p_T1").metric_value == by_id(out, "p_T2").metric_value == Decimal("0.1234")
    assert by_id(out, "p_T1").stock_return != by_id(out, "p_T2").stock_return     # giá trị chính xác vẫn giữ
    assert [p.ticker for p in out.picks] == ["T3", "T1", "T2", "T4", "T5"]         # phụ theo ticker, ổn định
    # đảo thứ tự input / bỏ bớt pick không official -> rank & thứ tự không đổi
    out_rev = compute(make_input(list(reversed(picks)), list(reversed(secs)), None))
    assert [(p.pick_id, p.rank) for p in out_rev.picks] == [(p.pick_id, p.rank) for p in out.picks]
    extra = make_security("ZZZ", {"2026-09-30": 1})   # thiếu giá vào -> không official
    out_x = compute(make_input(picks + [make_pick("pz", "mz", sid="ZZZ")], secs + [extra], None))
    assert {p.pick_id: p.rank for p in out_x.picks if p.pick_id != "pz"} == {p.pick_id: p.rank for p in out.picks}
    assert by_id(out_x, "pz").rank is None
    # ROUND_HALF_EVEN: 0.12345 -> 0.1234 ; 0.12355 -> 0.1236
    s_ = [make_security("H1", {"2026-07-01": 100000, "2026-09-30": 112345}),
          make_security("H2", {"2026-07-01": 100000, "2026-09-30": 112355})]
    o = compute(make_input([make_pick("h1", "a", sid="H1"), make_pick("h2", "b", sid="H2")], s_, None))
    assert by_id(o, "h1").metric_value == Decimal("0.1234") and by_id(o, "h2").metric_value == Decimal("0.1236")


def test_one_pick_per_member_validated_not_auto_chosen():
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})
    b = make_security("BBB", {"2026-07-01": 100, "2026-09-30": 90})
    rules = make_rules(member_aggregation=MemberAggregation.ONE_PICK_PER_MEMBER)
    out = compute(make_input([make_pick("p1", "m1", sid="AAA"), make_pick("p2", "m1", sid="BBB"),
                              make_pick("p3", "m2", sid="AAA")], [a, b], None, rules=rules))
    m1, m2 = mem(out, "m1"), mem(out, "m2")
    assert m1.status == "PROVISIONAL" and m1.rank is None and any(f.code == "ONE_PICK_VIOLATION" for f in m1.flags)
    assert any(w.code == "ONE_PICK_VIOLATION" for w in out.warnings)
    assert m2.status == "OFFICIAL" and m2.rank == 1


def test_member_metric_follows_ranking_metric_excess():
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})
    bench = make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100})
    out = compute(make_input([make_pick("p1", "m1")], [a], bench, rules=make_rules(ranking_metric=RankingMetric.EXCESS_RETURN_PPT)))
    m = out.members[0]
    assert m.excess_mean_pp == Decimal(10) and m.metric_value == Decimal(10) and m.rank == 1
    assert by_id(out, "p1").metric_value == Decimal(10)


def test_summary_fields():
    a = make_security("AAA", {"2026-07-01": 100, "2026-09-30": 120})       # +20%, bench +10 => beats
    b = make_security("BBB", {"2026-07-01": 100, "2026-09-30": 102})       # +2%  => không beat
    c = make_security("CCC", {"2026-07-01": 100, "2026-09-30": 90})        # -10%
    bench = make_benchmark({"2026-07-01": 1000, "2026-09-30": 1100})
    picks = [make_pick("p1", "m1", sid="AAA"), make_pick("p2", "m2", sid="BBB"), make_pick("p3", "m3", sid="CCC"),
             make_pick("p4", "m4", sid="ZZZ"), make_pick("p5", "m5", sid="AAA", admin_status=PickStatus.DISQUALIFIED, admin_reason="x"),
             make_pick("p6", "m6", sid="AAA", exchange="XXX")]
    s = compute(make_input(picks, [a, b, c], bench)).summary
    assert set(s) == {"members", "picks", "valid", "stale_provisional", "pending", "review_required", "ineligible",
                      "excluded", "mean_return", "median_return", "pct_beating_benchmark", "coverage"}
    assert (s["members"], s["picks"], s["valid"], s["pending"], s["excluded"], s["ineligible"]) == (6, 6, 3, 1, 1, 1)
    assert s["mean_return"] == (Decimal("0.2") + Decimal("0.02") + Decimal("-0.1")) / 3
    assert s["median_return"] == Decimal("0.02")
    assert close(s["pct_beating_benchmark"], Decimal(1) / 3)
    assert s["coverage"] == Decimal(3) / 4              # 3 valid / (6 - 1 excluded - 1 ineligible)
    empty = compute(make_input([], [a], bench)).summary
    assert empty["mean_return"] is None and empty["median_return"] is None and empty["coverage"] is None
    assert empty["pct_beating_benchmark"] is None
