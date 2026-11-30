#!/usr/bin/env python3
"""Dựng Ca-tra/app/world-base.js (window.WORLD_BASE): nền bản đồ thế giới cho Bản đồ xuất khẩu cá tra (Bức tranh ngành › Thị trường xuất khẩu).

Nguồn: Natural Earth 1:110m Admin 0 (public domain) qua gói npm world-atlas@2.0.2 (TopoJSON countries-110m.json).
- Bỏ Nam Cực (010). Tỷ lệ 1:110m không có quần đảo Hoàng Sa, Trường Sa nên không gán sai chủ quyền.
- Bản đồ đặt Việt Nam gần giữa: đa giác có kinh độ trung bình < -25° (châu Mỹ, Greenland, phần Chukotka) được dời +360°
  để luồng xuất khẩu sang châu Mỹ đi qua Thái Bình Dương, không vắt ngang châu Âu, châu Phi.
- Làm tròn tọa độ 0,01°. Mã nước: ISO 3166-1 số (id gốc) + alpha-3 cho các nước có trong ALPHA3.

    python scripts/build_world_basemap.py            # tải TopoJSON qua curl
    python scripts/build_world_basemap.py file.json  # dùng file đã tải
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json'
OUT = ROOT / 'Ca-tra/app/world-base.js'
SHIFT = -25.0
# ISO số → alpha-3 (thị trường thủy sản thường gặp; nước khác giữ mã số).
ALPHA3 = {'840': 'USA', '124': 'CAN', '484': 'MEX', '076': 'BRA', '170': 'COL', '152': 'CHL', '604': 'PER', '218': 'ECU', '032': 'ARG',
          '826': 'GBR', '528': 'NLD', '276': 'DEU', '724': 'ESP', '056': 'BEL', '250': 'FRA', '380': 'ITA', '616': 'POL', '620': 'PRT',
          '208': 'DNK', '040': 'AUT', '191': 'HRV', '348': 'HUN', '440': 'LTU', '705': 'SVN', '203': 'CZE', '703': 'SVK', '752': 'SWE', '578': 'NOR', '643': 'RUS', '804': 'UKR', '792': 'TUR', '300': 'GRC', '642': 'ROU',
          '156': 'CHN', '344': 'HKG', '392': 'JPN', '410': 'KOR', '158': 'TWN', '764': 'THA', '458': 'MYS', '702': 'SGP', '608': 'PHL',
          '360': 'IDN', '356': 'IND', '116': 'KHM', '418': 'LAO', '104': 'MMR', '704': 'VNM', '050': 'BGD', '144': 'LKA', '586': 'PAK',
          '682': 'SAU', '784': 'ARE', '368': 'IRQ', '376': 'ISR', '634': 'QAT', '414': 'KWT', '512': 'OMN', '400': 'JOR', '364': 'IRN',
          '818': 'EGY', '710': 'ZAF', '504': 'MAR', '214': 'DOM', '188': 'CRI', '566': 'NGA', '036': 'AUS', '554': 'NZL'}


def main(src=None):
    raw = Path(src).read_bytes() if src else subprocess.run(['curl', '-sfL', '-m', '120', URL], check=True, capture_output=True).stdout
    d = json.loads(raw)
    sx, sy = d['transform']['scale']; tx, ty = d['transform']['translate']
    arcs = []
    for a in d['arcs']:
        x = y = 0; pts = []
        for dx, dy in a:
            x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring(ids):
        out = []
        for i in ids:
            seg = arcs[i] if i >= 0 else arcs[~i][::-1]
            out.extend(seg[1:] if out else seg)
        return out

    feats = []
    for g in d['objects']['countries']['geometries']:
        cid = str(g.get('id', '')).zfill(3)
        if cid == '010' or g['type'] not in ('Polygon', 'MultiPolygon'):
            continue
        polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']
        out = []
        for p in polys:
            rings = [ring(r) for r in p]
            mean = sum(x for x, _ in rings[0]) / len(rings[0])
            dx = 360 if mean < SHIFT else 0
            out.append([[[round(x + dx, 2), round(y, 2)] for x, y in r] for r in rings])
        feats.append({'id': ALPHA3.get(cid, cid), 'n': g.get('properties', {}).get('name', ''), 'p': out})
    js = ('/* Dựng bởi scripts/build_world_basemap.py — không sửa tay. Natural Earth 1:110m (public domain) qua world-atlas@2.0.2; '
          'châu Mỹ dời +360° kinh độ. */\nwindow.WORLD_BASE=' + json.dumps({'source': URL, 'shift': SHIFT, 'features': feats},
                                                                           ensure_ascii=False, separators=(',', ':')) + ';\n')
    OUT.write_text(js, encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), len(feats), 'nước', len(js) // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
