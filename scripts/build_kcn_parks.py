#!/usr/bin/env python3
"""Bản đồ KCN của doanh nghiệp niêm yết (Bat-dong-san-KCN › Tổng quan › Bản đồ ngành).

  python scripts/build_kcn_parks.py            # dựng dữ liệu (cần shapely chỉ khi dựng lại ranh giới)
  python scripts/build_kcn_parks.py --check    # chỉ kiểm, không ghi

Đầu vào
  data/kcn/parks.json           nguồn nhập tay: park (KCN) / phase (giai đoạn) / relation (quan hệ mã–KCN), sổ nguồn
  data/kcn-market.json          landbank (BCTN 2025): diện tích, lấp đầy, trạng thái các dòng có khóa lb = "MÃ|dự án"
  data/kcn/project-status.json  mốc đã xác minh từ văn bản gốc cho dòng có khóa ps
  data/rubber-map-geo.js        ranh giới 63 tỉnh cũ (Natural Earth) + nền đất các nước lân cận
  data/rubber-map.json          crosswalk 63 tỉnh cũ → 34 tỉnh hiện hành (Nghị quyết 202/2025/QH15)
Đầu ra
  data/kcn-parks.js             window.KCN_PARKS (nạp sẵn, nhỏ)
  data/kcn-parks-geo.js         window.KCN_PARKS_GEO (34 tỉnh đã hợp nhất hình học, nạp khi mở bản đồ)

Quy tắc: đếm KCN theo park_id duy nhất; diện tích là các chỉ tiêu riêng (tổng dự án, đất công nghiệp, thương phẩm, đã cho thuê,
chưa lấp đầy ước tính, sẵn sàng bàn giao) kèm nhãn và nguồn; số thiếu để null, không thành 0. Không suy tọa độ từ tâm tỉnh.
"""
import datetime as dt, hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/kcn/parks.json'
OUT = ROOT / 'data/kcn-parks.js'
OUT_GEO = ROOT / 'data/kcn-parks-geo.js'
REGION = {
    'N': ['Thành phố Hà Nội', 'Thành phố Hải Phòng', 'Quảng Ninh', 'Bắc Ninh', 'Hưng Yên', 'Ninh Bình', 'Phú Thọ', 'Thái Nguyên', 'Tuyên Quang', 'Lào Cai',
          'Lạng Sơn', 'Cao Bằng', 'Điện Biên', 'Lai Châu', 'Sơn La'],
    'C': ['Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Quảng Trị', 'Thành phố Huế', 'Thành phố Đà Nẵng', 'Quảng Ngãi', 'Gia Lai', 'Khánh Hòa', 'Đắk Lắk', 'Lâm Đồng'],
    'S': ['Thành phố Hồ Chí Minh', 'Đồng Nai', 'Tây Ninh', 'Đồng Tháp', 'Vĩnh Long', 'An Giang', 'Thành phố Cần Thơ', 'Cà Mau']}
REG_OF = {p: r for r, ps in REGION.items() for p in ps}
STATUS = {'operating': 'Đang hoạt động', 'full': 'Đã lấp đầy', 'infra': 'Đang phát triển hạ tầng', 'clearance': 'Đang bồi thường, giải phóng mặt bằng',
          'approved': 'Đã chấp thuận chủ trương đầu tư', 'unknown': 'Chưa đủ dữ liệu trạng thái'}
MILE = {'infrastructure': 'infra', 'site_clearance': 'clearance', 'policy_approval': 'approved', 'land_allocation': 'approved', 'ready': 'operating', 'leasing': 'operating'}
RELATION = {'developer': 'Chủ đầu tư', 'direct_or_group': 'Trực tiếp hoặc qua công ty trong nhóm (BCTN 2025)', 'subsidiary': 'Qua công ty con',
            'jv': 'Liên doanh, liên kết', 'manage': 'Quản lý, vận hành', 'portfolio': 'Thuộc danh mục công bố của doanh nghiệp (chưa rõ quyền lợi)',
            'sublease': 'Thuê lại đất trong KCN'}
