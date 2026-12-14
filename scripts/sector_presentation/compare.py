#!/usr/bin/env python
"""So sanh 2 snapshot cua capture.py (cung 1 trang, hoac 2 thu muc chua nhieu <Folder>.json).

  python scripts/sector_presentation/compare.py BEFORE.json AFTER.json [--json report.json] [--strict]
  python scripts/sector_presentation/compare.py baseline/before baseline/after            # so moi trang co o ca 2

Bao:
  chart_missing        instance truoc khong con (khoa khong con va khong anh xa duoc theo sha1 dataset)
  chart_remapped       khoa doi (vi tri/tieu de doi) nhung du lieu tim thay o instance khac -> chi thong tin
  chart_data_changed   cung khoa (hoac anh xa) nhung co trang thai du lieu truoc khong con o sau
  dataset_hash_missing sha1 dataset (khac rong) co o truoc, khong co o bat ky chart nao sau
  chart_hidden_now     truoc tung hien thi, sau khong bao gio hien thi
  axis_title_changed   tieu de truc (don vi) doi -> canh bao
  table_missing / table_changed / table_remapped
  route_missing (?sub=/#tab da quan sat), sub_missing (data-sub), href_missing, id_missing (canh bao)
  numbers_lost         token so trong text 2 tab muc tieu bi giam so lan xuat hien (significant / minor)
  new_errors           loi console/network moi
Exit 1 neu: chart_missing, chart_data_changed, dataset_hash_missing, table_missing, table_changed, route_missing,
sub_missing, numbers_lost(significant), chart_hidden_now. --strict them: id_missing, href_missing, numbers_lost(minor), new_errors.
"""
import argparse, json, re, sys
from collections import defaultdict
from pathlib import Path

MINOR_NUM = re.compile(r"^[-+]?\d{1,2}$|^\d{1,2}\.\d$|^\d\.\d\.\d$")


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def ds_set(rec):
    return {d["sha"] for s in rec["states"].values() for d in s.get("datasets", []) if d.get("n")}


def state_keys(rec):
    """Dau van tay du lieu cua moi trang thai, khong phu thuoc nhan hien/an dataset hay ten truc."""
    out = set()
    for s in rec["states"].values():
        if rec["kind"] == "chartjs":
            out.add((s.get("labels_sha"), tuple(sorted((d["label"], d["n"], d["nulls"], d["sha"]) for d in s.get("datasets", [])))))
        elif rec["kind"] in ("svg", "domviz"):
            out.add(s.get("text_sha"))
        else:
            out.add("canvas")
    return out


