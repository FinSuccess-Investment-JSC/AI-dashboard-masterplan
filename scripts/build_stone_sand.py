#!/usr/bin/env python3
"""Gói dữ liệu tab VLXD › Bức tranh ngành › Đá & cát → data/stone-sand.json, data/stone-sand.js (window.STONE_SAND)
và báo cáo đầy đủ data/stone-sand-coverage.json.

  python scripts/build_stone_sand.py [--check]

Đầu vào: MỌI file data/raw/stone-sand/obs_*.csv (schema chung, xem DASHBOARD_WORKFLOW.md §71). Mỗi agent/nguồn một file;
thêm file mới hoặc thêm dòng rồi chạy lại là trang tự có thêm chuỗi. Không tải mạng.

Luật:
  - Header phải đúng thứ tự cột của schema, sai → dừng (exit 1).
  - Dòng sai schema (nhóm, chỉ tiêu, tần suất, định dạng kỳ, số, đơn vị, cờ) → loại, ghi vào báo cáo `rejected`.
  - record_id trùng: cùng nội dung → giữ một; khác nội dung → dừng (exit 1).
  - Chuỗi = (series_key, frequency), chỉ lấy use_in_chain=yes. use_in_chain=no là điểm rời: giữ riêng, không vẽ.
  - Cùng chuỗi, cùng kỳ: cùng giá trị → giữ một (ghi các nguồn); khác giá trị → `conflict`, kỳ đó để trống cho tới khi đối chiếu.
  - Không nội suy, không ffill, không tính chỉ tiêu dẫn xuất. Kỳ thiếu để null.
  - Coverage tính trong span riêng của chuỗi (kỳ đầu → kỳ cuối có số). Nhóm: A = tháng ≥36 kỳ có số và coverage ≥90%;
    B = tháng 12–35 kỳ (hoặc ≥36 nhưng coverage <90%) hoặc quý ≥8 kỳ; C = còn lại.
--check: chỉ kiểm, không ghi file.
"""
import argparse, collections, csv, datetime as dt, hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw' / 'stone-sand'
OUT_JSON, OUT_JS, OUT_COV = ROOT / 'data' / 'stone-sand.json', ROOT / 'data' / 'stone-sand.js', ROOT / 'data' / 'stone-sand-coverage.json'

COLS = ('record_id,series_key,material_group,material_type,product_specification,metric,frequency,period,value,original_value,unit,'
        'original_unit,province,geography_version,mine_name,supplier_name,company_ticker,price_type,delivery_terms,vat_status,source_name,'
        'source_url,source_page,published_at,retrieved_at,data_status,verification,use_in_chain,notes').split(',')
GROUPS = {'STONE', 'SAND'}
METRICS = {'published_price', 'observed_market_price', 'realized_price_reported', 'extraction_volume', 'production_volume', 'sales_volume',
           'licensed_capacity', 'segment_revenue', 'revenue', 'gross_profit'}
UNITS = {'dong_per_m3', 'dong_per_tonne', 'm3', 'thousand_m3', 'tonne', 'thousand_tonne', 'billion_vnd'}
STATUS = {'official_actual', 'preliminary_actual', 'revised_actual', 'reported_market_quote', 'unverified'}
VERIF = {'image', 'text', 'html', 'api'}
PERIOD_RE = {'D': r'\d{4}-\d{2}-\d{2}', 'M': r'\d{4}-(0[1-9]|1[0-2])', 'Q': r'\d{4}Q[1-4]', 'Y': r'\d{4}'}
NA = {'', 'không nêu', 'khong-neu', 'khong-nen'}


def metric_ok(m):
    return m in METRICS or (m.endswith('_ytd') and m[:-4] in METRICS)


