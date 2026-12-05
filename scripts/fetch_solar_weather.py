#!/usr/bin/env python3
"""Khí tượng cho module Tài nguyên bức xạ & tiềm năng phát điện mặt trời → data/raw/solar-weather/ (không commit, xem .gitignore: data/raw/*).

    python scripts/fetch_solar_weather.py hist [--since 2016-01-01] [--plants REE,GEG] [--workers 3] [--no-gap] [--bias-days 30]
    python scripts/fetch_solar_weather.py gfs  [--run YYYYMMDDHH] [--keep-runs 8] [--workers 4] [--force]
    python scripts/fetch_solar_weather.py all          # hist rồi gfs (lịch CI: hist hằng ngày, gfs mỗi 6 giờ — chạy `gfs` riêng được)

Master: data/solar/master.json (đổi bằng --master). Điểm tính = (lat, lon) từng nhà máy.

LỊCH SỬ (hist/<plant_id>.csv: time_utc,ghi_wm2,dni_wm2,dhi_wm2,t2m_c,ws10,sp_pa,src; time_utc = mốc ĐẦU giờ, UTC):
  1. ERA5 (CDS API) CHỈ khi có ~/.cdsapirc (không tạo/nhập khóa). Chưa có khóa → bỏ qua và ghi rõ. ssrd/fdir là J/m² tích lũy trong giờ → /3600 = W/m² tb giờ;
     DNI = fdir/cos(thiên đỉnh), DHI = ssrd − fdir. Nhánh này CHƯA được chạy thử (không có khóa trong môi trường xây dựng).
  2. NASA POWER hourly (CERES SYN1deg + MERRA-2, không cần khóa): ALLSKY_SFC_SW_DWN/DNI/DIFF (Wh/m² trong giờ = W/m² tb giờ), T2M, WS10M, PS (kPa→Pa).
     Độ phân giải gốc 0,5°×0,625° nên các nhà máy cùng ô chỉ gọi API một lần. Bức xạ POWER trễ ~3 tháng (CERES) → phần sau cùng là khoảng trống.
  3. Lấp khoảng trống: phân tích NOAA GFS 1° từ kho công khai AWS (noaa-gfs-bdp-pds, range theo .idx, không cần khóa): với mỗi run 00/06/12/18Z lấy f003, f006
     (DSWRF tb 3 giờ sau khử tích lũy, TMP 2 m, UGRD/VGRD 10 m, TCDC) → src = gfs_an (SƠ BỘ). Khi NASA POWER có số cho giờ đó thì thay bằng nasa_power (xếp hạng
     era5 > nasa_power > era5t > gfs_an). GHI giờ của gfs_an là khối 3 giờ chia theo chỉ số trời quang (mô hình hóa), DNI/DHI để trống (build tách bằng Erbs).
  Incremental: đọc mốc cuối của file, chỉ tải phần mới (gọi lại 3 ngày cuối để nhận hiệu chỉnh), retry + giãn cách, đồng thời nhỏ.
  Bộ nhớ đệm GFS-an: data/raw/solar-weather/gfs_an_cache/<run>.npz (lưới con 102–110E, 8–24N), cũng dùng cho bias-report (giai đoạn trùng với NASA POWER).

DỰ BÁO (gfs/<YYYYMMDDHH>/<plant_id>.csv: valid_utc,fhr,ghi_wm2,t2m_c,ws10,tcc + meta.json {run_utc,fetched_utc,horizon_h,...}):
  NOAA GFS 0,25° qua NOMADS gribfilter (cùng cách fetch_gfs_forecast.py): DSWRF bề mặt, TMP 2 m, UGRD/VGRD 10 m, TCDC; f003…f384 mỗi 3 giờ (16 ngày; build chỉ dùng 14).
  DSWRF khử tích lũy bằng solar_common.gfs_block_mean. Chạy tối đa 4 lần/ngày khi run mới đủ file; run đã lưu đủ thì thoát.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import io
import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd
import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
import solar_common as sc  # noqa: E402

RAW = sc.RAW
S = requests.Session()
S.headers['User-Agent'] = 'fisc-solar-potential/1.0'
POWER = 'https://power.larc.nasa.gov/api/temporal/hourly/point'
POWER_PARAMS = 'ALLSKY_SFC_SW_DWN,ALLSKY_SFC_SW_DNI,ALLSKY_SFC_SW_DIFF,T2M,WS10M,PS'
S3 = 'https://noaa-gfs-bdp-pds.s3.amazonaws.com'
PROD = 'https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod'
FILTER = ('https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl?dir=%2Fgfs.{d}%2F{h}%2Fatmos&file=gfs.t{h}z.pgrb2.0p25.f{f:03d}'
          '&var_DSWRF=on&var_TMP=on&var_UGRD=on&var_VGRD=on&var_TCDC=on&lev_surface=on&lev_2_m_above_ground=on&lev_10_m_above_ground=on'
          '&lev_entire_atmosphere=on&subregion=&leftlon=102&rightlon=110&toplat=24&bottomlat=8')
REGION = (102.0, 110.0, 8.0, 24.0)   # lon0, lon1, lat0, lat1
STEPS = list(range(3, 385, 3))
FAIL = []


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def http_get(url, tries=5, pause=2.0, **kw):
    err = None
    for k in range(tries):
        try:
            r = S.get(url, timeout=120, **kw)
            if r.status_code in (200, 206):
                return r
            err = f'HTTP {r.status_code}'
            if r.status_code in (400, 403, 404):
                break
        except requests.RequestException as e:
            err = str(e)[:120]
        time.sleep(pause * (k + 1))
    raise RuntimeError(f'{url[:110]}... {err}')


# ---------------------------------------------------------------- GRIB
import threading
_GRIB_LOCK = threading.Lock()      # eccodes không an toàn đa luồng khi khởi tạo/phân tích


def read_grib(path):
    with _GRIB_LOCK:
        return _read_grib(path)


def _read_grib(path):
    """→ list dict(short, step_type, start, end, lats↑, lons↑, grid[nj,ni]) của mọi bản tin."""
    import eccodes as ec
    out = []
    with open(path, 'rb') as fh:
        while True:
            g = ec.codes_grib_new_from_file(fh)
            if g is None:
                break
            try:
                ni, nj = ec.codes_get(g, 'Ni'), ec.codes_get(g, 'Nj')
                la = np.asarray(ec.codes_get_array(g, 'latitudes')).reshape(nj, ni)
                lo = np.asarray(ec.codes_get_array(g, 'longitudes')).reshape(nj, ni)
                v = np.asarray(ec.codes_get_values(g), dtype=float).reshape(nj, ni)
                lats, lons = la[:, 0], lo[0, :]
                if lats[0] > lats[-1]:
                    lats, v = lats[::-1], v[::-1, :]
                out.append({'short': ec.codes_get(g, 'shortName'), 'step_type': ec.codes_get(g, 'stepType'), 'level_type': ec.codes_get(g, 'typeOfLevel'),
                            'start': ec.codes_get(g, 'startStep'), 'end': ec.codes_get(g, 'endStep'), 'lats': lats, 'lons': lons, 'grid': v})
            finally:
                ec.codes_release(g)
    return out


def crop(msg, region=REGION):
    lon0, lon1, lat0, lat1 = region
    ki = np.where((msg['lons'] >= lon0 - 1e-6) & (msg['lons'] <= lon1 + 1e-6))[0]
    kj = np.where((msg['lats'] >= lat0 - 1e-6) & (msg['lats'] <= lat1 + 1e-6))[0]
    return msg['lats'][kj], msg['lons'][ki], msg['grid'][np.ix_(kj, ki)]


def pick(msgs, short, step_type=None, level_type=None):
    for m in msgs:
        if m['short'] == short and (step_type is None or m['step_type'] == step_type) and (level_type is None or m['level_type'] == level_type):
            return m
    return None


def extract_step(msgs):
    """Một bước GFS → dict biến → (lats, lons, grid) + start/end của DSWRF."""
    d = {}
    m = pick(msgs, 'sdswrf')
    if m is None:
        return None
    d['dswrf'] = crop(m); d['dswrf_start'] = m['start']; d['dswrf_end'] = m['end']
    for k, short, st in (('t2m', '2t', None), ('u10', '10u', None), ('v10', '10v', None), ('tcc', 'tcc', 'instant')):
        mm = pick(msgs, short, st)
        d[k] = crop(mm) if mm else None
    return d


# ---------------------------------------------------------------- NASA POWER
def cell_key(lat, lon):
    return (int(np.floor(lat / 0.5)), int(np.floor(lon / 0.625)))


def nasa_fetch(lat, lon, start, end):
    """→ DataFrame index = giờ (UTC, mốc đầu giờ), cột chuẩn hist, chỉ các giờ có bức xạ hợp lệ (-999 bỏ)."""
    url = (f'{POWER}?parameters={POWER_PARAMS}&community=RE&longitude={lon:.4f}&latitude={lat:.4f}'
           f'&start={start:%Y%m%d}&end={end:%Y%m%d}&format=CSV&time-standard=UTC')
    txt = http_get(url).text
    body = txt.split('-END HEADER-', 1)[1] if '-END HEADER-' in txt else txt
    df = pd.read_csv(io.StringIO(body.strip()))
    df = df.replace(-999, np.nan).replace(-999.0, np.nan)
    t = pd.to_datetime(dict(year=df.YEAR, month=df.MO, day=df.DY, hour=df.HR))
    o = pd.DataFrame({'ghi_wm2': df['ALLSKY_SFC_SW_DWN'].values, 'dni_wm2': df['ALLSKY_SFC_SW_DNI'].values, 'dhi_wm2': df['ALLSKY_SFC_SW_DIFF'].values,
                      't2m_c': df['T2M'].values, 'ws10': df['WS10M'].values, 'sp_pa': df['PS'].values * 1000.0}, index=pd.DatetimeIndex(t, name='time_utc'))
    o['src'] = 'nasa_power'
    return o[o['ghi_wm2'].notna()]


def year_chunks(start, end):
    out = []; y = start.year
    while y <= end.year:
        a = max(start, dt.date(y, 1, 1)); b = min(end, dt.date(y, 12, 31))
        out.append((a, b)); y += 1
    return out


def update_nasa(plants, since, end, workers, groups=None):
    cells = {}
    for p in plants:
        cells.setdefault(cell_key(p['lat'], p['lon']), []).append(p)
    jobs = []
    for ck, ps in cells.items():
        hist = sc.read_hist(RAW / 'hist' / f"{ps[0]['id']}.csv")
        nas = hist[hist['src'] == 'nasa_power'] if len(hist) else hist
        start = since if len(nas) == 0 else max(since, (nas.index.max() - pd.Timedelta(days=3)).date())
        for a, b in year_chunks(start, end):
            jobs.append((ck, ps[0], a, b))
    log(f'NASA POWER: {len(cells)} ô, {len(jobs)} yêu cầu')
    res = {ck: [] for ck in cells}

    def run(job):
        ck, p, a, b = job
        time.sleep(0.6)
        try:
            return ck, nasa_fetch(p['lat'], p['lon'], a, b)
        except Exception as e:  # noqa: BLE001
            FAIL.append(f"NASA POWER ô {ck} {a}→{b}: {e}")
            return ck, None
    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        for ck, df in ex.map(run, jobs):
            if df is not None:
                res[ck].append(df)
    for ck, ps in cells.items():
        if not res[ck]:
            continue
        new = pd.concat(res[ck])
        new = new[~new.index.duplicated(keep='last')]
        for p in ps:
            f = RAW / 'hist' / f"{p['id']}.csv"
            sc.write_hist(sc.merge_hist(sc.read_hist(f), new), f)
        log(f'  ô {ck}: +{len(new)} giờ ({new.index.min()} → {new.index.max()}) cho {len(ps)} nhà máy')


# ---------------------------------------------------------------- ERA5 (chỉ khi có khóa)
def update_era5(plants, since, end):
    rc = Path.home() / '.cdsapirc'
    if not rc.exists():
        log('ERA5: không có ~/.cdsapirc → bỏ qua (dùng NASA POWER). Không tạo/nhập khóa.')
        return False
    import cdsapi
    import netCDF4
    import pvlib
    c = cdsapi.Client(quiet=True)
    cache = RAW / 'era5_cache'; cache.mkdir(parents=True, exist_ok=True)
    lats = [p['lat'] for p in plants]; lons = [p['lon'] for p in plants]
    area = [max(lats) + 0.5, min(lons) - 0.5, min(lats) - 0.5, max(lons) + 0.5]
    for y in range(since.year, end.year + 1):
        for m in range(1, 13):
            if dt.date(y, m, 1) > end:
                break
            f = cache / f'era5_{y}{m:02d}.nc'
            if not f.exists() or dt.date(y, m, 1) >= end - dt.timedelta(days=100):
                c.retrieve('reanalysis-era5-single-levels', {
                    'product_type': 'reanalysis', 'data_format': 'netcdf', 'variable': [
                        'surface_solar_radiation_downwards', 'total_sky_direct_solar_radiation_at_surface', '2m_temperature',
                        '10m_u_component_of_wind', '10m_v_component_of_wind', 'surface_pressure', 'total_cloud_cover'],
                    'year': str(y), 'month': f'{m:02d}', 'day': [f'{d:02d}' for d in range(1, 32)], 'time': [f'{h:02d}:00' for h in range(24)], 'area': area}, str(f))
            ds = netCDF4.Dataset(f)
            tv = ds.variables['valid_time'] if 'valid_time' in ds.variables else ds.variables['time']
            times = pd.to_datetime(netCDF4.num2date(tv[:], tv.units, only_use_cftime_datetimes=False, only_use_python_datetimes=True))
            la, lo = ds.variables['latitude'][:], ds.variables['longitude'][:]
            for p in plants:
                i = int(np.abs(la - p['lat']).argmin()); j = int(np.abs(lo - p['lon']).argmin())
                g = lambda n: np.asarray(ds.variables[n][:, i, j], dtype=float)  # noqa: E731
                ssrd, fdir = sc.accum_j_to_wm2(g('ssrd')), sc.accum_j_to_wm2(g('fdir'))     # tích lũy giờ kết thúc tại valid_time
                start = pd.DatetimeIndex(times) - pd.Timedelta(hours=1)
                zen = pvlib.solarposition.get_solarposition((start + pd.Timedelta(minutes=30)).tz_localize('UTC'), p['lat'], p['lon'])['apparent_zenith'].values
                cz = np.cos(np.radians(np.clip(zen, 0, 89)))
                dni = np.where(zen < 85, fdir / np.maximum(cz, 0.05), 0.0)
                df = pd.DataFrame({'ghi_wm2': ssrd, 'dni_wm2': dni, 'dhi_wm2': np.maximum(ssrd - fdir, 0.0), 't2m_c': g('t2m') - 273.15,
                                   'ws10': np.hypot(g('u10'), g('v10')), 'sp_pa': g('sp'), 'src': 'era5'}, index=pd.DatetimeIndex(start, name='time_utc'))
                # tháng gần đây còn là ERA5T (sơ bộ): đánh dấu theo độ trễ 5 ngày + tháng hiện tại
                df.loc[df.index > pd.Timestamp(end) - pd.Timedelta(days=100), 'src'] = 'era5t'
                fp = RAW / 'hist' / f"{p['id']}.csv"
                sc.write_hist(sc.merge_hist(sc.read_hist(fp), df), fp)
            ds.close()
    return True


# ---------------------------------------------------------------- GFS phân tích (kho AWS) → lấp khoảng trống
def s3_step(run, f, res='1p00'):
    d, h = f'{run:%Y%m%d}', f'{run:%H}'
    key = f'gfs.{d}/{h}/atmos/gfs.t{h}z.pgrb2.{res}.f{f:03d}'
    idx = http_get(f'{S3}/{key}.idx').text.strip().splitlines()
    ent = []
    for ln in idx:
        p = ln.split(':')
        ent.append((int(p[1]), p[3], p[4], p[5]))
    want = [('DSWRF', 'surface', lambda s: 'ave' in s), ('TMP', '2 m above ground', None), ('UGRD', '10 m above ground', None),
            ('VGRD', '10 m above ground', None), ('TCDC', 'entire atmosphere', lambda s: 'ave' not in s)]
    buf = b''
    for var, lev, cond in want:
        for k, (off, v, lv, st) in enumerate(ent):
            if v == var and lv == lev and (cond is None or cond(st)):
                hdr = {'Range': f'bytes={off}-{ent[k + 1][0] - 1}'} if k + 1 < len(ent) else {'Range': f'bytes={off}-'}
                buf += http_get(f'{S3}/{key}', headers=hdr).content
                break
    with tempfile.NamedTemporaryFile(suffix='.grib2', delete=False, dir=str(RAW)) as t:
        t.write(buf); tp = t.name
    try:
        return extract_step(read_grib(tp))
    finally:
        os.unlink(tp)


def cache_an_run(run):
    """Lưu lưới con f003/f006 của một run vào npz; trả đường dẫn hoặc None nếu kho chưa có."""
    p = RAW / 'gfs_an_cache' / f'{run:%Y%m%d%H}.npz'
    if p.exists():
        return p
    try:
        s3 = s3_step(run, 3); s6 = s3_step(run, 6)
    except Exception as e:  # noqa: BLE001
        FAIL.append(f'GFS-an run {run:%Y%m%d%H}: {e}')
        return None
    if not s3 or not s6 or s3['dswrf_start'] != 0 or s6['dswrf_start'] != 0:
        FAIL.append(f'GFS-an run {run:%Y%m%d%H}: thiếu DSWRF hoặc cửa sổ không như dự kiến')
        return None
    lats, lons, _ = s3['dswrf']
    arrs = {'lats': lats, 'lons': lons}
    for tag, s in (('3', s3), ('6', s6)):
        for k in ('dswrf', 't2m', 'u10', 'v10', 'tcc'):
            arrs[f'{k}_{tag}'] = s[k][2] if s[k] is not None else np.full((len(lats), len(lons)), np.nan)
    p.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(p, **arrs)
    return p


_NPZ = {}


def _load_npz(path):
    if path not in _NPZ:
        z = np.load(path)
        _NPZ[path] = {k: z[k] for k in z.files}
    return _NPZ[path]


def an_blocks_for_plant(npz_paths, lat, lon):
    """Các run đã cache → DataFrame khối 3 giờ của một điểm (index = mốc cuối khối)."""
    rows = {}
    for run, path in npz_paths:
        z = _load_npz(path)
        la, lo = z['lats'], z['lons']
        bl = lambda k: sc.bilinear(la, lo, z[k], lat, lon)  # noqa: E731
        a3, a6 = bl('dswrf_3'), bl('dswrf_6')
        g3 = sc.gfs_block_mean(3, 0, a3)
        g6 = sc.gfs_block_mean(6, 0, a6, a3)
        for fhr, g, tag in ((3, g3, '3'), (6, g6, '6')):
            rows[run + pd.Timedelta(hours=fhr)] = {
                'ghi_wm2': g, 't2m_c': bl(f't2m_{tag}') - 273.15, 'ws10': float(np.hypot(bl(f'u10_{tag}'), bl(f'v10_{tag}'))), 'tcc': bl(f'tcc_{tag}')}
    return pd.DataFrame.from_dict(rows, orient='index').sort_index()


def latest_an_run(now):
    t = pd.Timestamp(now).floor('6h').tz_localize(None)
    for _ in range(8):
        d, h = f'{t:%Y%m%d}', f'{t:%H}'
        r = S.head(f'{S3}/gfs.{d}/{h}/atmos/gfs.t{h}z.pgrb2.1p00.f006.idx', timeout=30)
        if r.status_code in (200, 206):
            return t
        t -= pd.Timedelta(hours=6)
    return None


def fill_gap(plants, bias_days, workers):
    now = pd.Timestamp.now('UTC').tz_localize(None)
    last_run = latest_an_run(now)
    if last_run is None:
        FAIL.append('GFS-an: không tìm thấy run nào trên kho AWS'); return
    # điểm bắt đầu khoảng trống = giờ cuối có GHI hợp lệ (mọi nguồn) của mỗi nhà máy
    starts = {}; nasa_end = None
    for p in plants:
        h = sc.read_hist(RAW / 'hist' / f"{p['id']}.csv")
        h = h[h['ghi_wm2'].notna()] if len(h) else h
        starts[p['id']] = (h.index.max() + pd.Timedelta(hours=1)) if len(h) else None
        nas = h[h['src'].isin(['nasa_power', 'era5'])] if len(h) else h
        if len(nas):
            nasa_end = nas.index.max() if nasa_end is None else max(nasa_end, nas.index.max())
    if nasa_end is None:
        log('GFS-an: chưa có chuỗi NASA/ERA5, không lấp'); return
    gap0 = min([s for s in starts.values() if s is not None] or [nasa_end + pd.Timedelta(hours=1)])
    first = min(gap0, nasa_end - pd.Timedelta(days=bias_days)).floor('6h')
    runs = list(pd.date_range(first, last_run, freq='6h'))
    log(f'GFS-an: {len(runs)} run ({runs[0]} → {runs[-1]}), khoảng trống từ {gap0}; NASA/ERA5 hết {nasa_end}')
    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        paths = list(ex.map(cache_an_run, runs))
    ok = [(r, p) for r, p in zip(runs, paths) if p is not None]
    # chỉ lấp phần khoảng trống (không đưa giai đoạn bias vào hist)
    gap_runs = [(r, p) for r, p in ok if r + pd.Timedelta(hours=6) > gap0]
    for p in plants:
        fp = RAW / 'hist' / f"{p['id']}.csv"
        old = sc.read_hist(fp)
        s0 = starts[p['id']] or gap0
        blocks = an_blocks_for_plant(gap_runs, p['lat'], p['lon'])
        if len(blocks) == 0:
            continue
        hr = sc.blocks_to_hourly(blocks, p['lat'], p['lon'])
        hr = hr[(hr.index >= s0) & hr['ghi_wm2'].notna()]
        if len(hr) == 0:
            continue
        new = pd.DataFrame({'ghi_wm2': hr['ghi_wm2'], 'dni_wm2': np.nan, 'dhi_wm2': np.nan, 't2m_c': hr['t2m_c'], 'ws10': hr['ws10'], 'sp_pa': np.nan, 'src': 'gfs_an'})
        new.index.name = 'time_utc'
        sc.write_hist(sc.merge_hist(old, new), fp)
    log(f'GFS-an: đã lấp {len(gap_runs)} run cho {len(plants)} nhà máy')


# ---------------------------------------------------------------- GFS dự báo
def latest_run(now):
    t = pd.Timestamp(now).floor('6h').tz_localize(None)
    for _ in range(12):
        d, h = f'{t:%Y%m%d}', f'{t:%H}'
        try:
            if S.head(f'{PROD}/gfs.{d}/{h}/atmos/gfs.t{h}z.pgrb2.0p25.f384', timeout=30).status_code == 200:
                return t
        except requests.RequestException:
            pass
        t -= pd.Timedelta(hours=6)
    return None


def fetch_step(run, f, cache):
    p = cache / f'f{f:03d}.grib2'
    if not (p.exists() and p.stat().st_size > 100):
        url = FILTER.format(d=f'{run:%Y%m%d}', h=f'{run:%H}', f=f)
        r = http_get(url, tries=5, pause=3.0)
        if r.content[:4] != b'GRIB':
            raise RuntimeError('không phải GRIB')
        p.write_bytes(r.content)
        time.sleep(0.15)
    return extract_step(read_grib(p))


def update_gfs(plants, run_arg, keep, workers, force):
    now = pd.Timestamp.now('UTC').tz_localize(None)
    run = pd.Timestamp(dt.datetime.strptime(run_arg, '%Y%m%d%H')) if run_arg else latest_run(now)
    if run is None:
        FAIL.append('GFS: NOMADS không có run nào đủ f384'); return
    out = RAW / 'gfs' / f'{run:%Y%m%d%H}'
    meta_p = out / 'meta.json'
    if meta_p.exists() and not force:
        m = json.loads(meta_p.read_text(encoding='utf-8'))
        if m.get('complete') and set(m.get('plants', [])) >= {p['id'] for p in plants}:
            log(f'GFS: run {run:%Y%m%d%H}Z đã đủ, bỏ qua'); return
    cache = RAW / 'gfs_cache' / f'{run:%Y%m%d%H}'; cache.mkdir(parents=True, exist_ok=True)
    log(f'GFS: run {run:%Y%m%d%H}Z, {len(STEPS)} bước')
    steps = {}

    def one(f):
        try:
            return f, fetch_step(run, f, cache)
        except Exception as e:  # noqa: BLE001
            FAIL.append(f'GFS {run:%Y%m%d%H} f{f:03d}: {e}')
            return f, None
    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        for f, d in ex.map(one, STEPS):
            steps[f] = d
    missing = [f for f in STEPS if steps.get(f) is None]
    rows = {p['id']: [] for p in plants}
    prev_raw = {p['id']: None for p in plants}
    for f in STEPS:
        d = steps.get(f)
        for p in plants:
            pid = p['id']
            if d is None:
                prev_raw[pid] = None; rows[pid].append((f, np.nan, np.nan, np.nan, np.nan)); continue
            la, lo, g = d['dswrf']
            a = sc.bilinear(la, lo, g, p['lat'], p['lon'])
            blk = sc.gfs_block_mean(f, d['dswrf_start'], a, prev_raw[pid])
            prev_raw[pid] = a
            bl = lambda k: sc.bilinear(*d[k], p['lat'], p['lon']) if d[k] is not None else float('nan')  # noqa: E731
            t2 = bl('t2m') - 273.15
            ws = float(np.hypot(bl('u10'), bl('v10')))
            rows[pid].append((f, np.nan if blk is None else blk, t2, ws, bl('tcc')))
    out.mkdir(parents=True, exist_ok=True)
    for p in plants:
        df = pd.DataFrame(rows[p['id']], columns=['fhr', 'ghi_wm2', 't2m_c', 'ws10', 'tcc'])
        df.insert(0, 'valid_utc', [(run + pd.Timedelta(hours=int(f))).strftime('%Y-%m-%dT%H:%M:%SZ') for f in df['fhr']])
        for c, nd in (('ghi_wm2', 1), ('t2m_c', 2), ('ws10', 2), ('tcc', 1)):
            df[c] = df[c].round(nd)
        df.to_csv(out / f"{p['id']}.csv", index=False, lineterminator='\n')
    meta = {'run_utc': f'{run:%Y-%m-%dT%H:%M:%SZ}', 'fetched_utc': f'{now:%Y-%m-%dT%H:%M:%SZ}', 'horizon_h': STEPS[-1], 'step_h': 3,
            'complete': not missing, 'missing_fhr': missing, 'plants': [p['id'] for p in plants], 'grid': 'NOAA GFS 0,25° NOMADS, nội suy song tuyến tại điểm nhà máy',
            'dswrf': 'tb khối 3 giờ (fhr−3, fhr] sau khử tích lũy; ghi_wm2 = W/m²'}
    meta_p.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    shutil.rmtree(cache, ignore_errors=True)
    runs = sorted([d for d in (RAW / 'gfs').iterdir() if d.is_dir()], reverse=True)
    for d in runs[keep:]:
        shutil.rmtree(d, ignore_errors=True)
    log(f'GFS: ghi {out} (thiếu {len(missing)} bước)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['hist', 'gfs', 'all'])
    ap.add_argument('--master'); ap.add_argument('--raw'); ap.add_argument('--plants')
    ap.add_argument('--since', default='2016-01-01'); ap.add_argument('--end')
    ap.add_argument('--workers', type=int, default=3); ap.add_argument('--no-gap', action='store_true')
    ap.add_argument('--bias-days', type=int, default=30)
    ap.add_argument('--run'); ap.add_argument('--keep-runs', type=int, default=8); ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    if a.raw:
        sc.RAW = Path(a.raw); globals()['RAW'] = Path(a.raw)
    RAW.mkdir(parents=True, exist_ok=True)
    if not (Path(a.master) if a.master else sc.MASTER).exists():
        log('Chưa có data/solar/master.json → không có nhà máy để tải'); return 1
    plants = sc.pilot_filter(sc.load_master(a.master), a.plants)
    log(f'{len(plants)} nhà máy có tọa độ')
    end = dt.date.fromisoformat(a.end) if a.end else dt.datetime.utcnow().date()
    since = dt.date.fromisoformat(a.since)
    if a.mode in ('hist', 'all'):
        used_era5 = update_era5(plants, since, end)
        if not used_era5:
            update_nasa(plants, since, end, a.workers)
        if not a.no_gap:
            fill_gap(plants, a.bias_days, a.workers + 3)
    if a.mode in ('gfs', 'all'):
        update_gfs(plants, a.run, a.keep_runs, max(a.workers, 4), a.force)
    if FAIL:
        log('LỖI/THIẾU:'); [log(' -', x) for x in FAIL[:40]]
    return 0


if __name__ == '__main__':
    sys.exit(main())