INVEST = {'developer', 'direct_or_group', 'subsidiary', 'jv', 'portfolio'}  # đầu tư/phát triển; thuê lại và quản lý không đếm
AREAS = ['gross_ha', 'industrial_ha', 'commercial_ha', 'leased_ha', 'unleased_est_ha', 'ready_to_handover_ha']
AREA_LBL = {'gross_ha': 'Tổng diện tích dự án', 'industrial_ha': 'Đất công nghiệp', 'commercial_ha': 'Đất thương phẩm (cho thuê)', 'leased_ha': 'Đã cho thuê lũy kế',
            'unleased_est_ha': 'Thương phẩm chưa lấp đầy (ước tính)', 'ready_to_handover_ha': 'Đất sạch sẵn sàng bàn giao'}
fin = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)


def load_js(path, var):
    t = path.read_text(encoding='utf-8')
    return json.loads(t[t.index('{', t.index(var)):t.rindex('}') + 1])


def lb_rows():
    m = json.loads((ROOT / 'data/kcn-market.json').read_text(encoding='utf-8'))
    return {f"{x['ticker']}|{x['project']}": x for x in m['landbank']}, m.get('as_of')


def ps_rows():
    return {p['key']: p for p in json.loads((ROOT / 'data/kcn/project-status.json').read_text(encoding='utf-8'))['projects']}


def lb_areas(x, src):
    a, note = {}, x.get('def_note') or None
    pg = f" · {x['page']}" if x.get('page') else ''
    if fin(x.get('gross_ha')): a['gross_ha'] = {'v': x['gross_ha'], 'src': src, 'label': 'Tổng diện tích dự án', 'page': pg.strip(' ·')}
    if fin(x.get('commercial_ha')):
        lbl = 'Đất thương phẩm theo quy hoạch' if x.get('stage') == 'pipeline' else 'Đất thương phẩm (cho thuê)'
        a['commercial_ha'] = {'v': x['commercial_ha'], 'src': src, 'label': lbl, 'page': pg.strip(' ·')}
    if fin(x.get('leased_ha')): a['leased_ha'] = {'v': x['leased_ha'], 'src': src, 'label': 'Đã cho thuê lũy kế', 'page': pg.strip(' ·')}
    if fin(x.get('unleased_est_ha')): a['unleased_est_ha'] = {'v': round(x['unleased_est_ha'], 2), 'src': src, 'label': 'Thương phẩm chưa lấp đầy (ước tính)', 'derived': True}
    if fin(x.get('ready_ha')): a['ready_to_handover_ha'] = {'v': x['ready_ha'], 'src': src, 'label': 'Đất sạch sẵn sàng bàn giao', 'page': pg.strip(' ·')}
    return a, note


