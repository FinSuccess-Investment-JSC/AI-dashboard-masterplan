#!/usr/bin/env python3
"""Nhãn chu kỳ ngành point-in-time (PIT) và ma trận Valuation State x Industry Cycle State (v2, phần C).

QUY TẮC PIT (nêu rõ, kiểm bằng tests/test_valuation_cycle_join.py):
- Nguồn nhãn: pha (`phase`) trong data/cycle/<key>.json (hoặc data/power-cycle.json cho Điện), views.all.op.rows.
  Pha kỳ p là hàm CHỈ của tăng trưởng 3 tháng g(p) và g(p-lag) (cửa sổ cuốn chiếu, ngưỡng cố định đăng ký trước:
  band_g, band_d), không fit ngưỡng trên toàn mẫu, không dùng dữ liệu sau p.
- Ngày biết (`known`) của kỳ p = ngày thông tin kỳ p được công bố (GSO: ngày 6 tháng sau; EVN: ngày đăng).
  Tháng m (ngày quan sát c = cuối tháng m, hoặc ngày định giá nếu truyền asof_dates) nhận nhãn của kỳ MỚI NHẤT có
  known <= c. Kỳ không có known bị bỏ (không đoán). Nếu kỳ mới nhất đã quá `max_stale` tháng so với m thì không gán nhãn.
- Pha 'unclear' giữ nguyên trong nhãn tháng nhưng KHÔNG thuộc 4 trạng thái của ma trận (loại khỏi ô).
- Chế độ momentum (ngành tăng trưởng cấu trúc, không ép 4 pha): nhãn = accel/stable/decel; ma trận 5x4 KHÔNG áp dụng
  đủ, chỉ tính 5x3 và đánh dấu `matrix_applicable=false`.
- Chế độ momentum: view có no_phase=true (không ép 4 pha) VẪN có nhãn động lượng ở cột `momentum` của op.rows (kỳ đầu thiếu cửa sổ -> None).
  Ghép dùng cùng quy tắc known/stale. Ánh xạ cho T2/T4/M2/M5/val_cycle (đăng ký trước, không fit): accel ~ cải thiện (GOOD), decel ~ xấu đi (BAD),
  stable ~ trung tính. T2 = chuyển (decel|stable) -> accel; T4 = chuyển (accel|stable) -> decel; M2/M5 dùng dummy theo MOMENTUM_STATES (gốc = accel);
  val_cycle = loại tháng decel. Ma trận định giá x động lượng là 5x3 (khóa joint5x4 giữ nguyên, trạng thái ở `cycle_states`).
- Ghép khóa định giá -> (file chu kỳ, view) tường minh ở CYCLE_MAP (mọi khóa data/valuation-backtest/input/*.json phải có mặt, kiểm bởi test).
  Rổ định giá và rổ chu kỳ có thể khác nhau; sai khác ghi ở joint5x4.cycle_pit.basket.
GIỚI HẠN: giá trị gốc (GSO qua WiData) là phiên bản nạp 2026-12-09, có thể đã điều chỉnh so với số công bố lần đầu;
`known` là ngày quy ước bảo thủ, không phải dấu thời gian thật. Builder dựng pha không có --as-of cho Điện; vì pha chỉ
phụ thuộc g(p), g(p-lag) và known tăng đơn điệu theo kỳ (kiểm bởi `pit_audit`) nên cắt theo known tương đương dựng lại.
"""
from __future__ import annotations

import bisect
import calendar
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
import sys  # noqa: E402

sys.path.insert(0, str(ROOT / 'scripts'))
import valuation_backtest as vb  # noqa: E402

