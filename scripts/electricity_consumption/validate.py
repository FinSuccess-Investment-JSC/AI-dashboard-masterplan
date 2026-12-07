# -*- coding: utf-8 -*-
"""Validate + chuẩn hóa từng bản ghi thô (SCHEMA mục 3). Bản ghi sai bị loại, kèm lý do."""
from __future__ import annotations

import datetime as dt
import re

from . import units
from .common import (FREQUENCIES, GEO_TYPES, IIP_SEGMENTS, METRIC_TYPES, PERIOD_TYPES, RAW_STATUSES,
                     SEGMENT_IDS, month_end, norm_text, parse_date)
from .geography import Geography

# ngưỡng hợp lý để bắt lỗi đơn vị (tỷ/triệu nhầm), tính bằng GWh
_MAX_GWH = {"MONTHLY": 60000.0, "QUARTERLY": 180000.0, "ANNUAL": 800000.0}
_ALL_SEG = set(SEGMENT_IDS) | set(IIP_SEGMENTS)


def _check_period(rec):
    a, b = parse_date(rec.get("period_start")), parse_date(rec.get("period_end"))
    if not a or not b:
        return "period_start/period_end không phải ngày YYYY-MM-DD"
    freq, ptype = rec["frequency"], rec["period_type"]
    if ptype == "SINGLE_PERIOD":
        if freq == "MONTHLY":
            ok = a.day == 1 and b == month_end(a.year, a.month)
        elif freq == "QUARTERLY":
            ok = a.day == 1 and a.month in (1, 4, 7, 10) and b == month_end(a.year, a.month + 2)
        else:
            ok = a == dt.date(a.year, 1, 1) and b == dt.date(a.year, 12, 31)
    else:  # YTD: từ 1/1 đến cuối tháng/quý
        if freq == "MONTHLY":
            ok = a == dt.date(b.year, 1, 1) and b == month_end(b.year, b.month)
        elif freq == "QUARTERLY":
            ok = a == dt.date(b.year, 1, 1) and b == month_end(b.year, b.month) and b.month in (3, 6, 9, 12)
        else:
            ok = a == dt.date(b.year, 1, 1) and b == dt.date(b.year, 12, 31)
    if ok:
        return None
    return f"kỳ không khớp tần suất {freq}/{ptype}: {rec.get('period_start')}..{rec.get('period_end')}"


