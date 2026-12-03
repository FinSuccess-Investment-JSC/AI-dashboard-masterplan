"""Fetch Vietnam-reported (reporter 704) monthly trade in hot-rolled flat steel
from the UN Comtrade public preview API (no key) and write tidy CSVs.

Usage:  python -I scripts/fetch_comtrade_vn_hrc.py <work_dir>
  <work_dir>/dl/raw/<flow>_<YYYYMM>.json   raw responses (resume cache)
  <work_dir>/dl/vn_imports_hrc_comtrade.csv  flow M, all partners
  <work_dir>/dl/vn_exports_hrc_comtrade.csv  flow X, all partners (World = 0)

Safe to rerun: periods already cached are skipped; 429/5xx are retried with
backoff; sleeps >= 2.5 s between calls. Numbers are copied as reported;
missing values stay empty (null). Nothing is interpolated.
"""
import csv, json, os, sys, time, urllib.error, urllib.request

BASE = "https://comtradeapi.un.org/public/v1/preview/C/M/HS"
DA_URL = "https://comtradeapi.un.org/public/v1/getDA/C/M/HS?reporterCode=704"
PARTNER_REF = "https://comtradeapi.un.org/files/v1/app/reference/partnerAreas.json"
CODES = ["720810", "720825", "720826", "720827", "720836", "720837", "720838",
         "720839", "720840", "720851", "720852", "720853", "720854", "720890",
         "721113", "721114", "721119", "722530", "722540"]
START = 201801
SLEEP = 2.5
UA = {"User-Agent": "Mozilla/5.0 (research script)"}


def get(url, tries=6):
    wait = 5
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # 403 "Quota Exceeded": the public preview has a call-volume quota
            # that refills after Retry-After seconds (~10-15 min) -> wait it out.
            if e.code == 403 and "quota" in str(e.reason).lower() and i < tries - 1:
                ra = int(e.headers.get("Retry-After") or 900)
                print(f"quota exceeded, sleeping {ra + 10}s", flush=True)
                time.sleep(min(ra + 10, 1800)); continue
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise


def fetch_chunk(flow, period, codes):
    url = f"{BASE}?reporterCode=704&period={period}&cmdCode={','.join(codes)}&flowCode={flow}"
    d = json.loads(get(url))
    time.sleep(SLEEP)
    if d.get("error"):
        raise RuntimeError(f"{flow} {period}: {d['error']}")
    rows = d.get("data") or []
    if len(rows) >= 500 and len(codes) > 1:  # possible truncation -> split
        h = len(codes) // 2
        return fetch_chunk(flow, period, codes[:h]) + fetch_chunk(flow, period, codes[h:])
    if len(rows) >= 500:
        raise RuntimeError(f"{flow} {period} {codes}: 500-row cap hit")
    return rows


def main(work):
    dl = os.path.join(work, "dl"); raw = os.path.join(dl, "raw")
    os.makedirs(raw, exist_ok=True)
    da = json.loads(get(DA_URL))["data"]
    with open(os.path.join(dl, "da_704.json"), "w", encoding="utf-8") as f:
        json.dump(da, f)
    periods = sorted(int(x["period"]) for x in da if int(x["period"]) >= START)
    print(f"Vietnam monthly periods available: {periods[0]}..{periods[-1]} ({len(periods)})")
    pref = os.path.join(dl, "partnerAreas.json")
    if not os.path.exists(pref):
        with open(pref, "wb") as f:
            f.write(get(PARTNER_REF))
    pnames = {int(p["id"]): p["text"] for p in json.load(open(pref, encoding="utf-8-sig"))["results"]}

    for flow in ("M", "X"):
        for p in periods:
            fp = os.path.join(raw, f"{flow}_{p}.json")
            if os.path.exists(fp):
                continue
            # split codes in two halves up front to stay well below the row cap
            rows = fetch_chunk(flow, p, CODES[:10]) + fetch_chunk(flow, p, CODES[10:])
            tmp = fp + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(rows, f)
            os.replace(tmp, fp)
            print(flow, p, len(rows), flush=True)

    cols = ["period", "hs6", "classification", "partner_code", "partner_name",
            "net_weight_kg", "value_usd", "qty_unit_code", "qty",
            "is_netwgt_estimated", "is_reported"]
    for flow, name in (("M", "vn_imports_hrc_comtrade.csv"), ("X", "vn_exports_hrc_comtrade.csv")):
        out = []
        for p in periods:
            rows = json.load(open(os.path.join(raw, f"{flow}_{p}.json"), encoding="utf-8"))
            for r in rows:
                # keep the total-over-customs/transport line only
                if r.get("customsCode") != "C00" or r.get("motCode") != 0 or r.get("partner2Code") != 0:
                    continue
                per = str(r["period"])
                out.append({
                    "period": f"{per[:4]}-{per[4:]}", "hs6": r["cmdCode"],
                    "classification": r.get("classificationCode"),
                    "partner_code": r["partnerCode"],
                    "partner_name": pnames.get(int(r["partnerCode"]), ""),
                    "net_weight_kg": r.get("netWgt"), "value_usd": r.get("primaryValue"),
                    "qty_unit_code": r.get("qtyUnitCode"), "qty": r.get("qty"),
                    "is_netwgt_estimated": r.get("isNetWgtEstimated"),
                    "is_reported": r.get("isReported"),
                })
        out.sort(key=lambda x: (x["period"], x["hs6"], x["partner_code"]))
        with open(os.path.join(dl, name), "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(out)
        print(f"wrote {name}: {len(out)} rows")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.getcwd())
