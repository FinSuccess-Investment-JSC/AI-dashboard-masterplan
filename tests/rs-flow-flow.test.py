"""Test module FLOW của RS & Flow: python tests/rs-flow-flow.test.py (dữ liệu giả chỉ dùng trong test)."""
import sys
from pathlib import Path
import numpy as np
import pandas as pd
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from rsflow import data, flow, pressure, states, quality  # noqa

CFG = data.load_config('power')


def mk_daily(n, cols=('X',), **kw):
    idx = pd.bdate_range('2024-01-01', periods=n)
    d = {}
    for f in ['open', 'high', 'low', 'close', 'adClose', 'nmVolume', 'nmValue', 'ptValue', 'mcap', 'fbuy', 'fsell', 'fnet']:
        d[f] = pd.DataFrame(np.nan, index=idx, columns=list(cols))
    for k, v in kw.items():
        d[k][:] = v
    return d


def test_clv():
    d = mk_daily(5, high=10, low=8, close=10, open=9, adClose=10, nmVolume=1000, nmValue=1e9)
    d['close'].iloc[1, 0] = 9          # giữa biên độ => CLV 0 thật (khác loại trừ)
    d['close'].iloc[2, 0] = 8
    d['nmVolume'].iloc[3, 0] = 0       # không giao dịch => loại
    d['nmValue'].iloc[3, 0] = 0
    c = pressure.compute_clv(d)['X']
    assert c.iloc[0] == 1 and c.iloc[1] == 0 and c.iloc[2] == -1 and np.isnan(c.iloc[3])
    # H==L
    d = mk_daily(4, high=10, low=10, close=10, open=10, adClose=10, nmVolume=1000, nmValue=1e9)
    for i, p in enumerate([10, 11, 10.5, 10.5]):
        for f in ['high', 'low', 'close', 'adClose']:
            d[f].iloc[i, 0] = p
    c = pressure.compute_clv(d)['X']
    assert np.isnan(c.iloc[0]) and c.iloc[1] == 1 and c.iloc[2] == -1 and np.isnan(c.iloc[3])
    # bar lỗi: high<low, close ngoài biên >0,5%, value<=0 có volume
    d = mk_daily(4, high=10, low=8, close=9, open=9, adClose=9, nmVolume=1000, nmValue=1e9)
    d['high'].iloc[0, 0], d['low'].iloc[0, 0] = 8, 10
    d['close'].iloc[1, 0] = 11
    d['nmValue'].iloc[2, 0] = 0
    c = pressure.compute_clv(d)['X']
    assert c.iloc[:3].isna().all() and c.iloc[3] == 0


def test_cmf_validity():
    n = 30
    d = mk_daily(n, high=10, low=8, close=10, open=9, adClose=10, nmVolume=1000, nmValue=1e9)
    last = [d['close'].index[-1]]
    r = pressure.compute_pressure(d, last, CFG)
    assert abs(r['cmf20'].iloc[0, 0] - 1) < 1e-12
    d['nmVolume'].iloc[-20:-7, 0] = 0   # 13/20 phiên không GD => hợp lệ 7/20 < 60%
    r = pressure.compute_pressure(d, last, CFG)
    assert np.isnan(r['cmf20'].iloc[0, 0]) and not np.isnan(r['cmf10'].iloc[0, 0])
    assert np.isnan(r['cmf60'].iloc[0, 0])           # chưa đủ 60 phiên
    assert np.isnan(r['fnet20'].iloc[0, 0])           # không có dữ liệu ngoại
    d = mk_daily(30, high=10, low=8, close=10, open=9, adClose=10, nmVolume=1000, nmValue=1e9, fnet=1e8)
    r = pressure.compute_pressure(d, [d['close'].index[-1]], CFG)
    assert abs(r['fnet20'].iloc[0, 0] - 0.1) < 1e-12


def toy_flow(vals, ncomp=None):
    n = len(vals)
    wv = pd.DataFrame({'A': vals, 'B': [100.0] * n}, index=range(n))
    comp = pd.Series([True] * n)
    if ncomp is not None:
        comp.iloc[ncomp:] = False
    return wv, pd.Series([5] * n), pd.DataFrame(1e4, index=range(n), columns=['A', 'B']), comp


