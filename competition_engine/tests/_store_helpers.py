"""Tiện ích dựng dữ liệu tổng hợp cho test lưu trữ (Agent B). Không phải test (tên bắt đầu bằng '_')."""
from __future__ import annotations

import csv
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Iterable, Optional

from competition_engine import competition, imports, marketstore
from competition_engine.db import connect
from competition_engine.domain import (BenchmarkBasis, BenchmarkSeries, EngineOutput, EntryStatus, Flag, MemberResult, PickResult,
                                       PickStatus, PriceBar, SecurityData, SeriesPoint, TradingCalendar)

D = date.fromisoformat
HEADER = ["member_id", "member_name", "ticker", "exchange", "submission_date", "submission_timestamp", "official_entry_price",
          "entry_price_source", "thesis", "external_pick_id"]


def new_db(tmp_path: Path, name: str = "t.db"):
    return connect(tmp_path / name)


def make_competition(conn, cid: str = "c1", *, year: int = 2031, end: str = "2031-07-31", start: Optional[str] = "2031-07-01",
                     benchmark: str = "TESTINDEX", approve: bool = True, overrides: Optional[dict] = None) -> str:
    competition.create_competition(conn, name="Cuộc thi thử nghiệm", year=year, end_date=end, start_date=start, benchmark_id=benchmark,
                                   competition_id=cid, actor="test")
    if approve:
        v = competition.draft_rules(conn, cid, overrides or {}, actor="test")
        competition.approve_rules(conn, cid, v, "tester", "test")
    return cid


def write_picks_csv(path: Path, rows: Iterable[dict], header: Optional[list[str]] = None) -> Path:
    header = header or HEADER
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        for r in rows:
            w.writerow([r.get(h, "") for h in header])
    return path


def pick_row(member_id="M001", name="Thành viên A", ticker="XAA", exch="HOSE", d="2031-07-01", price="", ext="", thesis="") -> dict:
    return {"member_id": member_id, "member_name": name, "ticker": ticker, "exchange": exch, "submission_date": d,
            "official_entry_price": price, "external_pick_id": ext, "thesis": thesis}


def import_rows(conn, cid, tmp_path: Path, rows: list[dict], name="picks.csv", **kw) -> dict:
    path = write_picks_csv(tmp_path / name, rows)
    prev = imports.preview_import(conn, cid, path, actor="test", **kw)
    return imports.commit_import(conn, prev["import_id"], actor="test", **{k: v for k, v in kw.items() if k in ("date_format", "member_map", "create_members_by_name")})


def weekdays(start: date, end: date) -> list[date]:
    out, d = [], start
    while d <= end:
        if d.weekday() < 5:
            out.append(d)
        d += timedelta(days=1)
    return out


def tiny_bundle(sessions: list[date], tickers=("XAA",), bench_id="TESTINDEX") :
    """Gói dữ liệu nhỏ (đối tượng giống MarketBundle) để ghi data revision trong test snapshot/export."""
    from competition_engine.market_data.contracts import MarketBundle
    secs = {}
    for t in tickers:
        secs[t] = SecurityData(security_id=t, ticker=t, exchange="HOSE", bars={s: PriceBar(session=s, close=Decimal(100 + i)) for i, s in enumerate(sessions)},
                               actions_coverage="COMPLETE", source_id="test:market")
    bench = BenchmarkSeries(bench_id, BenchmarkBasis.PRICE, {s: Decimal(1000 + 10 * i) for i, s in enumerate(sessions)}, source_id="test:bench")
    return MarketBundle(calendar=TradingCalendar(sessions), securities=secs, benchmark=bench,
                        metadata={"provider": "test", "source": "Test", "methodology": "tổng hợp", "retrieved_at": "2031-08-01T00:00:00Z",
                                  "content_hash": "abc"}, last_available_session=sessions[-1])


def hand_output(picks: list[tuple], as_of: date, *, price_session: Optional[date] = None, status_map: Optional[dict] = None,
                returns: Optional[dict] = None) -> EngineOutput:
    """Dựng EngineOutput bằng tay. picks = [(pick_id, member_id, member_name, ticker, submission_date)].
    returns: pick_id -> Decimal lợi suất (None = chưa tính, dùng status_map để đặt PENDING...). Hạng dense theo lợi suất giảm dần."""
    status_map, returns = status_map or {}, returns or {}
    results: list[PickResult] = []
    for pid, mid, mname, tk, sub in picks:
        st = status_map.get(pid, PickStatus.VALID)
        ret = returns.get(pid)
        valid = st == PickStatus.VALID and ret is not None
        entry = as_of - timedelta(days=20)
        results.append(PickResult(
            pick_id=pid, member_id=mid, member_name=mname, ticker=tk, exchange="HOSE", submission_date=sub, status=st,
            entry_status=EntryStatus.RESOLVED if valid else EntryStatus.PENDING, entry_session=entry if valid else None,
            entry_price=Decimal("100") if valid else None, entry_price_source="close", valuation_session=as_of if valid else None,
            price_session=price_session or as_of if valid else None, end_price=Decimal("100") * (1 + ret) if valid else None,
            holding_sessions=14 if valid else None, holding_days=20 if valid else None, stock_return=ret if valid else None,
            benchmark_return=Decimal("0.1") if valid else None, excess_pp=(ret - Decimal("0.1")) * 100 if valid else None,
            relative_return=((1 + ret) / Decimal("1.1") - 1) if valid else None, metric_value=ret.quantize(Decimal("0.0001")) if valid else None,
            official=valid, flags=[] if valid else [Flag("MISSING_ENTRY_PRICE", "Thiếu giá vào", "warning")]))
    valid_results = sorted([r for r in results if r.official], key=lambda r: -r.metric_value)
    rank, last = 0, None
    for r in valid_results:
        if r.metric_value != last:
            rank += 1
            last = r.metric_value
        r.rank = rank
    members: dict[str, MemberResult] = {}
    for r in results:
        m = members.setdefault(r.member_id, MemberResult(r.member_id, r.member_name, 0, 0, 0, 0))
        m.count_total += 1
        m.count_valid += 1 if r.official else 0
        m.count_pending += 1 if r.status == PickStatus.PENDING else 0
    for m in members.values():
        vals = [r.stock_return for r in results if r.member_id == m.member_id and r.official]
        m.raw_mean = sum(vals, Decimal(0)) / len(vals) if vals else None
        m.metric_value = m.raw_mean.quantize(Decimal("0.0001")) if vals else None
        m.status = "OFFICIAL" if m.count_valid == m.count_total else "PROVISIONAL"
    ranked_members = sorted([m for m in members.values() if m.metric_value is not None], key=lambda m: -m.metric_value)
    rank, last = 0, None
    for m in ranked_members:
        if m.metric_value != last:
            rank += 1
            last = m.metric_value
        m.rank = rank
    series = {r.pick_id: [SeriesPoint(session=as_of, holding_index=14, stock_wealth=Decimal("100") * (1 + r.stock_return), benchmark_wealth=Decimal("110"),
                                      raw_return=r.stock_return, excess_pp=r.excess_pp, drawdown=Decimal("0"))] for r in results if r.official}
    summary = {"members": len(members), "picks": len(results), "valid": sum(r.official for r in results),
               "stale_provisional": 0, "pending": sum(r.status == PickStatus.PENDING for r in results), "review_required": 0, "ineligible": 0,
               "excluded": 0, "mean_return": None, "median_return": None, "pct_beating_benchmark": None, "coverage": None}
    return EngineOutput(effective_as_of=as_of, price_session=as_of, end_session=as_of, picks=results, members=list(members.values()),
                        series=series, summary=summary)
