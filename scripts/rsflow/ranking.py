"""Xếp hạng phần trăm cắt ngang tại tuần t: 100·(rank−1)/(N−1), rank trung bình khi hòa, làm tròn nguyên."""
from __future__ import annotations
import numpy as np
import pandas as pd
from scipy.stats import rankdata


def pct_of(vals: np.ndarray):
    """vals: mảng chỉ gồm mã đủ điều kiện có điểm. Trả mảng phần trăm (nguyên) hoặc None nếu N<2."""
    n = len(vals)
    if n < 2:
        return None
    r = rankdata(vals, method='average')
    return np.floor(100 * (r - 1) / (n - 1) + 0.5)


def rank_scope(score: pd.DataFrame, elig: pd.DataFrame, complete, groups: dict, min_group: int):
    """Trả (pct_sector, pct_group, n_sector Series, n_group dict) ; tuần chưa hoàn tất -> pct null (n vẫn đếm)."""
    nw, tick = score.shape[0], list(score.columns)
    ps = pd.DataFrame(np.nan, index=score.index, columns=tick); pg = ps.copy()
    n = pd.Series(0, index=score.index, dtype=int); ng = {g: n.copy() for g in groups}
    S = score.to_numpy(float); E = elig.to_numpy(bool)
    for k in range(nw):
        ok = E[k] & ~np.isnan(S[k]); n.iloc[k] = ok.sum()
        if complete[k] and ok.sum() >= 2:
            idx = np.where(ok)[0]; ps.iloc[k, idx] = pct_of(S[k, idx])
        for g, mem in groups.items():
            gi = np.array([i for i in np.where(ok)[0] if tick[i] in mem], int)
            ng[g].iloc[k] = len(gi)
            if complete[k] and len(gi) >= min_group:
                pg.iloc[k, gi] = pct_of(S[k, gi])
    return ps, pg, n, ng
