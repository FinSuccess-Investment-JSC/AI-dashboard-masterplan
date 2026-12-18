"""PRIOR_FRIDAY_CLOSE (thể lệ người dùng chốt 18/12/2026): giá vào = close phiên cuối cùng <= T6 gần nhất gần nhất KHÔNG MUỘN HƠN ngày nộp (nộp T6 -> chính T6)."""
from datetime import date, timedelta
from decimal import Decimal

import pytest

from competition_engine.domain import EntryPolicy, EntryStatus, PickStatus, TradingCalendar
from competition_engine.engine import compute, resolve_entry
from competition_engine.engine.entry import prior_friday
from competition_engine.tests.fixtures.engine_builders import (
    D, d, make_benchmark, make_input, make_pick, make_rules, make_security, weekday_calendar,
)

FRI_RULES = dict(entry_policy=EntryPolicy.PRIOR_FRIDAY_CLOSE)


def rules(**kw):
    return make_rules(**{**FRI_RULES, **kw})


def by_id(out, pid):
    return next(p for p in out.picks if p.pick_id == pid)


def prices(overrides=None, start="2026-07-01", end="2026-09-30", holidays=(), base=10):
    """Giá mỗi phiên (lịch T2-T6) = base, ghi đè bằng `overrides`; mỗi phiên khác nhau để phát hiện lấy nhầm ngày."""
    out = {s.isoformat(): base for s in weekday_calendar(start, end, holidays).sessions}
    out.update(overrides or {})
    return out


# T6 2026: 03/07, 10/07, 17/07, 24/07 (07/2026: 01/07 là thứ Tư)
FRIDAYS = {"2026-07-03": 80, "2026-07-10": 100, "2026-07-17": 130}
MAIN = prices({**FRIDAYS, "2026-07-09": 90, "2026-09-30": 115})


@pytest.mark.parametrize("sub,friday", [
    ("2026-07-11", "2026-07-10"),   # thứ Bảy -> T6 của chính tuần
    ("2026-07-12", "2026-07-10"),   # Chủ nhật -> T6 của chính tuần
    ("2026-07-13", "2026-07-10"),   # thứ Hai -> T6 tuần trước
    ("2026-07-14", "2026-07-10"),   # thứ Ba
    ("2026-07-16", "2026-07-10"),   # thứ Năm
    ("2026-07-17", "2026-07-17"),   # chính thứ Sáu -> chính T6 đó
    ("2026-07-18", "2026-07-17"),   # thứ Bảy kế tiếp
])
def test_submission_weekday_maps_to_prior_friday(sub, friday):
    assert prior_friday(d(sub)) == d(friday)
    sec = make_security("AAA", MAIN)
    st, es, ep, reason, _ = resolve_entry(make_pick("p", "m", sub=sub), rules(), weekday_calendar(), sec)
    assert (st, es, ep) == (EntryStatus.RESOLVED, d(friday), D(MAIN[friday]))
    assert "T6" in reason and f"{d(friday):%d/%m/%Y}" in reason and "PRIOR_FRIDAY_CLOSE" in reason


def test_reason_mentions_weekday_and_dates():
    sec = make_security("AAA", MAIN)
    reason = resolve_entry(make_pick("p", "m", sub="2026-07-13"), rules(), weekday_calendar(), sec)[3]
    assert reason.startswith("Nộp Thứ Hai 13/07/2026 → T6 10/07/2026")


def test_friday_holiday_falls_back_to_previous_session():
    holidays = ["2026-07-10"]
    cal = weekday_calendar(holidays=holidays)
    sec = make_security("AAA", prices({"2026-07-09": 90, "2026-07-03": 80}, holidays=holidays))
    st, es, ep, reason, _ = resolve_entry(make_pick("p", "m", sub="2026-07-13"), rules(), cal, sec)
    assert (st, es, ep) == (EntryStatus.RESOLVED, d("2026-07-09"), D(90))   # lùi về thứ Năm
    assert "10/07/2026" in reason and "09/07/2026" in reason and "lùi" in reason


def test_first_week_without_prior_friday_is_pending():
    cal = weekday_calendar()          # lịch bắt đầu thứ Tư 01/07 -> không có phiên nào <= T6 26/06
    sec = make_security("AAA", MAIN)
    st, es, ep, reason, flags = resolve_entry(make_pick("p", "m", sub="2026-07-02"), rules(), cal, sec)
    assert st == EntryStatus.PENDING and es is None and ep is None and "26/06/2026" in reason
    assert any(f.code == "ENTRY_SESSION_UNKNOWN" for f in flags)
    out = compute(make_input([make_pick("p", "m", sub="2026-07-02")], [sec], None, rules=rules()))
    p = by_id(out, "p")
    assert p.status == PickStatus.PENDING and p.stock_return is None and not p.official and p.rank is None


