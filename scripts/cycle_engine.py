"""Engine chu kỳ ngành dùng chung (Điện trước, Thép sau).

Hàm thuần, không đọc file: nhận chuỗi đã chuẩn hóa, trả kết quả JSON-able.
Quy ước chung (ghi lại trong meta của từng ngành):
- Kỳ tháng 'YYYY-MM', kỳ quý 'YYYYQn', ngày 'YYYY-MM-DD'.
- Thiếu số là None, không bao giờ thay bằng 0, không nội suy qua kỳ trống.
- Tăng trưởng 3 tháng = tổng 3 tháng / tổng đúng 3 tháng cùng kỳ năm trước - 1; hai cửa sổ phải đủ.
- Pha dựa trên dấu của tăng trưởng (g) và hướng thay đổi so với `lag` kỳ trước (d = g_t - g_{t-lag}, đơn vị điểm %/100).
- Vùng chết (deadband) theo thang robust: ngưỡng = k x MAD của g và của d chỉ fit trên dữ liệu ĐẾN kỳ đang xét (expanding,
  không dùng tương lai); |d| trong vùng chết -> pha 'stable' (Ổn định) dù g cao hay thấp.
  'stable' trung tính với chuỗi xác nhận (không reset); chỉ thiếu số ('unclear') mới cắt chuỗi.
- Ngày tín hiệu = ngày thông tin của kỳ đủ xác nhận; vào lệnh tại giá đóng cửa phiên giao dịch đầu tiên SAU ngày đó.
"""
from __future__ import annotations

import bisect
import datetime as dt
from typing import Callable, Iterable

PHASES = {
    'recovery': 'Phục hồi',
    'expansion': 'Mở rộng',
    'slowdown': 'Giảm tốc',
    'contraction': 'Suy giảm',
    'stable': 'Ổn định',
    'unclear': 'Chưa rõ pha',
}
IMPROVING = {'recovery', 'expansion'}
WORSENING = {'slowdown', 'contraction'}


# ---------- kỳ ----------
def month_add(p: str, n: int) -> str:
    y, m = map(int, p.split('-'))
    k = y * 12 + (m - 1) + n
    return f'{k // 12}-{k % 12 + 1:02d}'


def q_add(q: str, n: int) -> str:
    y, k = int(q[:4]), int(q[5]) - 1 + n
    return f'{y + k // 4}Q{k % 4 + 1}'


def q_end(q: str) -> str:
    y, n = int(q[:4]), int(q[5])
    return dt.date(y, n * 3, [31, 30, 30, 31][n - 1]).isoformat()


def month_end(p: str) -> str:
    y, m = map(int, p.split('-'))
    nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
    return (nxt - dt.timedelta(days=1)).isoformat()


def add_months_date(d: str, n: int) -> str:
    x = dt.date.fromisoformat(d)
    k = x.year * 12 + x.month - 1 + n
    y, m = k // 12, k % 12 + 1
    last = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)).day
    return dt.date(y, m, min(x.day, last)).isoformat()


# ---------- tăng trưởng ----------
def growth(cur, base, min_base=None):
    """Tăng trưởng an toàn: None khi thiếu, nền <= 0 hoặc nền quá nhỏ."""
    if cur is None or base is None or base <= 0:
        return None
    if min_base is not None and base < min_base:
        return None
    return cur / base - 1


def roll_sum(series: dict, n: int, step: Callable[[str, int], str]) -> dict:
    """Tổng n kỳ liền kề; kỳ nào thiếu thì cửa sổ đó None (không ghép qua kỳ trống)."""
    out = {}
    for p in series:
        ks = [step(p, -i) for i in range(n)]
        vals = [series.get(k) for k in ks]
        out[p] = None if any(v is None for v in vals) else sum(vals)
    return out


def yoy(series: dict, lag: int, step) -> dict:
    return {p: growth(v, series.get(step(p, -lag))) for p, v in series.items()}


