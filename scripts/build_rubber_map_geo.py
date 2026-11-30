#!/usr/bin/env python3
"""Lớp địa lý cho Bản đồ vùng trồng cao su (Cao-su › Tổng quan › 00 Bản đồ ngành).

  pip install tifffile imagecodecs numpy pillow        # đọc GeoTIFF nén LZW, không cần GDAL
  python scripts/build_rubber_map_geo.py --fetch       # tải nguồn vào data/raw/rubber-map/ (git bỏ qua)
  python scripts/build_rubber_map_geo.py               # dựng data/rubber-map-geo.js + data/rubber/map/sat-*.png
  python scripts/build_rubber_map.py                   # sau đó: số liệu, doanh nghiệp, insight → data/rubber-map.js

Nguồn (chỉ đọc, ghi URL + sha256 vào meta):
  * Ahrends, A., Harrison, S., Hollingsworth, P., Heath, J., Wang, Y., Xu, J., Green, J. "High-resolution (10 m) rubber map
    for Southeast Asia, circa 2020", Zenodo 21439869, CC BY 4.0 — bản cập nhật mà trang Zenodo 8425153 (dữ liệu bài Wang et al.,
    Nature 2023, rubber 2021) ghi là đã bị thay thế. Dùng file tổng hợp 1 km `rubber_SEA_2020_1km.tif`: mỗi ô
    0,008983° chứa 100 × 100 điểm ảnh 10 m, giá trị = số điểm ảnh 10 m được phân loại là cao su (0–10.000), NaN = không có
    dữ liệu. Diện tích nhận diện = số điểm ảnh × 0,01 ha × cos(vĩ độ) (điểm ảnh 10 m theo độ). Đây là diện tích nhận diện
    qua vệ tinh năm ~2020, KHÔNG phải diện tích thống kê chính thức; bộ dữ liệu ghi bỏ sót vườn non, vườn bệnh, xen canh.
  * Natural Earth 1:10m Admin 0 / Admin 1 (public domain). Sửa trước khi dùng:
      - Quần đảo Hoàng Sa (NE gán vào Trung Quốc) và Quần đảo Trường Sa (NE để "Unrecognized") gán về Việt Nam, có nhãn.
      - Ba tỉnh Việt Nam NE đặt sai tên theo mã ISO: VN-39 Đồng Nai, VN-53 Bắc Kạn, VN-66 Hưng Yên.
    Ranh giới tỉnh Việt Nam là 63 tỉnh TRƯỚC sáp nhập 01/07/2025 (boundary_version "vn-63-pre2025"); bảng đối chiếu sang 34
    tỉnh mới ở data/rubber/map/admin_crosswalk.json.

Đầu ra:
  * data/rubber-map-geo.js  window.RUBBER_MAP_GEO = {meta, land (Admin 0 vùng nhìn), units (Admin 1 có thống kê), sat (diện tích
    nhận diện theo nước/tỉnh)} — tọa độ làm tròn 3 số thập phân, đơn giản hóa Douglas–Peucker; trang tải lười khi mở bản đồ.
  * data/rubber/map/sat-sea-2km.png (Đông Nam Á, gộp 2 × 2 ô) và sat-ic-1km.png (Đông Dương, 1 km), đã chiếu Web Mercator theo
    hàng để Leaflet đặt thẳng bằng góc; ô không có cao su trong suốt.
"""
import argparse, datetime as dt, hashlib, json, math, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/rubber-map'
OUT_JS = ROOT / 'data/rubber-map-geo.js'
OUT_PNG = ROOT / 'data/rubber/map'
SOURCES = {
    'rubber_SEA_2020_1km.tif': 'https://zenodo.org/records/21439869/files/rubber_SEA_2020_1km.tif?download=1',
    'ne_10m_admin_0_countries.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson',
    'ne_10m_admin_1_states_provinces.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
}
VIEW = (88.0, -11.5, 146.0, 30.5)                       # khung nền đất (lon0, lat0, lon1, lat1)
LAND = {'VNM', 'KHM', 'LAO', 'THA', 'MMR', 'MYS', 'IDN', 'PHL', 'CHN', 'BRN', 'SGP', 'TLS', 'IND', 'BGD', 'BTN', 'NPL', 'TWN', 'PNG', 'AUS'}
UNIT_COUNTRIES = {'VNM', 'KHM', 'LAO', 'THA', 'MMR'}     # có ranh giới tỉnh trên bản đồ
CHN_UNITS = {'Yunnan', 'Hainan', 'Guangxi', 'Guangdong'}
STAT_COUNTRIES = ['VNM', 'KHM', 'LAO', 'THA', 'MMR', 'MYS', 'IDN', 'CHN', 'PHL']
VN_ISO_FIX = {'VN-39': 'Đồng Nai', 'VN-53': 'Bắc Kạn', 'VN-66': 'Hưng Yên'}
PARACEL = (110.9, 15.5, 113.0, 17.3)                     # khung Hoàng Sa
IC_BOX = (100.0, 8.0, 110.5, 23.5)                        # Đông Dương: ảnh 1 km
SEA_BOX = (92.17, -10.36, 125.0, 29.65)                   # Đông Nam Á: ảnh 2 km (bỏ Papua, phía đông Philippines)
RAMP = [(0.00, (220, 252, 231)), (0.05, (134, 239, 172)), (0.20, (34, 197, 94)), (0.45, (21, 128, 61)), (0.75, (20, 83, 45))]


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def fetch():
    RAW.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        p = RAW / name
        if p.exists():
            print('đã có', name); continue
        print('tải', url)
        req = urllib.request.Request(url, headers={'User-Agent': 'FinSuccess-dashboard'})
        tmp = p.with_suffix(p.suffix + '.part')
        with urllib.request.urlopen(req, timeout=300) as r, open(tmp, 'wb') as f:
            while chunk := r.read(1 << 20):
                f.write(chunk)
        tmp.replace(p)


