#!/usr/bin/env python3
"""Dựng data/power-plants.json + data/power-plants.js (window.POWER_PLANTS) cho bản đồ phân bổ nguồn điện
(Điện › Tổng quan ngành › Bản đồ ngành › 0.4; Dien/app/power-plant-map.js).

Đầu vào (data/power/plants/, đã lưu kèm repo để dựng lại không cần mạng):
- osm-vn.json      OpenStreetMap power=plant trong lãnh thổ Việt Nam (Overpass, ảnh chụp ngày ghi trong file): tọa độ, công suất
                   (plant:output:electricity), tên, đơn vị vận hành. Dùng cho thủy điện, mặt trời và phần không có trong các bảng dưới.
- thermal.json     Nhiệt điện than, khí nội địa, LNG, dầu (rà theo GEM wiki, EVN, MOIT, chủ đầu tư; mỗi dòng có nguồn).
- wind.json        Điện gió (rà theo GEM wiki, chủ đầu tư, báo chí; mỗi dòng có nguồn).
- ownership.json   Tài sản phát điện của doanh nghiệp niêm yết: tỷ lệ sở hữu, quan hệ (trực thuộc / công ty con / liên kết / gián tiếp), nguồn.
- provinces.json   Ranh giới 63 tỉnh trước sáp nhập 2025 (geoBoundaries VNM ADM1, public domain), đã rút gọn.

Miền: theo vùng phục vụ của 3 tổng công ty điện lực EVN (EVNNPC: Hà Tĩnh trở ra + Hà Nội; EVNCPC: Quảng Bình–Khánh Hòa + 4 tỉnh Tây Nguyên;
EVNSPC: phần còn lại), trùng cách chia 3 miền của NSMO. Tỉnh lấy theo bảng nguồn nếu có, không có thì theo vị trí điểm trong ranh giới tỉnh.
Không giả định: trường thiếu để null (giao diện hiện N/A). Một nhà máy chỉ có một dòng; nhiều mã cùng sở hữu thì ghi nhiều chủ sở hữu, không cộng trùng MW.

    python scripts/build_power_plants.py
"""
import json, math, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/power/plants'
OUT = ROOT / 'data/power-plants.json'
OUTJS = ROOT / 'data/power-plants.js'

NORTH = {'Hà Giang', 'Cao Bằng', 'Bắc Kạn', 'Lạng Sơn', 'Tuyên Quang', 'Thái Nguyên', 'Phú Thọ', 'Bắc Giang', 'Quảng Ninh', 'Lào Cai', 'Yên Bái', 'Điện Biên',
         'Lai Châu', 'Sơn La', 'Hòa Bình', 'Vĩnh Phúc', 'Bắc Ninh', 'Hưng Yên', 'Hải Dương', 'Hải Phòng', 'Thái Bình', 'Nam Định', 'Hà Nam', 'Ninh Bình',
         'Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Hà Nội'}
CENTRAL = {'Quảng Bình', 'Quảng Trị', 'Thừa Thiên Huế', 'Đà Nẵng', 'Quảng Nam', 'Quảng Ngãi', 'Bình Định', 'Phú Yên', 'Khánh Hòa', 'Kon Tum', 'Gia Lai', 'Đắk Lắk', 'Đắk Nông'}
ALIAS = {'Ho Chi Minh': 'TP. Hồ Chí Minh', 'Hồ Chí Minh': 'TP. Hồ Chí Minh', 'TP Hồ Chí Minh': 'TP. Hồ Chí Minh', 'Thành phố Hồ Chí Minh': 'TP. Hồ Chí Minh',
         'Bà Rịa–Vũng Tàu': 'Bà Rịa - Vũng Tàu', 'Bà Rịa-Vũng Tàu': 'Bà Rịa - Vũng Tàu', 'Côn Đảo': 'Bà Rịa - Vũng Tàu', 'Huế': 'Thừa Thiên Huế', 'Thừa Thiên - Huế': 'Thừa Thiên Huế',
         'Đăk Lăk': 'Đắk Lắk', 'Đắc Lắc': 'Đắk Lắk', 'Đăk Nông': 'Đắk Nông', 'Đắc Nông': 'Đắk Nông', 'Kontum': 'Kon Tum', 'Hoà Bình': 'Hòa Bình', 'Thanh Hoá': 'Thanh Hóa', 'Khánh Hoà': 'Khánh Hòa'}
TYPE = {'coal': 'coal', 'gas': 'gas', 'lng': 'lng', 'oil': 'oil', 'hydro': 'hydro', 'wind': 'wind', 'solar': 'solar', 'biomass': 'biomass', 'waste': 'waste', 'other': 'other'}
STATUS = {'operating': 'op', 'op': 'op', 'construction': 'con', 'con': 'con', 'planned': 'plan', 'plan': 'plan', 'approved': 'plan'}
EVN_RE = re.compile(r'\bEVN|GENCO|Tập đoàn Điện lực|Tổng công ty Phát điện|Electricity of Vietnam|Vietnam Electricity', re.I)


def fold(s):
    s = unicodedata.normalize('NFD', s or '').replace('đ', 'd').replace('Đ', 'D')
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()


