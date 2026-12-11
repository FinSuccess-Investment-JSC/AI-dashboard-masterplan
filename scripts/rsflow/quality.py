"""Chất lượng thanh khoản / dữ liệu theo mã tại phiên cuối. Hàm thuần."""
from __future__ import annotations
import numpy as np
import pandas as pd


def _metrics(daily: dict, cfg: dict) -> dict:
    lq = cfg['liquidity']
    w = int(lq.get('adtv_window', 60))
    val = daily['nmValue']
    traded = daily['nmVolume'].fillna(0) > 0
    close = daily['close']
    res = {}
    for t in val.columns:
        tr = traded[t]
        nt = int(tr.sum())
        if nt == 0:
            res[t] = None
            continue
        v = val[t].where(tr, 0.0).fillna(0.0)
        last20, last60 = v.iloc[-20:], v.iloc[-w:]
        tr60 = tr.iloc[-w:]
        c = close[t].where(tr)
        prev = c.ffill().shift(1)
        flat = ((c == prev) & c.notna() & prev.notna()).iloc[-w:]
        n_tr60 = int(tr60.sum())
        res[t] = {'adtv20': float(last20.mean()), 'adtv60': float(last60.mean()), 'med60': float(last60.median()),
                  'traded60': n_tr60 / w, 'flat60': (float(flat.sum()) / n_tr60) if n_tr60 else None, 'sessions': nt}
    return res


def _eligible(m: dict, lq: dict, thr: float) -> bool:
    return bool(m and m['sessions'] >= lq['min_history_sessions'] and m['med60'] >= thr
                and m['traded60'] >= lq['min_traded_ratio'] and m['flat60'] is not None and m['flat60'] <= lq['max_flat_ratio'])


def compute_quality(daily: dict, cfg: dict) -> dict:
    lq = cfg['liquidity']
    out = {}
    for t, m in _metrics(daily, cfg).items():
        if m is None:
            out[t] = {'adtv20': None, 'adtv60': None, 'traded60': None, 'flat60': None, 'sessions': 0, 'flags': ['short_history']}
            continue
        f = []
        if m['med60'] < lq['min_median_adtv_vnd']:
            f.append('low_liquidity')
        if m['traded60'] < lq['min_traded_ratio']:
            f.append('thin_trading')
        if m['flat60'] is not None and m['flat60'] > lq['max_flat_ratio']:
            f.append('stale_price')
        if m['sessions'] < lq['min_history_sessions']:
            f.append('short_history')
        out[t] = {'adtv20': round(m['adtv20']), 'adtv60': round(m['adtv60']), 'traded60': round(m['traded60'], 3),
                  'flat60': None if m['flat60'] is None else round(m['flat60'], 3), 'sessions': m['sessions'], 'flags': f}
    return out


def liquidity_sensitivity(daily: dict, cfg: dict, thresholds=(1e8, 2e8, 5e8, 1e9)) -> dict:
    ms = _metrics(daily, cfg)
    lq = cfg['liquidity']
    return {thr: sum(_eligible(m, lq, thr) for m in ms.values()) for thr in thresholds}