# ---------- hình học ----------
def polys(g):
    if not g: return []
    return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']] if g['type'] == 'Polygon' else []


def bbox(rings):
    xs = [c[0] for r in rings for c in r]; ys = [c[1] for r in rings for c in r]
    return min(xs), min(ys), max(xs), max(ys)


def inside(b, box):
    return b[0] >= box[0] and b[1] >= box[1] and b[2] <= box[2] and b[3] <= box[3]


def touches(b, box):
    return not (b[2] < box[0] or b[0] > box[2] or b[3] < box[1] or b[1] > box[3])


def dp(pts, tol):
    """Douglas–Peucker không đệ quy."""
    if len(pts) < 4: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy)
        best, idx = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / L if L else math.hypot(px - ax, py - ay)
            if d > best: best, idx = d, i
        if best > tol:
            keep[idx] = True; stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def simp(geom_polys, tol, min_area):
    out = []
    for pl in geom_polys:
        b = bbox(pl[:1])
        if (b[2] - b[0]) * (b[3] - b[1]) < min_area: continue
        rings = []
        for r in pl:
            s = [[round(x, 3), round(y, 3)] for x, y in dp([(c[0], c[1]) for c in r], tol)]
            s = [p for i, p in enumerate(s) if i == 0 or p != s[i - 1]]
            if len(s) >= 4: rings.append(s)
        if rings: out.append(rings)
    return out


def centroid(geom_polys):
    """Tâm khối lượng của vành ngoài lớn nhất (để đặt nhãn/bong bóng cấp tỉnh, không phải vị trí vườn cây)."""
    best, area = None, 0
    for pl in geom_polys:
        r = pl[0]; a = cx = cy = 0
        for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]):
            k = x0 * y1 - x1 * y0; a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k
        if a and abs(a) > area:
            area, best = abs(a), [round(cx / (3 * a), 3), round(cy / (3 * a), 3)]
    return best


# ---------- raster ----------
def load_raster():
    import tifffile
    with tifffile.TiffFile(RAW / 'rubber_SEA_2020_1km.tif') as t:
        pg = t.pages[0]
        sx, sy = pg.tags['ModelPixelScaleTag'].value[:2]
        tp = pg.tags['ModelTiepointTag'].value
        a = pg.asarray()
    return a, (tp[3], tp[4], sx, sy)