VAL_STATES = ['very_cheap', 'cheap', 'neutral', 'expensive', 'very_expensive']
VAL_EDGES = [10, 25, 75, 90]  # [0,10) very_cheap, [10,25) cheap, [25,75) neutral, [75,90) expensive, [90,100] very_expensive
CYCLE_STATES = ['recovery', 'expansion', 'slowdown', 'contraction']
MOMENTUM_STATES = ['accel', 'stable', 'decel']
HORIZONS = [1, 3, 6, 12, 24]
PRIMARY_H = 6
MIN_N = 20        # quy tắc định trước: ô có n < 20 quan sát (hợp lệ) hoặc < 4 đợt trạng thái => 'insufficient'
MIN_EP = 4
STALE_MONTHS = 4
CYCLE_ALIAS = {'power': 'power-cycle'}  # key định giá -> tên file chu kỳ nếu khác data/cycle/<key>.json
# Bảng ánh xạ tường minh: khóa định giá -> (khóa file chu kỳ, view, lý do). Chọn trước, không theo kết quả backtest.
CYCLE_MAP = {
    'agri': ('agri', 'all', 'momentum'), 'auto': ('auto', 'all', None), 'aviation': ('aviation', 'all', None),
    'beer': ('beer', 'all', 'momentum'), 'construction': ('construction', 'all', 'view tổng (rổ định giá gồm cả thầu và hạ tầng)'),
    'dairy': ('dairy', 'all', 'momentum'), 'kcn': ('kcn', 'all', None), 'livestock': ('livestock', 'all', None),
    'oil': ('oil', 'all', 'view tổng (thượng + hạ nguồn)'), 'pharma': ('pharma', 'all', 'momentum'), 'plastic': ('plastic', 'all', None),
    'port': ('port', 'all', None), 'power': ('power', 'all', 'file data/power-cycle.json'), 'power_wi': ('power', 'all', 'cùng chu kỳ với power (data/power-cycle.json)'),
    're': ('re', 'all', None), 'retail': ('retail', 'all', 'momentum'), 'ship': ('ship', 'all', 'view tổng'), 'steel': ('steel', 'all', 'view tổng'),
    'sugar': ('sugar', 'all', 'momentum'), 'telecom': ('telecom', 'all', 'momentum'), 'textile': ('textile', 'all', None),
    'fertilizer': ('fertilizer', 'all', None), 'fertilizer_wi': ('fertilizer', 'all', 'cùng chu kỳ với fertilizer'),
    'rubber': ('rubber', 'all', None), 'rubber_wi': ('rubber', 'all', 'cùng chu kỳ với rubber'),
    'chloralkali': ('chloralkali', 'all', None), 'chloralkali_wi': ('chloralkali', 'all', 'cùng chu kỳ với chloralkali'),
    'seafood': ('seafood', 'pang', 'file chu kỳ không có view tổng, chỉ pang (VHC, ANV, IDI) và shrimp (FMC, CMX, MPC); chọn pang vì VHC+ANV chiếm phần lớn vốn hóa rổ '
                                   'định giá và chuỗi pha dài hơn (131 so với 95 kỳ); rổ chu kỳ không phủ ASM'),
}

POOL_VAL = {'cheap': ['very_cheap', 'cheap'], 'neutral': ['neutral'], 'expensive': ['expensive', 'very_expensive']}
POOL_CYC = {'up': ['recovery', 'expansion'], 'down': ['slowdown', 'contraction']}
POOL_MOM = {'up': ['accel'], 'down': ['decel']}


# ---------------------------------------------------------------- nhãn chu kỳ PIT
def _month_end(m):
    y, mm = int(m[:4]), int(m[5:7])
    return f'{y:04d}-{mm:02d}-{calendar.monthrange(y, mm)[1]:02d}'


def _mdiff(a, b):  # số tháng a - b, 'YYYY-MM'
    return (int(a[:4]) - int(b[:4])) * 12 + int(a[5:7]) - int(b[5:7])


def load_cycle(key, root=ROOT):
    """Trả (dữ liệu chu kỳ, đường dẫn) hoặc (None, None)."""
    for p in (root / 'data' / 'cycle' / f'{key}.json', root / 'data' / f'{CYCLE_ALIAS.get(key, key + "-cycle")}.json'):
        if p.exists():
            return json.loads(p.read_text(encoding='utf-8')), p
    return None, None


def resolve_cycle(key, cycle_key=None, view=None):
    """(khóa file chu kỳ, view, ghi chú) cho khóa định giá. Tham số tường minh thắng bảng CYCLE_MAP; khóa lạ -> (key, 'all', 'không có trong CYCLE_MAP')."""
    ck, vw, why = CYCLE_MAP.get(key, (key, 'all', 'không có trong CYCLE_MAP (mặc định cùng khóa, view all)'))
    return (cycle_key or ck), (view or (vw if not cycle_key else 'all')), why


def _rows(cyc, view='all'):
    v = (cyc.get('views') or {}).get(view)
    momentum = cyc.get('mode') == 'momentum'
    if not v or not (v.get('op') or {}).get('rows'):
        return None, None
    if v.get('no_phase') and not momentum:  # momentum: no_phase=true là ý định (không ép 4 pha), nhãn nằm ở cột momentum
        return None, None
    return v['op']['rows'], ('momentum' if momentum else 'cycle')


def labels_from_rows(rows, mode, months, cutoffs=None, max_stale=STALE_MONTHS):
    """Thuần: rows [{p, known, phase|momentum}] -> {month: label|None}. cutoffs: {month: 'YYYY-MM-DD'} (mặc định cuối tháng)."""
    field = 'momentum' if mode == 'momentum' else 'phase'
    ok = sorted((r['known'], r['p'], r.get(field)) for r in rows if r.get('known') and r.get('p'))
    kn = [x[0] for x in ok]
    out = {}
    for m in months:
        c = (cutoffs or {}).get(m) or _month_end(m)
        i = bisect.bisect_right(kn, c)
        cand = ok[:i]
        if not cand:
            out[m] = None
            continue
        known, p, lab = max(cand, key=lambda x: x[1])  # kỳ mới nhất đã biết
        out[m] = lab if (lab and _mdiff(m, p) <= max_stale) else None
    return out