def test_missing_price_on_friday_is_missing_entry_no_backfill():
    px = {k: v for k, v in MAIN.items() if k != "2026-07-10"}   # thiếu giá T6, vẫn có giá ngày T5
    sec = make_security("AAA", px)
    st, es, ep, reason, flags = resolve_entry(make_pick("p", "m", sub="2026-07-13"), rules(), weekday_calendar(), sec)
    assert st == EntryStatus.MISSING_ENTRY and es == d("2026-07-10") and ep is None
    assert any(f.code == "MISSING_ENTRY_PRICE" for f in flags)
    out = compute(make_input([make_pick("p", "m", sub="2026-07-13")], [sec], None, rules=rules()))
    p = by_id(out, "p")
    assert p.status == PickStatus.PENDING and p.entry_status == EntryStatus.MISSING_ENTRY and p.stock_return is None
    # mã không có dữ liệu nào
    assert resolve_entry(make_pick("p", "m", sub="2026-07-13"), rules(), weekday_calendar(), None)[0] == EntryStatus.MISSING_ENTRY


def test_known_return_entry_100_end_115_and_benchmark_same_window():
    sec = make_security("AAA", MAIN)
    bench = make_benchmark({"2026-07-03": 900, "2026-07-10": 1000, "2026-09-30": 1100})
    out = compute(make_input([make_pick("p", "m", sub="2026-07-13")], [sec], bench, rules=rules()))
    p = by_id(out, "p")
    assert p.status == PickStatus.VALID and p.official
    assert p.entry_session == d("2026-07-10") and p.entry_price == D(100) and p.end_price == D(115)
    assert p.stock_return == Decimal("0.15")
    assert p.benchmark_return == Decimal("0.10") and p.excess_pp == Decimal("5")   # cùng cửa sổ 10/07 -> 30/09
    assert p.submission_date == d("2026-07-13")                                    # ngày nộp gốc giữ nguyên
    assert out.series["p"][0].session == d("2026-07-10") and out.series["p"][0].stock_wealth == Decimal(100)


def test_same_ticker_different_submission_days_same_week_share_entry():
    sec = make_security("AAA", MAIN)
    subs = {"sat": "2026-07-11", "mon": "2026-07-13", "thu": "2026-07-16"}
    picks = [make_pick(k, f"m_{k}", sub=v) for k, v in subs.items()]
    # nộp chính T6 17/07 -> lấy close T6 17/07; nộp T7 18/07 -> cũng T6 17/07
    picks.append(make_pick("fri", "m_fri", sub="2026-07-17"))
    picks.append(make_pick("next_sat", "m_next", sub="2026-07-18"))
    out = compute(make_input(picks, [sec], None, rules=rules()))
    for k in subs:
        p = by_id(out, k)
        assert (p.entry_session, p.entry_price, p.stock_return) == (d("2026-07-10"), D(100), Decimal("0.15")), k
        assert p.rank == 1
    for k in ("fri", "next_sat"):
        n = by_id(out, k)
        assert n.entry_session == d("2026-07-17") and n.entry_price == D(130), k
        assert abs(n.stock_return - (Decimal(115) / 130 - 1)) < Decimal("1e-20") and n.rank == 2, k


def test_submission_after_end_is_ineligible():
    sec = make_security("AAA", prices({**FRIDAYS, "2026-09-25": 100, "2026-09-30": 115}))
    ok = make_pick("ok", "m1", sub="2026-09-30")          # đúng ngày kết thúc -> T6 25/09, hợp lệ
    late = make_pick("late", "m2", sub="2026-10-01")      # sau ngày kết thúc
    late_sat = make_pick("late_sat", "m3", sub="2026-10-03")
    out = compute(make_input([ok, late, late_sat], [sec], None, rules=rules(), as_of="2026-12-31"))
    assert by_id(out, "ok").status == PickStatus.VALID and by_id(out, "ok").entry_session == d("2026-09-25")
    for pid in ("late", "late_sat"):
        p = by_id(out, pid)
        assert p.status == PickStatus.INELIGIBLE and p.entry_status == EntryStatus.INELIGIBLE
        assert p.stock_return is None and p.rank is None
        assert any(f.code == "ENTRY_AFTER_END" for f in p.flags)


