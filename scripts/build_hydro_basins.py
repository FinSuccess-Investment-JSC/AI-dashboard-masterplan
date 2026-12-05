#!/usr/bin/env python3
"""Dựng polygon lưu vực THƯỢNG NGUỒN và lưu vực GIA NHẬP của hồ thủy điện từ HydroBASINS (cấp 12, châu Á, v1c) — Điện › Thủy điện › 2.3 Lượng mưa lưu vực.

    python scripts/build_hydro_basins.py --hybas <hybas_as_lev12_v1c.shp> [--only "Lai Châu,Sơn La"] [--out data/hydro/rainfall/basins.geojson] [--meta data/hydro/rainfall/basins-meta.json]

Đầu vào: danh mục hồ ở data/hydro-reservoir-params.js (không tạo danh mục mới); tọa độ ĐẬP lấy từ OpenStreetMap (way waterway=dam / man_made=dam, tra Overpass 05/12/2026,
ghi id từng điểm ở DAMS), riêng hồ không có đập trong OSM thì dùng điểm nhà máy ở data/power-plants.json (cũng từ OSM) và ghi rõ `dam_point_kind`;
HydroBASINS (NEXT_DOWN, UP_AREA, SUB_AREA). PUBLISHED: diện tích lưu vực công bố có nguồn (URL + trích dẫn) để đối chiếu.
Cách làm: lấy các tiểu lưu vực trong bán kính SNAP_DEG quanh điểm đập; chọn tiểu lưu vực chứa điểm nếu nó là dòng chính (UP_AREA ≥ 50% ứng viên lớn nhất), ngược lại ứng viên có UP_AREA lớn nhất; duyệt ngược NEXT_DOWN lấy toàn bộ phần
thượng nguồn (kể cả ngoài Việt Nam); hợp nhất. Bậc thang: hồ nào có hồ khác (cùng danh mục, đã tính được) nằm thượng nguồn thì có thêm feature basin_type='incremental'
= thượng nguồn của hồ dưới trừ thượng nguồn của các hồ ngay phía trên. Lưu vực gia nhập ghi ở file riêng basins-incremental.geojson (cùng khóa `reservoir`, nên tách file để không trùng khóa với upstream_total). Hai hồ rơi cùng một tiểu lưu vực: ghi `shared_subbasin_with`, không tách incremental.
Tiểu lưu vực chứa điểm đập được lấy trọn nên diện tích có thể lớn hơn thực tế một phần tiểu lưu vực hạ lưu đập (vài trăm km² ở cấp 12).
validation_status: 'khớp' (lệch ≤10% so với diện tích công bố), 'lệch' (>10%), 'chưa đối chiếu' (chưa có số công bố có nguồn).
Chạy bằng Python có numpy, shapely, pyogrio, geopandas, pyproj (chỉ dựng lại khi đổi ranh giới, không chạy trong CI hằng ngày).
"""
import argparse
import json
import sys
import unicodedata
from collections import defaultdict, deque
from pathlib import Path

import pyogrio
from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import Point, mapping
from shapely.ops import transform, unary_union

