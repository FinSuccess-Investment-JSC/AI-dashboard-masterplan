# -*- coding: utf-8 -*-
"""Thư viện tính toán chung cho Sector Intelligence (EMA, Z, composite, xếp hạng, hysteresis).

Quy ước:
- Chuỗi = list[float|None]; None = thiếu số liệu. Không hàm nào điền 0 hoặc nội suy.
- Mọi phép tính tại tuần t chỉ dùng dữ liệu <= t (không look-ahead).
- Độ lệch chuẩn dùng dạng tổng thể (chia n, ddof=0), thống nhất giữa Python và JS.
- Bản JS cùng công thức: Sector-Intelligence/app/si-derive.js.
"""
import math

ROBUST_K = 0.67449


def _ok(x):
    return x is not None and not (isinstance(x, float) and math.isnan(x))


def ema(series, n, gap_restart=2):
    """EMA(t)=a*X(t)+(1-a)*EMA(t-1), a=2/(n+1). Đầu vào None -> đầu ra None (không nội suy).
    Nếu khoảng trống liên tiếp > gap_restart tuần thì EMA khởi động lại từ giá trị hợp lệ kế tiếp
    (EMA=X). Khoảng trống <= gap_restart: tiếp tục từ EMA trước đó."""
    a = 2.0 / (n + 1)
    out, prev, gap = [], None, 0
    for x in series:
        if not _ok(x):
            out.append(None)
            gap += 1
            continue
        if prev is None or gap > gap_restart:
            prev = float(x)
        else:
            prev = a * x + (1 - a) * prev
        gap = 0
        out.append(prev)
    return out


def _window_apply(series, n, fn, min_obs=None):
    min_obs = n if min_obs is None else min_obs
    out = []
    for t in range(len(series)):
        w = [v for v in series[max(0, t - n + 1):t + 1] if _ok(v)]
        out.append(fn(w) if len(w) >= min_obs and _ok(series[t]) else None)
    return out


def _median(w):
    s = sorted(w)
    m = len(s) // 2
    return s[m] if len(s) % 2 else (s[m - 1] + s[m]) / 2.0


def sma(series, n):
    """SMA n tuần (trailing); cần đủ n giá trị hợp lệ trong cửa sổ, nếu không -> None."""
    return _window_apply(series, n, lambda w: sum(w) / len(w))


def rolling_median(series, n):
    """Trung vị trượt n tuần (trailing); cần đủ n giá trị hợp lệ, nếu không -> None."""
    return _window_apply(series, n, _median)


def _mean_std(w):
    m = sum(w) / len(w)
    return m, math.sqrt(sum((v - m) ** 2 for v in w) / len(w))


def _mad(w, med):
    return _median([abs(v - med) for v in w])


def _xs(matrix, min_sectors, robust):
    keys = list(matrix)
    if not keys:
        return {}
    L = max(len(matrix[k]) for k in keys)
    out = {k: [None] * L for k in keys}
    for t in range(L):
        vals = {k: matrix[k][t] for k in keys if t < len(matrix[k]) and _ok(matrix[k][t])}
        if len(vals) < min_sectors:
            continue
        w = list(vals.values())
        if robust:
            med = _median(w)
            sc = _mad(w, med)
            if sc == 0:
                continue
            for k, v in vals.items():
                out[k][t] = ROBUST_K * (v - med) / sc
        else:
            m, sd = _mean_std(w)
            if sd == 0:
                continue
            for k, v in vals.items():
                out[k][t] = (v - m) / sd
    return out


def xs_zscore(matrix_by_key, min_sectors=8):
    """Z cắt ngang: tại mỗi tuần, Z=(X-Mean)/Std trên MỌI ngành có số liệu (truyền vào toàn bộ
    ngành đủ điều kiện, không chỉ tập hiển thị). Dưới min_sectors ngành, hoặc Std=0 -> None.
    Trả {key:[...]}."""
    return _xs(matrix_by_key, min_sectors, False)


def xs_robust_z(matrix_by_key, min_sectors=8):
    """Robust Z cắt ngang: 0.67449*(X-Median)/MAD. MAD=0 hoặc thiếu ngành -> None."""
    return _xs(matrix_by_key, min_sectors, True)


def _ts(series, window, min_obs, robust):
    out = []
    for t in range(len(series)):
        if not _ok(series[t]):
            out.append(None)
            continue
        w = [v for v in series[max(0, t - window + 1):t + 1] if _ok(v)]
        if len(w) < min_obs:
            out.append(None)
            continue
        if robust:
            med = _median(w)
            sc = _mad(w, med)
            out.append(None if sc == 0 else ROBUST_K * (series[t] - med) / sc)
        else:
            m, sd = _mean_std(w)
            out.append(None if sd == 0 else (series[t] - m) / sd)
    return out


def ts_zscore(series, window=52, min_obs=26):
    """Z chuỗi thời gian: (X-RollMean)/RollStd trên cửa sổ trailing `window` tuần (gồm tuần t),
    cần >= min_obs giá trị hợp lệ; Std=0 -> None. Khác khái niệm với Z cắt ngang."""
    return _ts(series, window, min_obs, False)