def pit_audit(rows):
    """Kiểm PIT trên bảng dòng: known có đủ, known >= cuối kỳ p, known không đi lùi theo kỳ."""
    rs = sorted(rows, key=lambda r: r['p'])
    miss = [r['p'] for r in rs if not r.get('known')]
    early = [r['p'] for r in rs if r.get('known') and r['known'] < _month_end(r['p'])]
    back = [b['p'] for a, b in zip(rs, rs[1:]) if a.get('known') and b.get('known') and b['known'] < a['known']]
    return {'rows': len(rs), 'missing_known': len(miss), 'known_before_period_end': early, 'known_non_monotone': back,
            'pit_ok': not early and not back}


def cycle_labels_monthly(key, asof_dates=None, view=None, max_stale=STALE_MONTHS, root=ROOT):
    """{YYYY-MM: phase} PIT. asof_dates: danh sách 'YYYY-MM-DD' (ngày quan sát từng tháng, mặc định cuối tháng).
    Trả {} nếu ngành không có chu kỳ/pha. Chế độ momentum trả accel/stable/decel. Xem docstring module cho quy tắc."""
    meta = cycle_meta(key, asof_dates, view, max_stale, root)
    return meta['labels']


def cycle_meta(key, asof_dates=None, view=None, max_stale=STALE_MONTHS, root=ROOT, cycle_key=None):
    ck, view, why = resolve_cycle(key, cycle_key, view)
    cyc, path = load_cycle(ck, root)
    if cyc is None:
        return {'labels': {}, 'mode': None, 'source': None, 'cycle_key': ck, 'view': view, 'note': 'Không có file chu kỳ'}
    rows, mode = _rows(cyc, view)
    tick = sorted(((cyc.get('views') or {}).get(view) or {}).get('tickers') or [])
    if rows is None:
        return {'labels': {}, 'mode': cyc.get('mode'), 'source': str(path.relative_to(root)).replace('\\', '/'), 'cycle_key': ck, 'view': view,
                'note': f'View {view} không có dòng pha/động lượng'}
    months = sorted({d[:7] for d in asof_dates}) if asof_dates else sorted({r['p'] for r in rows} | {_next(r['p']) for r in rows})
    cut = {d[:7]: d for d in asof_dates} if asof_dates else None
    labels = labels_from_rows(rows, mode, months, cut, max_stale)
    return {'labels': labels, 'mode': mode, 'source': str(path.relative_to(root)).replace('\\', '/'), 'audit': pit_audit(rows),
            'cycle_key': ck, 'view': view, 'view_tickers': tick, 'map_note': why}


def _next(m):
    y, mm = int(m[:4]), int(m[5:7])
    return f'{y + (mm == 12):04d}-{mm % 12 + 1:02d}'


# ---------------------------------------------------------------- trạng thái định giá
def val_state_index(pct):
    """0..4 theo percentile cuốn chiếu PIT; -1 nếu thiếu."""
    pct = np.asarray(pct, float)
    out = np.digitize(np.where(np.isfinite(pct), pct, 0), VAL_EDGES).astype(int)
    out[~np.isfinite(pct)] = -1
    return out


