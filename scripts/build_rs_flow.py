#!/usr/bin/env python3
"""RS & Flow engine (tab 05 Sức mạnh giá & Dòng tiền). Dùng: python scripts/build_rs_flow.py --sector power [--no-fetch] [--asof YYYY-MM-DD] [--out DIR]
PIT: mọi giá trị tại tuần t chỉ dùng dữ liệu đến hết tuần t. Thiếu dữ liệu = null (không phải 0). Phương pháp: data/rs-flow/METHODOLOGY.md"""
from __future__ import annotations
import argparse, datetime as dt, json, sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from rsflow import data as D, weekly as W, liquidity as LQ, benchmark as BM, relstrength as RS, residual as RE, ranking as RK
try:
    from rsflow import flow as FL, pressure as PR, states as ST, quality as QL
except ImportError:                                   # module FLOW chưa có -> phát null
    FL = PR = ST = QL = None

# Màu cố định theo mã (cùng nhóm cùng họ màu)
COLORS = {'VSH': '#1f77b4', 'CHP': '#4a9fd8', 'SBA': '#0b5394', 'TMP': '#6fb7e9', 'SHP': '#274e8c',
          'PPC': '#6b4423', 'QTP': '#a0662b', 'HND': '#c8924f', 'DTK': '#8a5a2b',
          'NT2': '#c0392b', 'BTP': '#e57368', 'POW': '#8e1b1b', 'PGV': '#e08a3c',
          'GEG': '#2e8b57', 'TTA': '#6cc08b',
          'REE': '#7d3c98', 'HDG': '#b07cc6', 'PC1': '#4b2a63', 'TV2': '#5f6a72', 'GEX': '#98a3ab',
          'SJD': '#17a2b8', 'DRL': '#3949ab', 'GHC': '#5b8fb9'}
# Màu cho mã không có trong COLORS (ngành khác): 24 màu phân biệt, cố định theo thứ tự mã trong rổ.
PALETTE = ['#1f77b4', '#d62728', '#2ca02c', '#ff7f0e', '#9467bd', '#8c564b', '#e377c2', '#17becf', '#bcbd22', '#7f7f7f',
           '#393b79', '#ad494a', '#637939', '#e6550d', '#6b6ecf', '#843c39', '#d6616b', '#3182bd', '#8ca252', '#636363',
           '#9c9ede', '#e7969c', '#31a354', '#fd8d3c']

LIMITS = [
    'Áp lực mua/bán dùng CMF (vị trí đóng cửa trong biên độ × GTGD) từ OHLCV, là xấp xỉ, không phải mua/bán chủ động thật.',
    'Vòng quay tính theo vốn hóa toàn bộ: dữ liệu free-float theo thời điểm không có (chỉ ảnh chụp hiện tại).',
    'Rổ là danh sách mã hiện tại: thiên lệch sống sót; không có dữ liệu thành phần ngành theo thời điểm.',
    'Nhóm nhỏ (3-5 mã): phần trăm trong nhóm có độ nhiễu lớn; N<3 không xếp hạng, N<5 chỉ mang tính tham khảo.',
    'Giá điều chỉnh (adClose) do VNDirect điều chỉnh; benchmark VN100/VNINDEX là chỉ số giá (không tính cổ tức). Ngày không giao dịch không điền giá: lợi suất để trống.',
    'Lịch sử niêm yết/tạm ngừng suy ra từ ngày thiếu hoặc không có khối lượng; dữ liệu bắt đầu 2018-03 nên "phiên từ lần giao dịch đầu" tính từ đó.',
    'Phần dư dùng hồi quy 252 phiên (tối thiểu 150 quan sát hợp lệ), cần đủ 4 khung 4/13/26/52 tuần nên mã mới có lịch sử ngắn bị null.',
]


def _lst(a, nd=3):
    out = []
    for x in np.asarray(a, float):
        out.append(None if np.isnan(x) else round(float(x), nd))
    return out


def _pl(a):
    return [None if np.isnan(x) else int(x) for x in np.asarray(a, float)]