def build(check_only=False):
    d = json.loads(SRC.read_text(encoding='utf-8'))
    LB, as_of = lb_rows()
    PS = ps_rows()
    err = []
    src_ids = set(d['sources'])
    park_ids = [p['park_id'] for p in d['parks']]
    if len(park_ids) != len(set(park_ids)): err.append('park_id trùng')
    parks = {p['park_id']: p for p in d['parks']}
    for p in d['parks']:
        if p['province'] not in REG_OF: err.append(f"{p['park_id']}: tỉnh hiện hành lạ {p['province']}")
        if p['location_precision'] not in ('verified_site', 'province_only'): err.append(f"{p['park_id']}: location_precision lạ")
        if p['location_precision'] == 'province_only' and (p['lat'] is not None or p['lon'] is not None): err.append(f"{p['park_id']}: province_only phải để lat/lon null")
        if p['location_precision'] == 'verified_site' and not (fin(p['lat']) and fin(p['lon']) and p.get('location_source_id') in src_ids):
            err.append(f"{p['park_id']}: verified_site cần lat/lon và location_source_id")
        p['region'] = REG_OF.get(p['province'])
    used_lb = set()
    phases = []
    for ph in d['phases']:
        if ph['park_id'] not in parks: err.append(f"{ph['phase_id']}: park_id không có")
        o = {k: ph.get(k) for k in ('phase_id', 'park_id', 'name', 'note')}
        areas, note2, st, sdate, ssrc, stext, occ, doc = dict(ph.get('areas') or {}), None, ph.get('status'), ph.get('status_date'), ph.get('status_src'), None, None, None
        if ph.get('lb'):
            x = LB.get(ph['lb'])
            if not x: err.append(f"{ph['phase_id']}: không thấy dòng landbank {ph['lb']}"); continue
            used_lb.add(ph['lb'])
            s = f"{x['ticker']}_BCTN2025" if x.get('src_type') == 'BCTN 2025' else ('SZC_IR' if x['ticker'] == 'SZC' else f"{x['ticker']}_BCTN2025")
            a, note2 = lb_areas(x, s)
            areas.update(a)
            occ = {'v': x['occ'], 'src': s} if fin(x.get('occ')) else None
            st = st or {'full': 'full', 'operating': 'operating'}.get(x.get('stage'))
            stext, ssrc = x.get('status'), ssrc or s
            if not sdate and st in ('full', 'operating'): sdate = '2025-12-31'
            o['as_of_note'] = 'BCTN 2025 (số tại 31/12/2025)'
        if ph.get('ps'):
            q = PS.get(ph['ps'])
            if not q: err.append(f"{ph['phase_id']}: không thấy project-status {ph['ps']}")
            else:
                if not ph.get('lb') or LB[ph['lb']].get('stage') == 'pipeline':
                    st = MILE.get(q['milestone'], 'unknown')
                    sdate, ssrc = q.get('doc_date'), 'PS:' + ph['ps']
                doc = {'type': q.get('doc_type'), 'date': q.get('doc_date'), 'issuer': q.get('issuer'), 'area_ha': q.get('area_ha'), 'area_type': q.get('area_type')}
                if not ph.get('lb') and fin(q.get('area_ha')):
                    areas['gross_ha'] = {'v': q['area_ha'], 'src': 'PS:' + ph['ps'], 'label': q.get('area_type') or 'Diện tích theo hồ sơ'}
        st = st or 'unknown'
        if st not in STATUS: err.append(f"{ph['phase_id']}: trạng thái lạ {st}")
        for k, v in areas.items():
            if k not in AREAS: err.append(f"{ph['phase_id']}: chỉ tiêu diện tích lạ {k}")
            if not fin(v.get('v')): err.append(f"{ph['phase_id']}.{k}: số thiếu phải bỏ khóa, không để 0/null")
            if not str(v.get('src', '')).startswith('PS:') and v.get('src') not in src_ids: err.append(f"{ph['phase_id']}.{k}: nguồn lạ {v.get('src')}")
        o.update({'status': st, 'status_label': STATUS.get(st), 'status_date': sdate, 'status_src': ssrc, 'status_text': stext, 'areas': areas, 'occ': occ,
                  'area_note': note2, 'doc': doc})
        phases.append(o)
    rels = []
    for r in d['relations']:
        if r['park_id'] not in parks: err.append(f"quan hệ {r['ticker']}–{r['park_id']}: park_id không có")
        if r['relation'] not in RELATION: err.append(f"quan hệ {r['ticker']}–{r['park_id']}: loại lạ {r['relation']}")
        if r['src'] not in src_ids: err.append(f"quan hệ {r['ticker']}–{r['park_id']}: nguồn lạ {r['src']}")
        o = dict(r, relation_label=RELATION.get(r['relation']), invest=r['relation'] in INVEST)
        if (r.get('areas') or {}).get('lb'):
            x = LB.get(r['areas']['lb'])
            if not x: err.append(f"quan hệ {r['ticker']}: không thấy {r['areas']['lb']}")
            else:
                used_lb.add(r['areas']['lb'])
                a, note2 = lb_areas(x, r['src'])
                o['areas'] = a; o['occ'] = {'v': x['occ'], 'src': r['src']} if fin(x.get('occ')) else None; o['area_note'] = note2
        rels.append(o)
    pairs = [(r['ticker'], r['park_id'], r['phase_id']) for r in rels]
    if len(pairs) != len(set(pairs)): err.append('quan hệ mã–KCN trùng')
    miss = sorted(set(LB) - used_lb)
    if miss: err.append('dòng landbank chưa gắn KCN: ' + ', '.join(miss))
    for p in d['parks']:
        if not any(r['park_id'] == p['park_id'] for r in rels): err.append(f"{p['park_id']}: không có quan hệ doanh nghiệp")
    if err:
        print('LỖI:\n  ' + '\n  '.join(err)); sys.exit(1)
    if check_only:
        print(f"OK: {len(parks)} KCN, {len(phases)} giai đoạn, {len(rels)} quan hệ"); return
    geo = build_geo(d)
    cw = json.loads((ROOT / 'data/rubber-map.json').read_text(encoding='utf-8'))['crosswalk']
    old = {}
    for v in cw.values(): old.setdefault(v['current_province_name'], []).append(v['historical_province_name'])
    provinces = [{'name': n, 'region': REG_OF[n], 'center': c, 'old': sorted(old.get(n, []))} for n, c in geo.pop('_centers').items()]
    out = {'meta': {'built': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'checked': d['checked'], 'landbank_as_of': as_of,
                    'geo_v': hashlib.sha1(json.dumps(geo, sort_keys=True).encode()).hexdigest()[:12], 'note': d['note']},
           'scope': d['scope'], 'no_catalogue': d['no_catalogue'], 'published_counts': d['published_counts'], 'sources': d['sources'],
           'status': STATUS, 'relation': RELATION, 'area_labels': AREA_LBL, 'regions': {'N': 'Miền Bắc', 'C': 'Miền Trung', 'S': 'Miền Nam'},
           'provinces': provinces, 'parks': list(parks.values()), 'phases': phases, 'relations': rels}
    hdr = '/* Dựng bởi scripts/build_kcn_parks.py từ data/kcn/parks.json — không sửa tay. */\n'
    OUT.write_text(hdr + 'window.KCN_PARKS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    OUT_GEO.write_text(hdr + 'window.KCN_PARKS_GEO=' + json.dumps(geo, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {len(parks)} KCN, {len(phases)} giai đoạn, {len(rels)} quan hệ; {OUT_GEO.relative_to(ROOT)}: {len(geo['provinces'])} tỉnh, "
          f"{OUT_GEO.stat().st_size // 1024} KB")


