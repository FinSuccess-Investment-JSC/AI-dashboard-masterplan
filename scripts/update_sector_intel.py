#!/usr/bin/env python3
"""Cập nhật Sector Intelligence sau phiên: weekly (gia tăng) -> valuation_extra (nếu có) -> engine -> test
-> Sector Strength (index-variants -> strength -> backtest -> insights -> test) -> sanity.
Sao lưu data/sector-intel trước khi chạy; nếu bất kỳ bước/sanity nào lỗi thì khôi phục bản tốt. Không git.
Dùng: python scripts/update_sector_intel.py [--no-fetch] [--skip-tests]
Mã thoát: 0 ok, 1 lỗi (đã khôi phục), 2 cấu hình.
"""
import argparse, datetime as dt, json, math, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SI = ROOT / "data" / "sector-intel"
PY = sys.executable
TZ_VN = dt.timezone(dt.timedelta(hours=7))


def run(args, label):
    print(f"\n== {label}: {' '.join(map(str, args))}", flush=True)
    r = subprocess.run([PY, "-X", "utf8", *map(str, args)], cwd=ROOT)
    if r.returncode:
        raise RuntimeError(f"{label} lỗi (mã {r.returncode})")


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def has_nan(o, path="", out=None):
    out = [] if out is None else out
    if isinstance(o, float) and (math.isnan(o) or math.isinf(o)):
        out.append(path)
    elif isinstance(o, dict):
        for k, v in o.items():
            has_nan(v, f"{path}/{k}", out)
    elif isinstance(o, list):
        for i, v in enumerate(o):
            has_nan(v, f"{path}[{i}]", out)
    return out


STRENGTH_STEPS = [
    ("scripts/build_sector_derived.py", "4b/9 derived (làm mượt, Z-score)"),
    ("scripts/build_sector_flowbreadth.py", "4c/9 dòng tiền & độ rộng"),
    ("scripts/build_sector_smoothing_backtest.py", "4d/9 backtest làm mượt"),
    ("scripts/build_sector_index_variants.py", "5/9 index variants"),
    ("scripts/build_sector_strength.py", "6/9 strength"),
    ("scripts/build_sector_strength_backtest.py", "7/9 strength backtest"),
    ("scripts/build_sector_strength_insights.py", "8/9 strength insights"),
    ("scripts/build_sector_baskets.py", "8b/9 danh sách mã theo ngành"),
]
STRENGTH_TESTS = [
    "tests/si-derived.test.py",
    "tests/si-derived-series.test.py",
    "tests/si-flowbreadth.test.py",
    "tests/si-smoothing-backtest.test.py",
    "tests/si-index-variants.test.py",
    "tests/si-strength.test.py",
    "tests/si-strength-backtest.test.py",
]
STRENGTH_OUT = ["index-variants.json", "index-variants.js", "strength.json", "strength.js", "strength-forward.json",
                "strength-backtest.json", "strength-backtest.js", "strength-insights.json", "strength-insights.js",
                "baskets.json", "baskets.js"]


def strength_sanity(last_ok):
    errs = []
    for f in STRENGTH_OUT:
        if not (SI / f).exists() or (SI / f).stat().st_size == 0:
            errs.append(f"thiếu/rỗng {f}")
    if errs:
        return errs
    lcw = last_ok[-1]["id"] if last_ok else None
    for f in ("index-variants.json", "strength.json", "strength-backtest.json", "strength-insights.json"):
        o = load(SI / f)
        wk = o.get("last_complete_week", o.get("week"))  # strength-insights.json ghi tuần ở khóa "week"
        if wk != lcw:
            errs.append(f"{f}: last_complete_week {wk} != {lcw}")
        bad = has_nan(o)
        if bad:
            errs.append(f"{f}: {len(bad)} giá trị NaN/Inf, vd {bad[:2]}")
    return errs


def sanity(old_weeks):
    errs = []
    wk, si = load(SI / "weekly-stocks.json"), load(SI / "sector-intel.json")
    weeks = wk["weeks"]
    if len(weeks) < 100:
        errs.append(f"weekly chỉ có {len(weeks)} tuần")
    if old_weeks and len(weeks) < old_weeks - 1:
        errs.append(f"số tuần giảm {old_weeks} -> {len(weeks)}")
    if si["weeks"] != [w["id"] for w in weeks]:
        errs.append("danh sách tuần engine khác weekly")
    last_ok = [w for w in weeks if w["complete"]]
    if not last_ok:
        errs.append("không có tuần hoàn chỉnh")
    else:
        age = (dt.datetime.now(TZ_VN).date() - dt.date.fromisoformat(last_ok[-1]["end"])).days
        if age > 14:
            errs.append(f"tuần hoàn chỉnh cuối {last_ok[-1]['id']} cũ {age} ngày")
        if si.get("last_complete_week") != last_ok[-1]["id"]:
            errs.append(f"last_complete_week {si.get('last_complete_week')} != {last_ok[-1]['id']}")
    for name, obj in (("weekly", wk), ("engine", si)):
        bad = has_nan(obj)
        if bad:
            errs.append(f"{name}: {len(bad)} giá trị NaN/Inf, vd {bad[:2]}")
    n = len(weeks)
    for t, s in wk["stocks"].items():
        if any(len(s[k]) != n for k in ("c", "val", "days")):
            errs.append(f"{t}: độ dài mảng khác số tuần"); break
    for k, v in si["series"].items():
        if isinstance(v, dict):
            for sk, arr in v.items():
                if isinstance(arr, list) and len(arr) != n:
                    errs.append(f"series.{k}.{sk}: độ dài {len(arr)} != {n}"); break
    if len(si["sectors"]) < 10:
        errs.append(f"chỉ {len(si['sectors'])} ngành")
    return errs, wk, si, last_ok