def validate_record(rec, geo: Geography):
    """Trả (record_chuẩn_hóa | None, [lý do loại], [cảnh báo]). Không sửa bản gốc."""
    errs, warns = [], []
    if not isinstance(rec, dict):
        return None, ["bản ghi không phải object"], warns
    r = dict(rec)

    enums = {"frequency": FREQUENCIES, "period_type": PERIOD_TYPES, "metric_type": METRIC_TYPES}
    for f, allowed in enums.items():
        if r.get(f) not in allowed:
            errs.append(f"{f} không hợp lệ: {r.get(f)!r}")
    if errs:
        return None, errs, warns

    # nguồn: bắt buộc source_url + source_quote
    url = r.get("source_url")
    if not (isinstance(url, str) and re.match(r"^https?://\S+$", url.strip())):
        errs.append("thiếu source_url hợp lệ")
    q = r.get("source_quote")
    if not (isinstance(q, str) and len(q.strip()) >= 3):
        errs.append("thiếu source_quote")

    pe = _check_period(r)
    if pe:
        errs.append(pe)

    gid = r.get("geography_id")
    if not Geography.valid_id(gid):
        errs.append(f"geography_id không hợp lệ: {gid!r}")
    if r.get("geography_type") is not None and r["geography_type"] not in GEO_TYPES:
        warns.append(f"geography_type lạ: {r['geography_type']!r}")

    seg = r.get("customer_segment_id")
    if seg is not None and seg not in _ALL_SEG:
        errs.append(f"customer_segment_id không thuộc mã chuẩn: {seg!r}")
    if seg in IIP_SEGMENTS and (r["metric_type"] != "YOY_GROWTH" or gid != "VN"):
        errs.append("IIP chỉ dùng metric YOY_GROWTH, geography VN")
    if seg is None and not r.get("customer_segment_original"):
        errs.append("thiếu cả customer_segment_id lẫn customer_segment_original")

    if r.get("data_status") not in RAW_STATUSES:
        errs.append(f"data_status không hợp lệ cho bản ghi thô: {r.get('data_status')!r}")

    # giá trị + đơn vị
    ov, ou = r.get("original_value"), r.get("original_unit")
    nv_given = r.get("normalized_value")
    if ov is None and nv_given is not None and r["metric_type"] != "VOLUME" and ou is None:
        ov, ou = nv_given, "%"
    if ov is None:
        errs.append("thiếu original_value (không điền 0, không suy ngược)")
    else:
        try:
            nv, nu = units.normalize_value(r["metric_type"], ov, ou)
        except ValueError as e:
            errs.append(str(e))
            nv = nu = None
        if nv is not None:
            if r["metric_type"] == "VOLUME":
                if nv < 0:
                    errs.append("sản lượng âm")
                elif r["period_type"] == "SINGLE_PERIOD" and nv > _MAX_GWH[r["frequency"]]:
                    errs.append(f"sản lượng {nv:.0f} GWh vượt ngưỡng hợp lý của kỳ {r['frequency']} (nghi sai đơn vị)")
            elif r["metric_type"] == "SHARE":
                if not (0 <= nv <= 100.0001):
                    errs.append(f"tỷ trọng ngoài [0,100]: {nv}")
            elif not (-100 <= nv <= 1000):
                errs.append(f"YoY ngoài ngưỡng [-100,1000]%: {nv}")
            if isinstance(nv_given, (int, float)) and not isinstance(nv_given, bool):
                if abs(nv_given - nv) > max(1e-6, abs(nv) * 1e-6):
                    warns.append(f"normalized_value ({nv_given}) khác giá trị tính lại ({nv}); dùng giá trị tính lại")
            r["normalized_value"], r["normalized_unit"] = nv, nu

    if errs:
        return None, errs, warns

    # scope_version: lấy từ bản ghi, thiếu thì tra geography.json theo kỳ (không đoán)
    scope = r.get("geography_scope_version")
    pend = parse_date(r["period_end"])
    if not scope and seg in IIP_SEGMENTS:
        scope = r["geography_scope_version"] = "NA"     # IIP không dùng scope địa bàn điện
    elif not scope:
        scope = geo.scope_for(gid, pend)
        if scope is None:
            scope = "UNSPECIFIED"
            warns.append("không xác định được geography_scope_version")
        r["geography_scope_version"] = scope
    elif geo.known(gid):
        if scope not in geo.versions(gid):
            warns.append(f"scope_version {scope!r} chưa có trong geography.json cho {gid}")
        elif geo.in_range(gid, scope, pend) is False:
            warns.append(f"kỳ {r['period_start']} nằm ngoài hiệu lực của scope {scope!r} cho {gid}")

    if r.get("publication_date") and parse_date(r.get("publication_date")) is None:
        warns.append("publication_date không hợp lệ, coi như null")
        r["publication_date"] = None
    elif not r.get("publication_date"):
        r["publication_date"] = None
    r["seg_label_norm"] = norm_text(r.get("customer_segment_original") or "")
    if not r.get("id"):
        r["id"] = "|".join([gid, seg or "TOTAL", r["frequency"], r["period_start"], r["period_type"],
                            r["metric_type"], r.get("publication_date") or "NA"])
        warns.append("thiếu id, pipeline tự dựng")
    # uid: khóa nội bộ duy nhất; YTD cùng period_start (1/1) nên thêm period_end để các tháng lũy kế không trùng
    r["uid"] = r["id"] if r["period_type"] == "SINGLE_PERIOD" else f"{r['id']}@{r['period_end']}"
    r["revision_id"] = r["revision_id"] if isinstance(r.get("revision_id"), int) else 1
    return r, [], warns