# ---------- pha ----------
# Cấu hình vùng chết mặc định (chốt TRƯỚC khi xem kết quả backtest; ghi vào config của output):
#   k_g = k_d = 0,5 x MAD (MAD chưa nhân 1,4826 nên 0,5 x MAD ~ 0,34 sigma nếu phân phối chuẩn): đủ rộng để bỏ nhiễu
#   dao động quanh 0 của d (khoảng một phần tư số tháng ở trạng thái Ổn định), hẹp hơn 1 sigma để không nuốt các
#   chuyển pha thật; min_n = 12 quan sát (một năm) trước khi tin MAD, trước đó dùng ngưỡng cấu hình (fallback).
DEADBAND_DEFAULT = {'method': 'mad', 'k_g': 0.5, 'k_d': 0.5, 'min_n': 12, 'floor_g': 0.0, 'floor_d': 0.0}


def _median(xs):
    xs = sorted(xs)
    n = len(xs)
    return xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2


def mad(xs):
    """Median absolute deviation (chưa chuẩn hóa) của xs; None nếu rỗng."""
    if not xs:
        return None
    m = _median(xs)
    return _median([abs(x - m) for x in xs])


def deadband_from_history(g_hist, d_hist, spec, fallback_g=0.01, fallback_d=0.01):
    """Ngưỡng (db_g, db_d, method) chỉ từ lịch sử g, d ĐẾN kỳ đang xét.

    spec['method'] == 'fixed': ngưỡng kinh tế khai trong config ngành (spec['g'], spec['d']).
    spec['method'] == 'mad'  : max(floor, k x MAD) khi đủ min_n quan sát d; chưa đủ -> ngưỡng cấu hình (fallback), method 'config_fallback'.
    """
    spec = {**DEADBAND_DEFAULT, **(spec or {})}
    if spec['method'] == 'fixed':
        return spec.get('g', fallback_g), spec.get('d', fallback_d), 'fixed'
    if len(d_hist) < spec['min_n'] or len(g_hist) < spec['min_n']:
        return fallback_g, fallback_d, 'config_fallback'
    return (max(spec['floor_g'], spec['k_g'] * mad(g_hist)), max(spec['floor_d'], spec['k_d'] * mad(d_hist)), 'mad_expanding')


def classify(g, d, band_g=0.01, band_d=0.01, db_g=None, db_d=None):
    """Pha từ tăng trưởng g và thay đổi d.

    Chế độ cũ (db_d is None): dao động quá nhỏ (cả |g| < band_g và |d| < band_d) -> 'unclear'. Giữ để đọc/so dữ liệu cũ.
    Chế độ vùng chết (db_d không None): thiếu g/d -> 'unclear'; |d| <= db_d -> 'stable' (Ổn định, dù g cao hay thấp);
    còn lại 4 pha theo dấu g và dấu d. db_g chỉ được ghi lại (|g| <= db_g: ranh giới Mở rộng/Phục hồi hay Giảm tốc/Suy giảm mơ hồ)
    nhưng KHÔNG đổi pha vì chế độ up/down chỉ phụ thuộc dấu d: cho g gần 0 thành 'unclear' sẽ mất tín hiệu mà không có lý do.
    """
    if g is None or d is None:
        return 'unclear'
    if db_d is None:
        if abs(g) < band_g and abs(d) < band_d:
            return 'unclear'
    else:
        if abs(d) <= db_d:
            return 'stable'
    if g >= 0:
        return 'expansion' if d > 0 else 'slowdown'
    return 'recovery' if d > 0 else 'contraction'


def regime(phase):
    return 'up' if phase in IMPROVING else 'down' if phase in WORSENING else None


