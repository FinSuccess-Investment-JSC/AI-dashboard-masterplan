"""sync_market trên sample DEMO: kết quả kỳ vọng đã nêu trong sample/README.md (tính độc lập, không dùng engine)."""
import json
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path

import pytest

from competition_engine.domain import EntryPolicy, Rules
from competition_engine.market_data.csv_provider import CsvProvider, load_picks
from competition_engine.market_data.sync import effective_cutoff, sync_market

SAMPLE = Path(__file__).resolve().parent.parent / "sample"
D = date.fromisoformat
CLOCK = lambda: datetime(2030, 10, 5, 1, 0, tzinfo=timezone.utc)


def rules(**kw):
    base = dict(competition_year=2030, start_date=D("2030-07-01"), submission_deadline=D("2030-09-30"), end_date=D("2030-09-30"), benchmark_id="DEMOINDEX")
    base.update(kw)
    return Rules(**base)


@pytest.fixture(scope="module")
def picks():
    p, issues = load_picks(SAMPLE / "picks_demo.csv")
    assert not issues
    return p


@pytest.fixture(scope="module")
def result(picks):
    return sync_market(CsvProvider.demo_provider(clock=CLOCK), picks, rules(), clock=CLOCK)


def test_rules_demo_json_maps_to_rules():
    j = json.loads((SAMPLE / "rules_demo.json").read_text(encoding="utf-8"))
    assert j["demo"] is True and j["competition_year"] == 2030 and j["benchmark_id"] == "DEMOINDEX"
    assert j["entry_policy"] == EntryPolicy.NEXT_SESSION_CLOSE.value and j["end_date"] == "2030-09-30"


def test_no_data_after_cutoff_in_bundle(result):
    bundle, report = result
    assert max(max(s.bars) for s in bundle.securities.values()) <= D("2030-09-30")
    assert max(bundle.benchmark.closes) == D("2030-09-30")
    assert bundle.last_available_session == D("2030-09-30")
    assert effective_cutoff(rules(), None) == D("2030-09-30") and effective_cutoff(rules(), D("2030-08-15")) == D("2030-08-15")
    assert effective_cutoff(rules(), D("2031-01-01")) == D("2030-09-30")


def test_calendar_extends_past_cutoff_for_entry_resolution_only(result):
    bundle, _ = result
    cal = bundle.calendar
    assert cal.after(D("2030-09-30")) == D("2030-10-01") and cal.after(D("2030-10-02")) == D("2030-10-03")
    assert not cal.is_session(D("2030-09-02")) and not cal.is_session(D("2030-07-20"))


def test_quality_report_matches_readme(result):
    _, r = result
    assert r.requested == ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF", "GGG", "HHH", "III"]
    assert r.missing == [] and len(r.available) == 9
    assert not r.has_errors and r.count("error") == 0
    by_code = {}
    for i in r.issues:
        by_code.setdefault(i.code, []).append(i)
    assert [i.entity for i in by_code["ENTRY_PRICE_MISSING"]] == ["DEMO-009"]
    assert "NO_DATA_BEFORE_FIRST_BAR" in by_code and by_code["NO_DATA_BEFORE_FIRST_BAR"][0].entity == "HHH"
    assert by_code["ACTION_NEEDS_REVIEW"][0].entity.startswith("FFF")
    assert by_code["SUSPENDED_SESSIONS"][0].entity == "GGG"
    assert "SUSPECTED_CORPORATE_ACTION" not in by_code      # split của DDD có trong sổ
    assert r.stale == [{"ticker": "GGG", "last_session": "2030-09-09", "stale_sessions": 15, "reason": "SUSPENDED"}]


def test_report_dict_shape_for_view_json(result):
    _, r = result
    d = r.to_dict()
    assert d["coverage"] == {"requested": 9, "available": 9, "missing": []}
    assert d["last_sync"] == "2030-10-05T01:00:00+00:00"
    (src,) = d["sources"]
    assert src["label"].startswith("DEMO") and len(src["content_hash"]) == 64 and src["id"].startswith("csv:")
    assert all(set(i) == {"severity", "code", "message", "entity"} for i in d["issues"])
    json.dumps(d)       # phải serialize được


