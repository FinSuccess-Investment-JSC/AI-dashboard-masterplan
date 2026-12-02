#!/usr/bin/env python3
"""Lớp đường sắt đô thị (metro, đường sắt nhẹ) Hà Nội và TP.HCM cho bản đồ BĐS dân dụng, 02/12/2026.

  python scripts/fetch_re_infra_metro.py            # tải OSM qua Overpass (bản thô lưu ở thư mục tạm, không commit) rồi dựng data/realestate/map/infra-metro.json
  python scripts/fetch_re_infra_metro.py --offline  # dựng lại từ bản thô đã lưu ở thư mục tạm (không gọi mạng)

Nguồn: OpenStreetMap (© OpenStreetMap contributors, ODbL), trích qua Overpass API, 2 khung tọa độ Hà Nội và TP.HCM.
  - Đang khai thác ("open"): railway=subway|light_rail|monorail, bỏ service=yard|siding|spur|crossover.
  - Đang xây dựng ("build"): railway=construction + construction=subway|light_rail|monorail.
  - Thêm railway=rail|construction có tên kiểu metro (đoạn trên cao/ngầm đôi khi gắn nhãn rail), và đường thuộc
    quan hệ route=subway|light_rail|monorail (lấy tên tuyến cho đoạn không có tên).
  - Đường thuộc quan hệ route giữ lại dù gắn service=siding (OSM gắn nhầm cho cả tuyến 2 Hà Nội).
  - Bỏ: đường không tên ngoài mọi tuyến (monorail công viên Đầm Sen), nhánh ra vào depot, đường chạy thử.
  - Tên: name:vi > name; gộp biến thể tên cùng tuyến + cùng phân đoạn (ưu tiên tên tiếng Việt).
  - Mỗi chiều chạy là một way riêng nên một tuyến thường có 2 đường song song (cách nhau vài mét).
Trạng thái là nhãn OSM tại ngày trích, không thay cho văn bản dự án. Đường được giản lược để file nhẹ.
"""
import datetime as dt, json, math, re, sys, tempfile, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = Path(tempfile.gettempdir()) / 're-infra-metro-osm.json'
OUT = ROOT / 'data/realestate/map/infra-metro.json'
ENDPOINTS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
             'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
# (nam, tây, bắc, đông)
BOXES = {'Hà Nội': (20.80, 105.55, 21.25, 106.05), 'TP.HCM': (10.65, 106.45, 11.15, 106.95)}
METRO = 'subway|light_rail|monorail'
NAME_RX = r'[Mm]etro|METRO|[Tt]uyến|[Ll]ine|[Đđ]ường sắt đô thị|Cát Linh|Nhổn|Bến Thành|Suối Tiên|Urban'
Q = f"""[out:json][timeout:180];
(
  way["railway"~"^({METRO})$"]({{b}});
  way["railway"="construction"]["construction"~"^({METRO})$"]({{b}});
  way["railway"="construction"]["construction:railway"~"^({METRO})$"]({{b}});
  way["railway"~"^(rail|construction)$"]["name"~"{NAME_RX}"]({{b}});
)->.w;
(
  rel["route"~"^({METRO})$"]({{b}});
  rel["route_master"~"^({METRO})$"]({{b}});
)->.r;
way(r.r)->.rw;
(.w; .rw; .r;);
out geom;"""
SKIP_SERVICE = {'yard', 'siding', 'spur', 'crossover'}
TOL = 0.0003          # độ giản lược (độ)
MIN_LEN_M = 200       # bỏ mảnh ngắn hơn


