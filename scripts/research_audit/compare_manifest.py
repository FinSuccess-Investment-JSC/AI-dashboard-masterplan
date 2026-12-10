#!/usr/bin/env python
"""So sanh 2 manifest chart: python compare_manifest.py BEFORE.json AFTER.json [--json out.json]
Bao: chart mat/them, dataset mat, so diem giam, nhan x dau muon hon (rut lich su), loi moi.
Exit 1 neu co mat mat (chart mat, dataset mat, diem giam, x dau muon hon). Chart them / loi moi chi bao (loi moi -> exit 1 neu --strict-errors).
"""
import argparse, json, re, sys


def pkey(s):
    """Doi nhan thoi gian ve so de so sanh; None neu khong nhan ra."""
    if s is None: return None
    s = str(s).strip()
    m = re.match(r"^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?", s)
    if m: return int(m[1]) * 372 + int(m[2]) * 31 + int(m[3] or 0)
    m = re.match(r"^(\d{4})$", s)
    if m: return int(m[1]) * 372
    m = re.match(r"^Q([1-4])[/ \-']*(\d{2,4})$|^(\d{2,4})[/ \-]*Q([1-4])$|^([1-4])Q[/ ']*(\d{2,4})$", s, re.I)
    if m:
        q = m[1] or m[4] or m[5]; y = m[2] or m[3] or m[6]
        y = int(y); y = y + 2000 if y < 100 else y
        return y * 372 + (int(q) * 3 - 2) * 31
    m = re.match(r"^(?:T|M|Th)?(\d{1,2})[/\-](\d{4})$", s)
    if m: return int(m[2]) * 372 + int(m[1]) * 31
    m = re.match(r"^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$", s)
    if m: return int(m[3]) * 372 + int(m[2]) * 31 + int(m[1])
    return None


def load(p):
    return json.load(open(p, encoding="utf-8"))


def charts(doc):
    d = {}
    for pg, r in doc["pages"].items():
        for c in r["charts"]: d[c["key"]] = c
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("before"); ap.add_argument("after")
    ap.add_argument("--json", default="")
    ap.add_argument("--strict-errors", action="store_true")
    a = ap.parse_args()
    B, A = load(a.before), load(a.after)
    cb, ca = charts(B), charts(A)
    rep = {"chart_missing": [], "chart_added": [], "dataset_missing": [], "points_reduced": [], "x_first_later": [], "x_first_changed": [],
           "dataset_added": [], "points_increased": [], "page_missing": [], "new_errors": [], "controls_reduced": []}
    rep["page_missing"] = [p for p in B["pages"] if p not in A["pages"]]
    for k, c in cb.items():
        if c["key"].split("|")[0] and k not in ca:
            if k.split("|")[0] in [pm or "hub" for pm in rep["page_missing"]]: continue
            rep["chart_missing"].append(k); continue
        n = ca.get(k)
        if not n: continue
        bl = {}; [bl.setdefault(d["label"], []).append(d) for d in c["datasets"]]
        al = {}; [al.setdefault(d["label"], []).append(d) for d in n["datasets"]]
        for lab, ds in bl.items():
            if lab not in al: rep["dataset_missing"].append(f"{k} :: {lab!r}"); continue
            for i, d in enumerate(ds):
                if i >= len(al[lab]): rep["dataset_missing"].append(f"{k} :: {lab!r} (ban sao {i})"); continue
                nd = al[lab][i]
                if nd["points"] < d["points"]: rep["points_reduced"].append(f"{k} :: {lab!r} {d['points']} -> {nd['points']}")
                elif nd["points"] > d["points"]: rep["points_increased"].append(f"{k} :: {lab!r} {d['points']} -> {nd['points']}")
        for lab in al:
            if lab not in bl: rep["dataset_added"].append(f"{k} :: {lab!r}")
        if c["kind"] == "svg" and (n.get("paths", 0) + n.get("rects", 0)) < (c.get("paths", 0) + c.get("rects", 0)):
            rep["points_reduced"].append(f"{k} :: svg path+rect {c.get('paths',0)+c.get('rects',0)} -> {n.get('paths',0)+n.get('rects',0)}")
        if c.get("x_first") != n.get("x_first"):
            pb, pa = pkey(c.get("x_first")), pkey(n.get("x_first"))
            msg = f"{k} :: {c.get('x_first')} -> {n.get('x_first')}"
            (rep["x_first_later"] if pb is not None and pa is not None and pa > pb else rep["x_first_changed"]).append(msg)
        cc, nc = c.get("controls") or {}, n.get("controls") or {}
        for f in ("selects", "inputs", "buttons", "tables", "table_rows"):
            if nc.get(f, 0) < cc.get(f, 0): rep["controls_reduced"].append(f"{k} :: {f} {cc.get(f)} -> {nc.get(f)}")
    rep["chart_added"] = [k for k in ca if k not in cb]
    for p, r in A["pages"].items():
        old = set(B["pages"].get(p, {}).get("errors", []))
        for e in r["errors"]:
            if e not in old: rep["new_errors"].append(f"{p} :: {e}")
    print(f"BEFORE {B['commit'][:9]} charts={B['totals']['charts']}  AFTER {A['commit'][:9]} charts={A['totals']['charts']}")
    for k, v in rep.items():
        print(f"{k}: {len(v)}")
        for x in v[:60]: print("   -", x)
        if len(v) > 60: print(f"   ... +{len(v)-60}")
    if a.json: json.dump(rep, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    loss = rep["chart_missing"] or rep["dataset_missing"] or rep["points_reduced"] or rep["x_first_later"] or rep["page_missing"] or rep["controls_reduced"]
    sys.exit(1 if loss or (a.strict_errors and rep["new_errors"]) else 0)


if __name__ == "__main__":
    main()
