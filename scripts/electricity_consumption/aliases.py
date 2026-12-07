# -*- coding: utf-8 -*-
"""Quy đổi nhãn phạm vi và loại địa bàn của nguồn ngoài về nhãn chuẩn trong geography.json (không đổi số liệu).

File thô của AI/nguồn khác có thể dùng nhãn riêng (PRE_2025_07, POST_2025_07, TRANSITION_2025_*, EVN_GROUP, VN_NATIONAL, ...).
Quy đổi theo đúng nghĩa của nhãn để các bản ghi cùng phạm vi vào CÙNG một chuỗi, không tách đôi chuỗi chỉ vì khác tên.
Bản ghi gốc trong raw/ không bị sửa; nhãn gốc giữ ở `geography_scope_original`.
"""
from __future__ import annotations

# Phạm vi trước mốc 01/07/2025 mang tên khác nhau theo đơn vị (đã có trong geography.json)
_PRE = {"EVNNPC": "2019-01", "EVNSPC": "2019-01", "EVNCPC": "BASELINE", "EVNHCMC": "BASELINE"}

SCOPE_ALIASES = {
    "PRE_2025_07": lambda geo: _PRE.get(geo),
    "POST_2025_07": lambda geo: "2025-07" if geo in _PRE else None,
    # Kỳ lũy kế bao trùm mốc đổi địa bàn: giữ cùng quy ước như số lũy kế đã có (kỳ kết thúc sau mốc thuộc phạm vi mới);
    # YoY của các kỳ này chỉ dùng số công bố, không tự tính xuyên mốc (xử lý ở derive theo scope).
    "TRANSITION_2025_AS_PUBLISHED": lambda geo: "2025-07" if geo in _PRE else None,
    "TRANSITION_2025_UNSPECIFIED": lambda geo: "2025-07" if geo in _PRE else None,
    "EVNHANOI_CONTINUOUS": lambda geo: "BASELINE" if geo == "EVNHANOI" else None,
    "EVN_GROUP": lambda geo: "EVN-GROUP-COMMERCIAL" if geo == "EVN" else None,
}
# IIP (VN) trước đây không gắn scope (None)
_NULL_SCOPE = {("VN", "VN_NATIONAL")}

TYPE_ALIASES = {"UTILITY_GROUP": "UTILITY", "DISTRIBUTION_UTILITY": "UTILITY", "COUNTRY": "NATIONAL"}


def apply_aliases(rec):
    """Trả (bản ghi mới, danh sách thay đổi). Không sửa rec gốc."""
    if not isinstance(rec, dict):
        return rec, []
    out, changes = dict(rec), []
    geo, sc = rec.get("geography_id"), rec.get("geography_scope_version")
    new = None
    if (geo, sc) in _NULL_SCOPE:
        out["geography_scope_version"] = None
        changes.append(f"scope {sc} → null")
    elif sc in SCOPE_ALIASES:
        new = SCOPE_ALIASES[sc](geo)
        if new:
            out["geography_scope_version"] = new
            changes.append(f"scope {sc} → {new}")
    if changes:
        out["geography_scope_original"] = sc
    gt = rec.get("geography_type")
    if gt in TYPE_ALIASES:
        out["geography_type"] = TYPE_ALIASES[gt]
        changes.append(f"loại {gt} → {TYPE_ALIASES[gt]}")
    return out, changes