def rasterize(features, shape, gt):
    """Gán nhãn ô lưới theo đa giác (PIL vẽ đa giác, lỗ bị xóa về 0). features: [(label, polys)]."""
    from PIL import Image, ImageDraw
    import numpy as np
    x0, y0, sx, sy = gt
    img = Image.new('I', (shape[1], shape[0]), 0); dr = ImageDraw.Draw(img)
    for lab, pp in features:
        for pl in pp:
            for k, r in enumerate(pl):
                xy = [((x - x0) / sx, (y0 - y) / sy) for x, y in r]
                if len(xy) >= 3: dr.polygon(xy, fill=lab if k == 0 else 0)
    return np.array(img, dtype=np.int32)


def colorize(dens):
    """dens 0–1 → RGBA uint8; 0 hoặc NaN trong suốt."""
    import numpy as np
    rgba = np.zeros(dens.shape + (4,), np.uint8)
    ok = np.isfinite(dens) & (dens > 0)
    for i, (t, c) in enumerate(RAMP):
        hi = RAMP[i + 1][0] if i + 1 < len(RAMP) else 2
        m = ok & (dens > t if i else dens > 0) & (dens <= hi)
        rgba[m, :3] = c
    rgba[ok, 3] = np.clip(150 + dens[ok] * 400, 150, 235).astype(np.uint8)
    return rgba


