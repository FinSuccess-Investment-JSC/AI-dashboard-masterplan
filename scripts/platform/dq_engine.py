#!/usr/bin/env python3
"""Data Quality Engine for the file-based research data repo.

Walks ``data/`` (JSON, JS ``window.X = {...};`` wrappers, CSV), recognises time
series through pluggable shape detectors, profiles every series (coverage,
gaps, nulls, duplicates, outliers, staleness), joins files to
``updates/registry.json`` and writes reports to ``data-platform/quality/``.

Read-only on existing data. Stdlib only.

Usage:  python scripts/platform/dq_engine.py [--root REPO] [--out DIR] [--today YYYY-MM-DD]
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import math
import os
import re
import statistics
import subprocess
import sys
from collections import Counter, defaultdict, namedtuple

# Today in Vietnam time (the engine must age staleness on every run; tests pass an explicit date).
TODAY_DEFAULT = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).date()
MIN_OBS = 3                       # series with fewer rows are ignored
STALE_DAYS = {"daily": 10, "weekly": 21, "monthly": 75, "quarterly": 150, "annual": 550}
NULL_TOKENS = {"", "-", "--", "—", "–", "nan", "null", "none", "n/a", "na", "n.a.", "n.a", "#n/a"}
INF_TOKENS = {"inf", "+inf", "-inf", "infinity", "+infinity", "-infinity"}
OUTLIER_Z = 6.0
MAX_MISSING_ROWS = 300            # per series in MISSING_PERIODS.csv
csv.field_size_limit(10 ** 9)

# --------------------------------------------------------------------------
# Period parsing
# --------------------------------------------------------------------------
Period = namedtuple("Period", "kind start end forecast")  # kind: date|week|month|quarter|year

_MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}


def _d(y, m, d):
    try:
        return dt.date(int(y), int(m), int(d))
    except (ValueError, OverflowError):
        return None


def _month_end(y, m):
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))


def _mk_month(y, m, fc=False):
    y, m = int(y), int(m)
    if not (1900 <= y <= 2200 and 1 <= m <= 12):
        return None
    return Period("month", dt.date(y, m, 1), _month_end(y, m), fc)


def _mk_quarter(y, q, fc=False):
    y, q = int(y), int(q)
    if not (1900 <= y <= 2200 and 1 <= q <= 4):
        return None
    return Period("quarter", dt.date(y, 3 * q - 2, 1), _month_end(y, 3 * q), fc)


def _mk_year(y, fc=False):
    y = int(y)
    if not (1900 <= y <= 2200):
        return None
    return Period("year", dt.date(y, 1, 1), dt.date(y, 12, 31), fc)


def _yy(y):
    y = int(y)
    return y + 2000 if y < 100 else y


_RX = [
    (re.compile(r"^(\d{4})-(\d{1,2})-(\d{1,2})$"), "ymd"),
    (re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$"), "dmy"),
    (re.compile(r"^(\d{4})/(\d{1,2})/(\d{1,2})$"), "ymd"),
    (re.compile(r"^(\d{4})[-/](\d{1,2})$"), "ym"),
    (re.compile(r"^(?:T|Th|M|Thang\s*)(\d{1,2})[/\-\s](\d{4})$", re.I), "my"),
    (re.compile(r"^(\d{1,2})/(\d{4})$"), "my"),
    (re.compile(r"^(\d{4})[-\s]?Q([1-4])\s*([EFef])?$", re.I), "yq"),
    (re.compile(r"^Q([1-4])[/\-\s']?(\d{2}|\d{4})\s*([EFef])?$", re.I), "qy"),
    (re.compile(r"^([1-4])Q[/\-\s']?(\d{2}|\d{4})\s*([EFef])?$", re.I), "qy"),
    (re.compile(r"^Qu[yý]\s*([1-4])[/\-\s](\d{4})$", re.I), "qy"),
    (re.compile(r"^(\d{4})[-\s]?W(\d{1,2})$", re.I), "yw"),
    (re.compile(r"^(?:FY)?(\d{4})\s*([EFef])?$", re.I), "y"),
    (re.compile(r"^([A-Za-z]{3,9})[\s\-/,']+(\d{2}|\d{4})$"), "mname"),
]

_LONG_MONTHS = ("january", "february", "march", "april", "june", "july", "august", "september",
                "october", "november", "december", "sept")


def parse_period(label, allow_int_year=True):
    """Parse a period label. Returns Period or None. Never guesses."""
    if label is None or isinstance(label, bool):
        return None
    if isinstance(label, (int, float)):
        if isinstance(label, float):
            if not label.is_integer():
                return None
            label = int(label)
        if allow_int_year and 1990 <= label <= 2100:
            return _mk_year(label)
        return None
    if not isinstance(label, str):
        return None
    s = label.strip()
    if not s or len(s) > 40:
        return None
    for rx, kind in _RX:
        m = rx.match(s)
        if not m:
            continue
        g = m.groups()
        if kind == "ymd":
            d = _d(g[0], g[1], g[2])
            return Period("date", d, d, False) if d and 1900 <= d.year <= 2200 else None
        if kind == "dmy":
            d = _d(g[2], g[1], g[0])
            return Period("date", d, d, False) if d and 1900 <= d.year <= 2200 else None
        if kind == "ym":
            return _mk_month(g[0], g[1])
        if kind == "my":
            return _mk_month(g[1], g[0])
        if kind == "yq":
            return _mk_quarter(g[0], g[1], bool(g[2]))
        if kind == "qy":
            return _mk_quarter(_yy(g[1]), g[0], len(g) > 2 and bool(g[2]))
        if kind == "yw":
            try:
                st = dt.date.fromisocalendar(int(g[0]), int(g[1]), 1)
            except ValueError:
                return None
            return Period("week", st, st + dt.timedelta(days=6), False)
        if kind == "y":
            return _mk_year(g[0], bool(g[1]))
        if kind == "mname":
            mo = _MONTHS.get(g[0][:3].lower())
            if mo and (len(g[0]) == 3 or g[0].lower() in _LONG_MONTHS):
                return _mk_month(_yy(g[1]), mo)
            return None
    return None


# --------------------------------------------------------------------------
# Value classification
# --------------------------------------------------------------------------
_NUM_RX = re.compile(r"^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?%?$")


def classify(v):
    """-> (kind, number). kind in null|num|numstr|naninf|nonnum"""
    if v is None:
        return "null", None
    if isinstance(v, bool):
        return "nonnum", None
    if isinstance(v, (int, float)):
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            return "naninf", None
        return "num", float(v)
    if isinstance(v, str):
        s = v.strip()
        low = s.lower()
        if low in NULL_TOKENS:
            return "null", None
        if low in INF_TOKENS:
            return "naninf", None
        if _NUM_RX.match(s):
            return "numstr", float(s.rstrip("%"))
        return "nonnum", None
    return "nonnum", None


def is_numeric_column(values, min_num=2, frac=0.8):
    kinds = [classify(v)[0] for v in values]
    nn = [k for k in kinds if k != "null"]
    if not nn:
        return False
    num = sum(1 for k in nn if k in ("num", "numstr", "naninf"))
    return num >= min_num and num / len(nn) >= frac


# --------------------------------------------------------------------------
# Frequency inference & period keys
# --------------------------------------------------------------------------
def key_of(p, freq):
    s = p.start
    if freq == "daily":
        return s.toordinal()
    if freq == "weekly":
        return (s.toordinal() - 1) // 7
    if freq == "monthly":
        return s.year * 12 + s.month - 1
    if freq == "quarterly":
        return s.year * 4 + (s.month - 1) // 3
    if freq == "annual":
        return s.year
    raise ValueError(freq)


def key_start(freq, k):
    if freq == "daily":
        return dt.date.fromordinal(k)
    if freq == "weekly":
        return dt.date.fromordinal(k * 7 + 1)
    if freq == "monthly":
        return dt.date(k // 12, k % 12 + 1, 1)
    if freq == "quarterly":
        return dt.date(k // 4, (k % 4) * 3 + 1, 1)
    return dt.date(k, 1, 1)


def key_end(freq, k):
    if freq == "daily":
        return dt.date.fromordinal(k)
    if freq == "weekly":
        return dt.date.fromordinal(k * 7 + 7)
    if freq == "monthly":
        return _month_end(k // 12, k % 12 + 1)
    if freq == "quarterly":
        return _month_end(k // 4, (k % 4) * 3 + 3)
    return dt.date(k, 12, 31)


def key_label(freq, k):
    s = key_start(freq, k)
    if freq == "daily":
        return s.isoformat()
    if freq == "weekly":
        return "week of " + s.isoformat()
    if freq == "monthly":
        return "%04d-%02d" % (s.year, s.month)
    if freq == "quarterly":
        return "%04dQ%d" % (s.year, (s.month - 1) // 3 + 1)
    return str(s.year)


def is_weekday(ordinal):
    return dt.date.fromordinal(ordinal).weekday() < 5


def infer_frequency(periods):
    """periods: list of Period (same dominant kind). Returns (freq|None, info)."""
    if not periods:
        return None, "empty"
    kind = Counter(p.kind for p in periods).most_common(1)[0][0]
    starts = sorted({p.start for p in periods if p.kind == kind})
    if len(starts) < 2:
        return None, "single_period"
    if kind == "year":
        ks = [s.year for s in starts]
        gaps = [b - a for a, b in zip(ks, ks[1:])]
        return ("annual" if statistics.median(gaps) == 1 else None), "year_gaps"
    if kind == "quarter":
        ks = [s.year * 4 + (s.month - 1) // 3 for s in starts]
        gaps = [b - a for a, b in zip(ks, ks[1:])]
        med = statistics.median(gaps)
        return ("quarterly" if med == 1 else "annual" if med == 4 else None), "quarter_gaps"
    if kind == "month":
        ks = [s.year * 12 + s.month - 1 for s in starts]
        gaps = [b - a for a, b in zip(ks, ks[1:])]
        med = statistics.median(gaps)
        return ({1: "monthly", 3: "quarterly", 12: "annual"}.get(med)), "month_gaps"
    if kind == "week":
        ks = [(s.toordinal() - 1) // 7 for s in starts]
        gaps = [b - a for a, b in zip(ks, ks[1:])]
        return ("weekly" if statistics.median(gaps) == 1 else None), "week_gaps"
    # full dates
    ords = [s.toordinal() for s in starts]
    gaps = [b - a for a, b in zip(ords, ords[1:])]
    med = statistics.median(gaps)

    def share(lo, hi):
        return sum(1 for g in gaps if lo <= g <= hi) / len(gaps)
    if med <= 1:
        return "daily", "date_gaps"
    if 5 <= med <= 9 and share(6, 8) >= 0.7:
        return "weekly", "date_gaps"
    if 27 <= med <= 33 and share(27, 34) >= 0.7:
        return "monthly", "date_gaps"
    if 85 <= med <= 95 and share(85, 95) >= 0.7:
        return "quarterly", "date_gaps"
    if 360 <= med <= 370 and share(358, 372) >= 0.7:
        return "annual", "date_gaps"
    return None, "irregular_date_gaps"


# --------------------------------------------------------------------------
# Series analysis
# --------------------------------------------------------------------------
def _runs_longest(sorted_missing_idx):
    best = cur = 0
    prev = None
    for i in sorted_missing_idx:
        cur = cur + 1 if prev is not None and i == prev + 1 else 1
        best = max(best, cur)
        prev = i
    return best


def _robust_outliers(vals):
    """Number of |robust z| > OUTLIER_Z on log-diffs (positive series) or diffs."""
    if len(vals) < 12:
        return 0
    if all(v > 0 for v in vals):
        d = [math.log(b) - math.log(a) for a, b in zip(vals, vals[1:])]
    else:
        d = [b - a for a, b in zip(vals, vals[1:])]
    med = statistics.median(d)
    mad = statistics.median([abs(x - med) for x in d])
    if mad == 0:
        return 0
    return sum(1 for x in d if abs(0.6745 * (x - med) / mad) > OUTLIER_Z)


def _same(a, b):
    return a == b or abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))


def analyze_series(series_id, file, labels, values, today=TODAY_DEFAULT, declared_freq=None, text_source=False,
                   bronze=False, multi_source=False):
    """Analyse one series. Returns (profile dict, issues list, missing period labels).

    issues: dicts with severity/check/detail/evidence (file & series_id are added by caller).
    """
    issues, missing_out = [], []

    def add(sev, check, detail, evidence=""):
        issues.append({"severity": sev, "check": check, "detail": detail, "evidence": evidence})

    n_rows = len(labels)
    parsed = [parse_period(l) for l in labels]
    ok_idx = [i for i, p in enumerate(parsed) if p is not None]
    prof = {"series_id": series_id, "file": file, "rows": n_rows, "frequency": "", "start": "", "end": "",
            "expected_obs": "", "valid_obs": 0, "coverage": "", "missing_count": 0, "longest_gap": 0,
            "null_count": 0, "zero_count": 0, "duplicate_periods": 0, "duplicate_conflicts": 0,
            "out_of_order": 0, "non_numeric": 0, "nan_inf": 0, "outliers": 0, "lag_days": "",
            "stale": False, "calendar": "", "declared_freq": declared_freq or "", "future_excluded": 0,
            "unparsed_labels": n_rows - len(ok_idx), "status": "ok", "note": ""}
    if len(ok_idx) < MIN_OBS:
        prof["status"] = "skipped_unparsed_labels"
        return prof, issues, missing_out
    kinds = Counter(parsed[i].kind for i in ok_idx)
    kind, kc = kinds.most_common(1)[0]
    if kc / len(ok_idx) < 0.85:
        prof["status"] = "skipped_mixed_granularity"
        prof["note"] = "kinds=%s" % dict(kinds)
        return prof, issues, missing_out
    dropped_other = len(ok_idx) - kc
    if dropped_other:
        add("P3", "mixed_granularity_dropped",
            "%d labels of other granularity ignored" % dropped_other, "kinds=%s" % dict(kinds))
    idx = [i for i in ok_idx if parsed[i].kind == kind]

    # exclude forecast / not-yet-elapsed periods (never part of the coverage denominator)
    def future(p):
        if p.forecast:
            return True
        if p.start > today:
            return True
        if p.kind in ("quarter", "year") and p.end > today:
            return True
        return False
    fut = [i for i in idx if future(parsed[i])]
    idx = [i for i in idx if not future(parsed[i])]
    prof["future_excluded"] = len(fut)
    if len(idx) < MIN_OBS:
        prof["status"] = "skipped_too_few_due_periods"
        return prof, issues, missing_out

    freq, _why = infer_frequency([parsed[i] for i in idx])
    prof["frequency"] = freq or "irregular"
    if declared_freq and freq and declared_freq != freq:
        add("P3", "declared_frequency_mismatch", "declared %s but inferred %s" % (declared_freq, freq), "")

    kinds_v = [classify(values[i]) for i in idx]
    null_c = sum(1 for k, _ in kinds_v if k == "null")
    nonnum = [(labels[i], values[i]) for i, (k, _) in zip(idx, kinds_v) if k == "nonnum"]
    naninf = [(labels[i], str(values[i])) for i, (k, _) in zip(idx, kinds_v) if k == "naninf"]
    numstr = sum(1 for k, _ in kinds_v if k == "numstr")
    prof["null_count"], prof["non_numeric"], prof["nan_inf"] = null_c, len(nonnum), len(naninf)
    if nonnum:
        short = [x for x in nonnum if len(str(x[1])) <= 20]
        add("P0" if short else "P2", "non_numeric_value",
            "%d non-numeric value(s) in numeric series" % len(nonnum),
            "; ".join("%s=%r" % (a, str(b)[:60]) for a, b in nonnum[:3]))
    if naninf:
        add("P0", "nan_or_infinity", "%d NaN/Infinity value(s)" % len(naninf),
            "; ".join("%s=%s" % x for x in naninf[:3]))
    if numstr and not text_source:
        add("P3", "numeric_as_string", "%d numeric value(s) stored as text" % numstr, "")

    keyf = freq or "daily"
    per = defaultdict(list)  # key -> [(label, kind, num)]
    order = []
    for i, (k, num) in zip(idx, kinds_v):
        key = key_of(parsed[i], keyf)
        per[key].append((labels[i], k, num, parsed[i].start))
        order.append(key)
    dup_same = dup_conf = collisions = 0
    conf_ex, same_ex = [], []
    for key, ents in per.items():
        by_start = defaultdict(list)
        for e in ents:
            by_start[e[3]].append(e)
        if len(by_start) > 1:
            collisions += 1  # several distinct dates re-binned into one period: not a duplicate
        for st, grp in by_start.items():
            if len(grp) < 2:
                continue
            nums = [e[2] for e in grp if e[1] in ("num", "numstr")]
            distinct = []
            for x in nums:
                if not any(_same(x, y) for y in distinct):
                    distinct.append(x)
            if len(distinct) > 1:
                dup_conf += 1
                if len(conf_ex) < 3:
                    conf_ex.append("%s: %s" % (grp[0][0], [e[2] for e in grp][:4]))
            else:
                dup_same += 1
                if len(same_ex) < 3:
                    same_ex.append(str(grp[0][0]))
    prof["duplicate_periods"], prof["duplicate_conflicts"] = dup_same + dup_conf, dup_conf
    if collisions:
        prof["note"] = ("%d period(s) hold several dated obs (last used); " % collisions) + prof["note"]
    if dup_conf:
        if bronze or multi_source:
            add("P2", "duplicate_period_conflict_multi_source" if multi_source and not bronze
                else "duplicate_period_conflict_bronze",
                "%d period(s) repeated with different values (%s)" % (
                    dup_conf, "raw/source-layer file" if bronze else "rows cite different sources"),
                "; ".join(conf_ex))
        else:
            add("P0", "duplicate_period_conflict", "%d period(s) repeated with different values" % dup_conf,
                "; ".join(conf_ex))
    if dup_same:
        add("P2", "duplicate_period_same_value", "%d period(s) repeated with identical value" % dup_same,
            "; ".join(same_ex))
    desc = sum(1 for a, b in zip(order, order[1:]) if b < a)
    asc = sum(1 for a, b in zip(order, order[1:]) if b > a)
    if desc and not asc:
        add("P3", "descending_order", "series stored newest-first", "")
    elif desc:
        prof["out_of_order"] = desc
        add("P2", "out_of_order_periods", "%d step(s) go backwards in time" % desc, "")

    valid = {}
    for key in sorted(per):
        for _lab, k, num, _st in sorted(per[key], key=lambda e: e[3]):
            if k in ("num", "numstr"):
                valid[key] = num  # latest dated valid value wins
    prof["valid_obs"] = len(valid)
    prof["zero_count"] = sum(1 for v in valid.values() if v == 0)
    if valid:
        start_k, end_k = min(valid), max(valid)   # leading/trailing nulls are not "missing periods"
    else:
        start_k = end_k = min(per)
    sf = freq or "daily"
    prof["start"] = key_start(sf, start_k).isoformat()
    prof["end"] = key_end(sf, end_k).isoformat()
    if not valid:
        add("P3", "all_null", "no valid numeric observation among due periods", "")
        prof["status"] = "all_null"
        return prof, issues, missing_out

    prof["outliers"] = _robust_outliers([valid[k] for k in sorted(valid)])
    if prof["outliers"]:
        add("P3", "outlier_signal", "%d step(s) with |robust z| > %g (signal only, not an error)" %
            (prof["outliers"], OUTLIER_Z), "")

    if freq is None:
        prof["calendar"] = "n/a_irregular"
        prof["status"] = "irregular_no_expectation"
        return prof, issues, missing_out

    if freq == "daily":
        weekend = sum(1 for k in per if not is_weekday(k))
        if weekend / len(per) >= 0.10:
            prof["calendar"] = "all_days_observed"
            expected = list(range(start_k, end_k + 1))
        else:
            prof["calendar"] = "assumed_business_days"
            expected = [k for k in range(start_k, end_k + 1) if is_weekday(k)]
    else:
        expected = list(range(start_k, end_k + 1))
    prof["expected_obs"] = len(expected)
    miss = [k for k in expected if k not in valid]
    prof["missing_count"] = len(miss)
    matched = len(expected) - len(miss)
    prof["coverage"] = round(matched / len(expected), 4) if expected else ""
    pos = {k: i for i, k in enumerate(expected)}
    prof["longest_gap"] = _runs_longest([pos[k] for k in miss])
    for k in miss[:MAX_MISSING_ROWS]:
        missing_out.append(key_label(freq, k))
    if len(miss) > MAX_MISSING_ROWS:
        prof["note"] = "missing list truncated at %d rows" % MAX_MISSING_ROWS
    miss_frac = len(miss) / len(expected) if expected else 0
    ex_txt = ", ".join(key_label(freq, k) for k in miss[:6])
    if miss:
        if len(expected) >= 5 and miss_frac > 0.20:
            add("P1", "missing_periods_gt20pct", "%d/%d expected periods missing (%.0f%%); longest gap %d" %
                (len(miss), len(expected), 100 * miss_frac, prof["longest_gap"]), ex_txt)
        elif freq == "daily" and prof["calendar"] == "assumed_business_days" and miss_frac <= 0.06 \
                and prof["longest_gap"] <= 6:
            pass  # holiday-sized gaps under the assumed business-day calendar: profile only
        else:
            add("P2", "small_gaps", "%d/%d expected periods missing; longest gap %d" %
                (len(miss), len(expected), prof["longest_gap"]), ex_txt)

    lag = (today - key_end(freq, end_k)).days
    prof["lag_days"] = lag
    if lag > STALE_DAYS[freq]:
        prof["stale"] = True
        add("P1", "stale", "last period %s is %d days old (> %d for %s data)" %
            (key_label(freq, end_k), lag, STALE_DAYS[freq], freq), "")
    return prof, issues, missing_out


# --------------------------------------------------------------------------
# Loading files
# --------------------------------------------------------------------------
_DEC = json.JSONDecoder()
_ASSIGN = re.compile(r"(?m)^[ \t]*(?:window|globalThis|self)\.([\w$]+)\s*=\s*")


def load_file(path):
    """-> (kind, payload) with kind in json|js|csv|unparsed_js|invalid_json|unreadable."""
    try:
        with open(path, encoding="utf-8-sig") as f:
            text = f.read()
    except Exception as e:  # noqa
        return "unreadable", str(e)
    if path.endswith(".json"):
        try:
            return "json", json.loads(text)
        except Exception as e:  # noqa
            return "invalid_json", str(e)[:120]
    if path.endswith(".csv"):
        try:
            return "csv", list(csv.DictReader(text.splitlines()))
        except Exception as e:  # noqa
            return "unreadable", str(e)[:120]
    out = {}
    for m in _ASSIGN.finditer(text):
        try:
            val, _ = _DEC.raw_decode(text, m.end())
        except Exception:  # noqa
            continue
        if isinstance(val, (dict, list)):
            out.setdefault(m.group(1), val)
    if out:
        return "js", out
    return "unparsed_js", "no pure-JSON assignment found"


# --------------------------------------------------------------------------
# Shape detectors
# --------------------------------------------------------------------------
RawSeries = namedtuple("RawSeries", "path labels values detector declared flags", defaults=(frozenset(),))

_PK_PRIORITY = ["period", "period_date", "month", "quarter", "date", "observation_date", "week_start",
                "week", "year", "time", "p", "d", "t", "ts"]
_ID_LIKE = re.compile(r"(^|_)(id|code|hs|hs6|hs_code|reportercode|partnercode)$|^(id|code|hs|hs6)(_|$)", re.I)
_NUM_EXCL = re.compile(r"(^|_)(lat|lon|lng|latitude|longitude|rank|seq|stt|year|month|day|y|m|d|no)$|^(is|has)_|"
                       r"(^|_)(id|code|hs|hs6)$|reportercode|partnercode|^period_|crop_year", re.I)
_DIM_EXCL = re.compile(r"url|link|quote|note|publi|title|text|sha|hash|status|comment|locator|check|time|"
                       r"as_of|updated|created|retrieved|collected|chart|date|desc|reason|file", re.I)
_PK_EXCL = re.compile(r"publi|updated|as_of|retrieved|created|captured|fetched|generated|built|checked|"
                      r"opened|released?_|collected", re.I)
_PERIOD_NAMES = re.compile(r"^(period|label|date|month|quarter|year|time|week|ts|p)$", re.I)
_SRC_COL = re.compile(r"src|source|url|doc|provider|link", re.I)
_FREQ_HINT_KEYS = ("frequency", "time_type", "freq")
_FREQ_MAP = {"daily": "daily", "day": "daily", "weekly": "weekly", "week": "weekly",
             "monthly": "monthly", "month": "monthly", "quarterly": "quarterly",
             "quarter": "quarterly", "annual": "annual", "yearly": "annual", "year": "annual"}


def _hint(d):
    for k in _FREQ_HINT_KEYS:
        v = d.get(k)
        if isinstance(v, str) and v.strip().lower() in _FREQ_MAP:
            return _FREQ_MAP[v.strip().lower()]
    return None


def _elem_name(o):
    for k in ("ticker", "code", "symbol", "id", "name", "label", "key", "reservoir", "n"):
        v = o.get(k)
        if isinstance(v, str) and 0 < len(v) <= 40:
            return v
    return None


def _label_array(v):
    """True if v is a list of >=3 scalars that (>=90%) parse as periods."""
    if not isinstance(v, list) or len(v) < MIN_OBS:
        return False
    sc = [x for x in v if x is not None]
    if len(sc) < MIN_OBS or any(isinstance(x, (dict, list)) for x in sc):
        return False
    if all(isinstance(x, (int, float)) and not isinstance(x, bool) for x in sc):
        # bare numbers: accept only strictly increasing year-like integers
        if any(isinstance(x, float) and not x.is_integer() for x in sc):
            return False
        ints = [int(x) for x in sc]
        return all(b > a for a, b in zip(ints, ints[1:])) and all(1990 <= x <= 2100 for x in ints)
    ok = sum(1 for x in sc if parse_period(x, allow_int_year=False) is not None)
    return ok / len(sc) >= 0.9


def _numeric_list(v, n):
    if not isinstance(v, list) or len(v) != n:
        return False
    if any(isinstance(x, (dict, list)) for x in v):
        return False
    if not any(x is not None for x in v):
        return False
    return is_numeric_column(v, min_num=1)


def _find_numeric_arrays(node, n, path, claimed, out, depth=0):
    """Numeric arrays of length n below node (not crossing sub-dicts that own a label array)."""
    if depth > 6 or not isinstance(node, dict):
        return
    for k, v in node.items():
        p = "%s.%s" % (path, k)
        if isinstance(v, list):
            if id(v) not in claimed and not _label_array(v) and _numeric_list(v, n):
                out.append((p, v))
                claimed.add(id(v))
            elif v and all(isinstance(x, dict) for x in v[:3]):
                for i, x in enumerate(v):
                    if isinstance(x, dict) and not any(_label_array(y) for y in x.values()):
                        nm = _elem_name(x) or str(i)
                        _find_numeric_arrays(x, n, "%s[%s]" % (p, nm), claimed, out, depth + 1)
        elif isinstance(v, dict):
            if not any(_label_array(y) for y in v.values()):
                _find_numeric_arrays(v, n, p, claimed, out, depth + 1)


def det_parallel(node, path, claimed, hint):
    """dict with period-label array(s) + parallel numeric arrays (Chart.js, dates+series, periods+companies)."""
    res = []
    for lk in [k for k, v in node.items() if _label_array(v)]:
        labels = node[lk]
        claimed.add(id(labels))
        found = []
        _find_numeric_arrays(node, len(labels), path, claimed, found)
        for p, arr in found:
            res.append(RawSeries(p, labels, arr, "parallel:%s" % lk, hint))
    return res


def det_period_map(node, path, hint):
    """dict whose keys are period labels: {"2026-01": 1.2, ...} or {period: {field: value}}."""
    keys = list(node.keys())
    if len(keys) < MIN_OBS:
        return []
    pk = [k for k in keys if parse_period(k, allow_int_year=False) is not None]
    if len(pk) / len(keys) < 0.8 or len(pk) < MIN_OBS:
        return []
    res = []
    vals = [node[k] for k in pk]
    if all(not isinstance(v, (dict, list)) for v in vals):
        if is_numeric_column(vals):
            res.append(RawSeries(path, pk, vals, "period_map", hint))
    elif all(isinstance(v, dict) for v in vals):
        fields = []
        for v in vals:
            for f in v:
                if f not in fields:
                    fields.append(f)
        for f in fields:
            col = [v.get(f) for v in vals]
            if all(not isinstance(x, (dict, list)) for x in col) and is_numeric_column(col):
                res.append(RawSeries("%s.%s" % (path, f), pk, col, "period_map_nested", hint))
    return res


def _records_pk(rows):
    keys = []
    for r in rows[:200]:
        for k in r:
            if k not in keys:
                keys.append(k)
    lower = {k.lower(): k for k in keys}
    cands = [lower[c] for c in _PK_PRIORITY if c in lower]
    cands += [k for k in keys if k not in cands]
    for k in cands:
        if _PK_EXCL.search(k):
            continue
        vals = [r.get(k) for r in rows if r.get(k) is not None and r.get(k) != ""]
        if len(vals) < MIN_OBS or len(vals) < 0.8 * len(rows):
            continue
        if any(isinstance(v, (dict, list)) for v in vals):
            continue
        if sum(1 for v in vals if parse_period(v) is not None) / len(vals) >= 0.9:
            return k
    return None


def det_records(rows, path, hint):
    """list of dict rows with a period column + numeric value columns, optional dimension columns.
    Returns None if the shape does not apply, [] if it applies but yields nothing."""
    if len(rows) < MIN_OBS or sum(1 for r in rows if isinstance(r, dict)) / len(rows) < 0.9:
        return None
    rows = [r for r in rows if isinstance(r, dict)]
    pk = _records_pk(rows)
    synth = None
    if pk is None:
        lower_keys = {k.lower(): k for r in rows[:50] for k in r}
        yk = lower_keys.get("year") or lower_keys.get("y")
        mk = lower_keys.get("month") or lower_keys.get("m")
        if yk and mk:
            synth = (yk, mk)
        else:
            return None
    keys = []
    for r in rows[:500]:
        for k in r:
            if k not in keys:
                keys.append(k)
    pkcols = set([pk] if pk else list(synth))
    num_cols, dim_cols = [], []
    for k in keys:
        if k in pkcols:
            continue
        vals = [r.get(k) for r in rows]
        if any(isinstance(v, (dict, list)) for v in vals):
            continue
        if _ID_LIKE.search(k):
            dim_cols.append(k)
            continue
        if _NUM_EXCL.search(k):
            continue
        if _PERIOD_NAMES.match(k) or (_PK_EXCL.search(k) and not is_numeric_column(vals)):
            continue
        if is_numeric_column(vals):
            if re.search(r"^(src|source_id|n_src)$", k, re.I):
                continue
            num_cols.append(k)
        elif not _DIM_EXCL.search(k):
            sv = [str(v) for v in vals if v not in (None, "")]
            d = set(sv)
            if sv and len(d) <= 400 and len(d) < len(rows) and max(len(x) for x in d) <= 80:
                dim_cols.append(k)
    if not num_cols:
        return []
    groups = defaultdict(list)
    for r in rows:
        gk = tuple((k, str(r.get(k))) for k in dim_cols if r.get(k) not in (None, ""))
        groups[gk].append(r)
    extra_cands = [k for k in keys if k not in pkcols and k not in num_cols and k not in dim_cols
                   and not _SRC_COL.search(k)
                   and not any(isinstance(r.get(k), (dict, list)) for r in rows)
                   and not (is_numeric_column([r.get(k) for r in rows]) and not _ID_LIKE.search(k)
                            and not _NUM_EXCL.search(k))]
    src_cols = [k for k in keys if k not in pkcols and _SRC_COL.search(k)
                and not any(isinstance(r.get(k), (dict, list)) for r in rows)]

    def plabel(r):
        return ("%s-%s" % (r.get(synth[0]), r.get(synth[1]))) if synth else str(r.get(pk))

    def split_dups(gk, rs):
        """Rows sharing a period inside a group usually mean an unseen entity column: add the
        columns that disambiguate them (cross-sections then fall below MIN_OBS and drop out)."""
        def dups(rr):
            c = Counter(plabel(r) for r in rr)
            return sum(v - 1 for v in c.values())
        if dups(rs) == 0:
            return {gk: rs}
        chosen = []
        cur = rs
        for _ in range(4):
            best, bd = None, dups(cur)
            if bd == 0:
                break
            for k in extra_cands:
                if k in chosen:
                    continue
                parts = defaultdict(list)
                for r in cur:
                    parts[str(r.get(k))].append(r)
                d = sum(dups(v) for v in parts.values())
                if d < bd:
                    best, bd = k, d
            if best is None:
                break
            chosen.append(best)
            cur = rs  # recompute using combined key below
            comb = defaultdict(list)
            for r in rs:
                comb[tuple(str(r.get(k)) for k in chosen)].append(r)
            if sum(dups(v) for v in comb.values()) == 0:
                break
            cur = rs
        if not chosen:
            return {gk: rs}
        comb = defaultdict(list)
        for r in rs:
            comb[gk + tuple((k, str(r.get(k))) for k in chosen)].append(r)
        return comb

    split = {}
    for gk, rs in groups.items():
        split.update(split_dups(gk, rs))
    res = []
    for gk, rs in split.items():
        if len(rs) < MIN_OBS:
            continue
        if synth:
            labels = []
            for r in rs:
                try:
                    labels.append("%04d-%02d" % (int(r[synth[0]]), int(r[synth[1]])))
                except Exception:  # noqa
                    labels.append(None)
        else:
            labels = [r.get(pk) for r in rs]
        gtxt = "[" + "|".join("%s=%s" % kv for kv in gk) + "]" if gk else ""
        multi = False
        if src_cols:
            seen_src = defaultdict(set)
            for r, lab in zip(rs, labels):
                seen_src[lab].add(tuple(str(r.get(k)) for k in src_cols))
            multi = any(len(v) > 1 for v in seen_src.values())
        fl = frozenset(["multi_source"]) if multi else frozenset()
        for c in num_cols:
            res.append(RawSeries("%s%s.%s" % (path, gtxt, c), labels, [r.get(c) for r in rs], "records",
                                 hint, fl))
    return res


def det_columns_rows(node, path, hint):
    """{"columns": [...], "records"|"rows"|"data": [[...], ...]} -> records."""
    cols = node.get("columns")
    if not (isinstance(cols, list) and cols and all(isinstance(c, str) for c in cols)):
        return None
    for rk in ("records", "rows", "data"):
        rows = node.get(rk)
        if isinstance(rows, list) and len(rows) >= MIN_OBS and all(isinstance(r, list) for r in rows[:20]):
            dicts = [dict(zip(cols, r)) for r in rows if isinstance(r, list)]
            out = det_records(dicts, "%s.%s" % (path, rk), hint)
            if out:
                return out
    return None


def det_list_rows(rows, path, hint):
    """list of lists [period, a, b...] with no header."""
    if len(rows) < MIN_OBS or not all(isinstance(r, list) and r for r in rows[:50]):
        return None
    if any(isinstance(x, (dict, list)) for r in rows[:50] for x in r):
        return None
    w = max(len(r) for r in rows)
    dicts = [{"c%d" % i: (r[i] if i < len(r) else None) for i in range(w)} for r in rows]
    if sum(1 for r in dicts if parse_period(r["c0"], allow_int_year=False) is not None) / len(dicts) < 0.9:
        return None
    for r in dicts:
        r["period"] = r.pop("c0")
    return det_records(dicts, path, hint)


class Extractor:
    def __init__(self):
        self.series = []

    def walk(self, node, path, hint=None, depth=0, claimed=None):
        if claimed is None:
            claimed = set()
        if depth > 14:
            return
        if isinstance(node, dict):
            if any(str(node.get(k, "")).strip().lower() in ("event", "static", "snapshot", "cross_section")
                   for k in _FREQ_HINT_KEYS):
                return  # declared non-periodic content (event lists, snapshots): not a time series
            hint = _hint(node) or hint
            got = det_columns_rows(node, path, hint)
            if got:
                self.series.extend(got)
                claimed.update(id(x) for x in node.values() if isinstance(x, list))
            self.series.extend(det_parallel(node, path, claimed, hint))
            self.series.extend(det_period_map(node, path, hint))
            for k, v in node.items():
                if isinstance(v, (dict, list)) and id(v) not in claimed:
                    self.walk(v, "%s.%s" % (path, k), hint, depth + 1, claimed)
        elif isinstance(node, list):
            n = len(node)
            if n >= MIN_OBS and sum(1 for x in node if isinstance(x, dict)) / n >= 0.9:
                got = det_records(node, path, hint)
                if got:
                    self.series.extend(got)
                    return
            elif n >= MIN_OBS and all(isinstance(x, list) for x in node[:20]):
                got = det_list_rows(node, path, hint)
                if got:
                    self.series.extend(got)
                    return
            for i, x in enumerate(node):
                if isinstance(x, dict):
                    nm = _elem_name(x)
                    self.walk(x, "%s[%s]" % (path, nm if nm else i), hint, depth + 1, claimed)
                elif isinstance(x, list):
                    self.walk(x, "%s[%d]" % (path, i), hint, depth + 1, claimed)


def extract_series(doc, root_path="$"):
    ex = Extractor()
    ex.walk(doc, root_path)
    seen, out = set(), []
    for s in ex.series:
        if s.path in seen:
            continue
        seen.add(s.path)
        out.append(s)
    return out


# --------------------------------------------------------------------------
# Metadata presence
# --------------------------------------------------------------------------
_META = {
    "source": re.compile(r"^(source|sources|src|source_url|source_name|url|provider|nguon|publisher|origin)", re.I),
    "unit": re.compile(r"^(unit|units|unit_vi|dvt|don_?vi|currency|uom)", re.I),
    "as_of": re.compile(r"(as_?of|updated|built_at|captured|generated|publication|published|retrieved|fetched|"
                        r"checked|last_obs|latest_obs|last_observation|data_date|snapshot)", re.I),
}


def metadata_flags(kind, payload):
    flags = {"has_source": False, "has_unit": False, "has_as_of": False}
    if kind == "csv":
        cols = list(payload[0].keys()) if payload else []
        for c in cols:
            for f, rx in _META.items():
                if c and rx.search(c.replace(" ", "_").lstrip("﻿")):
                    flags["has_" + f] = True
        return flags

    def walk(o, depth):
        if depth > 5 or all(flags.values()):
            return
        if isinstance(o, dict):
            for k, v in o.items():
                for f, rx in _META.items():
                    if rx.search(str(k)) and v not in (None, "", [], {}):
                        flags["has_" + f] = True
                if isinstance(v, (dict, list)):
                    walk(v, depth + 1)
        elif isinstance(o, list):
            for x in o[:30]:
                if isinstance(x, (dict, list)):
                    walk(x, depth + 1)
    for d in (list(payload.values()) if kind == "js" else [payload]):
        walk(d, 0)
    return flags


# --------------------------------------------------------------------------
# Registry join / sector
# --------------------------------------------------------------------------
def _norm_file(p):
    p = p.replace("\\", "/")
    while p.startswith("./"):
        p = p[2:]
    return p


def _stem(p):
    return re.sub(r"\.(json|js|csv)$", "", _norm_file(p))


def _tokens(s):
    return set(t for t in re.split(r"[^a-z0-9]+", s.lower()) if len(t) > 1 and t not in ("data", "json", "js"))


def load_registry(root):
    try:
        with open(os.path.join(root, "updates", "registry.json"), encoding="utf-8") as f:
            return json.load(f).get("items", [])
    except Exception:  # noqa
        return []


class RegistryIndex:
    def __init__(self, items):
        self.items = items
        self.by_stem = defaultdict(list)
        self.prefix_pages = defaultdict(Counter)
        for it in items:
            w = it.get("where", {})
            files = ([w["file"]] if w.get("file") else []) + list(w.get("files", []) or [])
            page = w.get("page", "")
            folder = page.split("/")[0] if page else ""
            for f in files:
                st = _stem(f)
                self.by_stem[st].append(it)
                parts = st.split("/")
                key = parts[1] if len(parts) > 2 else os.path.basename(st).split("-")[0]
                if folder:
                    self.prefix_pages[key][folder] += 1
        self.item_tokens = [(it, _tokens(it.get("id", "") + " " +
                                          os.path.basename(it.get("where", {}).get("page", ""))))
                            for it in items]

    def match(self, rel_file):
        st = _stem(rel_file)
        if st in self.by_stem:
            return self.by_stem[st], "strong"
        ft = _tokens(os.path.basename(st) + " " + " ".join(st.split("/")[1:-1]))
        best, bs = None, 0.0
        for it, tk in self.item_tokens:
            if tk and ft:
                sc = len(ft & tk) / len(ft | tk)
                if sc > bs:
                    best, bs = it, sc
        if best is not None and bs >= 0.5:
            return [best], "weak"
        return [], "none"

    @staticmethod
    def sector_key(rel_file):
        parts = _norm_file(rel_file).split("/")
        if len(parts) > 2:
            return parts[1]
        return os.path.basename(parts[-1]).split(".")[0].split("-")[0]

    def page(self, sector_key):
        c = self.prefix_pages.get(sector_key)
        return c.most_common(1)[0][0] if c else ""


# --------------------------------------------------------------------------
# Main run
# --------------------------------------------------------------------------
def collect_files(root):
    files, raw = [], Counter()
    for dp, _dn, fn in os.walk(os.path.join(root, "data")):
        rel_dir = os.path.relpath(dp, root).replace("\\", "/")
        for f in fn:
            rel = rel_dir + "/" + f
            if rel.startswith("data/raw/"):
                raw[os.path.splitext(f)[1].lower() or "(none)"] += 1
            else:
                files.append(rel)
    return sorted(files), raw


def _has_numeric_arrays(payload):
    def w(o, depth=0):
        if depth > 6:
            return False
        if isinstance(o, dict):
            return any(w(v, depth + 1) for v in o.values())
        if isinstance(o, list):
            if len([x for x in o[:50] if isinstance(x, (int, float)) and not isinstance(x, bool)]) >= 3:
                return True
            return any(w(x, depth + 1) for x in o[:20] if isinstance(x, (dict, list)))
        return False
    return w(payload)


# Leaves that describe where a number came from, never a measurement (e.g. "page": "25-26").
METADATA_LEAVES = {"page", "pages", "url", "report", "column", "months", "row", "locator", "source_page", "doc", "sheet"}


def load_verdicts(root):
    """DQ_VERDICTS.json plus one file per sector in DQ_VERDICTS.d/ (parallel triage without conflicts)."""
    base = os.path.join(root, "data-platform", "quality")
    paths = [os.path.join(base, "DQ_VERDICTS.json")]
    vdir = os.path.join(base, "DQ_VERDICTS.d")
    if os.path.isdir(vdir):
        paths += [os.path.join(vdir, n) for n in sorted(os.listdir(vdir)) if n.endswith(".json")]
    out = []
    for path in paths:
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                out += json.load(f).get("verdicts", [])
    # Most specific match first: series_prefix > file > check-only.
    return sorted(out, key=lambda v: (not v.get("match", {}).get("series_prefix"), not v.get("match", {}).get("file")))


def run(root, today=TODAY_DEFAULT):
    root = os.path.abspath(root)
    files, raw_counts = collect_files(root)
    reg = RegistryIndex(load_registry(root))
    fileset = set(files)
    inventory = Counter(os.path.splitext(f)[1].lower() for f in files)
    profiles, issues, missing_rows, unrecog, file_rows = [], [], [], [], []
    scanned = parsed = twins_skipped = 0

    verdicts = load_verdicts(root)

    def emit(sev, file, sid, check, detail, evidence):
        # Triage verdicts (data-platform/quality/DQ_VERDICTS.json) never delete an issue:
        # a FALSE_POSITIVE / EXPECTED verdict downgrades it to INFO and keeps the reason.
        for v in verdicts:
            m = v.get("match", {})
            if ((not m.get("file") or m["file"] == file) and (not m.get("check") or m["check"] == check)
                    and (not m.get("series_prefix") or sid.startswith(m["series_prefix"]))):
                if v.get("verdict") in ("FALSE_POSITIVE", "EXPECTED"):
                    detail = "[%s: %s] %s" % (v["verdict"], v.get("reason", ""), detail)
                    sev = "INFO"
                elif v.get("verdict") == "LEGACY_HIDDEN" and sev in ("P0", "P1", "P2"):
                    # Real gap, but the block is not shown by default (page replaced by an embed): keep as P3.
                    detail = "[LEGACY_HIDDEN: %s] %s" % (v.get("reason", ""), detail)
                    sev = "P3"
                break
        issues.append({"issue_id": "", "severity": sev, "file": file, "series_id": sid,
                       "check": check, "detail": detail, "evidence": evidence})

    for rel in files:
        ext = os.path.splitext(rel)[1].lower()
        if ext not in (".json", ".js", ".csv"):
            continue  # md/png/geojson/txt: inventory only
        if ext == ".js" and rel[:-3] + ".json" in fileset:
            twins_skipped += 1
            continue
        scanned += 1
        kind, payload = load_file(os.path.join(root, rel))
        if kind in ("unparsed_js", "invalid_json", "unreadable"):
            unrecog.append((rel, "", kind, str(payload)))
            continue
        parsed += 1
        flags = metadata_flags(kind, payload)
        if kind == "js":
            raw_series = []
            for name, doc in payload.items():
                raw_series += extract_series(doc, "$" + name)
        elif kind == "csv":
            raw_series = (det_records(payload, "$", None) or []) if payload else []
        else:
            raw_series = extract_series(payload)
        sec = reg.sector_key(rel)
        bronze = any(c in ("raw", "sources", "snapshots", "snapshot") for c in rel.split("/")[:-1])
        items, mtype = reg.match(rel)
        page = (items[0].get("where", {}).get("page", "").split("/")[0] if items and mtype == "strong"
                else reg.page(sec))
        tier = ",".join(sorted({i.get("tier", "") for i in items})) if items else ""
        srcn = "; ".join(sorted({(i.get("source") or {}).get("name", "") for i in items if i.get("source")}))[:160]
        srcu = next(((i.get("source") or {}).get("url", "") for i in items if i.get("source")), "")
        regids = ",".join(i.get("id", "") for i in items[:6])
        fr = {"file": rel, "sector": sec, "page": page, "kind": kind, "series": 0, **flags,
              "registry_match": mtype, "registry_ids": regids, "tier": tier, "registry_source": srcn,
              "registry_url": srcu}
        file_series = 0
        for rs in raw_series:
            sid = "%s#%s" % (rel, rs.path)
            if rs.path.rsplit(".", 1)[-1].lower() in METADATA_LEAVES:
                unrecog.append((rel, rs.path, "metadata_field", "source locator, not a measurement"))
                continue
            prof, iss, miss = analyze_series(sid, rel, rs.labels, rs.values, today, rs.declared, text_source=(kind == "csv"), bronze=bronze,
                                          multi_source="multi_source" in rs.flags)
            prof.update({"sector": sec, "page": page, "detector": rs.detector, "tier": tier,
                         "registry_match": mtype, "registry_ids": regids, "source": srcn})
            profiles.append(prof)
            if prof["status"].startswith("skipped"):
                if prof["status"] != "skipped_too_few_due_periods":
                    unrecog.append((rel, rs.path, prof["status"], prof["note"] or "labels=%d parsed=%d" % (
                        prof["rows"], prof["rows"] - prof["unparsed_labels"])))
                continue
            file_series += 1
            for i in iss:
                emit(i["severity"], rel, sid, i["check"], i["detail"], i["evidence"])
            for p in miss:
                missing_rows.append((sid, prof["frequency"], p))
        fr["series"] = file_series
        file_rows.append(fr)
        if file_series == 0:
            numeric = _has_numeric_arrays(list(payload.values()) if kind == "js" else payload)
            unrecog.append((rel, "", "no_time_series_recognised",
                            "contains numeric arrays/tables" if numeric else "likely non-series content"))
        else:
            miss_f = [n for n, k in (("source", "has_source"), ("updated_at/as_of", "has_as_of")) if not flags[k]]
            if miss_f:
                emit("P2", rel, "", "missing_metadata", "no %s field found" % " / ".join(miss_f),
                     "series=%d" % file_series)
            if not flags["has_unit"]:
                emit("P3", rel, "", "missing_unit", "no unit field found", "series=%d" % file_series)
    return {"root": root, "today": today, "files": files, "raw_counts": raw_counts, "inventory": inventory,
            "scanned": scanned, "parsed": parsed, "twins_skipped": twins_skipped, "profiles": profiles,
            "issues": issues, "missing_rows": missing_rows, "unrecog": unrecog, "file_rows": file_rows}


# --------------------------------------------------------------------------
# Reporting
# --------------------------------------------------------------------------
def _git_commit(root):
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True,
                                       stderr=subprocess.DEVNULL).strip()
    except Exception:  # noqa
        return ""


def _med(xs):
    xs = [x for x in xs if x != ""]
    return round(statistics.median(xs), 4) if xs else ""


def write_outputs(res, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    prof = [p for p in res["profiles"] if not p["status"].startswith("skipped")]
    skipped = [p for p in res["profiles"] if p["status"].startswith("skipped")]
    issues = res["issues"]
    order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3, "INFO": 4}
    issues.sort(key=lambda i: (order[i["severity"]], i["file"], i["series_id"], i["check"]))
    for n, i in enumerate(issues, 1):
        i["issue_id"] = "DQ-%05d" % n
    sev = Counter(i["severity"] for i in issues)
    freq_mix = Counter(p["frequency"] or "unknown" for p in prof)
    covs = [p["coverage"] for p in prof if p["coverage"] != ""]

    def wcsv(name, header, rows):
        with open(os.path.join(out_dir, name), "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(header)
            w.writerows(rows)

    wcsv("DATA_QUALITY_ISSUES.csv", ["issue_id", "severity", "file", "series_id", "check", "detail", "evidence"],
         [[i[k] for k in ("issue_id", "severity", "file", "series_id", "check", "detail", "evidence")] for i in issues])
    wcsv("MISSING_PERIODS.csv", ["series_id", "frequency", "period"], res["missing_rows"])
    cols = ["series_id", "file", "sector", "page", "detector", "frequency", "calendar", "declared_freq", "start",
            "end", "rows", "expected_obs", "valid_obs", "coverage", "missing_count", "longest_gap", "null_count",
            "zero_count", "duplicate_periods", "duplicate_conflicts", "out_of_order", "non_numeric", "nan_inf",
            "outliers", "lag_days", "stale", "future_excluded", "unparsed_labels", "status", "tier",
            "registry_match", "registry_ids", "source", "note"]
    wcsv("SERIES_PROFILE.csv", cols, [[p.get(c, "") for c in cols] for p in res["profiles"]])
    wcsv("UNRECOGNISED.csv", ["file", "path", "reason", "detail"], res["unrecog"])
    mcols = ("file", "sector", "page", "kind", "series", "has_source", "has_unit", "has_as_of",
             "registry_match", "tier", "registry_ids", "registry_source", "registry_url")
    wcsv("FILE_METADATA.csv", list(mcols), [[r[c] for c in mcols] for r in res["file_rows"]])

    sec = defaultdict(lambda: {"files": set(), "series": 0, "covs": [], "stale": 0, "P0": 0, "P1": 0,
                               "P2": 0, "P3": 0, "page": ""})
    for p in prof:
        s = sec[p["sector"]]
        s["files"].add(p["file"])
        s["series"] += 1
        s["page"] = s["page"] or p["page"]
        if p["coverage"] != "":
            s["covs"].append(p["coverage"])
        s["stale"] += 1 if p["stale"] else 0
    for i in issues:
        k = RegistryIndex.sector_key(i["file"])
        if k in sec:
            sec[k][i["severity"]] = sec[k].get(i["severity"], 0) + 1
    sec_rows = []
    for k, s in sorted(sec.items(), key=lambda kv: -kv[1]["series"]):
        sec_rows.append([k, s["page"], len(s["files"]), s["series"], len(s["covs"]), _med(s["covs"]),
                         round(sum(s["covs"]) / len(s["covs"]), 4) if s["covs"] else "", s["stale"],
                         s["P0"], s["P1"], s["P2"], s["P3"]])
    wcsv("DATA_COVERAGE_BY_SECTOR.csv",
         ["sector", "page", "files_with_series", "series", "series_with_coverage", "median_coverage",
          "mean_coverage", "stale_series", "P0", "P1", "P2", "P3"], sec_rows)

    file_cov = defaultdict(list)
    for p in prof:
        if p["coverage"] != "":
            file_cov[p["file"]].append(p["coverage"])
    commit = _git_commit(res["root"])
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    check_counts = Counter((i["severity"], i["check"]) for i in issues)
    unrec_reasons = Counter(u[2] for u in res["unrecog"])
    summary = {
        "run_at": now, "git_commit": commit, "as_of_date": res["today"].isoformat(),
        "files": {"total_in_data": len(res["files"]) + sum(res["raw_counts"].values()),
                  "raw_bronze": sum(res["raw_counts"].values()), "by_extension": dict(res["inventory"]),
                  "scanned": res["scanned"], "parsed": res["parsed"], "js_twins_skipped": res["twins_skipped"],
                  "unrecognised_files": sum(1 for u in res["unrecog"] if not u[1]),
                  "unrecognised_paths": sum(1 for u in res["unrecog"] if u[1]),
                  "files_with_series": sum(1 for r in res["file_rows"] if r["series"])},
        "series": {"profiled": len(prof), "skipped": len(skipped), "frequency_mix": dict(freq_mix),
                   "with_coverage": len(covs), "median_coverage": _med(covs),
                   "stale": sum(1 for p in prof if p["stale"])},
        "issues": {"total": len(issues), "by_severity": {k: sev.get(k, 0) for k in ("P0", "P1", "P2", "P3", "INFO")},
                   "by_check": {"%s/%s" % k: v for k, v in sorted(check_counts.items())}},
        "unrecognised_reasons": dict(unrec_reasons),
        "by_sector": {r[0]: {"page": r[1], "files": r[2], "series": r[3], "median_coverage": r[5],
                             "stale": r[7], "P0": r[8], "P1": r[9], "P2": r[10], "P3": r[11]} for r in sec_rows},
    }
    with open(os.path.join(out_dir, "dq_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)

    L = ["# Data Quality Report", "",
         "Run %s | commit `%s` | as-of date %s" % (now, commit[:10], res["today"]), "", "## Totals",
         "- Files in data/: %d (raw bronze, inventory only: %d). Scanned JSON/JS/CSV: %d "
         "(+%d .js twins of .json skipped), parsed: %d, file-level unrecognised/unparsed: %d, "
         "path-level unrecognised: %d"
         % (summary["files"]["total_in_data"], summary["files"]["raw_bronze"], res["scanned"],
            res["twins_skipped"], res["parsed"], summary["files"]["unrecognised_files"],
            summary["files"]["unrecognised_paths"]),
         "- Series profiled: %d (skipped as too short/unparseable: %d); frequency mix: %s"
         % (len(prof), len(skipped), ", ".join("%s %d" % kv for kv in freq_mix.most_common())),
         "- Median coverage (series with an expectation): %s; stale series: %d"
         % (_med(covs), summary["series"]["stale"]),
         "- Issues: P0 %d, P1 %d, P2 %d, P3 %d, INFO (triaged) %d" % tuple(sev.get(k, 0) for k in ("P0", "P1", "P2", "P3", "INFO")), "",
         "## Issues by check"]
    for (s, c), n in sorted(check_counts.items()):
        L.append("- %s `%s`: %d" % (s, c, n))
    L += ["", "## Coverage by sector (top 40 by series count)",
          "| sector | page | files | series | median cov | stale | P0 | P1 | P2 |",
          "|---|---|---|---|---|---|---|---|---|"]
    for r in sec_rows[:40]:
        L.append("| %s | %s | %d | %d | %s | %d | %d | %d | %d |" % (r[0], r[1], r[2], r[3], r[5], r[7], r[8], r[9], r[10]))
    L += ["", "## Files with lowest median coverage (>=3 series)"]
    for m, f, n in sorted((statistics.median(v), f, len(v)) for f, v in file_cov.items() if len(v) >= 3)[:15]:
        L.append("- `%s` median coverage %.2f over %d series" % (f, m, n))
    L += ["", "## Top issues"]
    for i in [i for i in issues if i["severity"] == "P0"][:15]:
        L.append("- **P0** `%s` %s: %s (%s)" % (i["series_id"] or i["file"], i["check"], i["detail"], i["evidence"][:120]))
    p1 = [i for i in issues if i["severity"] == "P1" and i["check"] == "missing_periods_gt20pct"]
    p1.sort(key=lambda i: -int(re.match(r"(\d+)/", i["detail"]).group(1)))
    for i in p1[:15]:
        L.append("- P1 `%s` %s: %s" % (i["series_id"][:110], i["check"], i["detail"]))
    L += ["", "## Unrecognised / unparsed"]
    for r, n in unrec_reasons.most_common():
        L.append("- %s: %d (see UNRECOGNISED.csv)" % (r, n))
    L += ["", "## Method notes",
          "- Daily series without weekend observations assume Mon-Fri (`calendar=assumed_business_days`); "
          "holiday-sized gaps (<=6% missing, run <=6) are not raised as issues. Daily series observed on weekends use all days.",
          "- Periods after the as-of date, labelled E/F, or quarters/years not yet complete are excluded from coverage.",
          "- Outliers (|robust z|>6 on log-diffs) are P3 signals only.",
          "- Irregular series (no regular frequency) are profiled but have no coverage/staleness expectation."]
    with open(os.path.join(out_dir, "DATA_QUALITY_REPORT.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    return summary


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    here = os.path.dirname(os.path.abspath(__file__))
    ap.add_argument("--root", default=os.path.abspath(os.path.join(here, "..", "..")))
    ap.add_argument("--out", default=None)
    ap.add_argument("--today", default=TODAY_DEFAULT.isoformat())
    ap.add_argument("--fail-on-p0", action="store_true", help="exit 1 when any P0 issue remains after triage verdicts (CI gate)")
    a = ap.parse_args(argv)
    today = dt.date.fromisoformat(a.today)
    out = a.out or os.path.join(a.root, "data-platform", "quality")
    res = run(a.root, today)
    s = write_outputs(res, out)
    print(json.dumps({k: s[k] for k in ("files", "series")}, ensure_ascii=False, indent=1))
    print("issues:", s["issues"]["by_severity"])
    if a.fail_on_p0 and s["issues"]["by_severity"].get("P0", 0):
        print("FAIL: P0 data-quality issues present; see DATA_QUALITY_ISSUES.csv")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
