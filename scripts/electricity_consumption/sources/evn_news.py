# -*- coding: utf-8 -*-
"""Adapter mẫu: evn.com.vn (Thông cáo báo chí, Kinh doanh – Dịch vụ, Sản xuất – Truyền tải).

Đã dò thực tế 07/12/2026: trang chuyên mục là HTML tĩnh (không JS), mỗi bài có đường dẫn
`/d/vi-VN/news/<slug>-<mã chuyên mục>-<id>`, tiêu đề ở og:title, ngày đăng dạng `dd/mm/yyyy - hh:mm (GMT+7)`.
Bài "Tình hình hoạt động tháng X" chủ yếu nói sản lượng sản xuất/nhập khẩu (không phải thương phẩm) nên bị bỏ qua;
chỉ câu có "điện thương phẩm" kèm số + đơn vị kWh mới được trích (vd bài công bố chi phí SXKD 2025:
"Tổng sản lượng điện thương phẩm thực tế thực hiện năm 2025 là 287,51 tỷ kWh").
Chủ thể/kỳ không xác định được từ nội dung → pending_review, không nạp.
"""
from __future__ import annotations

import hashlib
import html as htmlmod
import re
from urllib.parse import urljoin

from ..common import now_iso
from .base import (ArticleRef, Document, ExtractResult, IndexPage, SourceAdapter, html_to_text)

BASE = "https://www.evn.com.vn"
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4}

UNIT_KEYS = [  # (regex, geography_id, tên)
    (r"điện lực miền bắc|EVNNPC|\bNPC\b", "EVNNPC", "Tổng công ty Điện lực miền Bắc"),
    (r"điện lực miền nam|EVNSPC|\bSPC\b", "EVNSPC", "Tổng công ty Điện lực miền Nam"),
    (r"điện lực miền trung|EVNCPC|\bCPC\b", "EVNCPC", "Tổng công ty Điện lực miền Trung"),
    (r"điện lực (?:TP\.?|thành phố) ?(?:Hồ Chí Minh|HCM)|EVNHCMC", "EVNHCMC", "Tổng công ty Điện lực TP. Hồ Chí Minh"),
    (r"điện lực (?:TP\.?|thành phố) ?Hà Nội|EVNHANOI", "EVNHANOI", "Tổng công ty Điện lực TP. Hà Nội"),
]
EVN_RE = re.compile(r"Tập đoàn Điện lực Việt Nam|\bEVN\b|toàn Tập đoàn", re.I)
SEG_RE = re.compile(r"công nghiệp|xây dựng|dân cư|sinh hoạt|thương mại|dịch vụ|nông nghiệp|nông, lâm|khách hàng", re.I)
PLAN_RE = re.compile(r"kế hoạch|dự kiến|dự báo|mục tiêu|phấn đấu|dự phóng", re.I)
VAL_RE = re.compile(r"(?P<num>\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?P<u>tỷ|triệu)?\s*(?P<k>kWh|GWh|MWh)(?![\w/])")
CANDIDATE_TITLE = re.compile(
    r"tình hình hoạt động|sản xuất kinh doanh|chi phí|thương phẩm|sản lượng|kết quả|tổng kết|tăng trưởng|nhu cầu|"
    r"phụ tải|kinh doanh", re.I)


def parse_vn_number(s: str) -> float:
    s = s.strip()
    if re.match(r"^\d{1,3}(\.\d{3})+(,\d+)?$", s):
        return float(s.replace(".", "").replace(",", "."))
    return float(s.replace(",", "."))


def _unit_label(m) -> str:
    u = (m.group("u") or "").lower()
    k = m.group("k")
    return (u + " " + k).strip() if u else k


