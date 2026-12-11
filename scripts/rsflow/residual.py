"""Động lượng phần dư (residual momentum), out-of-sample: hồi quy cửa sổ 252 phiên kết thúc t-1 áp cho ngày t.
r_i = α + βm·r_m + βs·f_s + ε. Nhân tố ngành trực giao hóa f_s = phần dư của LOO ngành theo r_m: không gian hồi quy
span{1,r_m,f_s} = span{1,r_m,LOO} nên ε giống hệt -> hồi quy trực tiếp trên [1,r_m,LOO] bằng tổng cộng dồn (vector hóa)."""
from __future__ import annotations
import numpy as np
import pandas as pd


def daily_resid(R: np.ndarray, rm: np.ndarray, loo: np.ndarray, window: int, min_obs: int):
    T, n = R.shape
    eps = np.full((T, n), np.nan); sig = np.full((T, n), np.nan)
    lo = np.maximum(np.arange(T) - window, 0)
    for j in range(n):
        y, x1, x2 = R[:, j], rm, loo[:, j]
        v = ~(np.isnan(y) | np.isnan(x1) | np.isnan(x2))
        F = np.column_stack([v * 1.0, np.where(v, x1, 0), np.where(v, x2, 0)]); yy = np.where(v, y, 0)
        def wsum(a):                                    # tổng cửa sổ [t-window, t-1]
            C = np.concatenate([np.zeros((1,) + a.shape[1:]), np.cumsum(a, 0)])
            return C[np.arange(T)] - C[lo]
        A = wsum(np.einsum('ti,tj->tij', F, F).reshape(T, 9)).reshape(T, 3, 3)
        b = wsum(F * yy[:, None]); s2 = wsum(yy * yy); cnt = A[:, 0, 0]
        ok = cnt >= min_obs
        if not ok.any():
            continue
        Ao = A[ok] + 1e-12 * np.eye(3); bo = b[ok]
        try:
            beta = np.linalg.solve(Ao, bo[..., None])[..., 0]
        except np.linalg.LinAlgError:
            continue
        ssr = np.maximum(s2[ok] - (beta * bo).sum(1), 0)
        sg = np.sqrt(ssr / (cnt[ok] - 3))
        pred = (beta * np.column_stack([np.ones(T), np.where(v, x1, 0), np.where(v, x2, 0)])[ok]).sum(1)
        e = y[ok] - pred
        idx = np.where(ok)[0]
        e = np.where(v[ok], e, np.nan)
        eps[idx, j] = e; sig[idx, j] = sg
    return eps, sig


def multi_z(eps: np.ndarray, sig: np.ndarray, first, last, horizons, weights, winsor, min_valid=0.6):
    """z đa khung theo tuần: Σε / (σ·√n_hợp_lệ), winsorize ±winsor, tổng hợp theo trọng số; thiếu 1 khung -> null."""
    nw, n = len(last), eps.shape[1]
    ev = np.nan_to_num(eps); cv = (~np.isnan(eps)).astype(float)
    CE = np.vstack([np.zeros((1, n)), np.cumsum(ev, 0)]); CV = np.vstack([np.zeros((1, n)), np.cumsum(cv, 0)])
    comp = np.zeros((nw, n)); Z = {}
    for h, w in zip(horizons, weights):
        z = np.full((nw, n), np.nan)
        for k in range(h - 1, nw):
            a, b = first[k - h + 1], last[k]
            nd = b - a + 1
            se = CE[b + 1] - CE[a]; nv = CV[b + 1] - CV[a]
            s = sig[b]
            good = (nv >= min_valid * nd) & (nv > 0) & (s > 0)
            z[k] = np.where(good, se / (np.where(good, s, 1) * np.sqrt(np.where(good, nv, 1))), np.nan)
        z = np.clip(z, -winsor, winsor)
        comp = comp + w * z
        Z[h] = z
    return comp
