#!/usr/bin/env python3
"""Lớp hạ tầng cho Bản đồ dự án nhà ở (Bat-dong-san › Bản đồ), 02/12/2026.

  python scripts/build_re_infra.py   # ghép 3 nguồn đã dựng sẵn thành data/re-infra-geo.js (không gọi mạng)

Nguồn (đều từ OpenStreetMap, © OpenStreetMap contributors, ODbL, trích qua Overpass API):
  - Cao tốc + sân bay: data/kcn-infra-geo.js (scripts/build_kcn_infra.py, dùng chung với bản đồ KCN).
  - Vành đai Hà Nội, TP.HCM: data/realestate/map/infra-ring.json (scripts/fetch_re_infra_ring.py).
  - Metro Hà Nội, TP.HCM: data/realestate/map/infra-metro.json (scripts/fetch_re_infra_metro.py).
Làm mới: chạy lại 3 script trên rồi chạy script này. Trạng thái là nhãn OSM tại ngày trích.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KCN = ROOT / 'data/kcn-infra-geo.js'
RING = ROOT / 'data/realestate/map/infra-ring.json'
METRO = ROOT / 'data/realestate/map/infra-metro.json'
OUT = ROOT / 'data/re-infra-geo.js'


def load_js(p, var):
    s = p.read_text(encoding='utf-8')
    i = s.index('window.' + var + '=') + len('window.' + var + '=')
    return json.loads(s[i:].strip().rstrip(';'))


def items(rows, namef):
    out, seen = [], set()
    for r in rows:
        p = [[round(a, 5), round(b, 5)] for a, b in r['pts']]
        if len(p) < 2: continue
        key = (tuple(p[0]), tuple(p[-1]), len(p))
        if key in seen: continue
        seen.add(key); out.append({'n': namef(r), 'p': p})
    return out


def keep(rows):  # bản đồ nhà ở: vành đai 1–4 của hai đô thị; Vành đai 5 vùng Thủ đô chỉ có một đoạn trong khung, bỏ
    return [r for r in rows if (r.get('ring') or '') != 'Vành đai 5']


def ring_name(r):  # tên vành đai đã chuẩn hóa + thành phố
    return ' · '.join(x for x in (r.get('ring') or r.get('name') or '', r.get('city') or '') if x)


def metro_name(r):
    n, c = r.get('name') or '', r.get('city') or ''
    same = c in n or (c == 'TP.HCM' and 'Hồ Chí Minh' in n)
    return n + (' · ' + c if c and not same else '')


def main():
    k = load_js(KCN, 'KCN_INFRA')
    ring = json.loads(RING.read_text(encoding='utf-8'))
    metro = json.loads(METRO.read_text(encoding='utf-8'))
    lines = {
        'mw_open': [{'n': '', 'p': p} for p in k['lines']['mw_open']],
        'mw_build': [{'n': '', 'p': p} for p in k['lines']['mw_build']],
        'ring_open': items(keep(ring['open']), ring_name), 'ring_build': items(keep(ring['build']), ring_name),
        'metro_open': items(metro['open'], metro_name), 'metro_build': items(metro['build'], metro_name),
    }
    airports = k['airports']
    fetched = min(x for x in (k['meta']['fetched'], ring['fetched'], metro['fetched']) if x)
    res = {'meta': {'source': '© OpenStreetMap contributors (ODbL), trích qua Overpass API',
                    'fetched': fetched,
                    'note': 'Trạng thái theo nhãn OSM tại ngày trích (đang khai thác / đang xây dựng); đường đã giản lược. Cao tốc, sân bay dùng chung lớp hạ tầng bản đồ KCN; vành đai, metro trong khung Hà Nội và TP.HCM.',
                    'counts': {**{key: len(v) for key, v in lines.items()}, 'airports': len(airports)}},
           'lines': lines, 'airports': airports}
    OUT.write_text('/* Dựng bởi scripts/build_re_infra.py từ OpenStreetMap — không sửa tay. */\nwindow.RE_INFRA=' +
                   json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), f'{OUT.stat().st_size / 1024:.0f} KB', res['meta']['counts'])


if __name__ == '__main__':
    main()
