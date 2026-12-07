# -*- coding: utf-8 -*-
"""Hằng số, đường dẫn, tiện ích kỳ (tháng/quý/năm) dùng chung cho pipeline."""
from __future__ import annotations

import calendar
import datetime as dt
import json
import os
import re
import unicodedata
from dataclasses import dataclass

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VN_TZ = dt.timezone(dt.timedelta(hours=7))

# (id, tên Việt, màu cố định) — SCHEMA mục 8
SEGMENTS = [
    ("INDUSTRY_CONSTRUCTION", "Công nghiệp và xây dựng", "#2938A8"),
    ("RESIDENTIAL_ADMIN", "Quản lý và tiêu dùng dân cư", "#861C52"),
    ("COMMERCIAL_SERVICES", "Thương nghiệp, nhà hàng, khách sạn", "#C98A00"),
    ("AGRICULTURE", "Nông, lâm nghiệp và thủy sản", "#2E8B8B"),
    ("OTHER", "Các hoạt động khác", "#7F8CC2"),
    ("TOTAL", "Tổng điện thương phẩm", "#1D2678"),
]
GROUP_SEGMENTS = [s[0] for s in SEGMENTS if s[0] != "TOTAL"]
SEGMENT_IDS = [s[0] for s in SEGMENTS]
IIP_SEGMENTS = ["IIP_TOTAL", "IIP_MANUFACTURING"]

FREQUENCIES = ("MONTHLY", "QUARTERLY", "ANNUAL")
FREQ_SHORT = {"MONTHLY": "M", "QUARTERLY": "Q", "ANNUAL": "A"}
PERIOD_TYPES = ("SINGLE_PERIOD", "YTD")
METRIC_TYPES = ("VOLUME", "SHARE", "YOY_GROWTH")
RAW_STATUSES = ("ACTUAL", "PRELIMINARY", "ESTIMATED_BY_SOURCE")
STATUS_SHORT = {"ACTUAL": "A", "PRELIMINARY": "P", "ESTIMATED_BY_SOURCE": "E", "DERIVED": "D"}
COMPLETE_SHORT = {"COMPLETE": "C", "PARTIAL": "P", "PUBLISHED_GROWTH_ONLY": "G"}
GEO_FIXED = ["VN", "EVN", "EVNNPC", "EVNSPC", "EVNCPC", "EVNHCMC", "EVNHANOI"]
GEO_TYPES = ("NATIONAL", "UTILITY", "PROVINCIAL_UTILITY", "PROVINCE")
# Năm tổng công ty điện lực dùng cho TRACKED_SUM (SCHEMA mục 5)
TRACKED_SUM_ID = "TRACKED_SUM"
TRACKED_SUM_COMPONENTS = ["EVNNPC", "EVNSPC", "EVNCPC", "EVNHCMC", "EVNHANOI"]


@dataclass
class Paths:
    """Đường dẫn dữ liệu; test truyền thư mục tạm để không đụng data/ production."""
    data_dir: str
    bundle_path: str

    @classmethod
    def default(cls) -> "Paths":
        d = os.path.join(ROOT, "data", "electricity-consumption")
        return cls(d, os.path.join(ROOT, "data", "electricity-consumption.js"))

    @classmethod
    def under(cls, base: str) -> "Paths":
        d = os.path.join(base, "electricity-consumption")
        return cls(d, os.path.join(base, "electricity-consumption.js"))

    def p(self, *parts: str) -> str:
        return os.path.join(self.data_dir, *parts)

    @property
    def raw_dir(self): return self.p("raw")
    @property
    def geography(self): return self.p("geography.json")
    @property
    def timeseries(self): return self.p("timeseries.json")
    @property
    def coverage(self): return self.p("coverage.json")
    @property
    def revisions(self): return self.p("revisions.json")
    @property
    def qc_md(self): return self.p("QC.md")
    @property
    def qc_json(self): return self.p("qc.json")
    @property
    def state(self): return self.p("state.json")
    @property
    def documents_dir(self): return self.p("documents")
    @property
    def pending(self): return self.p("pending_review.json")


def now_iso() -> str:
    return dt.datetime.now(VN_TZ).replace(microsecond=0).isoformat()


def strip_accents(s: str) -> str:
    s = unicodedata.normalize("NFD", s or "")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.replace("đ", "d").replace("Đ", "D")


def norm_text(s: str) -> str:
    """Chuẩn hóa nhãn để so sánh: bỏ dấu, thường, chỉ giữ chữ-số."""
    return re.sub(r"[^a-z0-9]+", " ", strip_accents(s).lower()).strip()


def read_json(path: str, default=None):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (ValueError, OSError):
        return default


def write_json(path: str, obj, indent=2):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent)
        f.write("\n")
    os.replace(tmp, path)


def write_text(path: str, text: str):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(tmp, path)


# ---------------------------------------------------------------- kỳ
def parse_date(s):
    try:
        return dt.date.fromisoformat(s)
    except (TypeError, ValueError):
        return None


def month_end(y: int, m: int) -> dt.date:
    return dt.date(y, m, calendar.monthrange(y, m)[1])


def period_bounds(freq: str, idx: int):
    """(start, end) của kỳ có chỉ số idx. Tháng: y*12+m-1; quý: y*4+q-1; năm: y."""
    if freq == "MONTHLY":
        y, m = divmod(idx, 12)
        return dt.date(y, m + 1, 1), month_end(y, m + 1)
    if freq == "QUARTERLY":
        y, q = divmod(idx, 4)
        return dt.date(y, 3 * q + 1, 1), month_end(y, 3 * q + 3)
    return dt.date(idx, 1, 1), dt.date(idx, 12, 31)


def idx_of(freq: str, d: dt.date) -> int:
    if freq == "MONTHLY":
        return d.year * 12 + d.month - 1
    if freq == "QUARTERLY":
        return d.year * 4 + (d.month - 1) // 3
    return d.year


def fmt_period(freq: str, idx: int) -> str:
    if freq == "MONTHLY":
        y, m = divmod(idx, 12)
        return f"{y:04d}-{m + 1:02d}"
    if freq == "QUARTERLY":
        y, q = divmod(idx, 4)
        return f"{y:04d}-Q{q + 1}"
    return f"{idx:04d}"


def parse_period(freq: str, p: str) -> int:
    if freq == "MONTHLY":
        y, m = p.split("-")
        return int(y) * 12 + int(m) - 1
    if freq == "QUARTERLY":
        y, q = p.split("-Q")
        return int(y) * 4 + int(q) - 1
    return int(p)


PER_YEAR = {"MONTHLY": 12, "QUARTERLY": 4, "ANNUAL": 1}


def days_in_period(freq: str, idx: int) -> int:
    a, b = period_bounds(freq, idx)
    return (b - a).days + 1


def r(x, nd=3):
    return None if x is None else round(x, nd)
