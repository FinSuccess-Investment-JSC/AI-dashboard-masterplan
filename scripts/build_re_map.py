#!/usr/bin/env python3
"""Bản đồ dự án nhà ở của doanh nghiệp niêm yết (Bat-dong-san › Tổng quan ngành › Bản đồ ngành).

  python scripts/build_re_map.py            # dựng data/re-map.js
  python scripts/build_re_map.py --check    # chỉ kiểm

Đầu vào (không sửa tay trong mã giao diện):
  data/realestate/map/du-lieu-ban-do-bds-dan-dung.json  gói dữ liệu khởi tạo 01/12/2026: projects, relations, observations, companies, sources
  data/realestate/map/listing.json                      sàn niêm yết đã tra; rổ FinSuccess
  data/kcn-parks.js                                     danh sách 34 tỉnh hiện hành (tâm, địa giới cũ) dùng chung với bản đồ KCN
Đầu ra:
  data/re-map.js   window.RE_MAP
Ranh giới 34 tỉnh dùng chung data/kcn-parks-geo.js (Natural Earth hợp nhất theo Nghị quyết 202/2025/QH15), nạp khi mở bản đồ.

Quy tắc: giữ nguyên null; khóa đếm = dự án gốc (top_id, đi theo parent); phân khu không tăng bộ đếm; không suy tọa độ.
"""
import datetime as dt, json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/realestate/map/du-lieu-ban-do-bds-dan-dung.json'
LISTING = ROOT / 'data/realestate/map/listing.json'
OUT = ROOT / 'data/re-map.js'
PROV_FIX = {'TP.HCM': 'Thành phố Hồ Chí Minh', 'Hà Nội': 'Thành phố Hà Nội', 'Hải Phòng': 'Thành phố Hải Phòng', 'Đà Nẵng': 'Thành phố Đà Nẵng',
            'Cần Thơ': 'Thành phố Cần Thơ', 'Huế': 'Thành phố Huế'}
GROUPS = {'housing': 'Nhà ở', 'hospitality_mixed': 'Nghỉ dưỡng và hỗn hợp', 'historical': 'Lịch sử', 'review': 'Đang rà soát'}
# Nhóm trạng thái để lọc; nhãn gốc của nguồn giữ nguyên trên thẻ. Thứ tự kiểm tra quan trọng.
STATE_CAT = [('history', 'Lịch sử, thay đổi vốn', r'lịch sử|chuyển nhượng|thay đổi quyền lợi'),
             ('plan', 'Kế hoạch công bố', r'kế hoạch'),
             ('deliver', 'Bàn giao, hoàn thành, cấp sổ', r'bàn giao|hoàn thành|cấp sổ|giấy chứng nhận|vận hành'),
             ('sell', 'Mở bán, doanh số', r'mở bán|doanh thu|doanh số|ra mắt|đưa ra thị trường|tồn kho'),
             ('legal', 'Pháp lý, giấy phép', r'gpmb|pháp lý|chủ trương|quy hoạch|hồ sơ đầu tư|lựa chọn nhà đầu tư|chuẩn bị đầu tư|giấy phép|gpxd|gpbh|thủ tục|đủ điều kiện bán'),
             ('build', 'Đang triển khai, thi công', r'thi công|triển khai|phát triển|cập nhật đầu tư'),
             ('record', 'Có hồ sơ dự án', r'.')]


def slug(s):
    s = unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D'))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', s.replace('thanh pho ', '')).strip('-')


def load_js(path, var):
    t = path.read_text(encoding='utf-8')
    return json.loads(t[t.index('{', t.index(var)):t.rindex('}') + 1])


