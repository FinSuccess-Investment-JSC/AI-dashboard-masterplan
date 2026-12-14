#!/usr/bin/env python3
"""Dữ liệu đầu vào cho Valuation Backtest (09/12/2026): data/valuation-backtest/input/<khóa>.json.

Mỗi ngành một file: chỉ số giá ngành (vốn hóa / đều / thanh khoản) theo ngày + P/E, P/B tổng hợp theo tháng.
Nguồn công khai (không token): VNDirect finfo v4/stock_prices, v4/ratios (51003 vốn hóa, 51006 P/E, 51012 P/B,
dùng để đối chiếu), v4/financial_statements (LNST cổ đông mẹ 23000, VCSH 14000, lợi ích CĐ không kiểm soát 14240,
kèm createdDate), v4/events (cổ tức tiền mặt), v4/stocks; VN-Index từ entrade chart-api.

Quy tắc (ghi lại trong sources / data_quality của từng file):
  * P/E tổng hợp = Σ vốn hóa / Σ LNST TTM cổ đông mẹ cùng tập mã; P/B tương tự với VCSH cổ đông mẹ (không trung bình cộng).
  * LNST TTM = tổng 4 quý liên tiếp của 23000; có hiệu lực từ ngày công bố ước lượng (createdDate nếu hợp lệ, ngược lại hạn luật định:
    quý 1-3 = cuối quý + 45 ngày, quý 4 = cuối năm + 90 ngày). Chuỗi P/E của VNDirect KHÔNG dùng vì đổi bậc đúng ngày cuối quý (không PIT).
  * Rổ theo ngày: mã vào rổ từ ngày đầu tiên có cả giá lẫn vốn hóa; mã hủy niêm yết rời rổ sau phiên cuối.
  * Rổ thanh khoản: mã có trung vị 60 phiên gần nhất (đến phiên t-1) GTGD khớp lệnh >= 1 tỷ đồng/phiên, tối thiểu 20 phiên.

Dùng: python scripts/build_valuation_bt_input.py            # mọi ngành, power trước
      python scripts/build_valuation_bt_input.py power ship   # chỉ các khóa này
      --no-fetch (chỉ dùng cache)   --refresh (tải lại cache)
"""
import datetime as dt
import json
import ssl
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import valuation_factors as vf  # noqa: E402
CACHE = ROOT / 'data' / 'raw' / 'valuation-bt-cache'
OUT = ROOT / 'data' / 'valuation-backtest' / 'input'
DAILY_DIR = ROOT / 'data' / 'valuation-daily'
WI_INPUT = OUT / 'power_wi.json'

FINFO = 'https://api-finfo.vndirect.com.vn/v4/'
URL_PRICE = FINFO + 'stock_prices?sort=date:asc&q=code:{t}~date:gte:2013-01-01&size=5000'
URL_RATIO = FINFO + 'ratios?q=code:{t}~itemCode:51003,51006,51012&size=10000&sort=reportDate:asc'
URL_FS = (FINFO + 'financial_statements?q=code:{t}~reportType:QUARTER~modelType:1,2~itemCode:14000,14240,23000'
          '~fiscalDate:gte:2015-01-01&size=1000&sort=fiscalDate:asc')
URL_EVT = FINFO + 'events?q=code:{t}&size=300&sort=effectiveDate:desc'
URL_STOCK = FINFO + 'stocks?q=code:{t}'
URL_IDX = 'https://services.entrade.com.vn/chart-api/v2/ohlcs/index?symbol=VNINDEX&resolution=1D&from={f}&to={to}'

LABELS = {
    'agri': 'Nông nghiệp', 'auto': 'Ô tô - xe máy', 'aviation': 'Hàng không', 'beer': 'Bia', 'construction': 'Xây dựng',
    'chloralkali': 'Xút - Clo', 'dairy': 'Sữa', 'fertilizer': 'Phân bón', 'rubber': 'Cao su', 'kcn': 'BĐS khu công nghiệp', 'livestock': 'Chăn nuôi', 'oil': 'Dầu khí', 'pharma': 'Dược',
    'plastic': 'Nhựa', 'port': 'Cảng biển', 'power': 'Điện', 're': 'Bất động sản', 'retail': 'Bán lẻ',
    'seafood': 'Thủy sản', 'ship': 'Vận tải biển', 'steel': 'Thép', 'sugar': 'Mía đường', 'telecom': 'Viễn thông',
    'textile': 'Dệt may',
}
LIQ_MIN_BN = 1.0   # tỷ đồng/phiên, trung vị 60 phiên
LIQ_WIN, LIQ_MINOBS = 60, 20
SLEEP = 0.12
MCAP_COV_MIN = 0.6      # ngày/tháng có số mã có vốn hóa < 60% số mã có giá (đã vào rổ) -> lỗ hổng nguồn, không dùng làm điểm cuối tháng
MCAP_BACK_MAX = 5       # lùi tối đa số phiên trong tháng để tìm phiên đủ độ phủ; không có -> tháng null
MCAP_FFILL_W = 10       # chỉ dùng để tính TRỌNG SỐ chỉ số giá: giữ vốn hóa phiên gần nhất tối đa 10 phiên (tránh bước nhảy giả)
TOP1_DOMINANT = 0.6     # mã lớn nhất > 60% vốn hóa rổ -> ghi cờ chi phối
BREAK_ABS, BREAK_REL = 3, 0.25  # đổi số mã giữa hai tháng liên tiếp >= 3 và >= 25% -> cờ đứt gãy rổ


# ---------------------------------------------------------------- mạng
def _ctx():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def http(url):
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=60, context=_ctx()) as r:
                out = json.loads(r.read())
            time.sleep(SLEEP)
            return out
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 * (i + 1))
    raise last


def _f(x):
    return None if x is None else float(x)


def fetch_ticker(t):
    px = http(URL_PRICE.format(t=t)).get('data', [])
    prices = [[r['date'], _f(r.get('close')), _f(r.get('adClose')), _f(r.get('nmValue')), _f(r.get('ptValue')), r.get('floor')]
              for r in px if (r.get('close') or 0) > 0]
    ratios = {}
    for r in http(URL_RATIO.format(t=t)).get('data', []):
        ratios.setdefault(r['reportDate'], {})[r['itemCode']] = _f(r.get('value'))
    fs = {'np': [], 'eq': [], 'nci': []}
    for r in http(URL_FS.format(t=t)).get('data', []):
        key = {(2, 23000): 'np', (1, 14000): 'eq', (1, 14240): 'nci'}.get((int(r['modelType']), int(r['itemCode'])))
        if key and r.get('numericValue') is not None:
            fs[key].append([r['fiscalDate'], float(r['numericValue']), (r.get('createdDate') or '')[:10] or None])
    cash = []
    for r in http(URL_EVT.format(t=t)).get('data', []):
        if r.get('locale') == 'VN' and r.get('type') == 'DIVIDEND' and r.get('dividend') and r.get('effectiveDate'):
            cash.append([r['effectiveDate'], float(r['dividend'])])
    st = (http(URL_STOCK.format(t=t)).get('data') or [{}])[0]
    stock = {k: st.get(k) for k in ('status', 'floor', 'listedDate', 'delistedDate', 'companyName')}
    return {'fetched': dt.date.today().isoformat(), 'prices': prices, 'ratios': ratios, 'fs': fs, 'cash_div': cash, 'stock': stock}


