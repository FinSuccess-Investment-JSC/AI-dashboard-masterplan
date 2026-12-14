#!/usr/bin/env python
"""Liet ke literal so bi XOA/THEM trong cac file da doi cua 1 thu muc nganh, so voi snapshot goc.

  python scripts/sector_presentation/numeric_diff.py Cang-bien [--root D:/.../wt-sector-present]
         [--snapshot D:/Github/Repo-phan-tich-nganh/wt-doc-dien] [--all] [--json out.json]

Bo qua: so co don vi CSS (px, %, em, rem, vh, vw, vmin, vmax, ch, s, ms, deg, fr, pt), mau hex, cache-buster ?v=,
noi dung <style>...</style> va thuoc tinh style="..." trong HTML, file .css; so thu tu muc dang "1.1"/"0.4"/"1.2.3"
va so nguyen 1-2 chu so dung truoc/ sau dau cham muc (dua vao nhom 'ordinal', chi hien voi --all).
Exit 1 neu co literal so (khong thuoc nhom bo qua) bi xoa -> QA phai doi chieu tay.
"""
import argparse, json, re, sys
from collections import Counter
from pathlib import Path

TEXT_EXT = {".html", ".htm", ".js", ".mjs", ".json", ".md", ".txt", ".csv", ".svg"}
CSS_UNIT = r"(?:px|em|rem|vh|vw|vmin|vmax|ch|ms|s|deg|fr|pt|dvh|svh|lh)\b"
NUM = re.compile(r"(?<![\w#.\-])-?\d+(?:[.,]\d+)*(?:e[+-]?\d+)?")
ORDINAL = re.compile(r"^\d{1,2}(?:\.\d{1,2}){1,2}$|^0\d$")


def strip_noise(text, ext):
    text = re.sub(r"\?v=[0-9a-zA-Z]+", "", text)
    text = re.sub(r"#[0-9a-fA-F]{3,8}\b", "", text)
    if ext in (".html", ".htm"):
        text = re.sub(r"<style\b.*?</style>", "", text, flags=re.S | re.I)
        text = re.sub(r"\sstyle\s*=\s*(\"[^\"]*\"|'[^']*')", "", text, flags=re.I)
    # rgba()/hsl() va cac bieu thuc CSS trong chuoi JS
    text = re.sub(r"\b(?:rgba?|hsla?|calc|clamp|minmax|repeat|translate[XYZ]?|scale|rotate|cubic-bezier)\([^)]*\)", "", text)
    return text


def tokens(path):
    ext = path.suffix.lower()
    if ext not in TEXT_EXT:
        return None
    try:
        t = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return None
    t = strip_noise(t, ext)
    sig, ordn = Counter(), Counter()
    for m in NUM.finditer(t):
        tail = t[m.end():m.end() + 5]
        if re.match(CSS_UNIT, tail):
            continue
        tok = m.group(0)
        # % trong ngu canh CSS (vd 'width:50%', 'translate(-50%') -> bo qua; % trong van ban/so lieu (12,6%) -> giu
        if tail.startswith("%") and re.fullmatch(r"-?\d+(?:\.\d+)?", tok) and re.search(r"[:(,]\s*-?$", t[max(0, m.start() - 3):m.start()]):
            continue
        (ordn if ORDINAL.match(tok) else sig)[tok] += 1
    return sig, ordn


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder")
    ap.add_argument("--root", default=str(Path(__file__).resolve().parents[2]))
    ap.add_argument("--snapshot", default="D:/Github/Repo-phan-tich-nganh/wt-doc-dien")
    ap.add_argument("--all", action="store_true", help="hien ca nhom ordinal va so them")
    ap.add_argument("--json", default="")
    a = ap.parse_args()
    folder = a.folder.strip("/")
    ra, rb = Path(a.root) / folder, Path(a.snapshot) / folder
    files = sorted({p.relative_to(ra).as_posix() for p in ra.rglob("*") if p.is_file()} |
                   {p.relative_to(rb).as_posix() for p in rb.rglob("*") if p.is_file()})
    report, rc = {}, 0
    for f in files:
        pa, pb = ra / f, rb / f
        if pa.exists() and pb.exists() and pa.read_bytes() == pb.read_bytes():
            continue
        if pa.suffix.lower() == ".css" or pb.suffix.lower() == ".css":
            print(f"{folder}/{f}: css (bo qua)")
            continue
        tb = tokens(pb) if pb.exists() else (Counter(), Counter())
        ta = tokens(pa) if pa.exists() else (Counter(), Counter())
        if tb is None or ta is None:
            print(f"{folder}/{f}: file nhi phan/khong doc duoc da doi -> kiem tay")
            rc = 1
            continue
        removed, added = tb[0] - ta[0], ta[0] - tb[0]
        o_removed, o_added = tb[1] - ta[1], ta[1] - tb[1]
        state = "added" if not pb.exists() else ("removed" if not pa.exists() else "changed")
        report[f] = {"state": state, "removed": dict(removed), "added": dict(added), "ordinal_removed": dict(o_removed), "ordinal_added": dict(o_added)}
        print(f"{folder}/{f} ({state}): so bi xoa={sum(removed.values())} them={sum(added.values())} | ordinal xoa={sum(o_removed.values())} them={sum(o_added.values())}")
        if removed:
            rc = 1
            print("    XOA:", ", ".join(f"{k}x{v}" if v > 1 else k for k, v in sorted(removed.items()))[:2000])
        if a.all and added:
            print("    THEM:", ", ".join(f"{k}x{v}" if v > 1 else k for k, v in sorted(added.items()))[:2000])
        if a.all and (o_removed or o_added):
            print("    ordinal xoa:", dict(o_removed), " them:", dict(o_added))
    if not report:
        print(f"{folder}: khong co file trinh bay nao doi so voi snapshot")
    if a.json:
        Path(a.json).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print("RESULT:", "CAN KIEM (co literal so bi xoa)" if rc else "PASS")
    sys.exit(rc)


if __name__ == "__main__":
    main()