# ---------------------------------------------------------------- thống kê ô
class _Ctx:
    """Mẫu hợp lệ cho một horizon + bootstrap dừng dùng chung mọi ô (cùng chỉ số tháng)."""

    def __init__(self, ret, ex, entry, h, B, rng):
        self.h = h
        self.valid = np.isfinite(ret) & np.isfinite(ex) & np.isfinite(entry)
        self.ot = np.where(self.valid)[0]
        N = len(self.ot)
        self.N = N
        self.R, self.X, self.E = ret[self.ot], ex[self.ot], entry[self.ot]
        self.idx = vb.stationary_bootstrap_idx(N, B, vb.main_block(h), rng) if N >= 8 else None

    def stat(self, mask, with_ci=True):
        mask = np.asarray(mask, bool)
        sel = mask[self.ot]
        n = int(sel.sum())
        ep = int(vb.episode_starts(mask & self.valid).sum())
        base = {'n': n, 'episodes': ep}
        if n < MIN_N or ep < MIN_EP:
            base.update(mean_ex=None, median_ret=None, win_rel=None, win_abs=None, dd_prob10=None, dd_prob15=None, dd_prob20=None,
                        ci_ex=None, rel='insufficient')
            return base
        r, x, e = self.R[sel], self.X[sel], self.E[sel]
        base.update(mean_ex=float(x.mean()), median_ret=float(np.median(r)), win_rel=float((x > 0).mean()), win_abs=float((r > 0).mean()),
                    dd_prob10=float((e <= -0.10).mean()), dd_prob15=float((e <= -0.15).mean()), dd_prob20=float((e <= -0.20).mean()),
                    ci_ex=None, rel='exploratory')
        if with_ci and self.idx is not None:
            M = mask[self.ot][self.idx]
            cnt = M.sum(1)
            with np.errstate(invalid='ignore', divide='ignore'):
                mb = (self.X[self.idx] * M).sum(1) / cnt
            base['ci_ex'] = vb._ci(mb)
        return base

    def compare(self, a, b, metric='mean_ex'):
        """Hiệu (A - B) của metric trên hai mặt nạ (có thể chồng nhau). Trả dict có diff, ci, p (bootstrap dừng 2 phía)."""
        a, b = np.asarray(a, bool)[self.ot], np.asarray(b, bool)[self.ot]
        na, nb = int(a.sum()), int(b.sum())
        out = {'n_a': na, 'n_b': nb, 'diff': None, 'ci': None, 'p': None}
        if na < MIN_N or nb < MIN_N or self.idx is None:
            return out
        fx = self._metric(metric)
        out['diff'] = float(fx[a].mean() - fx[b].mean())
        Ma, Mb = a[self.idx], b[self.idx]
        fb = fx[self.idx]
        with np.errstate(invalid='ignore', divide='ignore'):
            d = (fb * Ma).sum(1) / Ma.sum(1) - (fb * Mb).sum(1) / Mb.sum(1)
        out['ci'] = vb._ci(d)
        out['p'] = vb._pboot(d)
        return out

    def _metric(self, metric):
        return {'mean_ex': self.X, 'win_rel': (self.X > 0).astype(float), 'win_abs': (self.R > 0).astype(float),
                'dd15': (self.E <= -0.15).astype(float), 'median_ret': self.R}[metric]


def _episodes(mask, valid):
    return int(vb.episode_starts(np.asarray(mask, bool) & valid).sum())


def _verdict(cmp, direction, min_ep_ok=True):
    """direction=+1: giả thuyết A > B; -1: A < B. supported | contradicted | inconclusive | insufficient."""
    if cmp['diff'] is None or cmp['ci'] is None:
        return 'insufficient'
    lo, hi = cmp['ci']
    if direction > 0:
        if lo > 0:
            return 'supported'
        if hi < 0:
            return 'contradicted'
    else:
        if hi < 0:
            return 'supported'
        if lo > 0:
            return 'contradicted'
    return 'inconclusive'


