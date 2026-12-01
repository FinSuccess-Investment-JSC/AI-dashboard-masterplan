#!/usr/bin/env python3
"""Lớp hạ tầng cho Bản đồ KCN của doanh nghiệp niêm yết (Bat-dong-san-KCN › Tổng quan › Bản đồ ngành), 02/12/2026.

  python scripts/build_kcn_infra.py            # tải OSM qua Overpass (bản thô ~9 MB lưu ở thư mục tạm, không commit) rồi dựng data/kcn-infra-geo.js
  python scripts/build_kcn_infra.py --offline  # dựng lại từ bản thô đã lưu ở thư mục tạm (không gọi mạng)

Nguồn: OpenStreetMap (© OpenStreetMap contributors, ODbL), trích qua Overpass API, phạm vi Việt Nam.
  - Cao tốc: highway=motorway (đang khai thác) và highway=construction + construction=motorway (đang xây dựng theo OSM).
  - Đường sắt quốc gia: railway=rail (khai thác) và railway=construction + construction=rail (đang xây dựng theo OSM); bỏ nhánh dịch vụ, bỏ metro đô thị.
  - Sân bay: aeroway=aerodrome có mã IATA.
  - Cảng: industrial=port có tên (tâm vùng); bỏ cảng cá, bến đò, khu công nghiệp gắn nhầm nhãn.
Trạng thái là nhãn OSM tại ngày trích, không thay cho văn bản dự án. Đường được giản lược để file nhẹ; không dùng để đo khoảng cách chính xác.
"""
import datetime as dt, json, re, sys, tempfile, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = Path(tempfile.gettempdir()) / 'kcn-infra-osm.json'
OUT = ROOT / 'data/kcn-infra-geo.js'
ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
# Tải theo 3 khung tọa độ (Bắc, Trung, Nam) cho nhẹ máy chủ, rồi cắt theo ranh giới 34 tỉnh (data/kcn-parks-geo.js).
BOXES = [(19.5, 102.0, 23.5, 108.2), (13.5, 104.0, 19.5, 110.0), (8.3, 104.3, 13.5, 109.6)]
Q = """[out:json][timeout:240];
(
  way["highway"="motorway"]({b});
  way["highway"="construction"]["construction"="motorway"]({b});
  way["railway"="rail"][!"service"]({b});
  way["railway"="construction"]["construction"="rail"]({b});
  nwr["aeroway"="aerodrome"]["iata"]({b});
  nwr["industrial"="port"]["name"]({b});
);
out tags geom;"""


