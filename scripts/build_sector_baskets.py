"""Danh sách mã theo nhóm ngành cho trang Sector Intelligence (bảng cuối trang).

Đầu vào: data/sector-intel/weekly-stocks.json, free-float.json, sector-intel.json.
Đầu ra: data/sector-intel/baskets.json và baskets.js (window.SI_BASKETS).
Mọi số lấy tại tuần hoàn chỉnh gần nhất; thiếu dữ liệu để null, không điền 0.
Điều kiện "đủ ĐK" dùng đúng hàm _stock_gate của build_sector_index_variants.py.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_sector_index_variants import _stock_gate, CFG, isnum  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data", "sector-intel")


def rnd(x, nd):
    return None if x is None else round(x, nd)


def last_num(a, i):
    for j in range(i, max(-1, i - 4), -1):
        if isnum(a[j]):
            return a[j]
    return None


def ret(adc, i, k):
    if i - k < 0 or not (isnum(adc[i]) and isnum(adc[i - k])) or adc[i - k] <= 0:
        return None
    return adc[i] / adc[i - k] - 1


def build():
    w = json.load(open(os.path.join(D, "weekly-stocks.json"), encoding="utf8"))
    ff = json.load(open(os.path.join(D, "free-float.json"), encoding="utf8"))
    si = json.load(open(os.path.join(D, "sector-intel.json"), encoding="utf8"))
    weeks = w["weeks"]
    lcw = si["last_complete_week"]
    li = [x["id"] if isinstance(x, dict) else x for x in weeks].index(lcw)
    meta = {s["key"]: s for s in si["sectors"]}
    fft = ff.get("tickers") or {}
    out = []
    for sec in w["sectors"]:
        rows = []
        for t in sec["tickers"]:
            st = w["stocks"].get(t)
            if not st:
                rows.append({"t": t, "missing": True})
                continue
            adc, val, days = st["adc"], st["val"], st["days"]
            v13 = [(val[j], days[j]) for j in range(max(0, li - 12), li + 1) if isnum(val[j]) and isnum(days[j]) and days[j] > 0]
            adtv = sum(a for a, _ in v13) / sum(b for _, b in v13) if v13 else None
            _, med, ok = _stock_gate(st, li, CFG)
            elig = bool(ok and med is not None and med >= CFG["adtv_threshold_bn"] * 1e9)
            mc = last_num(st["mcap"], li)
            rows.append({
                "t": t,
                "p": st.get("primary_sector") == sec["key"],
                "c": rnd(st["c"][li], 2) if isnum(st["c"][li]) else None,
                "r4": rnd(ret(adc, li, 4), 4), "r13": rnd(ret(adc, li, 13), 4), "r52": rnd(ret(adc, li, 52), 4),
                "mc": rnd(mc / 1e9, 0) if mc else None,
                "adtv": rnd(adtv / 1e9, 2) if adtv is not None else None,
                "ff": rnd((fft.get(t) or {}).get("ratio"), 3),
                "pe": rnd(last_num(st["pe"], li), 1), "pb": rnd(last_num(st["pb"], li), 2),
                "el": elig,
            })
            if st.get("primary_sector") != sec["key"]:
                rows[-1]["ps"] = st.get("primary_sector")
        rows.sort(key=lambda r: -(r.get("mc") or -1))
        m = meta.get(sec["key"], {})
        out.append({"key": sec["key"], "label": m.get("label") or sec.get("label"), "route_key": m.get("route_key") or sec.get("route_key"),
                    "color": m.get("color"), "n": len(rows), "n_el": sum(1 for r in rows if r.get("el")), "rows": rows})
    res = {"schema": 1, "week": lcw, "generated": si.get("generated"),
           "source": "Widata (giá, GTGD, vốn hóa, P/E, P/B); free-float: Vietcap IQ",
           "rule": "Đủ ĐK = median GTGD/phiên 13 tuần trước đó >= %.1f tỷ, đủ lịch sử, tỷ lệ phiên có giao dịch và tỷ lệ tuần giá đứng yên trong ngưỡng (giống chỉ số ngành)" % CFG["adtv_threshold_bn"],
           "sectors": out}
    return res


def main():
    res = build()
    s = json.dumps(res, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(D, "baskets.json"), "w", encoding="utf8", newline="\n").write(s)
    open(os.path.join(D, "baskets.js"), "w", encoding="utf8", newline="\n").write("window.SI_BASKETS=" + s + ";\n")
    print("baskets:", len(res["sectors"]), "ngành,", sum(x["n"] for x in res["sectors"]), "dòng, tuần", res["week"])


if __name__ == "__main__":
    main()