def write_data_quality(wk, si, last_ok):
    cov = load(SI / "coverage.json") if (SI / "coverage.json").exists() else {}
    weeks = wk["weeks"]
    tick = len(wk["stocks"])
    dq = {
        "schema": 1,
        "generated": dt.datetime.now(TZ_VN).isoformat(timespec="seconds"),
        "last_fetch_date": (cov.get("downloaded") or {}).get("last_fetch_date"),
        "latest_session": cov.get("latest_session"),
        "weeks_total": len(weeks),
        "weeks_complete": len(last_ok),
        "last_complete_week": last_ok[-1]["id"] if last_ok else None,
        "last_complete_week_end": last_ok[-1]["end"] if last_ok else None,
        "current_week": weeks[-1]["id"] if weeks and not weeks[-1]["complete"] else None,
        "tickers": tick,
        "sectors": len(si["sectors"]),
        "stale_tickers": cov.get("stale_tickers", []),
        "no_price_tickers": cov.get("no_price_tickers", []),
        "fetch_errors": cov.get("fetch_errors", {}),
        "checks": cov.get("checks", {}),
        "coverage_by_sector": {k: {"n_tickers": v.get("n_tickers"), "n_with_price": v.get("n_with_price"),
                                   "pct_val": v.get("pct_val")} for k, v in (cov.get("by_sector") or {}).items()},
        "engine_generated": si.get("generated"),
        "note": "Tuần hiện tại (complete=false) là tạm thời; mọi chỉ số xếp hạng dùng tuần hoàn chỉnh cuối.",
    }
    tmp = SI / "data-quality.json.tmp"
    tmp.write_text(json.dumps(dq, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(SI / "data-quality.json")
    return dq


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-fetch", action="store_true", help="không gọi API, chỉ dựng lại từ cache")
    ap.add_argument("--skip-tests", action="store_true")
    a = ap.parse_args()
    backup = Path(tempfile.mkdtemp(prefix="sector-intel-bak-"))
    shutil.copytree(SI, backup / "sector-intel")
    old_weeks = None
    try:
        old_weeks = len(load(SI / "weekly-stocks.json")["weeks"])
    except Exception:
        pass
    try:
        run(["scripts/build_sector_weekly.py", *(["--no-fetch"] if a.no_fetch else [])], "1/9 weekly")
        extra = ROOT / "scripts" / "build_sector_valuation_extra.py"
        if extra.exists():
            run([extra], "2/9 valuation extra")
        else:
            print("\n== 2/9 valuation extra: bỏ qua (chưa có script)")
        run(["scripts/build_sector_intel.py"], "3/9 engine")
        if not a.skip_tests:
            run(["tests/sector-intel.test.py"], "4/9 test")
        for script, label in STRENGTH_STEPS:
            run([script], label)
        if not a.skip_tests:
            for t in STRENGTH_TESTS:
                run([t], "9/9 test " + Path(t).name)
        errs, wk, si, last_ok = sanity(old_weeks)
        errs += strength_sanity(last_ok)
        if errs:
            raise RuntimeError("sanity thất bại:\n - " + "\n - ".join(errs))
        dq = write_data_quality(wk, si, last_ok)
        print(f"\nOK: {dq['weeks_total']} tuần, tuần hoàn chỉnh cuối {dq['last_complete_week']}, "
              f"{dq['tickers']} mã, {dq['sectors']} ngành, phiên mới nhất {dq['latest_session']}")
        print("Bản sao lưu:", backup)
        return 0
    except Exception as e:
        print(f"\nLỖI: {e}\nKhôi phục data/sector-intel từ bản sao lưu ({backup}).", file=sys.stderr)
        for f in (SI).iterdir():
            if f.is_file():
                f.unlink()
        for f in (backup / "sector-intel").iterdir():
            if f.is_file():
                shutil.copy2(f, SI / f.name)
        return 1


if __name__ == "__main__":
    sys.exit(main())
