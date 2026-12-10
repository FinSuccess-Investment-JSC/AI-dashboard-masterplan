#!/usr/bin/env python3
"""Yếu tố định giá bổ sung cho Valuation Backtest v2 (10/12/2026). Hàm thuần (numpy), có test: tests/test_valuation_factors.py.

Mọi hàm chỉ dùng dữ liệu đến thời điểm t (PIT): không có hàm nào đọc phần tử sau t. Không điền 0, không nối xuyên N/M.

  loss_stats          tỷ lệ mã lỗ (theo số mã / vốn hóa), tỷ trọng vốn hóa VCSH <= 0, độ phủ, ROE tổng hợp
  ttm_asof            LNST TTM của một mã có hiệu lực tại ngày d (theo ngày công bố)
  norm_earnings_agg   P/E chuẩn hóa = Σ vốn hóa / Σ trung bình LNST TTM nhiều năm (>= min_pts mốc năm, chỉ đến t)
  norm_roe_pe         P/E chuẩn hóa theo ROE = Σ vốn hóa / (trung vị ROE tổng hợp 60T đến t x ΣVCSH hiện tại)
  rolling_pb_resid    residual log P/B theo ROE (hồi quy cuốn chiếu, chỉ train < t, chỉ P/B > 0 và ROE > 0)
  justified_pb        P/B hợp lý Gordon = (ROE - g) / (Ke - g), chỉ khi Ke > g
  relative            tỷ số tương đối a / b, null khi thiếu hoặc mẫu số <= 0
  lag_sensitivity     độ nhạy của P/E tổng hợp theo độ trễ công bố cộng thêm (0 / +15 / +30 ngày)
"""
import bisect
import datetime as dt
import math

import numpy as np

# --------------------------------------------------------------- giả định ghi lại trong methods
NORM_YEARS = 5          # số mốc năm của P/E chuẩn hóa (không gọi là CAPE-10: < 10 năm, danh nghĩa, không điều chỉnh CPI)
NORM_MIN_PTS = 3
ROE_NORM_WIN = 60       # tháng
ROE_NORM_MIN = 36
RESID_MIN_TRAIN = 36    # tháng
KE_ASSUMED = 0.12       # giả định cho P/B hợp lý, KHÔNG phải dữ liệu
G_ASSUMED = 0.05
LAGS = (0, 15, 30)
PE_NM_MAX = 200         # P/E chuẩn hóa > 200 (mẫu số < 0,5% vốn hóa) coi là N/M: mẫu số gần 0 làm tỷ số vô nghĩa (vd 48819x); quy tắc cấu trúc, không fit


def _isnum(x):
    return x is not None and not (isinstance(x, float) and math.isnan(x))


def _nz(a):
    return np.array([np.nan if x is None else x for x in a], float)


# --------------------------------------------------------------- loss / negative equity / coverage
def loss_stats(mcap, earn, equity):
    """mcap, earn (LNST TTM), equity (VCSH cổ đông mẹ): mảng cùng độ dài, NaN = thiếu.
    loss_ratio = số mã LNST<=0 / số mã có LNST; loss_mcap_ratio = vốn hóa mã LNST<=0 / vốn hóa mã có LNST;
    neg_equity_mcap_ratio = vốn hóa mã VCSH<=0 / vốn hóa mã có VCSH; coverage = vốn hóa mã có đủ LNST và VCSH / tổng vốn hóa;
    roe_agg = ΣLNST / ΣVCSH trên mã có đủ cả hai (ΣVCSH<=0 -> None). Không có mẫu -> None (không điền 0)."""
    m, e, b = (np.asarray(a, float) for a in (mcap, earn, equity))
    hasm = ~np.isnan(m) & (m > 0)
    oke, okb = hasm & ~np.isnan(e), hasm & ~np.isnan(b)
    both = oke & ~np.isnan(b)
    r = {'loss_ratio': None, 'loss_mcap_ratio': None, 'neg_equity_mcap_ratio': None, 'coverage': None, 'roe_agg': None}
    if oke.any():
        loss = oke & (e <= 0)
        r['loss_ratio'] = float(loss.sum() / oke.sum())
        r['loss_mcap_ratio'] = float(m[loss].sum() / m[oke].sum())
    if okb.any():
        r['neg_equity_mcap_ratio'] = float(m[okb & (b <= 0)].sum() / m[okb].sum())
    if hasm.any():
        r['coverage'] = float(m[both].sum() / m[hasm].sum())
    if both.any() and float(b[both].sum()) > 0:
        r['roe_agg'] = float(e[both].sum() / b[both].sum())
    return r


