#!/usr/bin/env python3
"""Kiểm nhanh dữ liệu đấu thầu và trang preview (chỉ thư viện chuẩn; KHÔNG gắn vào CI).

1. data/procurement/manifest.json: schema major 1, mọi tệp nằm trong versions/{dataset_version}/,
   tồn tại, đúng bytes + sha256, mỗi tệp có schema_version major 1 và as_of = data_as_of.
2. Dau-thau/ + data/procurement/loader.js: không có số cứng theo mã (mã cổ phiếu hay số lớn viết tay),
   không chèn thẳng thuộc tính dữ liệu vào template HTML mà không qua esc()/hàm định dạng,
   loader giữ cache:'no-store' cho manifest và ?v= cho tệp.
3. Sub-tab "Trúng thầu" trên trang ngành (SECTOR_PAGES): trang nạp loader + Dau-thau/app/procurement.js/.css với ?v= đúng
   sha256[:12] của tệp hiện tại (cùng cách prepare_release.py), tệp khung trang gắn FSProcurementView.mount với khóa ngành có
   trong manifest; source-label.js mà trang nạp có ngoại lệ [data-fs-keep-links], trùng bản gốc scripts/sector_package/,
   và procurement.js gắn data-fs-keep-links cho khối của mình (link nguồn bấm được, ngoại lệ §59).

Chạy: python scripts/check_procurement_preview.py   → mã thoát 0 nếu đạt.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROC = ROOT / "data" / "procurement"
# Trang ngành có sub-tab "Trúng thầu": thư mục → (tệp khung dựng sub-tab, khóa ngành trong data/procurement).
SECTOR_PAGES = {"Xay-dung": ("app/xd-frame.js", "Xay-dung"), "Dien": ("app/power-picture.js", "Dien")}
PAGE_FILES = [ROOT / "Dau-thau" / "index.html", *sorted((ROOT / "Dau-thau" / "app").glob("*.js")), PROC / "loader.js"]

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def major(v) -> int | None:
    m = re.fullmatch(r"(\d+)\.\d+\.\d+", str(v or ""))
    return int(m.group(1)) if m else None


def check_manifest() -> set[str]:
    tickers: set[str] = set()
    mpath = PROC / "manifest.json"
    if not mpath.is_file():
        fail("thiếu data/procurement/manifest.json")
        return tickers
    m = json.loads(mpath.read_text(encoding="utf-8"))
    if major(m.get("schema_version")) != 1:
        fail(f"manifest schema_version {m.get('schema_version')!r} không phải major 1")
    ver = m.get("dataset_version") or ""
    prefix = f"versions/{ver}/"
    files = m.get("files") or {}
    if not files:
        fail("manifest.files rỗng")
    for key, f in sorted(files.items()):
        path = str(f.get("path", ""))
        if not path.startswith(prefix) or ".." in path:
            fail(f"{key}: path {path!r} không thuộc {prefix}")
            continue
        p = PROC / path
        if not p.is_file():
            fail(f"{key}: thiếu tệp {path}")
            continue
        raw = p.read_bytes()
        if f.get("bytes") is not None and len(raw) != f["bytes"]:
            fail(f"{key}: bytes {len(raw)} ≠ manifest {f['bytes']}")
        if hashlib.sha256(raw).hexdigest() != str(f.get("sha256", "")).lower():
            fail(f"{key}: sha256 không khớp manifest")
        try:
            j = json.loads(raw.decode("utf-8"))
        except ValueError as e:
            fail(f"{key}: JSON lỗi ({e})")
            continue
        if major(j.get("schema_version")) != 1:
            fail(f"{key}: schema_version {j.get('schema_version')!r}")
        if m.get("data_as_of") and j.get("as_of") and j["as_of"] != m["data_as_of"]:
            fail(f"{key}: as_of {j['as_of']} ≠ data_as_of {m['data_as_of']}")
        if key == "company_index":
            tickers |= {c.get("ticker") for c in j.get("companies", []) if c.get("ticker")}
    print(f"manifest: {ver} · {len(files)} tệp kiểm checksum")
    return tickers


# Mẫu cấm trong mã trang/loader.
RAW_PROP = re.compile(r"\$\{\s*[A-Za-z_]\w*(?:\.\w+|\[[^\]]+\])+\s*\}")      # ${r.package_name} không qua esc
BIG_NUM = re.compile(r"(?<![\w.#-])\d{1,3}(?:\.\d{3})+(?:,\d+)?(?![\w])|(?<![\w.#-])\d{5,}(?![\w])")  # 23.392,6 · 23392
ALLOWED_RAW = {"${i}"}


def check_page(tickers: set[str]) -> None:
    for p in PAGE_FILES:
        if not p.is_file():
            fail(f"thiếu {p.relative_to(ROOT)}")
            continue
        text = p.read_text(encoding="utf-8")
        rel = p.relative_to(ROOT).as_posix()
        code = re.sub(r"/\*.*?\*/", "", text, flags=re.S)           # bỏ chú thích khối
        code = re.sub(r"(?m)^\s*//.*$", "", code)
        for t in sorted(tickers):
            if re.search(rf"['\"`]{re.escape(t)}['\"`]", code):
                fail(f"{rel}: mã {t} viết cứng trong mã nguồn")
        for mt in RAW_PROP.finditer(code):
            # ${x.html}: HTML đã dựng sẵn bởi hàm của trang (bên trong đã esc), không phải chuỗi dữ liệu.
            if mt.group(0) not in ALLOWED_RAW and not re.fullmatch(r"\$\{\s*\w+\.html\s*\}", mt.group(0)):
                fail(f"{rel}: chèn thẳng {mt.group(0)} vào HTML, phải qua esc() hoặc hàm định dạng")
        for mt in BIG_NUM.finditer(code):
            line = code.count("\n", 0, mt.start()) + 1
            fail(f"{rel}:{line}: số viết cứng {mt.group(0)!r}")
    loader = (PROC / "loader.js").read_text(encoding="utf-8") if (PROC / "loader.js").is_file() else ""
    if "cache: 'no-store'" not in loader:
        fail("loader.js: manifest phải tải với cache:'no-store'")
    if "'?v=' + encodeURIComponent" not in loader:
        fail("loader.js: tệp phải tải kèm ?v={dataset_version}")
    if "SCHEMA_MAJOR = 1" not in loader:
        fail("loader.js: thiếu kiểm schema major 1")


def check_sector_pages() -> None:
    m = json.loads((PROC / "manifest.json").read_text(encoding="utf-8")) if (PROC / "manifest.json").is_file() else {}
    keys = set(m.get("files") or {})
    master = ROOT / "scripts" / "sector_package" / "source-label.js"
    view = ROOT / "Dau-thau" / "app" / "procurement.js"
    if "data-fs-keep-links" not in view.read_text(encoding="utf-8"):
        fail("Dau-thau/app/procurement.js: khối không gắn data-fs-keep-links (link nguồn sẽ bị source-label.js gỡ)")
    if "[data-fs-keep-links]" not in master.read_text(encoding="utf-8"):
        fail("scripts/sector_package/source-label.js: thiếu ngoại lệ [data-fs-keep-links]")
    for folder, (frame, sector) in SECTOR_PAGES.items():
        page = ROOT / folder / "index.html"
        html = page.read_text(encoding="utf-8")
        for ref in ("../data/procurement/loader.js", "../Dau-thau/app/procurement.js", "../Dau-thau/app/procurement.css", frame, "app/source-label.js"):
            mt = re.search(r'\b(?:src|href)="' + re.escape(ref) + r'(?:\?v=([0-9a-f]+))?"', html)
            if not mt:
                fail(f"{folder}/index.html: không nạp {ref}")
                continue
            want = hashlib.sha256((page.parent / ref).resolve().read_bytes()).hexdigest()[:12]
            if mt.group(1) != want:
                fail(f"{folder}/index.html: {ref}?v={mt.group(1)} lệch nội dung (cần ?v={want})")
        code = (page.parent / frame).read_text(encoding="utf-8")
        mt = re.search(r"FSProcurementView\.mount\([^,]+,\s*\{sector:\s*'([A-Za-z0-9_-]+)'", code)
        if not mt:
            fail(f"{folder}/{frame}: không gắn FSProcurementView.mount")
        elif f"sectors/{mt.group(1)}" not in keys or mt.group(1) != sector:
            fail(f"{folder}/{frame}: khóa ngành {mt.group(1)!r} không có trong manifest hoặc khác {sector!r}")
        if "'Trúng thầu'" not in code:
            fail(f"{folder}/{frame}: thiếu sub-tab 'Trúng thầu'")
        copy = page.parent / "app" / "source-label.js"
        if copy.read_bytes() != master.read_bytes():
            fail(f"{folder}/app/source-label.js khác bản gốc scripts/sector_package/source-label.js")
    print(f"trang ngành: {', '.join(SECTOR_PAGES)} · sub-tab Trúng thầu, ?v=, ngoại lệ link nguồn")


def main() -> int:
    tickers = check_manifest()
    check_page(tickers)
    check_sector_pages()
    if errors:
        print(f"FAIL ({len(errors)}):")
        for e in errors:
            print("  -", e)
        return 1
    print(f"OK: trang + loader không có số/mã viết cứng, không chèn chuỗi dữ liệu thô ({len(tickers)} mã đối chiếu)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
