#!/usr/bin/env python3
"""IMF PortWatch daily port calls for Gulf export terminals, bypass ports, major international oil/gas ports and the
Vietnamese port areas Dung Quất, Nghi Sơn, Cái Mép – Thị Vải, Vũng Tàu (Dầu khí · tab 07 Dòng chảy thương mại).

Reads the ArcGIS table ``Daily_Ports_Data`` (same host/curl/pagination as scripts/fetch_portwatch_ports.py) one port at
a time. Port ids were checked against ``PortWatch_ports_database`` by name (06/12/2026); only ports that exist there are
listed. Absent from PortWatch: Mina Abdullah, Mina Al Fahal. "Ruwais" = port512 "Jabal Az Zannah-Ruways" (UAE).

First run backfills from 2019-01-01; later runs re-read the last 30 days (PortWatch revises recent AIS days) and merge.
Outputs data/raw/public/geo-ports.json (cache, kept when a port fails) and data/geo-ports.js (window.GEO_PORTS).

    python scripts/fetch_geo_ports.py

Exit 0 unless every port failed.
"""
import datetime as dt
import json
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/public/geo-ports.json'
OUT = ROOT / 'data/geo-ports.js'
API = 'https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Ports_Data/FeatureServer/0/query'
PAGE = 'https://portwatch.imf.org/'
SINCE = '2019-01-01'
OVERLAP_DAYS = 30
FIELDS = ('portcalls_tanker', 'import_tanker', 'export_tanker', 'portcalls')
# key: (portid, tên, quốc gia, nhóm)
PORTS = {
    'ras_tanura': ('port1091', 'Ras Tanura', 'Saudi Arabia', 'gulf'),
    'juaymah': ('port526', 'Juaymah', 'Saudi Arabia', 'gulf'),
    'ras_laffan': ('port1090', 'Ras Laffan', 'Qatar', 'gulf'),
    'mina_al_ahmadi': ('port743', 'Mina Al Ahmadi', 'Kuwait', 'gulf'),
    'kharg_island': ('port2164', 'Kharg Island', 'Iran', 'gulf'),
    'ruwais': ('port512', 'Ruwais (Jabal Az Zannah-Ruways)', 'United Arab Emirates', 'gulf'),
    'jebel_dhanna': ('port2236', 'Jebel Dhanna', 'United Arab Emirates', 'gulf'),
    'basra': ('port20', 'Al Basrah', 'Iraq', 'gulf'),
    'basrah_oil_terminal': ('port2479', 'Basrah Oil Terminal', 'Iraq', 'gulf'),
    'yanbu': ('port570', 'Yanbu (King Fahd Port)', 'Saudi Arabia', 'bypass'),
    'fujairah': ('port362', 'Fujairah', 'United Arab Emirates', 'bypass'),
    'duqm': ('port984', 'Duqm', 'Oman', 'bypass'),
    # 08/12/2026 (Dầu khí › 07 Dòng chảy thương mại, mục 7.7): cảng dầu khí quốc tế ngoài vùng Vịnh. Port id tra trong
    # PortWatch_ports_database theo tên (cảng có số lượt tàu tanker lớn nhất khu vực). Mỗi id là một vùng cảng (polygon) của
    # PortWatch, gồm nhiều bến/terminal; không phân bổ cho một terminal cụ thể.
    'singapore': ('port1201', 'Singapore', 'Singapore', 'singapore'),
    'ningbo': ('port824', 'Ningbo', 'China', 'east_asia'),
    'ulsan': ('port1338', 'Ulsan', 'South Korea', 'east_asia'),
    'chiba': ('port239', 'Chiba', 'Japan', 'east_asia'),
    'houston': ('port481', 'Houston (US-TX)', 'United States', 'us'),
    'corpus_christi': ('port264', 'Corpus Christi', 'United States', 'us'),
    'rotterdam': ('port1114', 'Rotterdam', 'Netherlands', 'europe'),
    # 08/12/2026 (mục 7.8): vùng cảng Việt Nam có trong PortWatch. "Cai Mep" (LOCODE VN TOT) là cả khu cảng hỗn hợp
    # Cái Mép – Thị Vải (container, tổng hợp, tanker); không đồng nhất với kho LNG Thị Vải. "Dung Quat", "Nghi Son" là
    # vùng cảng gồm cả bến ngoài nhà máy lọc dầu; không suy ra lượng dầu tiếp nhận của BSR/NSRP.
    'vn_dung_quat': ('port213', 'Dung Quất', 'Vietnam', 'vn'),
    'vn_nghi_son': ('port2405', 'Nghi Sơn', 'Vietnam', 'vn'),
    'vn_cai_mep': ('port903', 'Cái Mép – Thị Vải', 'Vietnam', 'vn'),
    'vn_vung_tau': ('port1375', 'Vũng Tàu', 'Vietnam', 'vn'),
}


def fetch(url):
    r = subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', '--max-time', '60', '--retry', '2',
                        '--retry-delay', '2', '--user-agent', 'FinSuccessDashboard/2.0 (public data research)', url],
                       capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode(errors='replace')[:250])
    return r.stdout