def phase_path(periods: list, g: dict, lag: int, step, known: dict, confirm: int = 2,
               band_g=0.01, band_d=0.01, deadband=None) -> tuple[list, list]:
    """Trả (dòng pha theo kỳ, danh sách sự kiện chuyển chế độ đã xác nhận).

    Chế độ 'up' = Phục hồi/Mở rộng (đà cải thiện), 'down' = Giảm tốc/Suy giảm. 'stable' là TRUNG TÍNH: không thuộc chế độ nào
    nhưng KHÔNG cắt chuỗi xác nhận (tháng Ổn định nằm giữa hai tháng cùng chế độ thì chuỗi vẫn tiếp tục, không tính vào bộ đếm
    `confirm`; hai bên khác chế độ thì chuỗi đặt lại = chuyển pha). 'unclear' (thiếu số) vẫn cắt chuỗi.
    Chuỗi chỉ dùng kỳ <= kỳ đang xét (PIT). Không xóa chế độ đã xác nhận trước đó.
    Sự kiện chỉ ghi khi chế độ mới giữ `confirm` kỳ liên tiếp; ngày tín hiệu là ngày
    thông tin của kỳ thứ `confirm`. Nhiều kỳ liên tiếp cùng chế độ chỉ là một sự kiện.
    deadband=None: ngưỡng cố định band_g/band_d (hành vi cũ). deadband=dict: vùng chết robust (xem deadband_from_history);
    mỗi dòng có thêm 'deadband': {g, d, method} đã dùng cho kỳ đó.
    """
    rows, events = [], []
    cur = None  # chế độ đã xác nhận
    run_reg, run = None, []
    g_hist, d_hist = [], []
    for p in periods:
        gp = g.get(p)
        prev = g.get(step(p, -lag))
        d = None if gp is None or prev is None else gp - prev
        db = None
        if deadband is None:
            ph = classify(gp, d, band_g, band_d)
        else:
            if gp is not None:
                g_hist.append(gp)
            if d is not None:
                d_hist.append(d)
            dg, dd, meth = deadband_from_history(g_hist, d_hist, deadband, band_g, band_d)
            db = {'g': dg, 'd': dd, 'method': meth}
            ph = classify(gp, d, band_g, band_d, dg, dd)
        rg = regime(ph)
        if rg is None:
            if ph != 'stable':  # stable trung tính: giữ nguyên chuỗi xác nhận đang chạy
                run_reg, run = None, []
        elif rg == run_reg:
            run.append(p)
        else:
            run_reg, run = rg, [p]
        confirmed_now = False
        if rg is not None and len(run) == confirm and rg != cur:
            sig_p = run[-1]
            events.append({
                'type': 'upturn' if rg == 'up' else 'downturn',
                'from': cur,
                'first_period': run[0],
                'signal_period': sig_p,
                'signal_known': known.get(sig_p),
                'phase_at_signal': ph,
                'g_at_signal': gp,
                'd_at_signal': d,
            })
            cur = rg
            confirmed_now = True
        row = {'p': p, 'g': gp, 'd': d, 'phase': ph, 'regime': cur, 'signal': confirmed_now}
        if db is not None:
            row['deadband'] = db
        rows.append(row)
    return rows, events


# ---------- giá ----------
class Prices:
    """Chuỗi giá đóng cửa theo phiên; tra cứu theo ngày bằng bisect."""

    def __init__(self, rows: Iterable):
        rows = sorted((d, v) for d, v in rows if v is not None and v > 0)
        self.dates = [d for d, _ in rows]
        self.vals = [v for _, v in rows]
        self.ix = {d: i for i, d in enumerate(self.dates)}

    def on_or_before(self, d):
        i = bisect.bisect_right(self.dates, d) - 1
        return None if i < 0 else i

    def after(self, d):
        """Phiên đầu tiên SAU ngày d."""
        i = bisect.bisect_right(self.dates, d)
        return None if i >= len(self.dates) else i


