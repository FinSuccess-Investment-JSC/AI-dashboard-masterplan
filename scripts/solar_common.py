#!/usr/bin/env python3
"""Hàm dùng chung cho module Tài nguyên bức xạ và tiềm năng phát điện mặt trời (fetch_solar_weather.py, build_solar_potential.py).

Chỉ chứa phần thuần tính (đổi đơn vị, khử tích lũy GFS, ngày Việt Nam UTC+7, nội suy lưới, tách khối 3 giờ thành giờ) để test được không cần mạng.
"""
import datetime as dt
import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/solar-weather'
MASTER = ROOT / 'data/solar/master.json'
VN_OFFSET = dt.timedelta(hours=7)
HIST_COLS = ['time_utc', 'ghi_wm2', 'dni_wm2', 'dhi_wm2', 't2m_c', 'ws10', 'sp_pa', 'src']
PROVISIONAL_SRC = ('era5t', 'gfs_an')
SRC_RANK = {'era5': 4, 'nasa_power': 3, 'era5t': 2, 'gfs_an': 1}   # nguồn xếp hạng cao thay nguồn thấp cùng giờ


def accum_j_to_wm2(j_per_m2, seconds=3600.0):
    """ERA5 ssrd/fdir: J/m² tích lũy trong 1 giờ → W/m² trung bình giờ."""
    return np.asarray(j_per_m2, dtype=float) / seconds


def gfs_block_mean(fhr, start_step, avg_value, prev_avg_value=None):
    """GFS DSWRF là TRUNG BÌNH từ đầu cửa sổ (reset mỗi 6 giờ): f003 = tb(0–3), f006 = tb(0–6), f009 = tb(6–9), f012 = tb(6–12)…
    Trả trung bình của khối 3 giờ (fhr−3, fhr].
    Cửa sổ 3 giờ (start = fhr−3): khối = giá trị. Cửa sổ 6 giờ (start = fhr−6): khối = 2·tb(0–6) − tb(0–3) (prev_avg_value = tb 3 giờ của bước trước)."""
    w = fhr - start_step
    if w == 3:
        v = avg_value
    elif w == 6:
        if prev_avg_value is None:
            return None
        v = 2.0 * avg_value - prev_avg_value
    else:
        return None
    return max(0.0, float(v))        # nhiễu nén GRIB có thể cho −0,x W/m²


def vn_date(ts_utc):
    """Ngày Việt Nam (UTC+7) của mốc thời gian UTC (naive hoặc aware)."""
    t = pd.Timestamp(ts_utc)
    if t.tzinfo is not None:
        t = t.tz_convert('UTC').tz_localize(None)
    return (t + VN_OFFSET).date()


def vn_dates_index(idx_utc):
    return pd.DatetimeIndex(idx_utc + VN_OFFSET).normalize()


def pct_anomaly(cur, hist):
    """(hiện tại / bình quân lịch sử − 1)·100; None nếu thiếu hoặc mẫu số ≤ 0."""
    if cur is None or hist is None or not np.isfinite(cur) or not np.isfinite(hist) or hist <= 0:
        return None
    return (cur / hist - 1.0) * 100.0


def index100(cur, hist):
    if cur is None or hist is None or not np.isfinite(cur) or not np.isfinite(hist) or hist <= 0:
        return None
    return cur / hist * 100.0


def percentile_rank(cur, hist_values):
    """Hạng phần trăm của cur trong chuỗi lịch sử (kiểu 'mean': tỉ lệ nhỏ hơn + một nửa tỉ lệ bằng), 0–100."""
    h = np.asarray([x for x in hist_values if x is not None and np.isfinite(x)], dtype=float)
    if cur is None or not np.isfinite(cur) or len(h) == 0:
        return None
    return float((np.sum(h < cur) + 0.5 * np.sum(h == cur)) / len(h) * 100.0)


def weighted_mean(values, weights):
    """Bình quân gia quyền, bỏ phần tử thiếu số hoặc thiếu trọng số; None nếu không còn gì. Không bao giờ là trung bình đơn giản."""
    v = np.asarray([np.nan if x is None else x for x in values], dtype=float)
    w = np.asarray([np.nan if x is None else x for x in weights], dtype=float)
    ok = np.isfinite(v) & np.isfinite(w) & (w > 0)
    if not ok.any():
        return None
    return float(np.sum(v[ok] * w[ok]) / np.sum(w[ok]))


def bilinear(lats, lons, grid, lat, lon):
    """Nội suy song tuyến tại (lat, lon); lats/lons tăng dần, grid[nj, ni]. Ngoài lưới → NaN."""
    lats = np.asarray(lats); lons = np.asarray(lons)
    if lat < lats[0] or lat > lats[-1] or lon < lons[0] or lon > lons[-1]:
        return float('nan')
    i = min(max(np.searchsorted(lons, lon) - 1, 0), len(lons) - 2)
    j = min(max(np.searchsorted(lats, lat) - 1, 0), len(lats) - 2)
    tx = (lon - lons[i]) / (lons[i + 1] - lons[i])
    ty = (lat - lats[j]) / (lats[j + 1] - lats[j])
    g = grid
    return float(g[j, i] * (1 - tx) * (1 - ty) + g[j, i + 1] * tx * (1 - ty) + g[j + 1, i] * (1 - tx) * ty + g[j + 1, i + 1] * tx * ty)