def detect_period(text: str):
    """(frequency, period_type, start, end, mô tả) từ NỘI DUNG; None nếu không rõ."""
    import datetime as dt
    from ..common import month_end
    t = text
    m = re.search(r"(?:lũy kế\s*)?(\d{1,2})\s*tháng(?:\s*đầu)?(?:\s*năm)?\s*(20\d\d)", t, re.I)
    if m and 1 <= int(m.group(1)) <= 12 and not re.search(r"tháng\s*" + m.group(1) + r"\s*/", t[:m.start() + 1]):
        n, y = int(m.group(1)), int(m.group(2))
        if n == 12:
            return ("ANNUAL", "SINGLE_PERIOD", dt.date(y, 1, 1), dt.date(y, 12, 31), f"cả năm {y} (12 tháng)")
        return ("MONTHLY", "YTD", dt.date(y, 1, 1), month_end(y, n), f"lũy kế {n} tháng {y}")
    m = re.search(r"tháng\s*(\d{1,2})\s*(?:/|năm\s*)(20\d\d)", t, re.I)
    if m and 1 <= int(m.group(1)) <= 12:
        mo, y = int(m.group(1)), int(m.group(2))
        return ("MONTHLY", "SINGLE_PERIOD", dt.date(y, mo, 1), month_end(y, mo), f"tháng {mo}/{y}")
    m = re.search(r"quý\s*(IV|III|II|I|[1-4])\s*(?:/|năm\s*)(20\d\d)", t, re.I)
    if m:
        q = ROMAN.get(m.group(1).upper()) or int(m.group(1))
        y = int(m.group(2))
        return ("QUARTERLY", "SINGLE_PERIOD", dt.date(y, 3 * q - 2, 1), month_end(y, 3 * q), f"quý {q}/{y}")
    m = re.search(r"(?<!tháng )(?:cả\s+)?năm\s*(20\d\d)", t, re.I)
    if m:
        y = int(m.group(1))
        return ("ANNUAL", "SINGLE_PERIOD", dt.date(y, 1, 1), dt.date(y, 12, 31), f"năm {y}")
    return None


