#!/usr/bin/env python3
"""IMF PortWatch daily chokepoint transits (tab "Dòng chảy thương mại" của Dashboard Dầu khí).

Đọc bảng ArcGIS ``Daily_Chokepoints_Data`` (cùng host với fetch_portwatch_ports.py): mỗi chokepoint một truy vấn
``where=portid='chokepointN' AND date >= DATE '…'``, phân trang resultOffset. Lần đầu backfill từ 2019-01-01, các lần sau
đọc lại 30 ngày cuối (PortWatch hiệu chỉnh số AIS gần đây) rồi gộp. Không nội suy ngày thiếu.

    python3 scripts/fetch_portwatch_chokepoints.py              # fetch + dựng
    python3 scripts/fetch_portwatch_chokepoints.py --build-only # chỉ dựng lại từ raw

Ghi:  data/raw/public/portwatch-chokepoints.json (raw dạng cột, giữ nguyên tên field gốc, chỉ ngày có quan sát)
      data/geo-chokepoints.js (window.GEO_CHOKE, mảng liên tục theo ngày, null cho ngày thiếu)
Chokepoint lỗi giữ dữ liệu cũ và bị liệt kê trong raw.errors (meta.stale=true); thoát 1 nếu mọi chokepoint đều lỗi.
"""
import datetime as dt
import json
import statistics
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/public/portwatch-chokepoints.json'
OUT = ROOT / 'data/geo-chokepoints.js'
API = 'https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query'
PAGE = 'https://portwatch.imf.org/'
SINCE = '2019-01-01'
OVERLAP_DAYS = 30
STALE_DAYS = 14
IDS = [f'chokepoint{i}' for i in range(1, 29)]
# Tọa độ địa lý (hằng số) + tên tiếng Việt. key snake_case dùng trong GEO_CHOKE.points
GEO = {
    'chokepoint1': ('suez', 'Suez Canal', 'Kênh đào Suez', 30.46, 32.34),
    'chokepoint2': ('panama', 'Panama Canal', 'Kênh đào Panama', 9.08, -79.68),
    'chokepoint3': ('bosporus', 'Bosporus Strait (Turkish Straits)', 'Eo Bosphorus (Thổ Nhĩ Kỳ)', 41.12, 29.07),
    'chokepoint4': ('bab_el_mandeb', 'Bab el-Mandeb Strait', 'Eo Bab el-Mandeb', 12.58, 43.33),
    'chokepoint5': ('malacca', 'Malacca Strait', 'Eo Malacca', 2.50, 101.80),
    'chokepoint6': ('hormuz', 'Strait of Hormuz', 'Eo Hormuz', 26.57, 56.25),
    'chokepoint7': ('cape_good_hope', 'Cape of Good Hope', 'Mũi Hảo Vọng', -34.36, 18.47),
    'chokepoint8': ('gibraltar', 'Gibraltar Strait', 'Eo Gibraltar', 35.96, -5.50),
    'chokepoint9': ('dover', 'Dover Strait', 'Eo Dover', 51.00, 1.45),
    'chokepoint10': ('oresund', 'Oresund Strait (Danish Straits)', 'Eo Oresund (Đan Mạch)', 55.70, 12.70),
    'chokepoint11': ('taiwan', 'Taiwan Strait', 'Eo Đài Loan', 24.50, 119.50),
    'chokepoint12': ('korea', 'Korea Strait', 'Eo Triều Tiên', 34.20, 129.20),
    'chokepoint13': ('tsugaru', 'Tsugaru Strait', 'Eo Tsugaru', 41.50, 140.60),
    'chokepoint14': ('luzon', 'Luzon Strait', 'Eo Luzon', 20.50, 121.00),
    'chokepoint15': ('lombok', 'Lombok Strait', 'Eo Lombok', -8.75, 115.75),
    'chokepoint16': ('ombai', 'Ombai Strait', 'Eo Ombai', -8.50, 125.00),
    'chokepoint17': ('bohai', 'Bohai Strait', 'Eo Bột Hải', 38.20, 121.00),
    'chokepoint18': ('torres', 'Torres Strait', 'Eo Torres', -10.30, 142.20),
    'chokepoint19': ('sunda', 'Sunda Strait', 'Eo Sunda', -5.90, 105.80),
    'chokepoint20': ('makassar', 'Makassar Strait', 'Eo Makassar', -2.00, 118.00),
    'chokepoint21': ('magellan', 'Magellan Strait', 'Eo Magellan', -53.50, -70.80),
    'chokepoint22': ('yucatan', 'Yucatan Channel', 'Eo Yucatan', 21.80, -85.80),
    'chokepoint23': ('windward', 'Windward Passage', 'Eo Windward', 20.00, -73.80),
    'chokepoint24': ('mona', 'Mona Passage', 'Eo Mona', 18.10, -67.90),
    'chokepoint25': ('balabac', 'Balabac Strait', 'Eo Balabac', 7.60, 117.00),
    'chokepoint26': ('bering', 'Bering Strait', 'Eo Bering', 65.80, -168.50),
    'chokepoint27': ('mindoro', 'Mindoro Strait', 'Eo Mindoro', 12.50, 120.30),
    'chokepoint28': ('kerch', 'Kerch Strait', 'Eo Kerch', 45.30, 36.60),
}
REQUIRED = ['hormuz', 'malacca', 'bab_el_mandeb', 'suez', 'cape_good_hope', 'bosporus', 'oresund', 'panama', 'taiwan', 'sunda', 'lombok']
# Trường không chart nào đọc (Dầu khí › Dòng chảy thương mại chỉ dùng n_tanker/n_container/n_dry_bulk/n_general_cargo/n_roro/n_total + capacity_*): bỏ khỏi file JS cho gọn (~17%). Raw vẫn giữ đủ.
DROP_FIELDS = {'n_cargo', 'capacity_cargo'}
NON_NUMERIC = {'date', 'portid', 'portname', 'year', 'month', 'day', 'ObjectId'}


