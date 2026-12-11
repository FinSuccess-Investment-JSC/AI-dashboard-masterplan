"""Dòng tiền theo tuần: tỷ trọng GTGD (RTS) và vòng quay theo vốn hóa (RTurn). Hàm thuần, point-in-time."""
from __future__ import annotations
import warnings
import numpy as np
import pandas as pd


def _baseline_median(df: pd.DataFrame, complete: np.ndarray, n: int, min_obs: int) -> pd.DataFrame:
    """Median của tối đa n tuần HOÀN TẤT liền trước tuần t (loại trừ t); cần >= min_obs quan sát."""
    vals = df.to_numpy(float)
    out = np.full(vals.shape, np.nan)
    comp_idx = np.flatnonzero(complete)
    for i in range(vals.shape[0]):
        prev = comp_idx[comp_idx < i][-n:]
        if len(prev) == 0:
            continue
        w = vals[prev, :]
        cnt = np.sum(~np.isnan(w), axis=0)
        with np.errstate(all='ignore'), warnings.catch_warnings():
            warnings.simplefilter('ignore')
            med = np.nanmedian(np.where(np.isnan(w), np.nan, w), axis=0) if np.any(cnt) else np.full(vals.shape[1], np.nan)
        med[cnt < min_obs] = np.nan
        out[i] = med
    return pd.DataFrame(out, index=df.index, columns=df.columns)


def _ema_reset(df: pd.DataFrame, span: int) -> pd.DataFrame:
    """EMA(span, adjust=False); trống >= 2 tuần liên tiếp thì reset (không nối qua khoảng trống dài)."""
    a = 2.0 / (span + 1)
    vals = df.to_numpy(float)
    out = np.full(vals.shape, np.nan)
    for j in range(vals.shape[1]):
        st = np.nan
        gap = 0
        for i in range(vals.shape[0]):
            v = vals[i, j]
            if np.isnan(v):
                gap += 1
                if gap >= 2:
                    st = np.nan
                continue
            gap = 0
            st = v if np.isnan(st) else a * v + (1 - a) * st
            out[i, j] = st
    return pd.DataFrame(out, index=df.index, columns=df.columns)


def compute_flow(weekly_val: pd.DataFrame, sessions: pd.Series, mcap_prev: pd.DataFrame,
                 complete: pd.Series, cfg: dict) -> dict:
    fc = cfg.get('flow', {})
    n = int(fc.get('median_weeks', 26))
    min_obs = int(fc.get('min_median_obs', 13))
    span = int(fc.get('ema_weeks', 3))
    comp = np.asarray(complete, dtype=bool)

    # share: tỷ trọng trong tổng GTGD các mã đang có dữ liệu tuần đó
    tot = weekly_val.sum(axis=1, min_count=1)
    tot = tot.where(tot > 0)
    share = weekly_val.div(tot, axis=0)

    med_s = _baseline_median(share, comp, n, min_obs)
    rts = share / med_s.where(med_s > 0)
    rts_ema3 = _ema_reset(rts, span)

    # vòng quay = (GTGD/phiên) / vốn hóa cuối tuần trước
    sess = pd.Series(sessions).astype(float).where(lambda s: s > 0)
    mc = mcap_prev.where(mcap_prev > 0)
    turn = weekly_val.div(sess.values, axis=0) / mc
    med_t = _baseline_median(turn, comp, n, min_obs)
    rturn = turn / med_t.where(med_t > 0)
    rturn_ema3 = _ema_reset(rturn, span)
    return {'share': share, 'rts': rts, 'rts_ema3': rts_ema3, 'turn': turn, 'rturn': rturn, 'rturn_ema3': rturn_ema3}
