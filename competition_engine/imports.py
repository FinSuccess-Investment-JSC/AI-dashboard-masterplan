"""Import danh sách pick từ CSV/XLSX: preview -> review -> commit (idempotent, giữ dòng gốc, không tự gộp trùng).

Quy tắc chính (spec §2):
- Giữ dòng gốc (raw_json) + SHA-256 của file + bản sao file; dòng lỗi nằm trong preview, không bị mất.
- Chuẩn hóa ticker (viết hoa, bỏ khoảng trắng), ngày ISO; ngày mơ hồ (01/07/26) cần admin chọn date_format.
- Idempotent: cùng file (hash) -> cùng một import; cùng external_pick_id hoặc fingerprint dòng -> bỏ qua (DUPLICATE).
- Gần giống (cùng thành viên + mã, lệch <= 3 ngày) -> NEEDS_REVIEW, không tự xóa. Trùng tên khác ID không bị gộp.
- Dòng thiếu member_id chỉ vào được khi admin ánh xạ tên -> thành viên (alias) hoặc bật tạo thành viên theo tên.
- File kết quả form khảo sát (SN / Submitted on / Respondents / "Bạn muốn chọn cổ phiếu..." / "Bạn muốn chốt giá..."): một dòng nguồn có thể
  chứa NHIỀU mã -> mỗi mã là một dòng import (một pick), external_pick_id = "<SN>-<MÃ>"; chế độ này tự nhận qua tiêu đề (`is_survey_layout`).
"""
from __future__ import annotations

import csv
import io
import re
import sqlite3
from dataclasses import dataclass, field
from datetime import date, datetime, time
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Optional

from .audit import record, require_reason
from .db import (StoreError, all_rows, canon_dec, canonical_json, d2s, date2s, dumps, ensure_security, get_competition,
                 is_valid_ticker, loads, new_id, norm_exchange, norm_name, norm_ticker, one, s2date, sha256_hex, slug, tx,
                 utc_now)

NEAR_DUP_DAYS = 3

CANONICAL_COLUMNS = ["member_id", "member_name", "ticker", "exchange", "submission_date", "submission_timestamp",
                     "official_entry_price", "entry_price_source", "thesis", "external_pick_id", "source_sn", "stated_price_date"]

# alias đã chuẩn hóa (không dấu, chữ thường, '_' thay mọi ký tự khác)
HEADER_ALIASES = {
    "member_id": ["member_id", "memberid", "ma_thanh_vien", "id_thanh_vien", "ma_tv"],
    "member_name": ["member_name", "membername", "thanh_vien", "ten_thanh_vien", "ho_ten", "ho_va_ten", "nguoi_chon", "member"],
    "ticker": ["ticker", "ma_cp", "ma_co_phieu", "ma_ck", "ma", "symbol", "co_phieu", "stock"],
    "exchange": ["exchange", "san", "san_giao_dich"],
    "submission_date": ["submission_date", "ngay_chon", "ngay_de_xuat", "ngay_gui", "ngay_nop", "ngay", "date"],
    "submission_timestamp": ["submission_timestamp", "thoi_gian_chon", "thoi_gian", "gio_chon", "timestamp"],
    "official_entry_price": ["official_entry_price", "gia_chon", "gia_vao", "gia_mua", "gia", "price"],
    "entry_price_source": ["entry_price_source", "nguon_gia"],
    "thesis": ["thesis", "ghi_chu", "ly_do", "luan_diem", "note", "notes"],
    "external_pick_id": ["external_pick_id", "ma_de_xuat", "pick_id", "ma_pick"],
    "source_sn": ["sn", "stt", "so_thu_tu"],                           # mã dòng của form khảo sát
    "stated_price_date": ["stated_price_date", "ngay_chot_gia"],       # chỉ tham khảo, KHÔNG dùng làm ngày/giá vào
}
# Tiêu đề form khảo sát (đã chuẩn hóa) khớp theo TIỀN TỐ vì câu hỏi dài, có thể bị cắt hoặc kèm dấu "…".
HEADER_PREFIXES = [
    ("ban_muon_chon_co_phieu", "ticker"),
    ("ban_muon_chot_gia", "stated_price_date"),
    ("submitted_on", "submission_date"),
    ("respondent", "member_name"),
]
SURVEY_TICKER_RE = re.compile(r"^[A-Z0-9]{2,6}$")
SURVEY_STOPWORDS = {"VA", "VÀ", "AND", "VOI", "VỚI", "CUNG", "CÙNG", "HOAC", "HOẶC"}      # từ nối, bị bỏ khi tách ô nhiều mã
GUEST_RE = re.compile(r"^guest\s*user\b")
REQUIRED = ["ticker", "submission_date"]


class ImportFileError(StoreError):
    """File không đọc được / sai header: không tạo import."""


# ---------------------------------------------------------------- đọc file
def norm_header(text: Any) -> str:
    return re.sub(r"[^a-z0-9]+", "_", norm_name(text)).strip("_")


def _cell_to_raw(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, datetime):
        return value.date().isoformat() if value.time() == time(0, 0) else value.isoformat(sep=" ")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, time):
        return value.isoformat()
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        return format(Decimal(repr(value)), "f").rstrip("0").rstrip(".") if value != int(value) else str(int(value))
    return str(value).strip()


def _decode_csv(data: bytes) -> str:
    for enc in ("utf-8-sig", "utf-16"):
        try:
            return data.decode(enc)
        except UnicodeError:
            continue
    return data.decode("cp1252", errors="replace")


