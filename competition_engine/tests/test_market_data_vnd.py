"""VndProvider: parse + đổi đơn vị + retry/cache trên fixture JSON ghi sẵn. KHÔNG gọi mạng."""
import json
import urllib.error
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path

import pytest

from competition_engine.domain import ActionType, BenchmarkBasis
from competition_engine.market_data.contracts import MarketDataProvider, ProviderError
from competition_engine.market_data.vnd_provider import VndProvider

FX = Path(__file__).resolve().parent / "fixtures"
D = date.fromisoformat
LATE = lambda: datetime(2030, 12, 31, 3, 0, tzinfo=timezone.utc)      # xa sau mọi phiên trong fixture


def fx(name: str) -> bytes:
    return (FX / name).read_bytes()


class Fake:
    """Fetcher giả: định tuyến theo URL tới fixture; ghi lại các URL đã gọi."""

    def __init__(self, overrides=None):
        self.calls: list[str] = []
        self.overrides = overrides or {}

    def __call__(self, url: str, timeout: float):
        self.calls.append(url)
        for key, resp in self.overrides.items():
            if key in url:
                return resp(url) if callable(resp) else resp
        if "stock_prices" in url and "code:AAA" in url:
            return 200, fx("market_vnd_stock_prices_AAA.json")
        if "/events" in url and "code:AAA" in url:
            return 200, fx("market_vnd_events_AAA.json")
        if "/stocks" in url and "code:AAA" in url:
            return 200, fx("market_vnd_stocks_AAA.json")
        if "dchart" in url and "symbol=DEMOINDEX" in url:
            return 200, fx("market_vnd_dchart_DEMOINDEX.json")
        if "dchart" in url and "symbol=NODATA" in url:
            return 200, fx("market_vnd_dchart_NODATA.json")
        return 404, b""


def mk(fake=None, **kw):
    kw.setdefault("now", LATE)
    kw.setdefault("sleep", lambda s: None)
    return VndProvider(fetcher=fake or Fake(), **kw)


def sec(p=None, **kw):
    p = p or mk(**kw)
    return p.get_securities(["aaa"], D("2030-07-01"), D("2030-07-31")), p


def test_protocol_and_label():
    p = mk()
    assert isinstance(p, MarketDataProvider)
    assert p.metadata()["source"] == "Widata"


def test_thousand_dong_converted_to_vnd_per_share():
    s, p = sec()
    a = s["AAA"]
    assert a.bars[D("2030-07-01")].close == Decimal(20000)          # 20.0 nghìn đồng
    assert a.bars[D("2030-07-02")].close == Decimal(20050)          # 20.05
    assert a.bars[D("2030-07-03")].close == Decimal(19995)          # 19.995: không mất chữ số
    assert a.bars[D("2030-07-01")].open == Decimal(19900)
    assert a.bars[D("2030-07-01")].adjusted_close == Decimal(19600)  # adClose tách riêng với close (raw)
    assert all(isinstance(b.close, Decimal) for b in a.bars.values())
    assert a.exchange == "HOSE" and a.security_id == "AAA"


def test_volume_is_matched_plus_put_through():
    a = sec()[0]["AAA"]
    assert a.bars[D("2030-07-01")].volume == 102000
    assert a.bars[D("2030-07-05")].volume == 70000                   # ptVolume None => 0


def test_invalid_close_zero_is_dropped_with_error():
    s, p = sec()
    assert D("2030-07-04") not in s["AAA"].bars
    assert any(i.code == "INVALID_PRICE" and i.entity == "AAA@2030-07-04" for i in p.issues)


def test_events_mapped_without_inventing_actions():
    a = sec()[0]["AAA"]
    by = {x.action_type: x for x in a.actions}
    assert set(by) == {ActionType.CASH_DIVIDEND, ActionType.STOCK_DIVIDEND, ActionType.RIGHTS}   # LISTED/MEETING bỏ; EN_GB không nhân đôi
    assert len(a.actions) == 3
    assert by[ActionType.CASH_DIVIDEND].terms["cash_per_share"] == Decimal(500)                  # đồng/cp, KHÔNG nhân 1000
    assert by[ActionType.CASH_DIVIDEND].ex_date == D("2030-07-03")
    assert by[ActionType.STOCK_DIVIDEND].terms["share_multiplier"] == Decimal("1.1")             # ratio 10 = 100:10
    assert by[ActionType.RIGHTS].terms["subscription_price"] == Decimal(10000)
    assert all(not x.verified for x in a.actions)
    assert a.actions_coverage == "UNKNOWN"                                                       # không khẳng định đủ sổ sự kiện