# --------------------------------------------------------------- tra cứu theo ngày công bố
def ttm_asof(ttm, d):
    """ttm: {qkey: (E_ttm, avail_date, fiscal_end)}; trả E_ttm của quý mới nhất có avail <= d, ngược lại None (chưa công bố)."""
    best = None
    for k, v in ttm.items():
        if v[1] <= d and (best is None or k > best):
            best = k
    return None if best is None else ttm[best][0]


def shift_years(d, j):
    """'YYYY-MM-DD' lùi j năm (29/2 -> 28/2)."""
    x = dt.date.fromisoformat(d)
    try:
        return x.replace(year=x.year - j).isoformat()
    except ValueError:
        return x.replace(year=x.year - j, day=28).isoformat()


# --------------------------------------------------------------- P/E chuẩn hóa
def norm_earnings_agg(mcap, e_hist, min_pts=NORM_MIN_PTS):
    """mcap: (N,) vốn hóa tại t. e_hist: (K, N) LNST TTM tại t, t-1y, ... (NaN = chưa công bố/chưa niêm yết), mọi giá trị là
    số đã biết tại thời điểm tương ứng (<= t). LNST chuẩn hóa mỗi mã = trung bình các mốc có (>= min_pts mốc, cả số âm).
    Trả (pe_norm, coverage): Σ vốn hóa / Σ LNST chuẩn hóa trên các mã đủ mốc; Σ<=0 -> None (N/M)."""
    m = np.asarray(mcap, float)
    h = np.asarray(e_hist, float)
    hasm = ~np.isnan(m) & (m > 0)
    if not hasm.any() or h.size == 0:
        return None, None
    cnt = (~np.isnan(h)).sum(0)
    en = np.where(cnt >= min_pts, np.nansum(h, 0) / np.maximum(cnt, 1), np.nan)
    ok = hasm & ~np.isnan(en)
    if not ok.any():
        return None, None
    cov = float(m[ok].sum() / m[hasm].sum())
    s = float(en[ok].sum())
    mc = float(m[ok].sum())
    return (float(mc / s) if s > 0 and mc / s <= PE_NM_MAX else None), cov


def norm_roe_pe(mcap, equity, roe_hist, win=ROE_NORM_WIN, min_obs=ROE_NORM_MIN):
    """P/E chuẩn hóa theo ROE = Σ vốn hóa / (trung vị ROE tổng hợp `win` tháng đến t x ΣVCSH hiện tại) trên mã có VCSH > 0.
    roe_hist: ROE tổng hợp các tháng đến t (gồm t), None/NaN bỏ qua; < min_obs quan sát hoặc trung vị <= 0 -> None."""
    m, b = np.asarray(mcap, float), np.asarray(equity, float)
    r = _nz(roe_hist)[-win:]
    r = r[~np.isnan(r)]
    ok = ~np.isnan(m) & (m > 0) & ~np.isnan(b) & (b > 0)
    if len(r) < min_obs or not ok.any():
        return None
    med = float(np.median(r))
    if med <= 0:
        return None
    v = float(m[ok].sum() / (med * b[ok].sum()))
    return v if v <= PE_NM_MAX else None


# --------------------------------------------------------------- residual P/B theo ROE
def rolling_pb_resid(pb, roe, g=None, min_train=RESID_MIN_TRAIN):
    """Residual log P/B tại t = log(PB_t) - (a + b ROE_t [+ c g_t]), a, b (c) fit OLS CHỈ trên các tháng s < t
    có PB > 0 và ROE > 0 (và g hữu hạn nếu dùng g). Cần >= min_train quan sát train và biến giải thích tại t hợp lệ;
    ngược lại None. Residual dương = P/B cao hơn mức ROE giải thích (đắt), âm = rẻ. Trả (resid[T], meta[T]=(n_train, R2) hoặc None)."""
    pb, roe = _nz(pb), _nz(roe)
    gg = None if g is None else _nz(g)
    T = len(pb)
    res = [None] * T
    meta = [None] * T
    ok = (pb > 0) & (roe > 0)
    if gg is not None:
        ok &= np.isfinite(gg)
    ly = np.log(np.where(pb > 0, pb, 1.0))
    X = np.column_stack([np.ones(T), np.where(np.isnan(roe), 0, roe)] + ([np.where(np.isnan(gg), 0, gg)] if gg is not None else []))
    for t in range(T):
        if not ok[t]:
            continue
        tr = np.where(ok[:t])[0]
        if len(tr) < min_train:
            continue
        beta, *_ = np.linalg.lstsq(X[tr], ly[tr], rcond=None)
        fit = X[tr] @ beta
        sst = float(((ly[tr] - ly[tr].mean()) ** 2).sum())
        r2 = 1 - float(((ly[tr] - fit) ** 2).sum()) / sst if sst > 0 else None
        res[t] = float(ly[t] - X[t] @ beta)
        meta[t] = (int(len(tr)), r2)
    return res, meta