def read_table(data: bytes, filename: str) -> tuple[list[str], list[tuple[int, dict]], dict]:
    """-> (headers gốc, [(row_no, {header: str})], meta). row_no = số dòng trong file (header đứng ở dòng 1 nếu không có dòng trống phía trên)."""
    ext = Path(filename).suffix.lower()
    meta: dict[str, Any] = {"format": ext.lstrip(".")}
    lines: list[tuple[int, list[str]]] = []
    if ext in (".xlsx", ".xlsm"):
        try:
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        except Exception as exc:  # noqa: BLE001
            raise ImportFileError(f"Không đọc được file XLSX: {exc}") from exc
        ws = wb.active
        meta["sheet"] = ws.title
        for i, row in enumerate(ws.iter_rows(values_only=True), start=1):
            lines.append((i, [_cell_to_raw(c) for c in row]))
        wb.close()
    elif ext in (".csv", ".tsv", ".txt"):
        text = _decode_csv(data)
        sample = text[:4096]
        delim = "\t" if ext == ".tsv" else None
        if delim is None:
            first = sample.splitlines()[0] if sample.splitlines() else ""
            delim = max((",", ";", "\t"), key=lambda d: first.count(d)) if first else ","
            if first.count(delim) == 0:
                delim = ","
        meta["delimiter"] = delim
        for i, row in enumerate(csv.reader(io.StringIO(text, newline=""), delimiter=delim), start=1):
            lines.append((i, [c.strip() for c in row]))
    else:
        raise ImportFileError(f"Định dạng '{ext}' chưa hỗ trợ (chỉ CSV, XLSX).")
    header_idx = next((k for k, (_, cells) in enumerate(lines) if any(c != "" for c in cells)), None)
    if header_idx is None:
        raise ImportFileError("File rỗng.")
    headers_raw = lines[header_idx][1]
    while headers_raw and headers_raw[-1] == "":
        headers_raw = headers_raw[:-1]
    headers: list[str] = []
    for h in headers_raw:
        name, n = (h or "").strip(), 2
        base = name
        while name in headers:
            name, n = f"{base}__{n}", n + 1
        headers.append(name)
    rows: list[tuple[int, dict]] = []
    for line_no, cells in lines[header_idx + 1:]:
        if not any(c != "" for c in cells):
            meta["blank_rows"] = meta.get("blank_rows", 0) + 1
            continue
        rec = {h: (cells[j] if j < len(cells) else "") for j, h in enumerate(headers)}
        rows.append((line_no, rec))
    return headers, rows, meta


def _canon_of_header(h: str, lookup: dict[str, str]) -> Optional[str]:
    n = norm_header(h.split("__")[0])
    canon = lookup.get(n)
    if canon:
        return canon
    for prefix, c in HEADER_PREFIXES:
        if n.startswith(prefix):
            return c
    return None


def map_headers(headers: list[str]) -> tuple[dict[str, str], list[str]]:
    """-> ({cột chuẩn: header gốc}, [header bị bỏ qua]). Header trùng nghĩa: lấy cột đầu tiên.
    Khớp alias đúng nghĩa trước, rồi khớp tiền tố (cho tiêu đề câu hỏi dài của form khảo sát), không phân biệt hoa/thường/dấu."""
    mapping: dict[str, str] = {}
    lookup = {a: canon for canon, aliases in HEADER_ALIASES.items() for a in aliases}
    ignored = []
    for h in headers:
        canon = _canon_of_header(h, lookup)
        if canon and canon not in mapping:
            mapping[canon] = h
        else:
            ignored.append(h)
    return mapping, ignored


def is_survey_layout(colmap: dict[str, str]) -> bool:
    """File dạng form khảo sát: cột mã cổ phiếu là câu hỏi 'Bạn muốn chọn cổ phiếu...' hoặc có cột SN/Submitted on/Respondents."""
    t = norm_header(colmap.get("ticker", "").split("__")[0])
    return t.startswith("ban_muon_chon_co_phieu") or ("source_sn" in colmap and "ticker" in colmap)


def _ticker_tokens(text: str) -> list[str]:
    toks = (t.strip(".:()[]{}\"'").upper() for t in re.split(r"[\s,;&/|+]+", text or ""))
    return [t for t in toks if t and t not in SURVEY_STOPWORDS]


def split_ticker_cell(text: str) -> list[str]:
    """Tách ô nhiều mã (dấu cách, phẩy, chấm phẩy, &, /, |, +, xuống dòng, từ nối 'và') -> list mã VIẾT HOA, giữ thứ tự, bỏ lặp trong ô."""
    out: list[str] = []
    for tok in _ticker_tokens(text):
        if tok not in out:
            out.append(tok)
    return out


def expand_survey_rows(table_rows: list[tuple[int, dict]], colmap: dict[str, str]) -> list[tuple[int, dict]]:
    """Một dòng nguồn -> N dòng import (mỗi mã một dòng). row_no là số thứ tự dòng import (1..M, duy nhất); dòng nguồn nằm ở raw['_src_line'].
    Ô không có mã vẫn giữ một dòng (lỗi MISSING_TICKER), không mất dòng."""
    h = colmap["ticker"]
    out: list[tuple[int, dict]] = []
    for line_no, raw in table_rows:
        every = _ticker_tokens(raw.get(h, ""))
        tokens = split_ticker_cell(raw.get(h, ""))
        base = {"_src_line": line_no}
        if not tokens:
            out.append((len(out) + 1, {**raw, **base, "_pick_token": "", "_pick_index": 0, "_pick_count": 0}))
            continue
        for k, tok in enumerate(tokens, start=1):
            out.append((len(out) + 1, {**raw, **base, "_pick_token": tok, "_pick_index": k, "_pick_count": len(tokens),
                                       "_dup_in_cell": every.count(tok)}))
    return out


# ---------------------------------------------------------------- phân tích giá trị
_FORMAT_ORDER = {"dmy": "dmy", "mdy": "mdy", "ymd": "ymd"}


def normalize_date_format(fmt: Optional[str]) -> Optional[str]:
    if not fmt:
        return None
    f = fmt.strip().lower()
    if f in _FORMAT_ORDER:
        return f
    letters = [c for c in f if c in "dmy"]
    order = ""
    for c in letters:
        if c not in order:
            order += c
    if len(order) == 3:
        return order
    raise StoreError(f"date_format không hợp lệ: {fmt!r} (dùng dmy, mdy, ymd hoặc DD/MM/YYYY...).")


