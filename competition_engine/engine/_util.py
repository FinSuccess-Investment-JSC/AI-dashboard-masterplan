"""Tiện ích nhỏ dùng chung trong engine (thuần, không I/O)."""
from __future__ import annotations

from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_EVEN
from typing import Optional

from competition_engine.domain import Flag


def fmt_date(d: Optional[date]) -> str:
    return d.strftime("%d/%m/%Y") if d else "—"


def to_decimal(x) -> Optional[Decimal]:
    if x is None or isinstance(x, bool):
        return None
    if isinstance(x, Decimal):
        return x if x.is_finite() else None
    try:
        v = Decimal(str(x))
    except (InvalidOperation, ValueError):
        return None
    return v if v.is_finite() else None


def quantize(x: Decimal, precision: int) -> Decimal:
    """Làm tròn ROUND_HALF_EVEN tới `precision` chữ số thập phân (chỉ dùng cho metric xếp hạng)."""
    q = x.quantize(Decimal(1).scaleb(-precision), rounding=ROUND_HALF_EVEN)
    return q.copy_abs() if q.is_zero() else q     # tránh -0.0000 (số âm rất nhỏ làm tròn về 0) lọt ra JSON/CSV


def flag(code: str, message: str, severity: str = "warning") -> Flag:
    return Flag(code=code, message=message, severity=severity)


def has_flag(flags, code: str) -> bool:
    return any(f.code == code for f in flags)
