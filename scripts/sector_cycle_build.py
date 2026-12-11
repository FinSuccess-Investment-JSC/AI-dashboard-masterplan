"""Builder chung dữ liệu Chu kỳ ngành -> data/cycle/<key>.json + .js (window.SECTOR_CYCLE[key]).

  python scripts/sector_cycle_build.py <key> [--check] [--as-of YYYY-MM-DD]

Đọc scripts/cycle_configs/<key>.py (CONFIG), xem data/cycle/SCHEMA.md. Hàm thuần, idempotent (không đổi byte nếu dữ liệu không đổi,
trừ built_at); lỗi hoặc dữ liệu rỗng -> giữ file cũ. Không số giả: thiếu là null. Không look-ahead: mọi chuỗi có `known`.
"""
from __future__ import annotations

import datetime as dt
import importlib.util
import json
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SCHEMA = 'sector-cycle/1'
DEFAULT_PHASE = {'transform': 'yoy3m', 'lag': 1, 'confirm': 2, 'band_g': 0.01, 'band_d': 0.01, 'deadband': dict(ce.DEADBAND_DEFAULT)}
SCHEMA_REV = 2  # 2 = vùng chết robust + pha 'stable' + validation có độ nhạy (khóa chỉ thêm, schema vẫn sector-cycle/1)
DEADBAND_RATIONALE = ('Vùng chết = k x MAD (chưa chuẩn hóa) của g và d, fit chỉ trên quá khứ đến kỳ đang xét (expanding); k = 0,5 chốt trước khi xem kết quả: '
                      '~0,34 sigma nếu phân phối chuẩn, bỏ nhiễu quanh d = 0 nhưng không nuốt chuyển pha thật. Chưa đủ min_n quan sát thì dùng ngưỡng cố định '
                      'band_g/band_d của config (method = config_fallback). |d| trong vùng chết = Ổn định (stable), đơn vị d = điểm % (0,01 = 1 điểm %).')
EVENT_COST = ce.EVENT_COST
DEFAULT_RUN = {'fin_cov': 0.70, 'b_window_q': 4, 'horizon_m': 6, 'cash_rate': 0.0, 'price_start': '2016-01-01'}
MOMENTUM_LABELS = {'accel': 'Tăng tốc', 'stable': 'Ổn định', 'decel': 'Chậm lại'}
REQUIRED_TOP = ['schema', 'key', 'page', 'label', 'benchmark', 'mode', 'built_at', 'config', 'phases', 'vn_index', 'views',
                'view_order', 'indicators', 'drivers', 'validation', 'data_quality', 'weekly_prices', 'ticker_group',
                'dividends', 'asof', 'meta']
CONVENTIONS = [
    'Tăng trưởng 3 tháng = tổng 3 tháng / tổng đúng 3 tháng cùng kỳ - 1; hai cửa sổ phải đủ dữ liệu, không nối qua kỳ trống.',
    'Pha: tăng trưởng >= 0 và tăng tốc = Mở rộng; >= 0 và chậm lại = Giảm tốc; < 0 và giảm sâu hơn = Suy giảm; < 0 nhưng thu hẹp = Phục hồi. |thay đổi| trong vùng chết robust (k x MAD fit trên quá khứ đến kỳ đó) = Ổn định; tăng trưởng quanh 0 hoặc thiếu số = Chưa rõ pha.',
    'Tín hiệu chuyển chế độ chỉ ghi khi giữ `confirm` kỳ liên tiếp (kỳ Chưa rõ cắt chuỗi xác nhận; kỳ Ổn định trung tính, không reset chuỗi nhưng không tính vào bộ đếm); ngày tín hiệu = ngày thông tin (known) của kỳ xác nhận; không làm trơn hai phía.',
    'Chuỗi dẫn xuất có known = max known các kỳ cấu thành; giao dịch tại giá đóng cửa phiên đầu tiên SAU ngày tín hiệu.',
    'A = tín hiệu vận hành; B = xác nhận lợi nhuận (quý đầu trong b_window_q quý có LNST cổ đông mẹ cùng chiều, mẫu đủ fin_cov).',
    'Rổ dựng từ adClose (giá điều chỉnh cổ tức tiền và cổ phiếu, gần lợi suất tổng) nên KHÔNG phải price return thuần; VN-Index là chỉ số giá (không gồm cổ tức). So rổ với VN-Index lệch có lợi cho rổ phần cổ tức tiền (xấp xỉ vài điểm % mỗi năm, tùy ngành). Rổ hồi cứu theo danh sách mã hiện tại: có thiên lệch sống sót.',
    'Lợi suất sự kiện A/B: khóa post*/ret/excess_pp là bản GỘP phí (không trừ chi phí giao dịch); khóa *_net trừ phí môi giới 0,15% mỗi chiều, thuế bán 0,1%, nửa spread 0,2% (EVENT_COST, giả định, chưa đo bằng sổ lệnh).',
    'Kiểm định chỉ báo -> kết quả quý: tương quan Pearson theo lag riêng, p từ hồi quy Newey-West (lag HAC = floor(n^(1/3)) giới hạn [1, 4], hiệu chỉnh mẫu nhỏ n/(n-2), t với bậc tự do hiệu dụng), CI bootstrap khối (khối = max(2, ceil(n^(1/3)))), có độ nhạy x0,5 và x2; nhân p với số lag đã thử, hiệu chỉnh Holm; n < min_n -> insufficient; n < 24 quý ghi cảnh báo mẫu nhỏ.',
    'Giai đoạn stress (Covid) nằm trong kết quả CHÍNH; bản loại tháng có cờ chỉ là độ nhạy (research.sensitivity.no_covid).',
]