def parse_date(text: str, date_format: Optional[str]) -> tuple[Optional[date], Optional[str], str]:
    """-> (date, mã lỗi, thông điệp). Mã: MISSING_DATE | INVALID_DATE | DATE_AMBIGUOUS."""
    s = (text or "").strip()
    if not s:
        return None, "MISSING_DATE", "Thiếu ngày chọn."
    s = re.split(r"[T ]", s, maxsplit=1)[0] if re.match(r"^\d{1,4}[/\-.]\d{1,2}[/\-.]\d{1,4}[T ]", s) else s
    try:
        if re.fullmatch(r"\d{8}", s):
            return date(int(s[:4]), int(s[4:6]), int(s[6:])), None, ""
        if re.fullmatch(r"\d{5}", s):                       # serial Excel
            from openpyxl.utils.datetime import from_excel
            return from_excel(int(s)).date(), None, ""
        m = re.fullmatch(r"(\d{1,4})[/\-.](\d{1,2})[/\-.](\d{1,4})", s)
        if not m:
            return None, "INVALID_DATE", f"Ngày không đúng định dạng: {text!r}."
        a, b, c = m.group(1), m.group(2), m.group(3)
        if len(a) == 4:                                       # 2026-07-01: ISO, không mơ hồ
            return date(int(a), int(b), int(c)), None, ""
        order = date_format
        if len(c) == 4 and not order:
            ia, ib = int(a), int(b)
            if ia > 12 and ib <= 12:
                order = "dmy"
            elif ib > 12 and ia <= 12:
                order = "mdy"
            elif ia == ib:
                order = "dmy"
            else:
                return None, "DATE_AMBIGUOUS", f"Ngày mơ hồ {text!r} (ngày/tháng hay tháng/ngày): admin chọn date_format."
        if not order:
            return None, "DATE_AMBIGUOUS", f"Ngày mơ hồ {text!r} (năm 2 chữ số): admin chọn date_format."
        parts = {"d": None, "m": None, "y": None}
        for key, val in zip(order, (a, b, c)):
            parts[key] = int(val)
        year = parts["y"] + 2000 if parts["y"] < 100 and len(((a, b, c)[order.index("y")])) <= 2 else parts["y"]
        return date(year, parts["m"], parts["d"]), None, ""
    except ValueError:
        return None, "INVALID_DATE", f"Ngày không tồn tại: {text!r}."


_TIME_IN_DATE = re.compile(r"^\d{1,4}[/\-.]\d{1,2}[/\-.]\d{1,4}(?:[T ]+|\s*,\s*)(\d{1,2}):(\d{2})(?::(\d{2}))?")


def time_of_date_cell(text: str) -> Optional[str]:
    """Giờ đi kèm trong ô ngày (vd '2030/10/05 08:30:15') -> 'HH:MM[:SS]'; không có -> None."""
    m = _TIME_IN_DATE.match((text or "").strip())
    if not m:
        return None
    hh, mm, ss = int(m.group(1)), int(m.group(2)), m.group(3)
    if hh > 23 or mm > 59 or (ss is not None and int(ss) > 59):
        return None
    return f"{hh:02d}:{mm:02d}" + (f":{int(ss):02d}" if ss is not None else "")


def parse_stated_price_date(text: str, date_format: Optional[str]) -> Optional[date]:
    """Ngày 'chốt giá' khai trong form, vd 'Thứ hai - 05/10/2026'. Chỉ để tham khảo. Không đọc được -> None."""
    m = re.search(r"\d{1,4}[/\-.]\d{1,2}[/\-.]\d{1,4}", text or "")
    if not m:
        return None
    d, code, _ = parse_date(m.group(0), date_format or "dmy")
    return d if not code else None


def parse_price(text: str) -> tuple[Optional[Decimal], Optional[str], str]:
    """-> (Decimal|None, mã lỗi, thông điệp). Rỗng = không có giá (hợp lệ)."""
    s = (text or "").strip().replace(" ", "").replace(" ", "")
    s = re.sub(r"(vnd|vnđ|đ|d)$", "", s, flags=re.I)
    if not s:
        return None, None, ""
    if not re.fullmatch(r"[0-9.,]+", s):
        return None, "INVALID_PRICE", f"Giá không phải số: {text!r}."
    has_dot, has_comma = "." in s, "," in s
    if has_dot and has_comma:
        dec_sep = "." if s.rfind(".") > s.rfind(",") else ","
        grp = "," if dec_sep == "." else "."
        s = s.replace(grp, "").replace(dec_sep, ".")
    elif has_dot or has_comma:
        sep = "." if has_dot else ","
        if s.count(sep) > 1:
            if not re.fullmatch(rf"\d{{1,3}}(\{sep}\d{{3}})+", s):
                return None, "INVALID_PRICE", f"Giá không hợp lệ: {text!r}."
            s = s.replace(sep, "")
        elif re.fullmatch(rf"\d{{1,3}}\{sep}\d{{3}}", s):
            return None, "PRICE_AMBIGUOUS", f"Giá mơ hồ {text!r} (dấu phân cách nghìn hay thập phân): ghi lại không dấu phân cách."
        else:
            s = s.replace(sep, ".")
    try:
        value = Decimal(s)
    except InvalidOperation:
        return None, "INVALID_PRICE", f"Giá không hợp lệ: {text!r}."
    if not value.is_finite() or value <= 0:
        return None, "INVALID_PRICE", f"Giá phải > 0: {text!r}."
    return value, None, ""


def fingerprint(member_key: str, ticker: str, submission_date: str, price: Optional[Decimal]) -> str:
    return sha256_hex(canonical_json({"m": member_key, "t": ticker, "d": submission_date, "p": canon_dec(price)}))


def pick_id_for(competition_id: str, row_key: str) -> str:
    return "PK-" + sha256_hex(f"{competition_id}|{row_key}")[:12]


# ---------------------------------------------------------------- đánh giá dòng
@dataclass
class Issue:
    severity: str    # error | review | warning
    code: str
    message: str
    field: str = ""

    def as_dict(self) -> dict:
        return {"severity": self.severity, "code": self.code, "field": self.field, "message": self.message}


@dataclass
class ImportOptions:
    date_format: Optional[str] = None
    member_map: dict = field(default_factory=dict)          # tên (chuẩn hóa) -> member_id
    create_members_by_name: bool = False

    def as_dict(self) -> dict:
        return {"date_format": self.date_format, "member_map": dict(self.member_map),
                "create_members_by_name": self.create_members_by_name}

    @classmethod
    def from_dict(cls, d: Optional[dict]) -> "ImportOptions":
        d = d or {}
        return cls(date_format=normalize_date_format(d.get("date_format")),
                   member_map={norm_name(k): v for k, v in (d.get("member_map") or {}).items()},
                   create_members_by_name=bool(d.get("create_members_by_name")))

    def merged(self, other: "ImportOptions") -> "ImportOptions":
        return ImportOptions(date_format=other.date_format or self.date_format,
                             member_map={**self.member_map, **other.member_map},
                             create_members_by_name=self.create_members_by_name or other.create_members_by_name)


