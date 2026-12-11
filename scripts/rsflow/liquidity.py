"""Điều kiện thanh khoản PIT theo từng ngày (chỉ dùng dữ liệu đến hết ngày t)."""
from __future__ import annotations
import numpy as np
import pandas as pd


def eligible_daily(d: dict, cfg: dict) -> pd.DataFrame:
    L = cfg['liquidity']; w = L['adtv_window']
    traded = d['traded']
    val = d['nmValue'].fillna(0.0)                       # phiên không giao dịch tính 0 khi lấy median
    adtv = val.rolling(w, min_periods=w).median()
    tr = traded.astype(float).rolling(w, min_periods=w).mean()
    flat = (traded & (d['close'] == d['close'].shift(1))).astype(float)
    ntr = traded.astype(float).rolling(w, min_periods=w).sum()
    flat_r = flat.rolling(w, min_periods=w).sum() / ntr.where(ntr > 0)
    # số phiên kể từ phiên giao dịch đầu tiên có trong dữ liệu
    anyt = traded.cummax().to_numpy()
    first = np.where(traded.to_numpy().any(0), traded.to_numpy().argmax(0), 10**9)
    sess = pd.DataFrame(np.arange(len(traded))[:, None] - first[None, :] + 1, index=traded.index, columns=traded.columns)
    sess = sess.where(anyt)
    ok = (sess >= L['min_history_sessions']) & (adtv >= L['min_median_adtv_vnd']) & (tr >= L['min_traded_ratio']) & (flat_r <= L['max_flat_ratio'])
    return ok.fillna(False).astype(bool)
