"""Fetch a MacroDataHub table from its PUBLIC HTML page (robots-allowed) and
merge the embedded periods into a long-format CSV.

The page embeds only the most recent ~31 periods; the full history is served by
/api/internal/... which robots.txt disallows, so this script does NOT call it.
Running it on a schedule accumulates history in the CSV (existing rows kept,
same date+series overwritten by the newest page).

Usage: python -I mdh_page_table.py <slug-with-id> <out.csv> [--html saved.html]
  e.g. china-steel-output-inventory-cisa-2648 dl/mdh_cisa_tenday.csv
Output columns: date,value,series_id,series_name,unit,source_table
License shown on page (JSON-LD): CC BY 4.0 -> attribute "MacroDataHub; source: CISA".
"""
import csv, json, os, re, sys, urllib.request
from datetime import datetime

UA = "Mozilla/5.0 (compatible; finsuccess-sector-dashboard/1.0)"
PUSH = re.compile(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)')


def load_html(slug, saved=None):
    if saved:
        return open(saved, encoding="utf-8", errors="replace").read()
    req = urllib.request.Request(f"https://macrodatahub.com/data/{slug}", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "replace")


def rsc_text(html):
    return "".join(json.loads(c) for c in PUSH.findall(html))


def grab(s, key, start=0):
    i = s.find(f'"{key}":', start)
    if i < 0:
        raise KeyError(key)
    i = s.find("[", i)
    val, end = json.JSONDecoder().raw_decode(s, i)
    return val, end


def norm_date(h):
    for fmt, out in (("%d-%m-%Y", "%Y-%m-%d"), ("%m-%Y", "%Y-%m"), ("%Y", "%Y")):
        try:
            return datetime.strptime(h, fmt).strftime(out)
        except ValueError:
            pass
    return h  # e.g. quarter labels, kept verbatim


def main():
    args = sys.argv[1:]
    saved = None
    if "--html" in args:
        k = args.index("--html"); saved = args[k + 1]; del args[k:k + 2]
    slug, out = args
    s = rsc_text(load_html(slug, saved))
    header, end = grab(s, "tableHeader")
    rows, _ = grab(s, "row", end)
    m = re.search(r'"yaxisNavigation":\{[^{}]*"unit":"([^"]*)"', s)
    default_unit = m.group(1) if m else ""
    units = {int(i): u for i, u in re.findall(r'\{"id":(\d+),"name":"(?:[^"\\]|\\.)*","unit":"([^"]*)"\}', s)}
    new = {}
    for r in rows:
        vals = r.get("v")
        if not vals:
            continue
        unit = r.get("unit") or units.get(r["id"]) or default_unit
        for h, v in zip(header, vals):
            if v is None:
                continue
            d = norm_date(h)
            new[(d, str(r["id"]))] = [d, v, r["id"], r["name"], unit, slug]
    merged = {}
    if os.path.exists(out):
        with open(out, encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                merged[(row["date"], row["series_id"])] = [row[c] for c in
                    ("date", "value", "series_id", "series_name", "unit", "source_table")]
    merged.update(new)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["date", "value", "series_id", "series_name", "unit", "source_table"])
        for k in sorted(merged, key=lambda k: (int(k[1]), k[0])):
            w.writerow(merged[k])
    dates = sorted({k[0] for k in new})
    print(f"{slug}: {len(header)} periods on page, {len({k[1] for k in new})} series, "
          f"page range {dates[0]}..{dates[-1]}, CSV now {len(merged)} rows -> {out}")


if __name__ == "__main__":
    main()
