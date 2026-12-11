"""Điểm sức mạnh tương đối đa khung: Σ w·[log(P_t/P_{t-k}) − log(B_t/B_{t-k})], cần đủ mọi khung."""
from __future__ import annotations
import numpy as np
import pandas as pd


def score(P: pd.DataFrame, B, horizons, weights) -> pd.DataFrame:
    lp = np.log(P.where(P > 0))
    lb = np.log(B.where(B > 0)) if isinstance(B, pd.Series) else np.log(B.where(B > 0))
    out = 0
    for h, w in zip(horizons, weights):
        d = lp - lp.shift(h)
        db = lb - lb.shift(h)
        d = d.sub(db, axis=0) if isinstance(B, pd.Series) else d - db
        out = out + w * d             # NaN lan truyền -> thiếu 1 khung là null
    return out