# ---------------------------------------------------------------- ma trận chính
def build_joint(inp, key, pct, pct_pe, pct_pb, cyc_labels, cyc_mode, B=5000, seed=20261210, extra=None, meta=None, excluded=None):
    """Trả (joint5x4, series_cycle). pct* là percentile 0-100 theo tháng (đã PIT), căn mdates của inp.
    extra: {'pe_norm_pct': array|None} nếu agent A đã cung cấp."""
    rng = np.random.default_rng(seed)
    mo, dd = inp['monthly'], inp['daily']
    dates = np.array(dd['dates'], dtype='datetime64[D]')
    mdates = np.array(mo['dates'], dtype='datetime64[D]')
    T = len(mdates)
    didx = np.searchsorted(dates, mdates, side='right') - 1
    px, vni = vb.to_arr(dd['px']), vb.to_arr(dd['vni'])
    px_m, vni_m = px[didx], vni[didx]
    months = [str(d)[:7] for d in mdates]
    momentum = cyc_mode == 'momentum'
    cstates = MOMENTUM_STATES if momentum else CYCLE_STATES
    excluded = set(excluded or ())
    lab = [None if m in excluded else cyc_labels.get(m) for m in months]
    cyc_idx = np.array([cstates.index(x) if x in cstates else -1 for x in lab])
    vs = val_state_index(pct)

    ctxs = {}
    for h in HORIZONS:
        okh = vb.horizon_ok(mdates, h, excluded)   # đủ kỳ (phiên >= vào + h tháng) và không giao giai đoạn loại
        ret = np.where(okh, vb.forward_returns(px_m, h), np.nan)
        ex = np.where(okh, vb.forward_excess(px_m, vni_m, h), np.nan)
        entry = np.where(okh, vb.path_metrics(px, didx, h)[0], np.nan)
        ctxs[h] = _Ctx(ret, ex, entry, h, B, rng)

    cells, pooled3, pooled_ud, base = {}, {}, {}, {}
    for h in HORIZONS:
        base[str(h)] = ctxs[h].stat((vs >= 0) & (cyc_idx >= 0), with_ci=True)
        base[str(h)].pop('rel', None)
    for i, v in enumerate(VAL_STATES):
        cells[v] = {}
        for j, c in enumerate(cstates):
            mask = (vs == i) & (cyc_idx == j)
            cells[v][c] = {}
            for h in HORIZONS:
                s = ctxs[h].stat(mask)
                bw = base[str(h)].get('win_rel')
                s['win_rel_lift'] = None if s['win_rel'] is None or bw is None else s['win_rel'] - bw
                cells[v][c][str(h)] = s
    # gộp theo quy tắc định trước: định giá 3 nhóm (cheap/neutral/expensive) x chu kỳ 2 nhóm (up/down) và x các pha gốc
    pcyc = POOL_MOM if momentum else POOL_CYC
    vsets = {g: np.isin(vs, [VAL_STATES.index(x) for x in members]) for g, members in POOL_VAL.items()}
    csets = {g: np.isin(cyc_idx, [cstates.index(x) for x in members]) for g, members in pcyc.items()}
    for g, vm in vsets.items():
        pooled_ud[g] = {}
        for gc, cm in csets.items():
            pooled_ud[g][gc] = {str(h): ctxs[h].stat(vm & cm) for h in HORIZONS}
        pooled3[g] = {}
        for j, c in enumerate(cstates):
            pooled3[g][c] = {str(h): ctxs[h].stat(vm & (cyc_idx == j)) for h in HORIZONS}

    hyps = _hypotheses(inp, mo, ctxs, vs, cyc_idx, cstates, pct_pe, pct_pb, extra or {}, momentum, vsets, csets)

    meta = meta or cycle_meta(key, [str(d) for d in mdates])
    n_labeled = int((cyc_idx >= 0).sum())
    joint = {
        'val_states': VAL_STATES, 'cycle_states': cstates, 'horizons': HORIZONS, 'primary_horizon': PRIMARY_H,
        'matrix_applicable': not momentum,
        'matrix_note': ('Ngành ở chế độ momentum (không ép 4 pha): ma trận 5x4 không áp dụng đủ; dùng 5x3 theo động lượng accel/stable/decel '
                        '(khóa joint5x4 giữ nguyên, các cột là cycle_states).' if momentum else None),
        'momentum_mapping': ('accel ~ cải thiện (nhóm up, GOOD), decel ~ xấu đi (nhóm down, BAD), stable trung tính. T2 = (decel|stable)->accel; T4 = (accel|stable)->decel; '
                             'M2/M5: dummy stable, decel (gốc accel); val_cycle: loại tháng decel; H1/H2/H3: recovery,expansion ~ accel và slowdown,contraction ~ decel.'
                             if momentum else None),
        'definitions': {
            'val_state': 'percentile cuốn chiếu 60T (chỉ dữ liệu đến t) của chỉ số chính: [0,10) very_cheap, [10,25) cheap, [25,75) neutral, [75,90) expensive, [90,100] very_expensive',
            'excess': 'lợi suất ngành trừ lợi suất VN-Index cùng cửa sổ (hiệu tuyệt đối, không phải tỷ lệ hình học)',
            'win_rel': 'excess > 0', 'win_abs': 'lợi suất ngành > 0',
            'dd_prob': 'xác suất giá ngành chạm mức thấp <= -10/15/20% so với giá vào trong cửa sổ h tháng (loss from entry, không phải MDD peak-to-trough)',
            'episodes': 'số lần vào ô sau >= 1 tháng ngoài ô (đợt trạng thái), trong mẫu có forward hợp lệ',
            'ci_ex': 'CI 95% bootstrap dừng (khối = h tháng) của mean excess trong ô; quan sát chồng lấn nên n lớn hơn mẫu độc lập',
            'n_overlap': 'n đếm theo tháng, forward return chồng lấn: n_hiệu_dụng ~ episodes, không phải n'},
        'min_rule': f'ô có n < {MIN_N} hoặc episodes < {MIN_EP} => rel=insufficient, số liệu null (giữ n, episodes); ô đủ mẫu => rel=exploratory '
                    '(chưa có kiểm OOS nên KHÔNG bao giờ gán validated/xanh-đỏ đậm)',
        'bootstrap': {'method': 'stationary', 'B': B, 'block': 'h tháng', 'seed': seed},
        'cells': cells, 'baseline': base,
        'pooled': {'rule': 'Gộp định trước khi ô gốc thiếu mẫu: định giá 3 nhóm (cheap = very_cheap+cheap, neutral, expensive = expensive+very_expensive); '
                           + ('chu kỳ giữ 3 trạng thái động lượng, thêm nhóm up=accel / down=decel.' if momentum else
                              'chu kỳ giữ 4 pha (cells_by_phase) hoặc gộp up = recovery+expansion, down = slowdown+contraction (cells_updown).'),
                   'val_groups': POOL_VAL, 'cycle_groups': pcyc, 'cells_by_phase': pooled3, 'cells_updown': pooled_ud},
        'cycle_pit': {
            'method': 'Pha chu kỳ lấy từ ' + (meta.get('source') or '(không có)') + ' (mode=' + str(cyc_mode) + '). Pha kỳ p chỉ phụ thuộc tăng trưởng 3 tháng kỳ p và kỳ trước, '
                      'ngưỡng cố định đăng ký trước; không fit toàn mẫu.',
            'known_rule': 'Tháng m nhận nhãn của kỳ mới nhất có known <= ngày định giá của tháng m (phiên cuối tháng); kỳ thiếu known bị bỏ; '
                          f'quá {STALE_MONTHS} tháng không có kỳ mới thì để trống; pha unclear không thuộc 4 trạng thái.',
            'labels': {m: l for m, l in zip(months, lab)},
            'audit': meta.get('audit'),
            'n_labeled_months': n_labeled, 'n_months': T,
            'cycle_key': meta.get('cycle_key'), 'view': meta.get('view'), 'map_note': meta.get('map_note'),
            'basket': _basket_note(inp, meta),
            'excluded_months': sorted(excluded) if excluded else None,
            'limits': ['Giá trị gốc là phiên bản nạp 2026-12-09 (WiData/GSO), có thể đã điều chỉnh so với số công bố lần đầu; known là ngày quy ước bảo thủ (GSO: ngày 6 tháng sau).',
                       'Pha dựa trên tăng trưởng sản lượng 3 tháng so cùng kỳ; tháng quanh Tết/nền cao có thể đổi pha ngắn hạn (không lọc).']},
        'hypotheses': hyps,
    }
    return joint, lab


