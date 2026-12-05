#!/usr/bin/env python3
"""Mưa ngày bình quân lưu vực hồ thủy điện từ NASA GPM IMERG V07 (Final > Late > Early) → data/hydro/rainfall/daily.json.

    EARTHDATA_TOKEN=... python scripts/fetch_imerg_daily.py [--since 2016-01-01] [--workers 6] [--cache data/raw/imerg-cache]

Mỗi ngày chọn bản chất lượng cao nhất đang có: Final (GPM_3IMERGDF) > Late (DL) > Early (DE). Ngày đã lưu ở bản thấp hơn sẽ tải lại khi bản cao hơn
xuất hiện (run F/L/E). Lấy lưới con (97–110°E, 8–27°N) qua OPeNDAP (≈50 KB/ngày thay vì 32 MB), lưu cache .npz để tính lại khi đổi lưu vực,
rồi áp trọng số diện tích tính sẵn (hydro_rain_weights.py). Không điền ngày thiếu; ô ngoài vùng phủ (fill −9999.9) không tính và làm giảm độ phủ không gian.
LƯU Ý: sản phẩm ngày của IMERG là ngày UTC (00–24h UTC = 07h–07h hôm sau giờ Việt Nam), chưa phải ngày UTC+7.
Token: biến môi trường EARTHDATA_TOKEN (Earthdata Login → Generate Token; hết hạn ~60 ngày). Không ghi token vào repo/log.
Cần numpy, netCDF4, requests.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import json
import os
import re
import sys
import threading
import time
from pathlib import Path

import netCDF4
import numpy as np
import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/hydro/rainfall/daily.json'
WEIGHTS = ROOT / 'data/hydro/rainfall/weights.json'
BASE = 'https://gpm1.gesdisc.eosdis.nasa.gov'
PRODUCTS = [('F', 'GPM_3IMERGDF.07', '3B-DAY'), ('L', 'GPM_3IMERGDL.07', '3B-DAY-L'), ('E', 'GPM_3IMERGDE.07', '3B-DAY-E')]
RANK = {'F': 3, 'L': 2, 'E': 1}
FILL = -9999.9
S = requests.Session()
listing_cache = {}
NC_LOCK = threading.Lock()


def get(url, tries=4, **kw):
    for k in range(tries):
        try:
            r = S.get(url, timeout=120, **kw)
            if r.status_code in (200, 404):
                return r
        except requests.RequestException:
            pass
        time.sleep(2 * (k + 1))
    return None


def listing(pid, ym):
    key = (pid, ym)
    if key not in listing_cache:
        r = get(f'{BASE}/data/GPM_L3/{pid}/{ym}/')
        files = {}
        if r is not None and r.status_code == 200:
            for m in re.finditer(r'href="([^"/]*3IMERG\.(\d{8})-S000000-E235959\.(V\d+[A-Z])\.nc4)"', r.text):
                files[m.group(2)] = (m.group(1), m.group(3))
        listing_cache[key] = files
    return listing_cache[key]


def available(day):
    """Bản tốt nhất có cho ngày: (run, tên file, phiên bản, thư mục sản phẩm)."""
    ds = day.strftime('%Y%m%d'); ym = day.strftime('%Y/%m')
    for run, pid, _ in PRODUCTS:
        f = listing(pid, ym).get(ds)
        if f:
            return run, f[0], f[1], pid
    return None


def fetch_grid(day, run, name, pid, cache):
    p = cache / f'{day:%Y%m%d}_{run}.npz'
    if p.exists():
        return np.load(p)['p']
    url = f'{BASE}/opendap/GPM_L3/{pid}/{day:%Y/%m}/{name}.dap.nc4?dap4.ce=/precipitation[0][2770:2899][980:1170];/lon[2770:2899];/lat[980:1170];/time[0]'
    r = get(url)
    if r is None or r.status_code != 200:
        return None
    with NC_LOCK:   # netCDF-C không an toàn khi đọc song song nhiều luồng (lỗi 'NetCDF: Not a valid ID'); tải song song, đọc tuần tự
        d = netCDF4.Dataset('mem', memory=r.content)
        a = np.array(d['precipitation'][0], dtype='float32')      # [lon][lat]
        d.close()
    np.savez_compressed(p, p=a)
    return a


def basin_mean(a, cells):
    tot = cov = s = 0.0
    for i, j, w in cells:
        v = float(a[i, j]); tot += w
        if v > -9000 and np.isfinite(v):
            s += v * w; cov += w
    return (round(s / cov, 3) if cov else None), (round(cov / tot * 100, 1) if tot else 0.0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2016-01-01')
    ap.add_argument('--workers', type=int, default=6)
    ap.add_argument('--cache', default=str(ROOT / 'data/raw/imerg-cache'))
    ap.add_argument('--recompute', action='store_true', help='tính lại mọi ngày từ cache (khi đổi lưu vực/trọng số); ngày chưa có cache vẫn được tải')
    a = ap.parse_args()
    tok = os.environ.get('EARTHDATA_TOKEN')
    if not tok:
        sys.exit('thiếu EARTHDATA_TOKEN')
    S.headers['Authorization'] = f'Bearer {tok}'
    cache = Path(a.cache); cache.mkdir(parents=True, exist_ok=True)
    W = json.loads(WEIGHTS.read_text(encoding='utf-8'))['basins']
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'days': {}}
    days = old['days']                      # 'YYYY-MM-DD' → {run, ver, mm:{hồ:[mm, cov%]}}
    start, today = dt.date.fromisoformat(a.since), dt.date.today()
    todo = []
    d = start
    while d <= today:
        k = d.isoformat(); have = days.get(k)
        miss = a.recompute or have is None or set(W) - set(have['mm']) or RANK[have['run']] < 3
        if miss:
            todo.append(d)
        d += dt.timedelta(days=1)
    # liệt kê trước theo tháng để không gọi trùng
    months = sorted({(pid, d.strftime('%Y/%m')) for d in todo for _, pid, _ in PRODUCTS})
    with cf.ThreadPoolExecutor(max_workers=a.workers) as ex:
        list(ex.map(lambda k: listing(*k), months))
    work = []
    for d in todo:
        b = available(d)
        k = d.isoformat()
        if not b:
            continue
        have = days.get(k)
        if have and not a.recompute and RANK[have['run']] >= RANK[b[0]] and have.get('ver') == b[2] and not (set(W) - set(have['mm'])):
            continue
        work.append((d, b))
    print(f'{len(todo)} ngày cần xét, {len(work)} ngày tải/tính lại', flush=True)

    def one(item):
        d, (run, name, ver, pid) = item
        g = fetch_grid(d, run, name, pid, cache)
        if g is None:
            return d, None
        return d, {'run': run, 'ver': ver, 'mm': {n: basin_mean(g, w['cells']) for n, w in W.items()}}
    n = 0
    with cf.ThreadPoolExecutor(max_workers=a.workers) as ex:
        for d, res in ex.map(one, work):
            n += 1
            if res:
                days[d.isoformat()] = res
            else:
                print(f'::warning::không tải được IMERG ngày {d} (giữ nguyên, thử lại lượt sau)', flush=True)
            if n % 200 == 0:
                print(f'  {n}/{len(work)} · {d}', flush=True)
    ks = sorted(days)
    out = {'schema': 1, 'source': 'NASA GPM IMERG V07 (GES DISC)', 'unit': 'mm/ngày', 'day_basis': 'ngày UTC (00–24h UTC)', 'weights': 'weights.json',
           'runs': {'F': 'Final', 'L': 'Late (sơ bộ)', 'E': 'Early (sơ bộ)'}, 'updated_at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
           'first': ks[0] if ks else None, 'last': ks[-1] if ks else None, 'days': {k: days[k] for k in ks}}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    missing = [k for k in (start + dt.timedelta(i) for i in range((dt.date.fromisoformat(ks[-1]) - start).days + 1)) if k.isoformat() not in days] if ks else []
    print('ghi', OUT, len(ks), 'ngày; thiếu', len(missing))


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
