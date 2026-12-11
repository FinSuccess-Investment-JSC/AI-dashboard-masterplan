"""Dựng dữ liệu tab Chu kỳ ngành (Điện) -> data/power-cycle.json + .js (window.POWER_CYCLE).

Đầu vào (đều đã có trong repo):
- data/daily-data.js · vn_power_daily: bản tin vận hành ngày EVN (từ 30/05/2023) -> sản lượng theo nguồn.
- data/raw/wi/gso-power-output.json: Điện sản xuất theo tháng/quý (Cục Thống kê qua WiData, từ 2013).
- data/power-financials.json: BCTC hợp nhất quý 2019Q1+ của 20 mã (VNDirect finfo, hiển thị là WiData).
- data/raw/public/power-cycle-market.json: giá điều chỉnh, VN-Index, cổ tức, ngày VNDirect nạp BCTC.
- data/hydro-reservoirs.js: nước về các hồ EVN (2020+); data/daily-data.js · wb_energy_monthly, enso_oni;
  data/raw/public/nso-monthly.json · iip_mfg_yoy.
Không tạo số: thiếu là null; mọi quy ước ghi trong meta.conventions.
"""
from __future__ import annotations

import calendar
import collections
import datetime as dt
import json
import re
import statistics as st
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_engine as ce  # noqa: E402

CONFIG = {
    'lag': 1,            # d = g_t - g_{t-1}: hướng thay đổi của tăng trưởng 3 tháng so với tháng trước
    'confirm': 2,        # chế độ mới phải giữ 2 tháng liên tiếp mới thành tín hiệu
    'band_g': 0.01,      # |g| < 1% và |d| < 1 đ.p. -> Chưa rõ pha
    'band_d': 0.01,
    'evn_min_cov': 0.70, # cửa sổ 3 tháng EVN cần >= 70% số ngày có bản tin ở cả hai năm
    'fin_cov': 0.70,     # quý được coi là đã công bố khi >= 70% số mã trong mẫu tài chính đã có số
    'b_window_q': 4,     # tìm xác nhận lợi nhuận trong 4 quý kể từ quý của kỳ vận hành đầu tiên
    'horizon_m': 6,
    'cash_rate': 0.0,
    'price_start': '2016-01-01',
}

# [Sửa 09/12/2026 · Chu kỳ ngành v2 – cấu hình góc nhìn] Thứ tự và tên theo bộ lọc phân ngành của tab:
# Toàn ngành · Thủy điện · Nhiệt điện than · Nhiệt điện khí · Điện gió & mặt trời. View 're' chỉ dựng khi có chuỗi sản lượng
# gió + mặt trời từ bản tin ngày EVN; chuỗi đó chưa đủ để gán pha ('no_phase', lý do ở RE_NO_PHASE).
VIEWS = {
    'all': {'label': 'Toàn ngành', 'groups': ['hydro', 'coal', 'gas', 're']},
    'hydro': {'label': 'Thủy điện', 'groups': ['hydro']},
    'coal': {'label': 'Nhiệt điện than', 'groups': ['coal']},
    'gas': {'label': 'Nhiệt điện khí', 'groups': ['gas']},
    're': {'label': 'Điện gió & mặt trời', 'groups': ['re'], 'no_phase': True},
}
RE_NO_PHASE = ('Chưa gán pha: bản tin ngày EVN có từ 30/05/2023 nên tăng trưởng 3 tháng so cùng kỳ chỉ có từ giữa 2024 '
               '(chưa đủ một chu kỳ để kiểm quy tắc pha); EVN đổi cách ghi điện mặt trời từ 04/06/2024 (một số chung → trang trại + '
               'mái nhà ước tính thương phẩm), số mái nhà là ước tính. Chỉ báo vận hành vẫn hiện, không gán pha và không có sự kiện chuyển chế độ.')


def evn_add_re(records):
    """[Thêm 09/12/2026 · view 're'] Gió + mặt trời theo ngày: mặt trời = 'solar' (đến 03/06/2024) hoặc trang trại + mái nhà
    (thương phẩm) từ 04/06/2024, giống cách Bức tranh ngành cộng nguồn. Thiếu một vế thì None."""
    for x in records:
        sol = x.get('solar')
        if sol is None and x.get('solar_farm') is not None and x.get('rooftop_solar') is not None:
            sol = x['solar_farm'] + x['rooftop_solar']
        x['solar_all'] = sol
        x['re'] = sol + x['wind'] if sol is not None and x.get('wind') is not None else None
    return records


def loadjs(p: Path):
    s = p.read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))


def r(x, n=4):
    return None if x is None else round(x, n)


def next_day(d: str) -> str:
    return (dt.date.fromisoformat(d) + dt.timedelta(days=1)).isoformat()


# ---------------- vận hành: EVN ----------------
def evn_monthly(records):
    """Theo tháng: bình quân ngày (triệu kWh/ngày) từng nguồn + số ngày; ngày biết = bản tin cuối + 1."""
    by = collections.defaultdict(list)
    for x in records:
        by[x['date'][:7]].append(x)
    out = {}
    for m, rows in sorted(by.items()):
        days = calendar.monthrange(int(m[:4]), int(m[5:]))[1]
        rec = {'days': len(rows), 'cal': days, 'known': next_day(max(x['date'] for x in rows))}
        for k in ('output_mkwh', 'hydro', 'coal', 'gas', 're', 'wind', 'solar_all'):  # [09/12/2026] thêm gió, mặt trời cho view 're'
            vals = [x[k] for x in rows if x.get(k) is not None]
            rec[k] = st.mean(vals) if vals else None
        out[m] = rec
    return out


