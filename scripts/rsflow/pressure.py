"""Áp lực mua/bán proxy từ OHLCV (CMF) và khối ngoại ròng. Hàm thuần, point-in-time."""
from __future__ import annotations
import numpy as np
import pandas as pd


def compute_clv(daily: dict) -> pd.DataFrame:
    """CLV=(2C-H-L)/(H-L) trên giá CHƯA điều chỉnh cùng ngày. NaN = loại (không giao dịch / bar lỗi / H==L đứng giá)."""
    h, l, c = daily['high'], daily['low'], daily['close']
    vol, val = daily['nmVolume'], daily['nmValue']
    traded = vol.fillna(0) > 0
    ok = traded & h.notna() & l.notna() & c.notna()
    ok &= h >= l
    ok &= (c <= h * 1.005) & (c >= l * 0.995)       # close lệch khỏi [L,H] quá 0,5% => bar lỗi
    ok &= val.fillna(0) > 0                          # giá trị <=0 khi có khối lượng => lỗi
    rng = h - l
    with np.errstate(all='ignore'):
        clv = (2 * c - h - l) / rng
    clv = clv.clip(-1, 1)
    # H==L: dùng hướng so với phiên giao dịch trước (adClose để không bị nhiễu ngày GDKHQ)
    ref = daily['adClose'] if 'adClose' in daily else c
    prev = ref.where(traded).ffill().shift(1)
    cur = ref
    dirn = pd.DataFrame(np.sign((cur - prev).to_numpy(float)), index=c.index, columns=c.columns)
    dirn = dirn.where(prev.notna() & cur.notna())
    dirn = dirn.where(dirn != 0)                     # đứng giá => loại
    flat = ok & (rng == 0)
    clv = clv.where(~flat, dirn)
    return clv.where(ok)


def compute_pressure(daily: dict, week_last_dates: list, cfg: dict) -> dict:
    pc = cfg.get('pressure', {})
    wins = pc.get('windows', [10, 20, 60])
    min_ratio = float(pc.get('min_valid_ratio', 0.6))
    clv = compute_clv(daily)
    val = daily['nmValue'].where(clv.notna())
    num = (clv * val).fillna(0.0)
    den = val.fillna(0.0)
    valid = clv.notna().astype(float)
    cal = clv.index
    pos = [cal.get_loc(d) if d in cal else None for d in week_last_dates]
    out = {}
    for w in wins:
        rn = num.rolling(w, min_periods=w).sum()
        rd = den.rolling(w, min_periods=w).sum()
        rv = valid.rolling(w, min_periods=w).sum()
        with np.errstate(all='ignore'):
            cmf = (rn / rd.where(rd > 0)).where(rv >= min_ratio * w).clip(-1, 1)
        out[f'cmf{w}'] = _sample(cmf, pos)
    # khối ngoại ròng / tổng GTGD (khớp lệnh + thỏa thuận), 20 phiên: netVal của nguồn gồm cả thỏa thuận nên mẫu số
    # phải cùng phạm vi (chỉ chia cho khớp lệnh từng ra -28x ở mã có thỏa thuận lớn).
    w = 20
    fn = daily['fnet']
    fvalid = fn.notna()
    nm = (daily['nmValue'].fillna(0.0) + daily['ptValue'].fillna(0.0)).where(fvalid)
    rn = fn.fillna(0.0).rolling(w, min_periods=w).sum()
    rd = nm.fillna(0.0).rolling(w, min_periods=w).sum()
    rv = fvalid.astype(float).rolling(w, min_periods=w).sum()
    with np.errstate(all='ignore'):
        f20 = (rn / rd.where(rd > 0)).where(rv >= 0.6 * w).clip(-1, 1)   # thiếu dữ liệu ngoại >40% phiên => null
    out['fnet20'] = _sample(f20, pos)
    return out


def _sample(df: pd.DataFrame, pos: list) -> pd.DataFrame:
    rows = [df.iloc[p].to_numpy(float) if p is not None else np.full(df.shape[1], np.nan) for p in pos]
    return pd.DataFrame(np.array(rows).reshape(len(pos), df.shape[1]), index=range(len(pos)), columns=df.columns)