def test_user_declared_price_is_never_used():
    sec = make_security("AAA", MAIN)
    for allow in (False, True):
        pick = make_pick("p", "m", sub="2026-07-13", official_entry_price=D(999), entry_price_source="form khảo sát")
        st, es, ep, _, flags = resolve_entry(pick, rules(allow_manual_entry_price=allow), weekday_calendar(), sec)
        assert (st, es, ep) == (EntryStatus.RESOLVED, d("2026-07-10"), D(100))
        assert any(f.code == "MANUAL_PRICE_IGNORED" for f in flags)
        assert not any(f.code == "MANUAL_ENTRY_PRICE" for f in flags)


def test_entry_not_reached_when_as_of_before_friday():
    sec = make_security("AAA", MAIN)
    st, es, ep, _, flags = resolve_entry(make_pick("p", "m", sub="2026-07-13"), rules(), weekday_calendar(), sec,
                                         as_of=d("2026-07-08"))
    assert st == EntryStatus.PENDING and es == d("2026-07-10") and ep is None
    assert any(f.code == "ENTRY_NOT_REACHED" for f in flags)


def test_legacy_policies_unchanged():
    cal = weekday_calendar()
    sec = make_security("AAA", MAIN)
    pick = make_pick("p", "m", sub="2026-07-13")
    assert resolve_entry(pick, make_rules(entry_policy=EntryPolicy.SAME_DAY_CLOSE), cal, sec)[1] == d("2026-07-13")
    assert resolve_entry(pick, make_rules(entry_policy=EntryPolicy.NEXT_SESSION_CLOSE), cal, sec)[1] == d("2026-07-14")
    assert EntryPolicy("PRIOR_FRIDAY_CLOSE") is EntryPolicy.PRIOR_FRIDAY_CLOSE


# ---- market_data/sync: cửa sổ tải giá phải lùi đủ để có T6 trước ngày nộp ----
class _FakeProvider:
    issues: list = []

    def __init__(self, sec, bench):
        self.sec, self.bench, self.calls = sec, bench, []

    def get_calendar(self, start, end):
        self.calls.append(("calendar", start))
        return TradingCalendar([s for s in weekday_calendar("2026-06-01", "2026-10-30").sessions if start <= s <= end])

    def get_securities(self, tickers, start, end):
        self.calls.append(("securities", start))
        sec = self.sec
        sec.bars = {k: v for k, v in sec.bars.items() if start <= k <= end}
        return {t: sec for t in tickers}

    def get_benchmark(self, benchmark_id, start, end):
        self.calls.append(("benchmark", start))
        self.bench.closes = {k: v for k, v in self.bench.closes.items() if start <= k <= end}
        return self.bench

    def metadata(self):
        return {"provider": "fake", "source": "fake", "methodology": "", "retrieved_at": "", "content_hash": "x"}


@pytest.mark.parametrize("sub,friday", [("2026-07-17", "2026-07-17"), ("2026-07-13", "2026-07-10")])
def test_sync_window_reaches_prior_friday(sub, friday):
    from competition_engine.market_data.sync import sync_market
    px = prices({"2026-07-10": 100, "2026-07-17": 100, "2026-09-30": 115}, start="2026-06-01")
    prov = _FakeProvider(make_security("AAA", px), make_benchmark(prices(start="2026-06-01", base=1000)))
    pick = make_pick("p", "m", sub=sub)
    bundle, report = sync_market(prov, [pick], rules(), as_of=d("2026-09-30"))
    starts = {k: v for k, v in prov.calls}
    for kind in ("calendar", "securities", "benchmark"):
        assert (d(sub) - starts[kind]).days >= 9, kind         # lùi tối thiểu 9 ngày lịch trước ngày nộp
    assert d(friday) in bundle.securities["AAA"].bars
    assert not [i for i in report.issues if i.code == "ENTRY_PRICE_MISSING"]
    out = compute(make_input([pick], [bundle.securities["AAA"]], bundle.benchmark, rules=rules(), calendar=bundle.calendar))
    p = by_id(out, "p")
    assert p.entry_session == d(friday) and p.entry_price == D(100) and p.stock_return == Decimal("0.15")


def test_unclosed_friday_is_pending_not_rolled_back_to_thursday():
    """Lỗi B1 (smoke VND 18/12/2026): T6 chưa chốt trong dữ liệu/as-of không được coi như ngày nghỉ lễ rồi lùi về T5."""
    sec = make_security("AAA", MAIN)
    pick = make_pick("p", "m", sub="2026-07-18")                    # thứ Bảy -> T6 17/07
    early = compute(make_input([pick], [sec], None, rules=rules(), as_of="2026-07-16"))
    p = by_id(early, "p")
    assert p.status != PickStatus.VALID and p.entry_price is None and not p.official
    later = compute(make_input([pick], [sec], None, rules=rules(), as_of="2026-07-17"))
    q = by_id(later, "p")
    assert q.entry_session == d("2026-07-17") and q.entry_price == D(130)