def build(check_only=False):
    d = json.loads(SRC.read_text(encoding='utf-8'))
    lst = json.loads(LISTING.read_text(encoding='utf-8'))
    K = load_js(ROOT / 'data/kcn-parks.js', 'KCN_PARKS')
    provs = {p['name']: p for p in K['provinces']}
    err = []
    srcs = {s['source_id']: s for s in d['sources']}
    P = {p['id']: p for p in d['projects']}
    if len(P) != len(d['projects']): err.append('project id trùng')
    out = []
    for p in d['projects']:
        o = dict(p)
        prov = PROV_FIX.get(p['province'], p['province']) if p['province'] else None
        if prov and prov not in provs: err.append(f"{p['id']}: tỉnh lạ {p['province']}")
        o['province'] = prov; o['province_src'] = p['province']; o['region'] = provs[prov]['region'] if prov in provs else None
        o['province_slug'] = slug(prov) if prov else None
        if p['parent'] and p['parent'] not in P: err.append(f"{p['id']}: parent không có {p['parent']}")
        top, seen = p, set()
        while top['parent'] and top['parent'] in P and top['id'] not in seen: seen.add(top['id']); top = P[top['parent']]
        o['top_id'] = top['id']
        for s in p['source_ids'] + ([p['area_source_id']] if p['area_source_id'] else []):
            if s not in srcs: err.append(f"{p['id']}: nguồn lạ {s}")
        if p['location_precision'] == 'province_only' and (p['latitude'] is not None or p['longitude'] is not None): err.append(f"{p['id']}: province_only phải để tọa độ null")
        if p['location_precision'] == 'verified_site' and not (p['latitude'] and p['longitude']): err.append(f"{p['id']}: verified_site thiếu tọa độ")
        if p['display_group'] not in GROUPS: err.append(f"{p['id']}: nhóm lạ {p['display_group']}")
        st = (p['state'] or '').lower()
        o['state_cat'] = next(k for k, _, rx in STATE_CAT if re.search(rx, st))
        if p['ticker'] not in lst['exchange']: err.append(f"{p['id']}: mã {p['ticker']} chưa có sàn niêm yết")
        o['links'] = [{'ticker': p['ticker'], 'role': p['role'], 'owner': True}]
        out.append(o)
    O = {o['id']: o for o in out}
    for r in d['relations']:
        if r['project_id'] not in O: err.append(f"quan hệ: dự án lạ {r['project_id']}"); continue
        if r['source_id'] not in srcs: err.append(f"quan hệ {r['project_id']}: nguồn lạ {r['source_id']}")
        o = O[r['project_id']]
        o.setdefault('relations', []).append(r)
        if r['ticker'] not in (l['ticker'] for l in o['links']):
            if r['ticker'] not in lst['exchange']: err.append(f"quan hệ {r['project_id']}: mã {r['ticker']} chưa có sàn")
            o['links'].append({'ticker': r['ticker'], 'role': r['role'], 'owner': False})
    for ob in d['observations']:
        if ob['project_id'] not in O: err.append(f"quan sát: dự án lạ {ob['project_id']}"); continue
        if ob['source_id'] not in srcs: err.append(f"quan sát {ob['project_id']}: nguồn lạ {ob['source_id']}")
        O[ob['project_id']].setdefault('observations', []).append(ob)
    if err:
        print('LỖI:\n  ' + '\n  '.join(err)); sys.exit(1)
    tickers = sorted({l['ticker'] for o in out for l in o['links']}, key=lambda t: (t not in lst['core'], lst['core'].index(t) if t in lst['core'] else 0, t))
    if check_only:
        print(f"OK: {len(out)} hồ sơ, {len(tickers)} mã"); return
    res = {'meta': {'built': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'reviewed_on': d['metadata']['reviewed_on'], 'title': d['metadata']['title'],
                    'note': d['metadata']['note'], 'summary': d['metadata']['summary'], 'geo_v': K['meta'].get('geo_v'), 'listing': {k: lst[k] for k in ('checked', 'source')}},
           'core': lst['core'], 'exchange': lst['exchange'], 'tickers': tickers, 'groups': GROUPS,
           'state_cat': [[k, l] for k, l, _ in STATE_CAT], 'segments': sorted({o['segment'] for o in out}, key=lambda s: s.lower()),
           'provinces': [dict(p, slug=slug(p['name'])) for p in K['provinces']], 'regions': K['regions'],
           'companies': d['companies'], 'sources': srcs, 'projects': out}
    OUT.write_text('/* Dựng bởi scripts/build_re_map.py từ data/realestate/map/ — không sửa tay. */\nwindow.RE_MAP=' +
                   json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {len(out)} hồ sơ, {len(tickers)} mã, {OUT.stat().st_size // 1024} KB")


if __name__ == '__main__':
    build('--check' in sys.argv)
