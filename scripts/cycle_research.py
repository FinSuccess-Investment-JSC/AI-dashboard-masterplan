"""Engine nghiên cứu cổ phiếu cho tab Chu kỳ ngành (dùng chung, Điện trước).

Hàm thuần, không đọc file, không tải mạng: builder chuẩn hóa dữ liệu rồi truyền vào.
Bổ sung cho `cycle_engine.py` (pha, tín hiệu, rổ tỷ trọng đều theo adClose).

QUY ƯỚC DỮ LIỆU ĐẦU VÀO
- `calendar`: list ngày 'YYYY-MM-DD' tăng dần = phiên của thị trường (lấy theo VN-Index).
- `bars` của một mã: list [ngày, close, volume, value] (close thô theo đơn vị giá của nguồn, VNDirect = nghìn đồng;
  volume = số cổ phiếu khớp; value = GTGD theo ĐỒNG). Thiếu volume/value thì để None hoặc chỉ truyền [ngày, close].
  Phiên có trong calendar mà không có bar = không giao dịch (giá giữ nguyên để định giá, KHÔNG giao dịch được).
  Bar có volume = 0 cũng là không giao dịch.
- `actions`: list dict {'ex_date', 'kind': 'cash'|'bonus'|'split'|'rights', 'cash' (đơn vị giá/cp cũ),
  'ratio' (cp mới / cp cũ, ví dụ 100:5 -> 0.05), 'price' (giá mua quyền, đơn vị giá)}. Dùng
  `normalize_vnd_events` để đổi từ events VNDirect.
- `shares`: list [ngày biết, số cp lưu hành] point-in-time (có thể derived; ghi `shares_source`).
- `free_float`: list [ngày biết, tỷ lệ 0..1] point-in-time; thiếu thì vốn hóa là vốn hóa thường.
- Thiếu số là None, không thay bằng 0 (trừ GTGD phiên không giao dịch = 0 đồng, đúng nghĩa).

GIẢ ĐỊNH CHÍNH (được trả kèm kết quả qua ASSUMPTIONS)
- Không có lãi suất phi rủi ro: Rf = 0.
- Lợi suất bất thường: AR_t = (R_t - Rf) - beta_hat * (R_m,t - Rf) (KHÔNG trừ alpha_hat); CAR = tổng AR ngày.
- Beta chỉ ước lượng từ dữ liệu có ngày < ngày đánh giá.
"""
from __future__ import annotations

import bisect
import datetime as dt
import itertools
import math
import statistics as st
from typing import Callable, Iterable

import cycle_engine as ce

ASSUMPTIONS = {
    'rf': 'Không có chuỗi lãi suất phi rủi ro: Rf = 0 (lợi suất vượt = lợi suất thô).',
    'abnormal': 'AR = (R - Rf) - beta_hat x (R_m - Rf), không trừ alpha_hat; CAR = tổng AR theo ngày (cộng, không lũy kế nhân).',
    'beta': 'Beta ước lượng chỉ từ phiên có ngày < ngày đánh giá (không gồm chính ngày đánh giá).',
    'price_return': 'Price return: giá đóng cửa thô điều chỉnh chia tách/thưởng/cổ tức cổ phiếu/quyền mua theo ngày GDKHQ, KHÔNG cộng cổ tức tiền.',
    'total_return': 'Total return: như price return và cộng cổ tức tiền, tái đầu tư tại giá đóng cửa ngày GDKHQ (R = (P_t/f + D)/P_{t-1} - 1).',
    'rights': 'Quyền mua: hệ số giá lý thuyết TERP = (P + r*S)/(1+r) so với P (không vượt 1); giả định trung tính giá trị.',
    'benchmark': 'VN-Index là chỉ số giá: chỉ so price return với VN-Index; total return trả riêng, gắn cờ benchmark_mismatch.',
    'stale': 'Phiên không giao dịch: giá giữ nguyên để định giá (mark-to-market) nhưng không khớp lệnh được.',
    'liquidity_median': 'Trung vị GTGD n phiên tính cả phiên không giao dịch là 0 đồng (bảo thủ).',
    'cash': 'Tiền mặt lãi 0%.',
}

COSTS = {
    'fee': 0.0015,          # phí môi giới mỗi chiều
    'sell_tax': 0.001,      # thuế bán
    # nửa spread + trượt giá proxy theo trung vị GTGD 60 phiên (đồng): giả định, chưa đo bằng sổ lệnh
    'spread_tiers': [(20e9, 0.0010), (5e9, 0.0020), (1e9, 0.0035), (0.0, 0.0060)],
    'spread_unknown': 0.0060,  # thiếu dữ liệu thanh khoản: dùng nhóm kém nhất
    'tick_floor': True,     # nửa spread không nhỏ hơn nửa bước giá HOSE / giá
    'impact_y': 1.0,        # tác động giá = Y x sigma_ngày x sqrt(khối lượng khớp / GTGD phiên)
    'sigma_lookback': 60,
    'sigma_default': 0.02,
}
COST_NOTE = ('Phí môi giới 0,15%/chiều; thuế bán 0,1%; nửa spread/trượt giá theo nhóm trung vị GTGD 60 phiên '
             '(≥20 tỷ 0,10%; 5–20 tỷ 0,20%; 1–5 tỷ 0,35%; <1 tỷ hoặc thiếu số 0,60%; không thấp hơn nửa bước giá HOSE); '
             'tác động giá = 1,0 × độ lệch chuẩn lợi suất ngày 60 phiên × căn bậc hai(tỷ lệ tham gia phiên). '
             'Các mức spread là giả định proxy, chưa đo từ sổ lệnh.')


# ======================================================================
# tiện ích
# ======================================================================
def _after(dates, d):
    i = bisect.bisect_right(dates, d)
    return None if i >= len(dates) else i


def _on_or_before(dates, d):
    i = bisect.bisect_right(dates, d) - 1
    return None if i < 0 else i


def _cut(dates, asof):
    """Số phần tử có ngày <= asof (asof None = toàn bộ)."""
    return len(dates) if asof is None else bisect.bisect_right(dates, asof)


def _median(xs):
    xs = sorted(x for x in xs if x is not None)
    if not xs:
        return None
    n = len(xs)
    return xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2