def justified_pb(roe, ke=KE_ASSUMED, g=G_ASSUMED):
    """P/B hợp lý Gordon = (ROE - g) / (Ke - g). Chỉ khi Ke > g; ROE <= g (kết quả <= 0) -> None."""
    if not (ke > g):
        return [None] * len(roe)
    out = []
    for x in roe:
        if not _isnum(x):
            out.append(None)
            continue
        v = (x - g) / (ke - g)
        out.append(float(v) if v > 0 else None)
    return out


def relative(a, b):
    """a / b theo từng phần tử; thiếu hoặc b <= 0 hoặc a <= 0 -> None (N/M, không nối)."""
    out = []
    for x, y in zip(a, b):
        out.append(float(x / y) if _isnum(x) and _isnum(y) and x > 0 and y > 0 else None)
    return out


# --------------------------------------------------------------- độ nhạy độ trễ công bố
def lag_sensitivity(series_by_lag, win=60, min_obs=36):
    """series_by_lag: {lag_days: [P/E theo tháng]} (None = N/M); lag đầu tiên (nhỏ nhất) là cơ sở. So với cơ sở:
    số tháng so sánh, |Δ|/cơ sở trung vị / p90 / max, tỷ lệ tháng lệch > 5%, tương quan hạng của P/E, và độ lệch percentile cuốn chiếu
    (cửa sổ `win` tháng, chỉ quá khứ) trung vị / max, kèm giá trị cuối."""
    from scipy import stats as sps
    lags = sorted(series_by_lag)
    base = _nz(series_by_lag[lags[0]])

    def pct(x):
        out = np.full(len(x), np.nan)
        for t in range(len(x)):
            w = x[max(0, t - win + 1): t + 1]
            w = w[~np.isnan(w)]
            if len(w) >= min_obs and not np.isnan(x[t]):
                out[t] = 100.0 * (w < x[t]).sum() / len(w) + 50.0 * (w == x[t]).sum() / len(w)
        return out

    pb = pct(base)
    res = {}
    for L in lags:
        s = _nz(series_by_lag[L])
        ok = ~np.isnan(base) & ~np.isnan(s)
        d = {'lag_days': int(L), 'last': None if np.isnan(s[-1]) else round(float(s[-1]), 4)}
        if L != lags[0] and ok.sum() >= 3:
            rel = np.abs(s[ok] / base[ok] - 1)
            p = pct(s)
            okp = ~np.isnan(pb) & ~np.isnan(p)
            rho = sps.spearmanr(base[ok], s[ok])[0]
            d.update({'n': int(ok.sum()), 'abs_diff_median': round(float(np.median(rel)), 4), 'abs_diff_p90': round(float(np.percentile(rel, 90)), 4),
                      'abs_diff_max': round(float(rel.max()), 4), 'share_gt5pct': round(float((rel > 0.05).mean()), 3),
                      'spearman': round(float(rho), 4) if np.isfinite(rho) else None,
                      'pct60_abs_diff_median': round(float(np.median(np.abs(p[okp] - pb[okp]))), 2) if okp.any() else None,
                      'pct60_abs_diff_max': round(float(np.max(np.abs(p[okp] - pb[okp]))), 2) if okp.any() else None})
        res[str(L)] = d
    return res