def test_data_revision_is_deterministic_and_changes_with_data(picks, tmp_path):
    a = sync_market(CsvProvider.demo_provider(clock=CLOCK), picks, rules(), clock=CLOCK)[0].data_revision
    b = sync_market(CsvProvider.demo_provider(clock=lambda: datetime(2031, 1, 1, tzinfo=timezone.utc)), picks, rules())[0].data_revision
    assert a == b and len(a) == 64          # không phụ thuộc thời điểm tải
    c = sync_market(CsvProvider.demo_provider(), picks, rules(), as_of=D("2030-08-30"))[0].data_revision
    assert c != a


def test_as_of_cuts_window(picks):
    bundle, r = sync_market(CsvProvider.demo_provider(), picks, rules(), as_of=D("2030-08-30"))
    assert max(bundle.securities["AAA"].bars) == D("2030-08-30")
    assert bundle.last_available_session == D("2030-08-30")
    assert all(a.ex_date <= D("2030-08-30") for s in bundle.securities.values() for a in s.actions)   # DDD/EEE có, FFF (28/08) có
    assert not any(i.code == "BENCHMARK_MISSING" for i in r.issues)
    assert r.window["cutoff"] == "2030-08-30"


def test_per_ticker_minimal_window(result):
    bundle, r = result
    assert min(bundle.securities["DDD"].bars) == D("2030-08-05")      # pick DDD nộp 05/08 -> không tải trước đó
    assert min(bundle.securities["AAA"].bars) == D("2030-07-01")
    assert r.window["per_ticker_start"]["DDD"] == "2030-08-05"


def test_independent_return_checks_from_bundle(result):
    """Tính lại từ bundle theo công thức đơn giản: kiểm tra số trong README, đặc biệt split và đồng hạng."""
    bundle, _ = result
    cal, end = bundle.calendar, D("2030-09-30")

    def entry(tk, sub):
        return cal.after(sub)

    def ret(tk, sub):
        s = bundle.securities[tk]
        e = entry(tk, sub)
        mult = Decimal(1)
        for a in s.actions:
            if a.ex_date > e and "share_multiplier" in a.terms:
                mult *= a.terms["share_multiplier"]
        return s.bars[end].close * mult / s.bars[e].close - 1

    assert ret("AAA", D("2030-07-01")) == Decimal("0.15") == ret("III", D("2030-07-01"))           # đồng hạng chính xác
    assert ret("DDD", D("2030-08-05")) == Decimal("0.155")                                          # split 2:1 trung hòa
    raw_ddd = bundle.securities["DDD"].bars[end].close / bundle.securities["DDD"].bars[entry("DDD", D("2030-08-05"))].close - 1
    assert raw_ddd == Decimal("-0.4225")                                                            # nếu quên split sẽ sai
    assert ret("EEE", D("2030-07-10")) == Decimal("0.1")                                            # price return, bỏ cổ tức tiền
    cash = bundle.securities["EEE"].actions[0].terms["cash_per_share"]
    e = entry("EEE", D("2030-07-10"))
    assert ((bundle.securities["EEE"].bars[end].close + cash) / bundle.securities["EEE"].bars[e].close - 1).quantize(Decimal("0.0001")) == Decimal("0.1167")   # total return CASH_HELD
    bm = bundle.benchmark.closes
    assert bm[end] / bm[entry("AAA", D("2030-07-01"))] - 1 == Decimal("0.1")
    assert bundle.securities["GGG"].bars and max(bundle.securities["GGG"].bars) == D("2030-09-09") and end not in bundle.securities["GGG"].bars
    assert entry("HHH", D("2030-08-09")) not in bundle.securities["HHH"].bars
    assert entry("CCC", D("2030-10-02")) > end and entry("BBB", D("2030-09-30")) > end