# ---------------- nạp cấu hình ----------------
def load_config(key: str) -> dict:
    p = ROOT / 'scripts' / 'cycle_configs' / f'{key}.py'
    if not p.exists():
        raise SystemExit(f'Không có cấu hình {p}')
    spec = importlib.util.spec_from_file_location(f'cycle_config_{key}', p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.CONFIG


def r(x, n=4):
    return None if x is None else round(x, n)


def _src(spec):
    if spec is None:
        return None
    if 'obj' in spec:
        return spec['obj']
    p = ROOT / spec['path'] if not Path(spec['path']).is_absolute() else Path(spec['path'])
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else None


def _call(adapter):
    rows = adapter() if callable(adapter) else adapter
    return sorted(({'p': x['p'], 'v': x.get('v'), 'known': x.get('known'), **({'flag': x['flag']} if x.get('flag') else {})} for x in rows),
                  key=lambda x: x['p'])


def _asof_filter(rows, as_of):
    """Điểm có known > as_of (hoặc không có known) coi như CHƯA biết -> loại khỏi chuỗi (không look-ahead)."""
    if not as_of:
        return rows
    return [x for x in rows if x.get('known') and x['known'] <= as_of]


# ---------------- vận hành & pha ----------------
def _flag_in(f, p):
    return bool(f.get('from') and f.get('to') and f['from'] <= p <= f['to'])


def build_op(opcfg: dict, view_cfg: dict, phase_cfg: dict, mode: str, as_of=None, regime_flags=None):
    rows = _asof_filter(_call(opcfg['adapter']), as_of)
    rows = [x for x in rows if x['p'] is not None]
    if not rows:
        em = {k: opcfg.get(k) for k in ('id', 'label', 'unit', 'scope', 'source', 'note', 'phase_note')}
        return {**em, 'freq': 'Tháng', 'rows': [], 'months': [], 'g': {}, 'known': {}}, []
    full, months = A._full(rows)
    kmap = {x['p']: x.get('known') for x in rows}
    s3 = ce.roll_sum(full, 3, ce.month_add)
    g3 = {p: ce.growth(s3[p], s3.get(ce.month_add(p, -12))) for p in months}
    known = {}
    for p in months:
        ks = [kmap.get(ce.month_add(p, -i)) for i in range(3)]
        known[p] = None if any(k is None for k in ks) else max(ks)
    out_rows = []
    for p in months:
        g1 = ce.growth(full[p], full.get(ce.month_add(p, -12)))
        flag = next((x.get('flag') for x in rows if x['p'] == p and x.get('flag')), None)
        out_rows.append({'p': p, 'v': r(full[p], 4), 'sum3': r(s3[p], 4), 'g3': r(g3[p]), 'g1': r(g1), 'd': None, 'phase': None,
                         'regime': None, 'signal': False, 'known': known[p], 'flag': flag,
                         **({'excl_bt': True} if any(f.get('exclude_from_backtest') and _flag_in(f, p)
                                                     for f in (regime_flags or {}).values()) else {}),
                         **({'stress': True} if any(f.get('stress') and _flag_in(f, p) for f in (regime_flags or {}).values()) else {})})
    events = []
    lag = phase_cfg['lag']
    if view_cfg.get('no_phase'):
        pass
    elif mode == 'cycle':
        prow, events = ce.phase_path(months, g3, lag, ce.month_add, known, phase_cfg['confirm'], phase_cfg['band_g'], phase_cfg['band_d'],
                                     deadband=phase_cfg.get('deadband'))
        for row, src in zip(prow, out_rows):
            src.update({'phase': row['phase'], 'regime': row['regime'], 'd': r(row['d']), 'signal': row['signal']})
            if row.get('deadband'):
                src['deadband'] = {'g': r(row['deadband']['g']), 'd': r(row['deadband']['d']), 'method': row['deadband']['method']}
                gdb = row['deadband']['g']
                if row['phase'] == 'stable' and gdb is not None and src['g3'] is not None and abs(src['g3']) > gdb:
                    src['stable_level'] = 'up' if src['g3'] > 0 else 'down'  # 'Ổn định' chỉ theo gia tốc: g3 vẫn vượt vùng chết g (tăng/giảm kéo dài), UI có thể ghi rõ
    else:  # momentum: không ép pha; chỉ g, d và nhãn động lượng (cùng vùng chết robust cho d)
        g_hist, d_hist = [], []
        for src in out_rows:
            g, prev = g3.get(src['p']), g3.get(ce.month_add(src['p'], -lag))
            d = None if g is None or prev is None else g - prev
            if g is not None:
                g_hist.append(g)
            if d is not None:
                d_hist.append(d)
            dg, bd, meth = ce.deadband_from_history(g_hist, d_hist, phase_cfg.get('deadband'), phase_cfg['band_g'], phase_cfg['band_d'])
            src['d'] = r(d)
            m = None if d is None else 'accel' if d > bd else 'decel' if d < -bd else 'stable'
            src['momentum'] = m
            src['momentum_label'] = MOMENTUM_LABELS.get(m)
            src['deadband'] = {'g': r(dg), 'd': r(bd), 'method': meth}
    meta = {k: opcfg.get(k) for k in ('id', 'label', 'unit', 'scope', 'source', 'freq', 'note', 'phase_note')}
    if opcfg.get('resolution'):  # chuỗi làm tròn thô (TS-12): bước làm tròn + so với band_g để cảnh báo pha đổi vì độ phân giải
        last = next((x['v'] for x in reversed(out_rows) if x['v']), None)
        step = opcfg['resolution'].get('step')
        meta['resolution'] = {**opcfg['resolution'], 'step_pct_of_last': r(step / last, 4) if step and last else None,
                              'band_g': phase_cfg.get('band_g')}
    meta['id'] = meta['id'] or opcfg.get('id')
    meta['freq'] = meta['freq'] or 'Tháng'
    meta['rows'] = out_rows
    return {**meta, 'months': months, 'g': g3, 'known': known}, events


# ---------------- tài chính ----------------
def fin_members(fin, groups=None, tickers=None):
    tick = [c['ticker'] for c in fin['companies'] if (groups and c['group'] in groups) or (tickers and c['ticker'] in tickers)]
    child_of = {c['child']: c['parent'] for c in fin.get('consolidation', [])}
    agg = [t for t in tick if child_of.get(t) not in tick]
    excluded = [{'ticker': t, 'parent': child_of[t]} for t in tick if child_of.get(t) in tick]
    return tick, agg, excluded


def _deadline(q):
    """Hạn công bố BCTC quý theo quy định (45 ngày; quý 4 có kiểm toán 90 ngày) - chỉ dùng khi thiếu ngày công bố thật."""
    return (dt.date.fromisoformat(ce.q_end(q)) + dt.timedelta(days=90 if q.endswith('Q4') else 45)).isoformat()


def fin_aggregate(fin, mk, agg, cfg, as_of=None):
    P, D = fin['periods'], fin['data']

    def val(t, item, q):
        arr = D.get(t, {}).get(item)
        if not arr or q not in P:
            return None
        i = P.index(q)
        return arr[i] if i < len(arr) else None

    def rep_known(t, q):
        rd = ((mk or {}).get('report_dates') or {}).get(t, {}).get(q)
        if not rd or rd.get('bulk_load'):
            return None
        return rd.get('createdDate')

    rows = []
    for q in P:
        q0 = ce.q_add(q, -4)
        sample = [t for t in agg if q0 in P and all(val(t, k, q) is not None and val(t, k, q0) is not None
                                                     for k in ('revenue', 'gross', 'npat_parent'))]
        have = [t for t in agg if val(t, 'revenue', q) is not None]
        kd = sorted(d for d in (rep_known(t, q) for t in have) if d)
        need = max(1, math.ceil(cfg['fin_cov'] * len(agg))) if agg else 1
        known, basis = (kd[need - 1], 'report_date') if len(kd) >= need else (None, None)
        if known is None and have and len(have) >= need:
            known, basis = _deadline(q), 'deadline'
        if as_of and (known is None or known > as_of):
            have, sample = [], []
            known, basis = None, None
        s = lambda k, qq, ts: sum(val(t, k, qq) for t in ts)  # noqa: E731
        rev = s('revenue', q, have) if have else None
        gross = s('gross', q, have) if have and all(val(t, 'gross', q) is not None for t in have) else None
        npat = s('npat_parent', q, have) if have else None
        row = {'q': q, 'n': len(have), 'n_total': len(agg), 'sample': sample, 'known': known, 'known_basis': basis,
               'known_note': None if basis == 'report_date' else ('Ngày công bố ước theo hạn quy định (thiếu ngày nạp BCTC)' if basis else None),
               'revenue': r(rev, 1), 'gross': r(gross, 1), 'npat': r(npat, 1), 'gm': r(gross / rev, 4) if rev else None}
        if sample:
            c = {k: s(k, q, sample) for k in ('revenue', 'gross', 'npat_parent')}
            b = {k: s(k, q0, sample) for k in ('revenue', 'gross', 'npat_parent')}
            row.update({
                'rev_yoy': r(ce.growth(c['revenue'], b['revenue'])), 'gross_yoy': r(ce.growth(c['gross'], b['gross'])),
                'npat_yoy': r(ce.growth(c['npat_parent'], b['npat_parent'])), 'npat_chg': r(c['npat_parent'] - b['npat_parent'], 1),
                'npat_base': r(b['npat_parent'], 1), 'gm_prev': r(b['gross'] / b['revenue'], 4) if b['revenue'] else None,
                'sign_flip': (b['npat_parent'] <= 0 < c['npat_parent']) or (c['npat_parent'] <= 0 < b['npat_parent']),
            })
            contrib = {t: val(t, 'npat_parent', q) - val(t, 'npat_parent', q0) for t in sample}
            tot = sum(contrib.values())
            row['contrib'] = {t: r(v, 1) for t, v in sorted(contrib.items(), key=lambda kv: -abs(kv[1]))}
            top = max(contrib, key=lambda t: abs(contrib[t]))
            row['top'] = top
            row['top_share'] = r(contrib[top] / tot, 3) if tot else None
            rest = [t for t in sample if t != top]
            if rest:
                row['npat_yoy_ex_top'] = r(ce.growth(s('npat_parent', q, rest), s('npat_parent', q0, rest)))
        rows.append(row)
    for i, row in enumerate(rows):
        m = row.get('npat_yoy')
        row['metric'] = m if m is not None else row.get('gross_yoy')
        row['metric_kind'] = 'npat' if m is not None else ('gross' if row.get('gross_yoy') is not None else None)
        prev = rows[i - 1]['metric'] if i else None
        d = None if row['metric'] is None or prev is None else row['metric'] - prev
        ph = ce.classify(row['metric'], d, 0.02, 0.02)
        row['d'] = r(d)
        row['phase'] = ph
        row['regime'] = ce.regime(ph)
        row['covered'] = bool(agg) and len(row['sample']) >= cfg['fin_cov'] * len(agg)
    return rows


def find_b(ev, fq, type_, cfg):
    m = ev['first_period']
    q0 = f"{m[:4]}Q{(int(m[5:]) - 1) // 3 + 1}"
    want = 'up' if type_ == 'upturn' else 'down'
    idx = {row['q']: row for row in fq}
    q, out_of_range, in_range = q0, False, False
    for _ in range(cfg['b_window_q']):
        row = idx.get(q)
        if row is None:
            if fq and q > fq[-1]['q']:
                return {'status': f'Chờ BCTC {q}', 'q': q, 'pending': True}
            return {'status': 'Ngoài phạm vi BCTC', 'q': q}
        if row.get('metric') is None:
            out_of_range = True
            q = ce.q_add(q, 1)
            continue
        in_range = True
        if row.get('regime') == want and row.get('covered'):
            if not row.get('known'):
                return {'status': 'Đạt quy tắc nhưng thiếu ngày công bố - loại khỏi lợi suất', 'q': q}
            return {'status': 'Đã xác nhận', 'q': q, 'date': row['known'], 'metric': row['metric'], 'metric_kind': row['metric_kind'],
                    'coverage': f"{len(row['sample'])}/{row['n_total']}"}
        q = ce.q_add(q, 1)
    if fq and q > fq[-1]['q']:
        return {'status': f'Chưa xác nhận - chờ BCTC {q}', 'q': q, 'pending': True}
    if out_of_range and not in_range:
        return {'status': 'Ngoài phạm vi BCTC', 'q': None}
    return {'status': f"Không xác nhận trong {cfg['b_window_q']} quý", 'q': None}


# ---------------- chỉ báo ----------------
def transform_series(rows, tf):
    if tf == 'yoy3m':
        return A.yoy3m_series(rows)
    if tf == 'yoy':
        return A.yoy_series(rows)
    if tf == 'diff3m':
        return A.diff3m_series(rows)
    if tf == 'mom':
        s, ps = A._full(rows)
        return {p: ce.growth(s[p], s.get(ce.month_add(p, -1))) for p in ps}
    full, ps = A._full(rows)
    return full  # level | index


def build_indicator(spec, as_of=None):
    rows = _asof_filter(_call(spec['adapter']), as_of)
    tf = spec.get('transform', 'level')
    t = transform_series(rows, tf) if rows else {}
    z = A.rolling_z(rows) if rows else {}
    pct = A.rolling_percentile(rows) if rows else {}
    flagged = {f['p']: f['reason'] for f in A.flag_outliers(rows)} if rows else {}
    out = []
    for x in rows:
        o = {'p': x['p'], 'v': r(x['v'], 4), 'known': x.get('known'), 't': r(t.get(x['p'])), 'z': r(z.get(x['p']), 3),
             'pct': r(pct.get(x['p']), 3), 'flag': x.get('flag') or flagged.get(x['p'])}
        if tf == 'yoy3m':
            o['g3'] = o['t']
        out.append(o)
    ind = {k: spec.get(k) for k in ('id', 'label', 'unit', 'freq', 'source', 'source_url', 'role', 'direction', 'transform', 'season',
                                    'views', 'status', 'known_lag_days', 'formula', 'note', 'lag_range', 'targets', 'target_directions',
                                    'source_chart', 'transform_note')}
    for k in ('source_chart', 'transform_note'):  # liên kết chart gốc (assets/cycle-link.js): chỉ ghi khi ngành đã gán, ngành chưa gán không đổi JSON
        if ind.get(k) is None:
            ind.pop(k, None)
    ind['freq'] = ind['freq'] or 'M'
    ind['transform'] = tf
    ind['season'] = bool(spec.get('season'))
    ind['rows'] = out
    dq = {'status': spec.get('status'), 'first': next((x['p'] for x in rows if x['v'] is not None), None),
          'last': next((x['p'] for x in reversed(rows) if x['v'] is not None), None),
          'n': sum(1 for x in rows if x['v'] is not None), 'gaps': A.gaps(rows),
          'outliers': [{'p': p, 'reason': w} for p, w in sorted(flagged.items())]}
    return ind, dq, t


# ---------------- thống kê kiểm định ----------------
def _betacf(a, b, x):
    qab, qap, qam = a + b, a + 1, a - 1
    c, d = 1.0, 1 - qab * x / qap
    d = 1 / (d if abs(d) > 1e-30 else 1e-30)
    h = d
    for m in range(1, 300):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1 + aa * d
        d = 1 / (d if abs(d) > 1e-30 else 1e-30)
        c = 1 + aa / c
        c = c if abs(c) > 1e-30 else 1e-30
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1 + aa * d
        d = 1 / (d if abs(d) > 1e-30 else 1e-30)
        c = 1 + aa / c
        c = c if abs(c) > 1e-30 else 1e-30
        de = d * c
        h *= de
        if abs(de - 1) < 3e-12:
            break
    return h


def _betai(a, b, x):
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    bt = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x))
    return bt * _betacf(a, b, x) / a if x < (a + 1) / (a + b + 2) else 1 - bt * _betacf(b, a, 1 - x) / b


