#!/usr/bin/env python3
"""Dựng data/solar-potential.js + data/solar/potential.json (+ data/solar/bias-report.json) từ master + khí tượng thô (hợp đồng: data/solar/SCHEMA.md §3).

    python scripts/build_solar_potential.py [--master data/solar/master.json] [--raw data/raw/solar-weather] [--out-js data/solar-potential.js]
                                            [--out-json data/solar/potential.json] [--bias data/solar/bias-report.json] [--no-gsa]

Động cơ (pvlib, theo giờ UTC, ngày gộp theo UTC+7; ngày chỉ tính khi đủ 24 giờ dữ liệu, thiếu thì null, không nội suy):
  vị trí mặt trời pvlib.solarposition (giữa giờ) → khi thiếu DNI/DHI (GFS, ERA5 không có) tách Erbs từ GHI (modelled_dni_dhi) → POA get_total_irradiance (Hay-Davies,
  albedo 0,2; tracker một trục nếu level A khai mount=tracker) → nhiệt độ ô pvlib.temperature.sapm_cell (open_rack_glass_glass) từ T2m + POA + gió 10 m
  → công suất DC/kWp = POA/1000 × (1 + γ(Tc−25)) × (1 − tổn thất).
  Level A: dùng tilt/azimuth/hệ số nhiệt/hiệu suất inverter/DC:AC của nhà máy (tổn thất ngoài inverter 11,8 % = 14 % tổng của cấu hình tham chiếu tách 97,5 % inverter),
  DC→AC bằng pvlib.inverter.pvwatts và CẮT AC theo MW AC; yield = kWh AC / kWp DC.
  Level B/C: MỘT hệ tham chiếu duy nhất cho cả lịch sử (data/solar/reference-config.json, mặc định theo SCHEMA §1: fixed tilt≈vĩ độ, azimuth 180°, γ −0,40 %/°C,
  tổn thất 14 %, 1 kWp, KHÔNG cắt AC) — mọi giá trị này là GIẢ ĐỊNH tham chiếu, không phải thông số nhà máy.
So sánh: cùng kỳ cùng thời điểm trong năm, benchmark 5y = 2021–2025, 10y = 2016–2025; trung bình lịch sử chỉ tính khi ≥ 80 % số năm đủ ngày.
Công ty: gộp chuỗi NGÀY có trọng số MWp DC (suất phát điện) và MW AC (CF) rồi chạy cùng động cơ chỉ số (anomaly tính trên tỉ số, không trung bình các anomaly);
'all' = 100 % công suất, 'equity' = công suất × stake_pct (nhà máy thiếu stake_pct bị loại khỏi 'equity'); covered_pct = MWp có dữ liệu / MWp tổng của mã.
"""
import argparse
import datetime as dt
import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import solar_common as sc  # noqa: E402

ROOT = sc.ROOT
BENCH = {'5y': list(range(2021, 2026)), '10y': list(range(2016, 2026))}
BENCH_LABEL = {'5y': '2021–2025', '10y': '2016–2025'}
WINDOWS = (7, 14, 30, 90)
MIN_YEAR_FRAC = 0.8
REF_DEFAULT = {'mount': 'fixed', 'tilt': 'latitude', 'azimuth_deg': 180, 'temp_coeff_pct_per_c': -0.40, 'system_loss_pct': 14, 'kwp': 1, 'albedo': 0.2,
               'transposition_model': 'haydavies', 'cell_temperature_model': 'sapm open_rack_glass_glass', 'ac_clipping': False,
               'note': 'Cấu hình tham chiếu chuẩn hóa (giả định, không phải thông số nhà máy)'}
A_LOSS = 1 - 0.86 / 0.975       # tổn thất ngoài inverter của level A
LEVEL_ORDER = {'A': 0, 'B': 1, 'C': 2}