def _dfd(df, tick, nd=3, pct=False):
    f = _pl if pct else (lambda v: _lst(v, nd))
    return {t: f(df[t].to_numpy(float)) for t in tick}


def _events():
    """Sự kiện có ngày rõ ràng theo mã đã có sẵn trong repo (data/power-overview.json releases)."""
    ev = {}
    d = json.loads((ROOT / 'data' / 'power-overview.json').read_text(encoding='utf-8'))
    for r in d.get('releases', []):
        if r.get('id') == 'ppc_license' and r.get('date') and r.get('url'):
            ev.setdefault('PPC', []).append({'date': r['date'], 'label': r['label'], 'url': r['url']})
    return ev


def build(sector='power', asof=None, no_fetch=True, out_dir=None):
    cfg = D.load_config(sector)
    uni = D.load_universe(cfg)
    miss = D.fetch_missing(list(uni['t']))   # luôn tải mã chưa có cache (kể cả --no-fetch)
    if miss:
        print('Đã tải mới:', miss)
    if not no_fetch:  # tải gia tăng phần còn thiếu (chạy ở máy IP VN: runner launchd hydro_capture_run.sh)
        err = D.refresh_daily_cache(list(uni['t']))
        if err:
            print('Tải lỗi (giữ cache cũ):', err)
    gl = {r['id']: r for r in cfg['filter_groups']}
    fof = {}
    for g in cfg['filter_groups']:
        for m in g['members']:
            fof[m] = g['id']
    # xếp mã theo nhóm lọc
    uni['fg'] = uni['group'].map(fof)
    uni['o'] = uni['fg'].map({g['id']: i for i, g in enumerate(cfg['filter_groups'])})
    uni = uni.sort_values('o', kind='stable').reset_index(drop=True)
    tick = list(uni['t']); n = len(tick)
    fgroup_of = dict(zip(uni['t'], uni['fg'])); raw_group = dict(zip(uni['t'], uni['group']))
    in_index = {t: raw_group[t] in cfg.get('index_member_groups', [g for fg in cfg['filter_groups'] for g in fg['members']]) for t in tick}
    fgm = {g['id']: [t for t in tick if fgroup_of[t] == g['id']] for g in cfg['filter_groups']}
    fgm_idx = {g: [t for t in ts if in_index[t]] for g, ts in fgm.items()}   # thành viên chỉ số nhóm

    d = D.load_daily(tick, cfg['start_date'])
    bm_raw = {b: D.load_index(b) for b in cfg['benchmarks']}
    if asof:
        a = pd.Timestamp(asof)
        d = {k: v.loc[:a] for k, v in d.items()}
        bm_raw = {k: v.loc[:a] for k, v in bm_raw.items()}
    cal = d['adClose'].index
    today = dt.date.fromisoformat(asof) if asof else dt.date.today()
    tbl, wk, first, last = W.weeks_table(cal, today)
    nw = len(tbl); complete = tbl['complete'].to_numpy(bool)
    cs = pd.Series(complete)

    # lợi suất ngày: chỉ khi hôm nay và phiên liền trước đều có giao dịch (không ffill)
    tr = d['traded']
    R = d['adClose'] / d['adClose'].shift(1) - 1
    R = R.where(tr & tr.shift(1, fill_value=False))
    bclose = {b: bm_raw[b]['close'].reindex(cal) for b in bm_raw}
    bret = {b: bclose[b].pct_change(fill_method=None) for b in bclose}
    bweek = {b: W.last_valid(bclose[b], wk, nw) for b in bclose}

    # giá tuần, thanh khoản, vốn hóa
    px = W.last_traded(d['adClose'], tr, wk, nw)
    elig_d = LQ.eligible_daily(d, cfg)
    elig = elig_d.iloc[last].reset_index(drop=True)
    elig_prev = elig.shift(1).fillna(False).astype(bool)
    # vốn hóa tuần: giá trị hợp lệ cuối tuần; tuần nguồn thiếu (vd 2024-W13 không có dòng nào) mang giá trị tuần trước, tối đa 2 tuần (chỉ dùng quá khứ)
    mc_w = W.last_valid(d['mcap'], wk, nw).ffill(limit=2)
    mcap_prev = mc_w.shift(1)

    # chỉ số ngành / nhóm
    B = BM.build(R, mcap_prev, elig_prev, wk, last, in_index, fgm_idx, fgroup_of, cfg['weighting']['cap'])
    lw, bret_i = B['level_w'], B['ret']
    loo_ret = bret_i[[f'loo:{t}' for t in tick]].to_numpy(); loo_ret_df = pd.DataFrame(loo_ret, index=cal, columns=tick)
    loo_w = lw[[f'loo:{t}' for t in tick]].set_axis(tick, axis=1)
    gids = list(fgm)
    # LOO nhóm: mã nhóm đủ nhỏ -> fallback LOO ngành (đã xử lý trong BM.build)
    gloo_w = lw[[f'gloo:{t}' for t in tick]].set_axis(tick, axis=1)

    # sức mạnh tương đối
    H = cfg['residual']['horizons_weeks']; WT = cfg['residual']['weights']
    rs_sector = RS.score(px, loo_w, H, WT)
    rs_mkt = {b: RS.score(px, bweek[b], H, WT) for b in bweek}

    # phần dư out-of-sample
    resid = {}
    rc = cfg['residual']
    for b in bweek:
        eps, sig = RE.daily_resid(R.to_numpy(), bret[b].to_numpy(), loo_ret, rc['window'], rc['min_obs'])
        resid[b] = pd.DataFrame(RE.multi_z(eps, sig, first, last, H, WT, rc['winsor_z']), columns=tick)
        resid[b] = resid[b].where(~np.isnan(resid[b]))

    # xếp hạng
    mg = cfg['ranking']['min_n_group_show']
    rank = {}
    def pack(score):
        ps, pg, nn, ng = RK.rank_scope(score, elig, complete, fgm, mg)
        return {'score': _dfd(score, tick, 3), 'pct': _dfd(ps, tick, pct=True), 'pct_group': _dfd(pg, tick, pct=True)}, ps, nn, ng
    rank['resid'] = {}; rank['rs_market'] = {}
    pk = {}
    for b in bweek:
        rank['resid'][b], ps, nn, ng = pack(resid[b]); pk[b] = ps
        if b == cfg['default_benchmark']:
            n_arr, ng_arr = nn, ng
        rank['rs_market'][b] = pack(rs_mkt[b])[0]
    rank['rs_sector'] = pack(rs_sector)[0]
    rank['n'] = _pl(n_arr.to_numpy(float)); rank['n_group'] = {g: _pl(v.to_numpy(float)) for g, v in ng_arr.items()}

    # FLOW (agent khác): dòng tiền, áp lực, trạng thái, chất lượng dữ liệu
    nullw = {t: [None] * nw for t in tick}
    mval = W.sum_val(d['nmValue'], wk, nw)
    sessions = tbl['sessions']
    wl = [cal[i] for i in last]
    if FL:
        fl = FL.compute_flow(mval, sessions, mcap_prev, cs, cfg)
        flow = {k: _dfd(fl[k], tick, 3) for k in ['share', 'rts', 'rts_ema3', 'turn', 'rturn', 'rturn_ema3']}
        pr = PR.compute_pressure(d, wl, cfg)
        pressure = {k: _dfd(pr[k], tick, 3) for k in ['cmf10', 'cmf20', 'cmf60', 'fnet20']}
        rs_level = px / loo_w
        st = ST.compute_states(rs_level, pk[cfg['default_benchmark']], fl['rts_ema3'], pr['cmf20'].reset_index(drop=True), cs)
        states = {t: [None if (v is None or (isinstance(v, float) and np.isnan(v))) else v for v in st[t].tolist()] for t in tick}
        quality = QL.compute_quality(d, cfg)
    else:
        flow = {k: dict(nullw) for k in ['share', 'rts', 'rts_ema3', 'turn', 'rturn', 'rturn_ema3']}
        pressure = {k: dict(nullw) for k in ['cmf10', 'cmf20', 'cmf60', 'fnet20']}
        states = dict(nullw); quality = {}
    flow['turn_basis'] = 'mcap'; pressure['method'] = 'cmf_proxy_ohlcv'

    sec_n = B['n']
    index = {
        'sector': _lst(lw['sector'], 3), 'sector_ew': _lst(lw['ew'], 3), 'sector_n': _pl(sec_n['sector']),
        'loo': _dfd(loo_w, tick, 3),
        'group': {g: _lst(lw[f'grp:{g}'], 3) for g in gids},
        'group_n': {g: _pl(sec_n[f'grp:{g}']) for g in gids},
        'group_loo': _dfd(gloo_w, tick, 3),
        'group_fallback': {t: ('sector' if bool(B['fb'][t].iloc[-1]) else None) for t in tick},
    }
    weeks = [{'id': r.id, 'start': r.start, 'last': r.last, 'complete': bool(r.complete)} for r in tbl.itertuples()]
    out = {
        'schema': 1, 'sector': sector, 'label': cfg['label'],
        'generated': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
        'as_of': cal[-1].date().isoformat(),
        'source': {'prices': 'https://api-finfo.vndirect.com.vn/v4/stock_prices', 'index': 'https://dchart-api.vndirect.com.vn/dchart/history',
                   'foreign': 'https://api-finfo.vndirect.com.vn/v4/foreigns', 'mcap': 'https://api-finfo.vndirect.com.vn/v4/ratios'},
        'params': {k: cfg[k] for k in ['benchmarks', 'default_benchmark', 'start_date', 'weighting', 'liquidity', 'residual', 'ranking', 'flow', 'pressure']},
        'groups': [{'id': g['id'], 'label': g['label'], 'tickers': fgm[g['id']]} for g in cfg['filter_groups']],
        'tickers': [{'t': t, 'group': raw_group[t], 'fgroup': fgroup_of[t], 'color': COLORS.get(t) or PALETTE[tick.index(t) % len(PALETTE)], 'in_index': in_index[t]} for t in tick],
        'weeks': weeks,
        'bench': {b: _lst(bweek[b].to_numpy(), 2) for b in bweek},
        'px': _dfd(px, tick, 3),
        'index': index, 'rank': rank,
        'eligible': {t: [int(x) for x in elig[t].to_numpy()] for t in tick},
        'quality': quality, 'flow': flow, 'pressure': pressure, 'states': states,
        'events': _events() if sector == 'power' else {},
        'limitations': [cfg.get('backtest_note') or 'Chưa kiểm định ngoài mẫu riêng cho ngành này (ngành Điện: không có bằng chứng dự báo, xem data/rs-flow/BACKTEST.md); dùng để mô tả, không phải tín hiệu giao dịch.'] + LIMITS + cfg.get('limitations', []),
    }
    out_dir = Path(out_dir) if out_dir else ROOT / 'data' / 'rs-flow'
    out_dir.mkdir(parents=True, exist_ok=True)
    js = json.dumps(out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    # Không đổi gì ngoài thời điểm dựng thì không ghi lại, để runner không publish bản trùng.
    prev = out_dir / f'{sector}.json'
    if prev.exists():
        try:
            old = json.loads(prev.read_text(encoding='utf-8')); old.pop('generated', None)
            if old == json.loads(json.dumps({k: v for k, v in out.items() if k != 'generated'}, ensure_ascii=False)):
                print('Không có dữ liệu mới, giữ nguyên', prev.name); return out
        except Exception:
            pass
    (out_dir / f'{sector}.json').write_text(js, encoding='utf-8')
    (out_dir / f'{sector}.js').write_text(f'window.RS_FLOW=window.RS_FLOW||{{}};window.RS_FLOW.{sector}={js};', encoding='utf-8')
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--sector', default='power'); ap.add_argument('--no-fetch', action='store_true')
    ap.add_argument('--asof'); ap.add_argument('--out')
    a = ap.parse_args()
    o = build(a.sector, a.asof, a.no_fetch, a.out)
    print('ok', o['as_of'], len(o['weeks']), 'tuần')