def fetch(url):
    r = subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', '--max-time', '90', '--retry', '2',
                        '--retry-delay', '2', '--user-agent', 'FinSuccessDashboard/2.0 (public data research)', url], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode(errors='replace')[:250])
    return r.stdout


def schema():
    page = json.loads(fetch(API.rsplit('/query', 1)[0] + '?f=json'))
    return [f['name'] for f in page['fields'] if f['name'] not in NON_NUMERIC]


def norm_date(d):
    if isinstance(d, (int, float)):
        return dt.datetime.fromtimestamp(d / 1000, dt.timezone.utc).date().isoformat()
    return str(d)[:10]


def query(pid, since, fields):
    feats, offset = [], 0
    while True:
        q = {'where': f"portid='{pid}' AND date >= DATE '{since}'", 'outFields': 'date,portid,portname,' + ','.join(fields),
             'orderByFields': 'date ASC', 'resultOffset': offset, 'resultRecordCount': 2000, 'f': 'json'}
        page = json.loads(fetch(API + '?' + urllib.parse.urlencode(q)))
        if 'error' in page:
            raise ValueError('PortWatch: ' + str(page['error']))
        batch = page.get('features', [])
        feats.extend(batch)
        if not page.get('exceededTransferLimit'):
            break
        if not batch or offset > 50000:
            raise ValueError('invalid pagination')
        offset += len(batch)
    rows, name, dup = {}, None, 0
    today = dt.date.today()
    for f in feats:
        a = f['attributes']
        if a.get('portid') != pid:
            raise ValueError('wrong chokepoint in response')
        d = norm_date(a['date'])
        if dt.date.fromisoformat(d) > today:
            raise ValueError('future observation ' + d)
        dup += d in rows
        name = a.get('portname') or name
        rows[d] = {k: a.get(k) for k in fields}
    return name, rows, dup


def load_raw():
    return json.loads(RAW.read_text(encoding='utf-8')) if RAW.exists() else {}