def t_pvalue(t, df):
    """p hai phía của phân phối t (df bậc tự do)."""
    if t is None or df <= 0:
        return None
    return _betai(df / 2, 0.5, df / (df + t * t))


def pearson(x, y):
    n = len(x)
    if n < 3:
        return None
    mx, my = sum(x) / n, sum(y) / n
    sxx = sum((a - mx) ** 2 for a in x)
    syy = sum((b - my) ** 2 for b in y)
    if sxx <= 0 or syy <= 0:
        return None
    return sum((a - mx) * (b - my) for a, b in zip(x, y)) / math.sqrt(sxx * syy)


SMALL_N = 24  # n < 24 quý: cảnh báo mẫu nhỏ


def hac_lag(n):
    """Lag Newey-West theo quy tắc ghi rõ: floor(n^(1/3)) giới hạn [1, 4]."""
    return max(1, min(4, int(n ** (1 / 3))))


def boot_block(n):
    """Độ dài khối bootstrap theo quy tắc ghi rõ: max(2, ceil(n^(1/3)))."""
    return max(2, math.ceil(n ** (1 / 3) - 1e-9))


def _scaled(v, f, lo, hi):
    return max(lo, min(hi, int(round(v * f))))


def hac_t(x, y, lag=2):
    """Hồi quy y = a + b x, t-stat của b với sai số chuẩn Newey-West (Bartlett)."""
    n = len(x)
    if n < 6:
        return None, None
    mx, my = sum(x) / n, sum(y) / n
    sxx = sum((a - mx) ** 2 for a in x)
    if sxx <= 0:
        return None, None
    b = sum((a - mx) * (c - my) for a, c in zip(x, y)) / sxx
    a0 = my - b * mx
    u = [(a - mx) * (c - a0 - b * a) for a, c in zip(x, y)]  # score
    S = sum(v * v for v in u)
    for l in range(1, min(lag, n - 1) + 1):
        w = 1 - l / (lag + 1)
        S += 2 * w * sum(u[i] * u[i - l] for i in range(l, n))
    var = S / (sxx ** 2)
    if var <= 0:
        return b, None
    return b, b / math.sqrt(var)