def compare_page(B, A):
    rep = defaultdict(list)
    cb, ca = B["charts"], A["charts"]
    # chi so sha dataset -> chart sau
    a_by_ds = defaultdict(set)
    for k, r in ca.items():
        for h in ds_set(r):
            a_by_ds[h].add(k)
    a_by_state = defaultdict(set)
    for k, r in ca.items():
        for sk in state_keys(r):
            a_by_state[(r["kind"], sk)].add(k)
    all_after_ds = set(a_by_ds)

    def title(r):
        return (r.get("titles") or [r.get("title", "")])[0][:90]

    used = set()

    def covers(r, t):
        if t["kind"] != r["kind"]:
            return False
        bds = ds_set(r)
        if bds:
            return bds <= ds_set(t)
        return state_keys(r) <= state_keys(t)

    for k, r in cb.items():
        n = ca.get(k)
        target = None
        if n is not None and covers(r, n):
            target = n
            used.add(k)
        else:
            # anh xa theo du lieu: chart sau chua toan bo sha dataset (hoac trang thai svg) cua chart truoc
            cands = None
            bds = ds_set(r)
            if bds:
                for h in bds:
                    cands = set(a_by_ds.get(h, set())) if cands is None else cands & a_by_ds.get(h, set())
            else:
                for sk in state_keys(r):
                    s_ = a_by_state.get((r["kind"], sk), set())
                    cands = set(s_) if cands is None else cands & s_
            cands = {c for c in (cands or set()) if ca[c]["kind"] == r["kind"]}
            if cands:
                pick = sorted(cands, key=lambda c: (c in used, c))[0]
                used.add(pick)
                target = ca[pick]
                rep["chart_remapped"].append(f"{k} -> {pick}")
            elif n is not None and n["kind"] == r["kind"]:
                used.add(k)
                gone = sorted({f"{d['label']!r} n={d['n']} nulls={d['nulls']}" for s_ in r["states"].values() for d in s_.get("datasets", [])
                               if d.get("n") and d["sha"] not in ds_set(n)})
                what = ("dataset khac: " + "; ".join(gone[:6])) if gone else "noi dung text SVG/DOM doi"
                rep["chart_data_changed"].append(f"{k} [{title(r)}] :: {what}")
                target = n
            else:
                rep["chart_missing"].append(f"{k} [{title(r)}]")
                continue
        lost = state_keys(r) - state_keys(target)
        if lost and covers(r, target):
            rep["chart_state_changed"].append(f"{k} [{title(r)}] :: {len(lost)} to hop labels/dataset khac (moi dataset van con)")
        if r.get("ever_visible") and not target.get("ever_visible"):
            rep["chart_hidden_now"].append(f"{k} [{title(r)}]")
        if r["kind"] == "chartjs":
            ax_b = {s.get("axes") for s in r["states"].values()}
            ax_a = {s.get("axes") for s in target["states"].values()}
            if ax_b - ax_a:
                rep["axis_title_changed"].append(f"{k} :: {sorted(x for x in ax_b - ax_a if x)[:3]}")
    # dataset toan trang
    b_ds = {}
    for k, r in cb.items():
        for s in r["states"].values():
            for d in s.get("datasets", []):
                if d.get("n"):
                    b_ds.setdefault(d["sha"], f"{k} :: {d['label']!r} n={d['n']}")
    for h, where in b_ds.items():
        if h not in all_after_ds:
            rep["dataset_hash_missing"].append(f"{h} {where}")
    rep["chart_added"] = [k for k in ca if k not in cb and k not in used]
    # bang
    tb, ta = B.get("tables", {}), A.get("tables", {})
    a_tsha = defaultdict(set)
    for k, r in ta.items():
        for h in r["states"]:
            a_tsha[h].add(k)
    for k, r in tb.items():
        hs = set(r["states"])
        if k in ta:
            if hs - set(ta[k]["states"]):
                # co the do vi tri doi: kiem tra sha co o bang khac khong
                miss = [h for h in hs - set(ta[k]["states"]) if not a_tsha.get(h)]
                if miss:
                    rep["table_changed"].append(f"{k} [{r.get('title','')[:80]}] :: {len(miss)} noi dung khong con")
            continue
        miss = [h for h in hs if not a_tsha.get(h)]
        if miss and len(miss) == len(hs):
            rep["table_missing"].append(f"{k} [{r.get('title','')[:80]}] rows={list(r['states'].values())[0]['rows']}")
        elif miss:
            rep["table_changed"].append(f"{k} [{r.get('title','')[:80]}] :: {len(miss)}/{len(hs)} trang thai noi dung khong con")
        else:
            rep["table_remapped"].append(f"{k} -> {sorted({x for h in hs for x in a_tsha[h]})[:3]}")
    # anchor / route
    ab, aa = B.get("anchors", {}), A.get("anchors", {})
    for f, name in (("routes", "route_missing"), ("subs", "sub_missing"), ("hrefs", "href_missing"), ("ids", "id_missing")):
        rep[name] = sorted(set(ab.get(f, [])) - set(aa.get(f, [])))
    # so trong text
    for tab, cnt in B.get("text_numbers", {}).items():
        after = A.get("text_numbers", {}).get(tab)
        if after is None:
            # tab muc tieu co the doi khoa: gop toan bo tab muc tieu sau
            after = {}
            for v in A.get("text_numbers", {}).values():
                for t, c in v.items():
                    after[t] = after.get(t, 0) + c
        for t, c in cnt.items():
            if after.get(t, 0) < c:
                bucket = "numbers_lost_minor" if MINOR_NUM.match(t) else "numbers_lost"
                rep[bucket].append(f"{tab} :: {t!r} {c} -> {after.get(t, 0)}")
    old = set(B.get("errors", []))
    norm = lambda e: re.sub(r"\?t=\d+", "?t=*", e)
    oldn = {norm(e) for e in old}
    rep["new_errors"] = [e for e in A.get("errors", []) if norm(e) not in oldn]
    if A.get("stats", {}).get("truncated") and not B.get("stats", {}).get("truncated"):
        rep["capture_truncated"].append("after bi cat theo --max-clicks")
    return rep


FAIL = ["chart_missing", "chart_data_changed", "dataset_hash_missing", "chart_hidden_now", "table_missing", "table_changed",
        "route_missing", "sub_missing", "numbers_lost", "capture_truncated"]
STRICT = ["id_missing", "href_missing", "numbers_lost_minor", "new_errors", "chart_state_changed", "axis_title_changed"]
ORDER = FAIL + STRICT + ["chart_remapped", "chart_added", "table_remapped"]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("before")
    ap.add_argument("after")
    ap.add_argument("--json", default="")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--limit", type=int, default=40, help="so dong toi da moi muc")
    a = ap.parse_args()
    pb, pa = Path(a.before), Path(a.after)
    pairs = []
    if pb.is_dir():
        for f in sorted(pb.glob("*.json")):
            g = pa / f.name
            if g.exists():
                pairs.append((f, g))
            else:
                print(f"!! {f.stem}: khong co after")
    else:
        pairs = [(pb, pa)]
    fail = False
    out = {}
    for f, g in pairs:
        B, A = load(f), load(g)
        rep = compare_page(B, A)
        out[B.get("page", f.stem)] = rep
        sb, sa = B.get("stats", {}), A.get("stats", {})
        print(f"=== {B.get('page', f.stem)}  BEFORE {B.get('commit','')[:9]} charts={sb.get('charts')} tables={sb.get('tables')} ds={sb.get('datasets_unique')}"
              f"  |  AFTER {A.get('commit','')[:9]} charts={sa.get('charts')} tables={sa.get('tables')} ds={sa.get('datasets_unique')}")
        bad = [k for k in FAIL if rep.get(k)] + ([k for k in STRICT if rep.get(k)] if a.strict else [])
        for k in ORDER:
            v = rep.get(k, [])
            if not v:
                continue
            tag = "FAIL" if k in bad else ("warn" if k in STRICT else "info")
            print(f"  [{tag}] {k}: {len(v)}")
            for x in v[:a.limit]:
                print("      -", x)
            if len(v) > a.limit:
                print(f"      ... +{len(v) - a.limit}")
        print("  RESULT:", "FAIL" if bad else "PASS")
        fail = fail or bool(bad)
    if a.json:
        Path(a.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