def ts_robust_z(series, window=52, min_obs=26):
    """Robust Z chuỗi thời gian: 0.67449*(X-RollMedian)/RollMAD; MAD=0 -> None."""
    return _ts(series, window, min_obs, True)


def log_transform_pos(series):
    """ln(x) cho biến dương lệch (vd GTGD); x<=0 hoặc None -> None."""
    return [math.log(x) if _ok(x) and x > 0 else None for x in series]


def winsorize(series, lo, hi):
    """Chặn giá trị về [lo,hi] (ngưỡng tuyệt đối do người gọi cấp, tránh look-ahead).
    CHỈ dùng cho chuỗi derived và phải ghi chú; không loại outlier thật khỏi raw. None giữ None."""
    return [None if not _ok(x) else min(max(x, lo), hi) for x in series]


def composite(z_by_horizon, weights):
    """Tổng hợp đa kỳ: sum(w_h*Z_h). Thiếu BẤT KỲ thành phần nào tại tuần t -> None
    (không đổi trọng số âm thầm). z_by_horizon={'4W':[..],..}, weights={'4W':0.2,..}."""
    hs = list(weights)
    L = max(len(z_by_horizon[h]) for h in hs)
    out = []
    for t in range(L):
        vs = [z_by_horizon[h][t] if t < len(z_by_horizon[h]) else None for h in hs]
        out.append(None if any(not _ok(v) for v in vs)
                   else sum(weights[h] * v for h, v in zip(hs, vs)))
    return out


def xs_rank(values, ties="min"):
    """Hạng cắt ngang, 1 = giá trị cao nhất. values: list hoặc dict (None -> None).
    ties='min' (hạng thấp nhất của nhóm đồng hạng) hoặc 'avg' (hạng trung bình)."""
    isd = isinstance(values, dict)
    keys = list(values) if isd else list(range(len(values)))
    valid = [(k, values[k]) for k in keys if _ok(values[k])]
    res = {k: None for k in keys}
    for k, v in valid:
        gt = sum(1 for _, u in valid if u > v)
        eq = sum(1 for _, u in valid if u == v)
        res[k] = gt + 1 if ties == "min" else gt + (eq + 1) / 2.0
    return res if isd else [res[k] for k in keys]


def xs_pct_rank(values):
    """Phân vị xếp hạng 0..1 (1 = cao nhất) = (n - hạng_avg)/(n-1); n<2 -> None."""
    avg = xs_rank(values, "avg")
    items = avg.values() if isinstance(avg, dict) else avg
    n = sum(1 for r in items if r is not None)
    f = lambda r: None if r is None or n < 2 else (n - r) / (n - 1)
    return {k: f(r) for k, r in avg.items()} if isinstance(avg, dict) else [f(r) for r in avg]


def momentum(series, k=4):
    """Momentum = X(t)-X(t-k); thiếu một đầu -> None."""
    return [series[t] - series[t - k] if t >= k and _ok(series[t]) and _ok(series[t - k]) else None
            for t in range(len(series))]


def acceleration(series, k=4):
    """Gia tốc = thay đổi của momentum: M(t)-M(t-k) với M=momentum(series,k)."""
    return momentum(momentum(series, k), k)


def hysteresis_state(raw_states, confirm=2):
    """Lọc trạng thái có xác nhận: trạng thái chính thức chỉ đổi khi trạng thái thô mới xuất hiện
    `confirm` tuần liên tiếp (đổi có hiệu lực tại tuần xác nhận, không hồi tố). Trạng thái hợp lệ đầu
    tiên được nhận ngay. Tuần None -> đầu ra None và đặt lại chuỗi (trạng thái, ứng viên).
    Trả (states, durations): durations = số tuần liên tiếp ở trạng thái chính thức (tuần đầu = 1)."""
    st, du = [], []
    cur, cand, cnt, d = None, None, 0, 0
    for r in raw_states:
        if r is None:
            cur, cand, cnt, d = None, None, 0, 0
            st.append(None); du.append(None)
            continue
        if cur is None:
            cur, cand, cnt, d = r, None, 0, 1
        elif r == cur:
            cand, cnt, d = None, 0, d + 1
        else:
            cnt = cnt + 1 if r == cand else 1
            cand = r
            if cnt >= confirm:
                cur, cand, cnt, d = r, None, 0, 1
            else:
                d += 1
        st.append(cur); du.append(d)
    return st, du


def state_duration(states):
    """Độ dài chuỗi liên tiếp cùng trạng thái tại mỗi tuần (None -> None, đặt lại)."""
    out, prev, d = [], None, 0
    for s in states:
        if s is None:
            prev, d = None, 0
            out.append(None)
            continue
        d = d + 1 if s == prev else 1
        prev = s
        out.append(d)
    return out


def z_band(z):
    """Nhãn vùng Z (mô tả, không phải vùng mua/bán): >2 Vượt trội; 1..2 Mạnh; 0..1 Trên trung bình;
    -1..0 Dưới trung bình; -2..-1 Yếu; <-2 Đặc biệt yếu. None -> None."""
    if not _ok(z):
        return None
    if z > 2: return "Vượt trội"
    if z >= 1: return "Mạnh"
    if z >= 0: return "Trên trung bình"
    if z >= -1: return "Dưới trung bình"
    if z >= -2: return "Yếu"
    return "Đặc biệt yếu"