def build_geo(d):
    """34 tỉnh hiện hành = hợp nhất polygon 63 tỉnh cũ theo crosswalk (ẩn đường nội bộ). Giữ nền đất các nước lân cận."""
    from shapely.geometry import MultiPolygon, Polygon, mapping
    from shapely.ops import unary_union
    G = load_js(ROOT / 'data/rubber-map-geo.js', 'RUBBER_MAP_GEO')
    cw = json.loads((ROOT / 'data/rubber-map.json').read_text(encoding='utf-8'))['crosswalk']
    groups = {}
    for u in G['units']:
        if u['id'] not in cw: continue
        polys = [Polygon(p[0], p[1:]).buffer(0) for p in u['polys']]
        groups.setdefault(cw[u['id']]['current_province_name'], []).extend(polys)
    if len(groups) != 34: raise SystemExit(f'crosswalk cho {len(groups)} tỉnh, cần 34')
    rnd = lambda ring: [[round(x, 3), round(y, 3)] for x, y in ring]
    def coords(g):
        gs = [g] if g.geom_type == 'Polygon' else list(g.geoms)
        return [[rnd(p.exterior.coords)] + [rnd(i.coords) for i in p.interiors] for p in gs if p.area > 1e-5]
    provinces, centers = [], {}
    for name, ps in sorted(groups.items()):
        g = unary_union(ps).buffer(0.002).buffer(-0.002).simplify(0.004, preserve_topology=True)
        provinces.append({'name': name, 'region': REG_OF[name], 'polys': coords(g)})
        rp = max([g] if g.geom_type == 'Polygon' else list(g.geoms), key=lambda x: x.area).representative_point()
        centers[name] = [round(rp.y, 3), round(rp.x, 3)]
    land = [{'code': f['code'], 'polys': f['polys']} for f in G['land'] if f['code'] in ('VNM', 'LAO', 'KHM', 'CHN', 'THA')]
    return {'meta': {'boundaries': 'Natural Earth 1:10m Admin 1 v5 (63 tỉnh cũ), hợp nhất thành 34 tỉnh theo Nghị quyết 202/2025/QH15',
                     'islands': G['meta'].get('islands')}, 'land': land, 'provinces': provinces, '_centers': centers}


if __name__ == '__main__':
    build('--check' in sys.argv)