def fetch():
    out = {}
    for city, bx in BOXES.items():
        body = urllib.parse.urlencode({'data': Q.replace('{b}', ','.join(map(str, bx)))}).encode()
        d, last = None, None
        for _ in range(2):
            for ep in ENDPOINTS:
                try:
                    req = urllib.request.Request(ep, data=body, headers={'User-Agent': 'sector-dashboard-build/1.0'})
                    with urllib.request.urlopen(req, timeout=300) as r:
                        d = json.loads(r.read().decode('utf-8'))
                    if d.get('remark') and 'runtime error' in d['remark']: raise RuntimeError(d['remark'])
                    print(f'{city}: {len(d["elements"])} phần tử ({ep})', flush=True); break
                except Exception as e:
                    print(f'{city}: lỗi {ep}: {e}', flush=True); last = e; d = None; time.sleep(5)
            if d: break
        if not d: raise SystemExit(f'Không tải được Overpass cho {city}: {last}')
        out[city] = d['elements']
    return {'cities': out, '_fetched': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')}


def vi(t):
    return re.sub(r'\s+', ' ', (t.get('name:vi') or t.get('name') or '')).strip()


def clean(nm):
    """Sửa lỗi gõ thường gặp trong tên OSM: thiếu ngoặc đóng, đuôi trạng thái."""
    nm = re.sub(r'\s*-\s*Đang xây dựng\s*$', '', nm).strip()
    if nm.count('(') > nm.count(')'): nm += ')'
    return nm


def line_key(nm):
    """Số hiệu tuyến (2A, 3, 5…) để gộp các biến thể tên của cùng một tuyến."""
    m = re.search(r'(?:đô thị|[Ss][ốô]|[Tt]uyến|[Ll]ine)\s+(?:[Ss][ốô]\s+)?(\d+[A-Za-z]?)\b', nm)
    return m.group(1).upper() if m else None


def classify(t, in_route):
    """'open' / 'build' / None cho một way. Đường thuộc quan hệ route thì không lọc theo service
    (OSM gắn nhầm service=siding cho cả tuyến 2 Hà Nội đang xây dựng)."""
    if t.get('service') in SKIP_SERVICE and not (in_route and t.get('service') == 'siding'): return None
    rw = t.get('railway')
    if rw in ('subway', 'light_rail', 'monorail'): return 'open'
    if rw == 'construction':
        c = t.get('construction') or t.get('construction:railway')
        if c in ('subway', 'light_rail', 'monorail') or re.search(NAME_RX, vi(t)) or in_route: return 'build'
        return None
    if rw == 'rail' and (re.search(NAME_RX, vi(t)) or in_route): return 'open'
    return None


def canon_names(items):
    """Gộp biến thể tên của cùng một tuyến: cùng số hiệu + cùng phân đoạn trong ngoặc → một tên
    (ưu tiên tên tiếng Việt, rồi tên phủ dài nhất); tên không có ngoặc → tên chính của tuyến."""
    tot = {}
    for key, _, nm, ls in items: tot[(key, nm)] = tot.get((key, nm), 0) + ls.length
    seg = lambda nm: re.sub(r'(?i)phân đoạn|[^\w]', '', nm[nm.index('(') + 1:]).casefold() if '(' in nm else None
    rank = lambda kn: (bool(re.search(r'HCMC|\bMetro\b|\bLine\b', kn[1])), -tot[kn])
    alias = {}
    for key in {k for k, _ in tot}:
        names = [kn for kn in tot if kn[0] == key]
        main = min(names, key=lambda kn: (seg(kn[1]) is None, -tot[kn]))[1]
        for kn in names:
            sg = seg(kn[1])
            alias[kn[1]] = main if sg is None else min((x for x in names if seg(x[1]) == sg), key=rank)[1]
    return alias


def length_m(ls):
    c = list(ls.coords); s = 0.0
    for (x1, y1), (x2, y2) in zip(c, c[1:]):
        k = math.cos(math.radians((y1 + y2) / 2))
        s += math.hypot((x2 - x1) * k, y2 - y1) * 111_320
    return s


def build(raw):
    from shapely.geometry import LineString, MultiLineString
    from shapely.ops import linemerge
    res = {'open': [], 'build': []}
    for city, els in raw['cities'].items():
        ways = {e['id']: e for e in els if e['type'] == 'way' and e.get('geometry')}
        # tên tuyến từ quan hệ route (ưu tiên route có name:vi; route_master cho tên chung)
        rel_name = {}
        for e in els:
            if e['type'] != 'relation' or e.get('tags', {}).get('route') not in ('subway', 'light_rail', 'monorail'): continue
            nm = vi(e['tags'])
            if not nm: continue
            for m in e.get('members', []):
                if m['type'] == 'way': rel_name.setdefault(m['ref'], nm)
        groups, keep = {}, []
        for wid, e in ways.items():
            t = e.get('tags', {})
            st = classify(t, wid in rel_name)
            if st is None: continue
            nm = clean(vi(t) or rel_name.get(wid) or '')
            # bỏ: đường không tên ngoài mọi tuyến (vd. monorail công viên Đầm Sen), nhánh ra vào depot, đường chạy thử
            if not nm or re.search(r'(?i)depot|chạy thử', nm): continue
            pts = [(g['lon'], g['lat']) for g in e['geometry']]
            if len(pts) < 2: continue
            keep.append((line_key(nm) or nm, st, nm, LineString(pts)))
        alias = canon_names(keep)
        # gộp các way nối tiếp cùng tên (đã chuẩn hóa) + cùng trạng thái; không gộp khác phân đoạn
        for key, st, nm, ls in keep:
            groups.setdefault((alias[nm], st), []).append(ls)
        for (nm, st), ls in sorted(groups.items(), key=lambda kv: (line_key(kv[0][0]) or '').zfill(3) + kv[0][0]):
            m = linemerge(MultiLineString(ls))
            parts = [m] if m.geom_type == 'LineString' else list(m.geoms)
            for p in parts:
                if length_m(p) < MIN_LEN_M: continue
                s = p.simplify(TOL)
                pts = [[round(y, 5), round(x, 5)] for x, y in s.coords]
                res[st].append({'name': nm, 'city': city, 'pts': pts})
    out = {'fetched': raw.get('_fetched'), 'source': 'OpenStreetMap (Overpass API)', 'open': res['open'], 'build': res['build']}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size / 1024:.1f} KB')
    for st in ('open', 'build'):
        for city in BOXES:
            items = [x for x in res[st] if x['city'] == city]
            print(f'  {st:5} {city}: {len(items)} đoạn · ' + '; '.join(sorted({x["name"] or "(không tên)" for x in items})))


if __name__ == '__main__':
    if '--offline' in sys.argv:
        raw = json.loads(RAW.read_text(encoding='utf-8'))
    else:
        raw = fetch()
        RAW.write_text(json.dumps(raw, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
        print(f'{RAW}: {RAW.stat().st_size // 1024} KB')
    build(raw)