def test_events_outside_window_ignored():
    a = sec()[0]["AAA"]
    assert all(D("2030-07-01") <= x.ex_date <= D("2030-07-31") for x in a.actions)


def test_events_can_be_disabled():
    s, _ = sec(fetch_events=False)
    assert s["AAA"].actions == []


def test_incomplete_today_session_excluded():
    # 15:00 giờ VN ngày 05/07/2030 (08:00 UTC): phiên 05/07 chưa quá 15:30 => chưa chốt
    s, p = sec(now=lambda: datetime(2030, 7, 5, 8, 0, tzinfo=timezone.utc))
    assert D("2030-07-05") not in s["AAA"].bars and D("2030-07-02") in s["AAA"].bars
    assert any(i.code == "INCOMPLETE_SESSION_EXCLUDED" for i in p.issues)
    s2, _ = sec(now=lambda: datetime(2030, 7, 5, 9, 0, tzinfo=timezone.utc))     # 16:00 giờ VN
    assert D("2030-07-05") in s2["AAA"].bars


def test_future_dated_rows_never_accepted():
    s, _ = sec(now=lambda: datetime(2030, 7, 2, 12, 0, tzinfo=timezone.utc))
    assert max(s["AAA"].bars) == D("2030-07-02")


def test_benchmark_points_not_scaled_and_dates_from_utc():
    bm = mk().get_benchmark("demoindex", D("2030-07-01"), D("2030-07-31"))
    assert bm.basis == BenchmarkBasis.PRICE and bm.benchmark_id == "DEMOINDEX"
    assert bm.closes[D("2030-07-01")] == Decimal("1000.5") and bm.closes[D("2030-07-05")] == Decimal("1006.0")
    assert len(bm.closes) == 5


def test_benchmark_window_filter_and_no_data():
    bm = mk().get_benchmark("DEMOINDEX", D("2030-07-02"), D("2030-07-04"))
    assert sorted(bm.closes) == [D("2030-07-02"), D("2030-07-03"), D("2030-07-04")]
    assert mk().get_benchmark("NODATA", D("2030-07-01"), D("2030-07-31")).closes == {}


def test_calendar_from_index_dates():
    cal = mk().get_calendar(D("2030-07-01"), D("2030-07-31"), calendar_symbol="DEMOINDEX")
    assert cal.sessions == [D(f"2030-07-0{i}") for i in range(1, 6)]


def test_urls_use_documented_endpoints_and_window():
    fake = Fake()
    mk(fake).get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))
    prices = [u for u in fake.calls if "stock_prices" in u]
    assert prices and prices[0].startswith("https://api-finfo.vndirect.com.vn/v4/stock_prices?q=code:AAA~date:gte:2030-07-01~date:lte:2030-07-31")
    assert any(u.startswith("https://api-finfo.vndirect.com.vn/v4/events") for u in fake.calls)


def test_blocked_403_is_reported_not_bypassed():
    fake = Fake({"stock_prices": (403, b"")})
    p = mk(fake)
    got = p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))
    assert got == {}
    assert any(i.code == "PROVIDER_ERROR" and "từ chối" in i.message for i in p.issues)
    assert sum("stock_prices" in u for u in fake.calls) == 1        # không retry khi bị chặn


def test_retry_with_exponential_backoff_on_5xx_then_success():
    state = {"n": 0}

    def flaky(url):
        state["n"] += 1
        return (500, b"") if state["n"] <= 2 else (200, fx("market_vnd_stock_prices_AAA.json"))

    sleeps: list[float] = []
    p = VndProvider(fetcher=Fake({"stock_prices": flaky}), now=LATE, sleep=sleeps.append, backoff=1.0, pause=0.0)
    assert "AAA" in p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))
    assert [s for s in sleeps if s > 0] == [1.0, 2.0]