def mercator_png(a, gt, box, step, path):
    """Cắt khung, gộp step × step ô (bình quân mật độ), chiếu Web Mercator theo hàng (lấy mẫu gần nhất)."""
    import numpy as np
    from PIL import Image
    x0, y0, sx, sy = gt
    c0, c1 = int((box[0] - x0) / sx), int(math.ceil((box[2] - x0) / sx))
    r0, r1 = int((y0 - box[3]) / sy), int(math.ceil((y0 - box[1]) / sy))
    c0, r0 = max(c0, 0), max(r0, 0); c1, r1 = min(c1, a.shape[1]), min(r1, a.shape[0])
    sub = a[r0:r1, c0:c1]
    h, w = (sub.shape[0] // step) * step, (sub.shape[1] // step) * step
    sub = sub[:h, :w]
    d = np.where(np.isfinite(sub), sub, 0).reshape(h // step, step, w // step, step).mean(axis=(1, 3)) / 10000.0
    lon0, lon1 = x0 + c0 * sx, x0 + (c0 + w) * sx
    lat1, lat0 = y0 - r0 * sy, y0 - (r0 + h) * sy
    my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    W = d.shape[1]; px = (lon1 - lon0) / W                      # độ/điểm ảnh theo kinh độ
    H = int(round((my(lat1) - my(lat0)) / math.radians(px)))
    ys = my(lat1) - (np.arange(H) + 0.5) * math.radians(px)
    lats = np.degrees(2 * np.arctan(np.exp(ys)) - math.pi / 2)
    rows = np.clip(((lat1 - lats) / (sy * step)).astype(int), 0, d.shape[0] - 1)
    img = Image.fromarray(colorize(d[rows]), 'RGBA')
    q = img.quantize(colors=16, method=Image.Quantize.FASTOCTREE)
    path.parent.mkdir(parents=True, exist_ok=True)
    q.save(path, optimize=True)
    return {'file': 'data/rubber/map/' + path.name, 'bounds': [[round(lat0, 5), round(lon0, 5)], [round(lat1, 5), round(lon1, 5)]],
            'cell_km': step, 'px': [W, H], 'bytes': path.stat().st_size}


def main():
    if hasattr(sys.stdout, "reconfigure"): sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(); ap.add_argument('--fetch', action='store_true'); args = ap.parse_args()
    if args.fetch: fetch()
    miss = [n for n in SOURCES if not (RAW / n).exists()]
    if miss: sys.exit(f'Thiếu {miss} trong {RAW} — chạy lại với --fetch')
    import numpy as np

    a0 = json.loads((RAW / 'ne_10m_admin_0_countries.geojson').read_text(encoding='utf-8'))
    a1 = json.loads((RAW / 'ne_10m_admin_1_states_provinces.geojson').read_text(encoding='utf-8'))

    # --- Admin 0: nền đất; Hoàng Sa tách khỏi Trung Quốc, Trường Sa (PGA) gán Việt Nam ---
    land, vn_islands = [], {'paracel': [], 'spratly': []}
    for f in a0['features']:
        p, pp = f['properties'], polys(f['geometry'])
        code = p['ADM0_A3']
        if code == 'CHN':
            keep = []
            for pl in pp:
                (vn_islands['paracel'] if inside(bbox(pl[:1]), PARACEL) else keep).append(pl)
            pp = keep
        if code == 'PGA':
            vn_islands['spratly'] += pp; continue
        if code not in LAND or not pp: continue
        pp = [pl for pl in pp if touches(bbox(pl[:1]), VIEW)]
        if not pp: continue
        land.append({'code': code, 'name': p['NAME'], 'polys': pp})
    for lf in land:
        if lf['code'] == 'VNM': lf['polys'] += vn_islands['paracel'] + vn_islands['spratly']
    if not vn_islands['paracel'] or not vn_islands['spratly']:
        sys.exit('Không tìm thấy đa giác Hoàng Sa/Trường Sa trong Natural Earth — kiểm lại trước khi dựng')

    # --- Admin 1: tỉnh có thống kê ---
    units = []
    for f in a1['features']:
        p = f['properties']; c = p['adm0_a3']; pp = polys(f['geometry'])
        if c == 'CHN' and p['name'] == 'Paracel Islands': continue          # đã gán Việt Nam ở Admin 0
        if not (c in UNIT_COUNTRIES or (c == 'CHN' and p['name'] in CHN_UNITS)): continue
        iso = p.get('iso_3166_2') or ''
        name = VN_ISO_FIX.get(iso) or (p.get('name_vi') if c == 'VNM' and p.get('name_vi') else p['name'])
        units.append({'id': iso or f"{c}-{p['name']}", 'country': c, 'name': name, 'name_en': p.get('name_en') or p['name'], 'polys': pp,
                      'boundary_version': 'vn-63-pre2025' if c == 'VNM' else 'natural-earth-10m-v5'})
    vn = [u for u in units if u['country'] == 'VNM']
    if len(vn) != 63: sys.exit(f'Việt Nam có {len(vn)} tỉnh ≠ 63')
    vn[[u['id'] for u in vn].index('VN-DN')]['polys'] += vn_islands['paracel']      # Hoàng Sa thuộc Đà Nẵng
    vn[[u['id'] for u in vn].index('VN-34')]['polys'] += vn_islands['spratly']      # Trường Sa thuộc Khánh Hòa

    # --- diện tích nhận diện qua vệ tinh theo tỉnh và theo nước ---
    a, gt = load_raster()
    x0, y0, sx, sy = gt
    lat = y0 - (np.arange(a.shape[0]) + 0.5) * sy
    ha = np.where(np.isfinite(a), a, 0) * 0.01 * np.cos(np.radians(lat))[:, None]
    nodata = ~np.isfinite(a)
    lab = rasterize([(i + 1, u['polys']) for i, u in enumerate(units)], a.shape, gt)
    sums = np.bincount(lab.ravel(), weights=ha.ravel(), minlength=len(units) + 1)
    nd = np.bincount(lab.ravel(), weights=nodata.ravel().astype(float), minlength=len(units) + 1)
    tot = np.bincount(lab.ravel(), minlength=len(units) + 1)
    sat_units = {u['id']: {'ha': round(float(sums[i + 1])), 'nodata_pct': round(float(nd[i + 1] / tot[i + 1] * 100), 1) if tot[i + 1] else None}
                 for i, u in enumerate(units)}
    cfeat = []
    for i, code in enumerate(STAT_COUNTRIES):
        pp = next((lf['polys'] for lf in land if lf['code'] == code), [])
        cfeat.append((i + 1, pp))
    clab = rasterize(cfeat, a.shape, gt)
    csum = np.bincount(clab.ravel(), weights=ha.ravel(), minlength=len(STAT_COUNTRIES) + 1)
    sat_countries = {code: round(float(csum[i + 1])) for i, code in enumerate(STAT_COUNTRIES)}
    print('Diện tích nhận diện (ha):', sat_countries)

    imgs = {'sea': mercator_png(a, gt, SEA_BOX, 2, OUT_PNG / 'sat-sea-2km.png'), 'ic': mercator_png(a, gt, IC_BOX, 1, OUT_PNG / 'sat-ic-1km.png')}
    print('Ảnh:', {k: (v['px'], v['bytes']) for k, v in imgs.items()})

    land_out = [{'code': lf['code'], 'name': lf['name'], 'polys': simp(lf['polys'], 0.012, 0.0004)} for lf in land]
    # đảo nhỏ của Hoàng Sa, Trường Sa giữ lại dù bé
    for lf, src in zip(land_out, land):
        if lf['code'] == 'VNM':
            lf['polys'] += [[[[round(x, 3), round(y, 3)] for x, y in r] for r in pl] for pl in vn_islands['paracel'] + vn_islands['spratly']]
    units_out = []
    for u in units:
        sp = simp(u['polys'], 0.005, 0.00002)
        units_out.append({k: u[k] for k in ('id', 'country', 'name', 'name_en', 'boundary_version')} | {'center': centroid(sp), 'polys': sp})
    meta = {
        'built': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'sat': {'name': 'Ahrends, Harrison et al. — High-resolution (10 m) rubber map for Southeast Asia, circa 2020 (Zenodo 21439869)', 'year': 'khoảng 2020',
                'url': 'https://zenodo.org/records/21439869', 'paper': 'https://www.nature.com/articles/s41586-023-06642-z', 'licence': 'CC BY 4.0',
                'file': 'rubber_SEA_2020_1km.tif', 'sha256': sha(RAW / 'rubber_SEA_2020_1km.tif'),
                'method': 'Số điểm ảnh 10 m phân loại cao su trong ô 1 km × 0,01 ha × cos(vĩ độ); cộng theo ranh giới Natural Earth.',
                'limits': 'Diện tích nhận diện qua vệ tinh, không phải diện tích thống kê. Theo nhóm tác giả: bỏ sót vườn non, vườn bệnh, xen canh và vùng mây che; nhầm lẫn còn lại gồm rừng trồng cây lá rộng ở miền Bắc Việt Nam, cọ dầu ở hải đảo Đông Nam Á, rừng thưa; không có cao su trên bản đồ không có nghĩa là không có cao su.',
                'superseded': {'url': 'https://zenodo.org/records/8425153', 'note': 'Dữ liệu bài Nature 2023 (cao su năm 2021), Zenodo ghi đã được thay bằng 21439869.'}},
        'boundaries': {'name': 'Natural Earth 1:10m Admin 0/1 v5', 'url': 'https://www.naturalearthdata.com/', 'licence': 'Public domain',
                       'files': {n: sha(RAW / n) for n in SOURCES if n.endswith('.geojson')},
                       'fixes': 'Hoàng Sa (Đà Nẵng), Trường Sa (Khánh Hòa) gán Việt Nam; VN-39 Đồng Nai, VN-53 Bắc Kạn, VN-66 Hưng Yên sửa tên theo mã ISO.',
                       'vn_version': '63 tỉnh trước sáp nhập 01/07/2025'},
        'islands': {'paracel': {'name': 'Quần đảo Hoàng Sa (Việt Nam)', 'at': [16.5, 112.0]}, 'spratly': {'name': 'Quần đảo Trường Sa (Việt Nam)', 'at': [9.9, 114.3]}},
        'images': imgs,
    }
    geo = {'meta': meta, 'land': land_out, 'units': units_out, 'sat': {'countries': sat_countries, 'units': sat_units}}
    txt = json.dumps(geo, ensure_ascii=False, separators=(',', ':'))
    OUT_JS.write_text('/* Dựng bởi scripts/build_rubber_map_geo.py — không sửa tay. */\nwindow.RUBBER_MAP_GEO=' + txt + ';\n', encoding='utf-8', newline='\n')
    print(OUT_JS.relative_to(ROOT), len(txt) // 1024, 'KB')


if __name__ == '__main__':
    main()