def row_errors(r):
    e = []
    for c in ('record_id', 'series_key', 'period', 'value', 'source_name'):
        if not (r.get(c) or '').strip(): e.append(f'thiếu {c}')
    if r['material_group'] not in GROUPS: e.append(f'material_group={r["material_group"]!r}')
    if not metric_ok(r['metric']): e.append(f'metric={r["metric"]!r}')
    f = r['frequency']
    if f not in PERIOD_RE: e.append(f'frequency={f!r}')
    elif not re.fullmatch(PERIOD_RE[f], r['period']): e.append(f'period {r["period"]!r} không khớp tần suất {f}')
    try: float(r['value'])
    except ValueError: e.append(f'value={r["value"]!r}')
    if r['unit'] not in UNITS: e.append(f'unit={r["unit"]!r}')
    if r['use_in_chain'] not in ('yes', 'no'): e.append(f'use_in_chain={r["use_in_chain"]!r}')
    if r['data_status'] not in STATUS: e.append(f'data_status={r["data_status"]!r}')
    if r['verification'] not in VERIF: e.append(f'verification={r["verification"]!r}')
    return e


def span(f, a, b):
    """Mọi kỳ từ a đến b (gồm cả hai đầu) theo tần suất f."""
    out = []
    if f == 'Y':
        return [str(y) for y in range(int(a), int(b) + 1)]
    if f == 'Q':
        y, q = int(a[:4]), int(a[5]); y1, q1 = int(b[:4]), int(b[5])
        while (y, q) <= (y1, q1):
            out.append(f'{y}Q{q}'); q += 1
            if q > 4: y, q = y + 1, 1
        return out
    if f == 'M':
        y, m = int(a[:4]), int(a[5:7]); y1, m1 = int(b[:4]), int(b[5:7])
        while (y, m) <= (y1, m1):
            out.append(f'{y}-{m:02d}'); m += 1
            if m > 12: y, m = y + 1, 1
        return out
    d, d1 = dt.date.fromisoformat(a), dt.date.fromisoformat(b)
    while d <= d1:
        out.append(d.isoformat()); d += dt.timedelta(days=1)
    return out


def tier(f, n, cov):
    if f == 'M' and n >= 36 and cov >= 90: return 'A'
    if (f == 'M' and n >= 12) or (f == 'Q' and n >= 8): return 'B'
    return 'C'


def num(v):
    x = float(v)
    return int(x) if x == int(x) and abs(x) < 1e15 else round(x, 6)


def common(rows, c):
    cnt = collections.Counter((r[c] or '').strip() for r in rows)
    return cnt.most_common(1)[0][0] if cnt else ''


def load():
    files = sorted(RAW.glob('obs_*.csv'))
    rows, rejected, by_id, stop = [], [], {}, []
    for f in files:
        with f.open(encoding='utf-8-sig', newline='') as h:
            rd = csv.reader(h)
            head = next(rd, None)
            if head is None: continue
            if [c.strip() for c in head] != COLS:
                stop.append(f'{f.name}: header sai schema ({",".join(head[:6])}…)'); continue
            for i, vals in enumerate(rd, 2):
                if not any(v.strip() for v in vals): continue
                if len(vals) != len(COLS):
                    rejected.append({'file': f.name, 'line': i, 'errors': [f'{len(vals)} cột, cần {len(COLS)}']}); continue
                r = {c: v.strip() for c, v in zip(COLS, vals)}
                r['_file'], r['_line'] = f.name, i
                e = row_errors(r)
                if e:
                    rejected.append({'file': f.name, 'line': i, 'record_id': r['record_id'], 'errors': e}); continue
                rid = r['record_id']
                if rid in by_id:
                    o = by_id[rid]
                    same = all(o[c] == r[c] for c in COLS if c != 'retrieved_at')
                    if same: continue
                    stop.append(f'record_id {rid} trùng, khác nội dung: {o["_file"]}:{o["_line"]} và {f.name}:{i}'); continue
                by_id[rid] = r; rows.append(r)
    return files, rows, rejected, stop