ROOT = Path(__file__).resolve().parents[1]
BBOX = (96.0, 7.0, 112.5, 28.0)   # Việt Nam + thượng nguồn Hồng/Đà/Mã/Cả (Vân Nam, Lào, Campuchia)
SNAP_DEG = 0.02                    # ≈ 2 km
# Đa Mi: điểm OSM rơi vào nhánh suối nhỏ (UP_AREA 160 km²) trong khi hồ nằm trên dòng chính La Ngà ngay hạ lưu Hàm Thuận (160 < 1.347 km² của Hàm Thuận) → nới bán kính để bắt dòng chính.
SNAP_OVERRIDE = {'Đa Mi': 0.05}
OSM = 'OpenStreetMap (Overpass 05/12/2026)'
# Hồ → (vĩ độ, kinh độ, loại điểm, nguồn). Điểm đập = way waterway=dam/man_made=dam trong OSM (tâm đường), id ghi ở nguồn.
DAMS = {
    'Lai Châu': (22.1381, 102.9838, 'đập', 'OSM way 685017384'), 'Sơn La': (21.4965, 103.9969, 'đập', 'OSM way 485543356'),
    'Hòa Bình': (20.8083, 105.3265, 'đập', 'OSM way 1316610168'), 'Thác Bà': (21.7480, 105.0235, 'đập', 'OSM way 741224508'),
    'Tuyên Quang': (22.3602, 105.3982, 'đập', 'OSM way 482791233'), 'Ialy': (14.2314, 107.8307, 'đập', 'OSM way 52825333'),
    'Thượng Kon Tum': (14.6931, 108.2303, 'đập', 'OSM way 816420548'), 'Hàm Thuận': (11.3264, 107.9339, 'đập', 'OSM way 481411200'),
    'Trị An': (11.1046, 107.0356, 'đập', 'OSM way 885639642'), 'Bản Chát': (21.8615, 103.8279, 'đập', 'OSM way 1009757711'),
    'Huội Quảng': (21.6967, 103.8778, 'đập', 'OSM way 1009757713'), 'Trung Sơn': (20.6096, 104.8375, 'đập', 'OSM way 471402059'),
    'Bản Vẽ': (19.3450, 104.4834, 'đập', 'OSM way 477416657'), 'Khe Bố': (19.1813, 104.6631, 'đập', 'OSM way 578715824'),
    'Quảng Trị': (16.6887, 106.7043, 'đập', 'OSM way 1100877163'), 'A Vương': (15.7997, 107.6173, 'đập', 'OSM way 479648364'),
    'Sông Bung 2': (15.7150, 107.3955, 'đập', 'OSM way 598499342'), 'Sông Bung 4': (15.6980, 107.6394, 'đập', 'OSM way 479647796'),
    'Sông Tranh 2': (15.3647, 108.1605, 'nhà máy', 'data/power-plants.json (OSM); OSM không có đập Sông Tranh 2'),
    'Sông Ba Hạ': (13.0236, 108.9039, 'đập', 'OSM way 480785944'), 'Sông Hinh': (12.9309, 108.9449, 'đập', 'OSM way 480788290'),
    'Kanak': (14.1744, 108.5769, 'đập', 'OSM way 485557418'), 'An Khê': (14.0141, 108.6819, 'đập', 'OSM way 616800333'),
    'Pleikrông': (14.4085, 107.8628, 'đập', 'OSM way 479875580'), 'Sê San 3': (14.2158, 107.7217, 'đập', 'OSM way 480257813'),
    'Sê San 3A': (14.1065, 107.6577, 'đập', 'OSM way 636253160'), 'Sê San 4': (13.9726, 107.4944, 'đập', 'OSM way 636253158'),
    'Srêpốk 3': (12.7504, 107.8770, 'đập', 'OSM way 983091458'), 'Buôn Kuốp': (12.5255, 107.9255, 'đập', 'OSM way 247363747'),
    'Buôn Tua Srah': (12.2829, 108.0428, 'đập', 'OSM way 481251648'), 'Thác Mơ': (11.8541, 107.0195, 'đập', 'OSM way 690221411'),
    'Đa Mi': (11.2409, 107.8396, 'đập', 'OSM relation 16828629'), 'Đại Ninh': (11.6516, 108.3198, 'đập', 'OSM way 1207148487'),
    'Đồng Nai 3': (11.8713, 107.8887, 'đập', 'OSM way 1205718203'), 'Đồng Nai 4': (11.8851, 107.7289, 'đập', 'OSM way 1205505956'),
    # "Đơn Dương" = hồ Đa Nhim theo mực nước dâng bình thường 1.042 m (data/hydro-reservoir-params.js); ánh xạ này suy từ MNDBT, chưa có nguồn nêu tên.
    'Đơn Dương': (11.8532, 108.6064, 'đập', 'OSM way 263276218 (Đập Đa Nhim); ánh xạ Đơn Dương = Đa Nhim suy từ MNDBT 1.042 m'),
}
# Hồ không dựng được (không có điểm đập xác định): lý do.
UNRESOLVED = {
}
# Vĩnh Sơn A/B/C (người dùng chốt 05/12/2026: "lấy một cái Vĩnh Sơn thôi"): OSM chỉ có đập "Vĩnh Sơn" (14,3563; 108,6905) và "Vĩnh Sơn 5", không phân biệt được đập từng hồ,
# nên cả ba hồ dùng CHUNG một lưu vực tại đập "Vĩnh Sơn" (cùng nhánh sông Kôn thượng nguồn) → ba hồ cùng một số mưa; shared_subbasin_with ghi rõ.
_VS = (14.3563, 108.6905, 'đập', 'OSM đập "Vĩnh Sơn" (Overpass 05/12/2026); dùng chung cho Vĩnh Sơn A/B/C vì chưa tách được đập từng hồ')
DAMS.update({'Vĩnh Sơn A': _VS, 'Vĩnh Sơn B': _VS, 'Vĩnh Sơn C': _VS})
# Diện tích lưu vực CÔNG BỐ có nguồn: hồ → (km², url, trích dẫn). Điền bởi bước đối chiếu; không có số = chưa đối chiếu.
_VAWR = ('https://vawr.org.vn/Upload/BaibaoKH/le-van-nghi_89_2025.pdf', 'Tạp chí KH&CN Thủy lợi số 89/2025, Bảng 2: "Diện tích lưu vực Flv Km2 25.432 | 43.760 | 51.700 | 1.929 | 2.824" (Lai Châu, Sơn La, Hòa Bình, Bản Chát, Huội Quảng)')
PUBLISHED = {
    'Lai Châu': (25432, *_VAWR), 'Sơn La': (43760, *_VAWR), 'Hòa Bình': (51700, *_VAWR), 'Bản Chát': (1929, *_VAWR), 'Huội Quảng': (2824, *_VAWR),
    'Thác Bà': (6430, 'https://vi.wikipedia.org/wiki/Th%E1%BB%A7y_%C4%91i%E1%BB%87n_Th%C3%A1c_B%C3%A0', 'Wikipedia tiếng Việt, "Thủy điện Thác Bà": "Diện tích lưu vực: 6.430km2" (nguồn thứ cấp)'),
    'Trị An': (14776, 'https://vjs.ac.vn/index.php/jse/article/download/3681/pdf/12691', 'Tạp chí Các Khoa học về Trái đất 35(3), 2013: "diện tích lưu vực là 14.776 km2"'),
}
nfc = lambda s: unicodedata.normalize('NFC', s)