def _mean(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def rets_from_levels(levels):
    """Lợi suất ngày từ chuỗi mức (None khi thiếu một trong hai phiên)."""
    out = [None]
    for a, b in zip(levels, levels[1:]):
        out.append(None if a is None or b is None or a <= 0 else b / a - 1)
    return out


def max_drawdown(vals):
    return ce.max_drawdown([v for v in vals if v is not None]) if any(v is not None for v in vals) else None


def stats(values):
    xs = [v for v in values if v is not None]
    if not xs:
        return {'n': 0, 'mean': None, 'median': None, 'pos_share': None, 'min': None, 'max': None}
    return {'n': len(xs), 'mean': sum(xs) / len(xs), 'median': _median(xs),
            'pos_share': sum(1 for x in xs if x > 0) / len(xs), 'min': min(xs), 'max': max(xs)}


# ======================================================================
# 1. dữ liệu mã, sự kiện doanh nghiệp, lợi suất
# ======================================================================
def normalize_vnd_events(raw: Iterable[dict], price_unit: float = 1000.0) -> list:
    """Đổi events VNDirect finfo -> actions chuẩn. effectiveDate = ngày GDKHQ.

    DIVIDEND -> cash (dividend đồng/cp / price_unit); STOCKDIV, KINDDIV -> bonus (ratio %/100);
    ISSUE -> rights (ratio %/100, price/price_unit); SPLIT (nếu có) -> split. ADPAYDATE, LISTED,
    updateListed không đổi giá (chỉ là thông tin ngày trả/số cp) -> bỏ qua.
    """
    out, seen = [], set()
    for e in raw or []:
        t, d = e.get('type'), e.get('effectiveDate')
        if not d:
            continue
        d = d[:10]
        if t == 'DIVIDEND' and e.get('dividend'):
            a = {'ex_date': d, 'kind': 'cash', 'cash': float(e['dividend']) / price_unit}
        elif t in ('STOCKDIV', 'KINDDIV') and e.get('ratio'):
            a = {'ex_date': d, 'kind': 'bonus', 'ratio': float(e['ratio']) / 100}
        elif t == 'ISSUE' and e.get('ratio') and e.get('price') is not None:
            a = {'ex_date': d, 'kind': 'rights', 'ratio': float(e['ratio']) / 100, 'price': float(e['price']) / price_unit}
        elif t == 'SPLIT' and e.get('ratio'):
            a = {'ex_date': d, 'kind': 'split', 'ratio': float(e['ratio']) / 100}
        else:
            continue
        key = tuple(sorted(a.items()))
        if key in seen:
            continue
        seen.add(key)
        a['src'] = t
        out.append(a)
    return sorted(out, key=lambda x: x['ex_date'])


ROUND_RATIOS = (0.05, 0.08, 0.10, 0.12, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.50, 0.60, 1.00)


def infer_actions_from_adclose(price_rows: Iterable, actions: Iterable = (), tol: float = 0.002,
                               match_sessions: int = 3, round_tol: float = 0.001, max_cash_yield: float = 0.15) -> tuple:
    """Bù sự kiện thiếu (events VNDirect chỉ phủ khoảng 2022+) từ bước nhảy hệ số adClose/close.

    price_rows: [ngày, close, adClose]. Hệ số phiên b so a: f = (ad_b/c_b)/(ad_a/c_a). |f-1| > tol mà không có sự kiện
    đã biết trong ±match_sessions phiên -> sự kiện suy luận tại phiên b:
      - f gần 1+r với r tròn (ROUND_RATIOS, sai số tương đối ≤ round_tol) -> 'bonus' r;
      - ngược lại, tỷ suất tiền ngầm định 1-1/f ≤ max_cash_yield -> 'cash' D = close_a × (1-1/f) (kiểu VNDirect (P-D)/P);
      - còn lại -> 'bonus' r = f-1.
    Loại sự kiện là SUY LUẬN (tiền hay cổ phiếu không phân biệt được chắc chắn từ adClose): total return đúng theo adClose,
    price return có thể lệch nếu đoán sai loại. f < 1 - tol (adClose tăng ngược) -> ghi 'unexplained', không áp.
    Trả (actions đã gộp, danh sách suy luận, danh sách không giải thích được).
    """
    rows = [r for r in price_rows if r[1] and r[2]]
    known = sorted(actions or [], key=lambda a: a['ex_date'])
    kd = [a['ex_date'] for a in known]
    dates = [r[0] for r in rows]
    inferred, unexplained = [], []
    for k in range(1, len(rows)):
        a, b = rows[k - 1], rows[k]
        f = (b[2] / b[1]) / (a[2] / a[1])
        if abs(f - 1) <= tol:
            continue
        lo = dates[max(0, k - match_sessions)]
        hi = dates[min(len(dates) - 1, k + match_sessions)]
        j = bisect.bisect_left(kd, lo)
        if j < len(kd) and kd[j] <= hi:
            continue
        if f < 1:
            unexplained.append({'date': b[0], 'factor': f})
            continue
        rr = next((r for r in ROUND_RATIOS if abs(f / (1 + r) - 1) <= round_tol), None)
        if rr is not None:
            act = {'ex_date': b[0], 'kind': 'bonus', 'ratio': rr}
        elif 1 - 1 / f <= max_cash_yield:
            act = {'ex_date': b[0], 'kind': 'cash', 'cash': a[1] * (1 - 1 / f)}
        else:
            act = {'ex_date': b[0], 'kind': 'bonus', 'ratio': f - 1}
        act.update({'src': 'adClose', 'inferred': True, 'factor': f})
        inferred.append(act)
    merged = sorted(list(known) + inferred, key=lambda a: a['ex_date'])
    return merged, inferred, unexplained


class Ticker:
    """Một mã căn theo calendar: giá thô (giữ nguyên phiên không có bar), cờ giao dịch, GTGD, hai chuỗi mức lợi suất.

    Thuộc tính (list dài = len(calendar)):
      close   giá thô, None trước phiên đầu tiên
      has_bar có bản ghi giá phiên đó
      traded  True/False; None = có bar nhưng không có volume/value (không biết)
      value   GTGD (đồng): 0 phiên không giao dịch, None không biết
      lv_p    mức price return (bắt đầu = close phiên đầu); lv_t mức total return
    """

    def __init__(self, calendar: list, bars: Iterable, actions: Iterable = (), shares=None, free_float=None,
                 listed: str | None = None, delisted: str | None = None, price_unit: float = 1000.0,
                 shares_source: str | None = None, name: str | None = None):
        self.name = name
        self.cal = calendar
        self.price_unit = price_unit
        n = len(calendar)
        pos = {d: i for i, d in enumerate(calendar)}
        self.close = [None] * n
        self.has_bar = [False] * n
        self.traded = [False] * n
        self.value = [None] * n
        self.off_calendar = 0
        for row in bars:
            d, c = row[0], row[1]
            vol = row[2] if len(row) > 2 else None
            val = row[3] if len(row) > 3 else None
            if c is None or c <= 0:
                continue
            i = pos.get(d)
            if i is None:
                self.off_calendar += 1
                continue
            self.close[i] = float(c)
            self.has_bar[i] = True
            if vol is None and val is None:
                self.traded[i] = None
                self.value[i] = None
            else:
                tr = (vol or 0) > 0 or (val or 0) > 0
                self.traded[i] = tr
                self.value[i] = float(val) if val is not None else (float(vol) * c * price_unit if vol else 0.0)
        bars_i = [i for i in range(n) if self.has_bar[i]]
        self.first_i = bars_i[0] if bars_i else None
        if listed and self.first_i is not None:
            li = bisect.bisect_left(calendar, listed)
            self.first_i = max(self.first_i, li) if li < n else None
        self.delist_i = None
        if delisted:
            k = _on_or_before(calendar, delisted)
            self.delist_i = k
        last = None
        for i in range(n):
            if self.first_i is None or i < self.first_i:
                self.close[i] = None
                self.traded[i] = False
                self.value[i] = None
                continue
            if self.delist_i is not None and i > self.delist_i:
                self.close[i] = None
                self.traded[i] = False
                self.value[i] = None
                continue
            if self.has_bar[i]:
                last = self.close[i]
            else:
                self.close[i] = last
                self.traded[i] = False
                self.value[i] = 0.0
        self.actions = sorted(actions or [], key=lambda a: a['ex_date'])
        self.shares = sorted(shares or [])
        self.shares_source = shares_source
        self.free_float = sorted(free_float or [])
        self._build_levels()

    def _build_levels(self):
        n = len(self.cal)
        self.lv_p, self.lv_t = [None] * n, [None] * n
        self.applied = []
        if self.first_i is None:
            return
        acts, ai = self.actions, 0
        while ai < len(acts) and acts[ai]['ex_date'] <= self.cal[self.first_i]:
            ai += 1  # sự kiện trước phiên đầu tiên đã nằm trong giá
        P = T = prev = None
        end = n if self.delist_i is None else self.delist_i + 1
        for i in range(self.first_i, end):
            d = self.cal[i]
            if prev is None:
                prev = self.close[i]
                P = T = prev
            elif self.has_bar[i]:
                c = self.close[i]
                f, D = 1.0, 0.0
                while ai < len(acts) and acts[ai]['ex_date'] <= d:
                    a = acts[ai]
                    ai += 1
                    k = a['kind']
                    if k in ('bonus', 'split'):
                        f *= 1 / (1 + a['ratio'])
                    elif k == 'rights':
                        pf = prev * f
                        r, s = a['ratio'], a['price']
                        f *= min(1.0, (pf + r * s) / ((1 + r) * pf))
                    elif k == 'cash':
                        D += a['cash']
                    self.applied.append({'date': d, 'ex_date': a['ex_date'], 'kind': k})
                P *= c / (prev * f)
                T *= (c / f + D) / prev
                prev = c
            self.lv_p[i], self.lv_t[i] = P, T

    def level(self, basis: str):
        return self.lv_t if basis == 'total' else self.lv_p

    def shares_at(self, d):
        k = bisect.bisect_right([x[0] for x in self.shares], d) - 1
        return None if k < 0 else self.shares[k][1]

    def ff_at(self, d):
        k = bisect.bisect_right([x[0] for x in self.free_float], d) - 1
        return None if k < 0 else self.free_float[k][1]

    def listed_sessions(self, i):
        if self.first_i is None or i < self.first_i or (self.delist_i is not None and i > self.delist_i):
            return 0
        return i - self.first_i + 1


def crosscheck_adclose(tk: Ticker, adclose_rows: Iterable, tol: float = 0.005, top: int = 15) -> dict:
    """So lợi suất ngày của total return tự dựng với tỷ số adClose VNDirect (cùng phiên có bar).

    VNDirect điều chỉnh cổ tức tiền kiểu nhân ((P-D)/P) còn ở đây cộng D tái đầu tư -> lệch nhỏ ở ngày GDKHQ là bình thường.
    """
    ad = {d: v for d, v in adclose_rows if v}
    pos = [i for i in range(len(tk.cal)) if tk.has_bar[i] and tk.lv_t[i] is not None and tk.cal[i] in ad]
    diffs = []
    for a, b in zip(pos, pos[1:]):
        r_own = tk.lv_t[b] / tk.lv_t[a] - 1
        r_ad = ad[tk.cal[b]] / ad[tk.cal[a]] - 1
        r_pr = tk.lv_p[b] / tk.lv_p[a] - 1
        diffs.append((abs(r_own - r_ad), tk.cal[b], r_own, r_ad, r_pr))
    if not diffs:
        return {'n': 0}
    i0, i1 = pos[0], pos[-1]
    cum_own = tk.lv_t[i1] / tk.lv_t[i0] - 1
    cum_ad = ad[tk.cal[i1]] / ad[tk.cal[i0]] - 1
    cum_pr = tk.lv_p[i1] / tk.lv_p[i0] - 1
    over = sorted((x for x in diffs if x[0] > tol), reverse=True)
    return {'n': len(diffs), 'max_abs_diff': max(x[0] for x in diffs), 'mean_abs_diff': sum(x[0] for x in diffs) / len(diffs),
            'n_over_tol': len(over), 'tol': tol,
            'over_tol': [{'date': d, 'own_total': ro, 'adclose': ra, 'own_price': rp} for _, d, ro, ra, rp in over[:top]],
            'span': [tk.cal[i0], tk.cal[i1]], 'cum_total': cum_own, 'cum_adclose': cum_ad, 'cum_price': cum_pr,
            'cum_diff_pp': (cum_own - cum_ad) * 100,
            'note': 'adClose VNDirect điều chỉnh cổ tức tiền theo hệ số (P-D)/P; total return ở đây cộng D tái đầu tư.'}


def compare_to_index(dates: list, price_level: list, total_level: list, bench_level: list, start: str, end: str) -> dict:
    """Lợi suất [phiên <= start, phiên <= end]: price return so VN-Index; total return trả riêng (không có benchmark TR)."""
    i0, i1 = _on_or_before(dates, start), _on_or_before(dates, end)
    if i0 is None or i1 is None or i1 <= i0:
        return None

    def r(lv):
        return None if lv is None or lv[i0] is None or lv[i1] is None else lv[i1] / lv[i0] - 1
    rp, rt, rb = r(price_level), r(total_level), r(bench_level)
    return {'start': dates[i0], 'end': dates[i1], 'price_ret': rp, 'bench_ret': rb,
            'excess_pp_price': None if rp is None or rb is None else (rp - rb) * 100,
            'total_ret': rt, 'dividend_pp': None if rt is None or rp is None else (rt - rp) * 100,
            'benchmark_mismatch_total': True,
            'note': 'VN-Index là chỉ số giá; total return không có benchmark cùng loại nên không tính chênh lệch.'}


# ======================================================================
# 2. thanh khoản
# ======================================================================
def liquidity(tk: Ticker, i: int, windows=(20, 60, 120)) -> dict:
    """Thanh khoản tại phiên i, chỉ dùng phiên <= i. Phiên không giao dịch tính GTGD 0.

    Trả median_value{n}, trade_freq{n}, stale_share{n} (= 1 - trade_freq), complete{n} (đủ n phiên niêm yết),
    listed_sessions, known (đủ dữ liệu khối lượng/GTGD trong cửa sổ lớn nhất).
    """
    out = {'listed_sessions': tk.listed_sessions(i), 'median_value': {}, 'trade_freq': {}, 'stale_share': {},
           'complete': {}, 'known': True}
    if out['listed_sessions'] == 0:
        out['known'] = False
        return out
    for n in windows:
        lo = max(tk.first_i, i - n + 1)
        vals = tk.value[lo:i + 1]
        trd = tk.traded[lo:i + 1]
        if any(v is None for v in vals) or any(t is None for t in trd):
            out['median_value'][n] = out['trade_freq'][n] = out['stale_share'][n] = None
            out['known'] = False
        else:
            out['median_value'][n] = _median(vals)
            f = sum(1 for t in trd if t) / len(trd)
            out['trade_freq'][n], out['stale_share'][n] = f, 1 - f
        out['complete'][n] = (i - lo + 1) >= n
    return out


def liquidity_table(tickers: dict, asof: str, windows=(20, 60, 120)) -> dict:
    i = _on_or_before(next(iter(tickers.values())).cal, asof)
    return {t: liquidity(tk, i, windows) for t, tk in tickers.items()} if i is not None else {}


def aggregate_value(tickers: dict, members: Callable[[str], list], calendar: list) -> list:
    """GTGD cộng của các mã trong rổ mỗi phiên (None nếu có mã thiếu số)."""
    out = []
    for i, d in enumerate(calendar):
        s, ok = 0.0, False
        for t in members(d):
            tk = tickers.get(t)
            if tk is None or tk.listed_sessions(i) == 0:
                continue
            v = tk.value[i]
            if v is None:
                ok = False
                s = None
                break
            s += v
            ok = True
        out.append(s if ok else None)
    return out


# ======================================================================
# 3. rổ
# ======================================================================
LIQ_DEFAULT = {'min_value': 1e9, 'lookback': 60, 'min_freq': 0.95, 'freq_lookback': 60, 'min_listed': 120}

LIQW_LOOKBACK = 60

PRESETS = {
    'equal_weight': {'weighting': 'ew', 'liq_filter': None, 'cap_limit': None},
    'cap_weighted': {'weighting': 'cap', 'liq_filter': None, 'cap_limit': None},
    'liquidity_adjusted': {'weighting': 'cap', 'liq_filter': LIQ_DEFAULT, 'cap_limit': 0.30},
}


def _formula(weighting, liq, cap_limit, rebalance, basis, use_ff):
    w = {'ew': 'w_i = 1/N (tỷ trọng đều)',
         'cap': ('w_i = vốn hóa free-float_i / tổng' if use_ff else 'w_i = vốn hóa thường_i / tổng (giá thô × số cp lưu hành; không phải free-float)')
         + '; thiếu số cp của bất kỳ mã nào thì cả kỳ dùng 1/N và ghi cờ',
         'liqw': f'w_i = trung vị GTGD khớp lệnh {LIQW_LOOKBACK} phiên_i / tổng (phiên không giao dịch tính 0 đồng; '
                 'mã thanh khoản thấp nhận tỷ trọng nhỏ thay vì 1/N); chưa đủ dữ liệu GTGD của mọi mã thì cả kỳ dùng 1/N và ghi cờ'}[weighting]
    s = w
    if liq:
        s += (f"; chỉ mã có trung vị GTGD {liq['lookback']} phiên ≥ {liq['min_value'] / 1e9:g} tỷ đồng, "
              f"tần suất có giao dịch {liq['freq_lookback']} phiên ≥ {liq['min_freq']:.0%}, niêm yết ≥ {liq['min_listed']} phiên")
    if cap_limit:
        s += f"; trần {cap_limit:.0%}/mã, phần vượt trần để tiền mặt 0% (không phân bổ lại)"
    s += f"; tái cân bằng phiên đầu mỗi {'tháng' if rebalance == 'M' else 'quý'} bằng thông tin ≤ phiên đó; lợi suất {'total' if basis == 'total' else 'price'} return"
    return s


def build_basket(calendar: list, tickers: dict, members: Callable[[str], list], weighting: str = 'ew',
                 basis: str = 'price', rebalance: str = 'Q', liq_filter: dict | None = None,
                 cap_limit: float | None = None, use_free_float: bool = True, min_history: int = 20,
                 min_names: int = 3, start: str | None = None, end: str | None = None, base: float = 100.0) -> dict:
    """Rổ tái cân bằng định kỳ; giữa hai kỳ tỷ trọng trôi theo giá. Tiền mặt lãi 0%.

    Trả {'dates','nav' (list song song; None trước khi rổ bắt đầu), 'series' [[d, nav]], 'rebalances' [...],
    'holdings' [{'i','date','units','cash'}] (mỗi lần đổi danh mục), 'formula', 'basis', 'weighting', 'cap_basis'}.
    Mỗi lần tái cân bằng: weights, eligible, n_eligible, excluded {mã: lý do}, cash, fallback, not_representative.
    """
    n = len(calendar)
    i_start = 0 if start is None else bisect.bisect_left(calendar, start)
    i_end = n - 1 if end is None else _on_or_before(calendar, end)
    months = set(range(1, 13)) if rebalance == 'M' else {1, 4, 7, 10}
    nav_list = [None] * n
    units, cash, nav = {}, 0.0, None
    rebal, holdings = [], []
    last_key = None
    any_ff_used = False
    for i in range(i_start, (i_end or 0) + 1):
        d = calendar[i]
        # mã hủy niêm yết: đổi sang tiền mặt ở giá cuối
        for t in list(units):
            tk = tickers[t]
            if tk.delist_i is not None and i > tk.delist_i:
                cash += units.pop(t) * tk.level(basis)[tk.delist_i]
                holdings.append({'i': i, 'date': d, 'units': dict(units), 'cash': cash, 'event': f'{t} hủy niêm yết -> tiền mặt'})
        if units or nav is not None:
            nav = cash + sum(u * tickers[t].level(basis)[i] for t, u in units.items())
        key = (d[:4], int(d[5:7]))
        due = nav is None or (key[1] in months and key != last_key)
        if due:
            elig, excl = [], {}
            for t in members(d):
                tk = tickers.get(t)
                if tk is None:
                    excl[t] = 'không có dữ liệu giá'
                    continue
                lv = tk.level(basis)[i]
                if lv is None:
                    excl[t] = 'chưa niêm yết/đã hủy niêm yết'
                    continue
                if tk.listed_sessions(i) < min_history:
                    excl[t] = f'niêm yết < {min_history} phiên'
                    continue
                if liq_filter:
                    q = liquidity(tk, i, (liq_filter['lookback'], liq_filter['freq_lookback']))
                    mv, fq = q['median_value'].get(liq_filter['lookback']), q['trade_freq'].get(liq_filter['freq_lookback'])
                    if mv is None or fq is None:
                        excl[t] = 'thiếu dữ liệu GTGD'
                        continue
                    if q['listed_sessions'] < liq_filter['min_listed']:
                        excl[t] = f"niêm yết < {liq_filter['min_listed']} phiên"
                        continue
                    if mv < liq_filter['min_value']:
                        excl[t] = f"trung vị GTGD {liq_filter['lookback']} phiên {mv / 1e9:.2f} tỷ < {liq_filter['min_value'] / 1e9:g} tỷ"
                        continue
                    if fq < liq_filter['min_freq']:
                        excl[t] = f"tần suất giao dịch {fq:.0%} < {liq_filter['min_freq']:.0%}"
                        continue
                elig.append(t)
            if nav is None and not elig:
                continue
            if nav is None:
                nav = base
            w, fallback, cap_basis = {}, None, None
            if elig:
                if weighting == 'cap':
                    caps, miss = {}, []
                    ff_ok = use_free_float and all(tickers[t].ff_at(d) is not None for t in elig)
                    for t in elig:
                        tk = tickers[t]
                        sh = tk.shares_at(d)
                        if sh is None:
                            miss.append(t)
                            continue
                        caps[t] = tk.close[i] * tk.price_unit * sh * (tk.ff_at(d) if ff_ok else 1.0)
                    if miss:
                        fallback = 'ew_missing_shares'
                        w = {t: 1 / len(elig) for t in elig}
                        cap_basis = None
                        excl_note = miss
                    else:
                        tot = sum(caps.values())
                        w = {t: c / tot for t, c in caps.items()}
                        cap_basis = 'free_float' if ff_ok else 'total_shares'
                        any_ff_used = any_ff_used or ff_ok
                        excl_note = []
                elif weighting == 'liqw':
                    mvs = {t: liquidity(tickers[t], i, (LIQW_LOOKBACK,))['median_value'].get(LIQW_LOOKBACK) for t in elig}
                    tot = sum(x for x in mvs.values() if x)
                    if any(x is None for x in mvs.values()) or tot <= 0:
                        fallback = 'ew_missing_liquidity'
                        w = {t: 1 / len(elig) for t in elig}
                    else:
                        w = {t: (mvs[t] or 0) / tot for t in elig}
                    excl_note = []
                else:
                    w = {t: 1 / len(elig) for t in elig}
                    excl_note = []
                if cap_limit:
                    w = {t: min(x, cap_limit) for t, x in w.items()}
            else:
                excl_note = []
            invested = sum(w.values())
            units = {t: x * nav / tickers[t].level(basis)[i] for t, x in w.items()}
            cash = nav * (1 - invested)
            rebal.append({'date': d, 'weights': w, 'eligible': sorted(elig), 'n_eligible': len(elig),
                          'excluded': excl, 'cash': 1 - invested, 'fallback': fallback,
                          'missing_shares': excl_note, 'cap_basis': cap_basis,
                          'not_representative': len(elig) < min_names})
            holdings.append({'i': i, 'date': d, 'units': dict(units), 'cash': cash, 'event': 'tái cân bằng'})
            last_key = key if key[1] in months else last_key
        nav_list[i] = nav
    series = [[calendar[i], nav_list[i]] for i in range(n) if nav_list[i] is not None]
    return {'dates': calendar, 'nav': nav_list, 'series': series, 'rebalances': rebal, 'holdings': holdings,
            'formula': _formula(weighting, liq_filter, cap_limit, rebalance, basis, any_ff_used),
            'basis': basis, 'weighting': weighting, 'rebalance': rebalance,
            'fallback_share': (sum(1 for r in rebal if r['fallback']) / len(rebal)) if rebal else None,
            'not_representative_share': (sum(1 for r in rebal if r['not_representative']) / len(rebal)) if rebal else None}


def basket_preset(calendar, tickers, members, name: str, **kw) -> dict:
    """Ba rổ chuẩn: 'equal_weight' (đối chứng), 'cap_weighted', 'liquidity_adjusted'."""
    args = dict(PRESETS[name])
    args.update(kw)
    out = build_basket(calendar, tickers, members, **args)
    out['preset'] = name
    return out


def contributions(basket: dict, tickers: dict, start: str, end: str) -> dict:
    """Đóng góp từng mã vào lợi suất rổ trong [phiên <= start, phiên <= end]: lãi/lỗ của mã / NAV đầu kỳ.

    Tổng đóng góp = lợi suất rổ (chính xác, kể cả qua tái cân bằng; tiền mặt 0%).
    """
    cal, nav, basis = basket['dates'], basket['nav'], basket['basis']
    i0, i1 = _on_or_before(cal, start), _on_or_before(cal, end)
    if i0 is None or i1 is None or nav[i0] is None:
        return None
    hold = basket['holdings']
    pnl = {}
    for i in range(i0 + 1, i1 + 1):
        # danh mục nắm giữ trong phiên i = danh mục chốt ở lần thay đổi cuối cùng có chỉ số < i
        k = bisect.bisect_left([h['i'] for h in hold], i) - 1
        if k < 0:
            continue
        for t, u in hold[k]['units'].items():
            lv = tickers[t].level(basis)
            if lv[i] is not None and lv[i - 1] is not None:
                pnl[t] = pnl.get(t, 0.0) + u * (lv[i] - lv[i - 1])
    base = nav[i0]
    contrib = {t: v / base for t, v in pnl.items()}
    return {'start': cal[i0], 'end': cal[i1], 'basket_ret': nav[i1] / base - 1, 'by_ticker': contrib,
            'sum': sum(contrib.values())}


# ======================================================================
# 4. mô hình khớp lệnh, chi phí, capacity
# ======================================================================
def tick_size_hose(p_vnd: float) -> float:
    return 10.0 if p_vnd < 10000 else 50.0 if p_vnd < 50000 else 100.0


def half_spread(tk: Ticker, i: int, costs: dict = COSTS) -> float:
    q = liquidity(tk, i, (60,))
    mv = q['median_value'].get(60)
    if mv is None:
        hs = costs['spread_unknown']
    else:
        hs = next(s for thr, s in costs['spread_tiers'] if mv >= thr)
    if costs.get('tick_floor') and tk.close[i]:
        p = tk.close[i] * tk.price_unit
        hs = max(hs, tick_size_hose(p) / (2 * p))
    return hs


def daily_sigma(tk: Ticker, i: int, n: int = 60, default: float = 0.02, basis: str = 'price') -> float:
    lv = tk.level(basis)
    rs = [lv[k] / lv[k - 1] - 1 for k in range(max(1, i - n + 1), i + 1)
          if lv[k] is not None and lv[k - 1] is not None]
    return st.pstdev(rs) if len(rs) >= 20 else default


def simulate_order(tk: Ticker, side: str, i_decision: int, participation: float, amount: float | None = None,
                   units: float | None = None, costs: dict = COSTS, basis: str = 'total', max_sessions: int = 120) -> dict:
    """Khớp một lệnh từ phiên SAU phiên quyết định, chỉ ở phiên có giao dịch, tối đa participation × GTGD phiên.

    Mua: amount = số đồng muốn mua (giá trị khớp, phí tính thêm). Bán: units = số đơn vị của chuỗi mức `basis`
    (giá trị = units × mức). Phần chưa khớp chuyển phiên sau. Giá thực thi = mức × (1 ± (nửa spread + tác động)),
    giá mark-to-market = mức tại phiên khớp (và tại phiên quyết định để so).
    """
    lv = tk.level(basis)
    hs = half_spread(tk, i_decision, costs)
    sig = daily_sigma(tk, i_decision, costs['sigma_lookback'], costs['sigma_default'])
    buy = side == 'buy'
    remaining = amount if buy else units
    target = remaining
    got_units = proceeds = traded_val = 0.0
    c = {'fee': 0.0, 'tax': 0.0, 'spread': 0.0, 'impact': 0.0}
    sessions, last_fill, unknown = 0, None, 0
    n = len(lv)
    for j in range(i_decision + 1, min(n, i_decision + 1 + max_sessions)):
        sessions += 1
        if remaining <= 1e-9:
            break
        if lv[j] is None:
            break  # hủy niêm yết
        if tk.traded[j] is None or tk.value[j] is None:
            unknown += 1
            continue
        if not tk.traded[j] or tk.value[j] <= 0:
            continue
        cap = participation * tk.value[j]
        if buy:
            q = min(remaining, cap)
        else:
            q = min(remaining * lv[j], cap)
        imp = costs['impact_y'] * sig * math.sqrt(q / tk.value[j])
        slip = hs + imp
        if buy:
            got_units += q / (lv[j] * (1 + slip))
            remaining -= q
        else:
            u = q / lv[j]
            remaining -= u
            proceeds += q * (1 - slip)
        traded_val += q
        c['spread'] += q * hs
        c['impact'] += q * imp
        c['fee'] += q * costs['fee']
        if not buy:
            c['tax'] += q * costs['sell_tax']
        last_fill = j
    done = remaining <= 1e-9 * max(1.0, target or 1.0)
    filled = (target - remaining) if target else 0.0
    return {'side': side, 'target': target, 'filled': filled, 'fill_ratio': (filled / target) if target else None,
            'complete': done, 'sessions_to_complete': (last_fill - i_decision) if done and last_fill is not None else None,
            'last_fill_i': last_fill, 'units': got_units if buy else None,
            'proceeds_net': (proceeds - c['fee'] - c['tax']) if not buy else None,
            'traded_value': traded_val, 'costs': c, 'half_spread': hs, 'sigma': sig,
            'unknown_liquidity_sessions': unknown, 'remaining': remaining}


def capacity(tickers: dict, weights: dict, entry_date: str, exit_date: str, aums=(1e9, 5e9, 10e9, 20e9),
             participations=(0.05, 0.10, 0.15), costs: dict = COSTS, basis: str = 'total', max_sessions: int = 120) -> list:
    """Danh mục AUM mua theo `weights` sau entry_date, bán toàn bộ sau exit_date.

    gross = lợi suất trên giấy theo tỷ trọng mục tiêu (mức tại phiên quyết định -> phiên quyết định thoát; phần
    1-Σw là tiền mặt 0%). net = tiền thu về cuối cùng / AUM - 1 (sau phí, thuế, spread, tác động, tiền chưa mua
    được giữ tiền mặt; bán tiếp sau exit_date tới khi xong hoặc max_sessions, phần còn lại định giá ở mức cuối, ghi cờ).
    """
    cal = next(iter(tickers.values())).cal
    i_in, i_out = _on_or_before(cal, entry_date), _on_or_before(cal, exit_date)
    out = []
    for aum, p in itertools.product(aums, participations):
        gross = 0.0
        cash = aum
        tot_c = {'fee': 0.0, 'tax': 0.0, 'spread': 0.0, 'impact': 0.0}
        sb, ss, fills, turnover, flags = [], [], [], 0.0, []
        final = 0.0
        for t, w in weights.items():
            tk = tickers[t]
            lv = tk.level(basis)
            if lv[i_in] is None or lv[i_out] is None:
                flags.append(f'{t}: thiếu giá ở phiên vào/ra')
                continue
            gross += w * (lv[i_out] / lv[i_in] - 1)
            b = simulate_order(tk, 'buy', i_in, p, amount=w * aum, costs=costs, basis=basis, max_sessions=max_sessions)
            cash -= b['filled'] + b['costs']['fee']
            fills.append((w, b['fill_ratio'] or 0.0))
            sb.append(b['sessions_to_complete'])
            turnover += b['traded_value']
            for k in tot_c:
                tot_c[k] += b['costs'][k]
            if b['units'] <= 0:
                continue
            start_sell = max(i_out, b['last_fill_i'] or i_out)
            s = simulate_order(tk, 'sell', start_sell, p, units=b['units'], costs=costs, basis=basis, max_sessions=max_sessions)
            final += s['proceeds_net']
            turnover += s['traded_value']
            for k in tot_c:
                tot_c[k] += s['costs'][k]
            ss.append(s['sessions_to_complete'] if start_sell == i_out else
                      (None if s['sessions_to_complete'] is None else s['sessions_to_complete'] + start_sell - i_out))
            if s['remaining'] > 1e-9:
                last = next((lv[k] for k in range(min(len(lv) - 1, start_sell + max_sessions), -1, -1) if lv[k] is not None), 0)
                final += s['remaining'] * last
                flags.append(f'{t}: chưa bán hết sau {max_sessions} phiên, phần còn lại định giá ở mức cuối')
            if b['unknown_liquidity_sessions'] or s['unknown_liquidity_sessions']:
                flags.append(f'{t}: có phiên thiếu dữ liệu GTGD (không khớp)')
        final += cash
        out.append({'aum': aum, 'participation': p, 'entry': cal[i_in], 'exit': cal[i_out],
                    'fill_ratio_buy': (sum(w * f for w, f in fills) / sum(w for w, _ in fills)) if fills and sum(w for w, _ in fills) else None,
                    'sessions_to_complete_buy': None if any(x is None for x in sb) or not sb else max(sb),
                    'sessions_to_complete_sell': None if any(x is None for x in ss) or not ss else max(ss),
                    'gross': gross, 'net': final / aum - 1, 'cost_pct': {k: v / aum for k, v in tot_c.items()},
                    'cost_total_pct': sum(tot_c.values()) / aum, 'turnover': turnover / aum, 'flags': flags,
                    'note': COST_NOTE})
    return out


def default_trade_cost(half_spread_rate: float = 0.002, costs: dict = COSTS) -> dict:
    """Chi phí một chiều cho chiến lược/event study khi chưa mô phỏng khớp lệnh chi tiết."""
    return {'buy': costs['fee'] + half_spread_rate, 'sell': costs['fee'] + costs['sell_tax'] + half_spread_rate,
            'note': f"phí {costs['fee']:.2%}/chiều, thuế bán {costs['sell_tax']:.1%}, nửa spread {half_spread_rate:.2%} (nhóm 5–20 tỷ)"}


# ======================================================================
# 5. beta, market model
# ======================================================================
def _solve(A, b):
    n = len(b)
    M = [row[:] + [b[k]] for k, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        if abs(M[p][c]) < 1e-15:
            return None
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for k in range(c, n + 1):
                    M[r][k] -= f * M[c][k]
    return [M[k][n] / M[k][k] for k in range(n)]


def ols(y: list, X: list) -> dict | None:
    """OLS có hệ số chặn. X: list cột regressor. Trả coef [a, b1..], r2, n, se (của b1..)."""
    n, k = len(y), len(X)
    if n < k + 3:
        return None
    rows = [[1.0] + [X[j][t] for j in range(k)] for t in range(n)]
    A = [[sum(r[a] * r[b] for r in rows) for b in range(k + 1)] for a in range(k + 1)]
    bb = [sum(r[a] * y[t] for t, r in enumerate(rows)) for a in range(k + 1)]
    coef = _solve(A, bb)
    if coef is None:
        return None
    fit = [sum(c * v for c, v in zip(coef, r)) for r in rows]
    my = sum(y) / n
    sse = sum((a - b) ** 2 for a, b in zip(y, fit))
    sst = sum((a - my) ** 2 for a in y)
    se = None
    try:
        inv = [_solve(A, [1.0 if q == j else 0.0 for q in range(k + 1)]) for j in range(k + 1)]
        s2 = sse / (n - k - 1)
        se = [math.sqrt(max(0.0, s2 * inv[j][j])) for j in range(1, k + 1)]
    except (TypeError, ZeroDivisionError):
        pass
    return {'coef': coef, 'r2': 1 - sse / sst if sst > 0 else None, 'n': n, 'se': se}


def _rf_daily(rf_annual):
    return 0.0 if rf_annual is None else (1 + rf_annual) ** (1 / 252) - 1


def beta_daily(dates: list, r_i: list, r_m: list, asof: str, window: int = 252, rf_annual: float | None = None,
               min_share: float = 0.8) -> dict | None:
    """Rolling OLS ngày: R_i - Rf = a + b (R_m - Rf), `window` phiên có ngày < asof."""
    hi = bisect.bisect_left(dates, asof)
    lo = max(1, hi - window)
    rf = _rf_daily(rf_annual)
    pairs = [(r_i[t] - rf, r_m[t] - rf) for t in range(lo, hi) if r_i[t] is not None and r_m[t] is not None]
    if len(pairs) < min_share * window:
        return None
    o = ols([p[0] for p in pairs], [[p[1] for p in pairs]])
    if o is None:
        return None
    return {'method': f'daily_{window}', 'alpha': o['coef'][0], 'beta': o['coef'][1], 'se': o['se'][0] if o['se'] else None,
            'r2': o['r2'], 'n': o['n'], 'start': dates[lo], 'end': dates[hi - 1], 'rf_annual': rf_annual or 0.0}


def _weekly(dates, level, hi):
    wk = {}
    for t in range(hi):
        if level[t] is None:
            continue
        y, w, _ = dt.date.fromisoformat(dates[t]).isocalendar()
        wk[(y, w)] = level[t]
    return wk


def beta_weekly(dates: list, lv_i: list, lv_m: list, asof: str, weeks: int = 52, rf_annual: float | None = None,
                min_share: float = 0.8) -> dict | None:
    """OLS lợi suất tuần (giá cuối tuần) trên `weeks` tuần trọn vẹn trước tuần chứa asof."""
    hi = bisect.bisect_left(dates, asof)
    cur = dt.date.fromisoformat(asof).isocalendar()[:2]
    wi, wm = _weekly(dates, lv_i, hi), _weekly(dates, lv_m, hi)
    keys = sorted(k for k in set(wi) & set(wm) if k < cur)
    rf = (1 + (rf_annual or 0.0)) ** (1 / 52) - 1
    pairs = []
    for a, b in zip(keys, keys[1:]):
        da = dt.date.fromisocalendar(a[0], a[1], 1)
        db = dt.date.fromisocalendar(b[0], b[1], 1)
        if (db - da).days != 7:
            continue
        pairs.append((wi[b] / wi[a] - 1 - rf, wm[b] / wm[a] - 1 - rf))
    pairs = pairs[-weeks:]
    if len(pairs) < min_share * weeks:
        return None
    o = ols([p[0] for p in pairs], [[p[1] for p in pairs]])
    if o is None:
        return None
    return {'method': f'weekly_{weeks}', 'alpha': o['coef'][0], 'beta': o['coef'][1], 'se': o['se'][0] if o['se'] else None,
            'r2': o['r2'], 'n': o['n'], 'rf_annual': rf_annual or 0.0}


def beta_dimson(dates: list, r_i: list, r_m: list, asof: str, window: int = 252, rf_annual: float | None = None,
                min_share: float = 0.8) -> dict | None:
    """Dimson: R_i,t = a + b_-1 R_m,t-1 + b_0 R_m,t + b_+1 R_m,t+1; beta = tổng. Mọi phiên dùng (cả t+1) < asof."""
    hi = bisect.bisect_left(dates, asof)
    rf = _rf_daily(rf_annual)
    ts = [t for t in range(max(2, hi - 1 - window), hi - 1)
          if None not in (r_i[t], r_m[t - 1], r_m[t], r_m[t + 1])]
    if len(ts) < min_share * window:
        return None
    y = [r_i[t] - rf for t in ts]
    X = [[r_m[t - 1] - rf for t in ts], [r_m[t] - rf for t in ts], [r_m[t + 1] - rf for t in ts]]
    o = ols(y, X)
    if o is None:
        return None
    b = o['coef'][1:]
    return {'method': f'dimson_{window}', 'alpha': o['coef'][0], 'beta': sum(b), 'parts': {'lag': b[0], 'same': b[1], 'lead': b[2]},
            'r2': o['r2'], 'n': o['n'], 'rf_annual': rf_annual or 0.0}


def beta_report(dates: list, lv_i: list, lv_m: list, asof: str, traded: list | None = None, rf_annual=None) -> dict:
    """Mọi biến thể beta tại asof + beta khuyến nghị (Dimson 252 nếu tần suất giao dịch 252 phiên < 95%)."""
    ri, rm = rets_from_levels(lv_i), rets_from_levels(lv_m)
    rep = {'daily_126': beta_daily(dates, ri, rm, asof, 126, rf_annual),
           'daily_252': beta_daily(dates, ri, rm, asof, 252, rf_annual),
           'weekly_52': beta_weekly(dates, lv_i, lv_m, asof, 52, rf_annual),
           'weekly_104': beta_weekly(dates, lv_i, lv_m, asof, 104, rf_annual),
           'dimson_252': beta_dimson(dates, ri, rm, asof, 252, rf_annual)}
    freq = None
    if traded is not None:
        hi = bisect.bisect_left(dates, asof)
        seg = [x for x in traded[max(0, hi - 252):hi] if x is not None]
        freq = sum(1 for x in seg if x) / len(seg) if seg else None
    pick = 'dimson_252' if freq is not None and freq < 0.95 else 'daily_252'
    if rep.get(pick) is None:
        pick = next((k for k in ('daily_252', 'dimson_252', 'daily_126', 'weekly_104', 'weekly_52') if rep.get(k)), None)
    return {'asof': asof, 'trade_freq_252': freq, 'recommended': pick,
            'beta': rep[pick]['beta'] if pick else None, 'variants': rep,
            'assumption': ASSUMPTIONS['rf'] if rf_annual is None else f'Rf năm = {rf_annual}'}


def abnormal(r_i: list, r_m: list, beta: float, lo: int, hi: int, rf_annual=None) -> tuple:
    """AR_t = (R_i - Rf) - beta (R_m - Rf) cho t trong (lo, hi]; trả (CAR = tổng AR, số phiên dùng)."""
    rf = _rf_daily(rf_annual)
    s, n = 0.0, 0
    for t in range(lo + 1, hi + 1):
        if r_i[t] is None or r_m[t] is None:
            continue
        s += (r_i[t] - rf) - beta * (r_m[t] - rf)
        n += 1
    return s, n


# ======================================================================
# 6. event study
# ======================================================================
def event_study(dates: list, price_level: list, bench_level: list, events: list, total_level: list | None = None,
                windows=(-6, -3, -1, 1, 3, 6, 12), asof: str | None = None, beta_window: int = 252,
                beta_method: str = 'daily', trade_cost: dict | None = None, rf_annual=None) -> dict:
    """Cửa sổ quanh ngày A (ngày biết tín hiệu). events: [{'id','A','direction'}].

    Sau A (k>0): vào lệnh giá đóng cửa phiên đầu tiên SAU A, kết thúc phiên cuối <= vào + k tháng; chưa đủ dữ liệu
    tới asof thì None (không cắt ngắn). Trước A (k<0): từ phiên <= A+k tháng tới phiên <= A (mô tả giá đã đi bao xa).
    Chỉ số: absolute, benchmark, raw_relative_pp, abnormal (CAR beta điều chỉnh; beta ước lượng từ phiên < A cho cửa sổ
    sau, < đầu cửa sổ cho cửa sổ trước), net (chỉ cửa sổ sau, trừ chi phí mua/bán), total_return riêng nếu có.
    overlaps: các sự kiện khác có phiên vào lệnh nằm trong cửa sổ sau của sự kiện này.
    """
    hi = _cut(dates, asof)
    D = dates[:hi]
    P = price_level[:hi]
    B = bench_level[:hi]
    T = total_level[:hi] if total_level else None
    rp, rb = rets_from_levels(P), rets_from_levels(B)
    cost = trade_cost or default_trade_cost()
    rows = []
    entries = {}
    for ev in events:
        if ev.get('A') and ev['A'] <= (D[-1] if D else ''):
            e = _after(D, ev['A'])
            if e is not None:
                entries[ev['id']] = e

    def beta_at(d):
        if beta_method == 'dimson':
            b = beta_dimson(D, rp, rb, d, beta_window, rf_annual)
        else:
            b = beta_daily(D, rp, rb, d, beta_window, rf_annual)
        return b['beta'] if b else None

    for ev in events:
        a = ev.get('A')
        row = {'id': ev['id'], 'A': a, 'direction': ev.get('direction'), 'windows': {}}
        if not a or not D or a > D[-1]:
            row['windows'] = {k: None for k in windows}
            row['note'] = 'A sau ngày đánh giá hoặc thiếu'
            rows.append(row)
            continue
        e = entries.get(ev['id'])
        b_post = beta_at(a)
        row['beta'] = b_post
        row['entry'] = D[e] if e is not None else None
        for k in windows:
            if k > 0:
                if e is None:
                    row['windows'][k] = None
                    continue
                tgt = ce.add_months_date(D[e], k)
                if D[-1] < tgt:
                    row['windows'][k] = None
                    continue
                i0, i1, beta = e, _on_or_before(D, tgt), b_post
            else:
                i1 = _on_or_before(D, a)
                i0 = _on_or_before(D, ce.add_months_date(a, k))
                if i0 is None or i1 is None or i0 >= i1:
                    row['windows'][k] = None
                    continue
                beta = beta_at(D[i0])
            if P[i0] is None or P[i1] is None:
                row['windows'][k] = None
                continue
            r = P[i1] / P[i0] - 1
            rbm = None if B[i0] is None or B[i1] is None else B[i1] / B[i0] - 1
            car = abnormal(rp, rb, beta, i0, i1, rf_annual)[0] if beta is not None else None
            w = {'start': D[i0], 'end': D[i1], 'absolute': r, 'benchmark': rbm,
                 'raw_relative_pp': None if rbm is None else (r - rbm) * 100,
                 'abnormal': car, 'beta': beta,
                 'net': (1 - cost['buy']) * (1 + r) * (1 - cost['sell']) - 1 if k > 0 else None,
                 'total_return': (T[i1] / T[i0] - 1) if T and T[i0] and T[i1] else None}
            if k > 0:
                w['overlaps'] = sorted(oid for oid, oe in entries.items() if oid != ev['id'] and i0 < oe <= i1)
            row['windows'][k] = w
        rows.append(row)
    summary = {}
    for k in windows:
        ws = [r['windows'].get(k) for r in rows if r['windows'].get(k)]
        summary[k] = {m: stats([w[m] for w in ws]) for m in ('absolute', 'raw_relative_pp', 'abnormal', 'net')}
        summary[k]['n_overlapping'] = sum(1 for w in ws if w.get('overlaps'))
    by_dir = {}
    for dr in sorted({r['direction'] for r in rows if r.get('direction')}):
        by_dir[dr] = {}
        for k in windows:
            ws = [r['windows'].get(k) for r in rows if r.get('direction') == dr and r['windows'].get(k)]
            by_dir[dr][k] = {m: stats([w[m] for w in ws]) for m in ('absolute', 'raw_relative_pp', 'abnormal', 'net')}
    return {'asof': D[-1] if D else None, 'rows': rows, 'summary': summary, 'summary_by_direction': by_dir, 'cost': cost,
            'assumptions': [ASSUMPTIONS['abnormal'], ASSUMPTIONS['rf'], ASSUMPTIONS['beta'],
                            'Cửa sổ sau A: vào lệnh giá đóng cửa phiên đầu tiên sau A; cửa sổ chưa đủ dữ liệu bỏ trống.',
                            'Absolute/benchmark tính trên price return; total_return trả riêng (VN-Index là chỉ số giá).']}


# ======================================================================
# 7. chiến lược
# ======================================================================
def _ma(vals, j, n):
    seg = vals[j - n + 1:j + 1] if j - n + 1 >= 0 else None
    if not seg or any(v is None for v in seg):
        return None
    return sum(seg) / n


def run_strategy(dates: list, level: list, bench_level: list, signals: list | None = None, rule: str = 'signal',
                 hold_months: int = 6, trade_cost: dict | None = None, asof: str | None = None,
                 basket_value: list | None = None, ma_n: int = 60, liq_short: int = 20, liq_long: int = 120,
                 beta_window: int = 252, rf_annual=None, start: str | None = None) -> dict:
    """Mô phỏng một chiến lược dài hạn/tiền mặt (tiền mặt 0%), chi phí mỗi lần mua/bán.

    rule:
      'buy_hold'       nắm rổ suốt kỳ (mua một lần ở phiên đầu).
      'signal'         tín hiệu 'up' -> mua giá đóng cửa phiên đầu tiên SAU ngày tín hiệu; giữ tới
                       vào + hold_months hoặc phiên đầu tiên sau tín hiệu 'down' kế tiếp (cái nào sớm hơn); 'down' -> tiền mặt.
      'signal_confirm' như 'signal' nhưng chỉ mua khi ở phiên j (từ phiên sau tín hiệu tới hết hạn chờ):
                       mức rổ > MA ma_n phiên VÀ GTGD rổ liq_short phiên (trung bình) > trung vị liq_long phiên;
                       mua ở phiên j+1. Hết hạn (tín hiệu + hold_months) hoặc gặp tín hiệu ngược thì bỏ.
    signals: [{'date','direction': 'up'|'down','id'}] (A hoặc B). Rổ lọc thanh khoản: truyền `level` của rổ đó.
    """
    hi = _cut(dates, asof)
    D, L, B = dates[:hi], level[:hi], bench_level[:hi]
    rl, rb = rets_from_levels(L), rets_from_levels(B)
    cost = trade_cost or default_trade_cost()
    i_first = next((i for i, v in enumerate(L) if v is not None and (start is None or D[i] >= start)), None)
    if i_first is None:
        return None
    sig = sorted((s for s in (signals or []) if s['date'] <= D[-1]), key=lambda s: s['date'])
    trades = []
    if rule == 'buy_hold':
        trades.append({'entry_i': i_first, 'exit_i': hi - 1, 'signal': None, 'open': True})
    else:
        busy_until = -1
        for k, s in enumerate(sig):
            if s['direction'] != 'up':
                continue
            e = _after(D, s['date'])
            if e is None or e <= busy_until:
                continue
            opp = next((x for x in sig[k + 1:] if x['direction'] == 'down'), None)
            opp_i = _after(D, opp['date']) if opp else None
            expiry_d = ce.add_months_date(D[e], hold_months)
            if rule == 'signal_confirm':
                ok = None
                j = e
                while j < hi and D[j] <= expiry_d and (opp_i is None or j < opp_i):
                    m = _ma(L, j, ma_n)
                    s20 = basket_value[j - liq_short + 1:j + 1] if basket_value and j - liq_short + 1 >= 0 else None
                    s120 = basket_value[j - liq_long + 1:j + 1] if basket_value and j - liq_long + 1 >= 0 else None
                    liq_ok = (s20 and s120 and None not in s20 and None not in s120
                              and sum(s20) / len(s20) > _median(s120))
                    if m is not None and L[j] is not None and L[j] > m and liq_ok:
                        ok = j + 1
                        break
                    j += 1
                if ok is None or ok >= hi:
                    trades.append({'signal': s.get('id', s['date']), 'skipped': 'không xác nhận giá/thanh khoản trước hạn'})
                    continue
                e = ok
                expiry_d = ce.add_months_date(D[e], hold_months)
            if L[e] is None:
                continue
            x_exp = _on_or_before(D, expiry_d)
            is_open = D[-1] < expiry_d
            x = x_exp if not is_open else hi - 1
            if opp_i is not None and opp_i <= x:
                x, is_open = opp_i, False
            trades.append({'entry_i': e, 'exit_i': x, 'signal': s.get('id', s['date']), 'open': is_open})
            busy_until = x
    # NAV
    nav = [None] * hi
    held = [False] * hi
    for tr in trades:
        if 'entry_i' in tr:
            for t in range(tr['entry_i'] + 1, tr['exit_i'] + 1):
                held[t] = True
    v = 1.0
    entry_set = {tr['entry_i'] for tr in trades if 'entry_i' in tr}
    exit_set = {tr['exit_i'] for tr in trades if 'entry_i' in tr and not tr.get('open')}
    for t in range(i_first, hi):
        if held[t] and rl[t] is not None:
            v *= 1 + rl[t]
        if t in entry_set:
            v *= 1 - cost['buy']
        if t in exit_set:
            v *= 1 - cost['sell']
        nav[t] = v
    out_tr = []
    for tr in trades:
        if 'entry_i' not in tr:
            out_tr.append(tr)
            continue
        e, x = tr['entry_i'], tr['exit_i']
        g = L[x] / L[e] - 1
        bm = None if B[e] is None or B[x] is None else B[x] / B[e] - 1
        bt = beta_daily(D, rl, rb, D[e], beta_window, rf_annual)
        car = abnormal(rl, rb, bt['beta'], e, x, rf_annual)[0] if bt else None
        net = (1 - cost['buy']) * (1 + g) * ((1 - cost['sell']) if not tr['open'] else 1) - 1
        out_tr.append({'signal': tr['signal'], 'entry': D[e], 'exit': D[x], 'open': tr['open'], 'gross': g, 'bench': bm,
                       'relative_pp': None if bm is None else (g - bm) * 100, 'abnormal': car,
                       'beta': bt['beta'] if bt else None, 'net': net})
    done = [t for t in out_tr if 'gross' in t]
    dr = [nav[t] / nav[t - 1] - 1 for t in range(i_first + 1, hi) if nav[t] is not None and nav[t - 1] is not None]
    n_days = len(dr)
    vol = st.pstdev(dr) * math.sqrt(252) if n_days > 1 else None
    ann = (nav[hi - 1] / nav[i_first]) ** (252 / n_days) - 1 if n_days else None
    sharpe = (_mean(dr) * 252 - (rf_annual or 0.0)) / vol if vol and n_days >= 252 else None
    cov_vals = L[i_first:hi]
    return {'rule': rule, 'start': D[i_first], 'end': D[hi - 1], 'nav': [[D[t], nav[t]] for t in range(i_first, hi)],
            'trades': out_tr,
            'metrics': {'n_trades': len(done), 'n_skipped': sum(1 for t in out_tr if t.get('skipped')),
                        'gross': stats([t['gross'] for t in done]), 'net': stats([t['net'] for t in done]),
                        'abnormal': stats([t['abnormal'] for t in done]),
                        'relative_pp': stats([t['relative_pp'] for t in done]),
                        'abnormal_pos_share': stats([t['abnormal'] for t in done])['pos_share'],
                        'nav_total': nav[hi - 1] / nav[i_first] - 1, 'nav_annual': ann, 'mdd': max_drawdown(nav[i_first:hi]),
                        'vol_annual': vol, 'sharpe': sharpe, 'exposure': sum(held[i_first:hi]) / max(1, hi - i_first),
                        'coverage': sum(1 for x in cov_vals if x is not None) / max(1, len(cov_vals))},
            'cost': cost,
            'assumptions': [ASSUMPTIONS['cash'], ASSUMPTIONS['rf'] + ' Sharpe chỉ tính khi ≥ 252 phiên.', ASSUMPTIONS['abnormal']]}


def strategy_suite(dates, bench_level, level_ew, signals_a, signals_b=None, level_liq=None, basket_value=None,
                   **kw) -> dict:
    """Năm chiến lược chuẩn, cùng chi phí và quy tắc."""
    out = {'buy_hold': run_strategy(dates, level_ew, bench_level, rule='buy_hold', **kw),
           'after_A': run_strategy(dates, level_ew, bench_level, signals_a, 'signal', **kw)}
    if signals_b is not None:
        out['after_B'] = run_strategy(dates, level_ew, bench_level, signals_b, 'signal', **kw)
    if level_liq is not None:
        out['after_A_liquid'] = run_strategy(dates, level_liq, bench_level, signals_a, 'signal', **kw)
    if basket_value is not None:
        out['after_A_confirm'] = run_strategy(dates, level_ew, bench_level, signals_a, 'signal_confirm',
                                              basket_value=basket_value, **kw)
    return out


# ======================================================================
# 8. độ nhạy
# ======================================================================
def grid_run(fn: Callable[..., dict], **axes) -> list:
    """Chạy fn trên tích Descartes các trục; trả mọi dòng (không chọn tham số tốt nhất)."""
    keys = list(axes)
    rows = []
    for combo in itertools.product(*(axes[k] for k in keys)):
        p = dict(zip(keys, combo))
        rows.append({**p, **(fn(**p) or {})})
    return rows


def basket_sensitivity(calendar: list, tickers: dict, members: Callable[[str], list], bench_level: list,
                       start: str, end: str, thresholds=(0.5e9, 1e9, 3e9, 5e9), lookbacks=(20, 60, 120),
                       participations=(0.05, 0.10, 0.15), rebalances=('M', 'Q'), weightings=('ew', 'cap'),
                       basis: str = 'price', aum: float = 5e9, cap_limit: float = 0.30, costs: dict = COSTS) -> list:
    """Lưới rổ đầu tư được: ngưỡng GTGD × lookback × tái cân bằng × weighting × participation.

    Rổ dựng trên toàn lịch sử tới `end` (thông tin ≤ từng ngày tái cân bằng); đo [phiên <= start, phiên <= end].
    Capacity: mua theo tỷ trọng rổ tại start với `aum`, bán tại end.
    """
    i0, i1 = _on_or_before(calendar, start), _on_or_before(calendar, end)
    rows = []
    for thr, lb, reb, wt in itertools.product(thresholds, lookbacks, rebalances, weightings):
        liq = dict(LIQ_DEFAULT, min_value=thr, lookback=lb)
        bk = build_basket(calendar, tickers, members, weighting=wt, basis=basis, rebalance=reb, liq_filter=liq,
                          cap_limit=cap_limit, end=end)
        nav = bk['nav']
        rb_in = [r for r in bk['rebalances'] if calendar[i0] <= r['date'] <= calendar[i1]]
        last_rb = next((r for r in reversed(bk['rebalances']) if r['date'] <= calendar[i0]), None)
        ret = None if nav[i0] is None or nav[i1] is None else nav[i1] / nav[i0] - 1
        bm = None if bench_level[i0] is None or bench_level[i1] is None else bench_level[i1] / bench_level[i0] - 1
        rbs = ([last_rb] if last_rb else []) + rb_in
        base = {'threshold': thr, 'lookback': lb, 'rebalance': reb, 'weighting': wt, 'ret': ret, 'bench': bm,
                'excess_pp': None if ret is None or bm is None else (ret - bm) * 100,
                'n_eligible_min': min((r['n_eligible'] for r in rbs), default=0),
                'n_eligible_avg': _mean([r['n_eligible'] for r in rbs]) if rbs else 0,
                'cash_avg': _mean([r['cash'] for r in rbs]),
                'not_representative': any(r['not_representative'] for r in rbs) if rbs else True,
                'fallback': any(r['fallback'] for r in rbs) if rbs else None, 'formula': bk['formula']}
        # tỷ trọng thực tế tại phiên đo đầu kỳ (danh mục đã trôi giá) -> capacity
        w = {}
        if nav[i0] is not None:
            hold = [h for h in bk['holdings'] if h['i'] <= i0]
            if hold:
                h = hold[-1]
                w = {t: u * tickers[t].level(basis)[i0] / nav[i0] for t, u in h['units'].items()
                     if tickers[t].level(basis)[i0] is not None}
        for p in participations:
            cap = capacity(tickers, w, calendar[i0], calendar[i1], (aum,), (p,), costs, basis)[0] if w else None
            rows.append({**base, 'participation': p, 'aum': aum,
                         'net': cap['net'] if cap else None, 'gross_capacity': cap['gross'] if cap else None,
                         'sessions_buy': cap['sessions_to_complete_buy'] if cap else None,
                         'fill_ratio_buy': cap['fill_ratio_buy'] if cap else None,
                         'cost_total_pct': cap['cost_total_pct'] if cap else None})
    return rows


# ======================================================================
# 9. phân rã chênh lệch rổ vs VN-Index
# ======================================================================
def decompose_excess(calendar: list, tickers: dict, members: Callable[[str], list], bench_level: list,
                     start: str, end: str, rebalance: str = 'Q', beta_window: int = 252, beta_method: str = 'daily',
                     liq_filter: dict | None = None, rf_annual=None) -> dict:
    """Giải thích chênh lệch rổ tỷ trọng đều total return (gần với adClose dùng trên trang) so VN-Index trong [start, end].

    Đồng nhất thức cộng (đ.p.):
      EW_total - R_m = dividend (EW_total - EW_price) + beta ((beta-1) R_m) + abnormal (EW_price - beta R_m)
    beta ước lượng trên rổ EW price, chỉ dùng phiên < start. Ngoài ra (không cộng vào đồng nhất thức):
      weighting: EW_price so cap_weighted price và liquidity_adjusted price;
      by_ticker: đóng góp từng mã vào EW_total (tổng = EW_total);
      stale: tỷ lệ phiên không giao dịch từng mã trong kỳ và bình quân theo tỷ trọng đầu kỳ, đóng góp của mã có
      tần suất giao dịch < 95%.
    """
    bk = {
        'ew_price': build_basket(calendar, tickers, members, 'ew', 'price', rebalance, end=end),
        'ew_total': build_basket(calendar, tickers, members, 'ew', 'total', rebalance, end=end),
        'cap_price': build_basket(calendar, tickers, members, 'cap', 'price', rebalance, end=end),
        'liq_price': build_basket(calendar, tickers, members, 'cap', 'price', rebalance,
                                  liq_filter=liq_filter or LIQ_DEFAULT, cap_limit=0.30, end=end),
    }
    i0, i1 = _on_or_before(calendar, start), _on_or_before(calendar, end)

    def ret(nav):
        return None if nav[i0] is None or nav[i1] is None else nav[i1] / nav[i0] - 1
    R = {k: ret(b['nav']) for k, b in bk.items()}
    rm = None if bench_level[i0] is None or bench_level[i1] is None else bench_level[i1] / bench_level[i0] - 1
    ewp = bk['ew_price']['nav']
    rb_ = rets_from_levels(ewp)
    rmm = rets_from_levels(bench_level)
    if beta_method == 'dimson':
        bt = beta_dimson(calendar, rb_, rmm, calendar[i0], beta_window, rf_annual)
    else:
        bt = beta_daily(calendar, rb_, rmm, calendar[i0], beta_window, rf_annual)
    beta = bt['beta'] if bt else None
    head = R['ew_total']
    comp = None
    if None not in (head, R['ew_price'], rm) and beta is not None:
        comp = {'headline_excess_pp': (head - rm) * 100,
                'dividend_pp': (head - R['ew_price']) * 100,
                'beta_pp': (beta - 1) * rm * 100,
                'abnormal_pp': (R['ew_price'] - beta * rm) * 100}
        comp['check_sum_pp'] = comp['dividend_pp'] + comp['beta_pp'] + comp['abnormal_pp']
    cons = contributions(bk['ew_total'], tickers, calendar[i0], calendar[i1])
    stale, w0 = {}, {}
    h0 = [h for h in bk['ew_total']['holdings'] if h['i'] <= i0]
    if h0 and ewp[i0] is not None:
        navt = bk['ew_total']['nav'][i0]
        w0 = {t: u * tickers[t].lv_t[i0] / navt for t, u in h0[-1]['units'].items() if tickers[t].lv_t[i0]}
    for t in w0:
        tk = tickers[t]
        seg = tk.traded[i0 + 1:i1 + 1]
        stale[t] = None if any(x is None for x in seg) or not seg else 1 - sum(1 for x in seg if x) / len(seg)
    known = [t for t in stale if stale[t] is not None]
    wstale = (sum(w0[t] * stale[t] for t in known) / sum(w0[t] for t in known)) if known else None
    illiq = [t for t in known if stale[t] > 0.05]
    return {'start': calendar[i0], 'end': calendar[i1], 'bench_ret': rm, 'returns': R, 'beta': bt,
            'components': comp,
            'weighting_pp': {'ew_minus_cap': None if None in (R['ew_price'], R['cap_price']) else (R['ew_price'] - R['cap_price']) * 100,
                             'ew_minus_liq': None if None in (R['ew_price'], R['liq_price']) else (R['ew_price'] - R['liq_price']) * 100,
                             'cap_fallback_share': bk['cap_price']['fallback_share'],
                             'liq_not_representative_share': bk['liq_price']['not_representative_share']},
            'by_ticker': cons['by_ticker'] if cons else None,
            'stale': {'by_ticker': stale, 'weighted': wstale,
                      'illiquid_tickers': illiq,
                      'illiquid_contribution_pp': (sum(cons['by_ticker'].get(t, 0) for t in illiq) * 100) if cons else None,
                      'unknown': [t for t in stale if stale[t] is None]},
            'formulas': {k: b['formula'] for k, b in bk.items()},
            'assumptions': [ASSUMPTIONS['rf'], ASSUMPTIONS['beta'], ASSUMPTIONS['benchmark'],
                            'Phần stale là chẩn đoán (không cộng vào đồng nhất thức); giá giữ nguyên làm beta ngày thấp hơn thật.']}


# ======================================================================
# 10. độ nhạy pha
# ======================================================================
def totals_from_daily(records: Iterable, key: str, min_cov: float = 1.0, scale_partial: bool = False) -> dict:
    """Tổng sản lượng THỰC theo tháng = cộng giá trị từng ngày (không cộng bình quân ngày của các tháng).

    Mặc định chỉ nhận tháng đủ mọi ngày (min_cov=1, không nội suy). scale_partial=True: tháng có ≥ min_cov số ngày
    được nhân cal/days (ngoại suy, gắn cờ 'scaled'). Trả {tháng: {'total','days','cal','scaled','known'}}.
    """
    by = {}
    for x in records:
        v = x.get(key)
        if v is None:
            continue
        m = x['date'][:7]
        b = by.setdefault(m, {'total': 0.0, 'days': 0, 'last': x['date']})
        b['total'] += v
        b['days'] += 1
        b['last'] = max(b['last'], x['date'])
    out = {}
    for m, b in by.items():
        cal = (dt.date.fromisoformat(ce.month_end(m))).day
        full = b['days'] >= cal
        sc = (not full) and scale_partial and b['days'] >= min_cov * cal
        out[m] = {'total': b['total'] if full else (b['total'] * cal / b['days'] if sc else None),
                  'days': b['days'], 'cal': cal, 'scaled': sc,
                  'known': (dt.date.fromisoformat(b['last']) + dt.timedelta(days=1)).isoformat()}
    return out


def growth_window(totals: dict, n: int) -> dict:
    """Tăng trưởng so cùng kỳ của tổng n tháng (n=1: tháng; 3: 3 tháng; 6: 6 tháng); cửa sổ thiếu -> None."""
    s = ce.roll_sum(totals, n, ce.month_add)
    return {p: ce.growth(s.get(p), s.get(ce.month_add(p, -12))) for p in totals}


def phase_sensitivity(totals: dict, known: dict, windows=(1, 3, 6), bands=(0.0, 0.01, 0.02), confirms=(1, 2, 3),
                      lag: int = 1, default=(3, 0.01, 2), unit: str = 'total') -> dict:
    """Bảng độ nhạy pha. `totals` PHẢI là tổng sản lượng tháng (unit='total'), không phải bình quân ngày.

    default = (cửa sổ tháng, vùng trung tính band_g=band_d, số tháng xác nhận). Trả rows: mỗi cấu hình có số tín hiệu
    (lên/xuống), độ trùng chế độ theo tháng với mặc định (trên các tháng cả hai đã có chế độ), tỷ lệ tín hiệu mặc
    định có tín hiệu cùng chiều trong ±2 tháng, độ lệch thời gian trung vị (tháng; âm = sớm hơn mặc định).
    """
    if unit != 'total':
        raise ValueError('phase_sensitivity cần tổng sản lượng tháng; đổi bình quân ngày × số ngày trước khi gọi')
    periods = sorted(totals)

    def run(w, band, conf):
        g = growth_window(totals, w)
        return ce.phase_path(periods, g, lag, ce.month_add, known, conf, band, band)

    d_rows, d_ev = run(*default)
    d_reg = {r['p']: r['regime'] for r in d_rows}
    rows = []
    for w, band, conf in itertools.product(windows, bands, confirms):
        rws, evs = run(w, band, conf)
        reg = {r['p']: r['regime'] for r in rws}
        both = [p for p in reg if reg[p] is not None and d_reg.get(p) is not None]
        agree = sum(1 for p in both if d_reg[p] == reg[p]) / len(both) if both else None
        matched, lags = 0, []
        for de in d_ev:
            cands = [e for e in evs if e['type'] == de['type']]
            best = None
            for e in cands:
                k = _mdiff(e['signal_period'], de['signal_period'])
                if abs(k) <= 2 and (best is None or abs(k) < abs(best)):
                    best = k
            if best is not None:
                matched += 1
                lags.append(best)
        rows.append({'window': w, 'band': band, 'confirm': conf, 'is_default': (w, band, conf) == tuple(default),
                     'n_signals': len(evs), 'n_up': sum(1 for e in evs if e['type'] == 'upturn'),
                     'n_down': sum(1 for e in evs if e['type'] == 'downturn'),
                     'regime_agreement': agree, 'n_months_compared': len(both),
                     'default_signal_match': matched / len(d_ev) if d_ev else None,
                     'median_lag_months': _median(lags),
                     'signals': [{'type': e['type'], 'period': e['signal_period'], 'known': e['signal_known']} for e in evs]})
    return {'default': {'window': default[0], 'band': default[1], 'confirm': default[2], 'lag': lag},
            'n_default_signals': len(d_ev), 'rows': rows,
            'note': 'Tăng trưởng trên tổng sản lượng thực của cửa sổ n tháng so cùng kỳ; không chọn cấu hình tốt nhất.'}


def _mdiff(a: str, b: str) -> int:
    ya, ma = map(int, a.split('-'))
    yb, mb = map(int, b.split('-'))
    return (ya - yb) * 12 + (ma - mb)