def _row_member(conn, raw_id: str, raw_name: str, opts: ImportOptions, ctx: dict, issues: list[Issue]) -> tuple[str, str, bool, str]:
    """-> (member_key, display_name, from_name_mapping, member_id|'')."""
    mid, name = (raw_id or "").strip(), (raw_name or "").strip()
    if mid:
        ctx["id_names"].setdefault(mid, set()).add(norm_name(name)) if name else None
        if len(ctx["id_names"].get(mid, ())) > 1:
            issues.append(Issue("review", "MEMBER_NAME_CONFLICT", f"member_id {mid} xuất hiện với nhiều tên khác nhau trong file.", "member_name"))
        existing = one(conn, "SELECT id, display_name FROM members WHERE id = ? OR external_id = ?", (mid, mid))
        if existing:
            if name and norm_name(name) != norm_name(existing["display_name"]):
                issues.append(Issue("review", "MEMBER_NAME_MISMATCH",
                                    f"member_id {mid} đã có tên '{existing['display_name']}', file ghi '{name}'. Không tự đổi tên/gộp.", "member_name"))
            mid = existing["id"]
            display = existing["display_name"]
        else:
            display = name or mid
        if name:
            other = one(conn, "SELECT id FROM members WHERE id <> ? AND lower(display_name) = lower(?)", (mid, name))
            if other:
                issues.append(Issue("warning", "DUPLICATE_NAME", f"Trùng tên '{name}' với thành viên {other['id']} (khác ID): giữ riêng, không gộp.", "member_name"))
        return mid, display, False, mid
    if not name:
        issues.append(Issue("error", "MISSING_MEMBER", "Thiếu cả member_id và tên thành viên.", "member_name"))
        return "", "", False, ""
    key = norm_name(name)
    alias = one(conn, "SELECT member_id FROM member_aliases WHERE alias_norm = ?", (key,))
    if alias:
        return alias["member_id"], name, False, alias["member_id"]
    if key in opts.member_map:
        target = opts.member_map[key]
        exist = one(conn, "SELECT id FROM members WHERE id = ? OR external_id = ?", (target, target))
        resolved = exist["id"] if exist else target
        return resolved, name, True, resolved
    if opts.create_members_by_name:
        gen = f"N-{slug(name)}-{sha256_hex(key)[:4]}"
        return gen, name, True, gen
    same = all_rows(conn, "SELECT id FROM members WHERE lower(display_name) = lower(?)", (name,))
    hint = f" Đã có thành viên trùng tên: {', '.join(r['id'] for r in same)} (không tự gộp)." if same else ""
    issues.append(Issue("error", "MEMBER_UNMAPPED",
                        f"Chưa có member_id cho '{name}'; admin ánh xạ bằng --map \"{name}=ID\" hoặc bật tạo thành viên theo tên.{hint}", "member_name"))
    return "name:" + key, name, False, ""


