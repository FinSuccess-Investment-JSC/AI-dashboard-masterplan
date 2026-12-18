"""Fixture tổng hợp cho test engine: ticker AAA/BBB..., giá giả, lịch giả (thứ Hai–thứ Sáu)."""
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from typing import Iterable, Optional

from competition_engine.domain import (
    ActionType, BenchmarkBasis, BenchmarkSeries, CorporateAction, EngineInput, EntryPolicy, PickInput, PriceBar, Rules,
    SecurityData, TradingCalendar,
)

END = date(2026, 9, 30)  # thứ Tư


def d(s) -> date:
    return s if isinstance(s, date) else date.fromisoformat(s)


def D(x) -> Decimal:
    return x if isinstance(x, Decimal) else Decimal(str(x))


def weekday_calendar(start="2026-07-01", end="2026-10-30", holidays: Iterable = ()) -> TradingCalendar:
    hol = {d(h) for h in holidays}
    cur, last, out = d(start), d(end), []
    while cur <= last:
        if cur.weekday() < 5 and cur not in hol:
            out.append(cur)
        cur += timedelta(days=1)
    return TradingCalendar(out)


def make_rules(**kw) -> Rules:
    base = dict(competition_year=2026, start_date=None, submission_deadline=None, end_date=END,
                entry_policy=EntryPolicy.SAME_DAY_CLOSE)
    base.update(kw)
    return Rules(**base)


def make_bars(prices: dict, adjusted: Optional[dict] = None) -> dict:
    out = {}
    for k, v in prices.items():
        s = d(k)
        adj = None if adjusted is None or k not in adjusted else D(adjusted[k])
        out[s] = PriceBar(session=s, close=D(v), adjusted_close=adj)
    return out


def make_security(sid: str, prices: dict, ticker: Optional[str] = None, exchange: str = "HOSE",
                  actions: Iterable[CorporateAction] = (), coverage: str = "COMPLETE", suspended: Iterable = (),
                  delisted_on=None, adjusted: Optional[dict] = None) -> SecurityData:
    return SecurityData(security_id=sid, ticker=ticker or sid, exchange=exchange, bars=make_bars(prices, adjusted),
                        actions=list(actions), actions_coverage=coverage,
                        suspended_sessions=frozenset(d(x) for x in suspended),
                        delisted_on=d(delisted_on) if delisted_on else None)


def make_benchmark(closes: dict, basis: BenchmarkBasis = BenchmarkBasis.PRICE, benchmark_id: str = "VNINDEX"):
    return BenchmarkSeries(benchmark_id=benchmark_id, basis=basis, closes={d(k): D(v) for k, v in closes.items()})


def split(aid: str, sid: str, ex: str, mult) -> CorporateAction:
    return CorporateAction(aid, sid, ActionType.STOCK_SPLIT, d(ex), terms={"share_multiplier": D(mult)})


def cash_div(aid: str, sid: str, ex: str, cps) -> CorporateAction:
    return CorporateAction(aid, sid, ActionType.CASH_DIVIDEND, d(ex), terms={"cash_per_share": D(cps)})


def rights(aid: str, sid: str, ex: str) -> CorporateAction:
    return CorporateAction(aid, sid, ActionType.RIGHTS, d(ex), terms={"ratio": "1:5", "price": 10000})


def make_pick(pid: str, member: str, sid: str = "AAA", sub="2026-07-01", exchange: str = "HOSE", **kw) -> PickInput:
    base = dict(pick_id=pid, member_id=member, member_name=f"TV {member}", security_id=sid, ticker=sid,
                exchange=exchange, submission_date=d(sub))
    base.update(kw)
    return PickInput(**base)


def make_input(picks, securities, benchmark=None, rules: Optional[Rules] = None, as_of="2026-09-30",
               calendar: Optional[TradingCalendar] = None, **kw) -> EngineInput:
    return EngineInput(rules=rules or make_rules(), calendar=calendar or weekday_calendar(), picks=list(picks),
                       securities={s.security_id: s for s in securities}, benchmark=benchmark,
                       requested_as_of=d(as_of), **kw)
