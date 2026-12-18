"""Hợp đồng của lớp market_data: Protocol provider + kết quả đồng bộ / báo cáo chất lượng."""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field
from datetime import date
from typing import Iterable, Optional, Protocol, runtime_checkable

from competition_engine.domain import BenchmarkSeries, SecurityData, TradingCalendar

# Nhãn hiển thị cho nguồn API VND (người dùng chốt: hiển thị là Widata).
SOURCE_LABEL_VND = "Widata"
SEVERITIES = ("info", "warning", "error")


class ProviderError(RuntimeError):
    """Lỗi nguồn dữ liệu (mạng bị chặn, phản hồi hỏng, thiếu file...). Thông điệp tiếng Việt, không chứa khóa/bí mật."""


@runtime_checkable
class MarketDataProvider(Protocol):
    """Nguồn giá. Mọi provider trả giá RAW theo VND/cổ phiếu (không phải nghìn đồng), chỉ phiên có giao dịch thật."""

    def get_calendar(self, start: date, end: date) -> TradingCalendar: ...

    def get_securities(self, tickers: Iterable[str], start: date, end: date) -> dict[str, SecurityData]: ...

    def get_benchmark(self, benchmark_id: str, start: date, end: date) -> BenchmarkSeries: ...

    def metadata(self) -> dict:
        """{provider, source, methodology, retrieved_at, content_hash, ...} — mô tả nguồn cho báo cáo chất lượng."""
        ...


@dataclass(frozen=True)
class QualityIssue:
    severity: str          # info | warning | error
    code: str              # vd MISSING_SESSION, DUPLICATE_DATE, INVALID_PRICE, UNIT_SUSPECT, SUSPECTED_CORPORATE_ACTION
    message: str           # tiếng Việt
    entity: str = ""       # vd "AAA", "AAA@2030-07-02", "DEMOINDEX"

    def to_dict(self) -> dict:
        return {"severity": self.severity, "code": self.code, "message": self.message, "entity": self.entity}


@dataclass
class QualityReport:
    """Báo cáo chất lượng dữ liệu của một lần đồng bộ; to_dict() khớp khối `data_quality` của view.json."""
    requested: list[str] = field(default_factory=list)       # mã được yêu cầu
    available: list[str] = field(default_factory=list)       # mã có ít nhất một phiên giá
    missing: list[str] = field(default_factory=list)         # mã không có dữ liệu nào
    stale: list[dict] = field(default_factory=list)          # [{ticker, last_session, stale_sessions, reason}]
    sources: list[dict] = field(default_factory=list)        # [{id,label,methodology,retrieved_at,content_hash}]
    issues: list[QualityIssue] = field(default_factory=list)
    last_sync: Optional[str] = None
    window: dict = field(default_factory=dict)               # {start,end,calendar_end,cutoff}

    @property
    def has_errors(self) -> bool:
        return any(i.severity == "error" for i in self.issues)

    def add(self, issue: QualityIssue) -> None:
        self.issues.append(issue)

    def extend(self, issues: Iterable[QualityIssue]) -> None:
        self.issues.extend(issues)

    def count(self, severity: str) -> int:
        return sum(1 for i in self.issues if i.severity == severity)

    def to_dict(self) -> dict:
        return {
            "coverage": {"requested": len(self.requested), "available": len(self.available), "missing": list(self.missing)},
            "stale": list(self.stale),
            "sources": list(self.sources),
            "issues": [i.to_dict() for i in self.issues],
            "last_sync": self.last_sync,
            "window": dict(self.window),
        }


@dataclass
class MarketBundle:
    """Gói dữ liệu thị trường cho engine (B ghi vào DB). Giá chỉ tới cutoff; lịch có thể dài hơn cutoff vài phiên."""
    calendar: TradingCalendar
    securities: dict[str, SecurityData]
    benchmark: Optional[BenchmarkSeries]
    metadata: dict = field(default_factory=dict)
    window: dict = field(default_factory=dict)
    last_available_session: Optional[date] = None
    data_revision: str = ""      # băm nội dung gói (xác định, tái lập được)


def stable_hash(obj) -> str:
    """SHA-256 của JSON chuẩn hóa (khóa sắp xếp)."""
    raw = json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"), default=str)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def sha256_bytes(*chunks: bytes) -> str:
    h = hashlib.sha256()
    for c in chunks:
        h.update(c)
    return h.hexdigest()
