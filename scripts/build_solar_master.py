#!/usr/bin/env python3
"""Dựng data/solar/master.json + data/solar/reference-config.json từ data/solar/sources/plants.json.

Hợp đồng: data/solar/SCHEMA.md mục 1. Không số liệu giả: trường thiếu = null, mức C.
Đầu vào do con người tuyển chọn (mỗi dòng có nguồn + trạng thái xác minh); script chỉ
chuẩn hóa, tính level/dc_ac, kiểm tra hợp lệ và in bảng tóm tắt.

Chạy:  python scripts/build_solar_master.py [--check]
  --check  chỉ kiểm tra hợp lệ, không ghi file.
"""
from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "solar" / "sources" / "plants.json"
OUT = ROOT / "data" / "solar" / "master.json"
REF = ROOT / "data" / "solar" / "reference-config.json"

REGIONS = {
    "Bắc Bộ", "Bắc Trung Bộ", "Nam Trung Bộ", "Tây Nguyên", "Đông Nam Bộ",
    "Đồng bằng sông Cửu Long",
}
MOUNTS = {"fixed", "tracker", None}
VERIFIED = {"Đã xác minh", "Một phần", "Chưa xác minh"}
STRICT_ORDER = [
    "id", "name_vi", "province", "region", "lat", "lon", "coord_estimated", "coord_source",
    "mwp_dc", "mw_ac", "dc_ac", "cod", "status", "owner", "ticker", "stake_pct",
    "ownership_verified", "ownership_source", "ownership_note", "module_type",
    "temp_coeff_pct_per_c", "tilt_deg", "azimuth_deg", "mount", "inverter", "inverter_eff",
    "level", "level_reason", "spec_sources", "verified",
]
# Trường mở rộng (ngoài hợp đồng, chỉ thêm, không đổi tên trường hợp đồng):
EXTRA = ["province_old", "checked_at", "licence_review", "licence_flags", "note", "coord_ref_urls"]

PILOT = ["REE", "GEG", "HDG", "TTA"]
CHECKED_AT = "2026-12-05"

LICENCE_NOTES = [
    "Global Energy Monitor – Global Solar Power Tracker: CC BY 4.0 (trích dẫn: 'Global Solar Power Tracker, Global Energy Monitor, February 2026 release'). "
    "Bản ghi có 'TZ ID' ở cột Other IDs là dữ liệu TransitionZero Solar Asset Mapper, giấy phép CC BY-NC 4.0 (chỉ phi thương mại). "
    "Mọi dòng chỉ dựa vào một bản ghi dẫn xuất TransitionZero được gắn licence_review=true và chưa dùng thương mại cho tới khi rà soát.",
    "GEM dùng trong file này chỉ qua trang gem.wiki (tóm tắt) và bảng tổng hợp công khai; chưa tải được tệp Excel/CSV đầy đủ (cần biểu mẫu), nên chưa đối chiếu được cột TZ ID: "
    "dòng nào tọa độ hoặc công suất chỉ có nguồn GEM được gắn licence_review=true (thận trọng).",
    "OpenStreetMap (tọa độ đa giác nhà máy qua Overpass API): ODbL 1.0, © OpenStreetMap contributors; cần ghi nguồn và chia sẻ tương tự cho cơ sở dữ liệu dẫn xuất.",
    "NASA POWER (khí tượng/bức xạ lịch sử, nguồn dự phòng): dữ liệu mở của NASA, không giới hạn sử dụng, đề nghị ghi nguồn 'NASA POWER'.",
    "ERA5 / Copernicus CDS: Giấy phép Copernicus (miễn phí, dùng thương mại được, bắt buộc ghi 'Contains modified Copernicus Climate Change Service information'); cần ~/.cdsapirc.",
    "NOAA GFS: dữ liệu liên bang Hoa Kỳ, phạm vi công cộng, đề nghị ghi nguồn NOAA/NCEP.",
    "Global Solar Atlas (PVOUT dài hạn): CC BY 4.0, © 2024 World Bank Group, cung cấp bởi Solargis; ghi nguồn 'Global Solar Atlas 2.0, Solar resource data: Solargis'.",
    "Báo cáo thường niên/BCTC doanh nghiệp, báo chí, tài liệu EVN/VCBS: dùng làm nguồn dẫn chứng sự kiện (công suất, sở hữu, COD); chỉ trích dẫn số liệu, không sao chép nội dung có bản quyền.",
]

REFERENCE_CONFIG = {
    "name": "Cấu hình tham chiếu chuẩn hóa (dùng khi nhà máy thiếu thông số)",
    "description": "Hệ thống 1 kWp fixed-tilt, dùng để tính suất phát điện tương đối khi không có thông số riêng.",
    "capacity_kwp": 1,
    "mount": "fixed",
    "tilt_rule": "tilt_deg = |vĩ độ| (làm tròn 1 chữ số thập phân)",
    "azimuth_deg": 180,
    "temp_coeff_pct_per_c": -0.40,
    "system_losses_pct": 14,
    "notes": [
        "Hợp đồng: data/solar/SCHEMA.md mục 1 (cấu hình tham chiếu chuẩn hóa).",
        "Thông số riêng của nhà máy (tilt, azimuth, hệ số nhiệt, mount) nếu có nguồn sẽ ghi đè cấu hình này.",
        "Không dùng cấu hình tham chiếu để suy ra MW AC; GWh/CF chỉ tính cho mức A/B có công suất.",
    ],
}


