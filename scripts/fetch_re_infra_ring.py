#!/usr/bin/env python3
"""Đường Vành đai Hà Nội và TP.HCM cho bản đồ BĐS dân dụng, 02/12/2026.

  python scripts/fetch_re_infra_ring.py            # tải OSM qua Overpass (bản thô lưu ở thư mục tạm, không commit) rồi dựng data/realestate/map/infra-ring.json
  python scripts/fetch_re_infra_ring.py --offline  # dựng lại từ bản thô đã lưu ở thư mục tạm (không gọi mạng)
  thêm -v để in các way bị bỏ và phần highway=proposed (quy hoạch, không vẽ).

Nguồn: OpenStreetMap (© OpenStreetMap contributors, ODbL), trích qua Overpass API, theo 2 khung tọa độ.
  - Way thuộc quan hệ route=road có tên "Đường vành đai N …" (cách OSM gom các phố như Trường Chinh, Phạm Văn Đồng vào Vành đai 2, 3),
    cộng way có highway=* mà name / name:vi / ref chứa "Vành đai" (hoặc ref dạng "VĐ3", "VĐ 4").
  - Giữ motorway/trunk/primary/secondary/tertiary và highway=construction; bỏ nhánh *_link, đường nhỏ (ngõ, service, footway…),
    nhánh dẫn ("Đi …", "Đường nối …", "Cầu lên …") và vành đai của đô thị khác lọt khung (Vĩnh Phúc, Long Khánh, Tân An…).
  - Trạng thái "build" khi highway=construction hoặc có thẻ construction=*, còn lại "open". highway=proposed (quy hoạch) không vẽ.
Trạng thái là nhãn OSM tại ngày trích, không thay cho văn bản dự án. Đường được giản lược; không dùng để đo khoảng cách chính xác.
"""
import datetime as dt, json, math, re, sys, tempfile, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = Path(tempfile.gettempdir()) / 're-infra-ring-osm.json'
OUT = ROOT / 'data/realestate/map/infra-ring.json'
ENDPOINTS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
             'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
# (nam, tây, bắc, đông): vùng Hà Nội (gồm Vành đai 4 qua Hưng Yên, Bắc Ninh) và vùng TP.HCM (Vành đai 3/4 qua Bình Dương, Đồng Nai, Long An).
BOXES = {'Hà Nội': (20.55, 105.30, 21.45, 106.25), 'TP.HCM': (10.30, 106.10, 11.35, 107.30)}
RINGS = {'Hà Nội': {'1', '2', '2.5', '3', '3.5', '4', '5'}, 'TP.HCM': {'2', '3', '4'}}
RX = '[Vv][àÀaA]nh ?[Đđ][aA][iI]|[Vv][Aa][Nn][Hh] [Dd][Aa][Ii]'
RXREF = '^[Vv][ĐđDd] ?[0-9]'
Q = """[out:json][timeout:180];
(
  rel["route"="road"]["name"~"{rx}"]({b});
  rel["route"="road"]["name:vi"~"{rx}"]({b});
  rel["route"="road"]["ref"~"{rxref}"]({b});
)->.r;
.r out body;
(
  way(r.r)["highway"]({b});
  way["highway"]["name"~"{rx}"]({b});
  way["highway"]["name:vi"~"{rx}"]({b});
  way["highway"]["ref"~"{rx}"]({b});
  way["highway"]["ref"~"{rxref}"]({b});
);
out geom;"""
KEEP = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'construction'}
TOL = 0.0008          # độ, giản lược
MIN_M = 300           # bỏ đoạn ngắn hơn
RING_RE = re.compile(r'(?i)(?:v[àa]nh\s*[đd]ai|\bv[đd])\s*([0-9]+(?:[.,][0-9]+)?|IV|I{1,3})\b')
ROMAN = {'I': '1', 'II': '2', 'III': '3', 'IV': '4'}
SKIP_NAME = re.compile(r'(?i)^\s*(ngõ|ngách|hẻm|kiệt|đi |đường nối|cầu lên|cầu xuống|lối lên|lối xuống|nhánh)')
# Vành đai của đô thị khác lọt khung; "Vành đai 3 (Quốc lộ 37)" là đoạn QL37 ở Bắc Ninh – Bắc Giang (21,25–21,47° B), không phải Vành đai 3 Hà Nội.
OTHER_TOWN = re.compile(r'(?i)vĩnh phúc|phúc yên|long khánh|tân an|vũng tàu|bà rịa|quốc lộ 37|ngoài|\btrong\b')


