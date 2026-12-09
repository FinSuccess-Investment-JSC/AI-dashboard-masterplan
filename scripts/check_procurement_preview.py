#!/usr/bin/env python3
"""Kiểm nhanh dữ liệu đấu thầu và trang preview (chỉ thư viện chuẩn; KHÔNG gắn vào CI).

1. data/procurement/manifest.json: schema major 1, mọi tệp nằm trong versions/{dataset_version}/,
   tồn tại, đúng bytes + sha256, mỗi tệp có schema_version major 1 và as_of = data_as_of.
2. Dau-thau/ + data/procurement/loader.js: không có số cứng theo mã (mã cổ phiếu hay số lớn viết tay),
   không chèn thẳng thuộc tính dữ liệu vào template HTML mà không qua esc()/hàm định dạng,
   loader giữ cache:'no-store' cho manifest và ?v= cho tệp.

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


def main() -> int:
    tickers = check_manifest()
    check_page(tickers)
    if errors:
        print(f"FAIL ({len(errors)}):")
        for e in errors:
            print("  -", e)
        return 1
    print(f"OK: trang + loader không có số/mã viết cứng, không chèn chuỗi dữ liệu thô ({len(tickers)} mã đối chiếu)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