def test_gives_up_after_retries():
    p = VndProvider(fetcher=Fake({"stock_prices": (503, b"")}), now=LATE, sleep=lambda s: None, retries=2)
    assert p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31")) == {}
    assert any("thất bại sau 3 lần" in i.message for i in p.issues)


def test_network_exception_is_retried():
    n = {"i": 0}

    def boom(url):
        n["i"] += 1
        if n["i"] == 1:
            raise urllib.error.URLError("timeout")
        return 200, fx("market_vnd_stock_prices_AAA.json")

    p = VndProvider(fetcher=Fake({"stock_prices": boom}), now=LATE, sleep=lambda s: None)
    assert "AAA" in p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))


def test_non_json_response_is_error():
    p = mk(Fake({"stock_prices": (200, b"<html>blocked</html>")}))
    assert p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31")) == {}
    assert any(i.code == "PROVIDER_ERROR" for i in p.issues)


def test_pagination_collects_all_pages():
    full = json.loads(fx("market_vnd_stock_prices_AAA.json"))
    rows = full["data"]

    def pager(url):
        pg = 1 if "page=1" in url else 2
        body = dict(full, totalPages=2, currentPage=pg, data=rows[:3] if pg == 1 else rows[3:])
        return 200, json.dumps(body).encode()

    s, _ = sec(mk(Fake({"stock_prices": pager})))
    assert set(s["AAA"].bars) == {D("2030-07-01"), D("2030-07-02"), D("2030-07-03"), D("2030-07-05")}


def test_delisted_date_from_stocks_endpoint():
    body = json.dumps({"totalPages": 1, "data": [{"code": "AAA", "floor": "HOSE", "delistedDate": "2030-07-04", "status": "delisted"}]}).encode()
    s, _ = sec(mk(Fake({"/stocks": (200, body)})))
    assert s["AAA"].delisted_on == D("2030-07-04")


@pytest.mark.parametrize("row", [
    {"status": "listed", "listedDate": "2007-01-01", "delistedDate": "2030-07-04"},      # còn niêm yết nhưng sót delistedDate
    {"status": "delisted", "listedDate": "2030-01-01", "delistedDate": "2007-10-15"},     # delistedDate trước listedDate: rác
])
def test_stale_delisted_date_is_ignored(row):
    """Lỗi B2 (smoke VND 18/12/2026): SSI status=listed nhưng delistedDate=2007 bị coi là hủy niêm yết."""
    body = json.dumps({"totalPages": 1, "data": [dict({"code": "AAA", "floor": "HOSE"}, **row)]}).encode()
    s, _ = sec(mk(Fake({"/stocks": (200, body)})))
    assert s["AAA"].delisted_on is None


def test_cache_write_then_offline_replay_is_identical(tmp_path):
    cache = tmp_path / "var" / "vnd"
    online = VndProvider(fetcher=Fake(), cache_dir=cache, cache_mode="write", now=LATE, sleep=lambda s: None)
    a = online.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))["AAA"]
    bm = online.get_benchmark("DEMOINDEX", D("2030-07-01"), D("2030-07-31"))
    m1 = online.metadata()
    assert len(list(cache.glob("*.json"))) == 4

    def forbidden(url, timeout):
        raise AssertionError("offline không được gọi mạng")

    off = VndProvider(fetcher=forbidden, cache_dir=cache, cache_mode="offline", now=LATE)
    b = off.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))["AAA"]
    assert {d: x.close for d, x in b.bars.items()} == {d: x.close for d, x in a.bars.items()}
    assert off.get_benchmark("DEMOINDEX", D("2030-07-01"), D("2030-07-31")).closes == bm.closes
    m2 = off.metadata()
    assert m1["content_hash"] == m2["content_hash"] and m2["retrieved_at"] == m1["retrieved_at"]


def test_offline_without_cache_fails_clearly(tmp_path):
    p = VndProvider(fetcher=lambda u, t: (_ for _ in ()).throw(AssertionError), cache_dir=tmp_path, cache_mode="offline", now=LATE)
    assert p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31")) == {}
    assert any("offline" in i.message for i in p.issues)
    with pytest.raises(ProviderError):
        p.get_benchmark("DEMOINDEX", D("2030-07-01"), D("2030-07-31"))


