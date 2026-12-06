"""Backfill/incremental monthly imports of whitefish HS6 (catfish, tilapia, cod, haddock, hake, pollock) by
importer-reported flow from the UN Comtrade public preview API (no key).

Usage:  python -I scripts/fetch_comtrade_whitefish.py [--reporters 842,156] [--from 2015-01] [--to 2026-09] [--recheck-months 3]

Output: data/raw/comtrade-whitefish/<reporter>.jsonl  one line per (reporter, period):
        {"period":"202401","fetched":"2026-12-05","rows":[[cmd,partner,netWgt,qty,qtyUnit,cif,fob,primary],...]}
- 1 call = 1 reporter x 1 month x 8 HS6 x partners {World, Vietnam, China}; a period with no World row = not published.
- Safe to rerun: periods already stored are skipped (except the last --recheck-months months with data, which are
  refetched because Comtrade revises). Numbers are copied as reported; nothing is interpolated.
- Importer-reported = CIF/customs value: never merged with Vietnam FOB series.
"""
import argparse, datetime, json, os, sys, time, urllib.error, urllib.request

BASE = "https://comtradeapi.un.org/public/v1/preview/C/M/HS"
CMDS = "030462,030461,030471,030472,030474,030475,030324,030323"
PARTNERS = "0,704,156"
UA = {"User-Agent": "Mozilla/5.0 (research script)"}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "raw", "comtrade-whitefish")
SLEEP = 3.0
# Phase 1 reporters (Comtrade M49): US, China, Hong Kong, Brazil, Mexico, UK, EU (extra-EU aggregate)
# Phase 2: Latin America (Colombia, Chile, Peru), ASEAN (Thailand, Philippines, Malaysia, Singapore, Indonesia),
#          EU member states (Netherlands, Germany, Spain, Poland, Belgium, Italy, France; only partner Vietnam/China used)
DEFAULT_REPORTERS = [842, 156, 344, 76, 484, 826, 97,
                     170, 152, 604, 764, 608, 458, 702, 360,
                     528, 276, 724, 616, 56, 380, 251]


def get(url, tries=8):
    wait = 8
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 403 and i < tries - 1:
                ra = int(e.headers.get("Retry-After") or 900)
                print(f"quota, sleep {ra + 10}s", flush=True); time.sleep(min(ra + 10, 1800)); continue
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(wait); wait = min(wait * 2, 300); continue
            raise
        except Exception:
            if i == tries - 1: raise
            time.sleep(wait); wait = min(wait * 2, 300)


def months(a, b):
    y, m = int(a[:4]), int(a[5:7]); ey, em = int(b[:4]), int(b[5:7])
    while (y, m) <= (ey, em):
        yield f"{y}{m:02d}"
        m += 1
        if m == 13: y, m = y + 1, 1


def load(path):
    d = {}
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            if line.strip():
                o = json.loads(line); d[o["period"]] = o
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--reporters", default=",".join(map(str, DEFAULT_REPORTERS)))
    ap.add_argument("--from", dest="a", default="2015-01")
    ap.add_argument("--to", dest="b", default=None)
    ap.add_argument("--recheck-months", type=int, default=3)
    ap.add_argument("--desc", action="store_true", help="newest month first")
    a = ap.parse_args()
    b = a.b or (datetime.date.today().replace(day=1) - datetime.timedelta(days=1)).strftime("%Y-%m")
    os.makedirs(OUT, exist_ok=True)
    today = datetime.date.today().isoformat()
    for rep in [int(x) for x in a.reporters.split(",")]:
        path = os.path.join(OUT, f"{rep}.jsonl"); have = load(path)
        pub = sorted(p for p, o in have.items() if o["rows"])
        recheck = set(pub[-a.recheck_months:]) if a.recheck_months else set()
        todo = [p for p in months(a.a, b) if p not in have or p in recheck]
        if a.desc: todo.reverse()
        print(f"reporter {rep}: {len(todo)} periods to fetch", flush=True)
        misses = 0
        for p in todo:
            url = f"{BASE}?reporterCode={rep}&period={p}&cmdCode={CMDS}&flowCode=M&partnerCode={PARTNERS}"
            d = get(url)
            rows = [[r["cmdCode"], r["partnerCode"], r.get("netWgt"), r.get("qty"), r.get("qtyUnitCode"),
                     r.get("cifvalue"), r.get("fobvalue"), r.get("primaryValue")] for r in d.get("data", [])]
            have[p] = {"period": p, "fetched": today, "rows": rows}
            with open(path, "w", encoding="utf-8") as f:
                for k in sorted(have): f.write(json.dumps(have[k], separators=(",", ":")) + "\n")
            print(f"  {rep} {p}: {len(rows)} rows", flush=True)
            time.sleep(SLEEP)


if __name__ == "__main__":
    main()