# ------------------------------------------------------------------ động cơ giờ
def simulate(U, plant, ref):
    """U: DataFrame giờ (index UTC đầu giờ) cột ghi,dni,dhi,t2m,ws. → DataFrame cột ghi, poa, tcell, y, y_noT (kWh/kWp trong giờ), modelled."""
    import pvlib
    lat, lon = plant['lat'], plant['lon']
    mid = (U.index + pd.Timedelta(minutes=30)).tz_localize('UTC')
    sp = pvlib.solarposition.get_solarposition(mid, lat, lon)
    zen, azi = sp['apparent_zenith'], sp['azimuth']
    ext = pvlib.irradiance.get_extra_radiation(mid)
    ghi = U['ghi'].values
    dni = U['dni'].values.copy(); dhi = U['dhi'].values.copy()
    need = np.isnan(dni) | np.isnan(dhi)
    modelled = need & ~np.isnan(ghi)
    if modelled.any():
        er = pvlib.irradiance.erbs(pd.Series(ghi, index=mid), zen, mid)
        dni = np.where(need, er['dni'].values, dni); dhi = np.where(need, er['dhi'].values, dhi)
    dni = np.nan_to_num(dni, nan=0.0) if False else dni
    A = plant.get('level') == 'A'
    mount = plant.get('mount') if A else 'fixed'
    if mount == 'tracker':
        tr = pvlib.tracking.singleaxis(zen, azi, axis_tilt=0, axis_azimuth=0, max_angle=55, backtrack=True, gcr=0.35)
        tilt, saz = tr['surface_tilt'], tr['surface_azimuth']
    else:
        tilt = plant.get('tilt_deg') if (A and plant.get('tilt_deg') is not None) else abs(lat)
        saz = plant.get('azimuth_deg') if (A and plant.get('azimuth_deg') is not None) else ref['azimuth_deg']
    poa = pvlib.irradiance.get_total_irradiance(tilt, saz, zen, azi, pd.Series(dni, index=mid), pd.Series(ghi, index=mid), pd.Series(dhi, index=mid),
                                                dni_extra=ext, albedo=ref['albedo'], model=ref['transposition_model'])['poa_global']
    poa = poa.where(zen < 90, 0.0).clip(lower=0).values
    poa = np.where(np.isnan(ghi), np.nan, poa)
    par = pvlib.temperature.TEMPERATURE_MODEL_PARAMETERS['sapm']['open_rack_glass_glass']
    tc = pvlib.temperature.sapm_cell(poa, U['t2m'].values, U['ws'].values, **par)
    gamma = (plant['temp_coeff_pct_per_c'] if (A and plant.get('temp_coeff_pct_per_c') is not None) else ref['temp_coeff_pct_per_c']) / 100.0
    loss = A_LOSS if A else ref['system_loss_pct'] / 100.0
    dc = poa / 1000.0 * (1 + gamma * (tc - 25.0)) * (1 - loss)
    dc_noT = poa / 1000.0 * (1 - loss)
    if A and plant.get('inverter_eff') and (plant.get('dc_ac') or (plant.get('mwp_dc') and plant.get('mw_ac'))):
        dcac = plant.get('dc_ac') or plant['mwp_dc'] / plant['mw_ac']
        eff = plant['inverter_eff']
        pdc0 = (1.0 / dcac) / eff
        def inv(p):
            return pvlib.inverter.pvwatts(pd.Series(p), pdc0, eta_inv_nom=eff, eta_inv_ref=0.9637).values
        y, y0 = inv(dc), inv(dc_noT)
        y = np.where(np.isnan(dc), np.nan, y); y0 = np.where(np.isnan(dc_noT), np.nan, y0)
    else:
        y, y0 = dc, dc_noT
    return pd.DataFrame({'ghi': ghi, 'poa': poa, 'tc': tc, 'y': y, 'y0': y0, 't2m': U['t2m'].values, 'modelled': modelled}, index=U.index)


