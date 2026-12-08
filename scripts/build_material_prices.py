#!/usr/bin/env python3
"""Hệ thống tracking giá vật liệu xây dựng — VLXD › Bức tranh ngành › 01 Toàn ngành › "Diễn biến giá vật liệu xây dựng".

Ba lớp dữ liệu:
  Lớp 1 (raw)        data/raw/ivc-material/   file báo cáo Viện Kinh tế xây dựng + manifest + bảng bóc (scripts/ivc_material_prices.py)
                     data/raw/material-prices/wi/  bản lưu nguyên văn lời gọi WiData giá thép theo thương hiệu (contract bên dưới)
  Lớp 2 (chuẩn hóa)  data/material-prices/observations.csv  mỗi dòng một quan sát × một bản báo cáo (gồm cả số bị thay/loại, có cờ)
  Lớp 3 (dashboard)  data/material-prices.json / .js (window.MATERIAL_PRICES): chuỗi đã duyệt + chỉ số dẫn xuất + audit
  Audit              data/material-prices/coverage-audit.csv, data/material-prices/COVERAGE_AUDIT.md

Quy tắc (không nới để tăng số chart): không nội suy, không kéo số cũ sang kỳ mới, không chia quý thành tháng, không trộn
quy cách/đơn vị/điều kiện giá. Số nhiều bản báo cáo khác nhau: lấy bản mới nhất, trừ khi bản mới nhất lệch một mình so với
≥2 bản khác thống nhất (lỗi đánh máy → lấy số được xác nhận, gắn cờ). Bảng cả bảng lệch các bản khác (dán nhầm kỳ) → loại cả bảng.
Một chuỗi có kỳ mà các bản báo cáo cho số khác nhau >3% theo hai nhóm (công bố lại) → FAIL_INCONSISTENT_DEFINITION.

Giá thép theo thương hiệu: WiData (WiGroup tổng hợp), chuỗi ngày Wi nén về ngày quan sát cuối tháng. Giá tháng = báo giá
cuối kỳ (Monthly End-of-Period Quoted Price): quan sát cuối cùng trong tháng phải nằm trong 7 ngày cuối tháng, nếu không → null.
Tháng hiện tại chưa hết → chưa có giá tháng.

    python scripts/build_material_prices.py
"""
import calendar
import csv
import datetime as dt
import json
import shutil
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_realestate_wi import load_captures, matches  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
IVC = ROOT / 'data/raw/ivc-material'
WI_RAW = ROOT / 'data/raw/material-prices/wi'
CONTRACT = ROOT / 'data/material-prices/wi-contract.json'
OUT_DIR = ROOT / 'data/material-prices'
OUT_JSON = ROOT / 'data/material-prices.json'
OUT_JS = ROOT / 'data/material-prices.js'
TODAY = dt.date.today()