def err(msg: str, errors: list[str]) -> None:
    errors.append(msg)


def is_num(x) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def build() -> tuple[dict, list[str]]:
    src = json.loads(SRC.read_text(encoding="utf-8"))
    registry: dict[str, dict] = src["sources"]
    errors: list[str] = []
    plants_out: list[dict] = []

    def urls(ids, pid, field):
        out = []
        for i in ids or []:
            if i not in registry:
                err(f"{pid}: {field} tham chiếu nguồn không có trong registry: {i}", errors)
                continue
            out.append(registry[i]["url"])
        return out

    for row in src["plants"]:
        pid = row["id"]
        p = {k: row.get(k) for k in STRICT_ORDER if k not in (
            "dc_ac", "status", "level", "level_reason", "spec_sources", "ownership_source", "coord_source")}
        p["status"] = "operating"
        # dc_ac
        mwp, mwa = row.get("mwp_dc"), row.get("mw_ac")
        p["dc_ac"] = round(mwp / mwa, 3) if is_num(mwp) and is_num(mwa) and mwa > 0 else None
        # nguồn
        p["coord_source"] = row.get("coord_source")
        coord_urls = urls(row.get("coord_refs"), pid, "coord_refs")
        p["ownership_source"] = urls(row.get("ownership_refs"), pid, "ownership_refs")
        p["spec_sources"] = urls(row.get("spec_refs"), pid, "spec_refs")
        # level theo SCHEMA
        has_cap = is_num(mwp) and is_num(mwa)
        full_tech = all([
            has_cap, row.get("module_type"), row.get("inverter"),
            is_num(row.get("temp_coeff_pct_per_c")),
        ])
        part_tech = any([
            row.get("module_type"), row.get("inverter"), is_num(row.get("temp_coeff_pct_per_c")),
            is_num(row.get("tilt_deg")), row.get("mount"), is_num(row.get("inverter_eff")),
        ])
        has_any_cap = is_num(mwp) or is_num(mwa)
        if full_tech:
            level, why = "A", "đủ MWp DC + MW AC + loại tấm pin + inverter + hệ số nhiệt"
        elif has_any_cap:
            miss = []
            if not is_num(mwp):
                miss.append("MWp DC")
            if not is_num(mwa):
                miss.append("MW AC")
            if not row.get("module_type"):
                miss.append("loại tấm pin")
            if not row.get("inverter"):
                miss.append("inverter")
            if not is_num(row.get("temp_coeff_pct_per_c")):
                miss.append("hệ số nhiệt")
            level, why = "B", "có công suất, thiếu: " + ", ".join(miss)
        else:
            level, why = "C", "chỉ có tọa độ, chưa có công suất đã xác minh"
        p["level"], p["level_reason"] = level, why
        p["verified"] = row.get("verified")
        # trường mở rộng
        p["province_old"] = row.get("province_old")
        p["checked_at"] = row.get("checked_at") or CHECKED_AT
        flags = row.get("licence_flags") or []
        p["licence_flags"] = flags
        p["licence_review"] = bool(row.get("licence_review")) or ("tz_only" in flags) or ("gem_only" in flags)
        p["note"] = row.get("note")
        p["coord_ref_urls"] = coord_urls
        plants_out.append(p)

    # ---- kiểm tra hợp lệ
    seen = set()
    for p in plants_out:
        pid = p["id"]
        if not pid or not pid.startswith("solar-"):
            err(f"id không hợp lệ: {pid}", errors)
        if pid in seen:
            err(f"id trùng: {pid}", errors)
        seen.add(pid)
        if p["region"] not in REGIONS:
            err(f"{pid}: region ngoài danh sách: {p['region']}", errors)
        lat, lon = p["lat"], p["lon"]
        if not (is_num(lat) and is_num(lon) and 8 <= lat <= 24 and 102 <= lon <= 110):
            err(f"{pid}: lat/lon ngoài biên Việt Nam: {lat},{lon}", errors)
        if not isinstance(p["coord_estimated"], bool):
            err(f"{pid}: coord_estimated phải là bool", errors)
        if p["coord_estimated"] and not p["coord_source"]:
            err(f"{pid}: coord_estimated=true thiếu coord_source", errors)
        if not p["coord_source"]:
            err(f"{pid}: thiếu coord_source", errors)
        if p["mount"] not in MOUNTS:
            err(f"{pid}: mount không hợp lệ: {p['mount']}", errors)
        if p["verified"] not in VERIFIED:
            err(f"{pid}: verified không hợp lệ: {p['verified']}", errors)
        for k in ("mwp_dc", "mw_ac"):
            if p[k] is not None and (not is_num(p[k]) or p[k] <= 0):
                err(f"{pid}: {k} phải là số dương hoặc null", errors)
        if p["dc_ac"] is not None:
            if abs(p["dc_ac"] - p["mwp_dc"] / p["mw_ac"]) > 1e-3:
                err(f"{pid}: dc_ac không khớp mwp_dc/mw_ac", errors)
            if not 0.9 <= p["dc_ac"] <= 1.6:
                err(f"{pid}: dc_ac={p['dc_ac']} ngoài khoảng hợp lý 0,9–1,6 (nghi nhầm MWp/MW)", errors)
        if not isinstance(p["ownership_verified"], bool):
            err(f"{pid}: ownership_verified phải là bool", errors)
        if p["ownership_verified"] and not (p["ownership_source"] and p["ownership_note"]):
            err(f"{pid}: ownership_verified=true thiếu ownership_source/ownership_note", errors)
        if not p["ownership_verified"] and not p["ownership_note"]:
            err(f"{pid}: ownership_verified=false cần ownership_note giải thích", errors)
        if p["stake_pct"] is not None and not (is_num(p["stake_pct"]) and 0 < p["stake_pct"] <= 100):
            err(f"{pid}: stake_pct ngoài (0,100]", errors)
        if not p["spec_sources"] and p["level"] != "C":
            err(f"{pid}: level {p['level']} nhưng không có spec_sources", errors)
        if p["level"] == "A" and not all([p["module_type"], p["inverter"], is_num(p["temp_coeff_pct_per_c"]),
                                          p["dc_ac"] is not None]):
            err(f"{pid}: level A không đủ điều kiện", errors)
        if p["level"] == "C" and (p["mwp_dc"] is not None or p["mw_ac"] is not None):
            err(f"{pid}: level C không được có công suất", errors)
        if p["cod"] is not None and not _cod_ok(p["cod"]):
            err(f"{pid}: cod sai định dạng: {p['cod']}", errors)
        if p["ticker"] == "BCG":
            err(f"{pid}: không theo dõi BCG như mã niêm yết (hủy niêm yết HOSE 15/07/2026)", errors)

    excluded = src.get("excluded", [])
    for e in excluded:
        if not e.get("name") or not e.get("reason"):
            err(f"excluded thiếu name/reason: {e}", errors)

    used_src = sorted({u for p in plants_out for u in p["coord_ref_urls"] + p["ownership_source"] + p["spec_sources"]})
    meta = {
        "checked_at": CHECKED_AT,
        "sources": [
            {"id": k, **v} for k, v in registry.items()
        ],
        "pilot": PILOT,
        "licence_notes": LICENCE_NOTES,
        "region_rule": src.get("region_rule"),
        "province_rule": src.get("province_rule"),
        "notes": src.get("notes", []),
        "generated_by": "scripts/build_solar_master.py",
        "input": "data/solar/sources/plants.json",
        "reference_config": "data/solar/reference-config.json",
        "urls_used": used_src,
    }
    master = {"meta": meta, "plants": plants_out, "excluded": excluded}
    return master, errors


