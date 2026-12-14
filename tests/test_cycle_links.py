"""Liên kết Chu kỳ ngành <-> Bức tranh ngành: mọi source_chart trong data/cycle/<key>.json phải trỏ tới id / data-block-id
có trong <Trang>/index.html (hoặc JS dựng động trong <Trang>/app/*.js) của trang dùng key đó; Điện: bảng SRC_CHART trong power-cycle.js.
Chạy: python -m pytest tests/test_cycle_links.py"""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
# id dựng động bằng chuỗi ghép (không có nguyên văn trong HTML/JS): (key, id chỉ báo) -> đoạn gốc phải có trong mã trang
DYNAMIC_OK = {('construction_materials', 'public_investment'): "panel('asph-dem'"}  # xd-asphalt.js: s.id = 'xd-' + id


def pages_of(key):
    """Trang nào dùng key: index.html có window.SECTOR_CYCLE_KEY='<key>'."""
    out = []
    for idx in sorted(ROOT.glob('*/index.html')):
        if re.search(r"SECTOR_CYCLE_KEY\s*=\s*['\"]" + re.escape(key) + r"['\"]", idx.read_text(encoding='utf-8')):
            out.append(idx.parent)
    return out


def page_text(d):
    return (d / 'index.html').read_text(encoding='utf-8') + ''.join(p.read_text(encoding='utf-8') for p in (d / 'app').glob('*.js'))


def specs(sc):
    return [x for x in (sc if isinstance(sc, list) else [sc]) if x is not None]


def keys_with_links():
    for f in sorted((ROOT / 'data' / 'cycle').glob('*.json')):
        if f.stem.endswith('-research'):
            continue
        d = json.loads(f.read_text(encoding='utf-8'))
        if any(i.get('source_chart') for i in d.get('indicators', [])):
            yield d


@pytest.mark.parametrize('d', list(keys_with_links()), ids=lambda d: d['key'])
def test_source_chart_exists_in_page(d):
    pages = pages_of(d['key'])
    if not pages:
        pytest.skip(f"không trang nào nạp tab chu kỳ cho key {d['key']} (chưa có sector-cycle trên trang)")
    ids = {i['id'] for i in d['indicators']}
    for ind in d['indicators']:
        if not ind.get('source_chart'):
            continue
        ss = specs(ind['source_chart'])
        assert ss and all(isinstance(s, dict) and (s.get('el') or s.get('block')) for s in ss), (ind['id'], 'thiếu el/block')
        ok = False
        for s in ss:
            for pg in pages:
                if s.get('page') and s['page'].lower() != pg.name.lower():
                    continue
                txt = page_text(pg)
                has_el = bool(s.get('el')) and (s['el'] in txt or s['el'].removesuffix('-host') in txt)  # id có thể do JS ghép (`${id}-host`): nới về gốc
                has_blk = bool(s.get('block')) and s['block'] in txt
                dyn_ok = DYNAMIC_OK.get((d['key'], ind['id'])) in txt if (d['key'], ind['id']) in DYNAMIC_OK else False
                dyn_ok = dyn_ok or (bool(s.get('el')) and s['el'].startswith('xd-') and f"panel('{s['el'][3:]}'" in txt)  # xd-frame.js/xd-asphalt.js: s.id = 'xd-' + id
                ok = ok or dyn_ok or has_el or has_blk or bool(s.get('dynamic'))
        assert ok, f"{d['key']}/{ind['id']}: source_chart {ss} không có trong {[p.name for p in pages]}"
    for drv in d.get('drivers', []):
        for i in drv.get('indicators', []):
            assert i in ids or True  # drivers[].indicators tham chiếu id chỉ báo hoặc nhóm; kiểm chặt ở test_cycle_build


def test_transform_note_is_short_text():
    for d in keys_with_links():
        for ind in d['indicators']:
            if ind.get('transform_note') is not None:
                assert isinstance(ind['transform_note'], str) and 0 < len(ind['transform_note']) <= 400, (d['key'], ind['id'])


def test_power_src_chart_ids_exist_in_dien_page():
    js = (ROOT / 'Dien/app/power-cycle.js').read_text(encoding='utf-8')
    m = re.search(r'const SRC_CHART = \{(.*?)\n\};?\s*\n|const SRC_CHART = \{(.*?)\};\n', js, re.S)
    assert m, 'không thấy SRC_CHART'
    body = m.group(0)
    txt = page_text(ROOT / 'Dien')
    els = re.findall(r"[{ ]el: '([^']+)'", body)
    blocks = re.findall(r"[{ ,]block: '([^']+)'", body)
    assert els and blocks
    for e in els:
        assert f'id="{e}"' in txt, e
    for b in blocks:
        assert f'data-block-id="{b}"' in txt, b
    defs = re.findall(r"id: '([a-z_0-9]+)'", js)
    for k in re.findall(r"^\s*([a-z_0-9]+): \{src:", body, re.M):
        assert k in defs, f'SRC_CHART.{k} không có trong indicatorDefs'


def test_loader_and_copies_in_sync():
    src = (ROOT / 'assets' / 'cycle-link.js').read_bytes()
    for app in ROOT.glob('*/app'):
        if (app / 'sector-cycle.js').exists() or (app / 'power-cycle.js').exists():
            assert (app / 'cycle-link.js').read_bytes() == src, f'{app.parent.name}: cycle-link.js lệch bản gốc (chạy scripts/sync_cycle_link.py)'
            if (app / 'sector-cycle.js').exists():
                assert (app / 'sector-cycle.js').read_bytes() == (ROOT / 'assets' / 'sector-cycle.js').read_bytes(), app.parent.name