def gfs_ratio(plant, raw, U):
    """Tỉ số GHI GFS-phân-tích / NASA POWER theo tháng dương lịch, từ giai đoạn trùng (raw/gfs_an_cache × hist nasa_power/era5).
    Trả {'by_month':{1..12:ratio|None}, 'all':ratio|None, 'n_hours':int, 'n_days':int}; tháng < 240 giờ trùng (~10 ngày) → dùng tỉ số chung 'all'."""
    cdir = raw / 'gfs_an_cache'
    nas = U[U['src'].isin(['nasa_power', 'era5'])] if len(U) else U
    paths = sorted(cdir.glob('*.npz')) if cdir.exists() else []
    out = {'by_month': {m: None for m in range(1, 13)}, 'all': None, 'n_hours': 0, 'n_days': 0}
    if not paths or len(nas) == 0:
        return out
    import fetch_solar_weather as fw
    runs = [(pd.Timestamp(dt.datetime.strptime(q.stem, '%Y%m%d%H')), q) for q in paths]
    hr = sc.blocks_to_hourly(fw.an_blocks_for_plant(runs, plant['lat'], plant['lon']), plant['lat'], plant['lon'])
    both = pd.DataFrame({'gfs': hr['ghi_wm2'], 'nasa': nas['ghi']}).dropna()
    both = both[both['nasa'] > 0]
    if len(both) < 240:
        return out
    out['n_hours'] = int(len(both)); out['n_days'] = int(len(both) // 24)
    out['all'] = float(both['gfs'].sum() / both['nasa'].sum())
    mon = (both.index + sc.VN_OFFSET).month
    for m in range(1, 13):
        b = both[mon == m]
        out['by_month'][m] = float(b['gfs'].sum() / b['nasa'].sum()) if len(b) >= 240 else out['all']
    return out


def hourly_inputs(plant, raw, forecast_run, adjust=True):
    """Hợp nhất lịch sử (hist csv) + dự báo (GFS run mới nhất) → U với cột src; lịch sử ưu tiên, dự báo chỉ điền giờ chưa có."""
    H = sc.read_hist(raw / 'hist' / f"{plant['id']}.csv")
    H = H[H['ghi_wm2'].notna()] if len(H) else H
    U = pd.DataFrame({'ghi': H['ghi_wm2'].astype(float), 'dni': H['dni_wm2'].astype(float), 'dhi': H['dhi_wm2'].astype(float),
                      't2m': H['t2m_c'].astype(float), 'ws': H['ws10'].astype(float), 'src': H['src']}) if len(H) else \
        pd.DataFrame(columns=['ghi', 'dni', 'dhi', 't2m', 'ws', 'src'], index=pd.DatetimeIndex([]))
    if forecast_run is not None:
        f = forecast_run / f"{plant['id']}.csv"
        if f.exists():
            fc = pd.read_csv(f)
            fc['valid'] = pd.to_datetime(fc['valid_utc'], utc=True).dt.tz_localize(None)
            blocks = fc.set_index('valid')[['ghi_wm2', 't2m_c', 'ws10', 'tcc']]
            hr = sc.blocks_to_hourly(blocks, plant['lat'], plant['lon'])
            hr = hr[hr['ghi_wm2'].notna()]
            hr = hr[~hr.index.isin(U.index)]
            if len(hr):
                add = pd.DataFrame({'ghi': hr['ghi_wm2'], 'dni': np.nan, 'dhi': np.nan, 't2m': hr['t2m_c'], 'ws': hr['ws10'], 'src': 'gfs_fc'})
                U = pd.concat([U, add])
    U = U.sort_index()
    ratio = None
    if adjust and len(U):
        ratio = gfs_ratio(plant, raw, U)
        m = U['src'].isin(['gfs_an', 'gfs_fc'])
        if m.any() and ratio['all']:
            mon = (U.index[m] + sc.VN_OFFSET).month
            f = np.array([ratio['by_month'][k] or ratio['all'] for k in mon])
            U.loc[m, 'ghi'] = U.loc[m, 'ghi'].values / f
    U.attrs['gfs_ratio'] = ratio
    return U


def to_daily(U, S):
    """Giờ → ngày VN (đủ 24 giờ mới tính). Cột: ghi (kWh/m²), poa, y, y0, temp, prov, fc, modelled."""
    if len(S) == 0:
        return pd.DataFrame()
    d = vn = pd.DatetimeIndex(S.index + sc.VN_OFFSET).normalize()
    g = S.assign(prov=U.loc[S.index, 'src'].isin(sc.PROVISIONAL_SRC).values, fc=(U.loc[S.index, 'src'] == 'gfs_fc').values).groupby(vn)
    n = g['ghi'].count()
    D = pd.DataFrame({'ghi': g['ghi'].sum() / 1000.0, 'poa': g['poa'].sum() / 1000.0, 'y': g['y'].sum(min_count=24), 'y0': g['y0'].sum(min_count=24),
                      'temp': g['t2m'].mean(), 'prov': g['prov'].any(), 'fc': g['fc'].any(), 'modelled': g['modelled'].any(), 'n': n})
    # g['y'].count() phải = 24 để chắc chắn đủ giờ hợp lệ (không NaN)
    full = (n == 24) & (g['y'].count() == 24) & (g['t2m'].count() == 24)
    for c in ('ghi', 'poa', 'y', 'y0', 'temp'):
        D.loc[~full, c] = np.nan
    D = D[full].drop(columns=['n']).reindex(pd.date_range(D.index.min(), D.index.max()))
    return calibrate_gfs_days(D)


def calibrate_gfs_days(D):
    """Nhất quán nguồn: các ngày GFS (phân tích sơ bộ + dự báo) có bức xạ hình dạng giờ do mô hình dựng (Haurwitz + Erbs) nên suất phát điện/GHI
    cao hơn hẳn đoạn NASA POWER (đo 05/12/2026: 0,82–0,86 so với 0,70–0,78 cho cùng cấu hình) → so với lịch sử sẽ lệch giả. Với các ngày đó,
    poa/y/y0 = GHI ngày (đã hiệu chỉnh) × hệ số trung vị theo tháng dương lịch lấy từ các ngày NASA/ERA5 2021–2025 của chính nhà máy."""
    if D.empty or not (D['prov'].fillna(False).astype(bool) | D['fc'].fillna(False).astype(bool)).any():
        return D
    gfs = D['prov'].fillna(False).astype(bool) | D['fc'].fillna(False).astype(bool)
    ok = D[~gfs & D['ghi'].notna() & (D['ghi'] > 0.5) & (D.index.year >= 2021)]
    mon = ok.index.month
    for c in ('poa', 'y', 'y0'):
        k = (ok[c] / ok['ghi']).groupby(mon).median()
        tgt = D.index[gfs]
        f = pd.Series(tgt.month, index=tgt).map(k)
        D.loc[gfs, c] = (D.loc[gfs, 'ghi'] * f).where(D.loc[gfs, 'ghi'].notna())
    return D


# ------------------------------------------------------------------ chỉ số
def shift_year(ts, y):
    try:
        return ts.replace(year=y)
    except ValueError:
        return ts.replace(year=y, day=28)


def wsum(s, end, n):
    v = s.reindex(pd.date_range(end - pd.Timedelta(days=n - 1), end))
    return float(v.sum()) if v.notna().all() else None


def hist_years(s, end, n, years):
    return [wsum(s, shift_year(end, y), n) for y in years]


def hist_mean(vals):
    ok = [v for v in vals if v is not None]
    return float(np.mean(ok)) if len(ok) >= math.ceil(MIN_YEAR_FRAC * len(vals)) else None


def r(x, nd=1):
    return None if x is None or (isinstance(x, float) and not np.isfinite(x)) else round(float(x), nd)


def window_metrics(D, end, n, bench, level, mwp, mwac):
    """Một cửa sổ n ngày kết thúc tại `end` so với benchmark."""
    years = BENCH[bench]
    cur_g, cur_y = wsum(D['ghi'], end, n), wsum(D['y'], end, n)
    hg, hy = hist_years(D['ghi'], end, n, years), hist_years(D['y'], end, n, years)
    mg, my = hist_mean(hg), hist_mean(hy)
    cur_temp = D['temp'].reindex(pd.date_range(end - pd.Timedelta(days=n - 1), end))
    temp = float(cur_temp.mean()) if cur_temp.notna().all() else None
    poa = wsum(D['poa'], end, n)
    gwh = cf = None
    if level != 'C' and 'gwh_e' in D:
        e = wsum(D['gwh_e'], end, n)
        gwh = None if e is None else e / 1000.0
        ec, cap = wsum(D['cf_e'], end, n), D['cf_cap'].reindex(pd.date_range(end - pd.Timedelta(days=n - 1), end))
        if ec is not None and cap.notna().all() and cap.min() > 0:
            cf = ec / float(cap.sum() * 24.0) * 100.0 if cap.nunique() == 1 else ec / float((cap * 24.0).sum()) * 100.0
    te = None
    if level == 'A':
        y0 = wsum(D['y0'], end, n)
        te = None if cur_y is None or not y0 else (cur_y / y0 - 1) * 100.0
    return {'ghi_kwh_m2': r(cur_g), 'ghi_hist_kwh_m2': r(mg), 'ghi_anomaly_pct': r(sc.pct_anomaly(cur_g, mg)), 'poa_kwh_m2': r(poa),
            'temp_c': r(temp), 'yield_kwh_kwp': r(cur_y), 'yield_hist_kwh_kwp': r(my), 'anomaly_pct': r(sc.pct_anomaly(cur_y, my)),
            'index': r(sc.index100(cur_y, my)), 'percentile': r(sc.percentile_rank(cur_y, hy), 0),
            'cf_ac_pct': r(cf, 1), 'gwh': r(gwh, 3), 'temp_effect_pct': r(te, 2)}


def slot(ts):
    return pd.Timestamp(ts).replace(year=2000).dayofyear - 1


def seasonal_block(s, asof, nd):
    year = asof.year
    def arr(vals):
        return [None if not np.isfinite(v) else round(float(v), nd) for v in vals]
    def year_arr(y):
        a = np.full(366, np.nan)
        for ts, v in s[(s.index.year == y)].items():
            if np.isfinite(v) and ts <= asof:
                a[slot(ts)] = v
        return a
    out = {'cur': arr(year_arr(year)), 'prev': arr(year_arr(year - 1))}
    for b, ys in BENCH.items():
        M = np.vstack([year_arr(y) for y in ys])
        with np.errstate(all='ignore'):
            out[f'mean{b}'] = arr(np.nanmean(M, axis=0)); out[f'min{b}'] = arr(np.nanmin(M, axis=0)); out[f'max{b}'] = arr(np.nanmax(M, axis=0))
    return out


def build_view(D, asof, level, mwp, mwac, forecast_days=14):
    """Cấu trúc dùng chung cho nhà máy và công ty (SCHEMA §3). D: bảng ngày (ghi, poa, y, y0, temp, prov, fc, gwh_e, cf_e, cf_cap)."""
    act = D[~D['fc'].astype(bool)] if len(D) else D
    out = {'level': level}
    out['metrics'] = {str(n): {b: window_metrics(act, asof, n, b, level, mwp, mwac) for b in BENCH} for n in WINDOWS}
    # week26: 26 cửa sổ 7 ngày liền kề kết thúc tại asof
    week = {}
    for b, ys in BENCH.items():
        rows = []
        for k in range(25, -1, -1):
            e = asof - pd.Timedelta(days=7 * k)
            cy, cg = wsum(act['y'], e, 7), wsum(act['ghi'], e, 7)
            my, mg = hist_mean(hist_years(act['y'], e, 7, ys)), hist_mean(hist_years(act['ghi'], e, 7, ys))
            pv = act['prov'].astype(bool).reindex(pd.date_range(e - pd.Timedelta(days=6), e), fill_value=False).any()
            rows.append({'week_start': (e - pd.Timedelta(days=6)).strftime('%Y-%m-%d'), 'anomaly_pct': r(sc.pct_anomaly(cy, my)),
                         'ghi_anomaly_pct': r(sc.pct_anomaly(cg, mg)), 'provisional': bool(pv)})
        week[b] = rows
    out['week26'] = week
    # month12: 12 tháng dương lịch đủ ngày gần nhất
    last_full = asof if (asof + pd.Timedelta(days=1)).month != asof.month else (asof.replace(day=1) - pd.Timedelta(days=1))
    months = [(last_full.to_period('M') - k) for k in range(11, -1, -1)]
    mon = {}
    for b, ys in BENCH.items():
        rows = []
        for per in months:
            e = per.to_timestamp(how='end').normalize(); nday = e.day
            cy, cg = wsum(act['y'], e, nday), wsum(act['ghi'], e, nday)
            hy_, hg_ = [], []
            for y in ys:
                ey = pd.Period(f'{y}-{per.month:02d}', 'M').to_timestamp(how='end').normalize()
                hy_.append(wsum(act['y'], ey, ey.day)); hg_.append(wsum(act['ghi'], ey, ey.day))
            rows.append({'month': str(per), 'anomaly_pct': r(sc.pct_anomaly(cy, hist_mean(hy_))), 'ghi_anomaly_pct': r(sc.pct_anomaly(cg, hist_mean(hg_)))})
        mon[b] = rows
    out['month12'] = mon
    # seasonal (giá trị THEO NGÀY, không cộng dồn)
    seas = {'daily_ghi': seasonal_block(act['ghi'], asof, 2), 'daily_yield': seasonal_block(act['y'], asof, 2)}
    if level != 'C' and 'cf_e' in act and act['cf_e'].notna().any():
        cf = (act['cf_e'] / (act['cf_cap'] * 24.0) * 100.0)
        seas['daily_cf'] = seasonal_block(cf, asof, 1)
    else:
        seas['daily_cf'] = None
    out['seasonal'] = seas
    d14 = []
    for ts in pd.date_range(asof - pd.Timedelta(days=13), asof):
        if ts in act.index and np.isfinite(act.loc[ts, 'y']):
            d14.append({'date': ts.strftime('%Y-%m-%d'), 'ghi': r(act.loc[ts, 'ghi'], 2), 'yield': r(act.loc[ts, 'y'], 2),
                        'kind': 'provisional' if bool(act.loc[ts, 'prov']) else 'actual'})
        else:
            d14.append({'date': ts.strftime('%Y-%m-%d'), 'ghi': None, 'yield': None, 'kind': 'actual'})
    out['daily14'] = d14
    if level == 'A':
        out['temp30'] = [{'date': ts.strftime('%Y-%m-%d'), 'yield_ref_temp': r(act['y0'].get(ts), 2), 'yield_temp_adj': r(act['y'].get(ts), 2)}
                         for ts in pd.date_range(asof - pd.Timedelta(days=29), asof)]
    else:
        out['temp30'] = None
    return out


def forecast_block(D, asof, run_utc):
    """14 ngày sau asof: ghi/yield dự báo + trung bình cùng ngày 5 năm (2021–2025)."""
    if run_utc is None:
        return None
    days = []; ys = BENCH['5y']
    for k in range(1, 15):
        ts = asof + pd.Timedelta(days=k)
        ok = ts in D.index and bool(D.loc[ts, 'fc']) and np.isfinite(D.loc[ts, 'y'])
        hy = hist_mean([D['y'].get(shift_year(ts, y)) if np.isfinite(D['y'].get(shift_year(ts, y), np.nan)) else None for y in ys])
        hg = hist_mean([D['ghi'].get(shift_year(ts, y)) if np.isfinite(D['ghi'].get(shift_year(ts, y), np.nan)) else None for y in ys])
        days.append({'date': ts.strftime('%Y-%m-%d'), 'ghi': r(D.loc[ts, 'ghi'], 2) if ok else None, 'yield': r(D.loc[ts, 'y'], 2) if ok else None,
                     'yield_hist': r(hy, 2), 'ghi_hist': r(hg, 2)})
    def horizon(n):
        sub = days[:n]
        if any(x['yield'] is None or x['yield_hist'] is None for x in sub):
            return {'yield': None, 'yield_hist': None, 'anomaly_pct': None}
        y, h = sum(x['yield'] for x in sub), sum(x['yield_hist'] for x in sub)
        return {'yield': r(y), 'yield_hist': r(h), 'anomaly_pct': r(sc.pct_anomaly(y, h))}
    return {'run_utc': run_utc, 'days': days, 'h7': horizon(7), 'h14': horizon(14), 'ensemble': None}


# ------------------------------------------------------------------ chạy
def latest_forecast(raw):
    g = raw / 'gfs'
    if not g.exists():
        return None, None
    for d in sorted([x for x in g.iterdir() if x.is_dir()], reverse=True):
        mp = d / 'meta.json'
        if mp.exists():
            return d, json.loads(mp.read_text(encoding='utf-8'))['run_utc']
    return None, None


def plant_daily_extra(D, plant):
    """Thêm cột năng lượng/CF cho bảng ngày của một nhà máy (MWh = kWh/kWp × MWp; level C không có)."""
    lvl, mwp, mwac = plant['level'], plant.get('mwp_dc'), plant.get('mw_ac')
    nanc = pd.Series(np.nan, index=D.index)
    D['gwh_e'] = D['y'] * mwp if (lvl != 'C' and mwp) else nanc
    D['cf_e'] = D['y'] * mwp if (lvl != 'C' and mwp and mwac) else nanc
    D['cf_cap'] = float(mwac) if (lvl != 'C' and mwp and mwac) else np.nan
    return D


def company_daily(items, equity):
    """items: [(plant, D)] → bảng ngày gộp. Chỉ ngày mà MỌI nhà máy trong tập đều có số (tập nhất quán)."""
    use = []
    for p, D in items:
        w = p.get('mwp_dc')
        if not w:
            continue
        if equity:
            if p.get('stake_pct') is None:
                continue
            w = w * p['stake_pct'] / 100.0
        use.append((p, D, w))
    if not use:
        return None, []
    idx = use[0][1].index
    for _, D, _ in use[1:]:
        idx = idx.union(D.index)
    cols = {}
    W = np.array([w for _, _, w in use]); sw = W.sum()
    for c in ('ghi', 'poa', 'y', 'y0', 'temp'):
        M = np.vstack([D[c].reindex(idx).values for _, D, _ in use])
        cols[c] = np.where(np.isnan(M).any(axis=0), np.nan, (M * W[:, None]).sum(axis=0) / sw)
    P = np.vstack([D['prov'].astype(bool).reindex(idx, fill_value=False).values for _, D, _ in use]); cols['prov'] = P.any(axis=0)
    F = np.vstack([D['fc'].astype(bool).reindex(idx, fill_value=False).values for _, D, _ in use]); cols['fc'] = F.any(axis=0)
    # gwh / cf theo MWh: chỉ nhà máy không phải level C; trọng số vốn (equity) nhân stake
    gw = np.zeros(len(idx)); ce = np.zeros(len(idx)); cap = 0.0; any_g = False; any_c = False
    for (p, D, w) in use:
        if p['level'] == 'C':
            continue
        yv = D['y'].reindex(idx).values
        f = w / p['mwp_dc'] if p['mwp_dc'] else 0.0       # tỉ lệ sở hữu (1 hoặc stake)
        gw = gw + np.nan_to_num(yv) * w; any_g = True
        if p.get('mw_ac'):
            ce = ce + np.nan_to_num(yv) * w; cap += p['mw_ac'] * f; any_c = True
    # ô thiếu số của bất kỳ nhà máy → NaN (đã phản ánh qua cột y)
    miss = np.isnan(cols['y'])
    D2 = pd.DataFrame(cols, index=idx)
    D2['gwh_e'] = np.where(miss, np.nan, gw) if any_g else np.nan
    D2['cf_e'] = np.where(miss, np.nan, ce) if any_c else np.nan
    D2['cf_cap'] = cap if any_c else np.nan
    D2['modelled'] = True
    return D2, use


def gsa_lookup(plant, raw, enable):
    """Global Solar Atlas LTA (API công khai của trang web, không cần đăng nhập): GHI, PVOUT_csi, DIF, TEMP (kWh/m²/năm, kWh/kWp/năm)."""
    import requests
    cp = raw / 'gsa' / f"{plant['id']}.json"
    if cp.exists():
        return json.loads(cp.read_text(encoding='utf-8'))
    if not enable:
        return None
    try:
        rr = requests.get(f"https://api.globalsolaratlas.info/data/lta?loc={plant['lat']:.4f},{plant['lon']:.4f}", timeout=30,
                          headers={'User-Agent': 'fisc-solar-potential/1.0'})
        rr.raise_for_status()
        a = rr.json()['annual']['data']
        d = {'ghi_kwh_m2_yr': a.get('GHI'), 'pvout_csi_kwh_kwp_yr': a.get('PVOUT_csi'), 'temp_c': a.get('TEMP')}
        cp.parent.mkdir(parents=True, exist_ok=True)
        cp.write_text(json.dumps(d), encoding='utf-8', newline='\n')
        return d
    except Exception:  # noqa: BLE001
        return None


def bias_for_plant(plant, raw, U, daily, ref, gsa):
    """So NASA POWER/ERA5 (nguồn cuối) với phân tích GFS ở giai đoạn trùng + so GSA dài hạn."""
    out = {'name_vi': plant.get('name_vi'), 'level': plant.get('level')}
    gr = U.attrs.get('gfs_ratio')
    if gr and gr['all']:
        out['gfs_over_nasa_ratio'] = {'all': r(gr['all'], 3), 'by_month': {str(k): r(v, 3) for k, v in gr['by_month'].items()}, 'n_days_overlap': gr['n_days']}
    # GFS-an vs NASA ở giai đoạn trùng (bộ nhớ đệm raw/gfs_an_cache)
    paths = sorted((raw / 'gfs_an_cache').glob('*.npz')) if (raw / 'gfs_an_cache').exists() else []
    nas = U[U['src'].isin(['nasa_power', 'era5'])]
    if paths and len(nas):
        import fetch_solar_weather as fw
        runs = [(pd.Timestamp(dt.datetime.strptime(p.stem, '%Y%m%d%H')), p) for p in paths]
        bl = fw.an_blocks_for_plant(runs, plant['lat'], plant['lon'])
        hr = sc.blocks_to_hourly(bl, plant['lat'], plant['lon'])
        hr = hr[hr['ghi_wm2'].notna()]
        both = pd.DataFrame({'gfs': hr['ghi_wm2'], 'nasa': nas['ghi']}).dropna()
        if len(both):
            vn = pd.DatetimeIndex(both.index + sc.VN_OFFSET).normalize()
            g = both.groupby(vn); cnt = g['gfs'].count()
            dd = (g.sum() / 1000.0)[cnt == 24]
            if len(dd) >= 5:
                bias = float(dd['gfs'].mean() / dd['nasa'].mean() - 1) * 100
                out['gfs_vs_nasa'] = {'n_days': int(len(dd)), 'period': [dd.index.min().strftime('%Y-%m-%d'), dd.index.max().strftime('%Y-%m-%d')],
                                      'mean_daily_ghi_nasa': r(dd['nasa'].mean(), 2), 'mean_daily_ghi_gfs': r(dd['gfs'].mean(), 2), 'bias_pct': r(bias),
                                      'rmse_kwh_m2': r(float(np.sqrt(((dd['gfs'] - dd['nasa']) ** 2).mean())), 2),
                                      'r': r(float(np.corrcoef(dd['gfs'], dd['nasa'])[0, 1]), 3)}
    # NASA POWER vs GSA (trung bình năm đủ 2016–2025)
    if gsa and len(daily):
        ann = daily['ghi'].groupby(daily.index.year).agg(['sum', 'count'])
        ann = ann.loc[[y for y in BENCH['10y'] if y in ann.index and ann.loc[y, 'count'] >= 360]]
        yy = daily['y'].groupby(daily.index.year).agg(['sum', 'count'])
        yy = yy.loc[[y for y in BENCH['10y'] if y in yy.index and yy.loc[y, 'count'] >= 360]]
        gsa_d = {'gsa_ghi_kwh_m2_yr': r(gsa['ghi_kwh_m2_yr'], 0), 'gsa_pvout_csi_kwh_kwp_yr': r(gsa['pvout_csi_kwh_kwp_yr'], 0)}
        if len(ann):
            m = float(ann['sum'].mean()); gsa_d['hist_ghi_kwh_m2_yr'] = r(m, 0); gsa_d['hist_vs_gsa_ghi_pct'] = r((m / gsa['ghi_kwh_m2_yr'] - 1) * 100)
            gsa_d['n_years'] = int(len(ann))
        if len(yy):
            m = float(yy['sum'].mean()); gsa_d['model_yield_kwh_kwp_yr'] = r(m, 0); gsa_d['model_vs_gsa_pvout_pct'] = r((m / gsa['pvout_csi_kwh_kwp_yr'] - 1) * 100)
        out['vs_gsa'] = gsa_d
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--master'); ap.add_argument('--raw')
    ap.add_argument('--out-js', default=str(ROOT / 'data/solar-potential.js')); ap.add_argument('--out-json', default=str(ROOT / 'data/solar/potential.json'))
    ap.add_argument('--bias', default=str(ROOT / 'data/solar/bias-report.json')); ap.add_argument('--no-gsa', action='store_true')
    ap.add_argument('--plants'); ap.add_argument('--no-bias-adjust', action='store_true')
    a = ap.parse_args()
    import pvlib
    raw = Path(a.raw) if a.raw else sc.RAW
    if a.raw:
        sc.RAW = raw
    master = sc.load_master(a.master)
    refp = ROOT / 'data/solar/reference-config.json'
    ref = dict(REF_DEFAULT)
    if refp.exists():
        try:
            rc = json.loads(refp.read_text(encoding='utf-8'))
            for k in ('azimuth_deg', 'temp_coeff_pct_per_c', 'albedo'):
                if isinstance(rc.get(k), (int, float)):
                    ref[k] = rc[k]
            if isinstance(rc.get('system_losses_pct'), (int, float)):
                ref['system_loss_pct'] = rc['system_losses_pct']
        except Exception:  # noqa: BLE001
            pass
    fdir, frun = latest_forecast(raw)
    plants_all = master['plants']
    sel = sc.pilot_filter(master, a.plants)
    pl_out, D_all, sources_seen = {}, {}, {}
    bias = {}
    asof_all, final_all = [], []
    for p in sel:
        f = raw / 'hist' / f"{p['id']}.csv"
        if not f.exists():
            continue
        U = hourly_inputs(p, raw, fdir, not a.no_bias_adjust)
        if len(U) == 0:
            continue
        S = simulate(U, p, ref)
        S = S[S['ghi'].notna() & S['t2m'].notna() & S['y'].notna()] if False else S
        D = to_daily(U, S)
        if len(D) == 0:
            continue
        act = D[~D['fc'].astype(bool) & D['y'].notna()]
        if len(act) == 0:
            continue
        asof = act.index.max()
        finals = act[~act['prov'].astype(bool)]
        asof_final = finals.index.max() if len(finals) else None
        D = plant_daily_extra(D, p)
        for s_, c_ in U['src'].value_counts().items():
            sources_seen[s_] = sources_seen.get(s_, 0) + int(c_)
        lvl = p['level']
        view = build_view(D, asof, lvl, p.get('mwp_dc'), p.get('mw_ac'))
        view['forecast'] = forecast_block(D, asof, frun)
        recent = S.loc[S.index >= (asof - pd.Timedelta(days=90) - sc.VN_OFFSET)]
        mod = bool(recent['modelled'].any())
        po = {'name_vi': p.get('name_vi'), 'province': p.get('province'), 'level': lvl, 'ticker': p.get('ticker'), 'region': p.get('region'),
              'mwp_dc': p.get('mwp_dc'), 'mw_ac': p.get('mw_ac'), 'stake_pct': p.get('stake_pct'), 'coord_estimated': p.get('coord_estimated'),
              'modelled_dni_dhi': mod, 'asof': asof.strftime('%Y-%m-%d'),
              'provisional_days': int((asof - asof_final).days) if asof_final is not None else int(len(act))}
        gr = U.attrs.get('gfs_ratio')
        po['bias_adjusted'] = bool(gr and gr['all'])
        po.update(view)
        pl_out[p['id']] = po
        D_all[p['id']] = (p, D)
        asof_all.append(asof); final_all.append(asof_final)
        bias[p['id']] = bias_for_plant(p, raw, U, D[~D['fc'].astype(bool)], ref, gsa_lookup(p, raw, not a.no_gsa))
    if not pl_out:
        print('Không có nhà máy nào có dữ liệu khí tượng — không ghi output', file=sys.stderr)
        return 1
    asof_g = max(asof_all)
    # công ty
    by_t = {}
    for p in plants_all:
        if p.get('ticker'):
            by_t.setdefault(p['ticker'], []).append(p)
    companies = {}
    for tk, ps in by_t.items():
        mwp_total = sum(p['mwp_dc'] for p in ps if p.get('mwp_dc'))
        stk = [p for p in ps if p.get('mwp_dc') and p.get('stake_pct') is not None]
        mwp_eq = sum(p['mwp_dc'] * p['stake_pct'] / 100.0 for p in stk) if stk else None
        items = [D_all[p['id']] for p in ps if p['id'] in D_all]
        entry = {'mwp_total': r(mwp_total, 1), 'mwp_equity': r(mwp_eq, 1) if mwp_eq is not None else None, 'covered_pct': None, 'views': {'all': None, 'equity': None}}
        if not items or not mwp_total:
            companies[tk] = entry; continue
        for key, eq in (('all', False), ('equity', True)):
            D2, use = company_daily(items, eq)
            if D2 is None:
                entry['views'][key] = None; continue
            act = D2[~D2['fc'].astype(bool) & D2['y'].notna()]
            if len(act) == 0:
                entry['views'][key] = None; continue
            asof = act.index.max()
            lvl = max((p['level'] for p, _, _ in use), key=lambda x: LEVEL_ORDER[x])
            asof_f = act[~act['prov'].astype(bool)].index.max()
            v = build_view(D2, asof, lvl, None, None)
            v['forecast'] = forecast_block(D2, asof, frun)
            cov = sum(w for _, _, w in use)
            den = mwp_eq if eq else mwp_total  # noqa
            v.update({'asof': asof.strftime('%Y-%m-%d'), 'mwp': r(cov, 1), 'covered_pct': r(cov / den * 100.0, 1) if den else None,
                      'n_plants': len(use), 'levels': {k: sum(1 for p, _, _ in use if p['level'] == k) for k in 'ABC'},
                      'provisional_days': int((asof - asof_f).days) if pd.notna(asof_f) else None})
            entry['views'][key] = v
        cv = entry['views'].get('all')
        entry['covered_pct'] = cv['covered_pct'] if cv else None
        companies[tk] = entry
    mwp_tot = sum(p['mwp_dc'] for p in plants_all if p.get('mwp_dc'))
    mwp_data = sum(p['mwp_dc'] for p in plants_all if p.get('mwp_dc') and p['id'] in pl_out)
    nas_final = [x for x in final_all if x is not None]
    nowu = dt.datetime.now(dt.timezone.utc)
    src_desc = []
    if sources_seen.get('era5') or sources_seen.get('era5t'):
        src_desc.append('ERA5 (CDS API)')
    if sources_seen.get('nasa_power'):
        src_desc.append('NASA POWER hourly (CERES SYN1deg/MERRA-2, 2016→, trễ ~3 tháng)')
    if sources_seen.get('gfs_an'):
        src_desc.append('NOAA GFS phân tích 1° (gfs_an, SƠ BỘ, lấp khoảng trống)')
    meta = {'generated_utc': nowu.strftime('%Y-%m-%dT%H:%M:%SZ'), 'asof_actual': asof_g.strftime('%Y-%m-%d'),
            'asof_final': max(nas_final).strftime('%Y-%m-%d') if nas_final else None, 'forecast_run_utc': frun,
            'benchmarks': {k: v for k, v in BENCH_LABEL.items()}, 'model': f'pvlib {pvlib.__version__}',
            'hist_source': '; '.join(src_desc) or None,
            'reference_config': {'level_B_C': ref, 'level_A': 'tilt/azimuth/hệ số nhiệt/inverter/DC:AC của nhà máy; tổn thất ngoài inverter 11,8 %; cắt AC theo MW AC',
                                 'poa': 'pvlib get_total_irradiance Hay-Davies, albedo 0,2', 'cell_temperature': 'pvlib sapm_cell open_rack_glass_glass (gió 10 m)',
                                 'decomposition': 'Erbs khi chỉ có GHI (GFS/ERA5-không-DNI)'},
            'sources': ['NASA POWER hourly API (power.larc.nasa.gov)', 'NOAA GFS 0,25° NOMADS gribfilter (dự báo)', 'NOAA GFS 1° kho AWS noaa-gfs-bdp-pds (phân tích lấp khoảng trống)',
                        'Global Solar Atlas LTA (đối chiếu bias, Solargis/World Bank CC BY 4.0)', 'ERA5 CDS: chưa bật (cần ~/.cdsapirc)'],
            'coverage': {'mwp_total': r(mwp_tot, 1), 'mwp_with_data': r(mwp_data, 1), 'pct': r(mwp_data / mwp_tot * 100.0, 1) if mwp_tot else None},
            'notes': ['Ngày tính theo giờ Việt Nam (UTC+7); chỉ tính những ngày có đủ 24 giờ dữ liệu.',
                      'Các ngày gần nhất (sau mốc dữ liệu đã cố định, asof_final) lấy từ GFS: phần phân tích còn SƠ BỘ, kèm dự báo. GFS là hệ thống khác với NASA POWER/CERES và thường cho bức xạ cao hơn ở Việt Nam, nên GHI của GFS được chia cho tỷ số GFS/NASA theo tháng (bias-report.json › gfs_over_nasa_ratio, ước từ giai đoạn hai nguồn trùng nhau gần nhất). Vì vậy số đã được hiệu chỉnh thống kê nhưng vẫn là số sơ bộ. Trường plants[id].bias_adjusted cho biết có áp dụng hay không; chạy với --no-bias-adjust để xem số thô.',
                      'GHI theo giờ của GFS (cả phân tích và dự báo) là số theo khối 3 giờ, được chia nhỏ theo chỉ số trời quang (mô hình hóa); DNI và DHI được tách bằng mô hình Erbs.',
                      'Dự báo 14 ngày lấy từ một lần chạy GFS, chưa có dải bất định (ensemble = null); các ngày càng xa càng kém tin cậy. yield_hist và ghi_hist là trung bình cùng ngày trong giai đoạn 2021–2025.',
                      'Nhà máy mức B và C dùng chung một cấu hình tham chiếu (là giả định). GWh và cf_ac_pct của mức B là ước tính, chưa tính cắt AC; mức C chỉ có chỉ số tương đối.',
                      'Chênh lệch so với lịch sử (anomaly) của doanh nghiệp tính trên chuỗi ngày đã gia quyền: suất phát điện theo MWp, hệ số công suất (CF) theo MW AC; không lấy trung bình của các anomaly từng nhà máy.']}
    obj = {'meta': meta, 'plants': pl_out, 'companies': companies}

    def clean(o):
        if isinstance(o, dict):
            return {k: clean(v) for k, v in o.items()}
        if isinstance(o, (list, tuple)):
            return [clean(v) for v in o]
        if isinstance(o, (np.floating, float)):
            return None if not np.isfinite(o) else float(o)
        if isinstance(o, np.integer):
            return int(o)
        if isinstance(o, np.bool_):
            return bool(o)
        return o
    obj = clean(obj)
    js = json.dumps(obj, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    Path(a.out_json).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out_json).write_text(js, encoding='utf-8', newline='\n')
    Path(a.out_js).write_text('window.SOLAR_POTENTIAL = ' + js + ';\n', encoding='utf-8', newline='\n')
    br = {'generated_utc': meta['generated_utc'], 'note': 'GFS phân tích 1° (gfs_an) so với NASA POWER ở giai đoạn trùng; NASA POWER/mô hình so với Global Solar Atlas dài hạn. ERA5: chưa so (không có khóa CDS).',
          'plants': clean(bias)}
    Path(a.bias).write_text(json.dumps(br, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    print(f'ghi {a.out_js} ({len(js) / 1e6:.2f} MB), {len(pl_out)} nhà máy, {len(companies)} mã; asof {meta["asof_actual"]}, final {meta["asof_final"]}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