def test_same_day_policy_warns_nothing_extra_for_end_day_pick(picks):
    r = rules(entry_policy=EntryPolicy.SAME_DAY_CLOSE)
    _, rep = sync_market(CsvProvider.demo_provider(), picks, r)
    assert [i.entity for i in rep.issues if i.code == "ENTRY_PRICE_MISSING"] == ["DEMO-009"]


def test_unknown_ticker_reported_as_error(picks):
    from dataclasses import replace
    extra = replace(picks[0], pick_id="X1", ticker="ZZZ", security_id="ZZZ")
    _, rep = sync_market(CsvProvider.demo_provider(), picks + [extra], rules())
    assert rep.missing == ["ZZZ"] and any(i.code == "SECURITY_NO_DATA" and i.entity == "ZZZ" for i in rep.issues)
    assert rep.has_errors


def test_wrong_benchmark_is_reported_error(picks):
    _, rep = sync_market(CsvProvider.demo_provider(), picks, rules(benchmark_id="VNINDEX"))
    assert any(i.code == "BENCHMARK_MISSING" and i.severity == "error" for i in rep.issues)


def test_provider_that_leaks_post_cutoff_is_cut_defensively(picks):
    class Leaky(CsvProvider):
        def get_securities(self, tickers, start, end):
            return super().get_securities(tickers, start, date(2030, 10, 2))      # lờ đi cutoff

        def get_benchmark(self, benchmark_id, start, end):
            return super().get_benchmark(benchmark_id, start, date(2030, 10, 2))

    p = Leaky(SAMPLE / "market_demo.csv", SAMPLE / "benchmark_demo.csv", SAMPLE / "corporate_actions_demo.csv", SAMPLE / "calendar_demo.csv", demo=True)
    bundle, rep = sync_market(p, picks, rules())
    assert max(bundle.securities["AAA"].bars) == D("2030-09-30") and max(bundle.benchmark.closes) == D("2030-09-30")
    assert sum(i.code == "POST_CUTOFF_DATA_DROPPED" for i in rep.issues) >= 2


def test_empty_picks_is_warning_not_crash():
    bundle, rep = sync_market(CsvProvider.demo_provider(), [], rules())
    assert any(i.code == "NO_PICKS" for i in rep.issues) and bundle.securities == {}


def test_sample_through_real_engine_matches_readme(picks):
    """Liên thông sample -> sync -> engine (A): xếp hạng/số liệu đúng như sample/README.md (NEXT_SESSION_CLOSE, PRICE_RETURN)."""
    from competition_engine.domain import EngineInput, PickStatus
    from competition_engine.engine import compute

    r = rules()
    bundle, _ = sync_market(CsvProvider.demo_provider(), picks, r)
    out = compute(EngineInput(r, bundle.calendar, picks, bundle.securities, bundle.benchmark, D("2030-09-30"),
                              data_revision=bundle.data_revision, last_available_session=bundle.last_available_session))
    by = {p.pick_id: p for p in out.picks}
    assert {k: (v.rank) for k, v in by.items() if v.rank} == {"DEMO-005": 1, "DEMO-001": 2, "DEMO-013": 2, "DEMO-006": 3, "DEMO-003": 4,
                                                             "DEMO-002": 5, "DEMO-012": 6, "DEMO-004": 7}
    assert by["DEMO-005"].stock_return == Decimal("0.155") and by["DEMO-004"].stock_return == Decimal("-0.1")
    assert by["DEMO-007"].status == PickStatus.REVIEW_REQUIRED and by["DEMO-008"].status == PickStatus.REVIEW_REQUIRED
    assert by["DEMO-009"].status == PickStatus.PENDING and by["DEMO-009"].stock_return is None
    assert by["DEMO-010"].status == PickStatus.INELIGIBLE and by["DEMO-011"].status == PickStatus.INELIGIBLE
    assert by["DEMO-001"].holding_sessions == 63 and by["DEMO-012"].entry_session == D("2030-09-03")
    mem = {m.member_id: m for m in out.members}
    assert [mem[k].status for k in ("M001", "M002", "M003", "M004", "M005")] == ["OFFICIAL", "OFFICIAL", "OFFICIAL", "PROVISIONAL", "PROVISIONAL"]