def _basket_note(inp, meta):
    """So rổ định giá (input.constituents) với rổ của view chu kỳ."""
    vt = sorted((inp.get('constituents') or {}).keys()); ct = list(meta.get('view_tickers') or [])
    both = sorted(set(vt) & set(ct))
    return {'valuation_basket': vt, 'cycle_basket': ct, 'overlap': both, 'only_valuation': sorted(set(vt) - set(ct)), 'only_cycle': sorted(set(ct) - set(vt)),
            'same': bool(vt) and set(vt) == set(ct),
            'note': 'Rổ chu kỳ trùng rổ định giá.' if vt and set(vt) == set(ct) else
                    'Rổ định giá và rổ chu kỳ KHÁC nhau: pha chu kỳ đo sản lượng/chỉ báo ngành chung, không phải chu kỳ riêng của rổ định giá; đọc ma trận với giới hạn này.'}


def _hypotheses(inp, mo, ctxs, vs, cyc_idx, cstates, pct_pe, pct_pb, extra, momentum, vsets, csets):
    T = len(vs)
    cheap, expensive = vsets['cheap'], vsets['expensive']
    hyps = []

    alias = {'recovery': 'accel', 'expansion': 'accel', 'slowdown': 'decel', 'contraction': 'decel'}

    def cyc(name):
        if momentum:
            name = alias.get(name, name)   # momentum: recovery/expansion ~ accel, slowdown/contraction ~ decel
        return cyc_idx == cstates.index(name) if name in cstates else np.zeros(T, bool)

    def run(hid, text, A, Bm, metric, direction, note=None, na_reason=None, fallback=None):
        """So sánh A với B ở horizon 6 (chính) và 12. fallback=(A2,B2,mô tả) khi A/B gốc thiếu mẫu."""
        if na_reason:
            hyps.append({'id': hid, 'text': text, 'result': {}, 'n': {}, 'verdict': 'not_applicable', 'note': na_reason})
            return
        res, ns, basis = {}, {}, {}
        for h in (PRIMARY_H, 12):
            c = ctxs[h].compare(A, Bm, metric)
            b = 'cells'
            if c['diff'] is None and fallback is not None:
                c2 = ctxs[h].compare(fallback[0], fallback[1], metric)
                if c2['diff'] is not None:
                    c, b = c2, 'pooled: ' + fallback[2]
            res[str(h)] = dict(c, verdict=_verdict(c, direction), basis=b)
            ns[str(h)] = [c['n_a'], c['n_b']]
        hyps.append({'id': hid, 'text': text, 'metric': metric, 'direction': 'A>B' if direction > 0 else 'A<B', 'result': res, 'n': ns,
                     'verdict': res[str(PRIMARY_H)]['verdict'], 'note': note})

    nc = None   # momentum: dùng ánh xạ accel ~ recovery/expansion, decel ~ slowdown/contraction (ghi ở note)
    # H1
    run('H1', 'Rẻ + Phục hồi cho excess cao hơn Rẻ + Suy giảm (mean excess 6M/12M, A=cheap&recovery, B=cheap&contraction)',
        cheap & cyc('recovery'), cheap & cyc('contraction'), 'mean_ex', +1, na_reason=nc,
        fallback=(cheap & csets.get('up', cyc('recovery')), cheap & csets.get('down', cyc('contraction')), 'cheap&(recovery|expansion) vs cheap&(slowdown|contraction)'),
        note='Ô gốc thường thiếu mẫu ở ngành chỉ có ~5 năm percentile; nếu dùng gộp, basis ghi rõ.' + (' Momentum: A = cheap&accel, B = cheap&decel.' if momentum else ''))
    # H2
    run('H2', 'Đắt + Mở rộng: excess không thấp hơn Đắt + (Giảm tốc|Suy giảm) (A=expensive&expansion, B=expensive&(slowdown|contraction))',
        expensive & cyc('expansion'), expensive & (cyc('slowdown') | cyc('contraction')), 'mean_ex', +1, na_reason=nc,
        note='Giả thuyết: chu kỳ đang mở rộng làm giảm rủi ro "đắt" so với đắt khi chu kỳ yếu; hướng không biết trước, verdict chỉ nói A>B.' + (' Momentum: A = expensive&accel, B = expensive&decel.' if momentum else ''))
    # H3
    allv = (vs >= 0) & (cyc_idx >= 0)
    run('H3', 'Đắt + Giảm tốc có xác suất giảm >= 15% từ giá vào (6M) cao hơn mẫu vô điều kiện (rủi ro điều chỉnh)',
        expensive & cyc('slowdown'), allv, 'dd15', +1, na_reason=nc,
        fallback=(expensive & csets.get('down', cyc('slowdown')), allv, 'expensive&(slowdown|contraction) vs vô điều kiện'),
        note='Lift rủi ro điều chỉnh = P(drawdown>=15% | ô) - P(vô điều kiện).' + (' Momentum: ô = expensive&decel.' if momentum else ''))
    # H4: P/E thấp tại đỉnh lợi nhuận = bẫy
    pe = vb.to_arr(mo['pe_agg']); mc = vb.to_arr(mo['mcap']) if mo.get('mcap') else None
    if mc is None or not np.isfinite(mc).sum():
        run('H4', 'P/E thấp tại đỉnh lợi nhuận là bẫy', None, None, 'mean_ex', -1, na_reason='Thiếu vốn hóa để dựng lợi nhuận TTM ước = mcap/PE')
    else:
        ni = np.where((pe > 0) & np.isfinite(mc), mc / np.where(pe > 0, pe, np.nan), np.nan)
        peak = np.zeros(T, bool)
        for t in range(T):
            w = ni[max(0, t - 35):t + 1]; w = w[np.isfinite(w)]
            peak[t] = len(w) >= 24 and np.isfinite(ni[t]) and ni[t] >= 0.95 * w.max()
        lowpe = np.isfinite(pct_pe) & (pct_pe <= 25)
        run('H4', 'P/E thấp (percentile 60T <= 25) tại đỉnh lợi nhuận TTM (>= 95% đỉnh 36T) có excess thấp hơn P/E thấp không ở đỉnh (bẫy P/E thấp)',
            lowpe & peak, lowpe & ~peak & np.isfinite(ni), 'mean_ex', -1,
            note='Lợi nhuận TTM ước = vốn hóa / P/E tổng hợp (không phải số BCTC trực tiếp); đỉnh xác định PIT trên 36 tháng đến t.')
    # H5: P/B thấp + ROE hồi phục
    roe = vb.to_arr(mo['roe_ttm']) if mo.get('roe_ttm') else None
    if roe is None or not np.isfinite(roe).sum():
        run('H5', 'P/B thấp + ROE hồi phục', None, None, 'mean_ex', +1, na_reason='Thiếu ROE TTM')
    else:
        dr = np.full(T, np.nan); dr[6:] = roe[6:] - roe[:-6]
        lowpb = np.isfinite(pct_pb) & (pct_pb <= 25)
        run('H5', 'P/B thấp (percentile <= 25) + ROE TTM hồi phục (tăng so 6 tháng trước) có excess cao hơn P/B thấp + ROE không tăng',
            lowpb & (dr > 0), lowpb & (dr <= 0), 'mean_ex', +1,
            note='ROE hồi phục = ROE TTM(t) - ROE TTM(t-6) > 0; ROE lấy từ input PIT ước lượng.')
    # H6: P/E chuẩn hóa vs thô
    pn = extra.get('pe_norm_pct')
    if pn is None:
        hyps.append({'id': 'H6', 'text': 'Nhóm rẻ theo P/E chuẩn hóa có excess cao hơn nhóm rẻ theo P/E thô', 'result': {}, 'n': {}, 'verdict': 'insufficient',
                     'note': 'Chưa có chuỗi P/E chuẩn hóa (pe_norm, phần A) trong input/output nên chưa kiểm; sẽ tự chạy khi có.'})
    else:
        run('H6', 'Rẻ theo P/E chuẩn hóa (percentile <= 25) có mean excess cao hơn rẻ theo P/E thô (percentile <= 25)',
            np.isfinite(pn) & (pn <= 25), np.isfinite(pct_pe) & (pct_pe <= 25), 'mean_ex', +1,
            note='Hai nhóm chồng nhau; so sánh trên cùng chỉ số tháng bootstrap.')
    # Holm trên p horizon chính (họ H1-H6 đã khai báo trước)
    ps = [(i, h['result'][str(PRIMARY_H)].get('p')) for i, h in enumerate(hyps) if h.get('result') and h['result'].get(str(PRIMARY_H))]
    ps = [(i, p) for i, p in ps if p is not None]
    if ps:
        adj = vb.holm([p for _, p in ps])
        for (i, _), a in zip(ps, adj):
            hyps[i]['p_holm'] = float(a)
    for h in hyps:
        h.setdefault('p_holm', None)
    hyps.append({'id': 'family', 'text': 'Họ kiểm định đăng ký trước: H1-H6 x horizon 6 và 12 (12 so sánh); Holm áp trên p horizon 6. Verdict "supported" chỉ là bằng chứng '
                 'khám phá trên mẫu chồng lấn ngắn, không phải kết luận out-of-sample.', 'result': {}, 'n': {}, 'verdict': 'info', 'note': None})
    return hyps