def fetch():
    els, seen, eps = [], set(), []
    for bx in BOXES:
        body = urllib.parse.urlencode({'data': Q.replace('{b}', ','.join(map(str, bx)))}).encode()
        d, last = None, None
        for _ in range(2):
            for ep in ENDPOINTS:
                try:
                    req = urllib.request.Request(ep, data=body, headers={'User-Agent': 'sector-dashboard-build/1.0'})
                    with urllib.request.urlopen(req, timeout=300) as r:
                        d = json.loads(r.read().decode('utf-8'))
                    if d.get('remark') and 'runtime error' in d['remark']: raise RuntimeError(d['remark'])
                    eps.append(ep); print(f'khung {bx}: {len(d["elements"])} phần tử ({ep})', flush=True); break
                except Exception as e:
                    print(f'khung {bx}: lỗi {ep}: {e}', flush=True); last = e; d = None; time.sleep(5)
            if d: break
        if not d: raise SystemExit(f'Không tải được Overpass cho khung {bx}: {last}')
        for e in d['elements']:
            k = (e['type'], e['id'])
            if k not in seen: seen.add(k); els.append(e)
    return {'elements': els, '_fetched': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d'), '_endpoints': eps}


def build(raw):
    from shapely.geometry import LineString, Polygon
    from shapely.ops import linemerge, unary_union
    lines = {('mw', 'open'): [], ('mw', 'build'): [], ('rail', 'open'): [], ('rail', 'build'): []}
    names = {k: {} for k in lines}
    airports, ports = [], []
    for e in raw['elements']:
        t = e.get('tags', {})
        if e['type'] == 'way' and 'geometry' in e and t.get('aeroway') != 'aerodrome' and t.get('industrial') != 'port':
            k = None
            if t.get('highway') == 'motorway': k = ('mw', 'open')
            elif t.get('highway') == 'construction' and t.get('construction') == 'motorway': k = ('mw', 'build')
            elif t.get('railway') == 'rail': k = ('rail', 'open')
            elif t.get('railway') == 'construction': k = ('rail', 'build')
            if not k: continue
            pts = [(g['lon'], g['lat']) for g in e['geometry']]
            if len(pts) < 2: continue
            ls = LineString(pts); lines[k].append(ls)
            nm = t.get('name') or t.get('ref')
            if nm: names[k][nm] = names[k].get(nm, 0) + ls.length
            continue
        # điểm: sân bay, cảng
        if e['type'] == 'node': lat, lon = e['lat'], e['lon']
        elif 'geometry' in e and e['geometry']:
            g = e['geometry']; lat = sum(p['lat'] for p in g) / len(g); lon = sum(p['lon'] for p in g) / len(g)
        elif 'bounds' in e:
            b = e['bounds']; lat = (b['minlat'] + b['maxlat']) / 2; lon = (b['minlon'] + b['maxlon']) / 2
        else: continue
        nm = t.get('name:vi') or t.get('name')
        if t.get('aeroway') == 'aerodrome' and t.get('iata'):
            airports.append({'name': nm, 'iata': t['iata'], 'at': [round(lat, 4), round(lon, 4)], 'status': 'build' if t.get('construction') or t.get('disused') else 'open'})
        elif t.get('industrial') == 'port' and nm and t.get('port') != 'fishing' and not re.search(r'(?i)cảng cá|bến cá|khu công nghiệp|bến đò|bến phà|cửa khẩu|fishing|seafood|hải sản', nm):
            ports.append({'name': nm, 'at': [round(lat, 4), round(lon, 4)]})
    # Cắt theo ranh giới Việt Nam (34 tỉnh) để bỏ phần Lào, Campuchia, Trung Quốc lọt vào khung tọa độ.
    t = (ROOT / 'data/kcn-parks-geo.js').read_text(encoding='utf-8'); G = json.loads(t[t.index('{'):t.rindex('}') + 1])
    from shapely.geometry import MultiPolygon, Point
    vn = unary_union([Polygon(r[0], r[1:]).buffer(0) for p in G['provinces'] for r in p['polys']]).buffer(0.02)
    lines = {k: [g for g in (l.intersection(vn) for l in v) if not g.is_empty] for k, v in lines.items()}
    lines = {k: [p for g in v for p in ([g] if g.geom_type == 'LineString' else list(getattr(g, 'geoms', [])))] for k, v in lines.items()}
    lines = {k: [p for p in v if p.geom_type == 'LineString'] for k, v in lines.items()}
    # Cảng, sân bay nằm sát mép biển: ranh giới giản lược có thể cắt nhầm → nới 0,15° cho điểm.
    vnp = vn.buffer(0.15)
    inside = lambda at: vnp.contains(Point(at[1], at[0]))
    airports = [a for a in airports if inside(a['at'])]; ports = [p for p in ports if inside(p['at'])]
    rnd = lambda ls: [[round(y, 4), round(x, 4)] for x, y in ls.coords]
    out = {}
    for (kind, stt), ls in lines.items():
        if not ls: out[f'{kind}_{stt}'] = []; continue
        m = linemerge(unary_union(ls))
        parts = [m] if m.geom_type == 'LineString' else list(m.geoms)
        tol = 0.004 if kind == 'mw' else 0.006
        out[f'{kind}_{stt}'] = [rnd(p.simplify(tol)) for p in parts if p.length > 0.01]
    # bỏ trùng cảng cùng tên
    seen, P = set(), []
    for p in sorted(ports, key=lambda x: x['name']):
        if p['name'] in seen: continue
        seen.add(p['name']); P.append(p)
    meta = {'source': '© OpenStreetMap contributors (ODbL), trích qua Overpass API', 'fetched': raw.get('_fetched'),
            'note': 'Trạng thái theo nhãn OSM tại ngày trích (đang khai thác / đang xây dựng); đường đã giản lược.',
            'counts': {k: len(v) for k, v in out.items()} | {'airports': len(airports), 'ports': len(P)},
            'top_names': {f'{k[0]}_{k[1]}': [n for n, _ in sorted(v.items(), key=lambda x: -x[1])[:25]] for k, v in names.items()}}
    res = {'meta': meta, 'lines': out, 'airports': sorted(airports, key=lambda a: a['iata']), 'ports': P}
    OUT.write_text('/* Dựng bởi scripts/build_kcn_infra.py từ OpenStreetMap — không sửa tay. */\nwindow.KCN_INFRA=' +
                   json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB · {meta['counts']}")


if __name__ == '__main__':
    if '--offline' in sys.argv:
        raw = json.loads(RAW.read_text(encoding='utf-8'))
    else:
        raw = fetch()
        RAW.write_text(json.dumps(raw, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
        print(f'{RAW}: {len(raw["elements"])} phần tử, {RAW.stat().st_size // 1024} KB')
    build(raw)