def load_ticker(t, fetch=True, refresh=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f'{t}.json'
    cached = json.loads(f.read_text(encoding='utf-8')) if f.exists() else None
    if cached and not refresh and (cached.get('fetched') == dt.date.today().isoformat() or not fetch):
        return cached
    if not fetch:
        return None
    try:
        d = fetch_ticker(t)
    except Exception as e:  # noqa: BLE001
        print(t, 'lỗi tải', str(e)[:100])
        return cached
    if not d['prices']:
        print(t, 'không có giá')
        return cached
    f.write_text(json.dumps(d, separators=(',', ':')), encoding='utf-8')
    return d


def load_vnindex(fetch=True, refresh=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / '_VNINDEX.json'
    if f.exists() and not refresh and (not fetch or json.loads(f.read_text(encoding='utf-8')).get('fetched') == dt.date.today().isoformat()):
        return json.loads(f.read_text(encoding='utf-8'))['rows']
    from zoneinfo import ZoneInfo
    tz = ZoneInfo('Asia/Ho_Chi_Minh')
    d = http(URL_IDX.format(f=int(dt.datetime(2013, 1, 1, tzinfo=tz).timestamp()), to=int(time.time())))
    rows = {}
    for ts, c in zip(d['t'], d['c']):
        if c and c > 0:
            rows[dt.datetime.fromtimestamp(ts, tz).date().isoformat()] = float(c)
    rows = [[k, v] for k, v in sorted(rows.items())]
    f.write_text(json.dumps({'fetched': dt.date.today().isoformat(), 'rows': rows}), encoding='utf-8')
    return rows


# ---------------------------------------------------------------- ngày công bố & TTM
def _qkey(d):
    return int(d[:4]) * 4 + (int(d[5:7]) - 1) // 3


def avail_dates(rows):
    """rows: [[fiscalDate, value, createdDate]] -> {qkey: (value, avail_date, source)}.
    createdDate hợp lệ nếu cách cuối quý 10-120 ngày và không nạp hàng loạt (>=4 quý cùng ngày); không thì hạn luật định."""
    cnt = {}
    for _, _, c in rows:
        cnt[c] = cnt.get(c, 0) + 1
    out = {}
    for fd, v, c in rows:
        f = dt.date.fromisoformat(fd)
        deadline = f + dt.timedelta(days=90 if f.month == 12 else 45)
        lag = (dt.date.fromisoformat(c) - f).days if c else None
        if c and 10 <= lag <= 120 and cnt[c] < 4:
            out[_qkey(fd)] = (v, c, 'created')
        else:
            out[_qkey(fd)] = (v, deadline.isoformat(), 'deadline')
    return out


def ttm_series(np_rows):
    """LNST TTM theo quý: {qkey: (E_ttm, avail, fiscal_end)} khi đủ 4 quý liên tiếp; avail = max ngày công bố của 4 quý."""
    q = avail_dates(np_rows)
    fiscal = {_qkey(fd): fd for fd, _, _ in np_rows}
    out = {}
    for k in sorted(q):
        ks = [k - i for i in range(4)]
        if all(x in q for x in ks):
            out[k] = (sum(q[x][0] for x in ks), max(q[x][1] for x in ks), fiscal[k])
    return out, q


def equity_series(eq_rows, nci_rows):
    qe, qn = avail_dates(eq_rows), avail_dates(nci_rows)
    out = {}
    for k, (v, a, s) in qe.items():
        n = qn.get(k)
        out[k] = (v - (n[0] if n else 0.0), max(a, n[1]) if n else a, n is not None)
    return out


# ---------------------------------------------------------------- tổng hợp (hàm thuần, có test)
def _agg_ratio(m, x):
    """Σm/Σx trên các phần tử có cả hai; Σx<=0 -> None."""
    ok = ~np.isnan(m) & ~np.isnan(x)
    if not ok.any():
        return None
    sx = float(x[ok].sum())
    return float(m[ok].sum() / sx) if sx > 0 else None


def aggregate_valuation(mcap, earn, equity, liquid=None):
    """mcap, earn (LNST TTM), equity (VCSH cổ đông mẹ): mảng cùng độ dài, NaN = thiếu. liquid: mảng bool hoặc None.
    Trả dict các chỉ tiêu tổng hợp; None khi không tính được."""
    m, e, b = (np.asarray(a, float) for a in (mcap, earn, equity))
    hasm = ~np.isnan(m) & (m > 0)
    m = np.where(hasm, m, np.nan)

    def set_stats(mask):
        mm, ee, bb = m[mask], e[mask], b[mask]
        d = {'pe': _agg_ratio(mm, ee), 'pb': _agg_ratio(mm, bb)}
        return d

    r = {}
    ok_e = hasm & ~np.isnan(e)
    ok_b = hasm & ~np.isnan(b)
    r['pe_agg'] = _agg_ratio(m[ok_e], e[ok_e])
    r['pb_agg'] = _agg_ratio(m[ok_b], b[ok_b])
    r['ey'] = float(e[ok_e].sum() / m[ok_e].sum()) if ok_e.any() else None
    pos = ok_e & (e > 0)
    r['pe_pos'] = float(m[pos].sum() / e[pos].sum()) if pos.any() else None
    r['pe_median'] = float(np.median(m[pos] / e[pos])) if pos.any() else None
    posb = ok_b & (b > 0)
    r['pb_median'] = float(np.median(m[posb] / b[posb])) if posb.any() else None
    if ok_e.any():
        ey_mean = float(np.mean(e[ok_e] / m[ok_e]))
        r['pe_ew'] = 1.0 / ey_mean if ey_mean > 0 else None
    else:
        r['pe_ew'] = None
    if ok_b.any():
        by_mean = float(np.mean(b[ok_b] / m[ok_b]))
        r['pb_ew'] = 1.0 / by_mean if by_mean > 0 else None
    else:
        r['pb_ew'] = None
    if liquid is None:
        r['pe_liq'] = r['pb_liq'] = None
    else:
        lq = np.asarray(liquid, bool)
        r['pe_liq'] = _agg_ratio(m[ok_e & lq], e[ok_e & lq])
        r['pb_liq'] = _agg_ratio(m[ok_b & lq], b[ok_b & lq])
    both = ok_e & ~np.isnan(b)
    sb = float(b[both].sum()) if both.any() else 0.0
    r['roe_ttm'] = float(e[both].sum() / sb) if both.any() and sb > 0 else None
    r['mcap'] = float(m[hasm].sum()) if hasm.any() else None
    r['n_const'] = int(hasm.sum())
    r['n_neg_earn'] = int((ok_e & (e < 0)).sum())
    r['n_neg_equity'] = int((ok_b & (b <= 0)).sum())
    r['coverage'] = float(m[both].sum() / m[hasm].sum()) if hasm.any() else None
    return r


def growth_yoy(earn_now, earn_prev):
    """Σ LNST TTM hiện tại / Σ cùng kỳ năm trước - 1 trên các mã có cả hai; nền <= 0 -> None."""
    a, p = np.asarray(earn_now, float), np.asarray(earn_prev, float)
    ok = ~np.isnan(a) & ~np.isnan(p)
    if not ok.any() or p[ok].sum() <= 0:
        return None
    return float(a[ok].sum() / p[ok].sum() - 1.0)


# ---------------------------------------------------------------- dựng cho một ngành
def month_ends(cal):
    out = {}
    for i, d in enumerate(cal):
        out[d[:7]] = i
    return [out[k] for k in sorted(out)]


def pick_month_ends(mi0, cal, gap_day):
    """Điểm cuối tháng: nếu phiên cuối là lỗ hổng vốn hóa thì lùi tối đa MCAP_BACK_MAX phiên trong tháng; không có -> tháng null."""
    mi, null_m, shifted = [], set(), []
    for a, i0 in enumerate(mi0):
        if not gap_day[i0]:
            mi.append(i0); continue
        m0 = cal[i0][:7]
        cand = [i0 - k for k in range(1, MCAP_BACK_MAX + 1) if i0 - k >= 0 and cal[i0 - k][:7] == m0 and not gap_day[i0 - k]]
        if cand:
            mi.append(cand[0]); shifted.append({'month': m0, 'from': cal[i0], 'to': cal[cand[0]]})
        else:
            mi.append(i0); null_m.add(a)
    return mi, null_m, shifted


def top1_share(m_row):
    """(tỷ trọng, chỉ số cột) của mã vốn hóa lớn nhất / tổng rổ; (None, None) nếu rỗng."""
    m = np.asarray(m_row, float)
    if np.isnan(m).all() or np.nansum(m) <= 0:
        return None, None
    j = int(np.nanargmax(m))
    return float(m[j] / np.nansum(m)), j


def ex_top1_valuation(mcap, earn, equity, min_n=3):
    """P/E, P/B tổng hợp của rổ sau khi bỏ mã vốn hóa lớn nhất TẠI THÁNG NÀY (chỉ dùng hàng tháng t, không dữ liệu tương lai).
    Trả (pe, pb, chỉ số cột mã bị bỏ). Sau khi bỏ còn < min_n mã có vốn hóa -> (None, None, j)."""
    m = np.asarray(mcap, float)
    hasm = ~np.isnan(m) & (m > 0)
    if not hasm.any():
        return None, None, None
    j = int(np.nanargmax(np.where(hasm, m, -np.inf)))
    keep = hasm.copy()
    keep[j] = False
    if int(keep.sum()) < min_n:
        return None, None, j
    r = aggregate_valuation(np.where(keep, m, np.nan), earn, equity, None)
    return r['pe_agg'], r['pb_agg'], j


MIN_NAMES_FULL, WEIGHT_CAP = 4, 0.30   # SPEC v2 mục 7: trần 30%/mã cần >= 4 mã đủ điều kiện mới phân bổ đủ 100%


def pit_grade(src_counts, wi=False):
    """Phân loại PIT 3 cấp (SPEC v2 mục 1) từ số quý BCTC theo nguồn ngày hiệu lực {'created': n, 'deadline': m}.
    Cấp 1 (xác minh đúng giá trị + vintage + ngày công bố) KHÔNG có nguồn nào đạt: createdDate là ngày bản ghi của nhà cung cấp, chưa chứng minh là ngày công bố,
    và giá trị là bản mới nhất (không lưu vintage). VNDirect = cấp 2 (ngày công bố ước lượng). WiData bản nạp 2026 (wi=True) = cấp 3. Không có BCTC = cấp 3."""
    created, deadline = int((src_counts or {}).get('created', 0)), int((src_counts or {}).get('deadline', 0))
    total = created + deadline
    if wi:
        return {'grade': 3, 'announce_date_quality': 'none_estimated_lag',
                'reason': 'Chuỗi WiData (bản nạp 2026) là số mới nhất chiếu về quá khứ, không có ngày công bố thực của từng mã/quý; P/E, P/B, ROE chỉ dựng lại với độ trễ 45 ngày. Chỉ dùng mô tả/độ nhạy.'}
    if total == 0:
        return {'grade': 3, 'announce_date_quality': 'none',
                'reason': 'Không có BCTC quý nào để xác định ngày công bố: không dựng được PIT.'}
    pc, pd_ = 100.0 * created / total, 100.0 * deadline / total
    q = 'estimated_statutory' if created == 0 else 'mixed_vendor_created_and_statutory'
    return {'grade': 2, 'announce_date_quality': q,
            'reason': (f'PIT giả lập (cấp 2): {pc:.0f}% quý BCTC ({created}/{total}) dùng createdDate của VNDirect (10-120 ngày sau cuối quý, không nạp hàng loạt; '
                       f'là ngày bản ghi của nhà cung cấp, chưa xác minh là ngày công bố) và {pd_:.0f}% ({deadline}/{total}) dùng hạn luật định (ước lượng, bảo thủ). '
                       'Giá trị là bản mới nhất của nguồn (không có vintage), nên không đạt cấp 1 (PIT xác minh).')}


def classify_basket_month(i, prev_i, joined, last_idx, delisted, has_price, has_mcap):
    """Độ phủ vốn hóa theo SỐ MÃ tại chỉ số phiên i. Mảng theo mã. Trả (n_basket, n_mcap, gap_kind).
    Rổ tại i = mã đã vào rổ (i >= joined), trừ mã hủy niêm yết đã rời từ trước tháng này (last_idx <= prev_i).
    gap_kind (chỉ xác định được từ dữ liệu giá/vốn hóa, không có nguồn đình chỉ riêng):
      'vendor_gap' = có giá nhưng thiếu vốn hóa; 'delisted' = mã hủy niêm yết có phiên giá cuối trong tháng này;
      'unknown' = không có giá (đình chỉ/không giao dịch/thiếu giá không phân biệt được); 'mixed' = nhiều loại; None = không thiếu."""
    kinds, nb, nm = set(), 0, 0
    for j in range(len(joined)):
        if i < joined[j]:
            continue
        gone = i > last_idx[j]
        if gone and delisted[j] and last_idx[j] <= prev_i:
            continue
        nb += 1
        if has_mcap[j]:
            nm += 1
        elif gone:
            kinds.add('delisted' if delisted[j] else 'unknown')
        elif has_price[j]:
            kinds.add('vendor_gap')
        else:
            kinds.add('unknown')
    kind = None if not kinds else (next(iter(kinds)) if len(kinds) == 1 else 'mixed')
    return nb, nm, kind


def basket_flag(n_liq, n_const):
    """Đếm tháng rổ thanh khoản < MIN_NAMES_FULL mã trên các tháng có rổ hợp lệ (n_const > 0). Chỉ đo, không đổi cách tính rổ."""
    pairs = [(a, b) for a, b in zip(n_liq, n_const) if a is not None and b]
    below = sum(1 for a, _ in pairs if a < MIN_NAMES_FULL)
    return {'min_names_for_full_allocation': MIN_NAMES_FULL, 'cap': WEIGHT_CAP, 'months_below_min': below, 'months_total': len(pairs),
            'note': (f'Rổ thanh khoản (trung vị {LIQ_WIN} phiên >= {LIQ_MIN_BN:g} tỷ đồng/phiên) có < {MIN_NAMES_FULL} mã ở {below}/{len(pairs)} tháng: với trần {WEIGHT_CAP:.0%}/mã '
                     'không phân bổ đủ 100% (phần còn lại là tiền mặt hoặc không nhận quan sát). Chỉ đo và ghi cờ, không đổi cách tính rổ.')}


def free_float_flag():
    return {'available': False,
            'note': 'Không có free-float lịch sử. Trọng số chỉ số giá và tổng hợp = vốn hóa (phiên trước), không phải free-float PIT; không gọi trọng số hiện tại kéo ngược là free-float.'}


def return_index_flag(applied, skipped, has_tr):
    return {'price_basis': 'price_return',
            'px': 'Chỉ số giá ngành cap-weight, trọng số = vốn hóa phiên trước (biết trước kỳ) x lợi suất giá của mã (adClose điều chỉnh tách/thưởng, loại cổ tức tiền mặt khi sự kiện khớp); không tính từ tỷ lệ tổng vốn hóa tháng sau/trước',
            'vni': 'VN-Index chỉ số giá (không gồm cổ tức)',
            'px_tr_available': bool(has_tr), 'cash_dividend_events_applied': applied, 'cash_dividend_events_skipped': skipped,
            'note': 'px_tr = tổng lợi suất ngành (cổ tức tái đầu tư, trọng số như px); benchmark VN-Index chỉ có price nên KHÔNG so trực tiếp px_tr với VN-Index, chỉ lưu để dùng sau. RS dùng px so với vni.'}


def pit_stats(tick_data):
    """Kiểm PIT: ngày mẫu số P/E của VNDirect (mcap/PE) đổi bậc so với cuối quý; độ trễ công bố của số tự dựng."""
    off = {'0': 0, '1_19': 0, '20_90': 0, 'other': 0}
    steps = 0
    first_off = {'0': 0, '1_19': 0, '20_110': 0, 'none': 0}
    lags, src = [], {'created': 0, 'deadline': 0}
    diff = []
    for t, d in tick_data.items():
        rr = d['ratios']
        prev = None
        for dte in sorted(rr):
            v = rr[dte]
            mc, pe = v.get('51003'), v.get('51006')
            if not mc or not pe:
                continue
            e = mc / pe
            if prev is not None and abs(e / prev - 1) > 0.003:
                dd_ = dt.date.fromisoformat(dte)
                qe = dt.date(dd_.year, (dd_.month - 1) // 3 * 3 + 1, 1) - dt.timedelta(days=1)  # cuối quý liền trước ngày dte
                if dd_.month in (3, 6, 9, 12) and dd_.day >= 28:
                    nxt = (dd_.replace(day=28) + dt.timedelta(days=4)).replace(day=1) - dt.timedelta(days=1)
                    if dd_ == nxt:
                        qe = dd_  # dòng gắn đúng ngày cuối quý
                k = (dd_ - qe).days
                steps += 1
                off['0' if k == 0 else '1_19' if 1 <= k <= 19 else '20_90' if 20 <= k <= 90 else 'other'] += 1
            prev = e
        ttm, q = ttm_series(d['fs']['np'])
        stepd = []
        pv = None
        for dte in sorted(rr):
            mc, pe = rr[dte].get('51003'), rr[dte].get('51006')
            if mc and pe:
                if pv is not None and abs(mc / pe / pv - 1) > 0.003:
                    stepd.append(dte)
                pv = mc / pe
        ks_ = sorted(ttm)
        for a_, k in enumerate(ks_[1:], 1):
            s_ = ttm[k][2]
            if s_ < '2018-01-01' or ttm[ks_[a_ - 1]][0] == 0 or abs(ttm[k][0] / ttm[ks_[a_ - 1]][0] - 1) < 0.02 or ks_[a_ - 1] != k - 1:
                continue
            hit = next((x for x in stepd if s_ <= x <= (dt.date.fromisoformat(s_) + dt.timedelta(days=110)).isoformat()), None)
            if hit is None:
                first_off['none'] += 1
            else:
                o_ = (dt.date.fromisoformat(hit) - dt.date.fromisoformat(s_)).days
                first_off['0' if o_ == 0 else '1_19' if o_ < 20 else '20_110'] += 1
        for k, (val, a, s, ) in {k: (v[0], v[1], v[2]) for k, v in ttm.items()}.items():
            if s >= '2018-01-01':
                lags.append((dt.date.fromisoformat(a) - dt.date.fromisoformat(s)).days)
        for v in q.values():
            src[v[2]] += 1
        for k, (val, a, s) in ttm.items():
            v = rr.get(s, {})
            mc, pe = v.get('51003'), v.get('51006')
            if mc and pe and val > 0:
                diff.append(abs(val / (mc / pe) - 1))
    return {
        'method': 'Ngày đổi bậc của mẫu số P/E VNDirect (51003/51006) so với ngày kết thúc quý gần nhất',
        'vendor_pe_steps': steps,
        'vendor_pe_step_offset_days': off,
        'vendor_pe_step_share_at_quarter_end': round(off['0'] / steps, 3) if steps else None,
        'vendor_pe_first_step_after_ttm_change': first_off,
        'vendor_pe_first_step_share_at_quarter_end': round(first_off['0'] / max(1, sum(first_off.values())), 3),
        'own_ttm_lag_days_median': float(np.median(lags)) if lags else None,
        'own_ttm_lag_days_p10_p90': [float(np.percentile(lags, 10)), float(np.percentile(lags, 90))] if lags else None,
        'own_avail_source_quarters': src,
        'own_ttm_vs_vendor_pe_denominator_median_abs_diff': round(float(np.median(diff)), 4) if diff else None,
    }


# ---------------------------------------------------------------- yếu tố v2: rổ tham chiếu, độ nhạy độ trễ, đối chiếu Wi
def reference_monthly(ref_tickers, cal, mi, fetch=True):
    """P/E, P/B tổng hợp của rổ tham chiếu (cùng phương pháp, cùng PIT: vốn hóa tại t, LNST/VCSH theo ngày công bố ước lượng) tại cuối tháng.
    Rổ = hợp các mã của MỌI ngành dashboard khác (không gồm ngân hàng, chứng khoán, bảo hiểm vì dashboard không có). Chỉ dùng mã có cache/tải được."""
    used, miss = [], []
    cols = []
    for t in sorted(ref_tickers):
        d = load_ticker(t, fetch, False)
        if not d or not d['prices'] or not d['fs']['np']:
            miss.append(t)
            continue
        px = {r[0] for r in d['prices']}
        ttm = ttm_series(d['fs']['np'])[0]
        eq = equity_series(d['fs']['eq'], d['fs']['nci'])
        M = np.full(len(mi), np.nan); E = np.full(len(mi), np.nan); B = np.full(len(mi), np.nan)
        for a, i in enumerate(mi):
            d0 = cal[i]
            mc = d['ratios'].get(d0, {}).get('51003')
            if mc and d0 in px:
                M[a] = mc / 1e9
            v = vf.ttm_asof(ttm, d0)
            if v is not None:
                E[a] = v / 1e9
            ks = [k for k, x in eq.items() if x[1] <= d0]
            if ks:
                B[a] = eq[max(ks)][0] / 1e9
        if np.isfinite(M).any():
            cols.append((M, E, B)); used.append(t)
        else:
            miss.append(t)
    pe, pb, n = [], [], []
    for a in range(len(mi)):
        if not cols:
            pe.append(None); pb.append(None); n.append(0); continue
        r = aggregate_valuation([c[0][a] for c in cols], [c[1][a] for c in cols], [c[2][a] for c in cols])
        pe.append(r['pe_agg']); pb.append(r['pb_agg']); n.append(r['n_const'])
    return {'pe': pe, 'pb': pb, 'n': n, 'tickers': used, 'missing': miss}


def wi_crosscheck(monthly):
    """So chuỗi tháng VNDirect (rổ dashboard) với chuỗi WiData ngành Điện (input/power_wi.json) trên các tháng trùng; giữ nhãn nguồn."""
    if not WI_INPUT.exists():
        return None
    w = json.loads(WI_INPUT.read_text(encoding='utf-8'))['monthly']
    wm = {d[:7]: i for i, d in enumerate(w['dates'])}
    out = {'source': 'WiData sector 384 (input/power_wi.json), PIT trễ 45 ngày; rổ theo phân ngành Wi, khác rổ dashboard (VNDirect)',
           'wi_first_month': w['dates'][0][:7], 'wi_first_pe': next((w['dates'][i][:7] for i, v in enumerate(w['pe_agg']) if v is not None), None)}
    for k in ('pe_agg', 'pb_agg', 'roe_ttm'):
        a, b = [], []
        for i, d in enumerate(monthly['dates']):
            j = wm.get(d[:7])
            if j is not None and monthly[k][i] is not None and w[k][j] is not None:
                a.append(monthly[k][i]); b.append(w[k][j])
        if len(a) >= 12:
            a, b = np.array(a), np.array(b)
            out[k] = {'n_months': len(a), 'corr_log' if k != 'roe_ttm' else 'corr': round(float(np.corrcoef(np.log(a) if k != 'roe_ttm' else a, np.log(b) if k != 'roe_ttm' else b)[0, 1]), 3),
                      'median_ratio_wi_over_vnd': round(float(np.median(b / a)), 3), 'median_abs_diff_pct': round(float(np.median(np.abs(b / a - 1))), 3)}
    return out


def enrich_wi():
    """Thêm pe_norm, pb_resid, pb_just (suy từ chuỗi cấp ngành) vào input/power_wi.json; nguồn Wi giữ nhãn riêng (từ 2014)."""
    if not WI_INPUT.exists():
        return None
    inp = json.loads(WI_INPUT.read_text(encoding='utf-8'))
    m = inp['monthly']
    f = vf.factors_from_ratios(m['mcap'], m['pe_agg'], m['pb_agg'], m['roe_ttm'])
    rr_ = lambda a, nd: [None if x is None else round(float(x), nd) for x in a]  # noqa: E731
    m['pe_norm'] = rr_(f['pe_norm'], 4)
    m['pb_resid'] = rr_(f['pb_resid'], 4)
    m['pb_just'] = rr_(f['pb_just'], 4)
    for k, why in (('pe_rel', 'Wi không có rổ thị trường nhất quán'), ('pb_rel', 'Wi không có rổ thị trường nhất quán')):
        m[k] = [None] * len(m['dates'])
    nz = lambda a: sum(x is not None for x in a)  # noqa: E731
    dq = inp.setdefault('data_quality', {})
    dq['factors'] = {'source_label': 'WiData (sector 384) – dựng từ chuỗi cấp ngành, không có số liệu từng mã',
                     'pe_norm': f'LNST = vốn hóa / P/E (P/E > 0) tại các mốc năm t, t-12T ...; trung bình >= {vf.NORM_MIN_PTS} mốc trong {vf.NORM_YEARS} năm',
                     'pb_resid': 'như nguồn VNDirect, ROE = eps/bvps trễ 45 ngày của Wi', 'valid_months': {k: nz(m[k]) for k in ('pe_norm', 'pb_resid', 'pb_just')},
                     'not_available': ['loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio', 'pe_rel', 'pb_rel',
                                       'Wi chỉ cho tổng LNST ngành (luôn dương) và không có từng mã nên không có tỷ lệ lỗ / VCSH âm / rổ thị trường']}
    # Cờ PIT / free-float / rổ đầu tư của nguồn Wi lấy đúng một chỗ (build_valuation_bt_wi.wi_quality_flags), có pit_lag_days;
    # trước 14/12/2026 hàm này ghi đè bằng pit_grade(wi=True) thiếu pit_lag_days nên job refresh rơi ở test_valuation_bt_input.
    from build_valuation_bt_wi import wi_quality_flags
    dq.update(wi_quality_flags())
    inp['price_basis'] = 'price_return'
    inp.get('daily', {})['price_basis'] = 'price_return'
    inp['methods'] = vf.methods_catalog()
    inp['metric_catalog'] = [
        {'id': 'pe', 'label': 'P/E', 'available': True, 'why_not': None}, {'id': 'pb', 'label': 'P/B', 'available': True, 'why_not': None},
        {'id': 'pe_norm', 'label': f'P/E chuẩn hóa {vf.NORM_YEARS}N', 'available': nz(m['pe_norm']) >= 36, 'why_not': None if nz(m['pe_norm']) >= 36 else 'chưa đủ tháng hợp lệ'},
        {'id': 'pb_resid', 'label': 'P/B hiệu chỉnh ROE', 'available': nz(m['pb_resid']) >= 36, 'why_not': None if nz(m['pb_resid']) >= 36 else 'chưa đủ tháng hợp lệ'},
        {'id': 'pe_rel', 'label': 'P/E tương đối', 'available': False, 'why_not': 'Nguồn Wi chỉ có ngành Điện, không có P/E thị trường cùng phương pháp'},
        {'id': 'pb_rel', 'label': 'P/B tương đối', 'available': False, 'why_not': 'Nguồn Wi chỉ có ngành Điện, không có P/B thị trường cùng phương pháp'}]
    WI_INPUT.write_text(json.dumps(inp, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    return dq['factors']['valid_months']


def build_key(key, tickers, delisted_extra, fetch=True, refresh=False, ref_tickers=None):
    td = {}
    for t in tickers + [x for x in delisted_extra if x not in tickers]:
        d = load_ticker(t, fetch, refresh)
        if d and d['prices'] and any(v.get('51003') for v in d['ratios'].values()):
            td[t] = d
        else:
            print(f'  [{key}] bỏ {t}: thiếu giá/vốn hóa')
    if not td:
        raise RuntimeError('rổ rỗng')
    vni = load_vnindex(fetch, refresh)
    vni_d = dict(vni)

    # lịch phiên = ngày VN-Index; bắt đầu = ngày đầu có giá + vốn hóa của mã bất kỳ
    firsts = {}
    for t, d in td.items():
        px = {r[0] for r in d['prices']}
        ds = sorted(x for x, v in d['ratios'].items() if v.get('51003') and x in px)
        if ds:
            firsts[t] = ds[0]
    start = min(firsts.values())
    last_mc = max(x for d in td.values() for x, v in d['ratios'].items() if v.get('51003'))  # sau ngày này chưa có vốn hóa (phiên hôm nay)
    alld = {d for d, _ in vni if start <= d <= last_mc}
    for t, d in td.items():
        alld |= {r[0] for r in d['prices'] if start <= r[0] <= last_mc}
    cal = sorted(alld)  # VN-Index entrade thiếu vài phiên: lấy thêm phiên có giá cổ phiếu, vni để null ở phiên thiếu
    idx = {d: i for i, d in enumerate(cal)}
    T, tick = len(cal), sorted(firsts)
    N = len(tick)
    nanm = lambda: np.full((T, N), np.nan)  # noqa: E731
    CLOSE, ADJ, MC, VAL = nanm(), nanm(), nanm(), nanm()
    cashd = {}
    cons = {}
    for j, t in enumerate(tick):
        d = td[t]
        hist, last = [], None
        for dte, close, adj, nm, pt, fl in d['prices']:
            if dte not in idx:
                continue
            i = idx[dte]
            CLOSE[i, j], ADJ[i, j] = close, adj if adj else np.nan
            VAL[i, j] = (nm or 0.0) / 1e9
            if fl != last:
                hist.append([dte, fl]); last = fl
        for dte, v in d['ratios'].items():
            if dte in idx and v.get('51003') and not np.isnan(CLOSE[idx[dte], j]):
                MC[idx[dte], j] = v['51003'] / 1e9
        cashd[t] = {a: b for a, b in d['cash_div']}
        st = d['stock']
        delisted = st.get('delistedDate') if st.get('status') == 'delisted' else None
        cons[t] = {'listed_from': firsts[t], 'delisted': delisted, 'exchange_history': hist,
                   'listed_date_vendor': st.get('listedDate'), 'status_vendor': st.get('status')}
    joined = np.array([idx[firsts[t]] for t in tick])
    # sau phiên giá cuối của mã hủy niêm yết: không còn quan sát (NaN) -> tự rời rổ

    # lợi suất ngày: tổng (adClose) và giá (loại cổ tức tiền mặt khi sự kiện khớp ngày & mức điều chỉnh)
    with np.errstate(invalid='ignore', divide='ignore'):
        RA = np.full((T, N), np.nan); RC = np.full((T, N), np.nan)
        RA[1:] = ADJ[1:] / ADJ[:-1] - 1
        RC[1:] = CLOSE[1:] / CLOSE[:-1] - 1
    RP = RA.copy()
    applied = skipped = 0
    for j, t in enumerate(tick):
        for dte, div in cashd[t].items():
            if dte not in idx or idx[dte] == 0:
                continue
            i = idx[dte]
            if np.isnan(RA[i, j]) or np.isnan(RC[i, j]):
                continue
            dd = div / (CLOSE[i - 1, j] * 1000.0)
            if abs((RA[i, j] - RC[i, j]) - dd) <= max(0.3 * dd, 0.002):
                RP[i, j] = RC[i, j]; applied += 1
            else:
                skipped += 1

    # thanh khoản: trung vị 60 phiên đến t-1 của GTGD khớp lệnh
    Vz = np.where(np.arange(T)[:, None] >= joined[None, :], np.nan_to_num(VAL), np.nan)
    import pandas as pd
    med = pd.DataFrame(Vz).rolling(LIQ_WIN, min_periods=LIQ_MINOBS).median().to_numpy()
    LIQ = np.zeros((T, N), bool)
    LIQ[1:] = np.nan_to_num(med[:-1], nan=0.0) >= LIQ_MIN_BN

    def chain(R, weights):
        lvl = np.full(T, np.nan); n = np.zeros(T, int)
        lvl[0] = 100.0
        for i in range(1, T):
            w = weights(i)
            ok = ~np.isnan(R[i]) & (w > 0)
            if ok.any():
                ww = w[ok] / w[ok].sum()
                lvl[i] = lvl[i - 1] * (1 + float((ww * R[i][ok]).sum()))
            else:
                lvl[i] = lvl[i - 1]
            n[i] = int(ok.sum())
        return lvl, n

    # trọng số: vốn hóa phiên trước, giữ giá trị gần nhất tối đa MCAP_FFILL_W phiên (lỗ hổng nguồn không làm rổ co lại giả)
    MCw = pd.DataFrame(MC).ffill(limit=MCAP_FFILL_W).to_numpy()
    Mprev = lambda i: np.nan_to_num(MCw[i - 1], nan=0.0)  # noqa: E731
    px, n_px = chain(RP, Mprev)
    tr, _ = chain(RA, Mprev)
    pxew, _ = chain(RP, lambda i: (~np.isnan(MCw[i - 1])).astype(float))
    pxliq, _ = chain(RP, lambda i: np.where(LIQ[i], np.nan_to_num(MCw[i - 1], nan=0.0), 0.0))
    vniv = np.array([vni_d.get(d, np.nan) for d in cal]); vniv = vniv / vniv[~np.isnan(vniv)][0] * 100
    n_vni_gap = int(np.isnan(vniv).sum())
    has = ~np.isnan(MC) & ~np.isnan(CLOSE)
    n_price = (~np.isnan(CLOSE) & (np.arange(T)[:, None] >= joined[None, :])).sum(1)
    n_have = has.sum(1)
    gap_day = (n_price > 0) & (n_have < MCAP_COV_MIN * n_price)   # lỗ hổng vốn hóa của nguồn
    last_idx = np.array([int(np.where(~np.isnan(CLOSE[:, j]))[0].max()) for j in range(N)])
    is_delisted = [cons[t]['status_vendor'] == 'delisted' for t in tick]
    mcap = np.where(has.any(1) & ~gap_day, np.nansum(MC, 1), np.nan)
    Vm = np.where(has, np.nan_to_num(VAL), 0.0).sum(1)
    adtv = lambda w: pd.Series(Vm).rolling(w, min_periods=w).mean().to_numpy()  # noqa: E731

    # ------------- hàng tháng
    mi0 = month_ends(cal)
    mi, null_m, shifted = pick_month_ends(mi0, cal, gap_day)
    mrow = lambda a, i: np.full(N, np.nan) if a in null_m else np.where(has[i], MC[i], np.nan)  # noqa: E731
    E_m, B_m = np.full((len(mi), N), np.nan), np.full((len(mi), N), np.nan)
    ttm, eqs = {}, {}
    for j, t in enumerate(tick):
        ttm[t] = ttm_series(td[t]['fs']['np'])[0]
        eqs[t] = equity_series(td[t]['fs']['eq'], td[t]['fs']['nci'])
    for a, i in enumerate(mi):
        d0 = cal[i]
        for j, t in enumerate(tick):
            ks = [k for k, v in ttm[t].items() if v[1] <= d0]
            if ks:
                E_m[a, j] = ttm[t][max(ks)][0] / 1e9
            ks = [k for k, v in eqs[t].items() if v[1] <= d0]
            if ks:
                B_m[a, j] = eqs[t][max(ks)][0] / 1e9
    keys = ['pe_agg', 'pb_agg', 'ey', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'roe_ttm', 'mcap',
            'n_const', 'n_neg_earn', 'n_neg_equity', 'coverage']
    mon = {k: [] for k in keys + ['eps_growth_yoy']}
    for a, i in enumerate(mi):
        m_row = mrow(a, i)
        r = aggregate_valuation(m_row, E_m[a], B_m[a], LIQ[i])
        for k in keys:
            mon[k].append(r[k])
        g = growth_yoy(E_m[a], E_m[a - 12]) if a >= 12 else None
        mon['eps_growth_yoy'].append(g)
    mon['top1_mcap_share'], top1_tk = [], []
    for a, i in enumerate(mi):
        m_row = mrow(a, i)
        sh, jj = top1_share(m_row)
        mon['top1_mcap_share'].append(sh); top1_tk.append(None if jj is None else tick[jj])
    mon['pe_ex_top1'], mon['pb_ex_top1'] = [], []
    for a, i in enumerate(mi):
        pe_x, pb_x, _ = ex_top1_valuation(mrow(a, i), E_m[a], B_m[a])
        mon['pe_ex_top1'].append(pe_x); mon['pb_ex_top1'].append(pb_x)
    mon_vni_pe = [None] * len(mi)
    bk = {'n_basket': [], 'coverage_n': [], 'n_liq': [], 'gap_kind': []}
    shifted_m = {x['month'] for x in shifted}
    for a, i in enumerate(mi):
        mr = mrow(a, i)
        prev_i = mi[a - 1] if a else -1
        nb, nm, kind = classify_basket_month(i, prev_i, joined, last_idx, is_delisted, ~np.isnan(CLOSE[i]), ~np.isnan(mr))
        if cal[i][:7] in shifted_m or a in null_m:
            kind = 'vendor_gap' if kind in (None, 'vendor_gap') else 'mixed'
        bk['n_basket'].append(nb)
        bk['coverage_n'].append(round(nm / nb, 4) if nb else None)
        bk['n_liq'].append(None if a in null_m else int((LIQ[i] & ~np.isnan(mr)).sum()))
        bk['gap_kind'].append(kind)

    # ------------- yếu tố v2 (valuation_factors): chỉ dùng dữ liệu đến t
    fx = {k: [] for k in ('loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio', 'roe_agg', 'pe_norm', 'pe_norm_cov', 'pe_norm_roe')}
    for a, i in enumerate(mi):
        d0 = cal[i]
        m_row = mrow(a, i)
        ls = vf.loss_stats(m_row, E_m[a], B_m[a])
        for k in ('loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio', 'roe_agg'):
            fx[k].append(ls[k])
        eh = np.full((vf.NORM_YEARS, N), np.nan)
        for j in range(vf.NORM_YEARS):
            dj = vf.shift_years(d0, j)
            for c, t in enumerate(tick):
                v = vf.ttm_asof(ttm[t], dj)
                if v is not None:
                    eh[j, c] = v / 1e9
        pn, pcov = vf.norm_earnings_agg(m_row, eh)
        fx['pe_norm'].append(pn); fx['pe_norm_cov'].append(pcov)
        fx['pe_norm_roe'].append(vf.norm_roe_pe(m_row, B_m[a], mon['roe_ttm'][:a + 1]))
    resid, rmeta = vf.rolling_pb_resid(mon['pb_agg'], mon['roe_ttm'])
    fx['pb_resid'] = resid
    fx['pb_resid_r2'] = [None if x is None or x[1] is None else x[1] for x in rmeta]
    fx['pb_just'] = vf.justified_pb(mon['roe_ttm'])
    ref = None
    if ref_tickers:
        ref = reference_monthly([x for x in ref_tickers if x not in tick], cal, mi, fetch)
        fx['pe_ref'], fx['pb_ref'], fx['n_ref'] = ref['pe'], ref['pb'], ref['n']
        fx['pe_rel'] = vf.relative(mon['pe_agg'], ref['pe'])
        fx['pb_rel'] = vf.relative(mon['pb_agg'], ref['pb'])
    else:
        for k in ('pe_ref', 'pb_ref', 'pe_rel', 'pb_rel'):
            fx[k] = [None] * len(mi)
        fx['n_ref'] = [0] * len(mi)

    # độ nhạy độ trễ công bố: cộng thêm 0/+15/+30 ngày vào ngày có hiệu lực của LNST (VCSH giữ nguyên) -> P/E tổng hợp
    lag_pe = {}
    for L in vf.LAGS:
        col = []
        for a, i in enumerate(mi):
            cut = (dt.date.fromisoformat(cal[i]) - dt.timedelta(days=L)).isoformat()
            ev = [vf.ttm_asof(ttm[t], cut) for t in tick]
            e_ = np.array([np.nan if v is None else v / 1e9 for v in ev], float)
            m_ = mrow(a, i)
            ok_ = ~np.isnan(e_) & ~np.isnan(m_) & (m_ > 0)
            col.append(_agg_ratio(m_[ok_], e_[ok_]) if ok_.any() else None)
        lag_pe[L] = col
    lag_res = vf.lag_sensitivity(lag_pe)

    def rr(a, nd):
        return [None if (x is None or (isinstance(x, float) and np.isnan(x))) else round(float(x), nd) for x in a]

    first_pe = next((cal[mi[a]] for a, v in enumerate(mon['pe_agg']) if v is not None), None)
    pit = pit_stats({t: td[t] for t in tick})
    # PB đối chiếu: VCSH tự dựng vs mcap/PB VNDirect tại hàng cuối quý
    pbdiff = []
    for t in tick:
        for k, (v, a, hasn) in eqs[t].items():
            fd = f'{k // 4}-{(k % 4) * 3 + 3:02d}-' + ('31' if (k % 4) in (0, 3) else '30')
            x = td[t]['ratios'].get(fd, {})
            if x.get('51003') and x.get('51012') and v > 0:
                pbdiff.append(abs(v / (x['51003'] / x['51012']) - 1))
    pit['own_equity_vs_vendor_pb_denominator_median_abs_diff'] = round(float(np.median(pbdiff)), 4) if pbdiff else None
    pit['own_equity_vs_vendor_pb_share_diff_gt10pct'] = round(float(np.mean(np.array(pbdiff) > 0.10)), 3) if pbdiff else None
    noeq = [t for t in tick if not eqs[t]]
    note_nci = [t for t in tick if eqs[t] and not any(v[2] for v in eqs[t].values())]
    sh = pit['vendor_pe_first_step_share_at_quarter_end']
    verdict = (f'KHÔNG PIT: với {sum(pit["vendor_pe_first_step_after_ttm_change"].values())} quý có LNST TTM đổi >2%, mẫu số P/E VNDirect (mcap/P/E) đổi bậc đầu tiên '
               f'đúng ngày kết thúc quý ở {sh:.0%} trường hợp (trước ngày công bố vài chục ngày); nên dùng LNST tự dựng theo ngày công bố ước lượng.')
    pit['conclusion'] = verdict
    pit_q = pit_grade(pit['own_avail_source_quarters'])

    missing = ['vni_pe', 'vni_pb']
    if noeq:
        missing.append('equity:' + ','.join(noeq))
    notes = [
        'VNDirect finfo v4/ratios (51003 vốn hóa, 51006 P/E, 51012 P/B) bắt đầu từ 2017-12-15 cho mọi mã thử (POW, REE, HPG, VNM...); '
        'thử reportDate>=2005 không có dữ liệu sớm hơn. stock_prices bắt đầu 2013-01-02 nhưng thiếu vốn hóa/số cổ phiếu trước 2017-12-15 nên chuỗi vốn hóa, P/E, P/B bắt đầu muộn hơn.',
        'ratios 52015 (LNST 4 quý liền kề), 53007 (EPS 4 quý), 51023 (BVPS, từ 2019-09), 51004 (số cp lưu hành, thưa) có sẵn nhưng gắn ngày cuối quý; '
        'không dùng làm nguồn chính. LNST TTM tự dựng từ financial_statements 23000 (4 quý liên tiếp, cổ đông mẹ, gồm số âm); VCSH cổ đông mẹ = 14000 - 14240 (lợi ích CĐ không kiểm soát; thiếu 14240 coi = 0).',
        'P/E của VNDirect bỏ dòng khi lỗ (không có giá trị âm); do đó không dùng để suy lợi nhuận âm. VN-Index: finfo không có P/E, P/B chỉ số (ratios VNINDEX chỉ có thay đổi giá) -> vni_pe, vni_pb = null.',
        'px = chỉ số giá cap-weight điều chỉnh tách/cổ phiếu thưởng (adClose của VNDirect) và loại cổ tức tiền mặt khi sự kiện cổ tức khớp ngày và mức điều chỉnh '
        f'(áp dụng {applied} lần, bỏ qua {skipped} lần không khớp -> giữ lợi suất tổng). tr = lợi suất tổng cap-weight từ adClose (đã gồm cổ tức tiền mặt). vni = VN-Index (chỉ số giá) gốc 100.',
        'eps_growth_yoy = tăng trưởng tổng LNST TTM cổ đông mẹ cùng tập mã so với 12 tháng trước (không chia số cổ phiếu; pha loãng không tính); roe_ttm = ΣLNST TTM / ΣVCSH cuối kỳ cùng tập mã.',
        f'VN-Index entrade thiếu {n_vni_gap} phiên có giá cổ phiếu (vni = null ở các phiên đó, không điền). adtv20/adtv60 = trung bình 20/60 phiên của tổng GTGD khớp lệnh (không gồm thỏa thuận) của các mã đang có giá và vốn hóa, tỷ đồng.',
    ]
    if note_nci:
        notes.append('Không thấy 14240 (lợi ích CĐ không kiểm soát) ở: ' + ','.join(note_nci) + ' -> VCSH có thể gồm lợi ích CĐ không kiểm soát nếu công ty có công ty con.')
    n_delisted = [t for t in tick if cons[t]['delisted']]
    if key == 'power':
        surv = ('Rổ = danh sách mã hiện tại của dashboard + danh sách mã đã hủy niêm yết dò riêng (DELISTED, rà tên công ty) có dữ liệu'
                + (f': {",".join(n_delisted)}' if n_delisted else '') + '; vẫn có thể sót mã hủy niêm yết không rà được.')
    else:
        surv = ('Rổ = danh sách mã hiện tại của dashboard' + (f' + mã đã hủy niêm yết có dữ liệu trong cache ({",".join(n_delisted)})' if n_delisted else '') +
                ': CHƯA dò danh sách mã đã hủy niêm yết của ngành này -> còn survivorship bias (kết quả nghiêng về mã còn sống).')
    mdates = [cal[i] for i in mi]
    nc = mon['n_const']
    breaks = [{'month': mdates[a][:7], 'n_prev': nc[a - 1], 'n': nc[a]} for a in range(1, len(nc))
              if abs(nc[a] - nc[a - 1]) >= BREAK_ABS and abs(nc[a] - nc[a - 1]) >= BREAK_REL * max(nc[a - 1], 1)]
    t1 = [(x, k) for x, k in zip(mon['top1_mcap_share'], top1_tk) if x is not None]
    dom = [(a, x, k) for a, (x, k) in enumerate(zip(mon['top1_mcap_share'], top1_tk)) if x is not None and x > TOP1_DOMINANT]
    conc = {'threshold': TOP1_DOMINANT, 'months_dominant': len(dom), 'months_valid': len(t1),
            'dominant_tickers': sorted({k for _, _, k in dom}),
            'last_top1': ({'ticker': t1[-1][1], 'share': round(t1[-1][0], 4)} if t1 else None),
            'max_top1': ({'ticker': max(t1)[1], 'share': round(max(t1)[0], 4)} if t1 else None),
            'flag': (f'Mã chi phối: {",".join(sorted({k for _, _, k in dom}))} chiếm > {TOP1_DOMINANT:.0%} vốn hóa rổ ở {len(dom)}/{len(t1)} tháng -> P/E, P/B tổng hợp chủ yếu phản ánh mã này'
                     if dom else None)}
    gap_info = {'rule': f'Ngày có số mã có vốn hóa < {MCAP_COV_MIN:.0%} số mã có giá (đã vào rổ) là lỗ hổng nguồn (VNDirect 51003): daily.mcap = null; không dùng làm điểm cuối tháng, '
                        f'lùi tối đa {MCAP_BACK_MAX} phiên trong tháng tìm phiên đủ độ phủ, không có thì tháng null (không điền, không nội suy); trọng số chỉ số giá giữ vốn hóa gần nhất tối đa {MCAP_FFILL_W} phiên.',
                'gap_sessions': int(gap_day.sum()), 'months_shifted': shifted, 'months_null': [mdates[a][:7] for a in sorted(null_m)]}
    if shifted or null_m:
        notes.append(f'Lỗ hổng vốn hóa nguồn: {int(gap_day.sum())} phiên bị loại. Tháng lùi về phiên đủ độ phủ: {", ".join(x["month"] + "->" + x["to"] for x in shifted) or "không"}. '
                     f'Tháng để null (lỗ hổng nguồn, không điền): {", ".join(gap_info["months_null"]) or "không"}.')
    nvalid = lambda a: sum(x is not None for x in a)  # noqa: E731
    ref_ok = ref is not None and nvalid(fx['pe_rel']) >= 60
    cat_pb_why = None if nvalid(fx['pb_resid']) >= 36 else 'Chưa đủ 36 tháng huấn luyện hợp lệ (P/B > 0 và ROE > 0)'
    cat_pe_why = None if nvalid(fx['pe_norm']) >= 36 else f'Chưa đủ tháng có >= {vf.NORM_MIN_PTS} mốc LNST TTM năm'
    rel_why = None if ref_ok else ('Không có rổ tham chiếu (thiếu dữ liệu mã ngoài ngành) hoặc < 60 tháng hợp lệ' if ref is None or not ref['tickers'] else
                                   'Rổ tham chiếu < 60 tháng có P/E hợp lệ')
    r2_last = next((v for v in reversed(fx['pb_resid_r2']) if v is not None), None)
    metric_catalog = [
        {'id': 'pe', 'label': 'P/E', 'available': nvalid(mon['pe_agg']) >= 36, 'why_not': None},
        {'id': 'pb', 'label': 'P/B', 'available': nvalid(mon['pb_agg']) >= 36, 'why_not': None},
        {'id': 'pe_norm', 'label': f'P/E chuẩn hóa {vf.NORM_YEARS}N', 'available': cat_pe_why is None, 'why_not': cat_pe_why},
        {'id': 'pb_resid', 'label': 'P/B hiệu chỉnh ROE', 'available': cat_pb_why is None, 'why_not': cat_pb_why,
         'caveat': (f'R2 của hồi quy log P/B theo ROE rất thấp (cuối kỳ {r2_last:.2f}): residual gần bằng log P/B trừ trung bình, chưa chứng tỏ ROE giải thích P/B' if r2_last is not None and r2_last < 0.1 else None)},
        {'id': 'pe_rel', 'label': 'P/E tương đối', 'available': ref_ok, 'why_not': rel_why},
        {'id': 'pb_rel', 'label': 'P/B tương đối', 'available': ref_ok and nvalid(fx['pb_rel']) >= 60, 'why_not': rel_why if not ref_ok else (None if nvalid(fx['pb_rel']) >= 60 else 'Rổ tham chiếu < 60 tháng có P/B hợp lệ')}]
    ls_last = {k: next((v for v in reversed(fx[k]) if v is not None), None) for k in ('loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio')}
    factors = {
        'version': 'factors-1', 'valid_months': {k: nvalid(fx[k]) for k in ('pe_norm', 'pe_norm_roe', 'pb_resid', 'pb_just', 'pe_rel', 'pb_rel', 'loss_ratio')},
        'first_valid_month': {k: next((cal[mi[a]][:7] for a, v in enumerate(fx[k]) if v is not None), None) for k in ('pe_norm', 'pb_resid', 'pe_rel')},
        'pit': 'Mọi yếu tố chỉ dùng dữ liệu đến t: LNST theo ngày công bố ước lượng; pb_resid fit trên tháng < t; trung vị ROE 60T gồm t; không điền 0.',
        'assumptions': {'pe_norm_years': vf.NORM_YEARS, 'pe_norm_min_points': vf.NORM_MIN_PTS, 'roe_norm_window_months': vf.ROE_NORM_WIN, 'resid_min_train_months': vf.RESID_MIN_TRAIN,
                        'justified_pb': {'ke': vf.KE_ASSUMED, 'g': vf.G_ASSUMED, 'note': 'Giả định, không phải dữ liệu; chỉ khi Ke > g'}},
        'last_loss_stats': ls_last, 'pb_resid_last_r2': None if r2_last is None else round(r2_last, 4),
        'reference': ({'label': 'Rổ tham chiếu = hợp mã của các ngành dashboard khác (không gồm ngân hàng/chứng khoán/bảo hiểm, không loại mã đã hủy niêm yết trừ khi có trong cache)',
                       'method': 'P/E, P/B tổng hợp cùng phương pháp và PIT như ngành (Σ vốn hóa / Σ LNST TTM hoặc VCSH)', 'n_tickers': len(ref['tickers']),
                       'n_missing': len(ref['missing']), 'missing': ref['missing'][:30],
                       'limit': 'KHÔNG phải toàn thị trường (thiếu ngân hàng, chứng khoán, VIC, FPT...); thiên về cổ phiếu vốn hóa vừa/nhỏ cùng nhóm ngành; còn survivorship bias; pe_rel/pb_rel chỉ mang nghĩa tương đối so với rổ này.'}
                      if ref is not None else None),
        'lag_sensitivity': {'method': 'Cộng thêm 0/15/30 ngày vào ngày có hiệu lực của LNST TTM (VCSH giữ nguyên) rồi tính lại P/E tổng hợp; so với cơ sở (+0)', 'results': lag_res},
        'wi_crosscheck': wi_crosscheck({'dates': [cal[i] for i in mi], 'pe_agg': mon['pe_agg'], 'pb_agg': mon['pb_agg'], 'roe_ttm': mon['roe_ttm']}) if key == 'power' else None,
    }
    out = {
        'schema': 1, 'price_basis': 'price_return', 'key': key, 'label': LABELS.get(key, key), 'built_at': dt.datetime.now().isoformat(timespec='seconds'),
        'sources': {
            'prices': 'VNDirect finfo v4/stock_prices (close, adClose, nmValue), tải 2013 trở đi',
            'valuation_inputs': 'VNDirect finfo v4/ratios 51003 (vốn hóa) và v4/financial_statements 23000/14000/14240 (+ createdDate)',
            'cash_dividends': 'VNDirect finfo v4/events (DIVIDEND)',
            'vnindex': 'entrade chart-api ohlcs index VNINDEX 1D',
            'basket_rule': 'Rổ theo ngày: mã vào từ ngày đầu tiên có cả giá và vốn hóa, rời sau phiên giá cuối; trọng số = vốn hóa phiên trước (không phải free-float, free-float lịch sử không có)',
            'liquid_rule': f'Mã có trung vị {LIQ_WIN} phiên gần nhất (đến t-1) GTGD khớp lệnh >= {LIQ_MIN_BN:g} tỷ đồng/phiên, tối thiểu {LIQ_MINOBS} phiên; px_liq cap-weight trong nhóm này',
            'earnings_rule': 'LNST TTM = tổng 4 quý liên tiếp, hiệu lực từ ngày createdDate hợp lệ (10-120 ngày sau cuối quý, không nạp hàng loạt), không thì hạn luật định (quý 1-3: +45 ngày, quý 4: +90 ngày)',
            'aggregate_rule': 'P/E = Σ vốn hóa / Σ LNST TTM cùng tập mã (âm tính vào tổng, Σ<=0 -> null); P/B tương tự; ey = ΣLNST/Σ vốn hóa; pe_pos chỉ mã lãi; median/EW(điều hòa)/liq như tên',
        },
        'start': cal[0],
        'constituents': cons,
        'daily': {'dates': cal, 'px': rr(px, 3), 'tr': rr(tr, 3), 'px_ew': rr(pxew, 3), 'px_liq': rr(pxliq, 3), 'vni': rr(vniv, 3),
                  'px_tr': rr(tr, 3) if (applied > 0) else None, 'price_basis': 'price_return',
                  'mcap': rr(mcap, 1), 'adtv20': rr(adtv(20), 2), 'adtv60': rr(adtv(60), 2), 'n': [int(x) for x in n_have]},
        'monthly': {'dates': [cal[i] for i in mi],
                    **{k: rr(v, 4 if k not in ('mcap',) else 1) if k not in ('n_const', 'n_neg_earn', 'n_neg_equity') else v for k, v in mon.items()},
                    'vni_pe': mon_vni_pe, 'vni_pb': mon_vni_pe, 'top1_ticker': top1_tk, **bk,
                    **{k: (v if k == 'n_ref' else rr(v, 4)) for k, v in fx.items()}},
        'methods': vf.methods_catalog(),
        'metric_catalog': metric_catalog,
        'data_quality': {
            'pit_method': 'LNST TTM và VCSH có hiệu lực từ ngày công bố ước lượng (createdDate hợp lệ hoặc hạn luật định); vốn hóa và giá theo ngày t; rổ theo ngày vào rổ. Chưa PIT: số BCTC dùng giá trị mới nhất của VNDirect (có thể đã điều chỉnh/kiểm toán sau ngày công bố).',
            'pit': pit_q,
            'pit_check': pit,
            'investable_basket': basket_flag(bk['n_liq'], mon['n_const']),
            'free_float': free_float_flag(),
            'return_indices': return_index_flag(applied, skipped, applied > 0),
            'survivorship': surv,
            'mcap_gap': gap_info,
            'basket_breaks': {'rule': f'Đổi số mã n_const giữa hai tháng liên tiếp >= {BREAK_ABS} mã và >= {BREAK_REL:.0%}: đứt gãy rổ, P/E, P/B tổng hợp có thể nhảy do đổi thành phần', 'months': breaks},
            'concentration': conc,
            'first_pe_agg_month': first_pe,
            'missing_fields': missing,
            'notes': notes,
            'factors': factors,
        },
    }
    OUT.mkdir(parents=True, exist_ok=True)
    f = OUT / f'{key}.json'
    f.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    return f, out


def key_list():
    from build_valuation_daily import baskets
    B = baskets()
    keys = [k for k in B if (DAILY_DIR / f'{k}.json').exists()]
    keys.sort(key=lambda k: (k != 'power', k))
    return keys, B


def main(argv):
    fetch = '--no-fetch' not in argv
    refresh = '--refresh' in argv
    want = [a for a in argv if not a.startswith('--')]
    keys, B = key_list()
    if want:
        keys = [k for k in want if k in B]
    extra = {}
    try:
        from fetch_power_cycle_market import DELISTED
        extra['power'] = DELISTED
    except Exception:  # noqa: BLE001
        pass
    for k in keys:
        try:
            ref_t = sorted(set(sum(B.values(), [])) - set(B[k]))
            f, o = build_key(k, B[k], extra.get(k, []), fetch, refresh, ref_t)
            m = o['monthly']
            print(f"{k}: {f.stat().st_size // 1024} KB start={o['start']} tickers={len(o['constituents'])} months={len(m['dates'])} "
                  f"pe_agg_từ={o['data_quality']['first_pe_agg_month']} cover_cuối={m['coverage'][-1]}")
        except Exception as e:  # noqa: BLE001
            print(k, 'LỖI', repr(e)[:200])
    if 'power' in keys:
        try:
            print('power_wi enrich:', enrich_wi())
        except Exception as e:  # noqa: BLE001
            print('power_wi enrich LỖI', repr(e)[:200])
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
