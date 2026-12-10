#!/usr/bin/env python3
"""Relative Strength ngành (SPEC_METHODOLOGY_V2 mục 8) - thăm dò hồi cứu, không nâng hạng bằng chứng.

Quy ước (đều ghi vào output):
  * Giá = chỉ số giá ngành (price return, vốn hóa), cuối tháng = phiên cuối tháng (VN-Index cũng là giá). Không có tổng lợi suất.
  * M12_1(s,t) = ln(P_s[t-1]/P_s[t-12]) - ln(V[t-1]/V[t-12]); quyết định SAU khi tháng t kết thúc, bỏ tháng t.
  * RS = 100*(rank_asc-1)/(N-1), ties lấy rank trung bình, N>=2. Thứ hạng x/N: 1 = mạnh nhất (rank min khi hòa).
  * Nhãn: E = (P_s[t+h]/P_s[t]-1) - (V[t+h]/V[t]-1) tính bằng điểm %, GROSS của phí (dùng cho IC).
    Danh mục: R_net = (1-0,15%)*(1+R)*(1-0,15%-0,1%)-1 cho mỗi cohort tháng (mua đủ ở t, bán đủ ở t+h, quay vòng 100% mỗi cohort);
    áp cùng chi phí cho rổ, rổ tất cả ngành và VN-Index; các cohort chồng lấn không bù trừ lệnh (bảo thủ).
  * Bootstrap theo KHỐI tháng liên tiếp (vector các ngành cùng tháng giữ nguyên, chỉ lấy mẫu chỉ số tháng).
"""
import datetime as dt
import hashlib
import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
INPUT_DIR = ROOT / 'data' / 'valuation-backtest' / 'input'
OUT_DIR = ROOT / 'data' / 'valuation-backtest'

H_MAIN, H_ALT = 6, 3
MIN_HISTORY_MONTHS = 36
MIN_SECTORS_IC = 5
MIN_SECTORS_PORT = 6
FEE_BUY, FEE_SELL, TAX_SELL = 0.0015, 0.0015, 0.001
N_BOOT = 2000
SEED = 20261210
SERIES_MONTHS = 60


# ---------------------------------------------------------------- toán
def avg_rank(vals):
    """Rank tăng dần 1..n, ties = rank trung bình."""
    v = np.asarray(vals, dtype=float)
    order = np.argsort(v, kind='mergesort')
    ranks = np.empty(len(v))
    i = 0
    while i < len(v):
        j = i
        while j + 1 < len(v) and v[order[j + 1]] == v[order[i]]:
            j += 1
        ranks[order[i:j + 1]] = (i + j) / 2.0 + 1.0
        i = j + 1
    return ranks


def rs_scores(m):
    """m: list/array M12_1 có thể chứa nan -> RS 0-100 (nan nếu M nan hoặc N<2)."""
    m = np.asarray(m, dtype=float)
    ok = np.isfinite(m)
    out = np.full(len(m), np.nan)
    n = int(ok.sum())
    if n < 2:
        return out
    out[ok] = 100.0 * (avg_rank(m[ok]) - 1.0) / (n - 1.0)
    return out


def rank_desc(m):
    """Thứ hạng 1 = mạnh nhất; hòa lấy hạng nhỏ nhất. Trả (ranks, N)."""
    m = np.asarray(m, dtype=float)
    ok = np.isfinite(m)
    out = np.full(len(m), np.nan)
    for i in np.where(ok)[0]:
        out[i] = 1 + int((m[ok] > m[i]).sum())
    return out, int(ok.sum())