def equal_weight_basket(calendar: list, prices: dict, members: Callable[[str], list],
                        rebalance_months=(1, 4, 7, 10), base=100.0) -> tuple[list, list]:
    """Rổ tỷ trọng đều, tái cân bằng đầu mỗi quý theo giá đóng cửa phiên tái cân bằng.

    - Giữa hai lần tái cân bằng tỷ trọng trôi theo giá (buy-and-hold số cổ phiếu).
    - Ngày một mã không có giá (ngừng giao dịch): giữ giá đóng cửa gần nhất.
    - Mã chỉ vào rổ ở lần tái cân bằng đầu tiên mà nó đã có giá ít nhất 20 phiên.
    Trả (chuỗi [date, index], nhật ký tái cân bằng).
    """
    out, log = [], []
    last_px = {}
    first_seen = {}
    shares = {}
    nav = base
    last_rb_key = None
    for d in calendar:
        for t, s in prices.items():
            i = s.ix.get(d)
            if i is not None:
                last_px[t] = s.vals[i]
                first_seen.setdefault(t, 0)
                first_seen[t] += 1
        if shares:
            nav = sum(n * last_px[t] for t, n in shares.items())
        key = (d[:4], int(d[5:7]))
        is_rb_month = key[1] in rebalance_months
        if (not shares) or (is_rb_month and key != last_rb_key):
            elig = [t for t in members(d) if t in last_px and first_seen.get(t, 0) >= 20]
            if elig:
                w = nav / len(elig)
                shares = {t: w / last_px[t] for t in elig}
                log.append({'date': d, 'tickers': sorted(elig)})
                last_rb_key = key if is_rb_month else last_rb_key
                if not is_rb_month:
                    last_rb_key = None
        if shares:
            out.append([d, round(nav, 4)])
    return out, log


# Chi phí giao dịch tham chiếu cho lợi suất sự kiện (bản *_net): mua = phí 0,15% + nửa spread 0,2%; bán = thêm thuế bán 0,1%. Giả định, chưa đo bằng sổ lệnh.
EVENT_COST = {'buy': 0.0015 + 0.002, 'sell': 0.0015 + 0.001 + 0.002,
              'note': 'phí môi giới 0,15%/chiều, thuế bán 0,1%, nửa spread 0,2% (nhóm GTGD 5-20 tỷ; giả định như cycle_research.default_trade_cost)'}


def path_stats(idx: Prices, bench: Prices, start_d: str, months: int, cost: dict | None = None):
    """Lợi suất rổ, benchmark, chênh lệch (đ.p.) và sụt giảm lớn nhất từ phiên vào lệnh.

    Vào lệnh tại phiên đầu tiên SAU start_d; kết thúc tại phiên cuối cùng <= start_d + months.
    Chưa đủ thời gian nắm giữ thì trả None (không cắt ngắn).
    cost = {'buy': .., 'sell': ..} (tỷ lệ mỗi chiều): thêm ret_net / excess_net_pp (mua đầu kỳ, bán cuối kỳ); khóa gộp phí ret / excess_pp giữ nguyên.
    """
    i0 = idx.after(start_d)
    if i0 is None:
        return None
    entry_d = idx.dates[i0]
    end_d = add_months_date(entry_d, months)
    if idx.dates[-1] < end_d:
        return None
    i1 = idx.on_or_before(end_d)
    b0, b1 = bench.on_or_before(entry_d), bench.on_or_before(idx.dates[i1])
    r = idx.vals[i1] / idx.vals[i0] - 1
    rb = None if b0 is None or b1 is None else bench.vals[b1] / bench.vals[b0] - 1
    peak, mdd = idx.vals[i0], 0.0
    for v in idx.vals[i0:i1 + 1]:
        peak = max(peak, v)
        mdd = min(mdd, v / peak - 1)
    out = {'entry': entry_d, 'end': idx.dates[i1], 'ret': r, 'bench': rb,
           'excess_pp': None if rb is None else (r - rb) * 100, 'mdd': mdd}
    if cost:
        rn = (1 - cost['buy']) * (1 + r) * (1 - cost['sell']) - 1
        out['ret_net'] = rn
        out['excess_net_pp'] = None if rb is None else (rn - rb) * 100
    return out


