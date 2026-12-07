# -*- coding: utf-8 -*-
"""Bộ thu thập kiểm tra chất lượng; sinh QC.md + qc.json tự động."""
from __future__ import annotations

import collections

from .common import write_json, write_text

LEVELS = ("error", "warning", "info")


class QC:
    def __init__(self):
        self.issues = []            # {level, cat, msg, ctx}
        self.stats = {}             # số liệu tổng hợp tự do
        self.rejected = []          # {file, index, id, reasons}
        self.tables = {}            # bảng tự do cho báo cáo

    def add(self, level, cat, msg, **ctx):
        self.issues.append({"level": level, "cat": cat, "msg": msg, "ctx": ctx})

    def count(self, level=None, cat=None):
        return sum(1 for i in self.issues
                   if (level is None or i["level"] == level) and (cat is None or i["cat"] == cat))

    def by_cat(self):
        d = collections.OrderedDict()
        for i in self.issues:
            d.setdefault((i["cat"], i["level"]), []).append(i)
        return d

    # ---------------------------------------------------------------- xuất
    def to_json(self, built_at):
        cats = [{"cat": c, "level": l, "n": len(v)} for (c, l), v in self.by_cat().items()]
        return {
            "schema": 1, "built_at": built_at, "stats": self.stats, "categories": cats,
            "rejected": self.rejected, "issues": self.issues, "tables": self.tables,
        }

    def to_markdown(self, built_at, limit=25):
        L = []
        L.append("# QC — electricity_consumption (sinh tự động, không sửa tay)")
        L.append("")
        L.append(f"Dựng lúc: {built_at}. Chi tiết đầy đủ: `data/electricity-consumption/qc.json`.")
        L.append("")
        s = self.stats
        L.append("## 1. Tổng quan")
        L.append("")
        L.append("| Chỉ số | Giá trị |")
        L.append("|---|---|")
        for k in ("raw_files", "records_read", "records_accepted", "records_rejected", "records_duplicate_dropped",
                  "records_unmapped_segment", "keys_with_revision", "series_points", "series", "iip_points",
                  "ytd_growth_records_unused"):
            if k in s:
                L.append(f"| {k} | {s[k]} |")
        L.append(f"| lỗi (error) | {self.count('error')} |")
        L.append(f"| cảnh báo (warning) | {self.count('warning')} |")
        L.append(f"| thông tin (info) | {self.count('info')} |")
        L.append("")
        if s.get("per_file"):
            L.append("## 2. Theo file thô")
            L.append("")
            L.append("| File | Đọc | Nạp | Loại |")
            L.append("|---|---|---|---|")
            for f, d in s["per_file"].items():
                L.append(f"| {f} | {d['read']} | {d['accepted']} | {d['rejected']} |")
            L.append("")
        if self.rejected:
            L.append(f"## 3. Bản ghi bị loại khỏi production ({len(self.rejected)})")
            L.append("")
            reasons = collections.Counter(rs.split(":")[0] for r in self.rejected for rs in r["reasons"])
            L.append("Nhóm lý do: " + "; ".join(f"{k} ×{v}" for k, v in reasons.most_common()))
            L.append("")
            L.append("| File | # | id | Lý do |")
            L.append("|---|---|---|---|")
            for r in self.rejected[:limit * 2]:
                L.append(f"| {r['file']} | {r['index']} | {str(r['id'])[:80]} | {'; '.join(r['reasons'])[:200]} |")
            if len(self.rejected) > limit * 2:
                L.append(f"| … | | | còn {len(self.rejected) - limit * 2} bản ghi (xem qc.json) |")
            L.append("")
        L.append("## 4. Kiểm tra theo loại")
        L.append("")
        titles = {
            "group_sum_vs_total": "Tổng 5 nhóm so với TOTAL",
            "share": "Tỷ trọng",
            "yoy_published_vs_computed": "YoY công bố so với tự tính",
            "duplicate_source": "Trùng nguồn / cùng id",
            "scope": "Đổi phạm vi / scope_version",
            "revision": "Revision (số mới khác số cũ)",
            "derive_conflict": "Số trực tiếp so với số tự suy (lũy kế/quý)",
            "ytd": "Lũy kế (YTD)",
            "contribution": "Đóng góp tăng trưởng",
            "tracked_sum": "Tổng các đơn vị theo dõi (TRACKED_SUM)",
            "record_warning": "Cảnh báo bản ghi",
            "unmapped_segment": "Nhóm khách hàng chưa map",
            "pending_review": "Hàng chờ review (adapter)",
            "adapter": "Adapter nguồn",
            "geography": "geography.json",
        }
        if not self.issues:
            L.append("Không có vấn đề nào được ghi nhận.")
            L.append("")
        for (cat, level), items in self.by_cat().items():
            L.append(f"### {titles.get(cat, cat)} — {level} ({len(items)})")
            L.append("")
            for i in items[:limit]:
                L.append(f"- {i['msg']}")
            if len(items) > limit:
                L.append(f"- … còn {len(items) - limit} mục (xem qc.json)")
            L.append("")
        for name, rows in self.tables.items():
            if not rows:
                continue
            L.append(f"## Bảng: {name}")
            L.append("")
            cols = list(rows[0].keys())
            L.append("| " + " | ".join(cols) + " |")
            L.append("|" + "---|" * len(cols))
            for row in rows[:60]:
                L.append("| " + " | ".join("" if row.get(c) is None else str(row.get(c)) for c in cols) + " |")
            if len(rows) > 60:
                L.append(f"| … còn {len(rows) - 60} dòng (xem qc.json) |" + " |" * (len(cols) - 1))
            L.append("")
        return "\n".join(L) + "\n"

    def write(self, paths, built_at):
        write_text(paths.qc_md, self.to_markdown(built_at))
        write_json(paths.qc_json, self.to_json(built_at), indent=None)
