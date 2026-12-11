"""Hàm giúp viết adapter dữ liệu cho scripts/cycle_configs/<key>.py (Chu kỳ ngành).

Chuỗi tháng = list[{'p': 'YYYY-MM', 'v': float|None, 'known': 'YYYY-MM-DD'|None}] sắp theo p.
Quy ước: thiếu = None; không nội suy; chuỗi dẫn xuất có known = max known các vế; percentile/z-score chỉ dùng dữ liệu đến t.
"""
from __future__ import annotations

import calendar
import collections
import datetime as dt
import json
import statistics as st
import sys
from pathlib import Path
from typing import Callable, Iterable

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402


# ---------- đọc file ----------
def read_json(path):
    p = Path(path)
    p = p if p.is_absolute() else ROOT / p
    return json.loads(p.read_text(encoding='utf-8'))


def read_js(path):
    """Đọc file window.X = {...}; trả phần JSON."""
    p = Path(path)
    p = p if p.is_absolute() else ROOT / p
    s = p.read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))


def dig(obj, dotted):
    for k in dotted.split('.'):
        obj = obj[int(k)] if isinstance(obj, list) else obj[k]
    return obj


def records(path, dotted=None):
    """Đọc file JSON (hoặc .js) và đi theo đường dẫn chấm tới danh sách bản ghi."""
    o = read_js(path) if str(path).endswith('.js') else read_json(path)
    return dig(o, dotted) if dotted else o


# ---------- known ----------
def known_day(day: int = 6, months_after: int = 1) -> Callable[[str], str]:
    """Quy tắc ngày biết cho số tháng p: ngày `day` của tháng p + months_after (mặc định ngày 6 tháng sau, bảo thủ)."""
    def f(p: str) -> str:
        q = ce.month_add(p, months_after)
        y, m = int(q[:4]), int(q[5:])
        return dt.date(y, m, min(day, calendar.monthrange(y, m)[1])).isoformat()
    return f


def known_month_end_plus(days: int):
    def f(p: str) -> str:
        return (dt.date.fromisoformat(ce.month_end(p)) + dt.timedelta(days=days)).isoformat()
    return f


# ---------- dựng chuỗi tháng ----------
def monthly_from_records(recs: Iterable[dict], date_key='date', value_key='value', agg='last',
                         known_rule: Callable[[str], str] | None = None, scale: float = 1.0) -> list:
    """Bản ghi {date, value} (ngày/tháng bất kỳ) -> chuỗi tháng. agg: first|last|mean|sum. Giá trị None bị bỏ."""
    by = collections.defaultdict(list)
    for x in recs:
        v = x.get(value_key)
        if v is None:
            continue
        by[x[date_key][:7]].append((x[date_key], float(v) * scale))
    out = []
    for p in sorted(by):
        xs = sorted(by[p])
        vals = [v for _, v in xs]
        v = {'first': vals[0], 'last': vals[-1], 'mean': st.mean(vals), 'sum': sum(vals)}[agg]
        out.append({'p': p, 'v': v, 'known': known_rule(p) if known_rule else None})
    return out


def monthly_from_daily(daily: dict | Iterable, agg='mean', min_days: int = 10, complete_only=True) -> list:
    """Chuỗi ngày {date: value} hoặc [(date, value)] -> tháng. known = ngày sau ngày quan sát cuối trong tháng.
    Tháng có < min_days quan sát hoặc (complete_only) tháng chưa kết thúc theo dữ liệu (ngày cuối < ngày 25) -> v=None."""
    items = sorted(daily.items() if isinstance(daily, dict) else daily)
    by = collections.defaultdict(list)
    for d, v in items:
        if v is not None:
            by[d[:7]].append((d, float(v)))
    last_all = items[-1][0] if items else None
    out = []
    for p in sorted(by):
        xs = by[p]
        vals = [v for _, v in xs]
        last_d = xs[-1][0]
        partial = complete_only and p == last_all[:7] and int(last_d[8:]) < 25 and last_d < ce.month_end(p)
        if len(vals) < min_days or partial:
            out.append({'p': p, 'v': None, 'known': None, 'n': len(vals)})
            continue
        v = {'mean': st.mean(vals), 'last': vals[-1], 'sum': sum(vals), 'median': st.median(vals)}[agg]
        known = (dt.date.fromisoformat(max(last_d, ce.month_end(p))) + dt.timedelta(days=1)).isoformat()
        out.append({'p': p, 'v': v, 'known': known, 'n': len(vals)})
    return out


def to_map(rows: list) -> dict:
    return {x['p']: x for x in rows}


def combine(series: dict, fn: Callable, min_parts: int | None = None) -> list:
    """Chỉ báo tổng hợp: fn(**giá trị các vế) cho tháng mà MỌI vế có số (hoặc ≥ min_parts); known = max known các vế.
    Công thức phải ghi ở indicator['formula']."""
    maps = {k: to_map(v) for k, v in series.items()}
    months = sorted(set.intersection(*[set(m) for m in maps.values()]) if maps else [])
    out = []
    for p in months:
        vals = {k: maps[k][p]['v'] for k in maps}
        ok = [k for k, v in vals.items() if v is not None]
        if len(ok) < (min_parts or len(maps)):
            out.append({'p': p, 'v': None, 'known': None})
            continue
        kn = [maps[k][p].get('known') for k in maps]
        out.append({'p': p, 'v': fn(**vals), 'known': None if any(x is None for x in kn) else max(kn)})
    return out