def query(portid, since):
    rows, offset = {}, 0
    today = dt.date.today()
    while True:
        q = {'where': f"portid='{portid}' AND date >= DATE '{since}'", 'outFields': 'date,portid,' + ','.join(FIELDS),
             'orderByFields': 'date ASC', 'resultOffset': offset, 'resultRecordCount': 1000, 'f': 'json'}
        page = json.loads(fetch(API + '?' + urllib.parse.urlencode(q)))
        if 'error' in page:
            raise ValueError('PortWatch: ' + str(page['error']))
        batch = page.get('features', [])
        for f in batch:
            a = f['attributes']
            if a.get('portid') != portid:
                raise ValueError('wrong port in response')
            d = a['date']
            d = dt.datetime.fromtimestamp(d / 1000, dt.timezone.utc).date().isoformat() if isinstance(d, (int, float)) else str(d)[:10]
            if dt.date.fromisoformat(d) > today:
                raise ValueError('future observation')
            row = {}
            for k in FIELDS:
                v = a.get(k)
                if v is None or isinstance(v, bool) or v < 0:
                    raise ValueError(f'invalid {k} on {d}')
                row[k] = round(v) if k.startswith('portcalls') else round(float(v), 1)
            rows[d] = row
        if not page.get('exceededTransferLimit'):
            break
        if not batch or offset > 20000:
            raise ValueError('invalid pagination')
        offset += len(batch)
    return rows


def compact(o):
    """Số nguyên dạng float (28197.0, 0.0) -> int để file JS ngắn hơn ~2 ký tự/ô; giá trị đọc trong JS không đổi."""
    if isinstance(o, float):
        return int(o) if o.is_integer() and abs(o) < 1e15 else o
    if isinstance(o, list):
        return [compact(x) for x in o]
    if isinstance(o, dict):
        return {k: compact(v) for k, v in o.items()}
    return o


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(errors='replace')
    build_only = '--build-only' in sys.argv   # không gọi mạng: dựng lại data/geo-ports.js từ data/raw/public/portwatch-ports.json (geo-ports.json)
    old = json.loads(RAW.read_text(encoding='utf-8')) if RAW.exists() else {}
    stored, errors = dict(old.get('ports') or {}), {}
    for key, (pid, name, country, group) in ([] if build_only else PORTS.items()):
        have = (stored.get(key) or {}).get('rows') or {}
        since = SINCE if not have else (dt.date.fromisoformat(max(have)) - dt.timedelta(days=OVERLAP_DAYS)).isoformat()
        fresh = None
        for attempt in range(3):
            try:
                fresh = query(pid, since)
                break
            except Exception as e:
                errors[key] = str(e)[:200]
                time.sleep(3 * (attempt + 1))
        if fresh is None:
            continue
        errors.pop(key, None)
        merged = dict(have)
        merged.update(fresh)
        stored[key] = {'portid': pid, 'rows': dict(sorted(merged.items()))}
    if len(errors) == len(PORTS):
        print('geo ports: every query failed', errors, file=sys.stderr)
        return 1
    RAW.parent.mkdir(parents=True, exist_ok=True)
    if not build_only:
        RAW.write_text(json.dumps({'checked': dt.date.today().isoformat(), 'ports': stored, 'errors': errors},
                                  ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    ports, asof = {}, ''
    for key, (pid, name, country, group) in PORTS.items():
        rows = (stored.get(key) or {}).get('rows')
        if not rows:
            continue
        s, e = dt.date.fromisoformat(min(rows)), dt.date.fromisoformat(max(rows))
        n = (e - s).days + 1
        f = {k: [] for k in FIELDS}
        for i in range(n):
            r = rows.get((s + dt.timedelta(days=i)).isoformat())
            for k in FIELDS:
                f[k].append(r[k] if r else None)
        asof = max(asof, e.isoformat())
        ports[key] = {'name': name, 'country': country, 'group': group, 'portid': pid, 'start': s.isoformat(), 'n': n,
                      'no_tanker_signal': not any(f['portcalls_tanker']), 'f': f}
    meta = {'source': 'IMF PortWatch · Daily_Ports_Data (AIS, ước tính)', 'url': PAGE, 'asof': asof,
            'checked': dt.date.today().isoformat(), 'since': SINCE,
            'unit': {'portcalls_tanker': 'lượt tàu dầu/ngày', 'import_tanker': 'tấn (ước tính)',
                     'export_tanker': 'tấn (ước tính)', 'portcalls': 'lượt tàu/ngày'},
            'missing_in_portwatch': ['Mina Abdullah', 'Mina Al Fahal'], 'errors': errors,
            'groups': {'gulf': 'Vùng Vịnh', 'bypass': 'Cảng tránh Hormuz', 'singapore': 'Singapore', 'east_asia': 'Đông Á',
                       'us': 'Mỹ', 'europe': 'Châu Âu', 'vn': 'Việt Nam'},
            'method': ('Daily_Ports_Data: port call = tàu vào ranh giới vùng cảng (bỏ lượt < 5 giờ không đổi mớn nước); '
                       'import/export = thay đổi tỷ lệ tải ước tính từ mớn nước × trọng tải DWT (tấn), ước tính từ AIS. '
                       'Loại "tanker" của PortWatch không tách dầu thô, sản phẩm, hóa chất, LPG/LNG.'),
            'terms': 'https://www.imf.org/external/terms.htm'}
    OUT.write_text('window.GEO_PORTS=' + json.dumps(compact({'meta': meta, 'ports': ports}), ensure_ascii=False, separators=(',', ':')) + ';\n',
                   encoding='utf-8')
    for key, p in ports.items():
        print(key, p['name'], p['n'], p['start'], 'ERR ' + errors[key] if key in errors else '', 'EMPTY' if p['no_tanker_signal'] else '')
    return 0


if __name__ == '__main__':
    sys.exit(main())