class EvnNewsAdapter(SourceAdapter):
    key = "evn_news"
    org = "Tập đoàn Điện lực Việt Nam (evn.com.vn)"
    index_pages = [
        IndexPage(BASE + "/vi-VN/news-l/Thong-cao-bao-chi-60-142", "Thông cáo báo chí"),
        IndexPage(BASE + "/vi-VN/news-l/Kinh-doanh-Dich-vu-60-3557", "Kinh doanh – Dịch vụ"),
        IndexPage(BASE + "/vi-VN/news-l/San-xuat-Truyen-tai-60-14", "Sản xuất – Truyền tải"),
    ]

    # --------------------------------------------------------------- discover
    def list_articles(self, html, page):
        refs, seen = [], set()
        for m in re.finditer(r'<a\b[^>]*href="(/d/vi-VN/news/[^"#?]+)"[^>]*>(.*?)</a>', html, re.S | re.I):
            href, inner = m.group(1), m.group(2)
            art_id = href.rstrip("/").split("-")[-1]
            title = re.sub(r"\s+", " ", htmlmod.unescape(re.sub(r"<[^>]+>", " ", inner))).strip()
            if art_id in seen:
                if title:   # link đầu thường là ảnh (không có chữ); cập nhật tiêu đề khi gặp link có chữ
                    for r in refs:
                        if r.url.endswith(art_id) and not r.title:
                            r.title = title
                continue
            seen.add(art_id)
            refs.append(ArticleRef(urljoin(BASE, href), title))
        return refs

    def is_candidate(self, ref):
        return bool(CANDIDATE_TITLE.search(ref.title or "")) or not ref.title

    # ----------------------------------------------------------------- ingest
    def parse_document(self, ref, html, raw, ctype):
        m = re.search(r'<meta[^>]*property="og:title"[^>]*content="([^"]*)"', html)
        title = htmlmod.unescape(m.group(1)).strip() if m else ref.title
        pub = None
        body_start = html.find("tintuc-detail-bgvideo")
        seg = html[body_start:] if body_start >= 0 else html
        pm = re.search(r"(\d{2})/(\d{2})/(\d{4})\s*-\s*\d{2}:\d{2}", seg)
        if pm:
            pub = f"{pm.group(3)}-{pm.group(2)}-{pm.group(1)}"
        text = html_to_text(seg)
        for cut in ("Tin liên quan", "Tin cùng chuyên mục", "Các tin khác"):
            i = text.find(cut)
            if i > 200:
                text = text[:i]
        return Document(ref.url, title or ref.title, text, pub, hashlib.sha256(raw).hexdigest(), ctype)

    def is_relevant(self, doc):
        return "thương phẩm" in doc.text.lower()

    # ---------------------------------------------------------------- extract
    def extract(self, doc):
        res = ExtractResult()
        sentences = re.split(r"(?<=[a-zà-ỹ\)\d%])\.\s+(?=[A-ZÀ-Ỹ])|\n", doc.text)
        for s in sentences:
            low = s.lower()
            k = low.find("điện thương phẩm")
            if k < 0:
                continue
            vm = VAL_RE.search(s, k)
            if not vm:
                continue
            snippet = re.sub(r"\s+", " ", s).strip()[:300]
            pend = lambda why: res.pending.append({"reason": why, "snippet": snippet})
            if PLAN_RE.search(s):
                pend("kế hoạch/dự báo, không phải số thực hiện")
                continue
            if SEG_RE.search(s):
                pend("nhóm khách hàng cần review phân loại trước khi nạp")
                continue
            per = detect_period(s)
            how = "câu"
            if per is None:
                per = detect_period(doc.title)
                how = "tiêu đề"
            if per is None:
                pend("không xác định được kỳ số liệu từ nội dung")
                continue
            geos = [(g, n) for rx, g, n in UNIT_KEYS if re.search(rx, s, re.I)]
            if len(geos) > 1:
                pend("nhiều đơn vị trong cùng câu")
                continue
            if geos:
                gid, gname = geos[0]
                gtype = "UTILITY"
            elif EVN_RE.search(s) or EVN_RE.search(doc.title):
                gid, gname, gtype = "EVN", "Tập đoàn Điện lực Việt Nam (toàn EVN)", "UTILITY"
            else:
                pend("không rõ phạm vi (EVN/VN/đơn vị) từ nội dung")
                continue
            try:
                val = parse_vn_number(vm.group("num"))
            except ValueError:
                pend("không đọc được số")
                continue
            ulabel = _unit_label(vm)
            status = "ESTIMATED_BY_SOURCE" if re.search(r"\bước\b", low) else (
                "PRELIMINARY" if "sơ bộ" in low else "ACTUAL")
            freq, ptype, a, b, desc = per
            common = {
                "period_start": a.isoformat(), "period_end": b.isoformat(), "frequency": freq, "period_type": ptype,
                "geography_id": gid, "geography_name": gname, "geography_type": gtype, "geography_scope_version": None,
                "customer_segment_original": "Điện thương phẩm (tổng)", "customer_segment_id": "TOTAL",
                "data_status": status, "publication_date": doc.publication_date,
                "source_organization": self.org, "source_document": doc.title, "source_url": doc.url,
                "source_page": None, "source_quote": snippet, "retrieved_at": now_iso(), "revision_id": 1,
            }
            pubd = doc.publication_date or "NA"
            rec = dict(common)
            rec.update({"id": f"{gid}|TOTAL|{freq}|{a.isoformat()}|{ptype}|VOLUME|{pubd}",
                        "metric_type": "VOLUME", "original_value": val, "original_unit": ulabel,
                        "normalized_value": None, "normalized_unit": "GWh"})
            res.records.append(rec)
            res.notes.append(f"{gid} {desc} (kỳ lấy từ {how}): {val:g} {ulabel}")
            # tăng trưởng so cùng kỳ ngay trong câu, chỉ khi là số chính xác (không "hơn/gần/khoảng")
            gm = re.search(r"(tăng|giảm)\s*(hơn|gần|khoảng|trên|xấp xỉ)?\s*(\d+(?:,\d+)?)\s*%[^.]{0,40}cùng kỳ", s[vm.end():], re.I)
            if gm and not gm.group(2):
                g = parse_vn_number(gm.group(3)) * (-1 if gm.group(1).lower() == "giảm" else 1)
                yr = dict(common)
                yr.update({"id": f"{gid}|TOTAL|{freq}|{a.isoformat()}|{ptype}|YOY_GROWTH|{pubd}",
                           "metric_type": "YOY_GROWTH", "original_value": g, "original_unit": "%",
                           "normalized_value": g, "normalized_unit": "%"})
                res.records.append(yr)
        return res