def evn_yoy3(records, key, months):
    """Tăng trưởng 3 tháng chỉ cộng các ngày có bản tin ở CẢ hai năm (cùng ngày dương lịch)."""
    day = {x['date']: x.get(key) for x in records if x.get(key) is not None}
    out = {}
    for m in months:
        ks = [ce.month_add(m, -i) for i in range(3)]
        cur = base = 0.0
        matched = cal = 0
        for k in ks:
            y, mm = int(k[:4]), int(k[5:])
            for dd in range(1, calendar.monthrange(y, mm)[1] + 1):
                cal += 1
                d1 = f'{k}-{dd:02d}'
                d0 = f'{y - 1}-{mm:02d}-{dd:02d}'
                if d1 in day and d0 in day:
                    cur += day[d1]
                    base += day[d0]
                    matched += 1
        cov = matched / cal
        out[m] = {'g': ce.growth(cur, base) if cov >= CONFIG['evn_min_cov'] else None, 'cov': r(cov, 3),
                  'sum3': r(cur, 1) if cov >= CONFIG['evn_min_cov'] else None}
    return out


# ---------------- vận hành: EVN báo cáo tháng ----------------
def evn_report_monthly(path: Path):
    """Số tháng theo nguồn từ báo cáo EVN. Ưu tiên số tháng ghi trực tiếp; không có thì hiệu lũy kế hai tháng
    liền kề cùng năm (tháng 1 = lũy kế tháng 1). Mỗi giá trị lấy bản công bố sớm nhất. Ngày biết = ngày đăng."""
    if not path.exists():
        return {}
    recs = [x for x in json.loads(path.read_text(encoding='utf-8'))
            if not x.get('missing') and x.get('value_mkwh') is not None and x.get('basis') in ('month', 'ytd')]
    # Chặn sai đơn vị (09/12/2026: lô 2022 từng ghi tỷ kWh vào cột triệu kWh): nguồn chính một tháng luôn > 50 triệu kWh.
    bad = [x for x in recs if x['source_key'] in ('total', 'hydro', 'coal', 'gas') and x['value_mkwh'] < 50]
    if bad:
        raise SystemExit(f"evn-monthly: {len(bad)} số nghi sai đơn vị (<50 triệu kWh), ví dụ {bad[0]['period']} {bad[0]['source_key']} {bad[0]['value_mkwh']}")
    for x in recs:
        # PDF "Thông tin thị trường điện" ghi ngày lùi: lấy cuối tháng của thư mục tải lên làm ngày biết (bảo thủ)
        kn = x.get('published')
        m = re.search(r'/files/(\d{4})/(\d{1,2})/', x.get('source_file') or '')
        if m and x.get('published_note'):
            up = ce.month_end(f'{m.group(1)}-{int(m.group(2)):02d}')
            kn = max(kn or up, up)
        x['_known'] = kn
    first = {}
    for x in recs:
        k = (x['source_key'], x['period'], x['basis'])
        pub = x['_known'] or '9999'
        if k not in first or pub < (first[k]['_known'] or '9999'):
            first[k] = x
    out = collections.defaultdict(dict)
    keys = {k[0] for k in first}
    for (key, m, basis), x in first.items():
        if basis == 'ytd':
            out['_ytd_' + key][m] = {'v': x['value_mkwh'], 'known': x['_known']}
    periods = sorted({k[1] for k in first})
    for key in keys:
        for m in periods:
            mo = first.get((key, m, 'month'))
            if mo:
                out[key][m] = {'v': mo['value_mkwh'], 'how': 'month', 'known': mo['_known'], 'url': mo.get('url')}
                continue
            y = first.get((key, m, 'ytd'))
            if not y:
                continue
            if m.endswith('-01'):
                out[key][m] = {'v': y['value_mkwh'], 'how': 'ytd_jan', 'known': y['_known'], 'url': y.get('url')}
                continue
            y0 = first.get((key, ce.month_add(m, -1), 'ytd'))
            if y0:
                v = y['value_mkwh'] - y0['value_mkwh']
                if v > 0:
                    out[key][m] = {'v': v, 'how': 'ytd_diff', 'known': y['_known'], 'url': y.get('url')}
    return out


