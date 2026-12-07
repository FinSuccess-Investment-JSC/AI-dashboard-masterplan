# -*- coding: utf-8 -*-
"""Khung adapter nguồn: mỗi nguồn khai báo trang chỉ mục + hàm nhận diện bài mới + hàm trích.

Vòng đời (spec IX): discover → ingest → extract → normalize → validate → upsert → derive → bundle.
Adapter chỉ lo ba bước đầu; phần còn lại dùng chung ở pipeline.
Kỳ lấy theo NỘI DUNG bài, không theo ngày đăng; không rõ → pending_review (không nạp).
"""
from __future__ import annotations

import html as htmlmod
import re
from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class IndexPage:
    url: str
    label: str = ""


@dataclass
class ArticleRef:
    url: str
    title: str = ""
    date_hint: Optional[str] = None


@dataclass
class Document:
    """Tài liệu đã tải: giữ HTML thô trong bộ nhớ cho adapter, lưu hash + metadata + bản trích text."""
    url: str
    title: str
    text: str
    publication_date: Optional[str]      # YYYY-MM-DD đọc từ trang (không phải kỳ số liệu)
    sha256: str
    content_type: str = ""
    raw_bytes: bytes = b""


@dataclass
class ExtractResult:
    records: List[dict] = field(default_factory=list)
    pending: List[dict] = field(default_factory=list)   # {reason, snippet}
    notes: List[str] = field(default_factory=list)


class SourceAdapter:
    key = "base"            # raw file: raw/auto_<key>.json
    org = ""
    index_pages: List[IndexPage] = []

    def list_articles(self, html: str, page: IndexPage) -> List[ArticleRef]:
        raise NotImplementedError

    def is_candidate(self, ref: ArticleRef) -> bool:
        """Có đáng tải không (lọc theo tiêu đề)."""
        return True

    def parse_document(self, ref: ArticleRef, html: str, raw: bytes, ctype: str) -> Document:
        raise NotImplementedError

    def is_relevant(self, doc: Document) -> bool:
        """Bài có chứa số liệu điện thương phẩm cần trích không (để quyết định lưu text)."""
        return True

    def extract(self, doc: Document) -> ExtractResult:
        raise NotImplementedError


# ------------------------------------------------------------------ tiện ích HTML
_SCRIPT = re.compile(r"<(script|style|noscript)\b.*?</\1>", re.S | re.I)


def html_to_text(s: str) -> str:
    s = _SCRIPT.sub(" ", s)
    s = re.sub(r"<(br|/p|/div|/li|/tr|/h\d)\b[^>]*>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = htmlmod.unescape(s)
    s = re.sub(r"[ \t\r\f\v ]+", " ", s)
    s = re.sub(r"\s*\n\s*", "\n", s)
    return s.strip()