# --------------------------------------------------------------- chuỗi cấp ngành từ P/E, P/B, ROE (dùng cho nguồn Wi)
def factors_from_ratios(mcap, pe, pb, roe, min_pts=NORM_MIN_PTS, step=12, years=NORM_YEARS):
    """Khi chỉ có chuỗi tháng cấp ngành (không có từng mã), LNST = vốn hóa / P/E (khi P/E > 0).
    pe_norm = vốn hóa / trung bình LNST ở các mốc t, t-12, ... (>= min_pts mốc dương/âm hợp lệ); pb_resid, pb_just như trên."""
    mc, pe_, pb_, roe_ = _nz(mcap), _nz(pe), _nz(pb), _nz(roe)
    T = len(mc)
    with np.errstate(invalid='ignore', divide='ignore'):
        E = np.where((pe_ > 0) & (mc > 0), mc / pe_, np.nan)
    pen = [None] * T
    for t in range(T):
        pts = [E[t - j * step] for j in range(years) if t - j * step >= 0 and not np.isnan(E[t - j * step])]
        if len(pts) >= min_pts and not np.isnan(mc[t]) and np.mean(pts) > 0 and mc[t] / np.mean(pts) <= PE_NM_MAX:
            pen[t] = float(mc[t] / np.mean(pts))
    resid, _ = rolling_pb_resid(pb_, roe_)
    return {'pe_norm': pen, 'pb_resid': resid, 'pb_just': justified_pb(roe)}


def methods_catalog():
    """Mô tả phương pháp (ghi vào input -> output.methods / data_quality.factors)."""
    return [
        {'id': 'pe', 'label': 'P/E tổng hợp', 'formula': 'Σ vốn hóa / Σ LNST TTM cổ đông mẹ (cùng tập mã, gồm mã lỗ)', 'normalization': 'không',
         'limits': 'Σ LNST <= 0 -> N/M (null). LNST có hiệu lực từ ngày công bố ước lượng.'},
        {'id': 'pb', 'label': 'P/B tổng hợp', 'formula': 'Σ vốn hóa / Σ VCSH cổ đông mẹ', 'normalization': 'không',
         'limits': 'VCSH <= 0 gắn cờ qua neg_equity_mcap_ratio; Σ VCSH <= 0 -> null.'},
        {'id': 'pe_norm', 'label': f'P/E chuẩn hóa {NORM_YEARS} năm',
         'formula': f'Σ vốn hóa / Σ trung bình LNST TTM tại t, t-1y, ..., t-{NORM_YEARS - 1}y (mỗi mốc là số đã công bố tại mốc đó; mã cần >= {NORM_MIN_PTS} mốc)',
         'normalization': f'trung bình {NORM_YEARS} mốc năm của từng mã rồi cộng gộp; không điều chỉnh lạm phát',
         'limits': f'KHÔNG phải CAPE-10 (chỉ <= {NORM_YEARS} năm, danh nghĩa); mốc đầu tiên có dữ liệu >= {NORM_MIN_PTS} năm; coverage ghi ở pe_norm_cov; Σ <= 0 -> null.'},
        {'id': 'pb_resid', 'label': 'P/B hiệu chỉnh ROE (residual)',
         'formula': 'log P/B_t - (a + b ROE_t); a, b fit OLS cuốn chiếu chỉ trên tháng < t', 'normalization': f'train tối thiểu {RESID_MIN_TRAIN} tháng, chỉ P/B > 0 và ROE > 0',
         'limits': 'ROE tổng hợp biến động hẹp nên hệ số b nhiễu (xem pb_resid_r2); không dùng tăng trưởng vì tăng trưởng LNST tổng hợp bất ổn khi có mã lỗ; residual dương = đắt hơn mức ROE giải thích.'},
        {'id': 'pb_just', 'label': 'P/B hợp lý (Gordon)',
         'formula': f'(ROE - g) / (Ke - g), giả định Ke = {KE_ASSUMED:.0%}, g = {G_ASSUMED:.0%}', 'normalization': 'không',
         'limits': 'Ke, g là GIẢ ĐỊNH cố định (không phải dữ liệu); chỉ tính khi Ke > g và ROE > g. Chỉ để tham khảo, chưa đưa vào kiểm định.'},
        {'id': 'pe_rel', 'label': 'P/E tương đối so với rổ tham chiếu', 'formula': 'P/E tổng hợp ngành / P/E tổng hợp rổ tham chiếu', 'normalization': 'cùng phương pháp, cùng PIT',
         'limits': 'Rổ tham chiếu KHÔNG phải toàn thị trường (xem data_quality.factors.reference); null khi thiếu mẫu số hợp lệ.'},
        {'id': 'pb_rel', 'label': 'P/B tương đối so với rổ tham chiếu', 'formula': 'P/B tổng hợp ngành / P/B tổng hợp rổ tham chiếu', 'normalization': 'cùng phương pháp, cùng PIT',
         'limits': 'Như pe_rel.'},
    ]