# ---------------- vận hành: GSO ----------------
def gso_series(raw):
    """Chuỗi tháng sạch + cửa sổ 3 tháng. Tháng 1 các năm 2018–2023 bị loại (≈ gấp đôi, lệch tổng quý);
    cửa sổ kết thúc tháng 3 dùng đúng số Q1 cùng nguồn. Ngày biết = ngày 6 tháng sau (quy ước bảo thủ)."""
    mon = dict(raw['monthly'])
    flags = {}
    for y in range(2013, 2024):
        k = f'{y}-01'
        if k in mon and y >= 2018:
            flags[k] = 'Số tháng 1 lệch tổng quý (≈ cộng dồn 2 tháng) – loại'
            mon[k] = None
    sum3 = ce.roll_sum({k: v for k, v in mon.items()}, 3, ce.month_add)
    for q, v in raw['quarterly'].items():
        y, n = int(q[:4]), int(q[5])
        if y >= 2017:
            sum3[f'{y}-{n * 3:02d}'] = v  # cửa sổ quý = số quý chính thức
    known = {}
    for k in list(mon) + list(sum3):
        y, mm = int(k[:4]), int(k[5:])
        known[k] = dt.date(y + (mm == 12), mm % 12 + 1, 6).isoformat()
    return mon, sum3, known, flags


# ---------------- tài chính ----------------
def fin_members(fin, groups):
    tick = [c['ticker'] for c in fin['companies'] if c['group'] in groups]
    child_of = {c['child']: c['parent'] for c in fin['consolidation']}
    agg = [t for t in tick if child_of.get(t) not in tick]  # bỏ công ty con khi mẹ cùng mẫu
    excluded = [{'ticker': t, 'parent': child_of[t]} for t in tick if child_of.get(t) in tick]
    return tick, agg, excluded


def report_known(mk, t, q):
    rd = mk['report_dates'].get(t, {}).get(q)
    if not rd or rd.get('bulk_load'):
        return None
    return rd.get('createdDate')