def status(area, pub):
    if pub is None:
        return 'chưa đối chiếu'
    return 'khớp' if abs(area / pub - 1) <= 0.10 else 'lệch'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--hybas', required=True)
    ap.add_argument('--only', default='')
    ap.add_argument('--out', default=str(ROOT / 'data/hydro/rainfall/basins.geojson'))
    ap.add_argument('--out-incremental', default='', help='mặc định: basins-incremental.geojson cạnh --out')
    ap.add_argument('--meta', default=str(ROOT / 'data/hydro/rainfall/basins-meta.json'))
    ap.add_argument('--published', default='', help='JSON hồ → [km², url, trích dẫn] (ghi đè PUBLISHED)')
    a = ap.parse_args()
    pub = dict(PUBLISHED)
    if a.published:
        pub.update({nfc(k): v for k, v in json.loads(Path(a.published).read_text(encoding='utf-8')).items()})
    prm = (ROOT / 'data/hydro-reservoir-params.js').read_text(encoding='utf-8')
    catalog = list(json.loads(prm[prm.index('{'):prm.rindex('}') + 1])['reservoirs'])
    todo = [nfc(n) for n in (a.only.split(',') if a.only else catalog) if n]
    gdf = pyogrio.read_dataframe(a.hybas, bbox=BBOX)
    print('tiểu lưu vực đọc:', len(gdf), file=sys.stderr)
    ids = gdf['HYBAS_ID'].to_numpy(); geoms = gdf.geometry.to_numpy()
    upa = gdf['UP_AREA'].to_numpy(); suba = gdf['SUB_AREA'].to_numpy()
    idx = {int(h): i for i, h in enumerate(ids)}
    children = defaultdict(list)
    for i, nd in enumerate(gdf['NEXT_DOWN'].to_numpy()):
        children[int(nd)].append(int(ids[i]))
    tree = STRtree(geoms)
    to_m = Transformer.from_crs(4326, 6933, always_xy=True).transform
    km2 = lambda g: transform(to_m, g).area / 1e6

    def upstream(h):
        q, seen = deque([h]), []
        got = set()
        while q:
            x = q.popleft()
            if x in got: continue
            got.add(x); seen.append(x); q.extend(children.get(x, []))
        return set(seen)
    info, unresolved = {}, {}
    for name in todo:
        if name not in catalog:
            print('bỏ qua (không có trong danh mục hồ):', name); continue
        if name not in DAMS:
            unresolved[name] = UNRESOLVED.get(name, 'chưa có điểm đập xác định (OSM không có đập trùng tên; không đoán tọa độ)'); continue
        lat, lon, kind, src = DAMS[name]; pt = Point(lon, lat)
        sd = SNAP_OVERRIDE.get(name, SNAP_DEG)
        near = [i for i in tree.query(pt.buffer(sd)) if geoms[i].distance(pt) <= sd]
        if not near:
            unresolved[name] = 'điểm đập nằm ngoài vùng HydroBASINS đã đọc'; continue
        best = max(near, key=lambda i: upa[i])
        # Điểm đập nằm TRONG một tiểu lưu vực: giữ tiểu lưu vực đó nếu nó là dòng chính (UP_AREA ≥ 50% ứng viên lớn nhất, tránh lấy nhầm tiểu lưu vực hạ lưu liền kề
        # như Bản Chát: 2.070 vs 2.748 km²); nếu nó chỉ là nhánh bên nhỏ (Trung Sơn 523 vs 14.848 km²) hoặc điểm nằm ngoài mọi tiểu lưu vực thì lấy ứng viên UP_AREA lớn nhất.
        ins = [i for i in near if geoms[i].contains(pt)]
        if ins and upa[ins[0]] >= 0.5 * upa[best]:
            best = ins[0]
        info[name] = {'pt': pt, 'lat': lat, 'lon': lon, 'kind': kind, 'src': src, 'best': int(ids[best]), 'near': len(near), 'inside': best in [i for i in near if geoms[i].contains(pt)],
                      'up': upstream(int(ids[best]))}
    feats, incr, rows = [], [], {}
    # nhóm hồ chung một tiểu lưu vực
    by_sub = defaultdict(list)
    for n, d in info.items():
        by_sub[d['best']].append(n)
    for name, d in info.items():
        geom = unary_union([geoms[idx[h]] for h in d['up']]).simplify(0.002, preserve_topology=True)
        area = km2(geom)
        p = pub.get(name); pk = p[0] if p else None
        shared = [x for x in by_sub[d['best']] if x != name]
        props = {'reservoir': name, 'basin_id': str(d['best']), 'basin_type': 'upstream_total', 'dam_latitude': d['lat'], 'dam_longitude': d['lon'],
                 'dam_point_kind': d['kind'], 'dam_point_source': d['src'], 'basin_area_km2': round(area, 1), 'hybas_up_area_km2': float(upa[idx[d['best']]]),
                 'n_subbasins': len(d['up']), 'geometry_source': 'HydroBASINS v1c cấp 12 (Lehner & Grill 2013)',
                 'basin_area_published_km2': pk, 'basin_area_published_source': ({'url': p[1], 'quote': p[2]} if p else None),
                 'validation_status': status(area, pk), 'shared_subbasin_with': shared or None}
        feats.append({'type': 'Feature', 'geometry': mapping(geom), 'properties': props})
        rows[name] = props
        # lưu vực gia nhập: trừ thượng nguồn của các hồ ngay phía trên
        above = [n for n, e in info.items() if n != name and e['best'] != d['best'] and e['best'] in d['up']]
        imm = [n for n in above if not any(m != n and info[n]['best'] in info[m]['up'] and info[m]['best'] != info[n]['best'] for m in above)]
        if imm:
            rest = d['up'] - set().union(*[info[n]['up'] for n in imm])
            if rest:
                g2 = unary_union([geoms[idx[h]] for h in rest]).simplify(0.002, preserve_topology=True)
                a2 = km2(g2)
                incr.append({'type': 'Feature', 'geometry': mapping(g2), 'properties': {
                    'reservoir': name, 'basin_id': str(d['best']), 'basin_type': 'incremental', 'dam_latitude': d['lat'], 'dam_longitude': d['lon'],
                    'dam_point_kind': d['kind'], 'dam_point_source': d['src'], 'basin_area_km2': round(a2, 1), 'n_subbasins': len(rest),
                    'excludes_upstream_of': sorted(imm), 'geometry_source': 'HydroBASINS v1c cấp 12 (Lehner & Grill 2013)', 'validation_status': 'chưa đối chiếu',
                    'note': 'Hiệu: thượng nguồn của hồ này trừ thượng nguồn các hồ ngay phía trên; không có diện tích công bố để so.'}})
        print(f"{name}: {len(d['up'])} tiểu lưu vực · {area:,.0f} km² · công bố {pk or '—'} · {props['validation_status']} · "
              f"{'điểm nằm trong tiểu lưu vực chọn' if d['inside'] else 'gắn dòng chính gần nhất'} · ứng viên {d['near']}"
              f"{' · gia nhập sau ' + ', '.join(imm) if imm else ''}{' · CHUNG tiểu lưu vực với ' + ', '.join(shared) if shared else ''}")
    out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({'type': 'FeatureCollection', 'features': feats}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    oi = Path(a.out_incremental) if a.out_incremental else out.with_name('basins-incremental.geojson')
    oi.write_text(json.dumps({'type': 'FeatureCollection', 'features': incr}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    meta = {'schema': 1, 'built_with': 'scripts/build_hydro_basins.py', 'geometry_source': 'HydroBASINS v1c cấp 12', 'snap_deg': SNAP_DEG,
            'resolved': {n: {k: v for k, v in r.items() if k not in ('geometry_source',)} for n, r in rows.items()},
            'unresolved': unresolved, 'catalog_total': len(catalog), 'features': len(feats), 'incremental_features': len(incr),
            'incremental': {f['properties']['reservoir']: {'area_km2': f['properties']['basin_area_km2'], 'excludes_upstream_of': f['properties']['excludes_upstream_of']} for f in incr}}
    Path(a.meta).write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print('ghi', out, len(feats), 'lưu vực thượng nguồn +', len(incr), 'gia nhập;', len(info), 'hồ dựng được;', len(unresolved), 'chưa có dữ liệu:', ', '.join(unresolved))


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
