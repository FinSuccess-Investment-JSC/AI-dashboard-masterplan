#!/usr/bin/env python3
"""Tính sẵn chỉ số mưa lưu vực hồ thủy điện từ data/hydro/rainfall/daily.json → data/hydro/rainfall/metrics.json + data/hydro-rainfall.js (window.HYDRO_RAIN).

    python scripts/build_hydro_rain_metrics.py

Thuần Python (không cần numpy). Quy tắc:
- Mưa ngày chỉ dùng khi độ phủ không gian ≥ 90% diện tích lưu vực; ngày thiếu/không đủ độ phủ là None (KHÔNG phải 0 mm).
- Cộng dồn trượt N ngày (7/14/30/90) chỉ tính khi đủ N ngày có số; thiếu thì None, không cộng phần có.
- So sánh cùng kỳ: với mỗi năm benchmark lấy đúng cộng dồn N ngày kết thúc cùng ngày–tháng (29/2 → 28/2). Benchmark 5 năm = 2021–2025 (cần ≥3 năm hợp lệ),
  10 năm = 2016–2025 (cần ≥6). Năm benchmark không gồm năm đang xét nếu năm đó nằm trong khoảng.
- Percentile = vị trí giữa (mid-rank) của giá trị hiện tại trong các năm benchmark, 0–100; chỉ có nghĩa khi benchmark đủ năm.
- Anomaly % chỉ tính khi trung bình benchmark ≥ MIN_MEAN(N) = max(5, 0,5·N) mm; ngược lại để None, hiển thị chênh lệch mm và percentile.
- Dữ liệu sơ bộ: cộng dồn nào có ngày Early/Late thì đánh dấu provisional (run E/L), chỉ thuần Final mới là 'final'.
Dự báo (GFS) nếu có data/hydro/rainfall/forecast.json thì ghép vào; chưa có thì forecast = null (không điền số giả).
"""
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DAILY = ROOT / 'data/hydro/rainfall/daily.json'
FCST = ROOT / 'data/hydro/rainfall/forecast.json'
OUT_JSON = ROOT / 'data/hydro/rainfall/metrics.json'
OUT_JS = ROOT / 'data/hydro-rainfall.js'
WINDOWS = (7, 14, 30, 90)
MIN_COV = 90.0
BENCH = {'5y': (2021, 2025, 3), '10y': (2016, 2025, 6)}
HEAT_WEEKS = 26
LOW_CELLS = 15   # lưu vực chỉ rơi vào < 15 ô IMERG 0,1° (≈ vài trăm km²) thì mưa bình quân kém đại diện: giao diện gắn cảnh báo


def min_mean(n):
    return max(5.0, 0.5 * n)


def mdays(y, m):
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(1)).day


def same_day(y, d):
    return dt.date(y, d.month, min(d.day, mdays(y, d.month)))


def mean(a):
    return sum(a) / len(a) if a else None


def pct_rank(v, arr):
    lo = sum(1 for x in arr if x < v); eq = sum(1 for x in arr if x == v)
    return round((lo + eq / 2) / len(arr) * 100, 0)