def spearman(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    ok = np.isfinite(x) & np.isfinite(y)
    if ok.sum() < 3:
        return float('nan')
    rx, ry = avg_rank(x[ok]), avg_rank(y[ok])
    if rx.std() == 0 or ry.std() == 0:
        return float('nan')
    return float(np.corrcoef(rx, ry)[0, 1])


def m12_1(p, v, k):
    """M12_1 tại chỉ số tháng k: dùng p[k-1], p[k-12] (không dùng p[k] hay sau k)."""
    if k - 12 < 0:
        return float('nan')
    a, b, c, d = p[k - 1], p[k - 12], v[k - 1], v[k - 12]
    if not all(np.isfinite(z) and z > 0 for z in (a, b, c, d)):
        return float('nan')
    return math.log(a / b) - math.log(c / d)


def abs_12_1(p, k):
    if k - 12 < 0:
        return float('nan')
    a, b = p[k - 1], p[k - 12]
    if not (np.isfinite(a) and np.isfinite(b) and a > 0 and b > 0):
        return float('nan')
    return math.log(a / b)


def block_indices(T, block, rng):
    """Bootstrap khối trượt: các khối gồm `block` chỉ số tháng liên tiếp, ghép tới đủ T."""
    block = max(1, min(block, T))
    out = []
    while len(out) < T:
        s = int(rng.integers(0, T - block + 1))
        out.extend(range(s, s + block))
    return out[:T]


def block_boot_mean_ci(values, block, n_boot=N_BOOT, seed=SEED):
    v = np.asarray(values, dtype=float)
    T = len(v)
    if T < 3:
        return None
    rng = np.random.default_rng(seed)
    means = [float(v[block_indices(T, block, rng)].mean()) for _ in range(n_boot)]
    return [float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))]


def r4(x, nd=4):
    return None if x is None or not np.isfinite(x) else round(float(x), nd)


# ---------------------------------------------------------------- dữ liệu
def mkey(d):
    return int(d[:4]) * 12 + int(d[5:7]) - 1


