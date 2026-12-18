"""Hợp đồng dữ liệu dùng chung cho cuộc thi chọn cổ phiếu (KHÔNG import mạng/DB ở đây).

Mọi agent import từ file này. Chỉ thêm, không đổi nghĩa trường đã có; cần đổi thì ghi vào STATUS.md.
Quy ước: tiền = Decimal (VND/cổ phiếu, không phải nghìn đồng); lợi suất = Decimal dạng phân số (0.15 = +15%);
excess_pp = điểm phần trăm; None = không tính được (luôn kèm reason/flag), tuyệt đối không dùng 0 thay cho thiếu.
"""
from __future__ import annotations

import bisect
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from enum import Enum
from typing import Optional

ENGINE_VERSION = "0.1.0"


class CompetitionStatus(str, Enum):
    DRAFT = "DRAFT"; PROVISIONAL = "PROVISIONAL"; REVIEW = "REVIEW"; FINALIZED = "FINALIZED"


class EntryPolicy(str, Enum):
    SAME_DAY_CLOSE = "SAME_DAY_CLOSE"; NEXT_SESSION_CLOSE = "NEXT_SESSION_CLOSE"
    # Thể lệ thật (người dùng chốt 18/12/2026): giá vào = close phiên cuối cùng <= thứ Sáu gần nhất KHÔNG MUỘN HƠN ngày nộp (nộp T6 -> chính T6)
    PRIOR_FRIDAY_CLOSE = "PRIOR_FRIDAY_CLOSE"


class ReturnBasis(str, Enum):
    PRICE_RETURN = "PRICE_RETURN"; TOTAL_RETURN = "TOTAL_RETURN"


class BenchmarkBasis(str, Enum):
    PRICE = "PRICE"; TOTAL_RETURN = "TOTAL_RETURN"


class RankingMetric(str, Enum):
    RAW_RETURN = "RAW_RETURN"; EXCESS_RETURN_PPT = "EXCESS_RETURN_PPT"; RELATIVE_RETURN = "RELATIVE_RETURN"


class MemberAggregation(str, Enum):
    EQUAL_WEIGHT_PER_PICK = "EQUAL_WEIGHT_PER_PICK"; ONE_PICK_PER_MEMBER = "ONE_PICK_PER_MEMBER"


class CashDividendPolicy(str, Enum):
    CASH_HELD = "CASH_HELD"; REINVEST = "REINVEST"


class PickStatus(str, Enum):
    VALID = "VALID"                       # đủ dữ liệu, tính được, tính official
    STALE_PROVISIONAL = "STALE_PROVISIONAL"  # định giá bằng giá cũ trong ngưỡng max_stale_sessions, chỉ PROVISIONAL
    PENDING = "PENDING"                   # chưa có giá vào / chưa tới phiên vào
    REVIEW_REQUIRED = "REVIEW_REQUIRED"   # rights/M&A/delisting/stale quá ngưỡng/giá manual lệch basis...
    INELIGIBLE = "INELIGIBLE"             # vào sau end_date, sai sàn, quá hạn nộp...
    WITHDRAWN = "WITHDRAWN"; DISQUALIFIED = "DISQUALIFIED"  # admin đặt, có lý do + audit


class EntryStatus(str, Enum):
    RESOLVED = "RESOLVED"; PENDING = "PENDING"; MISSING_ENTRY = "MISSING_ENTRY"
    INELIGIBLE = "INELIGIBLE"; REVIEW_REQUIRED = "REVIEW_REQUIRED"


class ActionType(str, Enum):
    CASH_DIVIDEND = "CASH_DIVIDEND"   # terms: {"cash_per_share": Decimal}  (VND/cp)
    STOCK_SPLIT = "STOCK_SPLIT"       # terms: {"share_multiplier": Decimal} số cp sau / số cp trước (2-for-1 => 2)
    BONUS_SHARES = "BONUS_SHARES"     # như STOCK_SPLIT (thưởng 20% => 1.2)
    STOCK_DIVIDEND = "STOCK_DIVIDEND" # như STOCK_SPLIT
    RIGHTS = "RIGHTS"                 # terms tự do; engine KHÔNG đoán => REVIEW_REQUIRED nếu chưa có rule
    SPINOFF = "SPINOFF"; DELISTING = "DELISTING"; MERGER = "MERGER"  # => REVIEW_REQUIRED


