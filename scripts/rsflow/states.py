"""Trạng thái quan sát A/B/C/D (không phải khuyến nghị). Cần điều kiện đúng 2 tuần hoàn tất liên tiếp."""
from __future__ import annotations
import numpy as np
import pandas as pd


def compute_states(rs_level: pd.DataFrame, pct: pd.DataFrame, rts_ema3: pd.DataFrame,
                   cmf20: pd.DataFrame, complete: pd.Series) -> pd.DataFrame:
    comp = np.asarray(complete, dtype=bool)
    rs = rs_level.astype(float)
    pc = pct.reindex_like(rs).astype(float)
    rt = rts_ema3.reindex_like(rs).astype(float)
    cm = cmf20.reindex_like(rs).astype(float)
    with np.errstate(all='ignore'):
        rs4 = rs / rs.shift(4) - 1
        rs13 = rs / rs.shift(13) - 1
    dpct4 = pc - pc.shift(4)
    dcmf4 = cm - cm.shift(4)
    rt_prev = rt.shift(1)
    needed = [rs4, rs13, dpct4, rt, rt_prev, cm, dcmf4]
    v = np.ones(rs.shape, dtype=bool)
    for x in needed:
        v &= x.notna().to_numpy()
    rs4a, rs13a, dp, rta, rtp, cma, dc = [x.to_numpy(float) for x in (rs4, rs13, dpct4, rt, rt_prev, cm, dcmf4)]
    with np.errstate(invalid='ignore'):
        A = (rs4a > 0) & (dp >= 10) & (rta > 1) & (rta > rtp) & ((cma > 0) | (dc > 0))
        B = ((np.abs(rs4a) <= 0.02) | ((rs13a < 0) & (rs4a > 0))) & (rta > rtp) & (rta > 1) & (dc > 0)
        C = (rs4a > 0) & (rs13a > 0) & (((rta < rtp) & (rta < 1)) | ((cma < 0) & (dc < 0)))
        D = (rs4a < 0) & (rta > 1) & (cma < 0)
    n = rs.shape[0]
    cflag = comp[:, None]
    ok = v & cflag
    out = np.full(rs.shape, None, dtype=object)
    for i in range(1, n):
        both = ok[i] & ok[i - 1]
        for name, M in (('B', B), ('A', A), ('C', C), ('D', D)):   # ghi theo thứ tự ngược ưu tiên: D ghi cuối
            hit = both & M[i] & M[i - 1]
            out[i, hit] = name
    df = pd.DataFrame(out, index=rs.index, columns=rs.columns, dtype=object)
    return df.astype(object).where(df.notna(), None)   # thiếu = None (không phải NaN)
