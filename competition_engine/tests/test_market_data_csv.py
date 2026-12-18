"""CsvProvider đọc đúng sample/*.csv và file người dùng."""
from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest

from competition_engine.domain import ActionType, BenchmarkBasis
from competition_engine.market_data.calendar import DayKind, classify_day, inferred_holidays, missing_sessions
from competition_engine.market_data.contracts import MarketDataProvider, ProviderError
from competition_engine.market_data.csv_provider import CsvProvider, load_picks, parse_date

SAMPLE = Path(__file__).resolve().parent.parent / "sample"
D = date.fromisoformat
ALL = ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF", "GGG", "HHH", "III"]


@pytest.fixture(scope="module")
def prov():
    return CsvProvider.demo_provider()


def test_provider_satisfies_protocol(prov):
    assert isinstance(prov, MarketDataProvider)


def test_demo_metadata_labelled_demo(prov):
    m = prov.metadata()
    assert m["demo"] is True and "DEMO" in m["source"]
    assert len(m["content_hash"]) == 64 and m["retrieved_at"]
    assert m["price_unit"] == "VND/cp"


def test_content_hash_is_deterministic():
    assert CsvProvider.demo_provider().metadata()["content_hash"] == CsvProvider.demo_provider().metadata()["content_hash"]


def test_known_tickers_and_exchange(prov):
    assert prov.known_tickers() == ALL
    secs = prov.get_securities(ALL, D("2030-07-01"), D("2030-10-02"))
    assert {t: s.exchange for t, s in secs.items()} == {"AAA": "HOSE", "BBB": "HNX", "CCC": "HOSE", "DDD": "HOSE", "EEE": "HOSE",
                                                         "FFF": "UPCOM", "GGG": "HNX", "HHH": "HOSE", "III": "HOSE"}
    assert not prov.issues, prov.issues


def test_calendar_has_65_sessions_to_cutoff_and_holiday_is_not_session(prov):
    cal = prov.get_calendar(D("2030-07-01"), D("2030-10-04"))
    assert len(cal.between(D("2030-07-01"), D("2030-09-30"))) == 65
    assert not cal.is_session(D("2030-09-02"))      # lễ
    assert not cal.is_session(D("2030-07-20"))      # thứ Bảy
    assert cal.after(D("2030-09-30")) == D("2030-10-01")
    assert inferred_holidays(cal, D("2030-07-01"), D("2030-10-04")) == [D("2030-09-02")]


def test_key_prices_are_raw_vnd_per_share(prov):
    s = prov.get_securities(["AAA", "DDD", "EEE"], D("2030-07-01"), D("2030-09-30"))
    assert s["AAA"].bars[D("2030-07-02")].close == Decimal(50000)
    assert s["AAA"].bars[D("2030-09-30")].close == Decimal(57500)
    # split 2:1 ngày 20/08: giá RAW giảm một nửa, adjusted_close của nguồn điều chỉnh các phiên trước
    assert s["DDD"].bars[D("2030-08-19")].close == Decimal(42000)
    assert s["DDD"].bars[D("2030-08-20")].close == Decimal(21000)
    assert s["DDD"].bars[D("2030-08-19")].adjusted_close == Decimal(21000)
    assert s["DDD"].bars[D("2030-08-20")].adjusted_close == Decimal(21000)


def test_window_is_respected_and_future_trap_only_visible_when_asked(prov):
    cut = prov.get_securities(["AAA"], D("2030-07-01"), D("2030-09-30"))["AAA"]
    assert max(cut.bars) == D("2030-09-30")
    wide = prov.get_securities(["AAA"], D("2030-07-01"), D("2030-10-02"))["AAA"]
    assert wide.bars[D("2030-10-01")].close > cut.bars[D("2030-09-30")].close * Decimal("1.25")   # bẫy +30%
    bm = prov.get_benchmark("DEMOINDEX", D("2030-07-01"), D("2030-09-30"))
    assert max(bm.closes) == D("2030-09-30") and bm.closes[D("2030-09-30")] == Decimal("1100.00")


def test_corporate_actions_parsed_with_terms(prov):
    s = prov.get_securities(["DDD", "EEE", "FFF", "AAA"], D("2030-07-01"), D("2030-09-30"))
    (split,) = s["DDD"].actions
    assert split.action_type == ActionType.STOCK_SPLIT and split.terms["share_multiplier"] == Decimal(2) and split.ex_date == D("2030-08-20")
    (div,) = s["EEE"].actions
    assert div.action_type == ActionType.CASH_DIVIDEND and div.terms["cash_per_share"] == Decimal(500)
    (rights,) = s["FFF"].actions
    assert rights.action_type == ActionType.RIGHTS and rights.terms["ratio"] == "5:1"
    assert s["AAA"].actions == []
    assert all(x.actions_coverage == "COMPLETE" for x in s.values())     # có file sổ sự kiện => người cấp file cam kết đủ


