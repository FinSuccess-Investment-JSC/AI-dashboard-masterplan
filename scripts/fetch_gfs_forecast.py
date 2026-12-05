#!/usr/bin/env python3
"""Mưa DỰ BÁO NOAA GFS 0,25° bình quân lưu vực hồ thủy điện → data/hydro/rainfall/forecast.json (Điện › Thủy điện › 2.3 Lượng mưa lưu vực).

    python scripts/fetch_gfs_forecast.py [--run YYYYMMDDHH] [--out data/hydro/rainfall/forecast.json] [--workers 4] [--keep-runs 8]

Nguồn công khai, không cần đăng nhập: NOAA NOMADS (gribfilter, chỉ biến APCP + vùng 97–110°E, 8–27°N ≈ 8 KB/bước).
Không chạy được trên NOMADS thì báo lỗi, giữ file cũ (không điền số). Chạy tối đa 4 lần/ngày (sau khi run 00/06/12/18Z đủ file, thường ~4,5 giờ sau giờ run).
Incremental: nếu run mới nhất đã đủ file đúng là run đang lưu thì thoát, không ghi lại.

Cách xử lý lượng mưa tích lũy (đã kiểm trên metadata GRIB thật, run 05/12/2026 00Z):
  Mỗi file fHHH của gfs.pgrb2.0p25 chứa HAI trường APCP: (a) tổng tích lũy từ đầu run, stepRange "0-H"; (b) gói 6 giờ, stepRange "0-3","0-6","6-9","6-12","12-15"…
  (gói reset mỗi 6 giờ). Script CHỈ dùng trường (a) (startStep = 0) và lấy hiệu hai bước 3 giờ liên tiếp:
  mưa(H−3, H] = tổng(H) − tổng(H−3), tổng(0)=0. Không cộng các gói 6 giờ với nhau (sẽ trùng/lệch). Gói 6 giờ dùng để kiểm chéo:
  tổng(H) − tổng(H−3 hoặc H−6 tại mốc gói) phải khớp gói; sai lệch > 0,13 mm thì ghi cảnh báo (GRIB nén theo bước 0,0625 mm; hiệu hai giá trị lệch tối đa 0,125 mm mỗi ô).
Bước: 3 giờ (f003…f384, 128 file) — dùng file 3 giờ cho cả horizon để một cách xử lý duy nhất. Bước 1 giờ chỉ có đến f120.
Đơn vị kg m⁻² = mm. Ngày = NGÀY UTC (00–24h UTC) để cùng cơ sở với IMERG ngày (daily.json); KHÔNG gộp theo UTC+7 vì mốc 17h UTC không trùng bước 3 giờ.
Ngày chỉ có mm khi đủ 8 bước 3 giờ trong ngày UTC đó; thiếu thì mm = null (run 06/12/18Z không có bước 00–06/00–12/00–18Z của ngày chạy). Xuất 15 ngày
(từ ngày chạy d0 đến d0+14): luôn có ≥14 ngày đủ bước kể từ ngày đầu tiên có đủ (horizon 384 giờ).
Trọng số: giao diện tích ô GFS 0,25° (tâm tại điểm lưới, ±0,125°) với polygon lưu vực, EPSG:6933 → data/hydro/rainfall/weights-gfs.json (tính một lần,
dựng lại bằng --rebuild-weights; cần shapely + pyproj, chạy hằng ngày chỉ cần numpy, eccodes, requests).
Giới hạn: GFS là mô hình số, KHÁC hệ thống với IMERG (quan sát vệ tinh): không coi đồng nhất, không cộng dồn thực tế + dự báo thành một chuỗi chưa hiệu chỉnh;
lưới 0,25° (~28 km) làm mịn mưa địa hình ở lưu vực nhỏ (Thượng Kon Tum, Hàm Thuận). Có thể bổ sung NOAA GEFS (30 thành viên) để có dải bất định.
Lịch sử: giữ `history` (tối đa --keep-runs run gần nhất, mm theo ngày) để theo dõi độ ổn định giữa các lần chạy.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np
import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/hydro/rainfall/forecast.json'
WG = ROOT / 'data/hydro/rainfall/weights-gfs.json'
BASINS = ROOT / 'data/hydro/rainfall/basins.geojson'
CACHE = ROOT / 'data/raw/gfs-cache'
PROD = 'https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod'
FILTER = ('https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl?dir=%2Fgfs.{d}%2F{h}%2Fatmos&file=gfs.t{h}z.pgrb2.0p25.f{f:03d}'
          '&var_APCP=on&lev_surface=on&subregion=&leftlon=97&rightlon=110&toplat=27&bottomlat=8')
STEPS = list(range(3, 385, 3))
N_DAYS = 15
S = requests.Session()
S.headers['User-Agent'] = 'fisc-hydro-rain/1.0'


def build_weights():
    from pyproj import Transformer
    from shapely import STRtree
    from shapely.geometry import box, shape
    from shapely.ops import transform
    to_m = Transformer.from_crs(4326, 6933, always_xy=True).transform
    pts = [(97.0 + 0.25 * i, 27.0 - 0.25 * j) for i in range(53) for j in range(77)]
    cells = [transform(to_m, box(x - .125, y - .125, x + .125, y + .125)) for x, y in pts]
    tree = STRtree(cells)
    out = {'schema': 1, 'grid': 'NOAA GFS 0,25°, tâm ô tại điểm lưới 97–110°E, 8–27°N, ô ±0,125°', 'method': 'diện tích giao ô × polygon lưu vực, EPSG:6933', 'basins': {}}
    feats = json.loads(BASINS.read_text(encoding='utf-8'))['features']
    inc = BASINS.with_name('basins-incremental.geojson')        # lưu vực gia nhập giữa các hồ bậc thang: khóa 'hồ|incremental' (cùng quy ước weights.json)
    if inc.exists():
        feats += json.loads(inc.read_text(encoding='utf-8'))['features']
    for f in feats:
        p = f['properties']; poly = transform(to_m, shape(f['geometry'])); w = []
        key = p['reservoir'] if p['basin_type'] == 'upstream_total' else f"{p['reservoir']}|{p['basin_type']}"
        for k in tree.query(poly):
            ar = cells[k].intersection(poly).area / 1e6
            if ar > 1e-6:
                w.append([pts[k][0], pts[k][1], round(ar, 3)])
        out['basins'][key] = {'area_km2': round(poly.area / 1e6, 1), 'weighted_area_km2': round(sum(x[2] for x in w), 1), 'n_cells': len(w), 'cells': w}
    WG.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    return out


def head_ok(url):
    try:
        return S.head(url, timeout=30).status_code == 200
    except requests.RequestException:
        return False


def latest_run(now):
    """Run mới nhất đã đủ file (kiểm file cuối f384 trên kho pub)."""
    t = now.replace(minute=0, second=0, microsecond=0, hour=now.hour // 6 * 6)
    for _ in range(12):
        d, h = f'{t:%Y%m%d}', f'{t:%H}'
        if head_ok(f'{PROD}/gfs.{d}/{h}/atmos/gfs.t{h}z.pgrb2.0p25.f384'):
            return t
        t -= dt.timedelta(hours=6)
    return None


def fetch_step(run, f, cache):
    p = cache / f'f{f:03d}.grib2'
    if p.exists() and p.stat().st_size > 100:
        return p
    url = FILTER.format(d=f'{run:%Y%m%d}', h=f'{run:%H}', f=f)
    for k in range(5):
        try:
            r = S.get(url, timeout=90)
            if r.status_code == 200 and r.content[:4] == b'GRIB':
                p.write_bytes(r.content)
                time.sleep(0.15)
                return p
        except requests.RequestException:
            pass
        time.sleep(3 * (k + 1))
    return None


def read_apcp(path):
    """→ (tổng 0-H phẳng, gói 6h phẳng hoặc None, lats, lons). Chỉ nhận trường có startStep=0 làm tổng."""
    import eccodes as ec
    tot = bucket = lats = lons = None
    with open(path, 'rb') as fh:
        while True:
            g = ec.codes_grib_new_from_file(fh)
            if g is None:
                break
            try:
                if ec.codes_get(g, 'shortName') != 'tp' or ec.codes_get(g, 'stepType') != 'accum':
                    continue
                st, en = ec.codes_get(g, 'startStep'), ec.codes_get(g, 'endStep')
                v = ec.codes_get_values(g)
                if lats is None:
                    lats, lons = ec.codes_get_array(g, 'latitudes'), ec.codes_get_array(g, 'longitudes')
                if st == 0:
                    tot = (en, v)
                else:
                    bucket = (st, en, v)
            finally:
                ec.codes_release(g)
    return tot, bucket, lats, lons


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--run')
    ap.add_argument('--out', default=str(OUT))
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--keep-runs', type=int, default=8)
    ap.add_argument('--rebuild-weights', action='store_true')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    out_path = Path(a.out)
    if a.rebuild_weights or not WG.exists():
        build_weights(); print('đã dựng', WG.name, file=sys.stderr)
    W = json.loads(WG.read_text(encoding='utf-8'))['basins']
    now = dt.datetime.now(dt.timezone.utc)
    run = dt.datetime.strptime(a.run, '%Y%m%d%H').replace(tzinfo=dt.timezone.utc) if a.run else latest_run(now)
    if run is None:
        sys.exit('không tìm thấy run GFS đủ file; giữ dữ liệu cũ')
    old = json.loads(out_path.read_text(encoding='utf-8')) if out_path.exists() else {}
    if old.get('model_run_at') == run.isoformat(timespec='seconds') and not a.force:
        print('run', run.isoformat(), 'đã có, giữ nguyên'); return
    cache = CACHE / f'{run:%Y%m%d%H}'; cache.mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(max_workers=a.workers) as ex:
        paths = dict(zip(STEPS, ex.map(lambda f: fetch_step(run, f, cache), STEPS)))
    got = [f for f in STEPS if paths[f]]
    print(f'run {run:%Y-%m-%d %HZ}: {len(got)}/{len(STEPS)} bước tải được', file=sys.stderr)
    if len(got) < len(STEPS) * 0.9:
        sys.exit('thiếu quá nhiều bước; giữ dữ liệu cũ')
    # đọc, lập chỉ mục tọa độ → vị trí phẳng
    tot, warn, lats, lons = {}, 0, None, None
    for f in got:
        t, b, la, lo = read_apcp(paths[f])
        if t is None or t[0] != f:
            print('bước', f, 'không có tổng 0-H hợp lệ, bỏ', file=sys.stderr); continue
        if lats is None:
            lats, lons = la, lo
            lons = np.where(lons > 180, lons - 360, lons)
            pos = {(round(float(x), 3), round(float(y), 3)): i for i, (x, y) in enumerate(zip(lons, lats))}
        tot[f] = t[1]
        if b is not None and b[1] == f:           # kiểm chéo với gói 6 giờ: b = tổng(f) − tổng(b.start) ở mọi mốc gói
            prev = tot.get(b[0]) if b[0] in tot else (np.zeros_like(t[1]) if b[0] == 0 else None)
            if prev is not None and float(np.nanmax(np.abs((t[1] - prev) - b[2]))) > 0.13:
                warn += 1
    res = {}
    for name, w in W.items():
        idx = np.array([pos.get((round(x, 3), round(y, 3)), -1) for x, y, _ in w['cells']])
        wa = np.array([c[2] for c in w['cells']])
        ok = idx >= 0
        covp = round(float(wa[ok].sum() / wa.sum() * 100), 1)
        mean = {}
        for f, v in tot.items():
            mean[f] = float((v[idx[ok]] * wa[ok]).sum() / wa[ok].sum())
        mean[0] = 0.0
        d0 = run.replace(hour=0)
        days, n_ok = [], 0
        for k in range(N_DAYS):
            ds = d0 + dt.timedelta(days=k)
            hrs = [int((ds + dt.timedelta(hours=3 * s) - run).total_seconds() // 3600) for s in range(9)]   # 9 mốc → 8 bước 3 giờ
            if all(h in mean for h in hrs):
                v = mean[hrs[-1]] - mean[hrs[0]]                # = tổng 8 bước (đồng nhất, không cộng gói 6 giờ)
                days.append({'date': ds.date().isoformat(), 'mm': round(max(0.0, v), 1) if v > -0.05 else None, 'cov': covp}); n_ok += v > -0.05
            else:
                days.append({'date': ds.date().isoformat(), 'mm': None, 'cov': None})
        inc = [f for f in STEPS if f in mean and f - 3 in mean]
        res[name] = {'days': days, 'n_steps': len(inc)}
    runs_iso = run.isoformat(timespec='seconds')
    hist = [h for h in old.get('history', []) if h['model_run_at'] != runs_iso]
    if old.get('reservoirs') and old.get('model_run_at'):
        hist.append({'model_run_at': old['model_run_at'], 'start': old['reservoirs'][next(iter(old['reservoirs']))]['days'][0]['date'],
                     'mm': {n: [d['mm'] for d in r['days']] for n, r in old['reservoirs'].items()}})
    hist = sorted(hist, key=lambda h: h['model_run_at'])[-a.keep_runs:]
    body = {'schema': 1, 'model': 'NOAA GFS 0.25°', 'model_run_at': runs_iso, 'source_url': PROD + '/ (NOMADS gribfilter_gfs_0p25, APCP surface)',
            'day_basis': 'ngày UTC (00–24h UTC), cùng cơ sở với IMERG ngày; mm chỉ khi đủ 8 bước 3 giờ', 'accumulation': 'hiệu hai tổng 0-H liên tiếp (bước 3 giờ), không cộng gói 6 giờ',
            'step_hours': 3, 'horizon_hours': 384, 'updated_at': now.isoformat(timespec='seconds'), 'bucket_crosscheck_warnings': warn, 'reservoirs': res, 'history': hist}
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(body, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    # giữ cache 2 run gần nhất
    for d in sorted(p for p in CACHE.iterdir() if p.is_dir())[:-2]:
        shutil.rmtree(d, ignore_errors=True)
    print('ghi', out_path, len(res), 'hồ, run', runs_iso, f'cảnh báo kiểm chéo gói 6h: {warn}')


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
