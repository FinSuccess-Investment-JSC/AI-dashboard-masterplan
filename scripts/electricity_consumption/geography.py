# -*- coding: utf-8 -*-
"""electricity_geography_mapping (geography.json): đọc lại mỗi lần chạy; tra scope_version theo kỳ."""
from __future__ import annotations

import datetime as dt
import re

from .common import GEO_FIXED, GEO_TYPES, TRACKED_SUM_ID, parse_date, read_json

PC_RE = re.compile(r"^PC_[A-Z0-9_]+$")


class Geography:
    def __init__(self, rows):
        self.rows = [r for r in (rows or []) if isinstance(r, dict) and r.get("geography_id")]
        self.by_id = {}
        for r in self.rows:
            self.by_id.setdefault(r["geography_id"], []).append(r)

    @classmethod
    def load(cls, path: str) -> "Geography":
        data = read_json(path, [])
        if isinstance(data, dict):
            data = data.get("rows") or data.get("geographies") or []
        return cls(data)

    def known(self, geo_id: str) -> bool:
        return geo_id in self.by_id

    @staticmethod
    def valid_id(geo_id) -> bool:
        return isinstance(geo_id, str) and (geo_id in GEO_FIXED or bool(PC_RE.match(geo_id)))

    def versions(self, geo_id: str):
        return sorted({r.get("scope_version") for r in self.by_id.get(geo_id, []) if r.get("scope_version")})

    def scope_for(self, geo_id: str, on: dt.date):
        """scope_version có hiệu lực tại ngày `on`; None nếu không xác định (không đoán)."""
        rows = self.by_id.get(geo_id, [])
        hits = []
        for r in rows:
            a, b = parse_date(r.get("effective_from")), parse_date(r.get("effective_to"))
            if (a is None or on >= a) and (b is None or on <= b):
                hits.append(r)
        if len(hits) == 1:
            return hits[0].get("scope_version")
        return None

    def in_range(self, geo_id: str, scope: str, on: dt.date):
        """True/False nếu biết khoảng hiệu lực của (geo, scope); None nếu không biết."""
        for r in self.by_id.get(geo_id, []):
            if r.get("scope_version") == scope:
                a, b = parse_date(r.get("effective_from")), parse_date(r.get("effective_to"))
                return (a is None or on >= a) and (b is None or on <= b)
        return None

    def parent(self, geo_id: str):
        for r in self.by_id.get(geo_id, []):
            if r.get("parent_geography_id"):
                return r["parent_geography_id"]
        return None

    def ancestors(self, geo_id: str):
        out, cur, seen = [], geo_id, set()
        while True:
            cur = self.parent(cur)
            if not cur or cur in seen:
                return out
            seen.add(cur)
            out.append(cur)

    def overlapping(self, ids) -> bool:
        """True nếu có đơn vị là tổ tiên của đơn vị khác trong danh sách (chồng lấn)."""
        s = set(ids)
        return any(set(self.ancestors(i)) & s for i in ids)

    def display_name(self, geo_id: str):
        rows = self.by_id.get(geo_id)
        return rows[0].get("geography_name") if rows else None