def evaluate_rows(conn: sqlite3.Connection, comp: sqlite3.Row, import_id: str, rows: list[sqlite3.Row],
                  colmap: dict[str, str], opts: ImportOptions) -> list[dict]:
    """Chuẩn hóa + kiểm tra mọi dòng chưa commit. Trả list {id, normalized, issues, row_status, row_key}."""
    comp_id = comp["id"]
    start, deadline, end = s2date(comp["start_date"]), s2date(comp["submission_deadline"]), s2date(comp["end_date"])
    ctx = {"id_names": {}}
    db_keys = {r["row_key"]: r for r in all_rows(conn, "SELECT row_key, id, member_id, ticker, submission_date, official_entry_price FROM picks WHERE competition_id = ?", (comp_id,))}
    db_picks = [(r["member_id"], r["ticker"], date.fromisoformat(r["submission_date"])) for r in db_keys.values()]
    seen_fp: dict[str, int] = {}
    seen_ext: dict[str, str] = {}
    file_picks: list[tuple[str, str, date, int]] = []
    out: list[dict] = []

    def cell(raw: dict, canon: str) -> str:
        h = colmap.get(canon)
        return (raw.get(h, "") if h else "").strip()

    # form khảo sát: đếm số dòng nguồn (SN) của từng tên, tính cả dòng đã commit, để cảnh báo MULTIPLE_SUBMISSIONS
    name_sources: dict[str, dict] = {}
    for r in rows:
        raw0 = loads(r["raw_json"], {})
        if "_src_line" not in raw0:
            continue
        nm = norm_name(cell(raw0, "member_name") or cell(raw0, "member_id"))
        if nm:
            name_sources.setdefault(nm, {})[raw0["_src_line"]] = cell(raw0, "source_sn") or f"dòng {raw0['_src_line']}"
    seen_fp_ext: dict[str, str] = {}

    for r in rows:
        raw = loads(r["raw_json"], {})
        frozen = r["pick_id"] is not None
        if frozen:                                   # đã commit: giữ nguyên đánh giá cũ, vẫn tính vào trạng thái "đã thấy"
            norm = loads(r["normalized_json"], {})
            if norm.get("fingerprint") and not norm.get("external_pick_id"):
                seen_fp[norm["fingerprint"]] = seen_fp.get(norm["fingerprint"], 0) + 1
            if norm.get("external_pick_id"):
                seen_ext[norm["external_pick_id"]] = norm.get("fingerprint", "")
            out.append({"id": r["id"], "frozen": True})
            continue
        issues: list[Issue] = []
        norm: dict[str, Any] = {}
        # ---- ticker
        survey_row = "_pick_token" in raw                  # một mã tách ra từ ô nhiều mã của form khảo sát
        ticker = norm_ticker(raw["_pick_token"] if survey_row else cell(raw, "ticker"))
        norm["ticker"] = ticker
        if survey_row:
            norm["source_line"], norm["pick_index"], norm["pick_count"] = raw.get("_src_line"), raw.get("_pick_index"), raw.get("_pick_count")
        if not ticker:
            issues.append(Issue("error", "MISSING_TICKER", "Thiếu mã cổ phiếu.", "ticker"))
        elif survey_row and not (SURVEY_TICKER_RE.match(ticker) and re.search(r"[A-Z]", ticker)):
            issues.append(Issue("error", "INVALID_TICKER",
                                f"Mã lạ trong ô chọn cổ phiếu: {ticker!r} (cần 2-6 ký tự chữ/số, có ít nhất một chữ). Ô gốc: {cell(raw, 'ticker')!r}.", "ticker"))
        elif not survey_row and not is_valid_ticker(ticker):
            issues.append(Issue("error", "INVALID_TICKER", f"Mã cổ phiếu không hợp lệ: {cell(raw, 'ticker')!r}.", "ticker"))
        if survey_row and (raw.get("_dup_in_cell") or 1) > 1:
            issues.append(Issue("warning", "DUPLICATE_TICKER_IN_CELL", f"Mã {ticker} được ghi {raw['_dup_in_cell']} lần trong cùng một ô: chỉ tạo một pick.", "ticker"))
        # ---- sàn (form khảo sát không có cột sàn: để trống, điền từ dữ liệu thị trường khi sync)
        try:
            norm["exchange"] = norm_exchange(cell(raw, "exchange"))
        except ValueError:
            norm["exchange"] = None
            issues.append(Issue("error", "INVALID_EXCHANGE", f"Sàn không hợp lệ: {cell(raw, 'exchange')!r} (HOSE/HNX/UPCOM).", "exchange"))
        # ---- ngày
        d, code, msg = parse_date(cell(raw, "submission_date"), opts.date_format)
        norm["submission_date"] = d.isoformat() if d else None
        if code:
            issues.append(Issue("error", code, msg, "submission_date"))
        elif d:
            if start and d < start:
                issues.append(Issue("review", "BEFORE_START", f"Ngày chọn {d.isoformat()} trước ngày mở nhận đề xuất {start.isoformat()}.", "submission_date"))
            if deadline and d > deadline:
                issues.append(Issue("review", "AFTER_CUTOFF", f"Ngày chọn {d.isoformat()} sau hạn nộp {deadline.isoformat()}.", "submission_date"))
            elif end and d > end:
                issues.append(Issue("review", "AFTER_CUTOFF", f"Ngày chọn {d.isoformat()} sau ngày kết thúc {end.isoformat()}.", "submission_date"))
        # ---- timestamp
        ts = cell(raw, "submission_timestamp")
        if not ts and d is not None and (clock := time_of_date_cell(cell(raw, "submission_date"))):
            ts = f"{d.isoformat()} {clock}"                  # giờ đi kèm trong ô ngày (vd '2030/10/05 08:30:15')
        if ts:
            try:
                datetime.fromisoformat(ts)
            except ValueError:
                issues.append(Issue("warning", "INVALID_TIMESTAMP", f"submission_timestamp không phải ISO: {ts!r} (giữ nguyên bản gốc).", "submission_timestamp"))
        norm["submission_timestamp"] = ts or None
        # ---- giá
        price, code, msg = parse_price(cell(raw, "official_entry_price"))
        norm["official_entry_price"] = d2s(price)
        if code:
            issues.append(Issue("error", code, msg, "official_entry_price"))
        norm["entry_price_source"] = cell(raw, "entry_price_source") or ("IMPORT_FILE" if price is not None else "")
        norm["thesis"] = cell(raw, "thesis")
        # ---- ngày chốt giá khai trong form: chỉ tham khảo (không dùng làm ngày/giá vào), ghi vào ghi chú pick
        stated = cell(raw, "stated_price_date")
        norm["stated_price_text"] = stated or None
        sd = parse_stated_price_date(stated, opts.date_format) if stated else None
        norm["stated_price_date"] = sd.isoformat() if sd else None
        if stated and sd is None:
            issues.append(Issue("warning", "STATED_PRICE_DATE_UNPARSED", f"Không đọc được ngày chốt giá khai báo: {stated!r} (chỉ để tham khảo, giữ nguyên chữ gốc).", "stated_price_date"))
        if stated:
            note = f"[Form] Ngày chốt giá khai báo: {stated} (tham khảo, không dùng để tính giá vào)"
            norm["thesis"] = f"{norm['thesis']}\n{note}" if norm["thesis"] else note
        ext = cell(raw, "external_pick_id") or None
        if survey_row and ticker and not ext and cell(raw, "source_sn"):
            ext = f"{cell(raw, 'source_sn')}-{ticker}"        # idempotent theo dòng form + mã
        norm["external_pick_id"] = ext
        # ---- thành viên
        member_key, display, from_name, member_id = _row_member(conn, cell(raw, "member_id"), cell(raw, "member_name"), opts, ctx, issues)
        norm.update({"member_key": member_key, "member_id": member_id or None, "member_name": display, "alias_from_name": from_name,
                     "source_name": cell(raw, "member_name")})
        src_name = cell(raw, "member_name")
        if src_name and GUEST_RE.match(norm_name(src_name)):
            issues.append(Issue("warning", "GUEST_MEMBER",
                                f"'{src_name}' là khách vãng lai: tên không ổn định danh tính, mỗi tên là một thành viên riêng; admin cần ánh xạ (--map) nếu biết là ai.", "member_name"))
        multi = name_sources.get(norm_name(src_name or cell(raw, "member_id")), {})
        if len(multi) > 1:
            issues.append(Issue("warning", "MULTIPLE_SUBMISSIONS",
                                f"'{src_name}' gửi {len(multi)} lần trong file (SN {', '.join(str(v) for v in multi.values())}): giữ mọi pick, admin quyết định (không tự bỏ/gộp).", "member_name"))
        if norm["exchange"] is None and ticker and not one(conn, "SELECT 1 FROM securities WHERE id = ? AND exchange IS NOT NULL AND exchange <> ''", (ticker,)):
            issues.append(Issue("warning", "EXCHANGE_UNRESOLVED",
                                f"Chưa biết sàn của {ticker}: để trống, sẽ điền từ dữ liệu thị trường khi sync; nếu nguồn không có thì pick vào REVIEW_REQUIRED (EXCHANGE_UNKNOWN).", "exchange"))
        # ---- trùng lặp
        has_core = bool(ticker) and d is not None and member_key
        fp = fingerprint(member_key, ticker, norm["submission_date"] or "", price) if has_core else None
        norm["fingerprint"] = fp
        row_key = None
        status_override = None
        if fp:
            if ext:
                row_key = "ext:" + ext
                if ext in seen_ext:
                    if seen_ext[ext] == fp:
                        status_override = ("DUPLICATE", Issue("warning", "DUPLICATE_IN_FILE", f"external_pick_id {ext} lặp lại trong file với nội dung giống hệt.", "external_pick_id"))
                    else:
                        issues.append(Issue("error", "EXTERNAL_ID_CONFLICT", f"external_pick_id {ext} lặp trong file với nội dung khác.", "external_pick_id"))
                seen_ext.setdefault(ext, fp)
                if survey_row and not status_override:      # cùng người, cùng mã, cùng ngày nhưng từ hai dòng form khác nhau: admin xem
                    if fp in seen_fp_ext and seen_fp_ext[fp] != ext:
                        issues.append(Issue("review", "NEAR_DUPLICATE",
                                            f"Giống hệt pick {seen_fp_ext[fp]} (cùng thành viên, mã, ngày) nhưng từ dòng form khác: admin duyệt giữ hay loại, không tự xóa.", ""))
                    seen_fp_ext.setdefault(fp, ext)
                existing = db_keys.get(row_key)
                if existing and not status_override:
                    db_fp = fingerprint(existing["member_id"], existing["ticker"], existing["submission_date"], Decimal(existing["official_entry_price"]) if existing["official_entry_price"] else None)
                    if db_fp == fp:
                        status_override = ("DUPLICATE", Issue("warning", "DUPLICATE_EXISTING", f"Đã import trước đó (external_pick_id {ext}, pick {existing['id']}).", "external_pick_id"))
                    else:
                        issues.append(Issue("error", "EXTERNAL_ID_CONFLICT",
                                            f"external_pick_id {ext} đã gắn với pick {existing['id']} có nội dung khác; sửa pick qua lệnh có audit, không import đè.", "external_pick_id"))
            else:
                seen_fp[fp] = seen_fp.get(fp, 0) + 1
                occ = seen_fp[fp]
                row_key = f"fp:{fp}#{occ}"
                if row_key in db_keys:
                    status_override = ("DUPLICATE", Issue("warning", "DUPLICATE_EXISTING", f"Đã có pick giống hệt (pick {db_keys[row_key]['id']}): bỏ qua, import lại không tạo trùng.", ""))
                elif occ > 1:
                    issues.append(Issue("review", "NEAR_DUPLICATE", f"Dòng giống hệt dòng trước trong file (lần {occ}); có thể là đề xuất hợp lệ khác, admin quyết định.", ""))
            # gần giống (cùng thành viên + mã, lệch <= NEAR_DUP_DAYS ngày, khác fingerprint)
            if not status_override:
                near = [(m, t, dd) for (m, t, dd) in db_picks if m == member_id and t == ticker and abs((dd - d).days) <= NEAR_DUP_DAYS and dd != d]
                near_file = [x for x in file_picks if x[0] == member_key and x[1] == ticker and abs((x[2] - d).days) <= NEAR_DUP_DAYS and x[2] != d]
                if near or near_file:
                    issues.append(Issue("review", "NEAR_DUPLICATE", f"Gần giống pick khác của cùng thành viên (mã {ticker}, lệch <= {NEAR_DUP_DAYS} ngày): cần review, không tự xóa.", ""))
                file_picks.append((member_key, ticker, d, r["row_no"]))
        norm["row_key"] = row_key
        sev = {i.severity for i in issues}
        row_status = "ERROR" if "error" in sev else ("NEEDS_REVIEW" if "review" in sev else "OK")
        if status_override and row_status == "OK":
            row_status = status_override[0]
            issues.append(status_override[1])
        out.append({"id": r["id"], "frozen": False, "normalized": norm, "issues": [i.as_dict() for i in issues], "row_status": row_status})
    return out