ROMAN = {'i': '1', 'ii': '2', 'iii': '3', 'iv': '4', 'v': '5', 'vi': '6'}
# Chỉ bỏ tiền tố loại hình ở đầu tên (không bỏ "điền" trong "Bình Điền") và vài từ chung tiếng Anh.
PREFIX = re.compile(r'^(?:(?:nha may|cong trinh|du an|cum|to hop|trung tam dien luc|tt dien luc|nmnd|nmtd|nmd)\s+)*'
                    r'(?:(?:nhiet dien|thuy dien|dien gio|dien mat troi|dien khi|dien sinh khoi|dien rac|dien|tbkhh|nhiet)\s+)?(?:(?:than|khi|lng|ngoai khoi|gan bo|nong|noi|tren mat nuoc)\s+)?')
STOP = {'power', 'plant', 'station', 'hydropower', 'hydroelectric', 'solar', 'wind', 'farm', 'coal', 'fired', 'gas', 'thermal', 'project', 'giai', 'doan', 'phase',
        'ctcp', 'jsc', 'the', 'and', 'va', 'tpp', 'hpp', 'ccgt', 'dam', 'mw', 'mwp'}


def tokens(name):
    f = fold(re.sub(r'\([^)]*\)', ' ', name or ''))
    f = re.sub(r'[^a-z0-9]+', ' ', f).strip()
    f = PREFIX.sub('', f)
    t = [ROMAN.get(x, x) for x in f.split()]
    return [x for x in t if x not in STOP]


def same(a, b):
    ta, tb = tokens(a), tokens(b)
    if not ta or not tb: return False
    key = lambda t: [x for x in t if x.isdigit() or len(x) == 1] + (['mr'] if ' mo rong' in ' ' + ' '.join(t) or 'mr' in t else [])
    if key(ta) != key(tb): return False  # số tổ máy, hậu tố chữ cái (A, B), phần mở rộng phải khớp
    wa = [x for x in ta if not x.isdigit() and len(x) > 1 and x not in ('mo', 'rong', 'mr')]
    wb = [x for x in tb if not x.isdigit() and len(x) > 1 and x not in ('mo', 'rong', 'mr')]
    if not wa or not wb: return False
    if wa == wb: return True
    short, long_ = (wa, wb) if len(wa) <= len(wb) else (wb, wa)
    return len(short) >= 2 and (' ' + ' '.join(short) + ' ') in (' ' + ' '.join(long_) + ' ')


def base(name):
    return ' '.join(x for x in tokens(name) if not x.isdigit() and x not in ('mr', 'mo', 'rong', 'mrong'))


def km(a, b):
    if None in (a.get('lat'), a.get('lon'), b.get('lat'), b.get('lon')): return None
    p = math.pi / 180
    return 6371 * math.acos(min(1, math.sin(a['lat'] * p) * math.sin(b['lat'] * p) + math.cos(a['lat'] * p) * math.cos(b['lat'] * p) * math.cos((a['lon'] - b['lon']) * p)))


def pip(x, y, ring):
    inside, j = False, len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi: inside = not inside
        j = i
    return inside


PROV_NAMES = set()   # 63 tỉnh (trước sáp nhập 2025) theo provinces.json, nạp trong main()
UNKNOWN_PROV = set()


def region(prov):
    # Tỉnh không nằm trong bộ 63 tỉnh: không tự gán miền Nam, để trống và báo khi dựng.
    p = ALIAS.get(prov, prov)
    if not p: return None
    if p in NORTH: return 'N'
    if p in CENTRAL: return 'C'
    if p in PROV_NAMES: return 'S'
    UNKNOWN_PROV.add(p)
    return None


LOG = None
# Mã niêm yết xuất hiện ở lớp đã xác minh nhưng chưa có trong ownership.json.
EXTRA_TK = {'QNS': {'exchange': 'UPCoM', 'name': 'CTCP Đường Quảng Ngãi', 'listed': True}}