def _cod_ok(s: str) -> bool:
    import re
    return bool(re.fullmatch(r"\d{4}(-\d{2}(-\d{2})?)?", s))


def summary(master: dict) -> None:
    rows = defaultdict(lambda: {"n": 0, "mwp": 0.0, "mwac": 0.0, "A": 0, "B": 0, "C": 0, "rev": 0})
    for p in master["plants"]:
        t = p["ticker"] or "(không niêm yết)"
        r = rows[t]
        r["n"] += 1
        r["mwp"] += p["mwp_dc"] or 0
        r["mwac"] += p["mw_ac"] or 0
        r[p["level"]] += 1
        r["rev"] += 1 if p["licence_review"] else 0
    print(f"{'Mã':<18}{'Nhà máy':>8}{'MWp DC':>10}{'MW AC':>9}{'A':>4}{'B':>4}{'C':>4}{'licence?':>10}")
    tot = defaultdict(float)
    for t in sorted(rows):
        r = rows[t]
        print(f"{t:<18}{r['n']:>8}{r['mwp']:>10.1f}{r['mwac']:>9.1f}{r['A']:>4}{r['B']:>4}{r['C']:>4}{r['rev']:>10}")
        for k, v in r.items():
            tot[k] += v
    print(f"{'Tổng':<18}{int(tot['n']):>8}{tot['mwp']:>10.1f}{tot['mwac']:>9.1f}{int(tot['A']):>4}{int(tot['B']):>4}{int(tot['C']):>4}{int(tot['rev']):>10}")
    print(f"Loại trừ/chưa theo dõi: {len(master['excluded'])} mục")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    check_only = "--check" in sys.argv
    master, errors = build()
    summary(master)
    if errors:
        print("\nLỖI KIỂM TRA:")
        for e in errors:
            print(" -", e)
        return 1
    if check_only:
        print("OK (--check, không ghi file)")
        return 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    REF.write_text(json.dumps(REFERENCE_CONFIG, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Đã ghi {OUT.relative_to(ROOT)} ({len(master['plants'])} nhà máy) và {REF.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