def mlabel(k):
    return '%04d-%02d' % (k // 12, k % 12 + 1)


def month_ends(daily):
    """{mkey: (date, px, vni)} - phiên cuối tháng có giá (vni lấy giá trị hợp lệ cuối tháng, có thể None)."""
    res = {}
    for i, d in enumerate(daily['dates']):
        px = daily['px'][i]
        if px is None:
            continue
        k = mkey(d)
        vni = daily['vni'][i]
        prev = res.get(k)
        vni_keep = vni if vni is not None else (prev[2] if prev else None)
        res[k] = (d, px, vni_keep)
    return res


def last_complete_month(last_date):
    d = dt.date.fromisoformat(last_date)
    nxt = dt.date(d.year + (d.month == 12), d.month % 12 + 1, 1)
    return mkey(last_date) if (nxt - d).days <= 4 else mkey(last_date) - 1


def load_universe(input_dir=INPUT_DIR):
    """Chọn ngành: bỏ *_wi, thiếu daily, thiếu lịch sử, trùng chuỗi giá. Trả (sectors, excluded, asof_data)."""
    sectors, excluded, seen = {}, {}, {}
    last_date = None
    for f in sorted(Path(input_dir).glob('*.json')):
        key = f.stem
        if key.endswith('_wi'):
            excluded[key] = 'trùng nguồn (bản WiData của ngành đã có)'
            continue
        try:
            d = json.loads(f.read_text(encoding='utf-8'))
            daily = d['daily']
            me = month_ends(daily)
        except Exception as e:  # noqa: BLE001
            excluded[key] = 'không đọc được input: %s' % type(e).__name__
            continue
        if len(me) < MIN_HISTORY_MONTHS:
            excluded[key] = 'lịch sử < %d tháng' % MIN_HISTORY_MONTHS
            continue
        h = hashlib.md5(json.dumps(daily['px']).encode()).hexdigest()
        if h in seen:
            excluded[key] = 'chuỗi giá trùng với %s (chỉ tính một lần)' % seen[h]
            continue
        seen[h] = key
        sectors[key] = {'label': d.get('label') or key, 'me': me, 'basis': d.get('price_basis'),
                        'top1': d.get('monthly', {}).get('top1_ticker'), 'mdates': d.get('monthly', {}).get('dates')}
        ld = daily['dates'][-1]
        last_date = ld if last_date is None or ld > last_date else last_date
    return sectors, excluded, last_date


def build_panel(sectors, last_date):
    keys = sorted(sectors)
    kmin = min(min(s['me']) for s in sectors.values())
    kmax = last_complete_month(last_date)
    months = list(range(kmin, kmax + 1))
    P = np.full((len(keys), len(months)), np.nan)
    V = np.full(len(months), np.nan)
    vni_conflict = 0.0
    for si, key in enumerate(keys):
        for k, (d, px, vni) in sectors[key]['me'].items():
            if kmin <= k <= kmax:
                P[si, k - kmin] = px
                if vni is not None:
                    j = k - kmin
                    if np.isfinite(V[j]):
                        vni_conflict = max(vni_conflict, abs(V[j] / vni - 1))
                    else:
                        V[j] = vni
    return keys, months, P, V, vni_conflict


# ---------------------------------------------------------------- lõi
def compute_rs(P, V):
    """Trả M, RS, rank, N, abs theo [ngành, tháng]; chỉ dùng chỉ số <= k-1."""
    S, T = P.shape
    M = np.full((S, T), np.nan)
    A = np.full((S, T), np.nan)
    RS = np.full((S, T), np.nan)
    RK = np.full((S, T), np.nan)
    N = np.zeros(T, dtype=int)
    for k in range(T):
        for s in range(S):
            M[s, k] = m12_1(P[s], V, k)
            A[s, k] = abs_12_1(P[s], k)
        RS[:, k] = rs_scores(M[:, k])
        RK[:, k], N[k] = rank_desc(M[:, k])
    return M, A, RS, RK, N


def forward_excess(P, V, h):
    """E[s,k] = (P[k+h]/P[k]-1) - (V[k+h]/V[k]-1), điểm %, gross phí; nan nếu thiếu."""
    S, T = P.shape
    E = np.full((S, T), np.nan)
    R = np.full((S, T), np.nan)
    RV = np.full(T, np.nan)
    for k in range(T - h):
        if np.isfinite(V[k]) and np.isfinite(V[k + h]) and V[k] > 0:
            RV[k] = V[k + h] / V[k] - 1
        for s in range(S):
            if np.isfinite(P[s, k]) and np.isfinite(P[s, k + h]) and P[s, k] > 0:
                R[s, k] = P[s, k + h] / P[s, k] - 1
                if np.isfinite(RV[k]):
                    E[s, k] = 100.0 * (R[s, k] - RV[k])
    return E, R, RV


def net(r):
    return (1 - FEE_BUY) * (1 + r) * (1 - FEE_SELL - TAX_SELL) - 1


def calendar_blocks(months, vals):
    by = {}
    for k, v in zip(months, vals):
        by.setdefault(k // 12, []).append(v)
    return [{'block': str(y), 'mean': r4(np.mean(v)), 'n_months': len(v)} for y, v in sorted(by.items())]


def ic_stats(RS, E, months, h):
    S, T = RS.shape
    ks, ics, ns = [], [], []
    for k in range(T):
        if k + h >= T:
            continue
        ok = np.isfinite(RS[:, k]) & np.isfinite(E[:, k])
        if ok.sum() < MIN_SECTORS_IC:
            continue
        ic = spearman(RS[ok, k], E[ok, k])
        if np.isfinite(ic):
            ks.append(months[k]); ics.append(ic); ns.append(int(ok.sum()))
    if not ics:
        return {'mean': None, 'median': None, 'ci95': None, 'n_months': 0, 'n_sectors_median': None, 'by_block': []}, ks, ics
    out = {
        'h': h, 'mean': r4(np.mean(ics)), 'median': r4(np.median(ics)),
        'ci95': [r4(x) for x in block_boot_mean_ci(ics, h)] if len(ics) >= 3 else None,
        'ci95_block_x2': [r4(x) for x in block_boot_mean_ci(ics, 2 * h)] if len(ics) >= 3 else None,
        'ci_method': 'bootstrap khối tháng liên tiếp (độ dài h; độ nhạy 2h), %d lần, seed %d; vector các ngành cùng tháng giữ nguyên' % (N_BOOT, SEED),
        'n_months': len(ics), 'n_sectors_median': float(np.median(ns)),
        'share_positive': r4(np.mean([x > 0 for x in ics])),
        'by_block': calendar_blocks(ks, ics),
        'first_month': mlabel(ks[0]), 'last_month': mlabel(ks[-1]),
        'e_definition': 'hiệu lợi suất giá h tháng (điểm %) ngành - VN-Index, gross của phí',
        'label': 'Thăm dò hồi cứu',
    }
    return out, ks, ics


def portfolio(RS, P, V, months, h):
    S, T = RS.shape
    E, R, RV = forward_excess(P, V, h)
    rows = []
    for k in range(T - h):
        ok = np.isfinite(RS[:, k]) & np.isfinite(R[:, k])
        n = int(ok.sum())
        if n < MIN_SECTORS_PORT or not np.isfinite(RV[k]):
            continue
        rs = RS[ok, k]
        r = R[ok, k]
        n_top = max(1, int(round(n / 3.0)))
        cut = np.sort(rs)[::-1][n_top - 1]
        top = rs >= cut
        rows.append((months[k], net(r[top].mean()), net(r.mean()), net(RV[k]), int(top.sum()), n))
    if not rows:
        return None
    ks = [x[0] for x in rows]
    rt, ra, rv = (np.array([x[i] for x in rows]) for i in (1, 2, 3))

    def summ(a, b, name):
        ex = 100.0 * (a - b)
        res = {'name': name, 'n_windows_overlapping': len(ex), 'mean_net_excess_pp': r4(ex.mean(), 3),
               'median_net_excess_pp': r4(np.median(ex), 3), 'p_rel': r4(np.mean(ex > 0)),
               'p_abs': r4(np.mean(a > 0)), 'mean_win_pp': r4(ex[ex > 0].mean(), 3) if (ex > 0).any() else None,
               'mean_loss_pp': r4(ex[ex <= 0].mean(), 3) if (ex <= 0).any() else None}
        res['ci95'] = [r4(x, 3) for x in block_boot_mean_ci(ex, h)] if len(ex) >= 3 else None
        res['ci95_block_x2'] = [r4(x, 3) for x in block_boot_mean_ci(ex, 2 * h)] if len(ex) >= 3 else None
        no = ex[::h]  # cửa sổ không chồng lấn (mỗi h tháng một cohort, bắt đầu từ cohort đầu)
        res['n_windows_nonoverlap'] = len(no)
        res['mean_net_excess_nonoverlap_pp'] = r4(no.mean(), 3) if len(no) else None
        return res
    return {
        'h': h, 'n_cohorts': len(rows), 'first_cohort': mlabel(ks[0]), 'last_cohort': mlabel(ks[-1]),
        'n_top_median': float(np.median([x[4] for x in rows])), 'n_sectors_median': float(np.median([x[5] for x in rows])),
        'mean_net_return_pct': {'top_tercile': r4(100 * rt.mean(), 3), 'all_sectors': r4(100 * ra.mean(), 3), 'vnindex': r4(100 * rv.mean(), 3)},
        'top_vs_vnindex': summ(rt, rv, 'Tercile RS cao vs VN-Index'),
        'top_vs_all_sectors': summ(rt, ra, 'Tercile RS cao vs rổ tất cả ngành'),
        'all_sectors_vs_vnindex': summ(ra, rv, 'Rổ tất cả ngành vs VN-Index'),
        'cost_rule': 'mỗi cohort mua đủ tại t, bán đủ tại t+h: phí mua 0,15% + phí bán 0,15% + thuế bán 0,1% = 0,40% vốn mỗi cohort; áp cùng cho rổ, rổ tất cả ngành và VN-Index; không bù trừ lệnh giữa cohort chồng lấn',
        'label': 'Thăm dò hồi cứu',
    }


def run(input_dir=INPUT_DIR, out_dir=OUT_DIR):
    sectors, excluded, last_date = load_universe(input_dir)
    if len(sectors) < 2:
        raise RuntimeError('universe < 2 ngành')
    keys, months, P, V, vni_conflict = build_panel(sectors, last_date)
    M, A, RS, RK, N = compute_rs(P, V)
    T = len(months)
    tl = T - 1
    ic, topn, ic_series = {}, {}, {}
    for h in (H_MAIN, H_ALT):
        E, _, _ = forward_excess(P, V, h)
        ic[str(h)], ks, ics = ic_stats(RS, E, months, h)
        ic_series[str(h)] = {'dates': [mlabel(k) for k in ks[-SERIES_MONTHS:]], 'ic': [r4(x) for x in ics[-SERIES_MONTHS:]]}
        topn[str(h)] = portfolio(RS, P, V, months, h)
    first_series = max(0, T - SERIES_MONTHS)
    sec_out = {}
    for si, key in enumerate(keys):
        cur = None
        if np.isfinite(RS[si, tl]):
            cur = {'rs': r4(RS[si, tl], 1), 'rank': int(RK[si, tl]), 'n': int(N[tl]), 'active_12_1': r4(M[si, tl]),
                   'abs_12_1': r4(A[si, tl]), 'breadth': None, 'rs_ex_top1': None}
        sec_out[key] = {'label': sectors[key]['label'], 'current': cur, 'series': {
            'dates': [mlabel(months[j]) for j in range(first_series, T)],
            'rs': [r4(RS[si, j], 1) for j in range(first_series, T)],
            'active': [r4(M[si, j]) for j in range(first_series, T)],
            'rank': [None if not np.isfinite(RK[si, j]) else int(RK[si, j]) for j in range(first_series, T)],
            'n': [int(N[j]) for j in range(first_series, T)]}}
    nvalid = [int(x) for x in N[N >= 2]]
    out = {
        'schema': 1, 'asof': mlabel(months[-1]), 'data_last_date': last_date, 'price_basis': 'price_return',
        'built_at': dt.datetime.now().replace(microsecond=0).isoformat(),
        'method': {'rs': 'RS = 100*(rank_asc-1)/(N-1), ties trung bình; M12_1 = ln(P[t-1]/P[t-12]) ngành - ln(V[t-1]/V[t-12]) VN-Index; quyết định sau khi tháng t kết thúc',
                   'universe_rule': 'ngành có >= %d tháng lịch sử, bỏ *_wi và chuỗi giá trùng; N_t = số ngành có đủ M12_1 tại tháng t' % MIN_HISTORY_MONTHS,
                   'horizons': {'main': H_MAIN, 'alt': H_ALT}, 'tercile': 'top round(N/3) ngành theo RS (gồm hòa), cân đều, cần N>=%d' % MIN_SECTORS_PORT,
                   'breadth_rs_ex_top1': 'null: input chưa có giá từng mã / chuỗi mã lớn nhất'},
        'evidence': {'ladder': 'exploratory_retro', 'label': 'Thăm dò hồi cứu', 'criteria_locked': False,
                     'note': 'Dữ liệu đã được xem khi thiết kế; không nâng hạng; kết quả không dương/không có ý nghĩa là hợp lệ.'},
        'universe': keys, 'n_sectors': len(keys), 'excluded': excluded,
        'sectors': sec_out, 'ic': ic, 'ic_series': ic_series, 'topn': topn,
        'data_quality': {
            'price_basis': 'price_return (chỉ số giá vốn hóa ngành, không gồm cổ tức); VN-Index là chỉ số giá; không trộn với tổng lợi suất',
            'survivorship': 'chưa dò: rổ ngành theo input (đã gồm mã hủy niêm yết nếu input có), chưa kiểm tra đầy đủ',
            'n_sectors_per_month': {'min': min(nvalid), 'median': float(np.median(nvalid)), 'max': max(nvalid), 'first_month_with_rs': mlabel(months[int(np.argmax(N >= 2))])},
            'vnindex_gap': 'VN-Index thiếu ở một số ngày trong input: dùng giá trị hợp lệ cuối cùng trong tháng; tháng không có -> bỏ',
            'vnindex_cross_file_max_rel_diff': r4(vni_conflict, 6),
            'overlap': 'các ngành có thể chia sẻ mã (vd BĐS, KCN, xây dựng); universe không loại trùng mã',
            'ic_autocorrelation': 'IC hằng tháng chồng lấn h tháng nên tự tương quan; CI dùng bootstrap khối, số tháng không phải số quan sát độc lập',
            'fees': 'IC gross phí; danh mục net phí (xem topn.cost_rule)'}}
    out_dir = Path(out_dir)
    blob = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    (out_dir / 'rs.json').write_text(blob, encoding='utf-8')
    (out_dir / 'rs.js').write_text('window.VALUATION_RS = ' + blob + ';\n', encoding='utf-8')
    return out, len(blob.encode('utf-8'))
