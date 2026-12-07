# -*- coding: utf-8 -*-
"""Chuẩn hóa đơn vị: GWh cho VOLUME, % cho SHARE/YOY_GROWTH."""
from __future__ import annotations

import re

from .common import strip_accents

# hệ số quy về GWh (1 triệu kWh = 1 GWh; 1 tỷ kWh = 1.000 GWh; 1 MWh = 0,001 GWh)
_VOLUME_FACTORS = {
    "gwh": 1.0,
    "trieukwh": 1.0,
    "trkwh": 1.0,
    "mkwh": 1.0,
    "millionkwh": 1.0,
    "mwh": 0.001,
    "kwh": 1e-6,
    "tykwh": 1000.0,
    "billionkwh": 1000.0,
    "twh": 1000.0,
    "tygwh": 1000.0,
}
_PERCENT = {"%", "percent", "phantram", "pct"}


def _key(unit: str) -> str:
    unit = re.sub(r"\([^)]*\)", "", unit or "")     # bỏ chú thích trong ngoặc: "triệu kWh (nguồn ghi ...)"
    s = strip_accents(unit).lower()
    return re.sub(r"[\s.\-_/]", "", s)


def volume_factor(unit):
    """Hệ số quy về GWh; None nếu đơn vị lạ."""
    if not isinstance(unit, str):
        return None
    k = _key(unit)
    return _VOLUME_FACTORS.get(k)


def is_percent_unit(unit) -> bool:
    return isinstance(unit, str) and (unit.strip() == "%" or _key(unit) in _PERCENT)


def normalize_value(metric: str, value, unit):
    """(giá trị chuẩn, đơn vị chuẩn) hoặc raise ValueError với thông điệp tiếng Việt."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError("giá trị không phải số")
    if value != value or value in (float("inf"), float("-inf")):
        raise ValueError("giá trị không hữu hạn")
    if metric == "VOLUME":
        f = volume_factor(unit)
        if f is None:
            raise ValueError(f"đơn vị lạ cho VOLUME: {unit!r}")
        return round(value * f, 6), "GWh"
    if not is_percent_unit(unit):
        raise ValueError(f"đơn vị lạ cho {metric}: {unit!r}")
    return float(value), "%"
