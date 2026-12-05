#!/usr/bin/env python3
"""Tính TRƯỚC trọng số diện tích giao nhau giữa polygon lưu vực hồ và ô lưới IMERG 0,1° (một lần, dùng lại mọi lần cập nhật).

    python scripts/hydro_rain_weights.py [--basins data/hydro/rainfall/basins.geojson] [--out data/hydro/rainfall/weights.json]

Lưới con cắt khỏi IMERG: kinh độ 97,05…109,95 (chỉ số 2770–2899), vĩ độ 8,05…27,05 (chỉ số 980–1170); tâm ô = 97,05 + 0,1·i, 8,05 + 0,1·j.
Trọng số = diện tích giao nhau thực (km², chiếu EPSG:6933 diện tích bằng nhau) giữa ô và polygon.
Basin Rainfall = Σ(mưa ô × diện tích giao) / Σ(diện tích giao). Chạy bằng venv có shapely, pyproj.
"""
import argparse
import json
import sys
from pathlib import Path

from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import box, shape
from shapely.ops import transform

ROOT = Path(__file__).resolve().parents[1]
GRID = {'lon0': 97.05, 'lat0': 8.05, 'step': 0.1, 'nlon': 130, 'nlat': 191, 'ilon0': 2770, 'ilat0': 980}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--basins', default=str(ROOT / 'data/hydro/rainfall/basins.geojson'))
    ap.add_argument('--out', default=str(ROOT / 'data/hydro/rainfall/weights.json'))
    a = ap.parse_args()
    to_m = Transformer.from_crs(4326, 6933, always_xy=True).transform
    cells, ids = [], []
    for i in range(GRID['nlon']):
        for j in range(GRID['nlat']):
            lo, la = GRID['lon0'] + i * GRID['step'], GRID['lat0'] + j * GRID['step']
            cells.append(transform(to_m, box(lo - .05, la - .05, lo + .05, la + .05))); ids.append((i, j))
    tree = STRtree(cells)
    out = {'schema': 1, 'grid': GRID, 'method': 'diện tích giao nhau ô IMERG 0,1° × polygon lưu vực, EPSG:6933', 'basins': {}}
    feats = json.loads(Path(a.basins).read_text(encoding='utf-8'))['features']
    inc = Path(a.basins).with_name('basins-incremental.geojson')     # lưu vực gia nhập giữa các hồ bậc thang (khóa 'hồ|incremental')
    if inc.exists():
        feats += json.loads(inc.read_text(encoding='utf-8'))['features']
    for f in feats:
        p = f['properties']; poly = transform(to_m, shape(f['geometry']))
        key = p['reservoir'] if p['basin_type'] == 'upstream_total' else f"{p['reservoir']}|{p['basin_type']}"
        w = []
        for k in tree.query(poly):
            ar = cells[k].intersection(poly).area / 1e6
            if ar > 1e-6:
                w.append([ids[k][0], ids[k][1], round(ar, 3)])
        tot = sum(x[2] for x in w)
        out['basins'][key] = {'basin_id': p['basin_id'], 'basin_type': p['basin_type'], 'area_km2': round(poly.area / 1e6, 1), 'weighted_area_km2': round(tot, 1), 'n_cells': len(w), 'cells': w}
        print(f"{key}: {len(w)} ô, giao {tot:,.0f} km² / polygon {poly.area / 1e6:,.0f} km²")
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