def test_cache_mode_validation(tmp_path):
    with pytest.raises(ValueError):
        VndProvider(cache_mode="write")
    with pytest.raises(ValueError):
        VndProvider(cache_dir=tmp_path, cache_mode="bogus")


def test_metadata_records_retrieved_at_and_hash():
    p = mk(now=lambda: datetime(2030, 12, 31, 3, 0, tzinfo=timezone.utc))
    p.get_securities(["AAA"], D("2030-07-01"), D("2030-07-31"))
    m = p.metadata()
    assert m["retrieved_at"] == "2030-12-31T03:00:00+00:00" and len(m["content_hash"]) == 64 and m["request_count"] == 3
    assert "nghìn đồng" in m["price_unit"] and m["actions_coverage"] == "UNKNOWN"


def test_parallel_fetch_keeps_each_ticker_separate():
    def per_ticker(url):
        code = "BBB" if "code:BBB" in url else "AAA"
        body = json.loads(fx("market_vnd_stock_prices_AAA.json"))
        for r in body["data"]:
            r["code"] = code
        return 200, json.dumps(body).encode()

    fake = Fake({"stock_prices": per_ticker})
    p = mk(fake, max_workers=3, fetch_events=False, fetch_stock_info=False)
    out = p.get_securities(["AAA", "BBB"], D("2030-07-01"), D("2030-07-31"))
    assert set(out) == {"AAA", "BBB"} and out["BBB"].ticker == "BBB"


def test_auto_verify_stock_dividend_by_adclose_jump():
    """adClose/close nhảy đúng 1/hệ số tại ngày ex thì xác minh; lệch thì giữ chưa xác minh (cổ tức tiền không bị đụng)."""
    from decimal import Decimal
    from competition_engine.domain import ActionType, CorporateAction, PriceBar
    from competition_engine.market_data.vnd_provider import _auto_verify_stock_actions
    ex = D("2030-07-03")
    ev = CorporateAction("a", "AAA", ActionType.STOCK_DIVIDEND, ex, terms={"share_multiplier": Decimal("1.25")}, verified=False)
    cash = CorporateAction("b", "AAA", ActionType.CASH_DIVIDEND, D("2030-07-20"), terms={"cash_per_share": Decimal("5")}, verified=False)   # ngày khác, giá không nhảy: không xác minh được
    good = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("100"), adjusted_close=Decimal("80")), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("80"), adjusted_close=Decimal("80"))}
    out = _auto_verify_stock_actions([ev, cash], good)
    assert out[0].verified is True and out[1].verified is False
    bad = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("100"), adjusted_close=Decimal("100")), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("80"), adjusted_close=Decimal("80"))}
    assert _auto_verify_stock_actions([ev], bad)[0].verified is False


def test_auto_verify_rights_by_adclose_jump_matches_terp():
    from decimal import Decimal
    from competition_engine.domain import ActionType, CorporateAction, PriceBar
    from competition_engine.market_data.vnd_provider import _auto_verify_stock_actions
    ex = D("2030-07-03")
    ev = CorporateAction("r", "AAA", ActionType.RIGHTS, ex, terms={"ratio_pct": Decimal("20"), "subscription_price": Decimal("50")}, verified=False)
    f = Decimal("110") / Decimal("120")                                       # 1/m, m = 100*1,2/(100+0,2*50)
    good = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("100"), adjusted_close=Decimal("100") * f), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("92"), adjusted_close=Decimal("92"))}
    assert _auto_verify_stock_actions([ev], good)[0].verified is True
    flat = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("100"), adjusted_close=Decimal("100")), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("92"), adjusted_close=Decimal("92"))}
    assert _auto_verify_stock_actions([ev], flat)[0].verified is False