def blocks_to_hourly(blocks, lat, lon):
    """Khối 3 giờ GFS → chuỗi giờ (chỉ để chạy chung một động cơ giờ; đây là MÔ HÌNH HÓA, không phải dữ liệu nguồn giờ).
    blocks: DataFrame index = mốc cuối khối (UTC, naive), cột ghi_wm2 (tb khối), t2m_c, ws10, tcc (tức thời tại mốc cuối khối).
    GHI giờ = chỉ số trời quang kt của khối × GHI trời quang Haurwitz giờ (bảo toàn năng lượng khối); nhiệt độ/gió nội suy tuyến tính giữa các mốc tức thời.
    Trả DataFrame index = mốc ĐẦU giờ (UTC) cột ghi_wm2, t2m_c, ws10, tcc."""
    import pvlib
    if blocks is None or len(blocks) == 0:
        return pd.DataFrame(columns=['ghi_wm2', 't2m_c', 'ws10', 'tcc'])
    b = blocks.sort_index()
    ends = b.index
    n = len(b)
    # mỗi khối → 3 giờ (đầu giờ = cuối khối − 3h, −2h, −1h)
    starts = (np.repeat(ends.values, 3) - np.tile(np.array([3, 2, 1]) * np.timedelta64(1, 'h'), n))
    starts = pd.DatetimeIndex(starts)
    bid = np.repeat(np.arange(n), 3)
    mid = starts + pd.Timedelta(minutes=30)
    sp = pvlib.solarposition.get_solarposition(mid.tz_localize('UTC'), lat, lon)
    cs = pvlib.clearsky.haurwitz(sp['apparent_zenith'].clip(upper=90.0))['ghi'].values
    g = b['ghi_wm2'].astype(float).values
    cmean = cs.reshape(n, 3).mean(axis=1)
    with np.errstate(all='ignore'):
        ratio = np.where(cmean >= 5.0, g / cmean, np.nan)
    gh = np.where(cmean[bid] >= 5.0, ratio[bid] * cs, g[bid])       # chạng vạng (cs tb < 5): chia đều để giữ năng lượng
    out = pd.DataFrame({'ghi_wm2': gh}, index=starts)
    tt = (ends - pd.Timestamp('1970-01-01')).total_seconds().values
    th = (mid - pd.Timestamp('1970-01-01')).total_seconds().values
    for col in ('t2m_c', 'ws10', 'tcc'):
        v = b[col].astype(float).values
        ok = np.isfinite(v)
        out[col] = np.interp(th, tt[ok], v[ok]) if ok.sum() >= 2 else np.nan
    out = out[~out.index.duplicated(keep='last')]
    return out.sort_index()


def load_master(path=None):
    p = Path(path) if path else MASTER
    return json.loads(p.read_text(encoding='utf-8'))


def pilot_filter(master, plants_arg=None):
    plants = [p for p in master['plants'] if p.get('lat') is not None and p.get('lon') is not None]
    if plants_arg:
        want = {x.strip().upper() for x in plants_arg.split(',') if x.strip()}
        plants = [p for p in plants if (p.get('ticker') or '').upper() in want or p['id'].upper() in want]
    return plants


def read_hist(path):
    path = Path(path)
    if not path.exists():
        return pd.DataFrame(columns=HIST_COLS[1:], index=pd.DatetimeIndex([], name='time_utc'))
    df = pd.read_csv(path)
    if len(df) == 0:
        return pd.DataFrame(columns=HIST_COLS[1:], index=pd.DatetimeIndex([], name='time_utc'))
    df['time_utc'] = pd.to_datetime(df['time_utc'], utc=True).dt.tz_localize(None)
    return df.set_index('time_utc').sort_index()


def write_hist(df, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    o = df.copy().sort_index()
    o.index.name = 'time_utc'
    for c, nd in (('ghi_wm2', 1), ('dni_wm2', 1), ('dhi_wm2', 1), ('t2m_c', 2), ('ws10', 2), ('sp_pa', 0)):
        if c in o:
            o[c] = o[c].astype(float).round(nd)
    o = o[HIST_COLS[1:]]
    o.to_csv(path, date_format='%Y-%m-%dT%H:%M:%SZ', lineterminator='\n')


def merge_hist(old, new):
    """Gộp theo giờ: nguồn xếp hạng cao hơn thay thế (era5 > nasa_power > era5t > gfs_an); cùng hạng thì bản mới ghi đè."""
    if old is None or len(old) == 0:
        return new.sort_index()
    if new is None or len(new) == 0:
        return old
    allr = pd.concat([old.assign(_o=0), new.assign(_o=1)])
    allr['_r'] = allr['src'].map(SRC_RANK).fillna(0)
    allr = allr.reset_index().sort_values(['time_utc', '_r', '_o']).drop_duplicates('time_utc', keep='last')
    return allr.drop(columns=['_r', '_o']).set_index('time_utc').sort_index()