def build(rows):
    # Cần đối chiếu (ẩn điểm tới khi đối chiếu xong): cùng doanh nghiệp, cùng mỏ, cùng kỳ, cùng đơn vị sản lượng, từ HAI file khác nhau nhưng khác chỉ tiêu
    # mà khác số. Cùng số khác chỉ tiêu (DHA 2021/2022: báo cáo gọi cùng một số là "sản xuất" và "tiêu thụ") đã đối chiếu ảnh trang 09/12/2026 → giữ cả hai.
    vol = collections.defaultdict(list)
    for r in rows:
        if r['use_in_chain'] == 'yes' and r['company_ticker'] and r['metric'].endswith('_volume'):
            vol[(r['company_ticker'], r['mine_name'] or 'toàn công ty', r['frequency'], r['period'], r['unit'])].append(r)
    review = []
    for (tk, mine, f, p, u), lst in sorted(vol.items()):
        if len({r['_file'] for r in lst}) > 1 and len({num(r['value']) for r in lst}) > 1:
            review.append({'company_ticker': tk, 'mine': mine, 'frequency': f, 'period': p, 'unit': u,
                           'records': [{'metric': r['metric'], 'value': num(r['value']), 'record_id': r['record_id'], 'file': r['_file'], 'source': r['source_name'], 'page': r['source_page']} for r in lst]})
    held = {x['record_id'] for c in review for x in c['records']}
    chains, loose = collections.defaultdict(list), collections.defaultdict(list)
    for r in rows:
        (chains if r['use_in_chain'] == 'yes' else loose)[(r['series_key'], r['frequency'])].append(r)
    series, report, conflicts = [], [], []
    for (key, f), rs in sorted(chains.items()):
        byp = collections.defaultdict(list)
        for r in rs: byp[r['period']].append(r)
        vals, conf = {}, []
        for p, lst in byp.items():
            if any(r['record_id'] in held for r in lst):
                conf.append(p); continue
            vs = {num(r['value']) for r in lst}
            if len(vs) == 1: vals[p] = lst
            else:
                conf.append(p)
                conflicts.append({'series_key': key, 'frequency': f, 'period': p, 'values': [
                    {'value': num(r['value']), 'record_id': r['record_id'], 'file': r['_file'], 'source': r['source_name'], 'url': r['source_url'], 'page': r['source_page'], 'metric': r['metric']} for r in lst]})
        ps = sorted(set(vals) | set(conf))
        sp = span(f, ps[0], ps[-1])
        n = len(vals)
        cov = round(n / len(sp) * 100, 1) if sp else 0.0
        t = tier(f, n, cov)
        src, sidx = [], {}
        v_arr, s_arr = [], []
        for p in sp:
            lst = vals.get(p)
            if not lst: v_arr.append(None); s_arr.append(None); continue
            r = sorted(lst, key=lambda x: (x['published_at'] or '', x['record_id']))[-1]
            k = (r['source_name'], r['source_url'], r['source_page'])
            if k not in sidx: sidx[k] = len(src); src.append(list(k))
            v_arr.append(num(r['value'])); s_arr.append(sidx[k])
        notes = [x for x in dict.fromkeys(r['notes'] for r in rs) if x]
        st = sorted({r['data_status'] for r in rs})
        s = {'k': key, 'g': common(rs, 'material_group'), 'mt': common(rs, 'material_type'), 'spec': common(rs, 'product_specification'),
             'm': common(rs, 'metric'), 'f': f, 'u': common(rs, 'unit'), 'prov': common(rs, 'province'),
             'geo': sorted({r['geography_version'] for r in rs if r['geography_version'] not in NA}),
             'mine': common(rs, 'mine_name'), 'sup': common(rs, 'supplier_name'), 'tk': common(rs, 'company_ticker'),
             'del': common(rs, 'delivery_terms'), 'vat': common(rs, 'vat_status'), 'st': st,
             'ver': sorted({r['verification'] for r in rs}), 'tier': t, 'cov': cov, 'n': n, 'p0': sp[0], 'p1': sp[-1],
             'v': v_arr, 's': s_arr, 'src': src}
        if conf: s['conf'] = sorted(conf)
        if notes: s['note'] = ' | '.join(notes[:3])[:400]
        series.append(s)
        report.append({'series_key': key, 'frequency': f, 'metric': s['m'], 'unit': s['u'], 'company_ticker': s['tk'], 'province': s['prov'],
                       'first': sp[0], 'last': sp[-1], 'span_periods': len(sp), 'periods_with_value': n, 'coverage_pct': cov, 'tier': t,
                       'missing': [p for p in sp if p not in vals and p not in conf], 'conflicts': sorted(conf),
                       'files': sorted({r['_file'] for r in rs}), 'data_status': st})
    lo, lo_rep = [], []
    for (key, f), rs in sorted(loose.items()):
        ps = sorted({r['period'] for r in rs})
        reason = next((r['notes'] for r in rs if r['notes']), '')
        item = {'k': key, 'g': common(rs, 'material_group'), 'mt': common(rs, 'material_type'), 'spec': common(rs, 'product_specification'),
                'm': common(rs, 'metric'), 'f': f, 'u': common(rs, 'unit'), 'prov': common(rs, 'province'), 'tk': common(rs, 'company_ticker'),
                'n': len(ps), 'p0': ps[0], 'p1': ps[-1], 'src': common(rs, 'source_name'), 'why': reason[:300]}
        lo.append(item)
        lo_rep.append({**item, 'records': [{'period': r['period'], 'value': num(r['value']), 'record_id': r['record_id'], 'file': r['_file'], 'url': r['source_url'], 'page': r['source_page']} for r in sorted(rs, key=lambda x: x['period'])]})
    return series, report, conflicts, lo, lo_rep, review


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--check', action='store_true', help='chỉ kiểm schema/trùng/xung đột, không ghi file')
    a = ap.parse_args()
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    files, rows, rejected, stop = load()
    if stop:
        for s in stop: print('LỖI:', s)
        return 1
    series, report, conflicts, loose, loose_rep, review = build(rows)
    tiers = collections.Counter(s['tier'] for s in series)
    print(f'{len(files)} file, {len(rows)} dòng hợp lệ, {len(rejected)} dòng loại; {len(series)} chuỗi (A {tiers["A"]}, B {tiers["B"]}, C {tiers["C"]}), '
          f'{len(loose)} nhóm điểm rời, {len(conflicts)} kỳ xung đột')
    for r in rejected[:10]: print('  loại', r)
    for c in conflicts: print('  xung đột', c['series_key'], c['frequency'], c['period'], [v['value'] for v in c['values']])
    for c in review: print('  cần đối chiếu', c['company_ticker'], c['mine'], c['period'], [(v['metric'], v['value'], v['file']) for v in c['records']])
    if a.check: return 0
    # Gom tên + link nguồn thành bảng chung (srcs); mỗi chuỗi chỉ giữ [chỉ số, trang]. Frontend nở lại thành [tên, link, trang].
    srcs, gi = [], {}
    for s in series:
        out = []
        for nm, url, pg in s['src']:
            if (nm, url) not in gi: gi[(nm, url)] = len(srcs); srcs.append([nm, url])
            out.append([gi[(nm, url)], pg])
        s['src'] = out
    payload = {'schema': 2, 'files': [f.name for f in files], 'srcs': srcs, 'series': series, 'loose': loose,
               'counts': {'rows': len(rows), 'rejected': len(rejected), 'conflicts': len(conflicts), 'review': len(review), 'tiers': dict(tiers)}}
    body = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:16]
    old = json.loads(OUT_JSON.read_text(encoding='utf-8')) if OUT_JSON.exists() else {}
    if old.get('content_hash') == digest and OUT_JS.exists() and OUT_COV.exists():
        print(f'data/stone-sand.json: không đổi (hash {digest})'); return 0
    built = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    text = json.dumps({'built_at': built, 'content_hash': digest, **payload}, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(text + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.STONE_SAND = ' + text + ';\n', encoding='utf-8', newline='\n')
    cov = {'built_at': built, 'content_hash': digest, 'rules': __doc__.split('Luật:')[1].split('--check')[0].strip(),
           'files': [f.name for f in files], 'counts': payload['counts'], 'series': report, 'conflicts': conflicts,
           'rejected': rejected, 'cross_file_review': review, 'loose': loose_rep}
    OUT_COV.write_text(json.dumps(cov, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print(f'data/stone-sand.json: {len(text) // 1024} KB; hash {digest}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