def main():
    D = json.loads(DAILY.read_text(encoding='utf-8'))
    days = D['days']; first = dt.date.fromisoformat(D['first']); last = dt.date.fromisoformat(D['last'])
    WEIGHTS = json.loads((ROOT / 'data/hydro/rainfall/weights.json').read_text(encoding='utf-8'))['basins']
    SHARED = {f['properties']['reservoir']: f['properties'].get('shared_subbasin_with') for f in json.loads((ROOT / 'data/hydro/rainfall/basins.geojson').read_text(encoding='utf-8'))['features']}
    names = sorted({n for v in days.values() for n in v['mm'] if '|' not in n})   # lưu vực gia nhập ('hồ|incremental') chưa hiển thị ở giao diện
    n_days = (last - first).days + 1
    fc = json.loads(FCST.read_text(encoding='utf-8')) if FCST.exists() else None
    res = {}
    for name in names:
        mm = [None] * n_days; run = [None] * n_days
        for k, v in days.items():
            x = v['mm'].get(name)
            if x and x[0] is not None and x[1] >= MIN_COV:
                i = (dt.date.fromisoformat(k) - first).days; mm[i] = x[0]; run[i] = v['run']
        pre = [0.0]; bad = [0]; prov = [0]
        for i in range(n_days):
            pre.append(pre[-1] + (mm[i] or 0.0)); bad.append(bad[-1] + (mm[i] is None)); prov.append(prov[-1] + (run[i] in ('E', 'L')))

        def roll(end, n):
            """(tổng mm, có ngày sơ bộ) của n ngày kết thúc `end`; None nếu thiếu số hoặc ngoài dữ liệu."""
            j = (end - first).days
            if j < n - 1 or j >= n_days:
                return None
            if bad[j + 1] - bad[j + 1 - n]:
                return None
            return round(pre[j + 1] - pre[j + 1 - n], 1), bool(prov[j + 1] - prov[j + 1 - n])

        def bench(end, n, key):
            y0, y1, need = BENCH[key]
            vals = [roll(same_day(y, end), n) for y in range(y0, y1 + 1) if y != end.year]
            vals = [v[0] for v in vals if v]
            return vals if len(vals) >= need else None

        def stats(end, n, key):
            cur = roll(end, n)
            if not cur:
                return None
            b = bench(end, n, key)
            o = {'mm': cur[0], 'status': 'provisional' if cur[1] else 'final', 'benchmark': key}
            if b:
                m = mean(b)
                o.update(mean=round(m, 1), min=round(min(b), 1), max=round(max(b), 1), n_years=len(b), anom_mm=round(cur[0] - m, 1),
                         anom_pct=round((cur[0] / m - 1) * 100, 1) if m >= min_mean(n) else None, percentile=pct_rank(cur[0], b))
            return o
        # chỉ số tại ngày cuối có đủ dữ liệu
        end = last
        while end > first and mm[(end - first).days] is None:
            end -= dt.timedelta(1)
        wb = WEIGHTS.get(name) or {}
        r = {'asof': end.isoformat(), 'basin': {'area_km2': wb.get('area_km2'), 'n_cells': wb.get('n_cells'), 'low_cells': (wb.get('n_cells') or 0) < LOW_CELLS, 'shared_with': SHARED.get(name)},
             'metrics': {}, 'series': {}, 'heat': {}, 'daily': {}}
        for n in WINDOWS:
            r['metrics'][str(n)] = {k: stats(end, n, k) for k in BENCH}
        ytd = roll(end, (end - dt.date(end.year, 1, 1)).days + 1)
        mtd = roll(end, end.day)
        r['ytd'] = {'mm': ytd[0], 'status': 'provisional' if ytd[1] else 'final'} if ytd else None
        r['mtd'] = {'mm': mtd[0], 'status': 'provisional' if mtd[1] else 'final'} if mtd else None
        # chart 1B: cả năm hiện tại, năm trước, benchmark theo từng ngày
        Y = end.year
        for n in WINDOWS:
            s = {'cur': [], 'prev': []}
            for key in BENCH:
                s['m' + key], s['lo' + key], s['hi' + key] = [], [], []
            for d in (dt.date(Y, 1, 1) + dt.timedelta(i) for i in range(366 if mdays(Y, 2) == 29 else 365)):
                c = roll(d, n) if d <= end else None
                s['cur'].append(c[0] if c else None)
                p = roll(same_day(Y - 1, d), n); s['prev'].append(p[0] if p else None)
                for key in BENCH:
                    b = bench(d, n, key)
                    s['m' + key].append(round(mean(b), 1) if b else None); s['lo' + key].append(round(min(b), 1) if b else None); s['hi' + key].append(round(max(b), 1) if b else None)
            r['series'][str(n)] = s
        # heatmap: 26 tuần gần nhất, cộng dồn 7 ngày kết thúc mỗi 7 ngày lùi từ ngày cuối
        for key in BENCH:
            w = []
            for k in range(HEAT_WEEKS - 1, -1, -1):
                e = end - dt.timedelta(7 * k); st = stats(e, 7, key)
                w.append({'end': e.isoformat(), **({kk: st[kk] for kk in ('mm', 'mean', 'anom_mm', 'anom_pct', 'percentile', 'status') if kk in st}) } if st else {'end': e.isoformat()})
            r['heat'][key] = w
        # chart 3B: 14 ngày thực tế gần nhất + mưa TB lịch sử cùng ngày
        act = []
        for k in range(13, -1, -1):
            d = end - dt.timedelta(k); i = (d - first).days
            row = {'date': d.isoformat(), 'mm': mm[i], 'run': run[i]}
            for key, (y0, y1, need) in BENCH.items():
                v = [mm[(same_day(y, d) - first).days] for y in range(y0, y1 + 1) if y != d.year and 0 <= (same_day(y, d) - first).days < n_days]
                v = [x for x in v if x is not None]
                row['mean' + key] = round(mean(v), 1) if len(v) >= need else None
            act.append(row)
        r['daily'] = act
        fr = (fc or {}).get('reservoirs', {}).get(name)
        if fr and fr.get('days'):
            fdays = []
            for x in fr['days']:
                d = dt.date.fromisoformat(x['date']); row = {'date': x['date'], 'mm': x.get('mm'), 'cov': x.get('cov')}
                for key, (y0, y1, need) in BENCH.items():
                    v = [mm[(same_day(y, d) - first).days] for y in range(y0, y1 + 1) if y != d.year and 0 <= (same_day(y, d) - first).days < n_days]
                    v = [q for q in v if q is not None]
                    row['mean' + key] = round(mean(v), 1) if len(v) >= need else None
                fdays.append(row)
            sums = {}
            for n in (7, 14):
                part = fdays[:n]
                if len(part) < n or any(q['mm'] is None or (q['cov'] or 0) < MIN_COV for q in part):
                    sums[str(n)] = None; continue
                tot = round(sum(q['mm'] for q in part), 1); o = {'mm': tot}
                for key, (y0, y1, need) in BENCH.items():
                    yrs = []
                    for y in range(y0, y1 + 1):
                        ds = [same_day(y, dt.date.fromisoformat(q['date'])) for q in part]
                        if any(not (0 <= (z - first).days < n_days) or mm[(z - first).days] is None for z in ds) or dt.date.fromisoformat(part[0]['date']).year == y:
                            continue
                        yrs.append(sum(mm[(z - first).days] for z in ds))
                    if len(yrs) >= need:
                        m = mean(yrs)
                        o[key] = {'mean': round(m, 1), 'min': round(min(yrs), 1), 'max': round(max(yrs), 1), 'anom_mm': round(tot - m, 1),
                                  'anom_pct': round((tot / m - 1) * 100, 1) if m >= min_mean(n) else None, 'percentile': pct_rank(tot, yrs), 'n_years': len(yrs)}
                    else:
                        o[key] = None
                sums[str(n)] = o
            r['forecast'] = {'model': fc.get('model'), 'model_run_at': fc.get('model_run_at'), 'days': fdays, 'sum': sums}
        else:
            r['forecast'] = None
        r['spatial_coverage_pct_last'] = days[end.isoformat()]['mm'][name][1] if end.isoformat() in days else None
        r['missing_days_total'] = sum(1 for v in mm if v is None)
        res[name] = r
    runs = {}
    for v in days.values():
        runs[v['run']] = runs.get(v['run'], 0) + 1
    meta = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'source': D['source'], 'day_basis': D['day_basis'], 'daily_first': D['first'],
            'daily_last': D['last'], 'daily_updated_at': D.get('updated_at'), 'runs_count': runs, 'min_coverage_pct': MIN_COV,
            'benchmarks': {k: f'{a}–{b}' for k, (a, b, _) in BENCH.items()}, 'windows': list(WINDOWS), 'forecast_model': (fc or {}).get('model'),
            'forecast_run_at': (fc or {}).get('model_run_at')}
    body = {'meta': meta, 'reservoirs': res}
    OUT_JSON.write_text(json.dumps(body, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.HYDRO_RAIN = ' + json.dumps(body, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    age = (dt.date.today() - last).days
    if age > 5:
        print(f'::warning::mưa lưu vực: dữ liệu IMERG thực tế dừng ở {last} ({age} ngày): kiểm EARTHDATA_TOKEN (hết hạn?) và log fetch_imerg_daily')
    print('ghi', OUT_JS, f'{OUT_JS.stat().st_size / 1e3:.0f} KB', len(res), 'hồ')


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