def pre_return(idx: Prices, bench: Prices, d: str, months: int = 3):
    """Lợi suất `months` tháng TRƯỚC tín hiệu (tới phiên cuối cùng <= ngày tín hiệu)."""
    i1 = idx.on_or_before(d)
    i0 = idx.on_or_before(add_months_date(d, -months))
    if i0 is None or i1 is None or i0 == i1:
        return None
    r = idx.vals[i1] / idx.vals[i0] - 1
    b0 = bench.on_or_before(idx.dates[i0])
    b1 = bench.on_or_before(idx.dates[i1])
    rb = None if b0 is None or b1 is None else bench.vals[b1] / bench.vals[b0] - 1
    return {'ret': r, 'bench': rb, 'excess_pp': None if rb is None else (r - rb) * 100}


def early_vs_wait(idx: Prices, a_date: str, b_date, horizon=6, cash_rate=0.0, cost: dict | None = None):
    """So sánh cùng ngày kết thúc: sớm nắm rổ từ A; chờ giữ tiền tới B rồi nắm tới A+horizon.

    Nếu B không có hoặc rơi sau ngày kết thúc: chiến lược chờ giữ tiền cả kỳ.
    cash_rate: lợi suất năm của tiền chờ (mặc định 0, cổ tức theo giá điều chỉnh).
    cost = {'buy', 'sell'} (tỷ lệ mỗi chiều): thêm early_net / wait_net / diff_pp_net / cost; các khóa early / wait / diff_pp là bản GỘP phí (không trừ), giữ nguyên.
    Phía chờ chỉ chịu phí khi thực sự vào lệnh (wait_entry khác None); giữ tiền cả kỳ không phí.
    """
    i0 = idx.after(a_date)
    if i0 is None:
        return None
    entry = idx.dates[i0]
    end = add_months_date(entry, horizon)
    if idx.dates[-1] < end:
        return None
    i_end = idx.on_or_before(end)
    early = idx.vals[i_end] / idx.vals[i0] - 1
    wait_entry = None
    if b_date:
        ib = idx.after(max(b_date, a_date))
        if ib is not None and idx.dates[ib] <= idx.dates[i_end]:
            wait_entry = idx.dates[ib]
    if wait_entry:
        days_cash = (dt.date.fromisoformat(wait_entry) - dt.date.fromisoformat(entry)).days
        cash = (1 + cash_rate) ** (days_cash / 365) - 1
        wait = (1 + cash) * (idx.vals[i_end] / idx.vals[idx.ix[wait_entry]]) - 1
    else:
        days_cash = (dt.date.fromisoformat(idx.dates[i_end]) - dt.date.fromisoformat(entry)).days
        wait = (1 + cash_rate) ** (days_cash / 365) - 1
    out = {'entry': entry, 'end': idx.dates[i_end], 'wait_entry': wait_entry,
           'early': early, 'wait': wait, 'diff_pp': (early - wait) * 100}
    if cost:
        early_n = (1 - cost['buy']) * (1 + early) * (1 - cost['sell']) - 1
        wait_n = (1 - cost['buy']) * (1 + wait) * (1 - cost['sell']) - 1 if wait_entry else wait
        out.update({'early_net': early_n, 'wait_net': wait_n, 'diff_pp_net': (early_n - wait_n) * 100,
                    'cost': {'buy': cost['buy'], 'sell': cost['sell']}})
    return out


def max_drawdown(vals):
    peak, mdd = None, 0.0
    for v in vals:
        peak = v if peak is None else max(peak, v)
        mdd = min(mdd, v / peak - 1)
    return mdd


def summarize(values):
    xs = sorted(v for v in values if v is not None)
    if not xs:
        return {'n': 0}
    n = len(xs)
    med = xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2
    return {'n': n, 'median': med, 'min': xs[0], 'max': xs[-1]}