def _decode_mapping(rows: list[dict], conn) -> None:  # pragma: no cover - chỗ mở rộng
    return None


# ---------------------------------------------------------------- preview / commit
def _summary(conn: sqlite3.Connection, import_id: str) -> dict:
    s = {"total": 0, "OK": 0, "NEEDS_REVIEW": 0, "ERROR": 0, "DUPLICATE": 0, "committed": 0, "undecided_review": 0, "rejected": 0}
    for r in all_rows(conn, "SELECT row_status, decision, pick_id FROM import_rows WHERE import_id = ?", (import_id,)):
        s["total"] += 1
        s[r["row_status"]] += 1
        if r["pick_id"]:
            s["committed"] += 1
        if r["row_status"] == "NEEDS_REVIEW" and not r["decision"] and not r["pick_id"]:
            s["undecided_review"] += 1
        if r["decision"] == "REJECTED":
            s["rejected"] += 1
    return s


def import_stats(conn: sqlite3.Connection, import_id: str) -> dict:
    """Thống kê cho preview: số dòng nguồn, số pick sinh ra, mã lạ, cảnh báo theo loại (số dòng import / số tên thành viên khác nhau)."""
    sources: set = set()
    picks = bad = 0
    warn: dict[str, int] = {}
    warn_names: dict[str, set] = {}
    for r in all_rows(conn, "SELECT row_no, raw_json, normalized_json, validation_json FROM import_rows WHERE import_id = ?", (import_id,)):
        raw = loads(r["raw_json"], {})
        sources.add(raw["_src_line"] if "_src_line" in raw else ("row", r["row_no"]))
        issues = loads(r["validation_json"], [])
        codes = {i["code"] for i in issues}
        if codes & {"MISSING_TICKER", "INVALID_TICKER"}:
            bad += 1
        else:
            picks += 1
        who = norm_name(loads(r["normalized_json"], {}).get("source_name") or "")
        for i in issues:
            if i["severity"] == "warning":
                warn[i["code"]] = warn.get(i["code"], 0) + 1
                warn_names.setdefault(i["code"], set()).add(who)
    return {"source_rows": len(sources), "picks_generated": picks, "unknown_ticker_rows": bad,
            "warnings": dict(sorted(warn.items())),
            "warning_members": {k: len(v - {""}) for k, v in sorted(warn_names.items()) if k in ("GUEST_MEMBER", "MULTIPLE_SUBMISSIONS")}}


