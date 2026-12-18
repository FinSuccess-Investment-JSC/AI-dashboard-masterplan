"""Đồng bộ dữ liệu thị trường cho một cuộc thi: tải cửa sổ tối thiểu theo pick, kiểm tra, trả (bundle, quality_report).

Không ghi DB (lớp lưu trữ làm việc đó). Không dùng giá SAU cutoff: mọi dòng giá/benchmark sau cutoff bị loại (kèm ghi chú),
chỉ lịch phiên được kéo dài thêm vài phiên để xác định phiên vào của pick nộp sát/sau hạn.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Callable, Iterable, Optional

from competition_engine.domain import BenchmarkSeries, EntryPolicy, PickInput, Rules, SecurityData, TradingCalendar
from competition_engine.engine.entry import prior_friday
from .calendar import DayKind, classify_day, stale_sessions
from .contracts import MarketBundle, MarketDataProvider, QualityIssue, QualityReport, stable_hash
from .validation import validate_benchmark, validate_security


# PRIOR_FRIDAY_CLOSE: giá vào là T6 trước ngày nộp (tối đa 7 ngày lịch, lùi thêm nếu T6 nghỉ lễ) -> tải lùi đủ buffer.
PRIOR_FRIDAY_LOOKBACK_DAYS = 14


def effective_cutoff(rules: Rules, as_of: Optional[date]) -> date:
    """Cutoff dữ liệu = min(as_of, end_date); chưa chốt phiên cuối thì engine tự lùi theo last_available_session."""
    return min(as_of, rules.end_date) if as_of else rules.end_date


def sync_market(
    provider: MarketDataProvider,
    picks: Iterable[PickInput],
    rules: Rules,
    *,
    as_of: Optional[date] = None,
    calendar_buffer_days: int = 10,
    clock: Optional[Callable[[], datetime]] = None,
) -> tuple[MarketBundle, QualityReport]:
    picks = list(picks)
    cutoff = effective_cutoff(rules, as_of)
    clock = clock or (lambda: datetime.now(timezone.utc))
    report = QualityReport(last_sync=clock().astimezone(timezone.utc).isoformat(timespec="seconds"))

    # 1) cửa sổ tối thiểu: từ ngày nộp sớm nhất của TỪNG mã tới cutoff
    first_sub: dict[str, date] = {}
    for p in picks:
        tk = p.ticker.strip().upper()
        first_sub[tk] = min(first_sub.get(tk, p.submission_date), p.submission_date)
    if rules.entry_policy == EntryPolicy.PRIOR_FRIDAY_CLOSE:
        first_sub = {tk: d - timedelta(days=PRIOR_FRIDAY_LOOKBACK_DAYS) for tk, d in first_sub.items()}
    report.requested = sorted(first_sub)
    if not picks:
        report.add(QualityIssue("warning", "NO_PICKS", "Không có pick nào để đồng bộ dữ liệu.", ""))
    g_start = min(first_sub.values()) if first_sub else rules.start_date or cutoff
    g_start = min(g_start, cutoff)
    cal_end = cutoff + timedelta(days=calendar_buffer_days)
    report.window = {"start": g_start.isoformat(), "cutoff": cutoff.isoformat(), "calendar_end": cal_end.isoformat(),
                     "per_ticker_start": {k: min(v, cutoff).isoformat() for k, v in sorted(first_sub.items())}}

    # 2) lịch
    calendar = provider.get_calendar(g_start, cal_end)
    if not calendar.sessions:
        report.add(QualityIssue("error", "CALENDAR_EMPTY", "Không dựng được lịch phiên trong cửa sổ; không thể xác định phiên vào/phiên định giá.", "calendar"))

    # 3) giá cổ phiếu: nhóm các mã cùng ngày bắt đầu để gọi một lượt (provider thật chạy song song trong lượt)
    groups: dict[date, list[str]] = {}
    for tk, d in first_sub.items():
        groups.setdefault(min(d, cutoff), []).append(tk)
    securities: dict[str, SecurityData] = {}
    for start, tks in sorted(groups.items()):
        got = provider.get_securities(sorted(tks), start, cutoff)
        for tk, sec in got.items():
            securities[tk] = _trim_security(sec, cutoff, report)
    report.available = sorted(tk for tk, s in securities.items() if s.bars)
    report.missing = sorted(set(first_sub) - set(report.available))
    for tk in report.missing:
        report.add(QualityIssue("error", "SECURITY_NO_DATA", f"{tk}: không có dữ liệu giá nào trong cửa sổ (mã sai, chưa niêm yết hoặc nguồn không có).", tk))

    # 4) benchmark (chỉ tới cutoff)
    benchmark: Optional[BenchmarkSeries] = None
    try:
        benchmark = provider.get_benchmark(rules.benchmark_id, g_start, cutoff)
        extra = [d for d in benchmark.closes if d > cutoff]
        if extra:
            for d in extra:
                del benchmark.closes[d]
            report.add(QualityIssue("info", "POST_CUTOFF_DATA_DROPPED", f"Loại {len(extra)} dòng benchmark sau cutoff {cutoff}.", benchmark.benchmark_id))
    except Exception as e:  # noqa: BLE001 - lỗi nguồn không được làm sập cả lượt đồng bộ
        report.add(QualityIssue("error", "BENCHMARK_FETCH_FAILED", f"Không tải được benchmark {rules.benchmark_id}: {e}", rules.benchmark_id))

    # 5) kiểm tra chất lượng
    for tk, sec in sorted(securities.items()):
        start = min(first_sub.get(tk, g_start), cutoff)
        report.extend(validate_security(sec, calendar, start, cutoff))
    report.extend(validate_benchmark(benchmark, calendar, g_start, cutoff))
    report.extend(getattr(provider, "issues", []) or [])
    report.extend(_entry_data_issues(picks, rules, calendar, securities, cutoff))
    report.extend(_exchange_issues(picks, securities))

    seen: set = set()
    report.issues = [i for i in report.issues if (i.code, i.entity, i.message) not in seen and not seen.add((i.code, i.entity, i.message))]

    # 6) phiên cuối đã có dữ liệu + mã stale tại phiên định giá
    last = None
    if benchmark is not None and benchmark.closes:
        last = max(benchmark.closes)
    elif securities:
        ds = [d for s in securities.values() for d in s.bars]
        last = max(ds) if ds else None
    valuation = calendar.on_or_before(min(cutoff, last)) if last else None
    if valuation:
        for tk, sec in sorted(securities.items()):
            st = stale_sessions(calendar, sec, valuation)
            if st and st[1] > 0:
                kind = classify_day(valuation, calendar, sec)
                reason = {DayKind.SUSPENDED: "SUSPENDED", DayKind.DELISTED: "DELISTED"}.get(kind, "MISSING_DATA")
                report.stale.append({"ticker": tk, "last_session": st[0].isoformat(), "stale_sessions": st[1], "reason": reason})

    # 7) nguồn + băm dữ liệu
    meta = provider.metadata()
    src_id = f"{meta.get('provider', 'provider')}:{str(meta.get('content_hash', ''))[:12]}"
    report.sources.append({"id": src_id, "label": meta.get("source", ""), "methodology": meta.get("methodology", ""),
                           "retrieved_at": meta.get("retrieved_at", ""), "content_hash": meta.get("content_hash", "")})
    bundle = MarketBundle(
        calendar=calendar, securities=securities, benchmark=benchmark, metadata=meta,
        window={"start": g_start, "cutoff": cutoff, "calendar_end": cal_end}, last_available_session=valuation,
        data_revision=_revision(calendar, securities, benchmark),
    )
    return bundle, report


def _exchange_issues(picks: Iterable[PickInput], securities: dict[str, SecurityData]) -> list[QualityIssue]:
    """File khảo sát không có cột sàn: sàn lấy từ nguồn giá (vd VND `floor`). Mã nào cả pick lẫn nguồn đều không biết sàn thì cảnh báo
    (engine sẽ đặt REVIEW_REQUIRED/EXCHANGE_UNKNOWN khi luật giới hạn sàn); không đoán sàn."""
    out: list[QualityIssue] = []
    seen: set[str] = set()
    for p in picks:
        tk = p.ticker.strip().upper()
        if tk in seen or (p.exchange or "").strip():
            continue
        sec = securities.get(tk)
        if sec is not None and (sec.exchange or "").strip():
            continue
        seen.add(tk)
        out.append(QualityIssue("warning", "EXCHANGE_UNRESOLVED",
                                f"{tk}: pick không ghi sàn và nguồn giá cũng không có thông tin sàn; admin cần xác nhận sàn (HOSE/HNX/UPCOM).", tk))
    return out


def _entry_data_issues(picks, rules: Rules, calendar: TradingCalendar, securities: dict[str, SecurityData], cutoff: date) -> list[QualityIssue]:
    """Cảnh báo sớm: pick có phiên vào (theo entry_policy) nhưng nguồn không có giá ngày đó. Việc quyết định trạng thái là của engine."""
    out: list[QualityIssue] = []
    for p in picks:
        if p.official_entry_price is not None:
            continue
        if rules.entry_policy == EntryPolicy.PRIOR_FRIDAY_CLOSE:
            if p.submission_date > rules.end_date:
                continue   # nộp sau ngày kết thúc: engine đặt INELIGIBLE, không cần giá
            cand = calendar.on_or_before(prior_friday(p.submission_date))
        elif rules.entry_policy.value == "NEXT_SESSION_CLOSE":
            cand = calendar.after(p.submission_date)
        else:
            cand = calendar.on_or_after(p.submission_date)
        if cand is None:
            out.append(QualityIssue("info", "ENTRY_SESSION_UNKNOWN", f"Pick {p.pick_id}: lịch không có phiên vào sau {p.submission_date} (lịch chỉ tới {calendar.sessions[-1] if calendar.sessions else 'n/a'}).", p.pick_id))
            continue
        if cand > cutoff:
            continue   # vào sau cutoff: engine đặt INELIGIBLE/PENDING, không cần giá
        sec = securities.get(p.ticker.strip().upper())
        if sec is None or cand in sec.bars:
            continue
        kind = classify_day(cand, calendar, sec)
        out.append(QualityIssue("warning", "ENTRY_PRICE_MISSING", f"Pick {p.pick_id} ({p.ticker}): phiên vào {cand} không có giá ({kind.value}); không điền bằng giá ngày khác.", p.pick_id))
    return out


def _trim_security(sec: SecurityData, cutoff: date, report: QualityReport) -> SecurityData:
    """Phòng thủ: provider lỡ trả dòng sau cutoff thì loại (không dùng dữ liệu tương lai)."""
    extra = [d for d in sec.bars if d > cutoff]
    if extra:
        for d in extra:
            del sec.bars[d]
        report.add(QualityIssue("warning", "POST_CUTOFF_DATA_DROPPED", f"Loại {len(extra)} dòng giá của {sec.ticker} sau cutoff {cutoff}.", sec.ticker))
    sec.actions = [a for a in sec.actions if a.ex_date <= cutoff]
    sec.suspended_sessions = frozenset(d for d in sec.suspended_sessions if d <= cutoff)
    if sec.delisted_on and sec.delisted_on > cutoff:
        sec.delisted_on = None
    return sec


def _revision(calendar: TradingCalendar, securities: dict[str, SecurityData], benchmark: Optional[BenchmarkSeries]) -> str:
    """Băm xác định của toàn bộ dữ liệu đưa vào engine (không phụ thuộc thời điểm tải)."""
    doc = {
        "calendar": [d.isoformat() for d in calendar.sessions],
        "securities": {
            tk: {
                "exchange": s.exchange, "coverage": s.actions_coverage,
                "bars": [[d.isoformat(), str(b.close), str(b.adjusted_close), str(b.open), b.volume] for d, b in sorted(s.bars.items())],
                "suspended": sorted(d.isoformat() for d in s.suspended_sessions),
                "actions": [[a.action_id, a.action_type.value, a.ex_date.isoformat(), {k: str(v) for k, v in sorted(a.terms.items())}] for a in sorted(s.actions, key=lambda x: (x.ex_date, x.action_id))],
                "delisted_on": s.delisted_on.isoformat() if s.delisted_on else None,
            } for tk, s in sorted(securities.items())
        },
        "benchmark": None if benchmark is None else {"id": benchmark.benchmark_id, "basis": benchmark.basis.value,
                                                       "closes": [[d.isoformat(), str(v)] for d, v in sorted(benchmark.closes.items())]},
    }
    return stable_hash(doc)