def hac_p(x, y, lag):
    """t-stat và p hai phía của hệ số góc, đã hiệu chỉnh mẫu nhỏ (Q-02/hac_t).

    Bản cũ dùng t(n-2) với phương sai Newey-West chưa hiệu chỉnh nên bác bỏ H0 quá nhiều (mô phỏng iid: 16%/11%/13% tại n=16/24/27 so với 5% danh định).
    Nay: phương sai nhân n/(n-2) (HC1, 2 tham số) và bậc tự do hiệu dụng = max(2, floor(n/(lag+1)) - 2) (số khối độc lập theo độ rộng cửa sổ Bartlett).
    Mô phỏng iid (3000 lần, n = 16/24/27/40): bác bỏ 4,1%/6,2%/4,1%/5,9%. Trả (b, t_hc1, p, df)."""
    b, t = hac_t(x, y, lag)
    n = len(x)
    if t is None:
        return b, None, None, None
    t1 = t * math.sqrt((n - 2) / n)
    df = max(2, n // (lag + 1) - 2)
    return b, t1, t_pvalue(t1, df), df


def block_bootstrap_ci(x, y, block=4, reps=1000, seed=7):
    n = len(x)
    if n < 8:
        return None
    rng = random.Random(seed)
    block = min(block, n)
    cs = []
    for _ in range(reps):
        xi, yi = [], []
        while len(xi) < n:
            s = rng.randrange(0, n - block + 1)
            xi.extend(x[s:s + block])
            yi.extend(y[s:s + block])
        c = pearson(xi[:n], yi[:n])
        if c is not None:
            cs.append(c)
    if len(cs) < reps * 0.5:
        return None
    cs.sort()
    return [r(cs[int(0.025 * len(cs))]), r(cs[min(len(cs) - 1, int(0.975 * len(cs)))])]


def _join(a, b):
    return b if not a else f'{a}; {b}'


def holm(pvals):
    """Hiệu chỉnh Holm-Bonferroni; None giữ None."""
    idx = sorted([i for i, p in enumerate(pvals) if p is not None], key=lambda i: pvals[i])
    m, out, run = len(idx), [None] * len(pvals), 0.0
    for k, i in enumerate(idx):
        run = max(run, min(1.0, (m - k) * pvals[i]))
        out[i] = run
    return out


TARGETS = {
    'revenue_yoy': lambda row: row.get('rev_yoy'),
    'npat_yoy': lambda row: row.get('npat_yoy'),
    'gm_chg': lambda row: None if row.get('gm') is None or row.get('gm_prev') is None else row['gm'] - row['gm_prev'],
}


def target_series(fq, target, npat_min_base=None):
    """npat_min_base (tỷ đồng): loại quý có nền LNST cùng kỳ nhỏ hơn mức này khỏi mục tiêu npat_yoy (tăng trưởng từ nền quá nhỏ làm Pearson nhạy outlier)."""
    return {row['q']: TARGETS[target](row) for row in fq if row.get('covered') and TARGETS[target](row) is not None
            and not (target == 'npat_yoy' and npat_min_base is not None and (row.get('npat_base') is None or row['npat_base'] < npat_min_base))}


def quarter_pairs(tseries, tgt, lag_m):
    """Cặp (x, y) theo quý: x = giá trị chuỗi chỉ báo (đã biến đổi) tại tháng cuối quý trừ lag_m tháng."""
    xs, ys, qs = [], [], []
    for q, yv in sorted(tgt.items()):
        em = f"{q[:4]}-{int(q[5]) * 3:02d}"
        xv = tseries.get(ce.month_add(em, -lag_m))
        if xv is not None:
            xs.append(xv)
            ys.append(yv)
            qs.append(q)
    return xs, ys, qs


def diff_check(xs, ys, qs):
    """Kiểm tra sai phân quý-quý (VT-08): tương quan của thay đổi x và thay đổi y giữa hai quý LIỀN NHAU. Chỉ mô tả, không p, không đổi verdict;
    corr = None khi < 8 cặp sai phân."""
    dx, dy = [], []
    for i in range(1, len(qs)):
        if ce.q_add(qs[i - 1], 1) == qs[i]:
            dx.append(xs[i] - xs[i - 1])
            dy.append(ys[i] - ys[i - 1])
    return {'n': len(dx), 'corr': r(pearson(dx, dy)) if len(dx) >= 8 else None}


def validate(indicators, tmaps, views, vcfg):
    min_n = vcfg.get('min_n', 16)
    rep_targets = vcfg.get('targets', ['revenue_yoy', 'npat_yoy', 'gm_chg'])
    items = []
    for ind in indicators:
        lo, hi = ind.get('lag_range') or vcfg.get('lag_range', [0, 6])
        for vk in ind.get('views') or ['all']:
            fq = views.get(vk, {}).get('fin') or []
            for tg in ind.get('targets') or rep_targets:
                tgt = target_series(fq, tg, vcfg.get('npat_min_base'))
                direction = (ind.get('target_directions') or {}).get(tg, ind.get('direction'))
                best = None
                tried = 0
                for lag in range(lo, hi + 1):
                    xs, ys, qs = quarter_pairs(tmaps[ind['id']], tgt, lag)
                    c = pearson(xs, ys) if len(xs) >= 4 else None
                    if c is None:
                        continue
                    tried += 1
                    score = c * direction if direction else abs(c)
                    if best is None or score > best[0]:
                        best = (score, lag, c, xs, ys, qs)
                item = {'indicator': ind['id'], 'view': vk, 'target': tg, 'lag_m': None, 'corr': None, 'n': 0, 'ci95': None, 'p': None,
                        'p_adj': None, 'hac_se': None, 'direction_ok': None, 'verdict': 'insufficient', 'note': None}
                if best is None:
                    item['note'] = 'Không đủ cặp quan sát chung giữa chỉ báo và kết quả kinh doanh'
                    items.append(item)
                    continue
                _, lag, c, xs, ys, qs = best
                n = len(xs)
                hl, bb = hac_lag(n), boot_block(n)
                b, t, p, hdf = hac_p(xs, ys, hl)
                if p is not None:
                    p = min(1.0, p * tried)  # đã thử `tried` lag
                sd = None
                if b is not None and t:
                    sd = abs(b / t)
                # độ nhạy: khối x0,5 và x2, lag HAC x0,5 và x2 (giới hạn [1, n-2])
                sens = {'hac_lag': {'main': hl}, 'block': {'main': bb}, 'ci95': {}, 'p': {}}
                for tag, f in (('half', 0.5), ('double', 2)):
                    bl = _scaled(bb, f, 1, max(1, n - 1))
                    ll = _scaled(hl, f, 1, max(1, min(8, n - 2)))
                    sens['block'][tag], sens['hac_lag'][tag] = bl, ll
                    sens['ci95'][tag] = block_bootstrap_ci(xs, ys, block=bl, seed=vcfg.get('seed', 7))
                    _, ts, ps, _ = hac_p(xs, ys, ll)
                    sens['p'][tag] = None if ps is None else r(min(1.0, ps * tried), 5)
                item.update({'lag_m': lag, 'corr': r(c), 'n': n, 'ci95': block_bootstrap_ci(xs, ys, block=bb, seed=vcfg.get('seed', 7)),
                             'p': r(p, 5), 'hac_se': r(sd, 5), 'hac_lag': hl, 'hac_df': hdf, 'block': bb, 'sens': sens,
                             'small_sample': n < SMALL_N,
                             'direction': direction, 'direction_ok': None if not direction else (c > 0) == (direction > 0)})
                if vcfg.get('diff_check'):
                    item['diff'] = diff_check(xs, ys, qs)
                if hi > lo and lag in (lo, hi):
                    item['note'] = f'Lag tốt nhất chạm biên khoảng thử [{lo}, {hi}] tháng - thận trọng'
                items.append(item)
    adj = holm([it['p'] for it in items])
    for it, a in zip(items, adj):
        it['p_adj'] = r(a, 5)
        if it['corr'] is None:
            continue
        if it.get('small_sample'):
            it['note'] = _join(it['note'], f"Mẫu nhỏ (n = {it['n']} quý < {SMALL_N}): không diễn giải như mẫu lớn")
        if it['n'] < min_n:
            it['verdict'] = 'insufficient'
            it['note'] = _join(it['note'], f"n = {it['n']} quý < {min_n}: chưa đủ bằng chứng")
        elif (it['p_adj'] is not None and it['p_adj'] < 0.05 and it['ci95'] and it['ci95'][0] * it['ci95'][1] > 0
              and it['direction_ok'] is not False):
            it['verdict'] = 'supported'
            dc = it.get('diff')
            if dc and (dc['corr'] is None or dc['corr'] * it['corr'] <= 0 or abs(dc['corr']) < 0.3):
                it['note'] = _join(it['note'], 'Sai phân quý-quý không ủng hộ' + ('' if dc['corr'] is None else f" (r = {dc['corr']:.2f}, n = {dc['n']})")
                                   + ': tương quan mức có thể do xu hướng chung, không phải quan hệ dẫn')
                it['diff_robust'] = False
            elif dc:
                it['diff_robust'] = True
            sn = it['sens']
            ci_ok = all(c is not None and c[0] * c[1] > 0 for c in sn['ci95'].values())
            p_ok = all(v is not None and v < 0.05 for v in sn['p'].values())
            it['sens_robust'] = ci_ok and p_ok
            if not (ci_ok and p_ok):
                it['note'] = _join(it['note'], 'Kết luận không bền khi đổi độ dài khối/lag HAC x0,5 hoặc x2 (p chưa Holm, CI) - đọc thận trọng')
        else:
            it['verdict'] = 'weak'
            it['note'] = _join(it['note'], 'Dấu ngược kỳ vọng' if it['direction_ok'] is False else 'Không đạt p hiệu chỉnh < 0,05 và CI loại 0')
    return items


# ---------------- build ----------------
def add_by_ticker(items, tmaps, views, fin, mk, run, as_of, vcfg):
    """Mô tả (không kiểm định, không p): tương quan chỉ báo -> kết quả TỪNG mã tại lag đã chọn của item, để thấy hiệu ứng triệt tiêu khi gộp rổ
    (vd cá tra: VHC/ANV hưởng giá cao, IDI chịu). Chỉ bật khi config validation.by_ticker = True; n < 8 quý thì corr = None."""
    cache = {}
    for it in items:
        if it.get('lag_m') is None or it['indicator'] not in tmaps:
            continue
        agg = views.get(it['view'], {}).get('fin_tickers') or []
        if len(agg) < 2:
            continue
        out = {}
        for t in agg:
            if t not in cache:
                cache[t] = fin_aggregate(fin, mk, [t], run, as_of)
            tgt = target_series(cache[t], it['target'], vcfg.get('npat_min_base'))
            xs, ys, _ = quarter_pairs(tmaps[it['indicator']], tgt, it['lag_m'])
            out[t] = {'n': len(xs), 'corr': r(pearson(xs, ys)) if len(xs) >= 8 else None}
        it['by_ticker'] = out


def build(cfg: dict, as_of: str | None = None, now: str | None = None) -> dict:
    ph = {**DEFAULT_PHASE, **cfg.get('phase', {})}
    ph['deadband'] = {**ce.DEADBAND_DEFAULT, **ph.get('deadband', {})}
    run = {**DEFAULT_RUN, **{k: v for k, v in cfg.items() if k in DEFAULT_RUN}, **cfg.get('run', {})}
    mode = cfg.get('mode', 'cycle')
    fin = _src(cfg.get('fin'))
    mk = _src(cfg.get('market'))
    notes = []
    if fin is None:
        notes.append('Thiếu file BCTC quý: không có fin, kiểm định và xác nhận lợi nhuận B = null')
        fin = {'companies': [], 'periods': [], 'data': {}, 'consolidation': []}
    if mk is None:
        notes.append('Thiếu dữ liệu giá/ngày nạp BCTC (market): basket rỗng, lợi suất A/B = null, ngày công bố BCTC dùng hạn quy định')
    vn = ce.Prices(((d, c) for d, c in mk['index']['VNINDEX'])) if mk else ce.Prices([])
    cal_days = [d for d in vn.dates if d >= run['price_start']]
    px = {t: ce.Prices((row[0], row[2] if len(row) > 2 and row[2] else row[1]) for row in rows) for t, rows in (mk or {}).get('prices', {}).items()}

    views, op_dq = {}, {}
    ops_cache = {}
    for vk in cfg['view_order']:
        vc = cfg['views'][vk]
        tick, agg, excl = fin_members(fin, vc.get('groups'), vc.get('tickers'))
        fe = vc.get('fin_exclude') or {}  # {ticker: lý do}: mã vẫn hiển thị/backtest nhưng không vào tổng hợp BCTC (thiếu số liệu)
        if fe:
            excl = excl + [{'ticker': t, 'parent': None, 'reason': fe[t]} for t in agg if t in fe]
            agg = [t for t in agg if t not in fe]
        opid = vc['op']
        opcfg = {**cfg['ops'][opid], 'id': opid}
        try:
            o, events = build_op(opcfg, vc, ph, mode, as_of, cfg.get('regime_flags'))
        except Exception as e:  # adapter lỗi: view không có vận hành, không đổi cả bản dựng
            raise RuntimeError(f'adapter vận hành {opid} lỗi: {e}') from e
        ops_cache[opid] = o
        fq = fin_aggregate(fin, mk, agg, run, as_of) if agg else []
        basket, rb_log = ce.equal_weight_basket(cal_days, {t: px[t] for t in tick if t in px}, lambda d, tk=tick: tk) if px else ([], [])
        bidx = ce.Prices(basket)
        for ev in events:
            a = ev['signal_known']
            has_px = bool(basket) and a is not None
            ev['A'] = {'date': a, 'pre3': ce.pre_return(bidx, vn, a, 3) if has_px else None,
                       **{f'post{h}': (ce.path_stats(bidx, vn, a, h, EVENT_COST) if has_px else None) for h in (1, 3, 6)}}
            b = find_b(ev, fq, ev['type'], run)
            ev['B'] = b
            if b.get('date'):
                bd = b['date']
                ev['B'].update({'pre3': ce.pre_return(bidx, vn, bd, 3) if basket else None,
                                **{f'post{h}': (ce.path_stats(bidx, vn, bd, h, EVENT_COST) if basket else None) for h in (1, 3, 6)}})
                if a:
                    ev['B']['lag_days'] = (dt.date.fromisoformat(bd) - dt.date.fromisoformat(a)).days
            if ev['type'] == 'upturn':
                ev['early_vs_wait'] = ce.early_vs_wait(bidx, a, b.get('date'), run['horizon_m'], run['cash_rate'], EVENT_COST) if has_px else None
            else:
                hold = ce.path_stats(bidx, vn, a, run['horizon_m'], EVENT_COST) if has_px else None
                ev['hold_vs_reduce'] = None if hold is None else {'entry': hold['entry'], 'end': hold['end'], 'hold': hold['ret'],
                                                                  'reduce': 0.0, 'diff_pp': hold['ret'] * 100, 'bench': hold['bench'],
                                                                  'hold_net': hold['ret'], 'reduce_net': -EVENT_COST['sell'],
                                                                  'diff_pp_net': (hold['ret'] + EVENT_COST['sell']) * 100}  # đang nắm giữ: không phát sinh phí; giảm tỷ trọng: trả phí+thuế bán
            kq = [row for row in fq if row.get('known') and a and row['known'] <= a]
            ev['fin_known_at_A'] = ({'q': kq[-1]['q'], 'npat_yoy': kq[-1].get('npat_yoy'), 'metric': kq[-1].get('metric'),
                                     'regime': kq[-1].get('regime')} if kq else None)
        views[vk] = {
            'no_phase': bool(vc.get('no_phase')) or mode == 'momentum', 'no_phase_reason': vc.get('reason') if vc.get('no_phase') else
            (cfg.get('mode_reason') if mode == 'momentum' else None),
            'label': vc['label'], 'color': vc.get('color'), 'tickers': tick, 'fin_tickers': agg, 'fin_excluded': excl,
            'op': {k: v for k, v in o.items() if k not in ('g', 'known', 'months')}, 'fin': fq,
            'basket': [[d, r(v, 3)] for d, v in basket], 'rebalance': rb_log, 'events': events,
        }
        if not o.get('rows'):
            notes.append(f'View {vk}: chuỗi vận hành {opid} rỗng')

    indicators, dq_ind, tmaps = [], {}, {}
    for spec in cfg.get('indicators', []):
        try:
            ind, dq, tm = build_indicator(spec, as_of)
        except Exception as e:
            notes.append(f"Chỉ báo {spec.get('id')} lỗi adapter: {str(e)[:120]}; bỏ qua")
            continue
        if not ind['rows']:
            notes.append(f"Chỉ báo {ind['id']} không có dữ liệu")
        ind['views'] = ind.get('views') or ['all']
        indicators.append(ind)
        dq_ind[ind['id']] = dq
        tmaps[ind['id']] = tm
        if ind['status'] == 'proxy' and not ind.get('formula'):
            notes.append(f"Chỉ báo {ind['id']} là proxy nhưng thiếu formula")
        sc = [x for x in (ind['source_chart'] if isinstance(ind.get('source_chart'), list) else [ind.get('source_chart')]) if x is not None]
        if ind.get('source_chart') is not None and not all(isinstance(x, dict) and (x.get('el') or x.get('block')) for x in sc):
            notes.append(f"Chỉ báo {ind['id']}: source_chart thiếu cả el lẫn block")
    vcfg = cfg.get('validation', {})
    items = validate([i for i in indicators if i['rows']], tmaps, views, vcfg) if fin['periods'] else []
    if vcfg.get('by_ticker') and items:
        add_by_ticker(items, tmaps, views, fin, mk, run, as_of, vcfg)
    sup = [it for it in items if it['verdict'] == 'supported']
    sens_summary = {'n_items': len(items), 'n_supported': len(sup), 'n_supported_not_robust': sum(1 for it in sup if it.get('sens_robust') is False),
                    'n_small_sample': sum(1 for it in items if it.get('small_sample'))}

    for o in ops_cache.values():
        if o.get('rows') is not None:
            vals = [x for x in o['rows'] if x['v'] is not None]
            op_dq[o['id']] = {'first': vals[0]['p'] if vals else None, 'last': vals[-1]['p'] if vals else None, 'n': len(vals),
                              'gaps': A.gaps([{'p': x['p'], 'v': x['v']} for x in o['rows']])}
    weekly = {}
    for t, s in px.items():
        last = {}
        for d, v in zip(s.dates, s.vals):
            if d < run['price_start']:
                continue
            y, w, _ = dt.date.fromisoformat(d).isocalendar()
            last[(y, w)] = [d, r(v, 3)]
        weekly[t] = list(last.values())
    groups = {c['ticker']: c['group'] for c in fin.get('companies', [])}
    meta_phases = dict(ce.PHASES)
    out = {
        'schema': SCHEMA, 'key': cfg['key'], 'page': cfg['page'], 'label': cfg['label'], 'benchmark': cfg.get('benchmark', 'VNINDEX'),
        'mode': mode, 'built_at': now or dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'config': {**ph, 'deadband': {**ph['deadband'], 'unit_d': 'điểm % (0,01 = 1 điểm %)', 'rationale': DEADBAND_RATIONALE,
                                      'note_band': 'band_g/band_d chỉ còn là ngưỡng dự phòng khi chưa đủ min_n quan sát'},
                   **{k: run[k] for k in DEFAULT_RUN}, 'regime_flags': cfg.get('regime_flags') or {}}, 'phases': meta_phases, 'schema_rev': SCHEMA_REV,
        'vn_index': [[d, r(v, 2)] for d, v in zip(vn.dates, vn.vals) if d >= run['price_start']],
        'views': views, 'view_order': list(cfg['view_order']), 'indicators': indicators, 'drivers': cfg.get('drivers', []),
        'validation': {'method': {'corr': 'Pearson, chuỗi quý (YoY hai phía), lag riêng từng chỉ báo trong lag_range',
                                  'p': 'Newey-West (Bartlett, lag HAC = floor(n^(1/3)) giới hạn [1, 4]) t-stat, phương sai nhân n/(n-2), phân phối t với bậc tự do hiệu dụng max(2, floor(n/(lag+1)) - 2), nhân số lag đã thử',
                                  'p_adj': 'Holm trên mọi cặp chỉ báo x mục tiêu x view (phương pháp hiệu chỉnh chính duy nhất)',
                                  'ci95': 'bootstrap khối, độ dài khối = max(2, ceil(n^(1/3))), 1000 lần, seed cố định',
                                  'sensitivity': {'rule': 'khối và lag HAC nhân 0,5 và 2 (làm tròn, lag tối đa 8); item.sens lưu khối/lag/CI/p từng mức; '
                                                          'sens_robust = CI loại 0 và p (x số lag đã thử, chưa Holm) < 0,05 ở cả hai mức; supported nhưng không bền thì ghi chú, không đổi verdict',
                                                  'multipliers': [0.5, 1, 2], 'summary': sens_summary},
                                  'small_sample': f'n < {SMALL_N} quý: cảnh báo "mẫu nhỏ, không diễn giải như mẫu lớn" (item.small_sample)',
                                  'min_n': vcfg.get('min_n', 16), 'verdict': 'supported | weak | insufficient',
                                  **({'npat_min_base': f"Mục tiêu npat_yoy bỏ quý có nền LNST cùng kỳ < {vcfg['npat_min_base']} tỷ đồng (tăng trưởng từ nền quá nhỏ là outlier); giá trị hiển thị ở fin không đổi"}
                                     if vcfg.get('npat_min_base') is not None else {}),
                                  **({'diff_check': 'item.diff = tương quan sai phân quý-quý (chỉ mô tả); supported mà sai phân ngược dấu hoặc |r| < 0,3 thì ghi chú, verdict không đổi'} if vcfg.get('diff_check') else {}),
                                  **({'by_ticker': 'item.by_ticker = tương quan mô tả từng mã tại lag đã chọn (không p, không kiểm định); n < 8 quý -> null'} if vcfg.get('by_ticker') else {}),
                                  'caveat': 'Tương quan mô tả, không phải quan hệ nhân quả; lag > 0 mới có tính dẫn.'},
                       'targets': vcfg.get('targets', ['revenue_yoy', 'npat_yoy', 'gm_chg']), 'items': items},
        'data_quality': {'indicators': dq_ind, 'ops': op_dq, 'notes': notes + cfg.get('notes', [])},
        'weekly_prices': weekly, 'ticker_group': groups,
        'dividends': {t: [{'ex': e.get('effectiveDate'), 'dps': e.get('dividend'), 'note': e.get('note')} for e in evs
                          if e.get('type') == 'DIVIDEND'] for t, evs in (mk or {}).get('events', {}).items()},
        'asof': {'op': {vk: next((x['p'] for x in reversed(v['op']['rows']) if x['v'] is not None), None) for vk, v in views.items()},
                 'fin': fin['periods'][-1] if fin['periods'] else None, 'price': vn.dates[-1] if vn.dates else None,
                 'indicators': {i['id']: dq_ind[i['id']]['last'] for i in indicators}},
        'meta': {'sources': cfg.get('sources', {}), 'conventions': CONVENTIONS + cfg.get('conventions', []),
                 'mode_reason': cfg.get('mode_reason') or ('Ngành có đảo chiều chu kỳ rõ: gán 4 pha' if mode == 'cycle' else ''),
                 'notes': cfg.get('meta_notes', [])},
    }
    if mode == 'momentum':
        out['meta']['momentum_labels'] = MOMENTUM_LABELS
    return out


def check_output(out: dict) -> list:
    errs = [f'thiếu khóa {k}' for k in REQUIRED_TOP if k not in out]
    if not out.get('views'):
        errs.append('views rỗng')
    if not any(v['op']['rows'] for v in out.get('views', {}).values()):
        errs.append('không view nào có chuỗi vận hành')
    return errs


def _stable(o):
    o = dict(o)
    o['built_at'] = None
    return json.dumps(o, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def write_output(key: str, out: dict, root: Path = ROOT, outdir: str = 'data/cycle') -> str:
    errs = check_output(out)
    if errs:
        raise SystemExit('Không ghi (giữ file cũ): ' + '; '.join(errs))
    jp, jsp = root / outdir / f'{key}.json', root / outdir / f'{key}.js'
    if jp.exists():
        old = json.loads(jp.read_text(encoding='utf-8'))
        oldn = sum(len(v['op']['rows']) for v in old.get('views', {}).values())
        newn = sum(len(v['op']['rows']) for v in out['views'].values())
        if oldn and newn < 0.5 * oldn:
            raise SystemExit(f'Không ghi (giữ file cũ): số dòng vận hành giảm từ {oldn} xuống {newn}')
        if _stable(old) == _stable(out) and jsp.exists():
            return 'unchanged'
    js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    jp.parent.mkdir(parents=True, exist_ok=True)
    jp.write_text(js, encoding='utf-8')
    jsp.write_text(f'window.SECTOR_CYCLE=window.SECTOR_CYCLE||{{}};window.SECTOR_CYCLE[{json.dumps(key)}]={js};\n', encoding='utf-8')
    return 'written'


def summary(out):
    for vk, v in out['views'].items():
        rows = v['op']['rows']
        print(vk, 'op', rows[0]['p'] if rows else None, '->', rows[-1]['p'] if rows else None, '| events', len(v['events']),
              '| fin', len(v['fin']), '| basket', len(v['basket']))
        for e in v['events']:
            print('  ', e['type'], e['first_period'], 'sig', e['signal_period'], e['signal_known'], '| B', e['B'].get('status'), e['B'].get('date'))
    for it in out['validation']['items']:
        print('  val', it['view'], it['indicator'], it['target'], 'lag', it['lag_m'], 'r', it['corr'], 'n', it['n'], 'p_adj', it['p_adj'], it['verdict'])
    for n in out['data_quality']['notes']:
        print('  note:', n)


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv or argv[0].startswith('-'):
        raise SystemExit(__doc__)
    key = argv[0]
    as_of = argv[argv.index('--as-of') + 1] if '--as-of' in argv else None
    out = build(load_config(key), as_of=as_of)
    summary(out)
    if as_of and '--check' not in argv:
        raise SystemExit('--as-of chỉ dùng với --check (không ghi file)')
    errs = check_output(out)
    if '--check' in argv:
        print('CHECK', 'FAIL ' + '; '.join(errs) if errs else 'OK')
        raise SystemExit(1 if errs else 0)
    print(write_output(key, out))


if __name__ == '__main__':
    main()