def shift_known(rows: list, days: int) -> list:
    return [{**x, 'known': (dt.date.fromisoformat(x['known']) + dt.timedelta(days=days)).isoformat() if x.get('known') else None} for x in rows]


# ---------- biến đổi ----------
def _full(rows):
    """Chuỗi đầy đủ theo tháng liên tục từ tháng đầu tới cuối (tháng thiếu = None)."""
    if not rows:
        return {}, []
    m = to_map(rows)
    ps, p, last = [], rows[0]['p'], rows[-1]['p']
    while p <= last:
        ps.append(p)
        p = ce.month_add(p, 1)
    return {p: (m[p]['v'] if p in m else None) for p in ps}, ps


def yoy_series(rows: list, n: int = 12, min_base=None) -> dict:
    s, ps = _full(rows)
    return {p: ce.growth(s[p], s.get(ce.month_add(p, -n)), min_base) for p in ps}


def yoy3m_series(rows: list) -> dict:
    """Tăng trưởng 3 tháng = tổng 3 tháng / tổng đúng 3 tháng cùng kỳ - 1 (đủ cả hai cửa sổ)."""
    s, ps = _full(rows)
    s3 = ce.roll_sum(s, 3, ce.month_add)
    return {p: ce.growth(s3[p], s3.get(ce.month_add(p, -12))) for p in ps}


def mean3_series(rows: list) -> dict:
    s, ps = _full(rows)
    s3 = ce.roll_sum(s, 3, ce.month_add)
    return {p: None if s3[p] is None else s3[p] / 3 for p in ps}


def diff3m_series(rows: list) -> dict:
    m3 = mean3_series(rows)
    return {p: None if v is None or m3.get(ce.month_add(p, -12)) is None else v - m3[ce.month_add(p, -12)] for p, v in m3.items()}


def rolling_z(rows: list, window: int = 36, min_n: int = 18) -> dict:
    """z-score cuốn chiếu: dùng `window` tháng đến t (gồm t); cần ≥ min_n quan sát. Không look-ahead."""
    s, ps = _full(rows)
    out = {}
    for i, p in enumerate(ps):
        v = s[p]
        hist = [x for x in (s[q] for q in ps[max(0, i - window + 1): i + 1]) if x is not None]
        if v is None or len(hist) < min_n or st.pstdev(hist) == 0:
            out[p] = None
        else:
            out[p] = (v - st.mean(hist)) / st.pstdev(hist)
    return out


def rolling_percentile(rows: list, window: int | None = None, min_n: int = 24) -> dict:
    """Percentile của giá trị t trong các quan sát đến t (expanding, hoặc `window` tháng gần nhất): tỷ lệ ≤ v. Không look-ahead."""
    s, ps = _full(rows)
    out = {}
    for i, p in enumerate(ps):
        v = s[p]
        lo = 0 if window is None else max(0, i - window + 1)
        hist = [x for x in (s[q] for q in ps[lo: i + 1]) if x is not None]
        out[p] = None if v is None or len(hist) < min_n else sum(1 for x in hist if x <= v) / len(hist)
    return out


def _coarse_resolution(s: dict, ps: list, mult: float = 3.0) -> bool:
    """Chuỗi làm tròn thô so với biến động thật (TX-19): bước làm tròn = 10^-d (d = số chữ số thập phân lớn nhất, tối đa 4) và
    trung vị |thay đổi tháng| <= mult x bước -> hai tháng liền cùng số có thể chỉ do làm tròn, không gắn cờ 'lặp'.
    Chuỗi giá phẳng thật (biến động lớn hơn bước nhiều lần) vẫn bị gắn cờ lặp."""
    vals = [s[p] for p in ps if s[p] is not None]
    if len(vals) < 12:
        return False
    d = 0
    for v in vals:
        t = f'{v:.6f}'.rstrip('0').rstrip('.')
        d = max(d, len(t.split('.')[1]) if '.' in t else 0)
        if d >= 4:
            break
    d = min(d, 4)
    diffs = sorted(abs(vals[i] - vals[i - 1]) for i in range(1, len(vals)))
    return diffs[len(diffs) // 2] <= mult * 10 ** -d


def flag_outliers(rows: list, z: float = 4.0, window: int = 24) -> list:
    """Đánh dấu (KHÔNG xóa) quan sát lệch > z độ lệch chuẩn so với trung vị cuốn chiếu `window` tháng trước đó (MAD), và các
    số lặp y hệt tháng trước. Trả [{p, v, reason}]."""
    s, ps = _full(rows)
    flags = []
    coarse = _coarse_resolution(s, ps)
    for i, p in enumerate(ps):
        v = s[p]
        if v is None:
            continue
        prev = [x for x in (s[q] for q in ps[max(0, i - window): i]) if x is not None]
        if len(prev) >= 8:
            med = st.median(prev)
            mad = st.median([abs(x - med) for x in prev]) * 1.4826
            if mad > 0 and abs(v - med) / mad > z:
                flags.append({'p': p, 'v': v, 'reason': f'lệch > {z:g} MAD so với {window} tháng trước'})
        if i and s[ps[i - 1]] is not None and s[ps[i - 1]] == v and v != 0 and not coarse:
            flags.append({'p': p, 'v': v, 'reason': 'lặp đúng số tháng trước'})
    return flags


def gaps(rows: list) -> list:
    """Danh sách tháng thiếu giữa tháng đầu và tháng cuối có số."""
    have = [x['p'] for x in rows if x['v'] is not None]
    if not have:
        return []
    s = set(have)
    p, out = have[0], []
    while p < have[-1]:
        if p not in s:
            out.append(p)
        p = ce.month_add(p, 1)
    return out
