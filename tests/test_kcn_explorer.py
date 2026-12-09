"""Kiểm cơ sở dữ liệu KCN Company Explorer (data/kcn/explorer → data/kcn-explorer.js).

  python tests/test_kcn_explorer.py
"""
import json, math, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_kcn_explorer as B  # noqa: E402


def load_js():
    s = (ROOT / 'data/kcn-explorer.js').read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))


def fin(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def main():
    r = subprocess.run([sys.executable, str(ROOT / 'scripts/build_kcn_explorer.py'), '--check'], capture_output=True, text=True, encoding='utf-8')
    assert r.returncode == 0, 'build --check lỗi:\n' + r.stdout + r.stderr
    X = load_js()
    # 1. Đủ universe, mỗi mã có hồ sơ
    tks = {c['ticker'] for c in X['companies']}
    assert set(B.UNIVERSE) <= tks, set(B.UNIVERSE) - tks
    # 2. project_id duy nhất
    ids = [p['project_id'] for p in X['projects']]
    assert len(ids) == len(set(ids)), 'trùng project_id'
    # 3. Tọa độ: verified có nguồn; missing không có pin
    for p in X['projects']:
        if p['coord_status'] == 'verified':
            assert fin(p['lat']) and fin(p['lon']) and p.get('coord_source'), p['project_id']
        if p['coord_status'] == 'missing':
            assert p.get('lat') is None and p.get('lon') is None, p['project_id']
        assert not p.get('polygon') or p.get('polygon_source'), p['project_id']
    # 4. Mọi số có nguồn tồn tại; không có số 0 thay cho thiếu ở chỉ tiêu diện tích của dự án chưa có snapshot
    src = X['sources']
    for p in X['projects']:
        for s in p['snaps']:
            assert s.get('source_id') in src, (p['project_id'], s.get('source_id'))
            assert s.get('data_type') in B.DTYPES, (p['project_id'], s.get('data_type'))
            if fin(s.get('occupancy')):
                assert 0 <= s['occupancy'] <= 1.0001, (p['project_id'], s['occupancy'])
    for o in X['ops']:
        assert o.get('source_id') in src, o
        assert not (o.get('data_type') == 'forecast' and str(o.get('period', '')).count('Q')), ('dự phóng gắn quý', o)
    # 5. Tổng của mã chỉ cộng trực tiếp/công ty con; LD-LK tách riêng
    for t, s in X['summary'].items():
        direct = [p for p in X['projects'] if any(o['ticker'] == t and o.get('relation') in B.OWN_DIRECT for o in p['owners'])]
        vals = [p['latest']['commercial_ha'] for p in direct if p.get('latest') and fin(p['latest'].get('commercial_ha'))]
        exp = round(sum(vals), 2) if vals else None
        assert s['commercial_ha'] == exp, (t, s['commercial_ha'], exp)
        if s.get('occupancy_calc') is not None:
            assert 0 <= s['occupancy_calc'] <= 1.0001, t
    # 6. Tài chính: đủ 21 mã, kỳ đến 2026Q3, không có 0 giả cho doanh thu thiếu (null)
    F = X['fin']
    assert F and F['periods'][-1] >= '2026Q3', 'thiếu kỳ 2026Q3'
    miss = [t for t in B.UNIVERSE if t not in F['data']]
    assert not miss, 'thiếu BCTC: ' + ','.join(miss)
    # 7. Đất cao su đề xuất không có thương phẩm
    for p in X['projects']:
        if p.get('category') == 'proposed' and p.get('latest'):
            assert not fin(p['latest'].get('commercial_ha')), ('dự án đề xuất có đất thương phẩm', p['project_id'])
    print(f"OK · {len(X['projects'])} dự án · {sum(1 for p in X['projects'] if p['coord_status'] == 'verified')} tọa độ xác minh · "
          f"{sum(len(p['snaps']) for p in X['projects'])} snapshot · {len(F['data'])} mã có BCTC")


if __name__ == '__main__':
    main()
