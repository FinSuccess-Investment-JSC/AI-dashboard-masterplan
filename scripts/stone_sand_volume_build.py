#!/usr/bin/env python3
"""Build stone / sand VOLUME observations (agent `volume`) for the VLXD > Đá & cát tab.

Outputs (UTF-8 CSV + JSON manifest):
  data/raw/stone-sand/obs_volume.csv
  data/raw/stone-sand/manifest_volume.json

Sources
  1. NSO/GSO national statistical yearbooks (Niên giám thống kê, full + summary):
     table "Một số sản phẩm công nghiệp chủ yếu" -> Đá khai thác (triệu m3),
     Cát các loại (nghìn m3), Sỏi, đá cuội (nghìn m3). Annual. Values were read
     from rendered page images and are listed in NATIONAL_YEARBOOK below.
  2. Provincial statistical yearbooks (Đồng Nai, Bình Phước) -> annual stone.
     Listed in PROVINCE_YEARBOOK below (image-verified).
  3. Cục Thống kê Bình Phước (pre-merger province) monthly table
     "Sản lượng một số sản phẩm công nghiệp chủ yếu" (PDF, one per month), row
     "Đá xây dựng khác" (M3). The original site is offline since the 7/2025
     merger; the PDFs are fetched from the Internet Archive (web.archive.org,
     raw `id_` captures). Parsed automatically from the text layer by
     parse_bp_monthly(); every value used was also checked on a rendered image.

Each monthly PDF prints: Thực hiện tháng (m-1) [revised actual of the previous
month], Ước tính tháng m [preliminary estimate], Cộng dồn từ đầu năm [YTD
estimate]. Both the estimate and the later actual are kept (same period,
different data_status / published_at). YTD values go to metric *_ytd.

Usage
  python scripts/stone_sand_volume_build.py --pdf-dir <dir with downloaded PDFs>
  python scripts/stone_sand_volume_build.py --fetch --pdf-dir <dir>   # download via Wayback first

No interpolation, no derived values (no YTD differencing, no unit conversion
other than scale).
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import sys
import time
import urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "data", "raw", "stone-sand")
OUT_CSV = os.path.join(OUT_DIR, "obs_volume.csv")
OUT_MANIFEST = os.path.join(OUT_DIR, "manifest_volume.json")
RETRIEVED_AT = os.environ.get("STONE_VOLUME_RETRIEVED_AT", date.today().isoformat())
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

COLUMNS = [
    "record_id", "series_key", "material_group", "material_type", "product_specification", "metric",
    "frequency", "period", "value", "original_value", "unit", "original_unit", "province",
    "geography_version", "mine_name", "supplier_name", "company_ticker", "price_type", "delivery_terms",
    "vat_status", "source_name", "source_url", "source_page", "published_at", "retrieved_at",
    "data_status", "verification", "use_in_chain", "notes",
]


def slug(s: str) -> str:
    import unicodedata
    s = s.replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_") or "na"


def series_key(material_type, metric, province, unit, publisher, mine="", supplier="",
               delivery="không nêu", vat="không nêu"):
    parts = [material_type, metric, province or "vn", mine, supplier, delivery, vat, unit, publisher]
    return "__".join(slug(p) for p in parts)


# ---------------------------------------------------------------------------
# 1. National yearbooks (image-verified, page = printed PDF page index 1-based)
# ---------------------------------------------------------------------------
NSO_DOCS = {
    "ngtk_tt_2020": dict(url="https://www.nso.gov.vn/wp-content/uploads/2021/07/Nien-giam-Tom-Tat-2020Ban-quyen.pdf",
                         name="NSO/GSO - Niên giám thống kê tóm tắt 2020, biểu 53", published_at="2021-07", page=160),
    "ngtk_2022": dict(url="https://www.nso.gov.vn/wp-content/uploads/2023/06/Sach-Nien-giam-TK-2022-final.pdf",
                      name="NSO/GSO - Niên giám thống kê 2022, biểu 114", published_at="2023-06", page=324),
    "ngtk_2024": dict(url="https://www.nso.gov.vn/wp-content/uploads/2025/06/NGTK-Cuc-TK-2024_BQ.pdf",
                      name="NSO - Niên giám thống kê 2024, biểu 115", published_at="2025-06", page=320),
    "ngtk_2025": dict(url="https://www.nso.gov.vn/wp-content/uploads/2026/07/NG-TOAN-QUOC-2025-1.pdf",
                      name="NSO - Niên giám thống kê 2025, biểu 103", published_at="2026-07", page=303),
    "ngtk_tt_2025": dict(url="https://www.nso.gov.vn/wp-content/uploads/2026/09/Nien-giam-thong-ke-Tom-tat-2025.pdf",
                         name="NSO - Niên giám thống kê tóm tắt 2025, biểu 58", published_at="2026-09", page=179),
}
# (doc, product, {year: (printed string, prelim?)})
NATIONAL_YEARBOOK = [
    ("ngtk_tt_2020", "da", {"2015": "157,9", "2017": "167,0", "2018": "162,4", "2019": "165,2", "2020": ("163,2", True)}),
    ("ngtk_tt_2020", "cat", {"2015": "51155", "2017": "53053", "2018": "49799", "2019": "49372", "2020": ("46163", True)}),
    ("ngtk_tt_2020", "soi", {"2015": "2029,4", "2017": "1927,2", "2018": "1860,4", "2019": "1853,7", "2020": ("1830,5", True)}),
    ("ngtk_2022", "da", {"2018": "162,4", "2019": "165,2", "2020": "129,2", "2021": "162,3", "2022": ("160,1", True)}),
    ("ngtk_2022", "cat", {"2018": "49799", "2019": "49372", "2020": "37775", "2021": "31242", "2022": ("40064", True)}),
    ("ngtk_2022", "soi", {"2018": "1860,4", "2019": "1853,7", "2020": "1568,3", "2021": "2205,4", "2022": ("3283,9", True)}),
    ("ngtk_2024", "da", {"2020": "129,2", "2021": "162,3", "2022": "157,1", "2023": "158,2", "2024": ("161,9", True)}),
    ("ngtk_2024", "cat", {"2020": "37775", "2021": "31242", "2022": "39511", "2023": "35648", "2024": ("37725", True)}),
    ("ngtk_2024", "soi", {"2020": "1568,3", "2021": "2205,4", "2022": "3847,9", "2023": "2494,7", "2024": ("1800,2", True)}),
    ("ngtk_2025", "da", {"2020": "129,2", "2022": "157,1", "2023": "158,2", "2024": "169,9", "2025": ("189,8", True)}),
    ("ngtk_2025", "cat", {"2020": "37775", "2022": "39511", "2023": "35648", "2024": "19770", "2025": ("14958", True)}),
    ("ngtk_2025", "soi", {"2020": "1568,3", "2022": "3847,9", "2023": "2494,7", "2024": "1953,6", "2025": ("2256,7", True)}),
    ("ngtk_tt_2025", "da", {"2020": "129,2", "2022": "157,1", "2023": "158,2", "2024": "169,9", "2025": ("189,8", True)}),
    ("ngtk_tt_2025", "cat", {"2020": "37775", "2022": "39511", "2023": "35648", "2024": "19770", "2025": ("14958", True)}),
    ("ngtk_tt_2025", "soi", {"2020": "1568,3", "2022": "3847,9", "2023": "2494,7", "2024": "1953,6", "2025": ("2256,7", True)}),
]
NAT_PRODUCTS = {
    "da": dict(group="STONE", mtype="da_khai_thac_tong", label="Đá khai thác (Stone of all kinds)",
               metric="extraction_volume", unit="thousand_m3", ounit="Triệu m3", scale=1000.0),
    "cat": dict(group="SAND", mtype="cat_cac_loai", label="Cát các loại (Sands)",
                metric="extraction_volume", unit="thousand_m3", ounit="Nghìn m3", scale=1.0),
    "soi": dict(group="STONE", mtype="soi_da_cuoi", label="Sỏi, đá cuội (Pebbles, gravel)",
                metric="extraction_volume", unit="thousand_m3", ounit="Nghìn m3", scale=1.0),
}
# newest vintage per year is used in chain; older vintages kept as revised history
# NGTK tóm tắt 2025 prints the same figures as NGTK 2025 full -> ranked below it so the full book is the chain source
NAT_VINTAGE_ORDER = ["ngtk_tt_2020", "ngtk_2022", "ngtk_2024", "ngtk_tt_2025", "ngtk_2025"]

# ---------------------------------------------------------------------------
# 2. Provincial yearbooks (image-verified)
# ---------------------------------------------------------------------------
PROV_DOCS = {
    "dn_ng_2019": dict(url="https://thongke.dongnai.gov.vn/Lists/NienGiamThongKe/Attachments/30/NIEN%20GIAM%20THONG%20KE%202019.pdf",
                       name="Cục Thống kê Đồng Nai - Niên giám thống kê Đồng Nai 2019, biểu 197", published_at="2020", page=390,
                       province="Đồng Nai"),
    "dn_ng_2024": dict(url="https://thongke.dongnai.gov.vn/Lists/NienGiamThongKe/Attachments/36/Sach%20NG%20Dong%20Nai%202024.pdf",
                       name="Thống kê Đồng Nai - Niên giám thống kê Đồng Nai 2024, biểu 60", published_at="2025", page=187,
                       province="Đồng Nai"),
    "dn_ng_2023": dict(url="https://thongke.dongnai.gov.vn/Lists/NienGiamThongKe/Attachments/35/Sach%20NG%20Dong%20Nai%202023.pdf",
                       name="Cục Thống kê Đồng Nai - Niên giám thống kê Đồng Nai 2023, biểu 60", published_at="2024", page=187,
                       province="Đồng Nai"),
    "bp_ng_2024": dict(url="https://thongke.dongnai.gov.vn/Lists/NienGiamThongKe/Attachments/37/Sach%20NGTK%20Binh%20Phuoc%202024.pdf",
                       name="Thống kê Bình Phước - Niên giám thống kê Bình Phước 2024, biểu 55", published_at="2025", page=170,
                       province="Bình Phước"),
}
PROVINCE_YEARBOOK = [
    # doc, material_type, label, metric, {year: (string, prelim?)}
    ("dn_ng_2019", "da_khai_thac_tong", "Đá khai thác (Exploited stones)", "extraction_volume",
     {"2010": "14.258", "2015": "9.648", "2017": "11.880", "2018": "12.663", "2019": ("13.285", True)}),
    ("dn_ng_2024", "da_khai_thac_tong", "Đá khai thác (Exploited stones)", "extraction_volume",
     {"2020": "15.484", "2021": "13.508", "2022": "15.625", "2023": "16.325", "2024": ("17.795", True)}),
    ("dn_ng_2023", "da_khai_thac_tong", "Đá khai thác (Exploited stones)", "extraction_volume",
     {"2019": "13.285", "2020": "15.484", "2021": "13.508", "2022": "15.625", "2023": ("16.325", True)}),
    ("bp_ng_2024", "da_cac_loai", "Đá các loại (Stones)", "production_volume",
     {"2020": "490,3", "2021": "434,5", "2022": "401,0", "2023": "447,2", "2024": ("501,0", True)}),
]
PROV_VINTAGE_ORDER = ["dn_ng_2019", "dn_ng_2023", "dn_ng_2024", "bp_ng_2024"]


def vn_num(s: str) -> float:
    """Parse a Vietnamese/English formatted number as printed."""
    s = s.strip()
    if "," in s and "." in s:
        if s.rfind(",") > s.rfind("."):
            return float(s.replace(".", "").replace(",", "."))
        return float(s.replace(",", ""))
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", s):
        return float(re.sub(r"[.,]", "", s))
    return float(s.replace(",", "."))


def fmt(v: float) -> str:
    return ("%.4f" % v).rstrip("0").rstrip(".")


# ---------------------------------------------------------------------------
# 3. Bình Phước monthly PDFs
# ---------------------------------------------------------------------------
BP_ROW = re.compile(r"Đá xây dựng khác\s+M3\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)")
BP_ROW_NOLABEL = re.compile(r"^M3\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+[\d.,]+\s+[\d.,]+")


def bp_report_period(url: str, text: str) -> tuple[int, int] | None:
    """Return (year, month) of the 'Ước tính' month printed in the table."""
    t = " ".join(text.split("\n")[:25])
    m = re.search(r"[Ưư]ớc\s*tính\s*tháng\s*(\d{1,2})\s*(?:/|\s*năm\s*)\s*(\d{4})", t)
    if m:
        return int(m.group(2)), int(m.group(1))
    m = re.search(r"tháng\s+(\d{1,2})\s+(?:và\s+(?:quý\s+[IV]+|\d+\s+tháng(?:\s+đầu)?)\s+)?năm\s+(\d{4})", t)
    if m:
        return int(m.group(2)), int(m.group(1))
    return None


def bp_manual_period() -> dict:
    """Image-verified readings: file -> {year, month, c1, c2, c3, c1_label, c1_kind, c3_label}.

    c1_kind: prev_month (column = actual of month m-1), ytd_prev (column printed as
    'Thực hiện N tháng năm Y' and holding a cumulative value), ambiguous (printed label and
    magnitude disagree -> kept, not used in chain)."""
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "stone_sand_volume_bp_periods.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    return {}


def parse_bp_monthly(pdf_dir: str, index: list[dict]):
    """Return list of (item, reading). Image-verified readings win; for new files not yet
    in the JSON, the text layer is parsed (verification='text') and the period is guessed
    from the header 'Ước tính tháng m năm Y' -> must be checked before use."""
    import pdfplumber
    manual = bp_manual_period()
    out = []
    for item in index:
        path = os.path.join(pdf_dir, item["file"])
        if not os.path.exists(path):
            item.setdefault("status", "not_downloaded")
            continue
        try:
            with pdfplumber.open(path) as pdf:
                text = pdf.pages[0].extract_text() or ""
                item["pages"] = len(pdf.pages)
        except Exception as exc:  # archive returned an HTML error page instead of the PDF
            item.update(status="unreadable", note="bản lưu không phải PDF (" + str(exc)[:60] + ")")
            continue
        item["text_layer"] = bool(text.strip())
        m = BP_ROW.search(text)
        if not m:
            for ln in text.splitlines():
                m = BP_ROW_NOLABEL.search(ln.strip())
                if m:
                    break
        txt = (m.group(1), m.group(2), m.group(3)) if m else None
        man = manual.get(item["file"])
        if man:
            reading = dict(man, verification="image")
            if txt and tuple(vn_num(x) for x in txt) != (vn_num(man["c1"]), vn_num(man["c2"]), vn_num(man["c3"])):
                reading["text_mismatch"] = "lớp chữ đọc %s/%s/%s, đã sửa theo ảnh trang" % txt
        else:
            per = bp_report_period(item["url"], text)
            if not (per and txt):
                item["status"] = "no_row" if per else "no_period"
                continue
            reading = dict(year=per[0], month=per[1], c1=txt[0], c2=txt[1], c3=txt[2],
                           c1_label="(chưa kiểm ảnh)", c1_kind="prev_month", c3_label="cộng dồn",
                           verification="text")
        item["status"] = "parsed"
        item["period"] = "%04d-%02d" % (reading["year"], reading["month"])
        out.append((item, reading))
    return out


def prev_month(y, m):
    return (y - 1, 12) if m == 1 else (y, m - 1)


def build(pdf_dir: str, bp_index_path: str):
    rows = []
    manifest = []

    def sha(path):
        h = hashlib.sha256()
        with open(path, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()

    def add_manifest(url, published_at, local, pages=None, text_layer=None, status="used", note=""):
        entry = dict(url=url, published_at=published_at, sha256=None, pages=pages, bytes=None,
                     text_layer=text_layer, status=status, note=note)
        if local and os.path.exists(local):
            entry["sha256"] = sha(local)
            entry["bytes"] = os.path.getsize(local)
            if pages is None:
                try:
                    import pypdfium2
                    entry["pages"] = len(pypdfium2.PdfDocument(local))
                except Exception:
                    pass
        manifest.append(entry)

    # ---- national
    latest_doc = {}
    for doc, prod, years in NATIONAL_YEARBOOK:
        for y in years:
            k = (prod, y)
            if k not in latest_doc or NAT_VINTAGE_ORDER.index(doc) > NAT_VINTAGE_ORDER.index(latest_doc[k]):
                latest_doc[k] = doc
    printed = {}  # (prod, year) -> list of (vintage index, value string)
    for doc, prod, years in NATIONAL_YEARBOOK:
        for y, raw in years.items():
            printed.setdefault((prod, y), []).append((NAT_VINTAGE_ORDER.index(doc), raw[0] if isinstance(raw, tuple) else raw))

    def nat_status(doc, prod, y, s, prelim):
        if prelim:
            return "preliminary_actual"
        vi = NAT_VINTAGE_ORDER.index(doc)
        earlier = [v for i, v in printed[(prod, y)] if i < vi]
        return "revised_actual" if earlier and any(v != s for v in earlier) else "official_actual"

    for doc, prod, years in NATIONAL_YEARBOOK:
        d = NSO_DOCS[doc]
        p = NAT_PRODUCTS[prod]
        key = series_key(p["mtype"], p["metric"], "Toàn quốc", p["unit"], "nso_nien_giam")
        for y, raw in years.items():
            prelim = isinstance(raw, tuple)
            s = raw[0] if prelim else raw
            v = vn_num(s) * p["scale"]
            in_chain = latest_doc[(prod, y)] == doc
            notes = []
            if prelim:
                notes.append("Sơ bộ (Prel.) trong ấn phẩm này")
            if not in_chain:
                notes.append("không dùng trong chuỗi: dùng bản " + latest_doc[(prod, y)] + " (mới hơn hoặc bản đầy đủ cùng số)")
            if prod == "da" and y == "2020":
                notes.append("2020 sơ bộ 163,2 triệu m3 (NGTT 2020) được sửa thành 129,2 trong NGTK 2022/2024/2025")
            if prod == "cat" and y == "2024":
                notes.append("2024 sơ bộ 37.725 nghìn m3 (NGTK 2024) sửa thành 19.770 trong NGTK 2025")
            rows.append(dict(
                series_key=key, material_group=p["group"], material_type=p["mtype"],
                product_specification=p["label"], metric=p["metric"], frequency="Y", period=y,
                value=fmt(v), original_value=s, unit=p["unit"], original_unit=p["ounit"],
                province="Toàn quốc", geography_version="pre_2025_07" if int(y) < 2025 else "post_2025_07",
                source_name=d["name"], source_url=d["url"], source_page=str(d["page"]),
                published_at=d["published_at"],
                data_status=nat_status(doc, prod, y, s, prelim),
                verification="image", use_in_chain="yes" if in_chain else "no", notes="; ".join(notes)))
    local_names = {"ngtk_tt_2020": "nso_ngtk_tomtat_2020.pdf", "ngtk_2022": "nso_ngtk_2022_full.pdf",
                   "ngtk_2024": "nso_ngtk_2024_full.pdf", "ngtk_2025": "nso_ngtk_2025_full.pdf",
                   "ngtk_tt_2025": "nso_ngtk_tomtat_2025.pdf"}
    for doc, d in NSO_DOCS.items():
        add_manifest(d["url"], d["published_at"], os.path.join(pdf_dir, "..", local_names[doc]),
                     status="used", note=d["name"])

    # ---- provincial yearbooks
    latest_p = {}
    for doc, mtype, label, metric, years in PROVINCE_YEARBOOK:
        for y in years:
            k = (PROV_DOCS[doc]["province"], mtype, y)
            if k not in latest_p or PROV_VINTAGE_ORDER.index(doc) > PROV_VINTAGE_ORDER.index(latest_p[k]):
                latest_p[k] = doc
    for doc, mtype, label, metric, years in PROVINCE_YEARBOOK:
        d = PROV_DOCS[doc]
        pub = "ctk_" + slug(d["province"]) + "_nien_giam"
        key = series_key(mtype, metric, d["province"], "thousand_m3", pub)
        for y, raw in years.items():
            prelim = isinstance(raw, tuple)
            s = raw[0] if prelim else raw
            in_chain = latest_p[(d["province"], mtype, y)] == doc
            notes = ["Sơ bộ (Prel.) trong ấn phẩm này"] if prelim else []
            if mtype == "da_cac_loai":
                notes.append("Phạm vi khác chuỗi tháng 'Đá xây dựng khác' (m3) của cùng tỉnh: không nối/không so trực tiếp")
            rows.append(dict(
                series_key=key, material_group="STONE", material_type=mtype, product_specification=label,
                metric=metric, frequency="Y", period=y, value=fmt(vn_num(s)), original_value=s,
                unit="thousand_m3", original_unit="1000 m3", province=d["province"],
                geography_version="pre_2025_07", source_name=d["name"], source_url=d["url"],
                source_page=str(d["page"]), published_at=d["published_at"],
                data_status="preliminary_actual" if prelim else "official_actual", verification="image",
                use_in_chain="yes" if in_chain else "no", notes="; ".join(notes)))
        add_manifest(d["url"], d["published_at"], os.path.join(pdf_dir, "..", doc + ".pdf"), status="used", note=d["name"])

    # ---- Bình Phước monthly
    index = json.load(open(bp_index_path, encoding="utf-8")) if os.path.exists(bp_index_path) else []
    parsed = parse_bp_monthly(pdf_dir, index)
    key_m = series_key("da_xay_dung_khac", "production_volume", "Bình Phước", "m3", "ctk_binh_phuoc_spcn_thang")
    key_ytd = series_key("da_xay_dung_khac", "production_volume_ytd", "Bình Phước", "m3", "ctk_binh_phuoc_spcn_thang")
    bp_rows = []
    for item, rd in parsed:
        y, mo = rd["year"], rd["month"]
        src = ("Cục Thống kê Bình Phước - Sản lượng một số sản phẩm công nghiệp chủ yếu tháng %d/%d "
               "(bản lưu web.archive.org của %s)" % (mo, y, item["url"]))
        common = dict(material_group="STONE", material_type="da_xay_dung_khac",
                      product_specification="Đá xây dựng khác", unit="m3", original_unit="M3",
                      province="Bình Phước", geography_version="pre_2025_07",
                      source_name=src, source_url=item["archive_url"], source_page="1",
                      published_at=item.get("published_at", ""), verification=rd["verification"])
        extra = ("; " + rd["text_mismatch"]) if rd.get("text_mismatch") else ""
        py, pm = prev_month(y, mo)
        lab = "cột '%s' trong báo cáo tháng %d/%d" % (rd["c1_label"], mo, y)
        if rd["c1_kind"] == "prev_month":
            bp_rows.append(dict(common, series_key=key_m, metric="production_volume", frequency="M",
                                period="%04d-%02d" % (py, pm), value=fmt(vn_num(rd["c1"])), original_value=rd["c1"],
                                data_status="revised_actual", notes=lab + extra, _rank=2))
        elif rd["c1_kind"] == "ytd_prev":
            bp_rows.append(dict(common, series_key=key_ytd, metric="production_volume_ytd", frequency="M",
                                period="%04d-%02d" % (py, pm), value=fmt(vn_num(rd["c1"])), original_value=rd["c1"],
                                data_status="revised_actual", notes=lab + " (số lũy kế)" + extra, _rank=2))
        else:
            bp_rows.append(dict(common, series_key=key_m, metric="production_volume", frequency="M",
                                period="%04d-%02d" % (py, pm), value=fmt(vn_num(rd["c1"])), original_value=rd["c1"],
                                data_status="unverified",
                                notes=lab + "; nhãn cột in 'N tháng' nhưng độ lớn không khớp lũy kế -> không rõ là tháng hay lũy kế" + extra,
                                _rank=0, _ambiguous=True))
        bp_rows.append(dict(common, series_key=key_m, metric="production_volume", frequency="M",
                            period="%04d-%02d" % (y, mo), value=fmt(vn_num(rd["c2"])), original_value=rd["c2"],
                            data_status="preliminary_actual",
                            notes="cột 'Ước tính tháng %d' trong báo cáo tháng %d/%d%s" % (mo, mo, y, extra), _rank=1))
        bp_rows.append(dict(common, series_key=key_ytd, metric="production_volume_ytd", frequency="M",
                            period="%04d-%02d" % (y, mo), value=fmt(vn_num(rd["c3"])), original_value=rd["c3"],
                            data_status="preliminary_actual",
                            notes="cột '%s' (ước tính, lũy kế từ đầu năm) trong báo cáo tháng %d/%d%s" % (rd["c3_label"], mo, y, extra),
                            _rank=1))
    # chain: per period prefer revised actual (from next month's report) over estimate
    best = {}
    for r in bp_rows:
        if r.get("_ambiguous"):
            continue
        k = (r["series_key"], r["period"])
        if k not in best or r["_rank"] > best[k]["_rank"]:
            best[k] = r
    for r in bp_rows:
        k = (r["series_key"], r["period"])
        r["use_in_chain"] = "yes" if best.get(k) is r else "no"
        if r["use_in_chain"] == "no":
            r["notes"] += "; không dùng trong chuỗi: " + ("nhãn cột không rõ" if r.get("_ambiguous") else "đã có số thực hiện (sửa) từ báo cáo tháng sau")
        r.pop("_rank", None)
        r.pop("_ambiguous", None)
        rows.append(r)
    for item in index:
        add_manifest(item["archive_url"], item.get("published_at", ""), os.path.join(pdf_dir, item["file"]),
                     pages=item.get("pages"), text_layer=item.get("text_layer"),
                     status="used" if item.get("status") == "parsed" else item.get("status", "not_found"),
                     note="original: " + item["url"] + ("; " + item["note"] if item.get("note") else ""))

    # ---- write
    rows.sort(key=lambda r: (r["series_key"], r["period"], r["published_at"], r["data_status"]))
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(OUT_CSV, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        for i, r in enumerate(rows, 1):
            base = dict.fromkeys(COLUMNS, "")
            base.update(mine_name="", supplier_name="", company_ticker="", price_type="",
                        delivery_terms="không nêu", vat_status="không nêu", retrieved_at=RETRIEVED_AT)
            base.update({k: v for k, v in r.items() if k in COLUMNS})
            base["record_id"] = "vol-%05d" % i
            w.writerow(base)
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(dict(agent="volume", generated_at=RETRIEVED_AT, documents=manifest), f, ensure_ascii=False, indent=1)
    print("rows", len(rows), "->", OUT_CSV)
    print("docs", len(manifest), "->", OUT_MANIFEST)


def fetch(pdf_dir: str, bp_index_path: str):
    index = json.load(open(bp_index_path, encoding="utf-8"))
    os.makedirs(pdf_dir, exist_ok=True)
    for item in index:
        path = os.path.join(pdf_dir, item["file"])
        if os.path.exists(path) and os.path.getsize(path) > 2000:
            continue
        req = urllib.request.Request(item["archive_url"], headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=90) as r, open(path, "wb") as f:
                f.write(r.read())
            print("ok", item["file"])
        except Exception as exc:
            print("fail", item["file"], exc)
        time.sleep(2)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--pdf-dir", required=True, help="folder holding the Bình Phước monthly PDFs (yearbook PDFs in its parent, optional: only used for sha256)")
    ap.add_argument("--bp-index", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "stone_sand_volume_bp_index.json"),
                    help="JSON list of Bình Phước monthly files (url, archive_url, file, published_at)")
    ap.add_argument("--fetch", action="store_true", help="download missing monthly PDFs from web.archive.org first")
    a = ap.parse_args()
    if a.fetch:
        fetch(a.pdf_dir, a.bp_index)
    build(a.pdf_dir, a.bp_index)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
