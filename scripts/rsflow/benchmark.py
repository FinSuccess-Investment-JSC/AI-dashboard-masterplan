"""Chỉ số ngành (vốn hóa có trần), EW, leave-one-out, chỉ số nhóm. PIT: trọng số theo vốn hóa phiên cuối tuần trước,
thành viên = mã đạt thanh khoản ở cuối tuần trước. Lợi suất ngày gia quyền, mã thiếu lợi suất ngày đó -> chuẩn hóa lại trọng số."""
from __future__ import annotations
import numpy as np
import pandas as pd


def cap_weights(mc: np.ndarray, mask: np.ndarray, cap: float) -> np.ndarray:
    """Trọng số vốn hóa có trần (phân bổ lại lặp). n*cap<1 thì trần vô nghĩa -> dùng 1/n (đều)."""
    w = np.zeros(len(mc)); idx = np.where(mask)[0]; n = len(idx)
    if n == 0:
        return w
    cap = max(cap, 1.0 / n)
    x = mc[idx] / mc[idx].sum(); fixed = np.zeros(n, bool)
    for _ in range(n + 1):
        over = (x > cap + 1e-12) & ~fixed
        if not over.any():
            break
        x[over] = cap; fixed |= over
        rest = 1 - cap * fixed.sum(); free = ~fixed
        if free.sum() == 0 or rest <= 0:
            break
        x[free] = x[free] / x[free].sum() * rest
    w[idx] = x
    return w


def build(R: pd.DataFrame, mcap_prev: pd.DataFrame, elig_prev: pd.DataFrame, wk, last_pos, in_index: dict,
          fgroup_members: dict, fgroup_of: dict, cap: float, min_members: int = 3):
    """Trả dict: ret (DataFrame ngày x cột), level_w (tuần), n (số thành viên theo tuần), fb (tuần x mã: dùng fallback nhóm)."""
    tick = list(R.columns); n = len(tick); nw = len(mcap_prev)
    gids = list(fgroup_members)
    cols = ['sector', 'ew'] + [f'loo:{t}' for t in tick] + [f'grp:{g}' for g in gids] + [f'gloo:{t}' for t in tick]
    K = len(cols)
    inidx = np.array([bool(in_index[t]) for t in tick])
    gmask = {g: np.array([t in fgroup_members[g] and in_index[t] for t in tick]) for g in gids}
    Rz = np.nan_to_num(R.to_numpy()); M = (~np.isnan(R.to_numpy())).astype(float)
    ret = np.full((len(R), K), np.nan)
    ncnt = np.zeros((nw, K)); fb = np.zeros((nw, n), bool)
    for k in range(nw):
        rows = np.where(wk == k)[0]
        mc = mcap_prev.iloc[k].to_numpy(float)
        ok = elig_prev.iloc[k].to_numpy(bool) & (np.nan_to_num(mc, nan=0) > 0)
        mem = ok & inidx
        W = np.zeros((n, K))
        W[:, 0] = cap_weights(np.nan_to_num(mc), mem, cap); ncnt[k, 0] = mem.sum()
        W[:, 1] = mem / max(mem.sum(), 1); ncnt[k, 1] = mem.sum()
        for j in range(n):
            m = mem.copy(); m[j] = False
            ncnt[k, 2 + j] = m.sum(); W[:, 2 + j] = cap_weights(np.nan_to_num(mc), m, cap)
        for gi, g in enumerate(gids):
            m = mem & gmask[g]; c = 2 + n + gi
            ncnt[k, c] = m.sum(); W[:, c] = cap_weights(np.nan_to_num(mc), m, cap)
        for j in range(n):
            m = mem & gmask[fgroup_of[tick[j]]]; m[j] = False
            c = 2 + n + len(gids) + j
            if m.sum() >= min_members:
                ncnt[k, c] = m.sum(); W[:, c] = cap_weights(np.nan_to_num(mc), m, cap)
            else:                                  # nhóm quá nhỏ -> dùng LOO toàn ngành
                fb[k, j] = True; ncnt[k, c] = ncnt[k, 2 + j]; W[:, c] = W[:, 2 + j]
        num = Rz[rows] @ W; den = M[rows] @ W
        r = np.where(den > 1e-12, num / np.where(den > 1e-12, den, 1), np.nan)
        r[:, ncnt[k] < min_members] = np.nan
        ret[rows] = r
    ret = pd.DataFrame(ret, index=R.index, columns=cols)
    lvl = (1 + ret.fillna(0)).cumprod() * 100
    lw = lvl.iloc[last_pos].reset_index(drop=True)
    lw = lw.where(ncnt >= min_members)
    return {'ret': ret, 'level_w': lw, 'n': pd.DataFrame(ncnt, columns=cols), 'fb': pd.DataFrame(fb, columns=tick)}