def preview_import(conn: sqlite3.Connection, competition_id: str, source: str | Path | bytes, *, filename: Optional[str] = None,
                   date_format: Optional[str] = None, member_map: Optional[dict] = None,
                   create_members_by_name: bool = False, actor: str = "cli") -> dict:
    """Đọc file, lưu bản gốc + dòng gốc, chuẩn hóa và kiểm tra. Chạy lại cùng file với option mới = đánh giá lại dòng chưa commit."""
    comp = get_competition(conn, competition_id)
    if isinstance(source, (bytes, bytearray)):
        data, fname = bytes(source), filename or "upload.csv"
    else:
        p = Path(source)
        if not p.is_file():
            raise ImportFileError(f"Không thấy file: {p}")
        data, fname = p.read_bytes(), filename or p.name
    file_hash = sha256_hex(data)
    headers, table_rows, meta = read_table(data, fname)
    colmap, ignored = map_headers(headers)
    missing = [c for c in REQUIRED if c not in colmap]
    if "member_id" not in colmap and "member_name" not in colmap:
        missing.append("member_id|member_name")
    if missing:
        raise ImportFileError(
            "Sai header: thiếu cột " + ", ".join(missing) + ". Header nhận được: " + ", ".join(headers) +
            ". Chấp nhận: " + "; ".join(f"{c} ({'/'.join(HEADER_ALIASES[c][:3])})" for c in CANONICAL_COLUMNS[:5]) +
            ". Form khảo sát: SN, Submitted on, Respondents, 'Bạn muốn chọn cổ phiếu...' (tiêu đề khớp theo tiền tố).")
    survey = is_survey_layout(colmap)
    if survey:
        table_rows = expand_survey_rows(table_rows, colmap)      # 1 dòng nguồn -> N dòng import (mỗi mã một pick)
    new_opts = ImportOptions.from_dict({"date_format": date_format, "member_map": member_map or {},
                                        "create_members_by_name": create_members_by_name})
    with tx(conn):
        imp = one(conn, "SELECT * FROM imports WHERE competition_id = ? AND file_hash = ?", (competition_id, file_hash))
        created = imp is None
        if created:
            import_id = new_id("IMP-")
            conn.execute("INSERT INTO imports(id, competition_id, filename, file_hash, file_size, raw_blob, status, options_json, summary_json, imported_by, imported_at) "
                         "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                         (import_id, competition_id, fname, file_hash, len(data), data, "PREVIEW", "{}", "{}", actor, utc_now()))
            for row_no, raw in table_rows:
                conn.execute("INSERT INTO import_rows(id, import_id, row_no, raw_json, row_hash, row_status) VALUES(?,?,?,?,?,?)",
                             (new_id("ROW-"), import_id, row_no, dumps(raw), sha256_hex(canonical_json(raw)), "ERROR"))
            record(conn, actor, "import", import_id, "PREVIEW", None, {"filename": fname, "file_hash": file_hash, "rows": len(table_rows)}, "Nạp file để preview")
            imp = one(conn, "SELECT * FROM imports WHERE id = ?", (import_id,))
        import_id = imp["id"]
        opts = ImportOptions.from_dict(loads(imp["options_json"], {})).merged(new_opts)
        pending = all_rows(conn, "SELECT * FROM import_rows WHERE import_id = ? ORDER BY row_no", (import_id,))
        if imp["status"] == "REJECTED":
            raise StoreError(f"Import {import_id} đã bị reject.")
        evaluated = evaluate_rows(conn, comp, import_id, pending, colmap, opts)
        for ev in evaluated:
            if ev["frozen"]:
                continue
            conn.execute("UPDATE import_rows SET normalized_json = ?, validation_json = ?, row_status = ? WHERE id = ?",
                         (dumps(ev["normalized"]), dumps(ev["issues"]), ev["row_status"], ev["id"]))
        summary = _summary(conn, import_id)
        summary.update({"ignored_columns": ignored, "mapped_columns": colmap, "blank_rows": meta.get("blank_rows", 0)})
        if survey:
            summary["layout"] = "survey"
        conn.execute("UPDATE imports SET options_json = ?, summary_json = ? WHERE id = ?", (dumps(opts.as_dict()), dumps(summary), import_id))
        if not created and new_opts.as_dict() != ImportOptions().as_dict():
            record(conn, actor, "import", import_id, "REVALIDATE", None, opts.as_dict(), "Đánh giá lại với tùy chọn mới")
    result = get_import(conn, import_id)
    result["created"] = created
    return result


def get_import(conn: sqlite3.Connection, import_id: str, include_rows: bool = True) -> dict:
    imp = one(conn, "SELECT * FROM imports WHERE id = ?", (import_id,))
    if imp is None:
        raise StoreError(f"Không có import '{import_id}'.")
    res = {"import_id": imp["id"], "competition_id": imp["competition_id"], "filename": imp["filename"], "file_hash": imp["file_hash"],
           "status": imp["status"], "options": loads(imp["options_json"], {}), "summary": _summary(conn, imp["id"])}
    res["summary"].update({k: v for k, v in loads(imp["summary_json"], {}).items() if k in ("ignored_columns", "mapped_columns", "blank_rows", "layout")})
    res["summary"].update(import_stats(conn, imp["id"]))
    if include_rows:
        res["rows"] = [{"row_no": r["row_no"], "row_status": r["row_status"], "decision": r["decision"], "pick_id": r["pick_id"],
                        "raw": loads(r["raw_json"], {}), "normalized": loads(r["normalized_json"], {}), "issues": loads(r["validation_json"], [])}
                       for r in all_rows(conn, "SELECT * FROM import_rows WHERE import_id = ? ORDER BY row_no", (imp["id"],))]
    return res


def decide_row(conn: sqlite3.Connection, import_id: str, row_no: int, decision: str, reason: str, actor: str = "cli") -> None:
    """Admin approve/reject dòng NEEDS_REVIEW (có lý do + audit). Dòng ERROR không approve được (phải sửa nguồn)."""
    if decision not in ("APPROVED", "REJECTED"):
        raise StoreError("Quyết định chỉ là APPROVED hoặc REJECTED.")
    reason = require_reason(reason, "quyết định review dòng import")
    with tx(conn):
        row = one(conn, "SELECT * FROM import_rows WHERE import_id = ? AND row_no = ?", (import_id, row_no))
        if row is None:
            raise StoreError(f"Import {import_id} không có dòng {row_no}.")
        if row["pick_id"]:
            raise StoreError(f"Dòng {row_no} đã commit.")
        if decision == "APPROVED" and row["row_status"] != "NEEDS_REVIEW":
            raise StoreError(f"Dòng {row_no} ở trạng thái {row['row_status']}: chỉ dòng NEEDS_REVIEW mới approve được.")
        conn.execute("UPDATE import_rows SET decision = ?, decision_reason = ? WHERE id = ?", (decision, reason, row["id"]))
        record(conn, actor, "import_row", row["id"], decision, {"decision": row["decision"]}, {"decision": decision, "row_no": row_no}, reason)


def commit_import(conn: sqlite3.Connection, import_id: str, *, allow_partial: bool = False, actor: str = "cli",
                  date_format: Optional[str] = None, member_map: Optional[dict] = None,
                  create_members_by_name: bool = False) -> dict:
    """Ghi pick vào DB. Mặc định chặt: còn dòng lỗi / chưa review thì không commit. Idempotent."""
    imp = one(conn, "SELECT * FROM imports WHERE id = ?", (import_id,))
    if imp is None:
        raise StoreError(f"Không có import '{import_id}'.")
    comp = get_competition(conn, imp["competition_id"])
    if imp["status"] == "REJECTED":
        raise StoreError(f"Import {import_id} đã bị reject.")
    has_opts = date_format or member_map or create_members_by_name
    if has_opts or imp["status"] == "PREVIEW" or _summary(conn, import_id)["total"] > _summary(conn, import_id)["committed"]:
        # đánh giá lại với dữ liệu hiện tại (alias/pick mới có thể làm đổi kết quả)
        preview_import(conn, imp["competition_id"], bytes(imp["raw_blob"]), filename=imp["filename"], date_format=date_format,
                       member_map=member_map, create_members_by_name=create_members_by_name, actor=actor)
    summary = _summary(conn, import_id)
    rows = all_rows(conn, "SELECT * FROM import_rows WHERE import_id = ? ORDER BY row_no", (import_id,))
    todo = [r for r in rows if r["pick_id"] is None and (r["row_status"] == "OK" or (r["row_status"] == "NEEDS_REVIEW" and r["decision"] == "APPROVED"))]
    blockers = [r for r in rows if r["pick_id"] is None and (r["row_status"] == "ERROR" or (r["row_status"] == "NEEDS_REVIEW" and not r["decision"]))]
    if todo and comp["status"] == "FINALIZED":
        raise StoreError("Cuộc thi đã FINALIZED: không import thêm.")
    if blockers and not allow_partial:
        raise StoreError(f"Import còn {sum(1 for r in blockers if r['row_status'] == 'ERROR')} dòng lỗi và "
                         f"{sum(1 for r in blockers if r['row_status'] == 'NEEDS_REVIEW')} dòng chờ review: xử lý hoặc dùng --allow-partial.")
    created_ids: list[str] = []
    with tx(conn):
        for r in todo:
            norm = loads(r["normalized_json"], {})
            member_id = norm["member_id"]
            if one(conn, "SELECT 1 FROM members WHERE id = ?", (member_id,)) is None:
                now = utc_now()
                conn.execute("INSERT INTO members(id, external_id, display_name, active, created_at, updated_at) VALUES(?,?,?,?,?,?)",
                             (member_id, member_id, norm["member_name"] or member_id, 1, now, now))
                record(conn, actor, "member", member_id, "CREATE", None, {"display_name": norm["member_name"]}, f"Tạo từ import {import_id}")
            if norm.get("alias_from_name") and norm.get("source_name"):
                key = norm_name(norm["source_name"])
                if one(conn, "SELECT 1 FROM member_aliases WHERE alias_norm = ?", (key,)) is None:
                    conn.execute("INSERT INTO member_aliases(id, alias_norm, member_id, created_by, created_at) VALUES(?,?,?,?,?)",
                                 (new_id("ALS-"), key, member_id, actor, utc_now()))
                    record(conn, actor, "member", member_id, "MAP_ALIAS", None, {"alias": norm["source_name"]}, f"Ánh xạ tên khi commit import {import_id}")
            sec = ensure_security(conn, norm["ticker"], norm.get("exchange"))
            pid = pick_id_for(imp["competition_id"], norm["row_key"])
            now = utc_now()
            conn.execute(
                "INSERT INTO picks(id, competition_id, member_id, security_id, ticker, exchange, external_pick_id, row_key, submission_date, "
                "submission_timestamp, official_entry_price, entry_price_source, thesis, source_row_id, created_at, updated_at) "
                "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (pid, imp["competition_id"], member_id, sec, norm["ticker"], norm.get("exchange"), norm.get("external_pick_id"), norm["row_key"],
                 norm["submission_date"], norm.get("submission_timestamp"), norm.get("official_entry_price"), norm.get("entry_price_source") or "",
                 norm.get("thesis") or "", r["id"], now, now))
            conn.execute("UPDATE import_rows SET pick_id = ? WHERE id = ?", (pid, r["id"]))
            record(conn, actor, "pick", pid, "IMPORT_CREATE", None,
                   {k: norm.get(k) for k in ("member_id", "ticker", "exchange", "submission_date", "official_entry_price", "external_pick_id")},
                   f"Import {import_id} dòng {r['row_no']}" + (f" (review: {r['decision_reason']})" if r["decision"] == "APPROVED" else ""))
            created_ids.append(pid)
        remaining = [r for r in rows if r["pick_id"] is None and r["id"] not in {x["id"] for x in todo}]
        unresolved = [r for r in remaining if r["row_status"] == "ERROR" or (r["row_status"] == "NEEDS_REVIEW" and not r["decision"])]
        conn.execute("UPDATE imports SET status = 'COMMITTED', committed_at = ?, summary_json = ? WHERE id = ?",
                     (utc_now(), dumps({**loads(imp["summary_json"], {}), "partial": bool(unresolved)}), import_id))
        if created_ids or imp["status"] != "COMMITTED":
            record(conn, actor, "import", import_id, "COMMIT", None, {"picks_created": len(created_ids), "unresolved_rows": len(unresolved)},
                   "Commit import" + (" (một phần)" if unresolved else ""))
    res = get_import(conn, import_id, include_rows=False)
    res.update({"picks_created": len(created_ids), "pick_ids": created_ids, "unresolved_rows": len(unresolved),
                "already_committed": not created_ids and imp["status"] == "COMMITTED"})
    return res


def reject_import(conn: sqlite3.Connection, import_id: str, reason: str, actor: str = "cli") -> None:
    reason = require_reason(reason, "việc reject import")
    with tx(conn):
        imp = one(conn, "SELECT * FROM imports WHERE id = ?", (import_id,))
        if imp is None:
            raise StoreError(f"Không có import '{import_id}'.")
        if imp["status"] == "COMMITTED":
            raise StoreError("Import đã commit, không reject; sửa/rút pick bằng lệnh có audit.")
        conn.execute("UPDATE imports SET status = 'REJECTED' WHERE id = ?", (import_id,))
        record(conn, actor, "import", import_id, "REJECT", {"status": imp["status"]}, {"status": "REJECTED"}, reason)