MAT = {  # tên, đơn vị chuẩn, phạm vi sản phẩm theo chú thích của Viện KTXD (phụ lục Q4/2025, chú thích 21–27)
    'stone': ('Đá xây dựng', 'VND/m3', 'Bình quân đá 1x2, 2x4, 4x6, đá hộc, cấp phối đá dăm lớp trên và lớp dưới'),
    'sand': ('Cát xây dựng', 'VND/m3', 'Bình quân cát đắp, cát vàng, cát xây trát'),
    'steel': ('Thép xây dựng', 'VND/kg', 'Thép tròn D8-CB240, D10-CB400, D16-CB400, D22-CB400'),
    'cement': ('Xi măng', 'VND/kg', 'Xi măng PCB30, PCB40'),
    'asphalt': ('Nhựa đường', 'VND/kg', 'Nhựa đường đặc nóng, nhựa đường phuy, nhũ tương, nhựa đường lỏng MC'),
    'brick': ('Gạch xây', 'VND/viên', 'Gạch xây 6,5x10,5x22 cm'),
    'cement_plant': ('Xi măng theo nhà máy', 'VND/kg', 'Giá xi măng bao tại nhà máy (PCB30/PCB40) theo bảng của Viện KTXD'),
}
GEO = {
    'V1': ('Vùng 1', 'Trung du và miền núi phía Bắc', 'Lào Cai, Điện Biên, Phú Thọ, Lai Châu, Sơn La, Tuyên Quang, Cao Bằng, Thái Nguyên, Lạng Sơn'),
    'V2': ('Vùng 2', 'Đồng bằng sông Hồng', 'Hải Phòng, Bắc Ninh, Hưng Yên, Ninh Bình, Quảng Ninh'),
    'V3': ('Vùng 3', 'Bắc Trung Bộ và Duyên hải miền Trung', 'Thanh Hóa, Nghệ An, Hà Tĩnh, Quảng Trị, Huế, Đà Nẵng, Quảng Ngãi, Khánh Hòa'),
    'V4': ('Vùng 4', 'Tây Nguyên', 'Gia Lai, Đắk Lắk, Lâm Đồng'),
    'V5': ('Vùng 5', 'Đông Nam Bộ', 'Tây Ninh, Đồng Nai'),
    'V6': ('Vùng 6', 'Đồng bằng sông Cửu Long', 'Cần Thơ, Vĩnh Long, Đồng Tháp, An Giang, Cà Mau'),
    'HN': ('TP. Hà Nội', 'TP. Hà Nội', 'TP. Hà Nội'),
    'HCM': ('TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'TP. Hồ Chí Minh'),
}
REGIONS = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6']
BRANDS = {  # indicator Wi: (sản phẩm, mã thương hiệu, tên)
    74360: ('cb240', 'hpg', 'Hòa Phát'), 205642: ('cb240', 'vy', 'Việt Ý'), 205646: ('cb240', 'vd', 'Việt Đức'), 205650: ('cb240', 'kyoei', 'Kyoei'),
    205654: ('cb240', 'vjs', 'VJS'), 205658: ('cb240', 'pomina', 'Pomina'), 205662: ('cb240', 'vas', 'VAS'), 205666: ('cb240', 'vsing', 'Việt Sing'),
    205670: ('cb240', 'tungho', 'Tung Ho'),
    74362: ('d10', 'hpg', 'Hòa Phát'), 205644: ('d10', 'vy', 'Việt Ý'), 205648: ('d10', 'vd', 'Việt Đức'), 205652: ('d10', 'kyoei', 'Kyoei'),
    205656: ('d10', 'vjs', 'VJS'), 205660: ('d10', 'pomina', 'Pomina'), 205664: ('d10', 'vas', 'VAS'), 205668: ('d10', 'vsing', 'Việt Sing'),
    205672: ('d10', 'tungho', 'Tung Ho'),
}
PRODUCTS = {'cb240': 'Thép cuộn CB240 D6', 'd10': 'Thép thanh vằn D10 CB300'}
MIN_Q_PASS, MIN_Q_HIST, MIN_M_PASS, MIN_M_HIST = 12, 8, 24, 11
TOL = 0.03  # chênh >3% giữa các bản báo cáo = khác định nghĩa/công bố lại, không phải điều chỉnh thường


def now():
    return dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def qnext(p):
    y, q = int(p[:4]), int(p[5])
    return f'{y + (q == 4)}Q{1 if q == 4 else q + 1}'


def qrange(a, b):
    out = [a]
    while out[-1] != b:
        out.append(qnext(out[-1]))
    return out


def qend(p):
    y, q = int(p[:4]), int(p[5])
    return dt.date(y, q * 3, calendar.monthrange(y, q * 3)[1]).isoformat()


def qstart(p):
    return dt.date(int(p[:4]), (int(p[5]) - 1) * 3 + 1, 1).isoformat()


def mrange(a, b):
    out, (y, m) = [], map(int, a.split('-'))
    while f'{y:04d}-{m:02d}' <= b:
        out.append(f'{y:04d}-{m:02d}')
        m += 1
        if m == 13:
            y, m = y + 1, 1
    return out


def longest_run(vals):
    """(độ dài, chỉ số đầu, chỉ số cuối) của đoạn liên tục dài nhất không null."""
    best, cur, start = (0, -1, -1), 0, 0
    for i, v in enumerate(vals):
        if v is None:
            cur = 0
            continue
        if cur == 0:
            start = i
        cur += 1
        if cur > best[0]:
            best = (cur, start, i)
    return best


def tail_run(vals):
    n = 0
    for v in reversed(vals):
        if v is None:
            break
        n += 1
    return n


# ------------------------------------------------------------------ IVC: đối chiếu các bản báo cáo
def load_ivc():
    man = json.loads((IVC / 'manifest.json').read_text(encoding='utf-8'))
    files = {f['id']: f for f in man['files']}
    cells = {}   # (material, geo|label, period) -> [obs]
    tables = []  # (file_id, material, {(geo, period): value})
    for f in sorted(files.values(), key=lambda f: (f['report_date'] or '', f['id'])):
        p = IVC / 'extracted' / (f['id'] + '.json')
        if not p.exists():
            continue
        ex = json.loads(p.read_text(encoding='utf-8'))
        for t in ex.get('tables', []):
            mat = t['material']
            tab = {}
            for r in t['rows']:
                key = r['geo'] or r['label']
                if mat != 'cement_plant' and not r['geo']:
                    continue
                for per, v, raw in zip(t['periods'], r['values'], r['raw']):
                    if v is None:
                        continue
                    tab[(key, per)] = v
                    cells.setdefault((mat, key, per), []).append({
                        'file': f['id'], 'report_date': f['report_date'], 'report_period': f['report_period'], 'value': v, 'raw': raw,
                        'label': r['label'], 'page': (t.get('pages') or [None])[0], 'caption': t['caption'], 'unit_raw': t['unit'],
                        'geo_version': 'Vùng 1–6 (34 tỉnh, sau sáp nhập 7/2025)' if r['label'].lower().startswith('vùng') else '6 vùng kinh tế – xã hội (63 tỉnh)'})
            tables.append((f['id'], mat, tab))
    # bảng dán nhầm kỳ: >50% ô chồng kỳ lệch >3% so với mọi bản khác → loại cả bảng
    rejected = set()
    for fid, mat, tab in tables:
        overlap = bad = 0
        for (key, per), v in tab.items():
            others = [o['value'] for o in cells[(mat, key, per)] if o['file'] != fid]
            if not others:
                continue
            overlap += 1
            if all(abs(v / o - 1) > TOL for o in others):
                bad += 1
        if overlap >= 6 and bad / overlap > 0.5:
            rejected.add((fid, mat))
    return files, cells, rejected, man


def choose(obs, rejected, mat):
    """Chọn số cho một ô (vật liệu, vùng, kỳ). Trả (obs được chọn | None, cờ, danh sách obs có cờ)."""
    ok = [o for o in obs if (o['file'], mat) not in rejected]
    flagged = [dict(o, flag='rejected_table') for o in obs if (o['file'], mat) in rejected]
    if not ok:
        return None, 'no_valid_vintage', flagged
    ok.sort(key=lambda o: (o['report_date'] or '', o['file']))
    latest = ok[-1]
    groups = {}
    for o in ok:
        groups.setdefault(o['value'], []).append(o)
    agree_other = [v for v, g in groups.items() if v != latest['value'] and len(g) >= 2]
    flag = 'selected'
    if len(groups[latest['value']]) == 1 and agree_other and abs(latest['value'] / agree_other[0] - 1) > TOL:
        # bản mới nhất lệch một mình (vd nhựa đường Vùng 1 Q1/2025 ghi 6.263 trong phụ lục Q4/2025; ba bản khác ghi 16.263)
        good = sorted(groups[agree_other[0]], key=lambda o: o['report_date'] or '')[-1]
        out = [dict(o, flag='outlier_not_used') if o is latest else dict(o, flag='superseded') for o in ok if o is not good]
        return good, 'corrected_by_crossref', out + [dict(good, flag='selected_crossref')] + flagged
    restated = any(abs(latest['value'] / v - 1) > TOL and len(g) >= 2 for v, g in groups.items() if v != latest['value'])
    out = [dict(o, flag='superseded' if o is not latest else ('selected_restated' if restated else flag)) for o in ok]
    return latest, ('restated' if restated else ('revised' if len(groups) > 1 else flag)), out + flagged


def build_ivc():
    files, cells, rejected, man = load_ivc()
    series, obs_rows = {}, []
    keys = sorted({(m, k) for (m, k, _) in cells})
    for mat, key in keys:
        pers = sorted({p for (m, k, p) in cells if m == mat and k == key})
        span = qrange(pers[0], pers[-1])
        sid = f'ivc.{mat}.{key}' if mat != 'cement_plant' else 'ivc.cement_plant.' + ''.join(ch for ch in key.lower() if ch.isalnum())
        vals, meta, flags = [], [], set()
        for p in span:
            got, flag, rows = choose(cells.get((mat, key, p), []), rejected, mat)
            vals.append(got['value'] if got else None)
            meta.append({'src': got['file'], 'page': got['page'], 'flag': flag, 'date': got['report_date'] if got and got['report_period'] == p else None} if got else None)
            flags.add(flag)
            for o in rows:
                obs_rows.append((sid, mat, key, p, o))
        series[sid] = {'material': mat, 'geo': key if mat != 'cement_plant' else None, 'label': key if mat == 'cement_plant' else GEO[key][0],
                       'periods': span, 'values': vals, 'meta': meta, 'flags': sorted(flags),
                       'geo_versions': sorted({o['geo_version'] for (s, *_x, o) in obs_rows if s == sid})}
    return files, series, obs_rows, rejected, man


# ------------------------------------------------------------------ WiData: giá thép theo thương hiệu
def wi_captures():
    contract = json.loads(CONTRACT.read_text(encoding='utf-8'))
    caps = load_captures()
    WI_RAW.mkdir(parents=True, exist_ok=True)
    got, status = {}, {}
    for call in contract['calls']:
        found = [c for c in caps if matches(c, call)]
        saved = WI_RAW / (call['block'] + '.json')
        if found:
            best = max(found, key=lambda c: ((c.get('input') or {}).get('to_time', ''), c.get('captured_at', '')))
            data = (best.get('response') or {}).get('data') if isinstance(best.get('response'), dict) else None
            if data:  # lưu nguyên văn vào lớp raw có commit (.inbox bị gitignore)
                keep = {k: best[k] for k in ('tool', 'input', 'captured_at', 'response')}
                prev = json.loads(saved.read_text(encoding='utf-8')) if saved.exists() else None
                if not prev or (prev.get('input', {}).get('to_time', ''), prev.get('captured_at', '')) <= (best['input'].get('to_time', ''), best['captured_at']):
                    saved.write_text(json.dumps(keep, ensure_ascii=False) + '\n', encoding='utf-8')
        if saved.exists():
            got[call['block']] = json.loads(saved.read_text(encoding='utf-8'))
            status[call['block']] = {'status': 'ok', 'captured_at': got[call['block']]['captured_at'], 'to_time': got[call['block']]['input'].get('to_time')}
        else:
            status[call['block']] = {'status': 'missing'}
    return got, status


def build_brands():
    got, status = wi_captures()
    recs = {}  # indicator -> {date: value}
    for cap in got.values():
        for d in cap['response']['data']:
            for r in d['values']:
                if r.get('value') is not None:
                    recs.setdefault(int(d['indicator_id']), {})[r['date']] = r['value']
    if not recs:
        return None, status
    captured = max(c['captured_at'][:8] for c in got.values())
    cap_day = dt.date(int(captured[:4]), int(captured[4:6]), int(captured[6:8]))
    last_full = (cap_day.replace(day=1) - dt.timedelta(days=1)) if cap_day.day < calendar.monthrange(cap_day.year, cap_day.month)[1] else cap_day
    months = mrange('2022-01', last_full.strftime('%Y-%m'))
    out = {'months': months, 'captured_at': captured, 'products': {}}
    for ind, (prod, code, name) in BRANDS.items():
        r = recs.get(ind, {})
        by_m = {}
        for d, v in r.items():
            if d[:7] not in by_m or d > by_m[d[:7]][0]:
                by_m[d[:7]] = (d, v)
        vals, dates = [], []
        for m in months:
            d, v = by_m.get(m, (None, None))
            y, mm = int(m[:4]), int(m[5:])
            ld = calendar.monthrange(y, mm)[1]
            ok = d is not None and int(d[8:10]) >= ld - 6  # trong 7 ngày cuối tháng
            vals.append(round(v * 1000) if ok else None)
            dates.append(d if ok else None)
        out['products'].setdefault(prod, {'name': PRODUCTS[prod], 'series': {}})['series'][code] = {
            'brand': name, 'indicator_id': ind, 'values': vals, 'dates': dates,
            'last_quote': max(r) if r else None}
    return out, status


# ------------------------------------------------------------------ audit
def audit_q(sid, s, latest_period):
    vals, span = s['values'], s['periods']
    n = len(span)
    miss = [p for p, v in zip(span, vals) if v is None]
    run = longest_run(vals)
    tail = tail_run(vals)
    restated = 'restated' in s['flags']
    gap_q = len(qrange(span[-1], latest_period)) - 1
    last_src = max((m['date'] or '') for m in s['meta'] if m) or None
    status, why = 'PASS', ''
    if s['material'] == 'cement_plant':
        status, why = 'FAIL_STALE_SOURCE', 'Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối.'
    elif restated:
        status, why = 'FAIL_INCONSISTENT_DEFINITION', 'Bản Q3/2025, Q4/2025 công bố lại cả chuỗi lịch sử, lệch >3% so với các bản trước (vd Q1/2024: 13.272 so với 15.867 đ/kg) → khác định nghĩa, không nối.'
    elif gap_q > 5:
        status, why = 'FAIL_STALE_SOURCE', f'kỳ cuối {span[-1]} cách kỳ mới nhất của nguồn {gap_q} quý'
    elif tail >= MIN_Q_PASS:
        status = 'PASS'
    elif tail >= MIN_Q_HIST:
        status, why = 'HISTORICAL_ONLY', f'chỉ có {tail} quý liên tục (chuẩn {MIN_Q_PASS}); nguồn chỉ có bảng theo vùng từ Q1/2024'
    elif miss and tail < MIN_Q_HIST:
        status, why = 'FAIL_MISSING_DATA', 'thiếu kỳ: ' + ', '.join(miss)
    else:
        status, why = 'FAIL_INSUFFICIENT_HISTORY', f'chỉ có {tail} quý (tối thiểu {MIN_Q_HIST} quý để xem lịch sử, {MIN_Q_PASS} quý để vào màn hình chính)'
    if status in ('PASS', 'HISTORICAL_ONLY') and 'corrected_by_crossref' in s['flags']:
        why = (why + '; ' if why else '') + 'có ô lấy theo bản báo cáo khác vì bản mới nhất ghi sai (xem observations.csv, cờ outlier_not_used)'
    return {
        'series_id': sid, 'material': MAT[s['material']][0], 'product': MAT[s['material']][2], 'geography': s['label'], 'brand': '', 'frequency': 'Q',
        'first_period': span[0], 'last_period': span[-1], 'expected_observations': n, 'actual_observations': n - len(miss),
        'missing_periods': ' '.join(miss), 'coverage_pct': round(100 * (n - len(miss)) / n, 1),
        'longest_continuous_window': f'{span[run[1]]}–{span[run[2]]} ({run[0]} quý)' if run[0] else '',
        'publication_lag': 'phụ lục quý đăng sau 2–14 tháng (Q4/2025 đăng 02/2026; Q1–Q3/2025 đăng 05/2026)', 'latest_source_date': last_src,
        'source_count': len({m['src'] for m in s['meta'] if m}), 'definition_consistent': not restated and s['material'] != 'cement_plant',
        'unit_consistent': True, 'geography_consistent': True if s['material'] == 'cement_plant' else 'đổi nhãn vùng từ bản Q3/2025, số lịch sử giữ nguyên',
        'update_status': 'kỳ mới nhất của nguồn ' + latest_period if status in ('PASS', 'HISTORICAL_ONLY') else 'không theo dõi',
        'eligible_for_visualization': status in ('PASS', 'HISTORICAL_ONLY'), 'classification': status, 'exclusion_reason': why}


def audit_m(prod, code, s, months):
    vals = s['values']
    miss = [m for m, v in zip(months, vals) if v is None]
    first = next((i for i, v in enumerate(vals) if v is not None), 0)
    span = months[first:]
    vv = vals[first:]
    run = longest_run(vv)
    tail = tail_run(vv)
    if tail >= MIN_M_PASS:
        status, why = 'PASS', ''
    elif vv and vv[-1] is None and s['last_quote'] and s['last_quote'][:7] < months[-1]:
        status, why = 'FAIL_STALE_SOURCE', f'báo giá cuối cùng {s["last_quote"]}'
    elif tail >= MIN_M_HIST:
        status, why = 'FAIL_MISSING_DATA', 'thiếu báo giá cuối tháng: ' + ', '.join(m for m in miss if m >= span[0]) + f' (đoạn liên tục gần nhất {tail} tháng < {MIN_M_PASS})'
    else:
        status, why = 'FAIL_MISSING_DATA', 'thiếu báo giá cuối tháng: ' + ', '.join(m for m in miss if m >= span[0])
    return {
        'series_id': f'wi.steel.{prod}.{code}', 'material': 'Thép xây dựng', 'product': PRODUCTS[prod], 'geography': 'không tách miền (WiGroup tổng hợp)',
        'brand': s['brand'], 'frequency': 'M', 'first_period': span[0] if span else '', 'last_period': span[-1] if span else '',
        'expected_observations': len(span), 'actual_observations': len(span) - len([m for m in miss if span and m >= span[0]]),
        'missing_periods': ' '.join(m for m in miss if span and m >= span[0]), 'coverage_pct': round(100 * sum(v is not None for v in vv) / len(vv), 1) if vv else 0,
        'longest_continuous_window': f'{span[run[1]]}–{span[run[2]]} ({run[0]} tháng)' if run[0] else '',
        'publication_lag': 'báo giá ngày, Wi cập nhật hằng ngày', 'latest_source_date': s['last_quote'], 'source_count': 1,
        'definition_consistent': True, 'unit_consistent': True, 'geography_consistent': True,
        'update_status': 'đang cập nhật' if status == 'PASS' else ('ngừng' if status == 'FAIL_STALE_SOURCE' else 'đang cập nhật, có tháng thiếu'),
        'eligible_for_visualization': status == 'PASS', 'classification': status, 'exclusion_reason': why}


# ------------------------------------------------------------------ chỉ số dẫn xuất
def pct(a, b):
    return round((a / b - 1) * 100, 2) if a is not None and b not in (None, 0) else None


def quantile(xs, q):
    xs = sorted(xs)
    k = (len(xs) - 1) * q
    f = int(k)
    return xs[f] + (xs[min(f + 1, len(xs) - 1)] - xs[f]) * (k - f)


def derived(series, approved, periods):
    out = {'index': {}, 'yoy': {}, 'qoq': {}, 'dispersion': {}, 'breadth': {}}
    by_mat = {}
    for sid in approved:
        s = series[sid]
        if s['geo'] in REGIONS:
            by_mat.setdefault(s['material'], []).append(sid)
    pos = {p: i for i, p in enumerate(periods)}
    al = lambda s: [s['values'][s['periods'].index(p)] if p in s['periods'] else None for p in periods]
    full = {sid: al(series[sid]) for sid in approved}
    for sid, v in full.items():
        out['yoy'][sid] = [pct(v[i], v[i - 4]) if i >= 4 else None for i in range(len(v))]
        out['qoq'][sid] = [pct(v[i], v[i - 1]) if i >= 1 else None for i in range(len(v))]
    # Rổ vùng cố định (bình quân giản đơn chỉ số từng vùng; không phải chỉ số toàn quốc chính thức)
    eligible = {m: ids for m, ids in by_mat.items() if all(series[i]['status'] == 'PASS' for i in ids)}
    starts = [next(i for i, x in enumerate(full[ids[0]]) if x is not None) for ids in eligible.values()]
    base_i = max(starts) if starts else 0
    out['index_base'] = periods[base_i] if starts else None
    for m, ids in by_mat.items():
        b = next(i for i, x in enumerate(full[ids[0]]) if x is not None)
        bi = base_i if m in eligible else b
        rows = []
        for i in range(len(periods)):
            xs = [full[s][i] / full[s][bi] * 100 for s in ids if full[s][i] is not None and full[s][bi]]
            rows.append(round(sum(xs) / len(xs), 2) if len(xs) == len(ids) else None)
        out['index'][m] = {'base': periods[bi], 'regions': [series[s]['geo'] for s in ids], 'values': rows,
                           'yoy': [pct(rows[i], rows[i - 4]) if i >= 4 else None for i in range(len(rows))],
                           'qoq': [pct(rows[i], rows[i - 1]) if i >= 1 else None for i in range(len(rows))]}
        disp, br = [], []
        for i in range(len(periods)):
            xs = [full[s][i] for s in ids if full[s][i] is not None]
            disp.append({'min': min(xs), 'p25': round(quantile(xs, .25)), 'median': round(statistics.median(xs)), 'p75': round(quantile(xs, .75)), 'max': max(xs)} if len(xs) == len(ids) else None)
            if i and all(full[s][i] is not None and full[s][i - 1] is not None for s in ids):
                up = sum(full[s][i] > full[s][i - 1] for s in ids)
                dn = sum(full[s][i] < full[s][i - 1] for s in ids)
                br.append({'up': up, 'flat': len(ids) - up - dn, 'down': dn, 'n': len(ids)})
            else:
                br.append(None)
        out['dispersion'][m] = disp
        out['breadth'][m] = br
    return out


# ------------------------------------------------------------------ main
def main():
    files, series, obs_rows, rejected, man = build_ivc()
    latest_period = max(f['report_period'] for f in files.values())
    audit = []
    for sid, s in series.items():
        a = audit_q(sid, s, latest_period)
        s['status'] = a['classification']
        audit.append(a)
    # chuỗi thành phố trùng hoàn toàn một vùng → không vẽ (ghi trong audit)
    for sid, s in series.items():
        if s['geo'] in ('HN', 'HCM') and s['status'] in ('PASS', 'HISTORICAL_ONLY'):
            twins = [r for r in REGIONS if series.get(f'ivc.{s["material"]}.{r}', {}).get('values') == s['values']]
            s['identical_to'] = twins
            if twins:
                a = next(x for x in audit if x['series_id'] == sid)
                a['eligible_for_visualization'] = False
                a['exclusion_reason'] = 'trùng hoàn toàn ' + ', '.join(GEO[t][0] for t in twins) + ' ở mọi kỳ → không vẽ hai lần'
    brands, wi_status = build_brands()
    if brands is None and OUT_JSON.exists():  # không có capture: giữ khối cũ, đánh dấu stale
        prev = json.loads(OUT_JSON.read_text(encoding='utf-8'))
        brands = prev.get('brand_monthly')
        if brands:
            brands['stale'] = True
    if brands:
        for prod, p in brands['products'].items():
            for code, s in p['series'].items():
                a = audit_m(prod, code, s, brands['months'])
                s['status'] = a['classification']
                audit.append(a)
    periods = qrange(min(s['periods'][0] for s in series.values() if s['material'] != 'cement_plant'), latest_period)
    approved = [sid for sid, s in series.items() if s['status'] in ('PASS', 'HISTORICAL_ONLY') and s['material'] != 'cement_plant']
    der = derived(series, approved, periods)

    # Lớp 2: quan sát chuẩn hóa
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cols = ['observation_id', 'series_id', 'period', 'frequency', 'observation_date', 'published_at', 'effective_from', 'effective_to', 'material_group',
            'material_code', 'material_name', 'specification', 'brand', 'supplier', 'facility_name', 'facility_id', 'province', 'region', 'geography_version',
            'price_raw', 'unit_raw', 'price_normalized', 'unit_normalized', 'vat_status', 'vat_rate', 'delivery_basis', 'price_type', 'source_name',
            'source_url', 'source_document', 'source_page', 'revision_id', 'quality_flag']
    rows = []
    for sid, mat, key, p, o in obs_rows:
        f = files[o['file']]
        rows.append({'observation_id': f'{sid}:{p}:{o["file"]}', 'series_id': sid, 'period': p, 'frequency': 'Q',
                     'observation_date': o['report_date'] if o['report_period'] == p else qend(p), 'published_at': f['uploaded'],
                     'effective_from': qstart(p), 'effective_to': qend(p), 'material_group': MAT[mat][0], 'material_code': mat,
                     'material_name': MAT[mat][0] if mat != 'cement_plant' else 'Xi măng ' + key, 'specification': MAT[mat][2], 'brand': '',
                     'supplier': key if mat == 'cement_plant' else '', 'facility_name': key.split(' PC')[0] if mat == 'cement_plant' else '', 'facility_id': '',
                     'province': '', 'region': GEO[key][1] if key in GEO else '', 'geography_version': o['geo_version'] if key in GEO else '',
                     'price_raw': o['raw'], 'unit_raw': o['unit_raw'].replace('VND', 'đồng'), 'price_normalized': o['value'], 'unit_normalized': MAT[mat][1],
                     'vat_status': 'không nêu', 'vat_rate': '', 'delivery_basis': 'giá bình quân thị trường do Viện tổng hợp (không nêu điều kiện giao)' if mat != 'cement_plant' else 'tại nhà máy',
                     'price_type': 'REGIONAL_AVERAGE' if mat != 'cement_plant' else 'EX_FACTORY_PRICE', 'source_name': 'Viện Kinh tế xây dựng – Bộ Xây dựng',
                     'source_url': f['file_url'], 'source_document': f['file'], 'source_page': o['page'] or '', 'revision_id': o['file'], 'quality_flag': o['flag']})
    if brands:
        for prod, p in brands['products'].items():
            for code, s in p['series'].items():
                for m, v, d in zip(brands['months'], s['values'], s['dates']):
                    if v is None:
                        continue
                    rows.append({'observation_id': f'wi.steel.{prod}.{code}:{m}', 'series_id': f'wi.steel.{prod}.{code}', 'period': m, 'frequency': 'M',
                                 'observation_date': d, 'published_at': d, 'effective_from': d, 'effective_to': '', 'material_group': 'Thép xây dựng',
                                 'material_code': 'steel_' + prod, 'material_name': PRODUCTS[prod], 'specification': PRODUCTS[prod], 'brand': s['brand'],
                                 'supplier': s['brand'], 'facility_name': '', 'facility_id': '', 'province': '', 'region': 'không tách miền',
                                 'geography_version': '', 'price_raw': v / 1000, 'unit_raw': 'Nghìn VND/kg', 'price_normalized': v, 'unit_normalized': 'VND/kg',
                                 'vat_status': 'không nêu', 'vat_rate': '', 'delivery_basis': 'không nêu', 'price_type': 'END_OF_PERIOD_QUOTE',
                                 'source_name': 'WiData (WiGroup tổng hợp)', 'source_url': f'https://widata.vn/ (chỉ tiêu {s["indicator_id"]})',
                                 'source_document': f'data/raw/material-prices/wi/*.json', 'source_page': '', 'revision_id': brands['captured_at'], 'quality_flag': 'selected'})
    with open(OUT_DIR / 'observations.csv', 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)
    acols = ['series_id', 'material', 'product', 'geography', 'brand', 'frequency', 'first_period', 'last_period', 'expected_observations',
             'actual_observations', 'missing_periods', 'coverage_pct', 'longest_continuous_window', 'publication_lag', 'latest_source_date', 'source_count',
             'definition_consistent', 'unit_consistent', 'geography_consistent', 'update_status', 'eligible_for_visualization', 'classification', 'exclusion_reason']
    with open(OUT_DIR / 'coverage-audit.csv', 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=acols)
        w.writeheader()
        w.writerows(audit)

    # Lớp 3: dữ liệu cho trang
    reports = sorted(({'id': f['id'], 'period': f['report_period'], 'report_date': f['report_date'], 'uploaded': f['uploaded'], 'page_url': f['page_url'],
                       'file_url': f['file_url']} for f in files.values()), key=lambda r: r['period'])
    q_out = {}
    for sid, s in series.items():
        if s['material'] == 'cement_plant':
            continue
        q_out[sid] = {'material': s['material'], 'geo': s['geo'], 'status': s['status'], 'identical_to': s.get('identical_to', []),
                      'values': [s['values'][s['periods'].index(p)] if p in s['periods'] else None for p in periods],
                      'src': [(s['meta'][s['periods'].index(p)] or {}).get('src') if p in s['periods'] else None for p in periods],
                      'flags': [(s['meta'][s['periods'].index(p)] or {}).get('flag') if p in s['periods'] else None for p in periods]}
    bundle = {
        'schema': 1, 'built_at': now(), 'as_of': {'quarterly': latest_period, 'monthly': brands['months'][-1] if brands else None},
        'materials': {k: {'name': v[0], 'unit': v[1], 'scope': v[2]} for k, v in MAT.items() if k != 'cement_plant'},
        'geo': {k: {'short': v[0], 'name': v[1], 'provinces': v[2]} for k, v in GEO.items()},
        'sources': {
            'ivc': {'name': 'Viện Kinh tế xây dựng – Bộ Xây dựng', 'listing': man['listing'], 'reports': reports, 'last_run': man.get('last_run')},
            'wi': {'name': 'WiData (WiGroup tổng hợp)', 'url': 'https://widata.vn/', 'calls': wi_status}},
        'quarterly': {'periods': periods, 'series': q_out},
        'derived': der,
        'brand_monthly': brands,
        'audit_summary': {c: sum(1 for a in audit if a['classification'] == c) for c in
                          ['PASS', 'HISTORICAL_ONLY', 'FAIL_MISSING_DATA', 'FAIL_INCONSISTENT_DEFINITION', 'FAIL_INSUFFICIENT_HISTORY', 'FAIL_STALE_SOURCE', 'FAIL_UNVERIFIED_DATA']},
    }
    text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(text + '\n', encoding='utf-8')
    OUT_JS.write_text('window.MATERIAL_PRICES = ' + text.replace('<', '\\u003c') + ';\n', encoding='utf-8')
    write_md(audit, bundle, rows, rejected)
    print('built', OUT_JS.relative_to(ROOT), '| quan sát:', len(rows), '| audit:', bundle['audit_summary'], '| Wi:', wi_status)


def write_md(audit, b, rows, rejected):
    L = ['# Coverage audit — giá vật liệu xây dựng (VLXD › Bức tranh ngành › 01 Toàn ngành)', '',
         f'Tạo tự động bởi `scripts/build_material_prices.py` lúc {b["built_at"]}. Bảng đầy đủ: `coverage-audit.csv`; quan sát chuẩn hóa: `observations.csv`.', '',
         '## Tóm tắt', '', '| Phân loại | Số chuỗi |', '|---|---:|']
    L += [f'| {k} | {v} |' for k, v in b['audit_summary'].items()]
    sel = [r for r in rows if r['quality_flag'] in ('selected', 'selected_crossref', 'selected_restated')]
    L += ['', f'Quan sát đã chọn: {len(sel)} (quý: {sum(r["frequency"] == "Q" for r in sel)}, tháng: {sum(r["frequency"] == "M" for r in sel)}); '
          f'tổng dòng gồm bản bị thay/loại: {len(rows)}.', '',
          '## Quyết định đối chiếu nguồn', '']
    for fid, mat in sorted(rejected):
        L.append(f'- Loại cả bảng `{mat}` trong `{fid}`: số lệch các bản khác ở >50% ô chồng kỳ (bảng dán nhầm kỳ, giá trị trùng bảng các quý trước).')
    for r in rows:
        if r['quality_flag'] == 'outlier_not_used':
            alt = next(x for x in rows if x['series_id'] == r['series_id'] and x['period'] == r['period'] and x['quality_flag'] == 'selected_crossref')
            L.append(f'- `{r["series_id"]}` {r["period"]}: bản `{r["revision_id"]}` ghi {r["price_raw"]}; dùng {alt["price_raw"]} theo `{alt["revision_id"]}` '
                     f'(các bản khác cùng ghi số này).')
    L += ['', '## Từng chuỗi', '', '| Chuỗi | Kỳ | Coverage | Liên tục dài nhất | Phân loại | Lên chart | Lý do |', '|---|---|---:|---|---|---|---|']
    for a in audit:
        L.append(f'| {a["series_id"]} | {a["first_period"]}–{a["last_period"]} | {a["coverage_pct"]}% | {a["longest_continuous_window"]} | {a["classification"]} | '
                 f'{"có" if a["eligible_for_visualization"] else "không"} | {a["exclusion_reason"]} |')
    (OUT_DIR / 'COVERAGE_AUDIT.md').write_text('\n'.join(L) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
