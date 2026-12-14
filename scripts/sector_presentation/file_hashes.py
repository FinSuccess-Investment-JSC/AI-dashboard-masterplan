#!/usr/bin/env python
"""sha256 cac file tracked (+ file moi chua track) trong 16 thu muc nganh + Dien/ + data/ + scripts/ (tru
scripts/sector_presentation/) + assets/.

  Ghi:    python scripts/sector_presentation/file_hashes.py --root <repo> --out FILE_HASHES.json
  Kiem:   python scripts/sector_presentation/file_hashes.py --root <repo> --check sector-presentation-audit/baseline/FILE_HASHES_BEFORE.json
          [--owned Cang-bien,Sua]   (thu muc agent duoc sua; file khac trong 16 nganh doi -> bao "ngoai pham vi")

--check bao file doi/them/xoa theo nhom:
  PROTECTED (exit 1): Dien/, data/, scripts/ (tru sector_presentation), .gitlab-ci.yml, Bank/, Bao-hiem/, Chung-khoan/,
                      va file du lieu trong thu muc nganh (*.json/*.csv/*.xlsx/*.parquet, *data*.js, *-data.js).
  OUT_OF_SCOPE (exit 1 khi co --owned): thu muc nganh khong nam trong --owned.
  SHARED (canh bao): assets/.
  SECTOR (thong tin): file trinh bay trong thu muc nganh duoc so huu.
"""
import argparse, hashlib, json, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

SECTORS = ["Cang-bien", "Van-tai-bien", "Hang-khong", "Nong-nghiep", "Cao-su", "Det-may", "Ca-tra", "Tom", "Phan-bon",
           "Xut-clo", "Sugar", "Sua", "Bia", "Chan-nuoi", "Duoc", "Vien-thong"]
SCOPE = SECTORS + ["Dien", "data", "scripts", "assets"]
EXTRA_PROTECTED = ["Bank", "Bao-hiem", "Chung-khoan", ".gitlab-ci.yml"]
DATA_FILE = re.compile(r"\.(json|csv|tsv|xlsx|xls|parquet)$|(^|/)[^/]*data[^/]*\.js$|-data\.js$", re.I)


def git(root, *args):
    return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, encoding="utf-8").stdout


def file_list(root):
    paths = SCOPE + EXTRA_PROTECTED
    tracked = git(root, "ls-files", "-z", "--", *paths).split("\0")
    untracked = git(root, "ls-files", "-z", "--others", "--exclude-standard", "--", *paths).split("\0")
    out = set()
    for f in tracked + untracked:
        if not f or f.startswith("scripts/sector_presentation/"):
            continue
        out.add(f)
    return sorted(out)


def hash_files(root):
    res = {}
    for f in file_list(root):
        p = Path(root) / f
        if p.is_file():
            res[f] = hashlib.sha256(p.read_bytes()).hexdigest()
        else:
            res[f] = None  # tracked nhung da xoa khoi working tree
    return res


def classify(f, owned):
    top = f.split("/")[0]
    if top in ("Dien", "data", "scripts") or top in EXTRA_PROTECTED:
        return "PROTECTED"
    if top in SECTORS:
        if DATA_FILE.search(f):
            return "PROTECTED"
        if owned and top not in owned:
            return "OUT_OF_SCOPE"
        return "SECTOR"
    if top == "assets":
        return "SHARED"
    return "OTHER"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", required=True)
    ap.add_argument("--out", default="")
    ap.add_argument("--check", default="", help="file hash TRUOC de so")
    ap.add_argument("--owned", default="", help="danh sach thu muc nganh duoc sua, phan cach dau phay")
    a = ap.parse_args()
    root = Path(a.root).resolve()
    cur = hash_files(root)
    if a.out:
        doc = {"root": str(root), "commit": git(root, "rev-parse", "HEAD").strip(),
               "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "count": len(cur), "files": cur}
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{len(cur)} file -> {a.out}")
    if not a.check:
        return
    before = json.loads(Path(a.check).read_text(encoding="utf-8"))["files"]
    owned = {x.strip().strip("/") for x in a.owned.split(",") if x.strip()}
    groups = {}
    for f in sorted(set(before) | set(cur)):
        b, c = before.get(f), cur.get(f)
        if b == c:
            continue
        kind = "added" if f not in before else ("removed" if f not in cur or c is None else "changed")
        groups.setdefault(classify(f, owned), []).append(f"{kind:8s} {f}")
    rc = 0
    for g in ("PROTECTED", "OUT_OF_SCOPE", "SHARED", "SECTOR", "OTHER"):
        v = groups.get(g, [])
        if not v:
            continue
        print(f"[{g}] {len(v)}")
        for x in v:
            print("   ", x)
        if g == "PROTECTED" or (g == "OUT_OF_SCOPE" and owned):
            rc = 1
    print("RESULT:", "FAIL" if rc else "PASS", "(khong co file du lieu/bao ve bi doi)" if not rc else "")
    sys.exit(rc)


if __name__ == "__main__":
    main()