def test_actions_outside_window_excluded(prov):
    s = prov.get_securities(["DDD"], D("2030-07-01"), D("2030-08-10"))["DDD"]
    assert s.actions == []


def test_suspension_vs_missing_vs_holiday(prov):
    cal = prov.get_calendar(D("2030-07-01"), D("2030-10-04"))
    secs = prov.get_securities(["GGG", "HHH"], D("2030-07-01"), D("2030-09-30"))
    g, h = secs["GGG"], secs["HHH"]
    assert classify_day(D("2030-09-10"), cal, g) == DayKind.SUSPENDED and D("2030-09-10") not in g.bars
    assert classify_day(D("2030-09-09"), cal, g) == DayKind.TRADED
    assert classify_day(D("2030-09-02"), cal, g) == DayKind.NON_SESSION
    assert classify_day(D("2030-08-12"), cal, h) == DayKind.MISSING_DATA
    # HHH thiếu 4 phiên giữa kỳ: không bị forward-fill
    assert missing_sessions(cal, h, D("2030-08-01"), D("2030-08-31")) == [D("2030-08-09"), D("2030-08-12"), D("2030-08-13"), D("2030-08-14")]
    assert len(g.suspended_sessions) == 15


def test_benchmark_basis(prov):
    bm = prov.get_benchmark("demoindex", D("2030-07-01"), D("2030-09-30"))
    assert bm.benchmark_id == "DEMOINDEX" and bm.basis == BenchmarkBasis.PRICE and len(bm.closes) == 65


def test_unknown_benchmark_is_empty_with_issue(prov):
    p = CsvProvider.demo_provider()
    bm = p.get_benchmark("VNINDEX", D("2030-07-01"), D("2030-09-30"))
    assert bm.closes == {} and any(i.code == "BENCHMARK_MISSING" for i in p.issues)


def test_picks_load(prov):
    picks, issues = load_picks(SAMPLE / "picks_demo.csv")
    assert not issues and len(picks) == 13
    assert len({p.member_id for p in picks}) == 5
    by = {p.pick_id: p for p in picks}
    assert by["DEMO-001"].ticker == "AAA" and by["DEMO-002"].ticker == "AAA" and by["DEMO-001"].member_id != by["DEMO-002"].member_id
    assert by["DEMO-004"].submission_date.weekday() == 5      # thứ Bảy
    assert by["DEMO-010"].submission_date == D("2030-10-02")


def test_user_dir_price_multiplier_and_vietnamese_headers(tmp_path):
    (tmp_path / "market.csv").write_text("Mã CP,Ngày,open,close,adjusted_close,volume\nxyz,2030-07-01,10.0,10.5,10.5,1000\nXYZ,01/07/2030,,,,\n", encoding="utf-8")
    p = CsvProvider.from_directory(tmp_path, price_multiplier=1000)
    s = p.get_securities(["xyz"], D("2030-07-01"), D("2030-07-31"))["XYZ"]
    assert s.bars[D("2030-07-01")].close == Decimal("10500.0")
    assert s.actions_coverage == "UNKNOWN"
    # dòng 2 cùng ngày (định dạng dd/mm/yyyy) nhưng close rỗng -> trùng ngày KHÁC NHAU => LỖI, giữ dòng đầu
    assert any(i.code == "DUPLICATE_DATE" and i.severity == "error" for i in p.issues)


def test_bad_rows_reported_not_dropped_silently(tmp_path):
    (tmp_path / "market.csv").write_text("security,session,close\nAAA,2030-07-01,abc\nAAA,01/07/30,10\nAAA,2030-07-02,-5\nAAA,2030-07-03,11000\n", encoding="utf-8")
    p = CsvProvider.from_directory(tmp_path)
    s = p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))["AAA"]
    assert list(s.bars) == [D("2030-07-03")]
    codes = [i.code for i in p.issues]
    assert codes.count("UNPARSEABLE_ROW") == 2 and "INVALID_PRICE" in codes


def test_parse_date_rejects_ambiguous():
    assert parse_date("2030-07-01") == D("2030-07-01") and parse_date("01/07/2030") == D("2030-07-01")
    with pytest.raises(ValueError):
        parse_date("01/07/30")


def test_missing_market_file_is_clear_error(tmp_path):
    with pytest.raises(ProviderError):
        CsvProvider.from_directory(tmp_path)
    with pytest.raises(ProviderError):
        CsvProvider(tmp_path / "nope.csv").metadata()