def test_auto_verify_same_day_stock_actions_use_additive_factor():
    from decimal import Decimal
    from competition_engine.domain import ActionType, CorporateAction, PriceBar
    from competition_engine.market_data.vnd_provider import _auto_verify_stock_actions
    ex = D("2030-07-03")
    acts = [CorporateAction("b", "AAA", ActionType.BONUS_SHARES, ex, terms={"share_multiplier": Decimal("1.05")}, verified=False),
            CorporateAction("s", "AAA", ActionType.STOCK_DIVIDEND, ex, terms={"share_multiplier": Decimal("1.25")}, verified=False)]
    f = Decimal(1) / Decimal("1.30")                                          # vendor điều chỉnh đúng 1/1,30
    bars = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("130"), adjusted_close=Decimal("130") * f), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("100"), adjusted_close=Decimal("100"))}
    assert all(a.verified for a in _auto_verify_stock_actions(acts, bars))
    wrong = Decimal(1) / Decimal("1.3125")                                    # nếu nhân chồng thì lệch ~1%: không được qua dung sai 0,5%
    bars2 = {D("2030-07-02"): PriceBar(D("2030-07-02"), Decimal("130"), adjusted_close=Decimal("130") * wrong), D("2030-07-03"): PriceBar(D("2030-07-03"), Decimal("100"), adjusted_close=Decimal("100"))}
    assert not any(a.verified for a in _auto_verify_stock_actions(acts, bars2))


def _bars(rows):
    from decimal import Decimal
    from competition_engine.domain import PriceBar
    return {D(d): PriceBar(D(d), Decimal(str(c)), adjusted_close=Decimal(str(a))) for d, c, a in rows}


def test_auto_verify_cash_dividend_and_coverage_complete():
    """Cổ tức tiền: vendor trừ đúng c khỏi giá quá khứ (NT2 thật: adj 23.050 / close 24.050 với c=1.000). Khớp -> verified và độ phủ COMPLETE."""
    from decimal import Decimal
    from competition_engine.domain import ActionType, CorporateAction
    from competition_engine.market_data.vnd_provider import _actions_coverage, _auto_verify_stock_actions
    ev = CorporateAction("c", "AAA", ActionType.CASH_DIVIDEND, D("2030-07-03"), terms={"cash_per_share": Decimal("1000")}, verified=False)
    bars = _bars([("2030-07-01", 24050, 23050), ("2030-07-02", 24050, 23050), ("2030-07-03", 22900, 22900), ("2030-07-04", 22800, 22800)])
    out = _auto_verify_stock_actions([ev], bars)
    assert out[0].verified is True and _actions_coverage(out, bars) == "COMPLETE"
    wrong = CorporateAction("c", "AAA", ActionType.CASH_DIVIDEND, D("2030-07-03"), terms={"cash_per_share": Decimal("500")}, verified=False)
    assert _auto_verify_stock_actions([wrong], bars)[0].verified is False                # nửa mức cổ tức: lệch >0,1%
    assert _actions_coverage(_auto_verify_stock_actions([wrong], bars), bars) == "UNKNOWN"


def test_coverage_unknown_when_adclose_jump_has_no_event():
    from competition_engine.market_data.vnd_provider import _actions_coverage
    bars = _bars([("2030-07-01", 100, 95), ("2030-07-02", 100, 95), ("2030-07-03", 90, 90)])   # nhảy adClose không có sự kiện nào giải thích
    assert _actions_coverage([], bars) == "UNKNOWN"
    flat = _bars([("2030-07-01", 100, 100), ("2030-07-02", 101, 101)])
    assert _actions_coverage([], flat) == "COMPLETE"                                      # không có điều chỉnh nào cũng là đầy đủ
    assert _actions_coverage([], {}) == "UNKNOWN"


def test_coverage_ignores_unverifiable_action_on_first_bar_date():
    """DRI thật: cổ tức ex 22/09 trùng phiên đầu của dữ liệu (không có phiên trước để đối chiếu), nằm trước mọi ngày vào => không chặn độ phủ."""
    from decimal import Decimal
    from competition_engine.domain import ActionType, CorporateAction
    from competition_engine.market_data.vnd_provider import _actions_coverage
    early = CorporateAction("e", "AAA", ActionType.CASH_DIVIDEND, D("2030-07-01"), terms={"cash_per_share": Decimal("1000")}, verified=False)
    bars = _bars([("2030-07-01", 14000, 14000), ("2030-07-02", 14500, 14500)])
    assert _actions_coverage([early], bars) == "COMPLETE"
    later = CorporateAction("l", "AAA", ActionType.CASH_DIVIDEND, D("2030-07-02"), terms={"cash_per_share": Decimal("1000")}, verified=False)
    assert _actions_coverage([later], bars) == "UNKNOWN"            # sau phiên đầu mà chưa xác minh thì vẫn chặn