def fetch_all():
    old = load_raw()
    fields = schema()
    ports, errors, dups = dict(old.get('ports') or {}), {}, dict(old.get('duplicates') or {})
    for pid in IDS:
        p = ports.get(pid)
        have = dict(zip(p['dates'], zip(*[p['f'][k] for k in fields]))) if p and p.get('dates') and all(k in p['f'] for k in fields) else {}
        since = SINCE if not have else (dt.date.fromisoformat(max(have)) - dt.timedelta(days=OVERLAP_DAYS)).isoformat()
        res = None
        for attempt in range(3):
            try:
                res = query(pid, since, fields)
                break
            except Exception as e:
                errors[pid] = str(e)[:200]
                time.sleep(3 * (attempt + 1))
        if res is None:
            continue
        errors.pop(pid, None)
        name, rows, dup = res
        if dup:
            dups[pid] = dups.get(pid, 0) + dup
        for d, r in rows.items():
            have[d] = tuple(r[k] for k in fields)
        ds = sorted(have)
        ports[pid] = {'portname': name or (p or {}).get('portname'), 'dates': ds,
                      'f': {k: [have[d][i] for d in ds] for i, k in enumerate(fields)}}
    if len(errors) == len(IDS):
        print('portwatch chokepoints: every query failed', errors, file=sys.stderr)
        return False
    RAW.parent.mkdir(parents=True, exist_ok=True)
    RAW.write_text(json.dumps({'source': 'IMF PortWatch · Daily_Chokepoints_Data (AIS, ước tính)', 'url': PAGE, 'api': API,
                               'retrieved': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'since': SINCE,
                               'overlap_days': OVERLAP_DAYS, 'fields': fields, 'ports': ports, 'errors': errors,
                               'duplicates': dups}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    return True


def check(p, fields):
    """Kiểm tra: ngày thiếu, giá trị âm/không phải số, đột biến (>8x trung vị 28 ngày và >=50)."""
    ds = p['dates']
    d0, d1 = dt.date.fromisoformat(ds[0]), dt.date.fromisoformat(ds[-1])
    gaps = (d1 - d0).days + 1 - len(ds)
    bad, spikes = [], []
    for k in fields:
        for i, x in enumerate(p['f'][k]):
            if x is not None and (not isinstance(x, (int, float)) or x < 0):
                bad.append((k, ds[i], x))
    if 'n_total' in p['f']:
        v = p['f']['n_total']
        for i in range(28, len(v)):
            w = [x for x in v[i - 28:i] if x is not None]
            if v[i] is not None and len(w) > 14 and v[i] >= 50 and v[i] > 8 * max(statistics.median(w), 1):
                spikes.append((ds[i], v[i]))
    return {'gap_days': gaps, 'bad': bad[:5], 'spikes': spikes[:5]}


def build():
    raw = load_raw()
    ports, fields = raw['ports'], [k for k in raw['fields'] if k not in DROP_FIELDS]
    keyed, missing, checks = {}, [], {}
    asof = max(p['dates'][-1] for p in ports.values() if p.get('dates'))
    for pid in IDS:
        key, name, vi, lat, lon = GEO[pid]
        p = ports.get(pid)
        if not p or not p.get('dates'):
            missing.append(f'{key} ({pid}): không có dữ liệu')
            continue
        checks[key] = check(p, fields)
        d0, d1 = dt.date.fromisoformat(p['dates'][0]), dt.date.fromisoformat(asof)
        n = (d1 - d0).days + 1
        f = {}
        for k in fields:
            arr = [None] * n
            for d, x in zip(p['dates'], p['f'][k]):
                arr[(dt.date.fromisoformat(d) - d0).days] = x
            f[k] = arr
        keyed[key] = {'id': pid, 'key': key, 'name': name, 'vi': vi, 'lat': lat, 'lon': lon, 'start': d0.isoformat(), 'n': n, 'f': f}
        if p['dates'][-1] < asof:
            missing.append(f'{key}: quan sát cuối {p["dates"][-1]} < asof {asof}')
    for k in REQUIRED:
        if k not in keyed:
            missing.append(f'{k}: chokepoint không có trong bảng PortWatch')
    lag = (dt.date.today() - dt.date.fromisoformat(asof)).days
    errors = raw.get('errors') or {}
    meta = {'source': 'IMF PortWatch', 'url': PAGE, 'api': API, 'start': SINCE, 'asof': asof, 'retrieved': raw.get('retrieved'),
            'lag_days': lag, 'stale': bool(errors) or lag > STALE_DAYS, 'fields': fields, 'missing': missing,
            'errors': errors, 'note': 'Số lượt tàu/ngày và tải trọng ước tính từ AIS; ngày thiếu = null, không nội suy.'}
    OUT.write_text('window.GEO_CHOKE = ' + json.dumps({'meta': meta, 'points': keyed}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    return meta, keyed, checks


def main():
    ok = True if '--build-only' in sys.argv else fetch_all()
    if not ok:
        return 1
    meta, pts, checks = build()
    print('asof', meta['asof'], 'lag', meta['lag_days'], 'stale', meta['stale'], 'points', len(pts), 'size', OUT.stat().st_size)
    for k, c in checks.items():
        if c['gap_days'] or c['bad'] or c['spikes']:
            print('check', k, c)
    for m in meta['missing']:
        print('missing:', m)
    return 0


if __name__ == '__main__':
    sys.exit(main())
