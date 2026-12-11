#!/usr/bin/env python3
"""Kiểm thử RS & Flow (CORE): python tests/rs-flow.test.py"""
import importlib.util, sys, tempfile
from pathlib import Path
import numpy as np, pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from rsflow import ranking as RK, benchmark as BM, residual as RE

spec = importlib.util.spec_from_file_location('build_rs_flow', ROOT / 'scripts' / 'build_rs_flow.py')
B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
ok = []
def check(name, cond):
    assert cond, 'FAIL: ' + name
    ok.append(name); print('ok  ', name)

# 1. phần trăm: biên, rank trung bình khi hòa, N<2 -> null
p = RK.pct_of(np.array([10., 20., 20., 30.]))
check('pct hòa dùng rank trung bình', list(p) == [0, 50, 50, 100])
p = RK.pct_of(np.array([5., 1., 3.]))
check('pct biên 0..100 nguyên', list(p) == [100, 0, 50])
check('N<2 -> None', RK.pct_of(np.array([1.0])) is None)
sc = pd.DataFrame({'A': [1., 1.], 'B': [2., 2.], 'C': [3., 3.]}); el = pd.DataFrame(True, index=sc.index, columns=sc.columns)
ps, pg, n, ng = RK.rank_scope(sc, el, [True, False], {'g': ['A', 'B']}, 3)
check('tuần chưa hoàn tất -> pct null', ps.iloc[1].isna().all() and ps.iloc[0].notna().all())
check('nhóm N<3 -> pct_group null', pg.isna().all().all())
check('N đếm cả tuần chưa hoàn tất', list(n) == [3, 3])

# 2. cap_weights
w = BM.cap_weights(np.array([100., 10, 10, 10, 10, 10, 10]), np.array([True] * 7), 0.2)
check('trần 20% và tổng 1', abs(w.sum() - 1) < 1e-9 and w.max() <= 0.2 + 1e-9)

# 3. LOO loại mã đó (đổi lợi suất mã A không đổi LOO của A)
rng = np.random.default_rng(1)
T, tk = 40, list('ABCDE')
R = pd.DataFrame(rng.normal(0, .01, (T, 5)), columns=tk, index=pd.date_range('2020-01-01', periods=T, freq='B'))
wk = np.arange(T) // 5; nw = wk.max() + 1; last = np.array([np.where(wk == k)[0].max() for k in range(nw)])
mc = pd.DataFrame(1e12, index=range(nw), columns=tk); el = pd.DataFrame(True, index=range(nw), columns=tk)
args = dict(mcap_prev=mc, elig_prev=el, wk=wk, last_pos=last, in_index={t: True for t in tk}, fgroup_members={'g': tk}, fgroup_of={t: 'g' for t in tk}, cap=0.5)
r1 = BM.build(R, **args)['ret']
R2 = R.copy(); R2['A'] += 0.05
r2 = BM.build(R2, **args)['ret']
check('LOO(A) không phụ thuộc A', np.allclose(r1['loo:A'], r2['loo:A']) and not np.allclose(r1['loo:B'], r2['loo:B']))
check('LOO(A) = trung bình các mã còn lại', np.allclose(r1['loo:A'], R[list('BCDE')].mean(axis=1)))
R3 = R.copy(); R3.iloc[3, 1] = np.nan
r3 = BM.build(R3, **args)['ret']
check('mã thiếu lợi suất: chuẩn hóa lại trọng số, không coi là 0', np.isclose(r3['sector'].iloc[3], R3.iloc[3].mean()))

# 4. phần dư out-of-sample: đổi dữ liệu tương lai không đổi ε quá khứ; NaN y -> ε NaN
n_ = 400; rm = rng.normal(0, .01, n_); loo = rm + rng.normal(0, .005, n_); y = 0.5 * rm + 0.3 * loo + rng.normal(0, .01, n_)
y[100] = np.nan
e1, s1 = RE.daily_resid(y[:, None], rm, loo[:, None], 252, 150)
y2 = y.copy(); y2[300:] += 0.5
e2, s2 = RE.daily_resid(y2[:, None], rm, loo[:, None], 252, 150)
m = ~np.isnan(e1[:300, 0])
check('ε quá khứ không đổi khi tương lai đổi', np.allclose(e1[:300, 0][m], e2[:300, 0][m]) and np.allclose(s1[:300, 0][m], s2[:300, 0][m], equal_nan=True))
check('ε null khi y thiếu và khi chưa đủ 150 quan sát', np.isnan(e1[100, 0]) and np.isnan(e1[:150, 0]).all())

# 5. build thật: không look-ahead, null, độ dài mảng
full = B.build('power', None, True, tempfile.mkdtemp())
asof = '2025-09-19'
cut = B.build('power', asof, True, tempfile.mkdtemp())
nwf, nwc = len(full['weeks']), len(cut['weeks'])
wid = [w['id'] for w in full['weeks']]
m = wid.index(cut['weeks'][-1]['id'])           # tuần chứa asof (chưa hoàn tất ở bản cắt) -> so các tuần < m
check('bản cắt: tuần cuối chưa hoàn tất', not cut['weeks'][-1]['complete'] and m == nwc - 1)
bad = []
def walk(a, b, path):
    if isinstance(a, dict):
        for k in a:
            if k in ('weeks', 'generated', 'as_of', 'quality', 'events', 'group_fallback'):
                continue
            walk(a[k], b[k], path + '/' + k)
    elif isinstance(a, list) and len(a) == nwf:
        assert len(b) == nwc, path
        for i in range(m):
            x, y_ = a[i], b[i]
            if (x is None) != (y_ is None) or (x is not None and not isinstance(x, str) and abs(x - y_) > 1.5e-3):
                bad.append((path, i, x, y_)); break
            if isinstance(x, str) and x != y_:
                bad.append((path, i, x, y_)); break
walk(full, cut, '')
check(f'không look-ahead: {asof} (mọi mảng tuần < tuần {wid[m]} khớp bản đầy đủ) {bad[:2]}', not bad)

tk = [t['t'] for t in full['tickers']]
lens = [len(full['px'][t]) for t in tk] + [len(full['rank']['n']), len(full['index']['sector'])] + [len(full['rank']['resid']['VN100']['pct'][t]) for t in tk]
check('độ dài mảng khớp số tuần', set(lens) == {nwf})
check('tuần chưa hoàn tất: pct null', all(full['rank']['resid']['VN100']['pct'][t][-1] is None and full['rank']['rs_sector']['pct'][t][-1] is None
                                          for t in tk) and not full['weeks'][-1]['complete'])
pctv = [v for t in tk for v in full['rank']['resid']['VN100']['pct'][t] if v is not None]
check('pct nguyên trong 0..100', pctv and all(isinstance(v, int) and 0 <= v <= 100 for v in pctv))
# thiếu dữ liệu -> null, không 0: mã chưa niêm yết (TTA đầu kỳ) có px/score/pct null, không đủ điều kiện
tta = tk.index('TTA') if 'TTA' in tk else None
check('trước khi có giá: px null, không đủ điều kiện, pct null',
      full['px']['TTA'][0] is None and full['eligible']['TTA'][0] == 0 and full['rank']['resid']['VN100']['pct']['TTA'][0] is None)
check('không có số 0 giả trong px', all(v is None or v > 0 for t in tk for v in full['px'][t]))
check('không đủ điều kiện thì không có pct', all(full['rank']['rs_sector']['pct'][t][i] is None
      for t in tk for i in range(nwf) if not full['eligible'][t][i]))
print(f'\n{len(ok)} kiểm thử đạt')
