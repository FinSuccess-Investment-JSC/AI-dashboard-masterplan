"""Fetch GACC (China Customs) English monthly bulletin tables (13) Major Export
Commodities and (14) Major Import Commodities in Quantity and Value, and extract
steel-chain rows. Static HTML on english.customs.gov.cn (no login/captcha).
The Chinese site www.customs.gov.cn / stats.customs.gov.cn returns an anti-bot
JS challenge (HTTP 412) and is NOT used.

Usage: python -I gacc_commodity.py <out.csv> [year ...]   (default: current page)
  year pages: monthly.html (current year), monthlyYYYY.html (2018..last year)
Output columns: date,value,unit,value_usd_k,ytd_qty,ytd_value_usd_k,qty_yoy_pct_ytd,
                value_yoy_pct_ytd,flow,commodity,source_url
  value = month quantity (unit column, normally 10000T); value_usd_k = month value in US$1,000.
Politeness: 1.5 s between requests.
"""
import csv, html, os, re, sys, time, urllib.request

BASE = "http://english.customs.gov.cn/statics/report/"
UA = "Mozilla/5.0 (compatible; finsuccess-sector-dashboard/1.0)"
KEEP = re.compile(r"(?i)steel|iron ore|coal|coke|ferro|scrap|pig iron|unwrought|ores")
MONTHS = {m: i for i, m in enumerate(
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], 1)}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        if r.status != 200:
            raise RuntimeError(f"{url}: HTTP {r.status}")
        return r.read().decode("utf-8", "replace")


def cells(row_html):
    return [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", c))).strip()
            for c in re.findall(r"(?is)<t[dh][^>]*>(.*?)</t[dh]>", row_html)]


def num(x):
    x = x.replace(",", "").strip()
    try:
        return float(x)
    except ValueError:
        return ""


def month_links(index_html):
    out = []
    for m in re.finditer(r"<td>（(13|14)）[^<]*</td>\s*<td>(.*?)</td>", index_html, re.S):
        flow = "export" if m.group(1) == "13" else "import"
        for url, mon in re.findall(r"href=([^\s>]+)>\s*([A-Za-z]{3})", m.group(2)):
            out.append((flow, MONTHS[mon], url))
    return out


def parse_table(page, flow, month, url, year_hint=None):
    title = re.search(r"Quantity and Value,\s*(?:\d+-)?(\d+)\.(\d{4})", page)
    year = int(title.group(2)) if title else year_hint  # 03/12/2026: vài trang 2019–2020 tiêu đề khác mẫu → lấy năm của trang chỉ mục
    if title and int(title.group(1)) != month:
        print(f"  warn: title month {title.group(1)} != link month {month} ({url})")
    rows = []
    for r in re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", page):
        c = cells(r)
        if len(c) >= 6 and KEEP.search(c[0]) and c[1] not in ("-", ""):
            if len(c) == 6:  # January layout: month qty, value, YoY qty %, YoY value % (month = YTD)
                c = c[:4] + c[2:4] + c[4:6]
            c += [""] * (8 - len(c))
            rows.append([f"{year}-{month:02d}", num(c[2]), c[1], num(c[3]), num(c[4]), num(c[5]),
                         num(c[6]), num(c[7]), flow, c[0], url])
    return rows


def main():
    out, *years = sys.argv[1:]
    pages = [BASE + ("monthly.html" if not y else f"monthly{y}.html") for y in (years or [None])]
    allrows = []
    for p, y in zip(pages, years or [None]):
        hint = int(y) if y else None
        links = month_links(get(p))
        print(f"{p}: {len(links)} month tables")
        for flow, month, url in links:
            time.sleep(1.5)
            allrows += parse_table(get(url), flow, month, url, hint)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["date", "value", "unit", "value_usd_k", "ytd_qty", "ytd_value_usd_k",
                    "qty_yoy_pct_ytd", "value_yoy_pct_ytd", "flow", "commodity", "source_url"])
        w.writerows(sorted(allrows, key=lambda r: (r[8], r[9], r[0])))
    ds = sorted({r[0] for r in allrows})
    print(f"{len(allrows)} rows, {ds[0] if ds else '-'}..{ds[-1] if ds else '-'} -> {out}")


if __name__ == "__main__":
    main()
