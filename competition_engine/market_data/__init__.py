"""Lớp dữ liệu thị trường của cuộc thi chọn cổ phiếu: provider (CSV, Widata/VND), lịch phiên, kiểm tra chất lượng, đồng bộ.

Không ghi DB, không tính hiệu suất (việc của engine/ và store). Xem competition_engine/DESIGN.md.
"""
from .contracts import (  # noqa: F401
    MarketBundle, MarketDataProvider, ProviderError, QualityIssue, QualityReport, SOURCE_LABEL_VND,
)