def test_flow():
    vals = [100.0] * 30 + [300.0]
    wv, s, m, c = toy_flow(vals)
    r1 = flow.compute_flow(wv, s, m, c, CFG)
    b1 = r1['rts'].iloc[-1, 0] * 1  # share/median
    wv2 = wv.copy(); wv2.iloc[-1, 0] = 900.0
    r2 = flow.compute_flow(wv2, s, m, c, CFG)
    # median nền (share/rts) không phụ thuộc giá trị tuần hiện tại
    base1 = r1['share'].iloc[-1, 0] / r1['rts'].iloc[-1, 0]
    base2 = r2['share'].iloc[-1, 0] / r2['rts'].iloc[-1, 0]
    assert abs(base1 - base2) < 1e-12 and abs(base1 - 0.5) < 1e-12
    assert np.isnan(r1['rts'].iloc[5, 0])   # <13 quan sát
    assert abs(r1['rts'].iloc[20, 0] - 1) < 1e-9
    # turn: 300/5/1e4
    assert abs(r1['turn'].iloc[-1, 0] - 300 / 5 / 1e4) < 1e-12
    # không look-ahead
    k = 24
    rt = flow.compute_flow(wv.iloc[:k + 1], s.iloc[:k + 1], m.iloc[:k + 1], c.iloc[:k + 1], CFG)
    for key in r1:
        a, b = r1[key].iloc[:k + 1], rt[key]
        assert np.allclose(a.to_numpy(float), b.to_numpy(float), equal_nan=True), key
    # tuần dở dang không đóng góp median
    wv3, s3, m3, c3 = toy_flow([100.0] * 29 + [1e6, 100.0], ncomp=30)
    r3 = flow.compute_flow(wv3, s3, m3, c3, CFG)
    assert abs(r3['share'].iloc[-1, 0] / r3['rts'].iloc[-1, 0] - 0.5) < 1e-12
    # EMA reset sau >=2 NaN
    wv4, s4, m4, c4 = toy_flow([100.0] * 20)
    wv4.iloc[10:12, 0] = np.nan
    r4 = flow.compute_flow(wv4, s4, m4, c4, CFG)
    assert np.isnan(r4['rts_ema3'].iloc[10, 0]) and np.isnan(r4['rts_ema3'].iloc[11, 0])
    wv5 = wv4.copy(); wv5.iloc[10:11, 0] = np.nan; wv5.iloc[11, 0] = 100
    # 0 hợp lệ khi niêm yết nhưng không giao dịch
    wv6, s6, m6, c6 = toy_flow([100.0] * 20 + [0.0])
    r6 = flow.compute_flow(wv6, s6, m6, c6, CFG)
    assert r6['rts'].iloc[-1, 0] == 0


def test_states():
    n = 20
    idx = range(n)
    comp = pd.Series([True] * n)
    # A: RS tăng, pct tăng, RTS>1 tăng, cmf>0
    rs = pd.DataFrame({'X': np.linspace(100, 130, n)}, index=idx)
    pct = pd.DataFrame({'X': np.linspace(20, 80, n)}, index=idx)
    rt = pd.DataFrame({'X': np.linspace(1.1, 1.5, n)}, index=idx)
    cm = pd.DataFrame({'X': np.linspace(0.05, 0.2, n)}, index=idx)
    s = states.compute_states(rs, pct, rt, cm, comp)['X']
    assert s.iloc[-1] == 'A' and s.iloc[0] is None and s.iloc[12] is None
    # xác nhận 2 tuần: chỉ tuần cuối thỏa => None
    rs2 = rs.copy(); rs2.iloc[:-1] = 100.0 * np.ones((n - 1, 1)); rs2.iloc[-1] = 130
    s2 = states.compute_states(rs2, pct, rt, cm, comp)['X']
    assert s2.iloc[-1] != 'A'
    # tuần dở dang => None
    comp2 = comp.copy(); comp2.iloc[-1] = False
    s3 = states.compute_states(rs, pct, rt, cm, comp2)['X']
    assert s3.iloc[-1] is None and s3.iloc[-2] == 'A'
    # D: RS giảm, RTS>1, cmf<0 ; ưu tiên D > C khi cùng đúng? (C cần RS4>0 nên không giao nhau) -> D thuần
    rsd = pd.DataFrame({'X': np.linspace(130, 100, n)}, index=idx)
    cmd = pd.DataFrame({'X': np.linspace(-0.05, -0.2, n)}, index=idx)
    sd = states.compute_states(rsd, pct, rt, cmd, comp)['X']
    assert sd.iloc[-1] == 'D'
    # C: RS 4w, 13w > 0, rts <1 giảm
    rtc = pd.DataFrame({'X': np.linspace(0.9, 0.5, n)}, index=idx)
    sc = states.compute_states(rs, pct, rtc, cm, comp)['X']
    assert sc.iloc[-1] == 'C'
    # ưu tiên C > A khi cả hai đúng: A (rt>1 tăng) và C (cmf<0 & dcmf<0) cùng thỏa
    cmx = pd.DataFrame({'X': np.linspace(0.0, -0.3, n)}, index=idx)
    sx = states.compute_states(rs, pct, rt, cmx, comp)['X']
    assert sx.iloc[-1] == 'C'
    # thiếu đầu vào => None
    pct2 = pct.copy(); pct2.iloc[-1] = np.nan
    assert states.compute_states(rs, pct2, rt, cm, comp)['X'].iloc[-1] is None