def fin_aggregate(fin, mk, agg):
    P = fin['periods']
    D = fin['data']
    def val(t, item, q):
        arr = D.get(t, {}).get(item)
        if not arr:
            return None
        i = P.index(q)
        return arr[i] if i < len(arr) else None
    rows = []
    for q in P:
        q0 = ce.q_add(q, -4)
        sample = [t for t in agg if q0 in P and all(val(t, k, q) is not None and val(t, k, q0) is not None
                                                     for k in ('revenue', 'gross', 'npat_parent'))]
        have = [t for t in agg if val(t, 'revenue', q) is not None]
        # ngày quý được coi là đã biết: khi số mã đã nạp đạt ngưỡng
        kd = sorted(d for d in (report_known(mk, t, q) for t in have) if d)
        need = max(1, int(-(-CONFIG['fin_cov'] * len(agg) // 1)))
        known = kd[need - 1] if len(kd) >= need else None
        unknown_dates = [t for t in have if report_known(mk, t, q) is None]
        s = lambda k, qq, ts: sum(val(t, k, qq) for t in ts)
        rev = s('revenue', q, have) if have else None
        gross = s('gross', q, have) if have else None
        npat = s('npat_parent', q, have) if have else None
        row = {'q': q, 'n': len(have), 'n_total': len(agg), 'sample': sample, 'known': known,
               'known_note': None if known else ('Thiếu ngày công bố (dữ liệu nạp lại hàng loạt)' if unknown_dates else None),
               'revenue': r(rev, 1), 'gross': r(gross, 1), 'npat': r(npat, 1),
               'gm': r(gross / rev, 4) if rev else None}
        if sample:
            c = {k: s(k, q, sample) for k in ('revenue', 'gross', 'npat_parent')}
            b = {k: s(k, q0, sample) for k in ('revenue', 'gross', 'npat_parent')}
            row.update({
                'rev_yoy': r(ce.growth(c['revenue'], b['revenue'])),
                'gross_yoy': r(ce.growth(c['gross'], b['gross'])),
                'npat_yoy': r(ce.growth(c['npat_parent'], b['npat_parent'])),
                'npat_chg': r(c['npat_parent'] - b['npat_parent'], 1),
                'npat_base': r(b['npat_parent'], 1),
                'gm_prev': r(b['gross'] / b['revenue'], 4) if b['revenue'] else None,
                'sign_flip': (b['npat_parent'] <= 0 < c['npat_parent']) or (c['npat_parent'] <= 0 < b['npat_parent']),
            })
            # đóng góp từng mã vào thay đổi LNST cổ đông mẹ và tăng trưởng khi loại mã đóng góp lớn nhất
            contrib = {t: val(t, 'npat_parent', q) - val(t, 'npat_parent', q0) for t in sample}
            tot = sum(contrib.values())
            row['contrib'] = {t: r(v, 1) for t, v in sorted(contrib.items(), key=lambda kv: -abs(kv[1]))}
            top = max(contrib, key=lambda t: abs(contrib[t]))
            rest = [t for t in sample if t != top]
            row['top'] = top
            row['top_share'] = r(contrib[top] / tot, 3) if tot else None
            if rest:
                row['npat_yoy_ex_top'] = r(ce.growth(s('npat_parent', q, rest), s('npat_parent', q0, rest)))
        rows.append(row)
    # chỉ báo lợi nhuận dùng để xác nhận: tăng trưởng LNST mẹ; nền <= 0 thì dùng gross_yoy và ghi chú
    for i, row in enumerate(rows):
        m = row.get('npat_yoy')
        row['metric'] = m if m is not None else row.get('gross_yoy')
        row['metric_kind'] = 'npat' if m is not None else ('gross' if row.get('gross_yoy') is not None else None)
        prev = rows[i - 1]['metric'] if i else None
        d = None if m is None and row['metric'] is None or prev is None else row['metric'] - prev
        ph = ce.classify(row['metric'], d, 0.02, 0.02)
        row['d'] = r(d)
        row['phase'] = ph
        row['regime'] = ce.regime(ph)
        row['covered'] = len(row['sample']) >= CONFIG['fin_cov'] * len(agg) if row.get('sample') is not None else False
    return rows


def find_b(ev, fq, type_):
    """Ngày xác nhận lợi nhuận B: quý đầu tiên (từ quý chứa kỳ vận hành đầu tiên, tối đa 4 quý)
    có chế độ lợi nhuận cùng chiều sự kiện và mẫu đủ độ phủ. Thiếu ngày công bố -> B chưa xác định."""
    m = ev['first_period']
    q0 = f"{m[:4]}Q{(int(m[5:]) - 1) // 3 + 1}"
    want = 'up' if type_ == 'upturn' else 'down'
    idx = {row['q']: row for row in fq}
    q = q0
    out_of_range = False
    in_range = False
    for _ in range(CONFIG['b_window_q']):
        row = idx.get(q)
        if row is None:
            if fq and q > fq[-1]['q']:
                return {'status': f'Chờ BCTC {q}', 'q': q, 'pending': True}
            return {'status': 'Ngoài phạm vi BCTC (số quý từ 2019Q1, tăng trưởng từ 2020Q1)', 'q': q}
        if row.get('metric') is None:
            out_of_range = True
            q = ce.q_add(q, 1)
            continue
        in_range = True
        if row.get('regime') == want and row.get('covered'):
            if not row.get('known'):
                return {'status': 'Đạt quy tắc nhưng thiếu ngày công bố – loại khỏi lợi suất', 'q': q}
            return {'status': 'Đã xác nhận', 'q': q, 'date': row['known'],
                    'metric': row['metric'], 'metric_kind': row['metric_kind'],
                    'coverage': f"{len(row['sample'])}/{row['n_total']}"}
        q = ce.q_add(q, 1)
    if fq and q > fq[-1]['q']:
        return {'status': f'Chưa xác nhận – chờ BCTC {q}', 'q': q, 'pending': True}
    if out_of_range and not in_range:
        return {'status': 'Ngoài phạm vi BCTC (số quý từ 2019Q1, tăng trưởng từ 2020Q1)', 'q': None}
    if out_of_range:
        return {'status': 'Không xác nhận trong 4 quý (một phần cửa sổ ngoài phạm vi BCTC: tăng trưởng từ 2020Q1)', 'q': None}
    return {'status': f"Không xác nhận trong {CONFIG['b_window_q']} quý", 'q': None}


# ---------------- build ----------------
def main():
    D = loadjs(ROOT / 'data/daily-data.js')['sources']
    evn = evn_add_re(D['vn_power_daily']['records'])  # [09/12/2026] thêm khóa 're' (gió + mặt trời)
    gso = json.loads((ROOT / 'data/raw/wi/gso-power-output.json').read_text(encoding='utf-8'))
    fin = json.loads((ROOT / 'data/power-financials.json').read_text(encoding='utf-8'))
    mk = json.loads((ROOT / 'data/raw/public/power-cycle-market.json').read_text(encoding='utf-8'))
    hyd = loadjs(ROOT / 'data/hydro-reservoirs.js')
    nso = json.loads((ROOT / 'data/raw/public/nso-monthly.json').read_text(encoding='utf-8'))['series']

    em = evn_monthly(evn)
    evn_months = sorted(em)
    last_evn = evn_months[-1]
    if em[last_evn]['days'] < 0.7 * em[last_evn]['cal']:
        evn_months = evn_months[:-1]  # tháng đang chạy dở không vào phân pha

    # --- chuỗi vận hành chính từng góc nhìn ---
    op = {}
    gmon, gsum3, gknown, gflags = gso_series(gso)
    gm_months = sorted(k for k in gsum3 if k >= '2017-01')
    g_g = {k: ce.growth(gsum3.get(k), gsum3.get(ce.month_add(k, -12))) for k in gm_months}
    op['all'] = {
        'id': 'gso_output', 'label': 'Điện sản xuất toàn quốc', 'unit': 'tỷ kWh/tháng', 'scope': 'Toàn hệ thống điện Việt Nam',
        'source': 'Cục Thống kê – Khối lượng sản phẩm công nghiệp chủ yếu (qua WiData)', 'freq': 'Tháng',
        'months': gm_months, 'g': g_g, 'known': gknown,
        'rows': [{'p': k, 'v': r(gmon.get(k), 3), 'sum3': r(gsum3.get(k), 3), 'g3': r(g_g.get(k)),
                  'g1': r(ce.growth(gmon.get(k), gmon.get(ce.month_add(k, -12)))), 'known': gknown.get(k),
                  'flag': gflags.get(k)} for k in gm_months],
        'note': 'Tháng 1/2018–2023 bị loại vì lệch tổng quý; cửa sổ 3 tháng kết thúc tháng 3 dùng số Q1 chính thức. '
                'Ngày biết theo quy ước ngày 6 tháng sau; số hiện tại có thể đã được điều chỉnh sau lần công bố đầu.',
    }
    rep = evn_report_monthly(ROOT / 'data/raw/evn-monthly/evn-monthly-source.json')
    for v, key, lab in (('hydro', 'hydro', 'Sản lượng thủy điện'), ('gas', 'gas', 'Sản lượng tua-bin khí (gồm dầu DO)'),
                        ('coal', 'coal', 'Sản lượng nhiệt điện than')):
        y3 = evn_yoy3(evn, key, evn_months)
        R = rep.get(key, {})
        rsum3 = ce.roll_sum({m: x['v'] for m, x in R.items()}, 3, ce.month_add)
        Y = rep.get('_ytd_' + key, {})
        def cum(y, mo):
            if mo == 0:
                return 0.0
            x = Y.get(f'{y}-{mo:02d}')
            if x is None and mo == 12 and f'{y}-12' in R and Y.get(f'{y}-11'):
                return Y[f'{y}-11']['v'] + R[f'{y}-12']['v']
            return None if x is None else x['v']
        rkn = {}
        for m in sorted(set(Y) | set(R)):
            y, mo = int(m[:4]), int(m[5:])
            if rsum3.get(m) is None:
                if mo >= 3:
                    a, b = cum(y, mo), cum(y, mo - 3)
                    val = None if a is None or b is None else a - b
                else:
                    a, c, d = cum(y, mo), cum(y - 1, 12), cum(y - 1, 9 + mo)
                    val = None if None in (a, c, d) else a + c - d
                if val is not None and val > 0:
                    rsum3[m] = val
            kn = (Y.get(m) or R.get(m) or {}).get('known')
            rkn[m] = kn
        R = {**{m: {'v': None, 'how': 'ytd', 'known': rkn.get(m)} for m in rsum3 if rsum3.get(m) is not None}, **R}
        months = sorted(set(evn_months) | {m for m in R if m >= '2017-01'})
        g, known, rows = {}, {}, []
        for k in months:
            d_ok = k in em and k in y3 and y3[k]['g'] is not None
            gr = ce.growth(rsum3.get(k), rsum3.get(ce.month_add(k, -12)))
            use_d = d_ok
            g[k] = y3[k]['g'] if use_d else gr
            days = calendar.monthrange(int(k[:4]), int(k[5:]))[1]
            daily_level = k in em and em[k]['days'] >= 0.7 * em[k]['cal']
            known[k] = (em[k]['known'] if use_d or (gr is None and k in em) else (R[k]['known'] if k in R else None))
            flags = []
            if k in em and em[k]['days'] < em[k]['cal']:
                flags.append(f"{em[k]['days']}/{em[k]['cal']} ngày có bản tin")
            if not use_d and gr is not None and k in R and R[k]['how'] != 'month':
                flags.append('Số tháng/3 tháng suy từ lũy kế EVN công bố')
            if not use_d and gr is not None and k in R and not R[k]['known']:
                flags.append('Thiếu ngày đăng báo cáo – không dùng cho lợi suất')
            rows.append({'p': k,
                         'v': r(em[k][key], 2) if daily_level else (r(R[k]['v'] / days, 2) if R.get(k, {}).get('v') else None),
                         'v_report': r(R[k]['v'] / days, 2) if R.get(k, {}).get('v') else None,
                         'sum3': y3[k]['sum3'] if use_d else r(rsum3.get(k), 1),
                         'g3': r(g[k]), 'g3_report': r(gr), 'g3_daily': r(y3[k]['g']) if k in y3 else None,
                         'cov3': y3[k]['cov'] if k in y3 else None,
                         'src': 'daily' if use_d else ('report' if gr is not None else None),
                         'g1': None, 'days': em[k]['days'] if k in em else None, 'cal': days, 'known': known[k],
                         'flag': '; '.join(flags) or None})
        op[v] = {
            'id': f'evn_{key}', 'label': lab, 'unit': 'triệu kWh/ngày (bình quân tháng)', 'scope': 'Toàn hệ thống – theo nguồn phát',
            'source': 'EVN – báo cáo tình hình hoạt động tháng (đến giữa 2024) và bản tin vận hành hằng ngày (từ 30/05/2023)',
            'freq': 'Tháng',
            'months': months, 'g': g, 'known': known, 'rows': rows,
            'note': 'Tăng trưởng 3 tháng: hai cửa sổ luôn cùng một nguồn. Có đủ bản tin ngày ở cả hai năm (≥70% số ngày) thì dùng bản tin ngày; '
                    'trước đó dùng số tháng EVN công bố trong báo cáo tình hình hoạt động (số tháng ghi trực tiếp, hoặc hiệu lũy kế hai tháng liền kề cùng năm). '
                    'Ngày biết của số báo cáo = ngày đăng bài EVN.',
        }
    # tăng trưởng 1 tháng EVN (bình quân ngày)
    for v, key in (('hydro', 'hydro'), ('gas', 'gas'), ('coal', 'coal')):
        for row in op[v]['rows']:
            p0 = ce.month_add(row['p'], -12)
            if row['src'] == 'daily' and p0 in em and em[p0]['days'] >= 0.7 * em[p0]['cal'] and (row['days'] or 0) >= 0.7 * row['cal']:
                row['g1'] = r(ce.growth(em[row['p']][key], em[p0][key]))
            elif row.get('v_report') is not None:
                b = next((x for x in op[v]['rows'] if x['p'] == p0), None)
                if b and b.get('v_report'):
                    row['g1'] = r(ce.growth(row['v_report'] * row['cal'], b['v_report'] * b['cal']))

    # [Thêm 09/12/2026 · view 're'] Gió + mặt trời chỉ có bản tin ngày (không có báo cáo tháng tách nguồn trước 05/2023).
    y3 = evn_yoy3(evn, 're', evn_months)
    re_rows, prev_g = [], None
    for k in evn_months:
        g3 = y3[k]['g']
        p0 = ce.month_add(k, -12)
        ok_now = em[k]['days'] >= 0.7 * em[k]['cal']
        g1 = (ce.growth(em[k]['re'], em[p0]['re']) if ok_now and p0 in em and em[p0]['days'] >= 0.7 * em[p0]['cal'] else None)
        flags = [f"{em[k]['days']}/{em[k]['cal']} ngày có bản tin"] if em[k]['days'] < em[k]['cal'] else []
        re_rows.append({'p': k, 'v': r(em[k]['re'], 2) if ok_now else None,
                        'v_wind': r(em[k]['wind'], 2) if ok_now else None, 'v_solar': r(em[k]['solar_all'], 2) if ok_now else None,
                        'sum3': y3[k]['sum3'], 'g3': r(g3), 'g3_daily': r(g3), 'cov3': y3[k]['cov'], 'src': 'daily' if g3 is not None else None,
                        'g1': r(g1), 'd': r(g3 - prev_g) if g3 is not None and prev_g is not None else None,
                        'phase': None, 'regime': None, 'signal': False,
                        'days': em[k]['days'], 'cal': em[k]['cal'], 'known': em[k]['known'], 'flag': '; '.join(flags) or None})
        prev_g = g3
    op['re'] = {
        'id': 'evn_re', 'label': 'Sản lượng điện gió và mặt trời', 'unit': 'triệu kWh/ngày (bình quân tháng)', 'scope': 'Toàn hệ thống – theo nguồn phát',
        'source': 'EVN – bản tin vận hành hằng ngày (từ 30/05/2023)', 'freq': 'Tháng',
        'months': evn_months, 'g': {x['p']: x['g3'] for x in re_rows}, 'known': {x['p']: x['known'] for x in re_rows}, 'rows': re_rows,
        'no_phase': True, 'phase_note': RE_NO_PHASE,
        'note': 'Gió + mặt trời (mặt trời = số chung đến 03/06/2024, sau đó trang trại + mái nhà ước tính thương phẩm). '
                'Tăng trưởng 3 tháng chỉ cộng các ngày có bản tin ở cả hai năm (≥70% số ngày).',
    }

    # --- giá ---
    vn = ce.Prices((d, c) for d, c in mk['index']['VNINDEX'])
    cal_days = [d for d in vn.dates if d >= CONFIG['price_start']]
    px = {t: ce.Prices((row[0], row[2]) for row in rows) for t, rows in mk['prices'].items()}

    views = {}
    for vk, vcfg in VIEWS.items():
        tick, agg, excluded = fin_members(fin, vcfg['groups'])
        fq = fin_aggregate(fin, mk, agg)
        o = op[vk]
        if vcfg.get('no_phase'):  # [09/12/2026] view 're': không gán pha, không sự kiện (lý do ở op.phase_note)
            events = []
        else:
            rows, events = ce.phase_path(o['months'], o['g'], CONFIG['lag'], ce.month_add, o['known'],
                                         CONFIG['confirm'], CONFIG['band_g'], CONFIG['band_d'])
            for row, src in zip(rows, o['rows']):
                src.update({'phase': row['phase'], 'regime': row['regime'], 'd': r(row['d']), 'signal': row['signal']})
        basket, rb_log = ce.equal_weight_basket(cal_days, {t: px[t] for t in tick if t in px}, lambda d: tick)
        bidx = ce.Prices(basket)
        for ev in events:
            a = ev['signal_known']
            ev['A'] = {'date': a,
                       'pre3': ce.pre_return(bidx, vn, a, 3),
                       **{f'post{h}': ce.path_stats(bidx, vn, a, h, ce.EVENT_COST) for h in (1, 3, 6)}}
            b = find_b(ev, fq, ev['type'])
            ev['B'] = b
            if b.get('date'):
                ev['B'].update({'pre3': ce.pre_return(bidx, vn, b['date'], 3),
                                **{f'post{h}': ce.path_stats(bidx, vn, b['date'], h, ce.EVENT_COST) for h in (1, 3, 6)}})
                ev['B']['lag_days'] = (dt.date.fromisoformat(b['date']) - dt.date.fromisoformat(a)).days
            if ev['type'] == 'upturn':
                ev['early_vs_wait'] = ce.early_vs_wait(bidx, a, b.get('date'), CONFIG['horizon_m'], CONFIG['cash_rate'], ce.EVENT_COST)
            else:
                hold = ce.path_stats(bidx, vn, a, CONFIG['horizon_m'], ce.EVENT_COST)
                ev['hold_vs_reduce'] = None if hold is None else {
                    'entry': hold['entry'], 'end': hold['end'], 'hold': hold['ret'], 'reduce': 0.0,
                    'diff_pp': hold['ret'] * 100, 'bench': hold['bench'],
                    'hold_net': hold['ret'], 'reduce_net': -ce.EVENT_COST['sell'], 'diff_pp_net': (hold['ret'] + ce.EVENT_COST['sell']) * 100}
            # thông tin đã biết tại A: quý tài chính mới nhất đã công bố
            known_q = [row for row in fq if row.get('known') and row['known'] <= a]
            ev['fin_known_at_A'] = ({'q': known_q[-1]['q'], 'npat_yoy': known_q[-1].get('npat_yoy'),
                                     'metric': known_q[-1].get('metric'), 'regime': known_q[-1].get('regime')}
                                    if known_q else None)
        views[vk] = {
            'no_phase': bool(vcfg.get('no_phase')),  # [09/12/2026] phase map: view không gán pha
            'label': vcfg['label'], 'tickers': tick, 'fin_tickers': agg, 'fin_excluded': excluded,
            'op': {k: v for k, v in o.items() if k not in ('g', 'known', 'months', 'no_phase')},
            'fin': fq,
            'basket': [[d, r(v, 3)] for d, v in basket],
            'rebalance': rb_log,
            'events': events,
        }

    # --- chỉ báo giải thích ---
    by = collections.defaultdict(dict)
    for x in hyd['monthly']:
        by[x['month']][x['reservoir']] = x
    months = sorted(by)
    names = {x['reservoir'] for x in hyd['monthly']}
    full = sorted(n for n in names if all(n in by[m] and by[m][n].get('inflow') is not None for m in months if m < hyd['last_observation'][:7]))
    inflow = {m: sum(by[m][n]['inflow'] for n in full) for m in months if all(n in by[m] and by[m][n].get('inflow') is not None for n in full)}
    inflow3 = ce.roll_sum(inflow, 3, ce.month_add)
    wb = D['wb_energy_monthly']['records']
    drivers = {
        'inflow': {'label': f'Nước về {len(full)}/{len(names)} hồ EVN đủ số liệu (không gồm {", ".join(n for n in ("Hòa Bình", "Sơn La", "Lai Châu", "Tuyên Quang", "Thác Bà") if n not in full)}…)',
                   'excluded_reservoirs': sorted(names - set(full)), 'unit': 'm³/s (tổng bình quân tháng)',
                   'source': 'EVN – thông tin hồ thủy điện (mốc 00h hằng ngày)', 'reservoirs': full,
                   'rows': [{'p': m, 'v': r(inflow[m], 1), 'g3': r(ce.growth(inflow3.get(m), inflow3.get(ce.month_add(m, -12)))),
                             'known': next_day(ce.month_end(m))} for m in sorted(inflow)]},
        'mix': {'label': 'Cơ cấu huy động theo nguồn', 'unit': '% sản lượng', 'source': 'EVN – bản tin vận hành ngày',
                'rows': [{'p': m, **{k: r(em[m][k] / em[m]['output_mkwh'], 4) if em[m][k] and em[m]['output_mkwh'] else None
                                     for k in ('hydro', 'coal', 'gas')}, 'known': em[m]['known']} for m in evn_months]},
        'fuel': {'label': 'Giá nhiên liệu (World Bank)', 'source': 'World Bank – Pink Sheet tháng',
                 'units': {'coal_au': 'USD/tấn', 'lng_japan': 'USD/MMBtu'},
                 'rows': [{'p': x['date'][:7], 'coal_au': x.get('coal_au'), 'lng_japan': x.get('lng_japan')}
                          for x in wb if x['date'] >= '2017-01']},
        'oni': {'label': 'Chỉ số ENSO (ONI)', 'unit': '°C', 'source': 'NOAA CPC',
                'rows': [{'p': x['date'][:7], 'v': x['oni']} for x in D['enso_oni']['records'] if x['date'] >= '2017-01']},
        'iip_mfg': {'label': 'IIP công nghiệp chế biến, chế tạo', 'unit': '% so cùng kỳ', 'source': 'Cục Thống kê',
                    'rows': [{'p': k, 'v': v} for k, v in sorted(nso.get('iip_mfg_yoy', {}).items())]},
    }

    # --- giá từng mã (tuần, để so cổ phiếu với rổ) ---
    weekly = {}
    for t, s in px.items():
        last = {}
        for d, v in zip(s.dates, s.vals):
            if d < CONFIG['price_start']:
                continue
            y, w, _ = dt.date.fromisoformat(d).isocalendar()
            last[(y, w)] = [d, r(v, 3)]
        weekly[t] = list(last.values())

    groups = {c['ticker']: c['group'] for c in fin['companies']}
    out = {
        'schema': 1,
        'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'config': CONFIG,
        'phases': ce.PHASES,
        'vn_index': [[d, r(v, 2)] for d, v in zip(vn.dates, vn.vals) if d >= CONFIG['price_start']],
        'views': views,
        'view_order': list(VIEWS),  # [09/12/2026] thứ tự bộ lọc phân ngành / điểm trên phase map
        'drivers': drivers,
        'weekly_prices': weekly,
        'ticker_group': groups,
        'dividends': {t: [{'ex': e.get('effectiveDate'), 'dps': e.get('dividend'), 'note': e.get('note')}
                          for e in evs if e.get('type') == 'DIVIDEND'] for t, evs in mk['events'].items()},
        'asof': {
            'op': {vk: views[vk]['op']['rows'][-1]['p'] for vk in views},
            'fin': fin['periods'][-1],
            'price': vn.dates[-1],
        },
        'meta': {
            'sources': {
                'operating_evn': 'EVN – bản tin vận hành hệ thống điện hằng ngày (30/05/2023 →)',
                'operating_gso': 'Cục Thống kê – Điện sản xuất theo tháng/quý (qua WiData)',
                'financials': 'BCTC hợp nhất quý (WiData), ' + fin.get('captured', ''),
                'prices': 'Giá điều chỉnh cổ tức/chia tách (WiData) · VN-Index (Entrade)',
                'report_dates': 'Ngày WiData nạp số BCTC lần đầu – cận trên của ngày thị trường biết thông tin',
            },
            'conventions': [
                'Tăng trưởng 3 tháng = tổng 3 tháng / tổng đúng 3 tháng cùng kỳ – 1; hai cửa sổ phải đủ dữ liệu, không nối qua kỳ trống.',
                'Pha: tăng trưởng ≥ 0 và tăng tốc = Mở rộng; ≥ 0 và chậm lại = Giảm tốc; < 0 và giảm sâu hơn = Suy giảm; < 0 nhưng thu hẹp = Phục hồi. |tăng trưởng| < 1% và |thay đổi| < 1 đ.p. = Chưa rõ pha.',
                'Tín hiệu chuyển chế độ (Phục hồi/Mở rộng ↔ Giảm tốc/Suy giảm) chỉ ghi khi giữ 2 tháng liên tiếp; ngày tín hiệu = ngày dữ liệu tháng thứ hai được biết. Nhiều tháng cùng chế độ chỉ là một sự kiện.',
                'Một tháng Chưa rõ pha hoặc thiếu số xen giữa làm đếm xác nhận bắt đầu lại.',
                'B có thể đến trước A (lợi nhuận công bố trước khi số vận hành đủ xác nhận); khi đó chênh lệch ngày B – A âm và chiến lược chờ trùng với mua sớm.',
                'Giao dịch tại giá đóng cửa phiên đầu tiên SAU ngày tín hiệu/ngày công bố (dữ liệu không có giờ công bố).',
                'Rổ tỷ trọng đều, tái cân bằng phiên đầu tháng 1/4/7/10; giữa kỳ tỷ trọng trôi theo giá; mã ngừng giao dịch giữ giá gần nhất. Rổ hồi cứu theo danh sách mã hiện tại: mã vào rổ khi đã niêm yết ≥ 20 phiên; không có mã đã hủy niêm yết – kết luận lịch sử có thiên lệch sống sót.',
                'Giá cổ phiếu là giá điều chỉnh cổ tức (gần với lợi suất tổng); VN-Index là chỉ số giá, không gồm cổ tức → chênh lệch so thị trường nghiêng có lợi cho rổ khoảng bằng tỷ suất cổ tức.',
                'Sức mạnh tương đối = 100 × (rổ / VN-Index) / tỷ số tại ngày gốc. Vượt thị trường trong bảng sự kiện = lợi suất rổ – lợi suất VN-Index (điểm phần trăm).',
                'B (xác nhận lợi nhuận): quý đầu tiên, trong 4 quý kể từ quý của tháng vận hành đầu tiên, mà tăng trưởng LNST cổ đông mẹ (cùng mẫu hai kỳ) cùng chiều sự kiện (tăng trưởng ≥ 0 và nhanh lên, hoặc âm nhưng thu hẹp) và mẫu đủ ≥ 70% số mã; ngày B = ngày đủ 70% số mã đã có số. Quý thiếu ngày công bố thì không tính lợi suất.',
                'Mua sớm hay chờ: cùng ngày kết thúc A + 6 tháng; chiến lược chờ giữ tiền (lợi suất 0%, không phí) tới B rồi mua cùng rổ; B không đến trong 6 tháng thì giữ tiền cả kỳ.',
                'Cộng gộp tài chính bỏ công ty con khi công ty mẹ cùng mẫu (POW gồm NT2, PGV gồm BTP); công ty liên kết hạch toán vốn chủ không loại.',
            ],
        },
    }
    js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'data/power-cycle.json').write_text(js, encoding='utf-8')
    (ROOT / 'data/power-cycle.js').write_text('window.POWER_CYCLE=' + js + ';\n', encoding='utf-8')
    for vk, v in views.items():
        ev = v['events']
        print(vk, 'op', v['op']['rows'][0]['p'], '→', v['op']['rows'][-1]['p'], '| events', len(ev),
              '| basket', v['basket'][0][0], len(v['basket']))
        for e in ev:
            b = e['B']
            print('  ', e['type'], e['first_period'], '→sig', e['signal_period'], e['signal_known'],
                  '| B', b.get('status'), b.get('q'), b.get('date'),
                  '| A post6', None if not e['A']['post6'] else f"{e['A']['post6']['ret']:+.1%} ex {e['A']['post6']['excess_pp']:+.1f}")
    print('size KB', len(js) // 1024)


if __name__ == '__main__':
    main()