def main():
    load = lambda n: json.loads((SRC / n).read_text(encoding='utf-8'))
    prov_fc = load('provinces.json')
    polys = [(f['properties']['name'], f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]) for f in prov_fc['features']]
    PROV_NAMES.update(ALIAS.get(n, n) for n, _ in polys)
    assert (NORTH | CENTRAL) <= PROV_NAMES, (NORTH | CENTRAL) - PROV_NAMES

    def prov_at(lat, lon):
        if lat is None or lon is None: return None
        for name, mp in polys:
            if any(pip(lon, lat, poly[0]) for poly in mp): return ALIAS.get(name, name)
        best = min(((min(math.hypot(lon - x, lat - y) for poly in mp for x, y in poly[0]), name) for name, mp in polys))
        return ALIAS.get(best[1], best[1]) if best[0] < 0.08 else None

    def canon_prov(p):
        if not p: return None
        p = re.sub(r'^(tỉnh|thành phố|tp\.?)\s+', '', p.strip(), flags=re.I)
        p = re.sub(r'\s*[–—-]\s*', ' - ', p)  # gạch nối/gạch ngang dài: 'Bà Rịa – Vũng Tàu' → 'Bà Rịa - Vũng Tàu'
        p = ALIAS.get(p, p)
        names = {ALIAS.get(n, n) for n, _ in polys}
        if p in names: return p
        fp = fold(p)
        for n in names:
            if fold(n) == fp: return n
        return p

    plants = []

    def add(rec):
        plants.append(rec); return rec

    compat = lambda a, b: a == b or {a, b} <= {'gas', 'lng'}
    AGG = re.compile(r'áp mái|danh mục', re.I)

    def find(name, lat=None, lon=None, typ=None, mw=None):
        if AGG.search(name or ''): return None  # danh mục điện mặt trời áp mái: không phải một nhà máy
        cands = [p for p in plants if not p.get('agg') and (same(name, p['name']) or any(same(name, a) for a in p.get('aka', [])))]
        if typ: cands = [p for p in cands if compat(p['type'], typ)]
        if mw: cands = [p for p in cands if not p.get('mw') or abs(p['mw'] - mw) <= 0.4 * max(p['mw'], mw)]
        if lat is not None and cands:
            near = [p for p in cands if (km(p, {'lat': lat, 'lon': lon}) or 0) < 25]
            cands = near or ([] if all(km(p, {'lat': lat, 'lon': lon}) is not None for p in cands) else cands)
        return cands[0] if len(cands) >= 1 else None

    # 1. Nhiệt điện, LNG (bảng rà riêng) và điện gió.
    for fname, default in (('thermal.json', None), ('wind.json', 'wind')):
        for r in load(fname)['rows']:
            typ = TYPE.get((r.get('type') or default or '').lower())
            if not typ: continue
            st = STATUS.get((r.get('status') or '').lower())
            if not st: continue
            lat, lon = r.get('lat'), r.get('lon')
            prov = canon_prov(r.get('province')) or prov_at(lat, lon)
            src = [{'label': r.get('source_label') or re.sub(r'^https?://(www\.)?([^/]+).*$', r'\2', r.get('source_url') or ''), 'url': r.get('source_url')}] if r.get('source_url') else []
            if r.get('coord_source') and r.get('coord_source') != r.get('source_url'): src.append({'label': 'Tọa độ: ' + re.sub(r'^https?://(www\.)?([^/]+).*$', r'\2', r['coord_source']), 'url': r['coord_source']})
            add({'from': fname, 'name': r.get('name_vi') or r.get('name_en'), 'aka': [x for x in [r.get('name_en')] if x], 'type': typ, 'mw': r.get('mw'), 'lat': lat, 'lon': lon, 'prov': prov,
                 'status': st, 'cod': r.get('cod'), 'owner': r.get('owner'), 'operator': r.get('operator'), 'fuel': r.get('fuel'), 'ppa': r.get('ppa'), 'src': src,
                 'note': ' '.join(x for x in ['Trạng thái theo bảng EVN cập nhật 31/10/2024, chưa xác minh 2025–2026.' if fname == 'wind.json' and 'chưa xác minh' in (r.get('notes') or '') and st != 'op' else '',
                                              'Tọa độ gần đúng (cấp vùng/cụm).' if (r.get('coord_precision') or '').startswith(('approximate', 'site-level')) else '',
                                              'Dự án dự phòng trong QHĐ VIII điều chỉnh.' if 'dự phòng' in (r.get('notes') or '').lower() or 'reserve' in (r.get('notes') or '').lower() else ''] if x) or None,
                 'evn': bool(EVN_RE.search(r.get('owner') or '') or EVN_RE.search(r.get('operator') or ''))})

    # 2. OpenStreetMap: thủy điện, mặt trời, phần chưa có ở bước 1 (nhà máy có tên; thủy điện/mặt trời/gió từ 10 MW).
    #    Dòng OSM đã phân loại tay (osm-triage.json) đi theo quyết định: add = nhà máy riêng (không lọc theo MW, không gộp theo tên gốc),
    #    dup = cùng tài sản với bản ghi đã có (chỉ thêm tên gọi khác), exclude = không phải nhà máy/không đủ định danh,
    #    reserved = do lớp đã xác minh (verified/*.json) xử lý.
    osm = load('osm-vn.json')
    triage = {t['osm']: t for t in (load('osm-triage.json')['rows'] if (SRC / 'osm-triage.json').exists() else [])}
    # Dòng OSM "reserved" được lớp đã xác minh quyết định lại (khóa osm_reserved trong verified/*.json).
    for vf in sorted((SRC / 'verified').glob('*.json')) if (SRC / 'verified').exists() else []:
        for t in json.loads(vf.read_text(encoding='utf-8')).get('osm_reserved') or []: triage[t['osm']] = t
    dup_alias, untriaged_small = [], []
    unit_key = lambda n: {x for i, x in enumerate(tokens(n)) if x.isdigit() or x in ('mr', 'rong') or (len(x) == 1 and i > 0)}  # chữ đơn ở đầu tên (Ô Môn) không phải hậu tố
    for r in osm['rows']:
        typ = TYPE.get((r.get('src') or '').split(';')[0])
        if not typ or not r.get('name'): continue
        tri = triage.get(r['id'])
        if tri:
            d = tri.get('decision')
            if d == 'dup' and tri.get('dup_of'): dup_alias.append((tri['dup_of'], r)); continue
            if d != 'add': continue
            typ = TYPE.get(tri.get('type')) or typ
            add({'name': re.sub(r'^Nhà máy\s+', '', r['name']).strip(), 'aka': [x for x in [r.get('name_en')] if x], 'type': typ, 'mw': r.get('mw'), 'lat': r['lat'], 'lon': r['lon'],
                 'prov': prov_at(r['lat'], r['lon']), 'status': 'op', 'stb': 'Trạng thái suy từ OpenStreetMap (chưa có nguồn vận hành chính thức)', 'cod': None,
                 'owner': None, 'operator': r.get('operator'), 'fuel': None, 'ppa': None, 'src': [{'label': 'OpenStreetMap', 'url': 'https://www.openstreetmap.org/' + r['id']}],
                 'evn': bool(EVN_RE.search(r.get('operator') or '')), '_new': True})
            continue
        if typ in ('hydro', 'solar', 'wind', 'biomass', 'waste') and (r.get('mw') or 0) < 10:
            untriaged_small.append(r['id']); continue
        hit = find(r['name'], r['lat'], r['lon'], typ)
        if not hit and typ == 'wind':
            near = [p for p in plants if p.get('from') == 'wind.json' and (km(p, r) if p.get('lat') is not None else 99) < 2]
            if near: continue  # trại gió trong bảng điện gió, cách dưới 2 km: cùng dự án (OSM đặt tên khác)
        if hit:
            if hit.get('lat') is None: hit['lat'], hit['lon'] = r['lat'], r['lon']; hit['src'].append({'label': 'Tọa độ: OpenStreetMap', 'url': 'https://www.openstreetmap.org/' + r['id']})
            continue
        if typ in ('coal', 'gas', 'oil') and (r.get('mw') or 0) < 30: continue
        b = base(r['name'])
        tw = [p for p in plants if b and base(p['name']) == b and (km(p, r) is None or km(p, r) < 15) and compat(p['type'], typ)]
        kr = unit_key(r['name'])
        if tw and (not kr or any(not unit_key(p['name']) for p in tw) or kr <= set().union(*(unit_key(p['name']) for p in tw))):
            continue  # cụm không số, bản ghi gốc không số, hoặc mọi số tổ máy đã có: cùng tài sản. Có số chưa có (Sông Tranh 3 khi đã có Sông Tranh 2) là tài sản khác.
        add({'name': re.sub(r'^Nhà máy\s+', '', r['name']).strip(), 'aka': [x for x in [r.get('name_en')] if x], 'type': typ, 'mw': r.get('mw'), 'lat': r['lat'], 'lon': r['lon'],
             'prov': prov_at(r['lat'], r['lon']), 'status': 'con' if r.get('construction') else 'op', 'cod': (r.get('start') or '')[:4] or None,
             'owner': r.get('owner'), 'operator': r.get('operator'), 'fuel': None, 'ppa': None, 'src': [{'label': 'OpenStreetMap', 'url': 'https://www.openstreetmap.org/' + r['id']}],
             'evn': bool(EVN_RE.search(r.get('owner') or '') or EVN_RE.search(r.get('operator') or ''))})

    # 3. Sở hữu của doanh nghiệp niêm yết.
    own = load('ownership.json'); unmatched = []
    for r in own['rows']:
        typ = TYPE.get((r.get('type') or '').lower()) or 'other'
        st = STATUS.get((r.get('status') or '').lower()) or 'op'
        p = find(r['plant_vi'], typ=typ, mw=r.get('mw') if isinstance(r.get('mw'), (int, float)) else None)
        if p and LOG is not None: LOG.append((r['ticker'], r['plant_vi'], p['name'], p.get('mw'), r.get('mw')))
        targets = [p] if p else []
        if not p:
            # Tổ máy lẻ gắn vào cụm có số bao trùm (Cà Mau 2 → Cà Mau 1&2); dòng không số gắn vào mọi tổ máy cùng tên gốc (REE nắm Phả Lại → Phả Lại 1, 2).
            b, rd = base(r['plant_vi']), [x for x in tokens(r['plant_vi']) if x.isdigit()]
            grp = [] if AGG.search(r['plant_vi']) else [q for q in plants if b and not q.get('agg') and base(q['name']) == b and compat(q['type'], typ)]
            sup = [q for q in grp if rd and set(rd) <= {x for x in tokens(q['name']) if x.isdigit()}]
            targets = sup[:1] if sup else (grp if not rd else [])
            p = targets[0] if targets else None
        for p2 in targets[1:]:
            o2 = {'t': r['ticker'], 'pct': r.get('stake_pct'), 'rel': r.get('relation') or None, 'via': r.get('via')}
            if not any(x['t'] == o2['t'] for x in p2.setdefault('owners', [])): p2['owners'].append(o2)
            if r.get('source_url'): p2['src'].append({'label': r['ticker'] + ': ' + re.sub(r'^https?://(www\.)?([^/]+).*$', r'\2', r['source_url']), 'url': r['source_url']})
        if not p:
            p = add({'agg': bool(AGG.search(r['plant_vi'])), 'name': r['plant_vi'], 'aka': [], 'type': typ, 'mw': r.get('mw'), 'lat': None, 'lon': None, 'prov': canon_prov(r.get('province')), 'status': st, 'cod': r.get('cod'),
                     'owner': r.get('via') or None, 'operator': None, 'fuel': r.get('fuel_or_basin'), 'ppa': r.get('ppa'), 'src': [], 'evn': False})
            unmatched.append(r['plant_vi'])
        o = {'t': r['ticker'], 'pct': r.get('stake_pct'), 'rel': r.get('relation') or None, 'via': r.get('via')}
        if r.get('source_url'): p['src'].append({'label': r['ticker'] + ': ' + re.sub(r'^https?://(www\.)?([^/]+).*$', r'\2', r['source_url']), 'url': r['source_url']})
        if not any(x['t'] == o['t'] for x in p.setdefault('owners', [])): p['owners'].append(o)
        for k, v in (('mw', r.get('mw')), ('cod', r.get('cod')), ('fuel', r.get('fuel_or_basin')), ('ppa', r.get('ppa')), ('prov', canon_prov(r.get('province')))):
            if p.get(k) in (None, '') and v not in (None, ''): p[k] = v
        if r['ticker'] == 'PGV': p['evn'] = True

    # 3a. Dòng sở hữu chưa có tọa độ: tìm trong toàn bộ OSM (kể cả nhà máy dưới 10 MW đã lọc ở bước 2), cùng loại nguồn.
    for u in [p for p in plants if p.get('lat') is None and p.get('owners') and not p.get('agg')]:
        hit = [r for r in osm['rows'] if r.get('name') and same(u['name'], r['name']) and (TYPE.get((r.get('src') or '').split(';')[0]) == u['type'])]
        if len(hit) == 1:
            r = hit[0]; u['lat'], u['lon'] = r['lat'], r['lon']
            if u.get('mw') is None and r.get('mw'): u['mw'] = r['mw']
            u['src'].append({'label': 'Tọa độ: OpenStreetMap', 'url': 'https://www.openstreetmap.org/' + r['id']})

    # 3b. Tổ máy chỉ có ở bảng sở hữu: lấy tọa độ cụm OSM cùng tên gốc (cùng loại nguồn, cùng tỉnh nếu biết); cụm không có chủ sở hữu
    #     và các tổ máy phủ ≥ 80% công suất cụm thì bỏ cụm để không cộng trùng.
    drop = set()
    for u in [p for p in plants if p.get('lat') is None]:
        b = base(u['name'])
        if not b: continue
        if u.get('agg'): continue
        hosts = [p for p in plants if p is not u and p.get('lat') is not None and base(p['name']) == b and compat(p['type'], u['type'])
                 and (not u.get('prov') or not p.get('prov') or canon_prov(p['prov']) == canon_prov(u['prov']))]
        if len(hosts) != 1: continue
        h = hosts[0]
        u['lat'], u['lon'] = h['lat'], h['lon']; u['prov'] = u.get('prov') or h.get('prov')
        u['src'].append({'label': 'Tọa độ: vị trí cụm ' + h['name'] + ' (' + (h['src'][0]['label'] if h['src'] else 'OSM') + ')', 'url': h['src'][0]['url'] if h['src'] else None})
        u.setdefault('detail', {})['coordinate_precision'] = 'cluster'
        # Không tự bỏ bản ghi "cụm" theo tỷ lệ công suất (quy tắc 80% cũ đã xóa nhầm giai đoạn/tổ máy khác nhau như V1-2 Trà Vinh,
        # Tân Ân 1 GĐ1). Quan hệ cụm/thành phần khai báo tường minh trong verified/*.json (op component, count:false).

    # 3c. Sửa tay sau rà soát (overrides.json): gộp dòng trùng, tọa độ tra thêm, sửa tọa độ/tỉnh/MW sai.
    def pick(n):
        ex = [p for p in plants if fold(p['name']) == fold(n)]
        return ex if ex else [p for p in plants if same(n, p['name'])]
    miss = []
    for o in (load('overrides.json')['rows'] if (SRC / 'overrides.json').exists() else []):
        hit = pick(o['name'])
        if len(hit) != 1: miss.append((o['name'], len(hit))); continue
        p = hit[0]
        if o.get('spread_to'):
            tgs = [pick(n) for n in o['spread_to']]
            if not all(len(t) == 1 for t in tgs): miss.append(('spread→' + str(o['spread_to']), [len(t) for t in tgs])); continue
            for (t,) in tgs:
                for ow in p.get('owners', []):
                    if not any(x['t'] == ow['t'] for x in t.setdefault('owners', [])): t['owners'].append(dict(ow))
                t['src'] += [x for x in p['src'] if x not in t['src']]
            plants.remove(p); continue
        if o.get('dup_of'):
            tg = pick(o['dup_of'])
            if len(tg) != 1 or tg[0] is p: miss.append(('dup→' + o['dup_of'], len(tg))); continue
            t = tg[0]
            for ow in p.get('owners', []):
                if not any(x['t'] == ow['t'] for x in t.setdefault('owners', [])): t['owners'].append(ow)
            t['src'] += [x for x in p['src'] if x not in t['src']]
            plants.remove(p); continue
        for k, v in (o.get('set') or {}).items(): p[k] = v
        if o.get('src'): p['src'].append({'label': 'Tọa độ: ' + re.sub(r'^https?://(www\.)?([^/]+).*$', r'\2', o['src']), 'url': o['src']})
        if o.get('note'): p['note'] = ' '.join(x for x in [p.get('note'), o['note']] if x)
    if miss: print('overrides not applied:', miss)

    # 4. Mã định danh ổn định: bản ghi của quy trình cũ đánh số trước (giữ nguyên id cũ), bản ghi mới thêm từ OSM đánh số sau.
    seen = set()
    for p in sorted(plants, key=lambda p: bool(p.get('_new'))):
        sid = re.sub(r'[^a-z0-9]+', '-', fold(p['name'])).strip('-')[:48] + '-' + p['type']
        n = 2
        while sid in seen: sid = sid.rsplit('~', 1)[0] + '~' + str(n); n += 1
        seen.add(sid); p['id'] = sid
    byid = {p['id']: p for p in plants}

    # 4b. Lớp dữ liệu đã xác minh (verified/*.json): sửa, thêm, gộp, khai báo cụm/thành phần, loại khỏi tổng. Mỗi hạng mục có action_id
    #     và nguồn; nhật ký thay đổi ghi vào data/power/plants/changelog.json.
    CORE = ('name', 'type', 'status', 'mw', 'mwp', 'mw_basis', 'cod', 'prov', 'lat', 'lon', 'owner', 'operator', 'fuel', 'ppa', 'role', 'owners', 'stb', 'evn')
    redirects, changelog, unresolved, vfiles = {}, [], [], []
    snap = lambda p: {k: p.get(k) for k in CORE + ('count', 'count_note', 'parent', 'note')} if p else None
    for vf in sorted((SRC / 'verified').glob('*.json')) if (SRC / 'verified').exists() else []:
        V = json.loads(vf.read_text(encoding='utf-8')); vfiles.append('data/power/plants/verified/' + vf.name)
        S = V.get('sources') or {}
        for u in V.get('unresolved') or []: unresolved.append({'file': vf.name, **u})

        def resolve(m):
            if not m: return None
            if m.get('id'):
                i = m['id']
                while i in redirects: i = redirects[i]
                return byid.get(i)
            ex = [p for p in byid.values() if fold(p['name']) == fold(m.get('name')) and (not m.get('type') or compat(p['type'], m['type']))]
            if not ex: ex = [p for p in byid.values() if (same(m.get('name'), p['name']) or any(same(m.get('name'), a) for a in p.get('aka', []))) and (not m.get('type') or compat(p['type'], m['type']))]
            return ex[0] if len(ex) == 1 else None

        for a in V.get('actions') or []:
            op, st = a.get('op'), a.get('status') or 'apply'
            ent = {'action_id': a.get('action_id'), 'file': vf.name, 'op': op, 'status': st, 'sources': a.get('sources') or [], 'reason': a.get('reason')}
            if op == 'skip' or st in ('deferred', 'conflict') and not a.get('set') and op != 'merge':
                changelog.append(ent); continue
            p = resolve(a.get('match'))
            ent['before'] = snap(p)
            if p is None and op == 'upsert':
                sset = a.get('set') or {}
                if not all(sset.get(k) for k in ('name', 'type', 'status')):
                    ent['status'] = 'error: upsert thiếu name/type/status'; changelog.append(ent); continue
                nid = sset.get('id') or re.sub(r'[^a-z0-9]+', '-', fold(sset['name'])).strip('-')[:48] + '-' + sset['type']
                if nid in byid: ent['status'] = 'error: id trùng ' + nid; changelog.append(ent); continue
                p = {'id': nid, 'name': sset['name'], 'aka': [], 'type': sset['type'], 'mw': None, 'lat': None, 'lon': None, 'prov': None, 'status': sset['status'],
                     'cod': None, 'owner': None, 'operator': None, 'fuel': None, 'ppa': None, 'src': [], 'evn': False}
                plants.append(p); byid[nid] = p; ent['created'] = nid
            if p is None:
                ent['status'] = 'error: không tìm thấy ' + json.dumps(a.get('match'), ensure_ascii=False); changelog.append(ent); continue
            ent['id'] = p['id']
            if op == 'merge':
                d = resolve(a.get('dup'))
                if d is None or d is p:
                    ent['status'] = 'error: không tìm thấy bản trùng ' + json.dumps(a.get('dup'), ensure_ascii=False); changelog.append(ent); continue
                for ow in d.get('owners', []):
                    if not any(x['t'] == ow['t'] for x in p.setdefault('owners', [])): p['owners'].append(ow)
                p['src'] += [x for x in d['src'] if x not in p['src']]
                for al in [d['name']] + d.get('aka', []):
                    if al and al != p['name'] and al not in p['aka']: p['aka'].append(al)
                for k in ('lat', 'lon', 'prov', 'cod', 'owner', 'operator', 'fuel', 'ppa'):
                    if p.get(k) in (None, '') and d.get(k) not in (None, ''): p[k] = d[k]
                if p.get('lat') is None or p.get('lon') is None: p['lat'] = p['lon'] = None
                plants.remove(d); del byid[d['id']]; redirects[d['id']] = p['id']; ent['merged'] = d['id']
            if op == 'component':
                par = resolve(a.get('parent'))
                if par is None: ent['status'] = 'error: không tìm thấy cụm ' + json.dumps(a.get('parent'), ensure_ascii=False); changelog.append(ent); continue
                p['parent'] = par['id']
            for k, v in (a.get('set') or {}).items():
                if k == 'id': continue
                if k == 'aka':
                    for al in (v if isinstance(v, list) else [v]):
                        if al and al != p['name'] and al not in p['aka']: p['aka'].append(al)
                elif k == 'detail': p.setdefault('detail', {}).update(v or {})
                elif k == 'prov': p['prov'] = canon_prov(v)
                else: p[k] = v
            for k in a.get('unset') or []:
                if k.startswith('detail.'): (p.get('detail') or {}).pop(k[7:], None)
                else: p[k] = None
            if 'count' in a:
                p['count'] = bool(a['count'])
                if a['count'] is False: p['count_note'] = a.get('count_note') or p.get('count_note')
                else: p.pop('count_note', None)
            if a.get('note') and a['note'] not in (p.get('note') or ''): p['note'] = ' '.join(x for x in [p.get('note'), a['note']] if x)
            for sid_ in a.get('sources') or []:
                s0 = S.get(sid_)
                if not s0: ent.setdefault('warn', []).append('thiếu nguồn ' + sid_); continue
                lab = ' · '.join(x for x in [s0.get('publisher'), s0.get('title')] if x)[:160]
                e = {'label': lab, 'url': s0.get('url'), 'sid': sid_}
                if not any(x.get('sid') == sid_ for x in p['src']): p['src'].append(e)
            ent['after'] = snap(p)
            ent['changed'] = sorted(k for k in ent['after'] if (ent['before'] or {}).get(k) != ent['after'][k])
            changelog.append(ent)

    # 4c. Dòng OSM trùng tài sản đã có: chỉ thêm tên gọi khác (alias) để tìm kiếm, không thêm bản ghi.
    for tid, r in dup_alias:
        tid2 = redirects.get(tid, tid); p = byid.get(tid2)
        if not p: miss.append(('triage dup_of', tid)); continue
        for a in (r['name'], r.get('name_en')):
            if a and a != p['name'] and a not in p['aka']: p['aka'].append(a)

    # 5. Hoàn thiện: tỉnh, miền, làm tròn, bỏ trường trống.
    CK = max([own.get('checked_at') or ''] + [json.loads((ROOT / f).read_text(encoding='utf-8')).get('checked_at') or '' for f in vfiles])
    out = []
    for p in plants:
        p['prov'] = canon_prov(p.get('prov')) or prov_at(p.get('lat'), p.get('lon'))
        p['region'] = region(p['prov']) if p.get('prov') else None
        if p.get('lat') in (0, 0.0) or p.get('lon') in (0, 0.0): p['lat'] = p['lon'] = None  # 0,0 không phải tọa độ
        if p.get('lat') is not None: p['lat'], p['lon'] = round(p['lat'], 4), round(p['lon'], 4)
        for k in ('mw', 'mwp'):
            if isinstance(p.get(k), str):
                m = re.search(r'[\d.]+', p[k].replace(',', '.')); p[k] = float(m.group()) if m else None
        p['cod'] = str(p['cod']) if p.get('cod') not in (None, '') else None
        # COD chỉ nhận ngày/năm vận hành thực tế; khoảng năm quy hoạch ("2028-2030") hoặc năm tương lai của dự án chưa vận hành → planned_cod.
        if p['cod'] and (not re.fullmatch(r'\d{4}(-\d{2}(-\d{2})?)?', p['cod']) or (p['status'] != 'op' and p['cod'][:4] > CK[:4])):
            p.setdefault('detail', {}).setdefault('planned_cod', p['cod']); p['cod'] = None
        if p.get('mw_basis') == 'unresolved' and p.get('count') is not False:
            p['count'] = False; p['count_note'] = p.get('count_note') or 'Chưa xác định công suất là AC hay DC.'
        p['aka'] = sorted({a.strip() for a in p.get('aka', []) if a and a.strip() and a.strip() != p['name']})
        for k in ('name', 'note', 'owner', 'operator', 'count_note', 'stb'):
            if isinstance(p.get(k), str): p[k] = re.sub(r'[\x00-\x1f\x7f]', ' ', p[k]).strip()
        for s_ in p['src']:
            if isinstance(s_.get('label'), str): s_['label'] = re.sub(r'[\x00-\x1f\x7f]', ' ', s_['label']).strip()
        p.pop('from', None); p.pop('_new', None)
        if p.get('count') is not False: p.pop('count', None); p.pop('count_note', None)
        q = {'id': p['id']}
        q.update({k: v for k, v in p.items() if k != 'id' and (v not in (None, '', [], {}, False) or k in ('lat', 'lon', 'mw', 'count'))})
        out.append(q)
    # Phần mở rộng/thành phần chưa có tỉnh: chỉ nhận miền của nhà máy gốc (không gán tỉnh, không gán tọa độ).
    oid = {q['id']: q for q in out}
    for q in out:
        par = oid.get(q.get('parent') or (q.get('detail') or {}).get('parent_plant_id'))
        if not q.get('region') and par and par.get('region'):
            q['region'] = par['region']; q.setdefault('detail', {})['region_basis'] = 'theo nhà máy gốc ' + par['name']

    regions = {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {'r': region(ALIAS.get(n, n))}, 'geometry': {'type': 'MultiPolygon', 'coordinates': mp}} for n, mp in polys]}
    data = {'meta': {'checked_at': max([own.get('checked_at') or ''] + [json.loads((ROOT / f).read_text(encoding='utf-8')).get('checked_at') or '' for f in vfiles]),
                     'built_from': ['data/power/plants/' + n for n in ('osm-vn.json', 'thermal.json', 'wind.json', 'ownership.json', 'overrides.json', 'osm-triage.json', 'provinces.json')] + vfiles,
                     'redirects': redirects, 'provinces': sorted(PROV_NAMES),
                     'count_rule': 'Tổng MW chỉ cộng bản ghi không có count:false và không phải nguồn tự dùng (role captive); mw là MWac/công suất lắp đặt công bố, mwp (MWp) không cộng.',
                     'source_note': 'OpenStreetMap (tọa độ, công suất thủy điện, mặt trời), Global Energy Monitor, EVN, MOIT, BCTN/BCTC doanh nghiệp, báo chí; ranh giới tỉnh: geoBoundaries; nền: Natural Earth.',
                     'region_rule': 'Miền theo vùng phục vụ của 3 tổng công ty điện lực EVN (ranh giới 63 tỉnh trước sáp nhập 2025).'},
            'tickers': {**{t: {k: v.get(k) for k in ('exchange', 'name', 'listed')} for t, v in own.get('tickers', {}).items()}, **{t: v for t, v in EXTRA_TK.items() if t not in own.get('tickers', {})}}, 'plants': out, 'regions': regions}
    # Bản .json để đọc, đối chiếu: không kèm đa giác tỉnh (chỉ nằm trong bản .js mà trang nạp).
    OUT.write_text(json.dumps({k: v for k, v in data.items() if k != 'regions'}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    OUTJS.write_text('/* Sinh bởi scripts/build_power_plants.py — không sửa tay. */\nwindow.POWER_PLANTS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    # Tóm tắt theo loại hình cho Tổng quan ngành (sơ đồ 0.1, chuỗi giá trị theo công nghệ): MW theo trạng thái, theo miền, mã sở hữu trực tiếp.
    # Mã trên một loại hình: sở hữu ≥1 nhà máy ĐANG VẬN HÀNH qua quan hệ trực thuộc / công ty con, hoặc liên kết trực tiếp khi không có mã
    # niêm yết khác nắm nhà máy đó (vd REE nắm Phả Lại qua PPC thì không tính cho REE). Bỏ quan hệ gián tiếp, chỉ vận hành, mã đã hủy niêm yết.
    TG = {'coal': 'coal', 'gas': 'gas', 'oil': 'gas', 'lng': 'lng', 'hydro': 'hydro', 'wind': 'wind', 'solar': 'solar'}
    listed = {t for t, v in data['tickers'].items() if v.get('listed') is not False}
    summ = {}
    captive = {'op_mw': 0, 'con_mw': 0, 'plan_mw': 0, 'n_op': 0, 'plants': []}
    for p in out:
        if p.get('agg') or p.get('count') is False: continue
        if p.get('role') == 'captive':
            captive[p['status'] + '_mw'] += p.get('mw') or 0; captive['n_op'] += p['status'] == 'op'
            captive['plants'].append({'id': p['id'], 'name': p['name'], 'type': p['type'], 'mw': p.get('mw'), 'status': p['status']}); continue
        k = TG.get(p['type'], 'other'); g = summ.setdefault(k, {'op_mw': 0, 'con_mw': 0, 'plan_mw': 0, 'n_op': 0, 'region_op_mw': {'N': 0, 'C': 0, 'S': 0}, 'region_con_mw': {'N': 0, 'C': 0, 'S': 0}, 'tk': {}})
        mw = p.get('mw') or 0
        if p.get('mw') is None and p.get('mwp'):  # chỉ có MWp: không cộng vào MWac, đếm riêng
            g['mwp_only_n'] = g.get('mwp_only_n', 0) + 1; g['mwp_only_mwp_' + p['status']] = round(g.get('mwp_only_mwp_' + p['status'], 0) + p['mwp'], 1)
        g[p['status'] + '_mw'] += mw
        if p.get('region') in ('N', 'C', 'S') and p['status'] in ('op', 'con'): g['region_' + p['status'] + '_mw'][p['region']] += mw
        if p['status'] != 'op': continue
        g['n_op'] += 1
        os_ = [o for o in p.get('owners', []) if o['t'] in listed and o.get('rel') in ('own', 'subsidiary', 'associate')]
        direct = {o['t'] for o in os_ if o['rel'] in ('own', 'subsidiary')}
        for o in os_:
            if o['rel'] == 'associate' and direct - {o['t']}: continue
            g['tk'][o['t']] = g['tk'].get(o['t'], 0) + mw
    for g in summ.values():
        g['tickers'] = [{'t': t, 'mw': round(m)} for t, m in sorted(g.pop('tk').items(), key=lambda x: -x[1])]
        for kk in ('op_mw', 'con_mw', 'plan_mw'): g[kk] = round(g[kk])
        for kk in ('region_op_mw', 'region_con_mw'): g[kk] = {r: round(v) for r, v in g[kk].items()}
    SUMJS = ROOT / 'data/power-plant-summary.js'
    SUMJS.write_text('/* Sinh bởi scripts/build_power_plants.py — không sửa tay. Tóm tắt nhà máy theo loại hình cho Tổng quan ngành Điện. */\nwindow.POWER_PLANT_SUMMARY = ' +
                     json.dumps({'checked_at': data['meta']['checked_at'], 'rule': 'MW theo danh sách nhà máy của bản đồ 0.4 (phạm vi ghi ở mục đó), không cộng bản ghi count:false và nguồn tự dùng; mã: sở hữu nhà máy đang vận hành qua trực thuộc, công ty con hoặc liên kết trực tiếp.',
                                 'types': summ, 'captive': {**captive, **{k: round(captive[k]) for k in ('op_mw', 'con_mw', 'plan_mw')}}}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    import collections
    (SRC / 'changelog.json').write_text(json.dumps({'about': 'Nhật ký áp dụng lớp dữ liệu đã xác minh (verified/*.json) khi dựng; sinh tự động, không sửa tay.',
                                                     'redirects': redirects, 'actions': changelog, 'unresolved': unresolved}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    errs = [c for c in changelog if str(c.get('status', '')).startswith('error')]
    print('verified actions:', collections.Counter(c['status'] for c in changelog), '| errors:', [(c['action_id'], c['status']) for c in errs])
    print('unresolved:', len(unresolved), '| triage dup alias:', len(dup_alias), '| untriaged OSM < 10 MW skipped:', len(untriaged_small), '| unknown provinces:', sorted(UNKNOWN_PROV), '| misses:', miss)
    print('summary:', {k: (v['op_mw'], [x['t'] for x in v['tickers']][:8]) for k, v in summ.items()})
    print(len(out), 'plants;', collections.Counter(p['type'] for p in out), collections.Counter(p['status'] for p in out), collections.Counter(p.get('region') for p in out))
    print('no coords:', sum(1 for p in out if p.get('lat') is None), '| ownership rows not matched to a mapped plant:', len(unmatched), unmatched[:40])
    print('size', OUTJS.stat().st_size)


if __name__ == '__main__':
    main()