def test_quality():
    d = mk_daily(300, cols=('G', 'T', 'N'), high=10, low=8, close=9, open=9, adClose=9, nmVolume=1000, nmValue=1e9)
    d['close']['G'] = 9 + np.arange(300) % 2     # không đứng giá
    d['close']['T'] = 9                          # đứng giá hoàn toàn => stale
    d['nmValue']['T'] = 1e9
    d['nmVolume'].iloc[:-30, 1] = 0            # chỉ 30/60 phiên có GD? -> 60 cuối: 30 GD
    d['nmValue']['N'] = np.nan; d['nmVolume']['N'] = np.nan
    q = quality.compute_quality(d, CFG)
    assert q['G']['flags'] == [] and q['G']['adtv60'] == 1e9 and q['G']['sessions'] == 300
    assert 'thin_trading' in q['T']['flags'] and 'stale_price' in q['T']['flags']
    assert 'short_history' in q['T']['flags']
    assert q['N']['sessions'] == 0 and q['N']['adtv20'] is None
    s = quality.liquidity_sensitivity(d, CFG, [1e8, 2e9])
    assert s[1e8] == 1 and s[2e9] == 0


def real_check():
    cfg = CFG
    uni = data.load_universe(cfg)
    tickers = list(uni['t'])
    daily = data.load_daily(tickers, cfg['start_date'])
    if daily['close'].dropna(how='all').empty:
        print('Không có cache dữ liệu thật, bỏ qua'); return
    cal = daily['close'].index
    wk = data.iso_weeks(cal)
    lasts = [pd.Timestamp(x) for x in wk['last']]
    key = pd.Series(cal, index=cal).groupby(cal.isocalendar().year.astype(str).values + '-' + cal.isocalendar().week.astype(str).values)
    wid = pd.Series([f"{y}-W{w:02d}" for y, w in zip(cal.isocalendar().year, cal.isocalendar().week)], index=cal)
    traded = daily['nmVolume'].fillna(0) > 0
    listed = daily['close'].notna().cummax() | daily['nmValue'].notna().cummax()
    val = daily['nmValue'].where(listed)
    wval = val.groupby(wid.values).sum(min_count=1).reindex(wk['id'])
    sess = wk['sessions']
    mcap_last = daily['mcap'].ffill(limit=5).loc[lasts]
    mcap_prev = mcap_last.shift(1); mcap_prev.index = wval.index
    wval.index = range(len(wk)); mcap_prev.index = range(len(wk))
    comp = wk['complete']
    f = flow.compute_flow(wval, sess, mcap_prev, comp, cfg)
    p = pressure.compute_pressure(daily, lasts, cfg)
    q = quality.compute_quality(daily, cfg)
    pd.set_option('display.width', 200)
    i = len(wk) - 1
    print('Tuần cuối', wk['id'].iloc[i], 'complete=', bool(comp.iloc[i]))
    tab = pd.DataFrame({'cmf20': p['cmf20'].iloc[i], 'cmf10': p['cmf10'].iloc[i], 'fnet20': p['fnet20'].iloc[i],
                        'rts_ema3': f['rts_ema3'].iloc[i], 'rts': f['rts'].iloc[i], 'rturn_ema3': f['rturn_ema3'].iloc[i]}).round(3)
    tab['flags'] = [','.join(q[t]['flags']) for t in tab.index]
    tab['adtv60_ty'] = [None if q[t]['adtv60'] is None else round(q[t]['adtv60'] / 1e9, 2) for t in tab.index]
    print(tab.to_string())
    for k in ['cmf10', 'cmf20', 'cmf60', 'fnet20']:
        a = p[k].to_numpy(float); a = a[~np.isnan(a)]
        print(k, 'n', len(a), 'min', a.min().round(3), 'max', a.max().round(3))
        if k.startswith('cmf'):
            assert a.min() >= -1 and a.max() <= 1
    r = f['rts_ema3'].iloc[-60:].to_numpy(float); r = r[~np.isnan(r)]
    print('rts_ema3 60 tuần: median', np.median(r).round(3), 'p5', np.percentile(r, 5).round(2), 'p95', np.percentile(r, 95).round(2))
    print('Σ share tuần cuối (hoàn tất):', f['share'].iloc[-2].sum().round(4))
    print('Độ nhạy ngưỡng thanh khoản:', quality.liquidity_sensitivity(daily, cfg))


if __name__ == '__main__':
    for name, fn in list(globals().items()):
        if name.startswith('test_'):
            fn(); print('OK', name)
    real_check()
    print('PASS')