@dataclass(frozen=True)
class Rules:
    """Một rule_version đã duyệt (config_json). Không hardcode năm/ticker/thành viên."""
    competition_year: int
    start_date: Optional[date]
    submission_deadline: Optional[date]
    end_date: date
    timezone: str = "Asia/Ho_Chi_Minh"
    permitted_exchanges: tuple[str, ...] = ("HOSE", "HNX", "UPCOM")
    entry_policy: EntryPolicy = EntryPolicy.NEXT_SESSION_CLOSE
    return_basis: ReturnBasis = ReturnBasis.PRICE_RETURN
    benchmark_id: str = "VNINDEX"
    benchmark_basis: BenchmarkBasis = BenchmarkBasis.PRICE
    ranking_metric: RankingMetric = RankingMetric.RAW_RETURN
    member_aggregation: MemberAggregation = MemberAggregation.EQUAL_WEIGHT_PER_PICK
    official_precision: int = 4            # số chữ số thập phân của return dạng phân số khi xếp hạng
    max_stale_sessions: int = 0
    transaction_costs: Decimal = Decimal("0")
    cash_dividend_policy: CashDividendPolicy = CashDividendPolicy.CASH_HELD
    allow_manual_entry_price: bool = False
    min_picks_per_member: Optional[int] = None
    allow_basis_mismatch_excess: bool = False  # TOTAL_RETURN cổ phiếu vs benchmark PRICE: mặc định cấm tính excess official


@dataclass(frozen=True)
class PriceBar:
    session: date
    close: Decimal                          # RAW close, VND/cp
    open: Optional[Decimal] = None
    adjusted_close: Optional[Decimal] = None  # của nhà cung cấp; CHỈ để đối chiếu, không mặc định là total return
    volume: Optional[int] = None


@dataclass(frozen=True)
class CorporateAction:
    action_id: str
    security_id: str
    action_type: ActionType
    ex_date: date                           # ngày giao dịch không hưởng quyền (hiệu lực lên giá)
    record_date: Optional[date] = None
    terms: dict = field(default_factory=dict)
    verified: bool = True
    source_id: str = ""


@dataclass
class SecurityData:
    security_id: str
    ticker: str
    exchange: str
    bars: dict[date, PriceBar] = field(default_factory=dict)   # chỉ phiên có giao dịch thật; KHÔNG forward-fill
    actions: list[CorporateAction] = field(default_factory=list)
    actions_coverage: str = "UNKNOWN"       # COMPLETE | UNKNOWN
    suspended_sessions: frozenset = frozenset()
    delisted_on: Optional[date] = None
    source_id: str = ""


@dataclass
class BenchmarkSeries:
    benchmark_id: str
    basis: BenchmarkBasis
    closes: dict[date, Decimal] = field(default_factory=dict)
    source_id: str = ""


class TradingCalendar:
    """Lịch phiên giao dịch (sàn Việt Nam, một lịch chung HOSE/HNX/UPCOM)."""

    def __init__(self, sessions):
        self.sessions: list[date] = sorted(set(sessions))

    def is_session(self, d: date) -> bool:
        i = bisect.bisect_left(self.sessions, d)
        return i < len(self.sessions) and self.sessions[i] == d

    def on_or_after(self, d: date) -> Optional[date]:
        i = bisect.bisect_left(self.sessions, d)
        return self.sessions[i] if i < len(self.sessions) else None

    def after(self, d: date) -> Optional[date]:
        i = bisect.bisect_right(self.sessions, d)
        return self.sessions[i] if i < len(self.sessions) else None

    def on_or_before(self, d: date) -> Optional[date]:
        i = bisect.bisect_right(self.sessions, d)
        return self.sessions[i - 1] if i else None

    def between(self, start: date, end: date) -> list[date]:
        """Các phiên trong [start, end] gồm cả hai đầu."""
        return self.sessions[bisect.bisect_left(self.sessions, start):bisect.bisect_right(self.sessions, end)]

    def count_after(self, start: date, end: date) -> int:
        """Số phiên SAU start đến hết end (HoldingSessions). start==end => 0."""
        return max(0, len(self.between(start, end)) - (1 if self.is_session(start) else 0))