def fetch():
    els, seen, eps = [], set(), []
    for city, bx in BOXES.items():
        q = Q.replace('{rxref}', RXREF).replace('{rx}', RX).replace('{b}', ','.join(map(str, bx)))
        body = urllib.parse.urlencode({'data': q}).encode()
        d, last = None, None
        for _ in range(2):
            for ep in ENDPOINTS:
                try:
                    req = urllib.request.Request(ep, data=body, headers={'User-Agent': 'sector-dashboard-build/1.0'})
                    with urllib.request.urlopen(req, timeout=240) as r:
                        d = json.loads(r.read().decode('utf-8'))
                    if d.get('remark') and 'runtime error' in d['remark']: raise RuntimeError(d['remark'])
                    eps.append(ep); print(f'{city} {bx}: {len(d["elements"])} phần tử ({ep})', flush=True); break
                except Exception as e:
                    print(f'{city}: lỗi {ep}: {e}', flush=True); last = e; d = None; time.sleep(5)
            if d: break
        if not d: raise SystemExit(f'Không tải được Overpass cho {city}: {last}')
        for e in d['elements']:
            k = (city, e['type'], e['id'])
            if k not in seen: seen.add(k); e['_city'] = city; els.append(e)
    return {'elements': els, '_fetched': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d'), '_endpoints': eps}


def ring_num(s):
    m = RING_RE.search(s or '')
    if not m: return None
    n = m.group(1).upper()
    return ROMAN.get(n, n).replace(',', '.')


def ring_of(t):
    """Số vành đai từ name:vi / name / ref; None nếu không đọc được số."""
    for k in ('name:vi', 'name', 'ref'):
        n = ring_num(t.get(k))
        if n: return n
    return None


def meters(ls):
    """Chiều dài xấp xỉ (m) của LineString lon/lat."""
    c = list(ls.coords); s = 0.0
    for (x1, y1), (x2, y2) in zip(c, c[1:]):
        k = math.cos(math.radians((y1 + y2) / 2))
        s += math.hypot((x2 - x1) * k, y2 - y1) * 111320
    return s


def build(raw, tol=TOL):
    from shapely.geometry import LineString
    from shapely.ops import linemerge, unary_union
    # quan hệ route=road → (city, way id) → (số vành đai, tên quan hệ)
    member, rels = {}, []
    for e in raw['elements']:
        if e['type'] != 'relation': continue
        t = e.get('tags', {}); nm = t.get('name:vi') or t.get('name') or ''
        n = ring_num(nm) or ring_num(t.get('ref'))
        ok = bool(n) and n in RINGS[e['_city']] and not OTHER_TOWN.search(nm)
        rels.append((e['_city'], e['id'], nm, t.get('ref'), n if ok else None))
        if not ok: continue
        for m in e.get('members', []):
            if m['type'] == 'way': member.setdefault((e['_city'], m['ref']), (n, nm))
    groups, names, skipped, proposed, used = {}, {}, {}, {}, set()
    for e in raw['elements']:
        if e['type'] != 'way' or 'geometry' not in e: continue
        city = e['_city']
        if e['id'] in used: continue
        t = e.get('tags', {}); hw = t.get('highway', '')
        wn = t.get('name:vi') or t.get('name') or t.get('ref') or ''
        rel = member.get((city, e['id']))
        if rel: n, label = rel
        else:
            n, label = ring_of(t), wn
            if n and (OTHER_TOWN.search(wn) or n not in RINGS[city]): n = None
        if not n:
            skipped['không thuộc vành đai: ' + wn] = skipped.get('không thuộc vành đai: ' + wn, 0) + 1; continue
        pts = [(g['lon'], g['lat']) for g in e['geometry'] if g]
        if len(pts) < 2: continue
        if hw == 'proposed':
            k = (city, n); proposed[k] = proposed.get(k, 0) + meters(LineString(pts)) / 1000; continue
        if hw.endswith('_link') or hw not in KEEP or SKIP_NAME.match(wn):
            skipped[hw + ': ' + wn] = skipped.get(hw + ': ' + wn, 0) + 1; continue
        used.add(e['id'])
        stt = 'build' if hw == 'construction' or t.get('construction') else 'open'
        k = (city, f'Vành đai {n}', stt)
        ls = LineString(pts); groups.setdefault(k, []).append(ls)
        names.setdefault(k, {}); names[k][label] = names[k].get(label, 0) + ls.length
    out = {'fetched': raw.get('_fetched'), 'source': 'OpenStreetMap (Overpass API)', 'open': [], 'build': []}
    stats = {}
    for (city, ring, stt), ls in sorted(groups.items()):
        u = unary_union(ls); m = linemerge(list(getattr(u, 'geoms', [u])))  # nhóm chỉ 1 đường: unary_union trả LineString, linemerge không nhận
        parts = [m] if m.geom_type == 'LineString' else list(m.geoms)
        nm = max(names[(city, ring, stt)].items(), key=lambda x: x[1])[0]
        km = 0.0; n = 0
        for p in parts:
            L = meters(p)
            if L < MIN_M: continue
            pts = [[round(y, 5), round(x, 5)] for x, y in p.simplify(tol).coords]
            if len(pts) < 2: continue
            out[stt].append({'name': nm, 'ring': ring, 'city': city, 'pts': pts})
            km += L / 1000; n += 1
        stats[(city, ring, stt)] = (n, round(km, 1), names[(city, ring, stt)])
    return out, stats, skipped, proposed, rels


if __name__ == '__main__':
    if '--offline' in sys.argv:
        raw = json.loads(RAW.read_text(encoding='utf-8'))
    else:
        raw = fetch()
        RAW.write_text(json.dumps(raw, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
        print(f'{RAW}: {len(raw["elements"])} phần tử, {RAW.stat().st_size // 1024} KB')
    tol = TOL
    while True:
        out, stats, skipped, proposed, rels = build(raw, tol)
        txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
        if len(txt.encode('utf-8')) <= 150 * 1024 or tol > 0.005: break
        tol *= 1.5
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(txt + '\n', encoding='utf-8', newline='\n')
    print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB, tol={tol:.5f}')
    for (city, ring, stt), (n, km, nms) in stats.items():
        print(f'  {city} | {ring} | {stt}: {n} đoạn, ~{km} km · tên: {sorted(nms, key=lambda x: -nms[x])[:3]}')
    if '-v' in sys.argv:
        print('quan hệ:', *rels, sep='\n  ')
        print('quy hoạch (proposed, không vẽ):', {k: round(v, 1) for k, v in proposed.items()})
        print('bỏ:', *sorted(skipped.items(), key=lambda x: -x[1])[:40], sep='\n  ')