# ---------------------------------------------------------------- tích hợp vào output
def attach(out, inp, key, B=5000, cycle_key=None, view=None):
    """Gắn joint5x4 và series.cycle vào output đã build (không sửa khóa cũ). Trả out. Khóa chu kỳ/view lấy từ CYCLE_MAP (tham số thắng).
    Không ghép được: không gắn joint5x4, ghi lý do vào data_quality.cycle_join."""
    mdates = inp['monthly']['dates']
    meta = cycle_meta(key, mdates, view, cycle_key=cycle_key)
    dq = out.setdefault('data_quality', {})
    if not meta['labels']:
        dq['cycle_join'] = {'available': False, 'cycle_key': meta.get('cycle_key'), 'view': meta.get('view'), 'why': meta.get('note')}
        return out
    excl = {m for m in ((out.get('config') or {}).get('excluded_periods') or {}).get('months', [])}
    primary = (out.get('config') or {}).get('primary_metric') or ('pb' if key in vb.PRIMARY_PB else 'pe')

    def pct_of(m):
        try:
            v = out['series']['roll'][m]['60']['pct']
            return vb.to_arr(v)
        except (KeyError, TypeError):
            a = vb.to_arr(inp['monthly'][f'{m}_agg' if m in ('pe', 'pb') else m])
            if m == 'pe_norm':
                a = np.where(a > vb.PE_NM_MAX, np.nan, a)
            a = np.where([str(d)[:7] in excl for d in mdates], np.nan, a)
            return vb.pit_stats(a, mdates, 60, vb.MIN_OBS_PCT['60'])['pct']
    pe_p, pb_p = pct_of('pe'), pct_of('pb')
    extra = {}
    pn = (out.get('series') or {}).get('pe_norm') or inp['monthly'].get('pe_norm')
    if pn is not None:
        a = vb.to_arr(pn)
        a = np.where(a > vb.PE_NM_MAX, np.nan, a)
        a = np.where([str(d)[:7] in excl for d in mdates], np.nan, a)
        extra['pe_norm_pct'] = vb.pit_stats(a, mdates, 60, vb.MIN_OBS_PCT['60'])['pct']
    joint, lab = build_joint(inp, key, pe_p if primary == 'pe' else pb_p if primary == 'pb' else pct_of(primary), pe_p, pb_p, meta['labels'], meta['mode'], B=B, extra=extra, meta=meta, excluded=excl)
    joint['primary_metric'] = primary
    out['joint5x4'] = vb.clean(joint, drop=False)
    out.setdefault('series', {})['cycle'] = lab
    dq['cycle_join'] = {'available': True, 'cycle_key': meta.get('cycle_key'), 'view': meta.get('view'), 'mode': meta.get('mode'), 'map_note': meta.get('map_note')}
    return out


if __name__ == '__main__':
    k = sys.argv[1] if len(sys.argv) > 1 else 'power'
    L = cycle_labels_monthly(k)
    print(k, len(L), 'tháng;', 'cuối:', list(L.items())[-4:])