@dataclass(frozen=True)
class PickInput:
    pick_id: str
    member_id: str
    member_name: str
    security_id: str
    ticker: str
    exchange: str
    submission_date: date
    submission_timestamp: Optional[str] = None
    official_entry_price: Optional[Decimal] = None   # giá vào tham chiếu được tổ chức chấp nhận (nếu có)
    entry_price_source: str = ""
    thesis: str = ""
    admin_status: Optional[PickStatus] = None        # WITHDRAWN / DISQUALIFIED do admin đặt
    admin_reason: str = ""
    entry_price_basis: str = "RAW"                   # RAW | ADJUSTED: cơ sở của official_entry_price (Agent A thêm 18/12/2026)


@dataclass
class EngineInput:
    rules: Rules
    calendar: TradingCalendar
    picks: list[PickInput]
    securities: dict[str, SecurityData]              # theo security_id
    benchmark: Optional[BenchmarkSeries]
    requested_as_of: date
    data_revision: str = ""
    rule_version: str = ""
    last_available_session: Optional[date] = None    # phiên cuối provider đã công bố đủ (None => lấy từ lịch/giá)


@dataclass(frozen=True)
class Flag:
    code: str        # vd STALE_PRICE, UNVERIFIED_ADJUSTMENT, BENCHMARK_MISSING, BASIS_MISMATCH, RIGHTS_UNVERIFIED
    message: str     # tiếng Việt, hiển thị trực tiếp
    severity: str = "warning"   # info | warning | error


@dataclass
class PickResult:
    pick_id: str
    member_id: str
    member_name: str
    ticker: str
    exchange: str
    submission_date: date
    status: PickStatus
    entry_status: EntryStatus
    entry_session: Optional[date] = None
    entry_price: Optional[Decimal] = None          # giá thực thi (raw)
    entry_price_source: str = ""
    entry_reason: str = ""                          # giải thích phiên vào (vd "Ngày nghỉ → phiên kế tiếp")
    valuation_session: Optional[date] = None
    price_session: Optional[date] = None            # phiên của giá cổ phiếu dùng định giá (≠ valuation nếu stale)
    end_price: Optional[Decimal] = None             # raw close tại price_session
    holding_sessions: Optional[int] = None
    holding_days: Optional[int] = None
    stock_return: Optional[Decimal] = None
    benchmark_return: Optional[Decimal] = None
    excess_pp: Optional[Decimal] = None
    relative_return: Optional[Decimal] = None
    max_drawdown: Optional[Decimal] = None
    volatility: Optional[Decimal] = None            # None nếu < 2 return ngày hợp lệ
    metric_value: Optional[Decimal] = None          # giá trị theo ranking_metric đã làm tròn official_precision
    rank: Optional[int] = None                      # dense rank trên TOÀN BỘ pick đủ điều kiện official
    official: bool = False                          # đủ điều kiện vào bảng official
    flags: list[Flag] = field(default_factory=list)
    unavailable: dict[str, str] = field(default_factory=dict)  # tên metric -> lý do (khi giá trị None)


@dataclass(frozen=True)
class SeriesPoint:
    session: date
    holding_index: int                 # 0 tại entry
    stock_wealth: Decimal              # chuẩn hóa 100 tại entry (nhất quán basis)
    benchmark_wealth: Optional[Decimal]
    raw_return: Decimal
    excess_pp: Optional[Decimal]
    drawdown: Decimal                  # <= 0


@dataclass
class MemberResult:
    member_id: str
    member_name: str
    count_total: int
    count_valid: int
    count_pending: int
    count_excluded: int                # REVIEW/INELIGIBLE/WITHDRAWN/DISQUALIFIED
    raw_mean: Optional[Decimal] = None
    excess_mean_pp: Optional[Decimal] = None
    win_rate_vs_benchmark: Optional[Decimal] = None
    best_pick_id: Optional[str] = None
    worst_pick_id: Optional[str] = None
    mean_holding_sessions: Optional[Decimal] = None
    metric_value: Optional[Decimal] = None
    rank: Optional[int] = None
    status: str = "PROVISIONAL"        # OFFICIAL chỉ khi mọi pick của thành viên đủ điều kiện official
    flags: list[Flag] = field(default_factory=list)


@dataclass
class EngineOutput:
    effective_as_of: date
    price_session: Optional[date]
    end_session: Optional[date]
    picks: list[PickResult]
    members: list[MemberResult]
    series: dict[str, list[SeriesPoint]]            # theo pick_id; không có điểm trước entry
    summary: dict                                   # xem DESIGN.md §view.json
    warnings: list[Flag] = field(default_factory=list)
    engine_version: str = ENGINE_VERSION
