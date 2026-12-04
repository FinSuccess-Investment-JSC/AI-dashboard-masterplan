#!/usr/bin/env python3
"""Pharmaceutical Tender Monitor: dựng dữ liệu tổng hợp từ kho dòng trúng thầu của Cục Quản lý Dược.

Đọc  data/raw/public/dav-tenders/awards-*.jsonl.gz  (scripts/fetch_dav_tenders.py) hoặc --from-cache DIR (cache trang API)
      data/pharma/tender/company_mapping.json
Ghi   data/pharma-tender.js            window.PHARMA_TENDER  (tổng hợp gọn, nạp cùng trang)
      data/pharma/tender/price-index.json   chỉ mục tìm giá (nạp lười)
      data/pharma/tender/price-<x>.json     chuỗi giá theo hoạt chất, chia theo chữ cái đầu (nạp lười)
      data/pharma/tender/coverage.json      báo cáo độ bao phủ theo tháng + kiểm dữ liệu
Giá trị: triệu đồng (thanhTien như công bố; nguồn không nêu có hay không VAT). Ngày = ngày quyết định trúng thầu.
"""
import argparse, gzip, json, re, sys, unicodedata, statistics, datetime as dt
from collections import defaultdict, Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_dav_tenders as F

OUT_DIR = ROOT / 'data/pharma/tender'
GROUPS = F.GROUPS
TICKERS = ['IMP', 'DBD', 'DHG', 'DMC', 'TRA', 'DP3', 'DVN']
N_EXTRA = 8            # số doanh nghiệp chưa niêm yết mở rộng theo dữ liệu (mỗi vai)
PRICE_MIN_OBS = 12     # chỉ số giá: tối thiểu số quan sát cho một mặt hàng kỹ thuật


PRIMARY = re.compile(r'^(Tyt|Pkđkkv|Pkdkkv|Điểm Y Tế|Trạm Y Tế|Phòng Khám|Pk )', re.I)


def nfc(s):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(s or ''))).strip()


def fold(s):
    s = unicodedata.normalize('NFD', nfc(s).lower().replace('đ', 'd'))
    return ''.join(c for c in s if not unicodedata.combining(c))


def canon_company(name):
    u = nfc(name).upper().replace('.', '').replace(',', ' ').replace('-', ' ')
    u = re.sub(r'\s+', ' ', u).strip()
    u = re.sub(r'^(CHI NHÁNH|CN) ', '', u)
    u = re.sub(r'^(CÔNG TY|CTY) ?(CỔ PHẦN|CP|TNHH MỘT THÀNH VIÊN|TNHH MTV|TNHH)? ?', '', u)
    u = re.sub(r'^(DƯỢC PHẨM|DƯỢC|DP) ', lambda m: 'DƯỢC PHẨM ' if m.group(1) in ('DƯỢC PHẨM', 'DP') else 'DƯỢC ', u)
    return u or nfc(name).upper()


def load_rows(cache):
    if cache:
        rows, totals = {}, {}
        for f in Path(cache).glob('*.json.gz'):
            try:
                res = json.loads(gzip.decompress(f.read_bytes()))
            except Exception:
                continue
            for it in res['items']:
                rows[it['id']] = F.compact(it)
            if res['items'] and res['totalCount'] > 0 and all(x['tenGoiThuoc'] == res['items'][0]['tenGoiThuoc'] for x in res['items']):
                totals[res['items'][0]['tenGoiThuoc']] = res['totalCount']
        return rows, totals
    st = json.loads(F.STATE.read_text(encoding='utf-8')) if F.STATE.exists() else {}
    return F.load_store(), st.get('api_total_by_group') or {}


def is_vn(s):
    return fold(s) in ('viet nam', 'vietnam', 'vn', 'viet nam (vn)')


def month_end_ok(d):
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--from-cache', default='')
    ap.add_argument('--no-price', action='store_true')
    a = ap.parse_args()
    mapping = json.loads((OUT_DIR / 'company_mapping.json').read_text(encoding='utf-8'))
    pats = {k: re.compile('|'.join(v['patterns'])) for k, v in mapping['entities'].items()}

    def ticker_of(name):
        u = nfc(name).upper()
        for k in TICKERS:
            if pats[k].search(u):
                return k
        return None

    raw, totals = load_rows(a.from_cache)
    if not raw:
        sys.exit('không có dữ liệu')
    # ---------- làm sạch ----------
    stats = Counter()
    anomalies = []
    seen_fp, rows = {}, []
    for rid in sorted(raw):
        r = raw[rid]
        stats['raw'] += 1
        if r.get('del'):
            stats['deleted'] += 1; continue
        if not r.get('d') or r.get('g') not in GROUPS:
            stats['no_date_or_group'] += 1; continue
        tt, sl, dg = r.get('tt'), r.get('sl'), r.get('dg')
        if not isinstance(tt, (int, float)) or tt < 0:
            stats['bad_value'] += 1; continue
        if tt == 0:
            stats['zero_value_line'] += 1; continue   # dòng số lượng 0 / thành tiền 0: không tính giá trị, số dòng, mặt hàng
        # Cơ sở tuyến cơ sở (trạm y tế, phòng khám khu vực, điểm y tế) có dòng ≥ 5 tỷ: số lượng nhập nhầm (vd 100 triệu viên, 6 triệu lọ insulin)
        if PRIMARY.match(nfc(r.get('bv'))) and tt >= 5e9:
            stats['anomaly_primary_care_line'] += 1; anomalies.append({k: r.get(k) for k in ('id', 'qd', 'd', 'ten', 'bv', 'nt', 'sl', 'dg', 'tt')}); continue
        fp = (r.get('qd'), r.get('bv'), r.get('sdk'), r.get('ten'), r.get('nsx'), r.get('nt'), r.get('g'), r.get('qc'), r.get('dvt'), sl, dg, tt, r.get('hl'))
        if fp in seen_fp:
            stats['duplicate_line'] += 1; continue
        seen_fp[fp] = rid
        if isinstance(sl, (int, float)) and isinstance(dg, (int, float)) and abs(sl * dg - tt) > max(1000, 0.01 * tt):
            stats['amount_mismatch'] += 1
        if not (isinstance(sl, (int, float)) and sl > 0):
            stats['zero_quantity'] += 1
        rows.append(r)
    stats['kept'] = len(rows)

    # nhóm nào chưa tải đủ (đang backfill) thì cắt mọi nhóm về mốc ngày chung để cơ cấu nhóm không méo
    have = Counter(r.get('g') for r in raw.values())
    short = [g for g in GROUPS if totals.get(g) and have[g] < totals[g] * 0.995 and g in have]
    cutoff = None
    if short:
        oldest = {g: min(r['d'] for r in rows if r.get('g') == g) for g in short}
        cutoff = max(oldest.values())
        cutoff = (cutoff[:7] + '-01') if cutoff[8:10] == '01' else (dt.date(int(cutoff[:4]) + (cutoff[5:7] == '12'), int(cutoff[5:7]) % 12 + 1, 1)).isoformat()
        rows = [r for r in rows if r['d'] >= cutoff]
        stats['partial_cutoff_' + cutoff] = len(rows)
    # ---------- chọn doanh nghiệp mở rộng theo dữ liệu ----------
    names = {'mfr': Counter(), 'bid': Counter()}
    disp = {'mfr': defaultdict(Counter), 'bid': defaultdict(Counter)}
    for r in rows:
        for mode, fld in (('mfr', 'nsx'), ('bid', 'nt')):
            nm = r.get(fld)
            if not nm or ticker_of(nm):
                continue
            c = canon_company(nm)
            names[mode][c] += r['tt']; disp[mode][c][nfc(nm)] += 1
    extras = {m: [k for k, _ in names[m].most_common(N_EXTRA)] for m in names}
    ent_label = {}
    for m in extras:
        for k in extras[m]:
            ent_label[(m, k)] = disp[m][k].most_common(1)[0][0]

    def ent_of(mode, name):
        if not name:
            return None
        t = ticker_of(name)
        if t:
            return t
        c = canon_company(name)
        return 'X:' + c if c in extras[mode] else 'KHAC'

    # ---------- gộp ----------
    mths = sorted({r['d'][:7] for r in rows})
    def per_of(d):
        y, m = int(d[:4]), int(d[5:7])
        return [d[:7], f'{y}Q{(m - 1) // 3 + 1}', str(y)]
    tot = defaultdict(lambda: [0.0, 0, 0.0])      # (m,g) -> [giá trị, dòng, giá trị nội]
    ent = {'mfr': defaultdict(lambda: [0.0, 0, 0.0]), 'bid': defaultdict(lambda: [0.0, 0, 0.0])}  # (key,m,g)
    uniq = defaultdict(lambda: {'dec': set(), 'buy': set(), 'prod': set(), 'lines': 0, 'val': 0.0})
    tops = {m: defaultdict(lambda: {'hc': Counter(), 'prod': Counter(), 'buy': Counter()}) for m in ('mfr', 'bid')}
    buyers = defaultdict(lambda: [0.0, 0, 0.0])    # (period, buyer) -> [v, n, vn]
    hcg = defaultdict(Counter)                      # (period, nhóm) -> hoạt chất
    for r in rows:
        vn = is_vn(r.get('nuoc'))
        v = r['tt']; g = r['g']; d = r['d']
        pk = (r.get('sdk') or nfc(r.get('ten')).lower(), nfc(r.get('ten')).lower())
        for p in per_of(d) + ['all']:
            u = uniq[p]; u['dec'].add(r.get('qd')); u['buy'].add(r.get('bv')); u['prod'].add(pk); u['lines'] += 1; u['val'] += v
            b = buyers[(p, r.get('bv'))]; b[0] += v; b[1] += 1; b[2] += v if vn else 0
            hcg[(p, g)][nfc(r.get('hc')) or '—'] += v
        t = tot[(d[:7], g)]; t[0] += v; t[1] += 1; t[2] += v if vn else 0
        for mode, fld in (('mfr', 'nsx'), ('bid', 'nt')):
            e = ent_of(mode, r.get(fld))
            if e is None:
                continue
            c = ent[mode][(e, d[:7], g)]; c[0] += v; c[1] += 1; c[2] += v if vn else 0
            for p in per_of(d) + ['all']:
                for ek in (e, 'ALL'):
                    tp = tops[mode][(ek, p)]
                    tp['hc'][nfc(r.get('hc')) or '—'] += v
                    tp['prod'][nfc(r.get('ten'))] += v
                    tp['buy'][nfc(r.get('bv'))] += v

    R = lambda x: int(round(x / 1e6))
    # ---------- báo cáo độ bao phủ ----------
    cov = []
    by_m = defaultdict(lambda: {'rows': 0, 'val': 0.0, 'dec': set(), 'buy': set(), 'pk': set(), 'dmax': ''})
    for r in rows:
        c = by_m[r['d'][:7]]; c['rows'] += 1; c['val'] += r['tt']; c['dec'].add(r.get('qd')); c['buy'].add(r.get('bv'))
        c['pk'].add((r.get('qd'), r['g'])); c['dmax'] = max(c['dmax'], r['d'])
    for m in sorted(by_m):
        c = by_m[m]
        cov.append({'month': m, 'decisions': len(c['dec']), 'bid_packages_qd_group': len(c['pk']), 'lines': c['rows'],
                    'buyers': len(c['buy']), 'value_million_vnd': R(c['val']), 'latest_decision_date': c['dmax']})
    dmin, dmax = min(r['d'] for r in rows), max(r['d'] for r in rows)
    state = json.loads(F.STATE.read_text(encoding='utf-8')) if F.STATE.exists() else {}
    coverage = {'built': dt.datetime.now().astimezone().isoformat(timespec='seconds'), 'source_state': state,
                'decision_date_min': dmin, 'decision_date_max': dmax, 'cleaning': dict(stats), 'excluded_anomalies': anomalies, 'by_month': cov,
                'notes': ['Số gói thầu = số cặp (số quyết định, nhóm); nguồn không có mã gói/mã phần/lô.',
                          'Nguồn không có: ngày công bố, thời hạn hợp đồng, trạng thái hủy/điều chỉnh, VAT, mã hợp đồng.']}
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / 'coverage.json').write_text(json.dumps(coverage, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='')

    # ---------- bố cục dữ liệu trang ----------
    def cube(src, key):
        o = {}
        for (k, m, g), c in src.items():
            if k != key:
                continue
            o.setdefault(m, {})[g] = [R(c[0]), c[1], R(c[2])]
        return o
    total = defaultdict(dict)
    for (m, g), c in tot.items():
        total[m][g] = [R(c[0]), c[1], R(c[2])]
    entities = {}
    for mode in ('mfr', 'bid'):
        keys = TICKERS + ['X:' + k for k in extras[mode]] + ['KHAC']
        entities[mode] = {}
        for k in keys:
            ck = cube(ent[mode], k)
            if ck:
                entities[mode][k] = ck
    def top(mode, ek, p, dim, n=None):
        n = n or (20 if ek == 'ALL' else 10)
        c = tops[mode].get((ek, p))
        return [[k, R(v)] for k, v in c[dim].most_common(n)] if c else []
    periods = sorted({p for p in uniq if p != 'all'}) + ['all']
    topout = {}
    for mode in ('mfr', 'bid'):
        topout[mode] = {}
        for ek in list(entities[mode]) + ['ALL']:
            per = {}
            for p in periods:
                if (ek, p) not in tops[mode]:
                    continue
                c = tops[mode][(ek, p)]
                per[p] = {'hc': top(mode, ek, p, 'hc'), 'prod': top(mode, ek, p, 'prod'), 'buy': top(mode, ek, p, 'buy'), 'nbuy': len(c['buy'])}
            topout[mode][ek] = per
    labels = {'mfr': {}, 'bid': {}}
    for (m, k), v in ent_label.items():
        labels[m]['X:' + k] = v
    uq = {p: {'dec': len(u['dec']), 'buy': len(u['buy']), 'prod': len(u['prod']), 'lines': u['lines'], 'val': R(u['val'])} for p, u in uniq.items()}
    topbuy = {}
    for p in periods:
        bs = sorted(((v, b) for (pp, b), v in buyers.items() if pp == p), key=lambda x: -x[0][0])[:25]
        topbuy[p] = [[nfc(b), R(v[0]), v[1], R(v[2])] for v, b in bs]
    hcgo = {p: {g: [[k, R(v)] for k, v in hcg[(p, g)].most_common(20)] for g in GROUPS if (p, g) in hcg} for p in periods}
    # tháng cuối chưa đủ ngày thì đánh dấu dở dang (không dùng cho chuỗi so sánh)
    last = max(r['d'] for r in rows); ly, lm = int(last[:4]), int(last[5:7])
    eom = (dt.date(ly + (lm == 12), lm % 12 + 1, 1) - dt.timedelta(days=1)).isoformat()
    partial_months = [last[:7]] if last < (dt.date.fromisoformat(eom) - dt.timedelta(days=2)).isoformat() else []
    if not cutoff and dmin[8:10] > '05':
        partial_months.insert(0, dmin[:7])         # tháng đầu dữ liệu bắt đầu giữa tháng
    data = {'partial_months': partial_months, 'hcg': hcgo, 'unit': 'triệu đồng', 'groups': GROUPS, 'months': mths, 'decision_date_min': dmin, 'decision_date_max': dmax,
            'tickers': {k: mapping['entities'][k]['name'] for k in TICKERS}, 'labels': labels,
            'total': total, 'uniq': uq, 'entities': entities, 'tops': topout, 'buyers': topbuy,
            'rows': len(rows), 'source_checked': state.get('checked'), 'source_status': state.get('status'),
            'mapping_note': mapping['note']}
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'data/pharma-tender.js').write_text('window.PHARMA_TENDER = ' + text.replace('<', '\\u003c') + ';\n', encoding='utf-8', newline='')
    print('pharma-tender.js', round(len(text) / 1e6, 2), 'MB', dict(stats))

    # ---------- file tổng hợp cũ (tab Tổng quan, Chính sách còn đọc PHARMA_EXTRA.dav_tenders) ----------
    OLD = ['DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN']
    fm = {m for m in mths if m not in partial_months}
    def qkey(d):
        return f'{d[:4]}-Q{(int(d[5:7]) - 1) // 3 + 1}'
    qfull = {q for q in {qkey(m + '-01') for m in fm} if all(((q[:4] + '-' + str((int(q[-1]) - 1) * 3 + i).zfill(2)) in fm) for i in (1, 2, 3))}
    cell = lambda: {'value': 0, 'n': 0}
    lq, lgo, lbt, lnames, lbid = defaultdict(cell), defaultdict(lambda: defaultdict(lambda: {'vn': cell(), 'foreign': cell()})), defaultdict(lambda: defaultdict(lambda: defaultdict(cell))), defaultdict(Counter), defaultdict(cell)
    for r in rows:
        q = qkey(r['d'])
        if q not in qfull:
            continue
        vn = is_vn(r.get('nuoc')); g = r['g']; v = r['tt']
        lq[q]['value'] += v; lq[q]['n'] += 1
        c = lgo[q][g]['vn' if vn else 'foreign']; c['value'] += v; c['n'] += 1
        nm = nfc(r.get('nt')); b = lbid[nm.upper()]; b['value'] += v; b['n'] += 1
        t = ticker_of(nm)
        if t in OLD:
            c = lbt[t][q][g]; c['value'] += v; c['n'] += 1; lnames[t][nm] += 1
    rd = lambda c: {'value': round(c['value']), 'n': c['n']}
    legacy = {'source': 'Cục Quản lý Dược · công bố kết quả trúng thầu thuốc', 'url': F.PAGE, 'api': F.API,
              'checked': state.get('checked'), 'unit': 'VND (thanhTien)', 'groups': GROUPS,
              'tickers': {k: mapping['entities'][k]['patterns'] for k in OLD},
              'coverage': {'from': dmin, 'to': dmax, 'fetched': stats['raw'], 'total_count': sum(totals.values()) or stats['raw'],
                           'complete': not short, 'note': 'Chỉ quý đủ tháng; dòng thành tiền 0 bỏ; xem data/pharma/tender/coverage.json'},
              'quarters': {q: rd(c) for q, c in sorted(lq.items())},
              'by_group_origin': {q: {g: {o: rd(c) for o, c in og.items()} for g, og in sorted(gs.items())} for q, gs in sorted(lgo.items())},
              'by_ticker': {t: {q: {g: rd(c) for g, c in sorted(gs.items())} for q, gs in sorted(qs.items())} for t, qs in sorted(lbt.items())},
              'ticker_names': {t: dict(n.most_common()) for t, n in sorted(lnames.items())},
              'top_bidders': [{'name': k, **rd(c)} for k, c in sorted(lbid.items(), key=lambda x: -x[1]['value'])[:40]]}
    (ROOT / 'data/raw/public/dav-tenders.json').write_text(json.dumps(legacy, ensure_ascii=False, indent=1) + chr(10), encoding='utf-8', newline='')

    # ---------- chỉ số giá (cùng hoạt chất, hàm lượng, dạng bào chế, ĐVT) ----------
    if a.no_price:
        return
    def q_of(d):
        return f'{d[:4]}Q{(int(d[5:7]) - 1) // 3 + 1}'
    groups = defaultdict(list)
    for r in rows:
        sl, dg = r.get('sl'), r.get('dg')
        if not (isinstance(sl, (int, float)) and sl > 0 and isinstance(dg, (int, float)) and dg > 0 and r.get('hc') and r.get('dvt')):
            continue
        k = (fold(r['hc']), fold(r.get('hl')), fold(r.get('dbc')), fold(r['dvt']))
        groups[k].append(r)
    def quant(xs, q):
        xs = sorted(xs); i = (len(xs) - 1) * q; lo = int(i); hi = min(lo + 1, len(xs) - 1)
        return xs[lo] + (xs[hi] - xs[lo]) * (i - lo)
    def stat(rs):
        ps = [r['dg'] for r in rs]; sl = sum(r['sl'] for r in rs)
        return [len(rs), round(sum(r['dg'] * r['sl'] for r in rs) / sl), round(min(ps)), round(quant(ps, .25)), round(quant(ps, .5)), round(quant(ps, .75)), round(max(ps))]
    shards = defaultdict(list); index = []
    for k, rs in sorted(groups.items()):
        if len(rs) < PRICE_MIN_OBS:
            continue
        r0 = Counter((nfc(r['hc']), nfc(r.get('hl')), nfc(r.get('dbc')), nfc(r['dvt'])) for r in rs).most_common(1)[0][0]
        sh = (fold(r0[0])[:1] or '_')
        sh = sh if sh.isalpha() else '_'
        byq = defaultdict(list); bym = defaultdict(lambda: defaultdict(list))
        for r in rs:
            byq[q_of(r['d'])].append(r)
            bym[ent_of('mfr', r.get('nsx')) if ticker_of(r.get('nsx') or '') else canon_company(r.get('nsx') or '—')][q_of(r['d'])].append(r)
        mf = sorted(bym.items(), key=lambda kv: -sum(len(x) for x in kv[1].values()))[:5]
        qs = sorted(byq)
        rec = {'hc': r0[0], 'hl': r0[1], 'dbc': r0[2], 'dvt': r0[3], 'n': len(rs), 'q': {q: stat(byq[q]) for q in qs},
               'mf': [{'n': disp_name, 'q': {q: [len(x), round(sum(i['dg'] * i['sl'] for i in x) / sum(i['sl'] for i in x))] for q, x in sorted(m.items())}} for disp_name, m in mf],
               'names': [n for n, _ in Counter(nfc(r.get('ten')) for r in rs).most_common(3)],
               'qty': round(sum(r['sl'] for r in rs))}
        shards[sh].append(rec)
        index.append([sh, len(shards[sh]) - 1, r0[0], r0[1][:80], r0[2], r0[3], len(rs), rec['names'][0]])
    for f in OUT_DIR.glob('price-*.json'):
        f.unlink()
    size = 0
    for sh, recs in shards.items():
        t = json.dumps(recs, ensure_ascii=False, separators=(',', ':'))
        (OUT_DIR / f'price-{sh}.json').write_text(t, encoding='utf-8', newline=''); size += len(t)
    t = json.dumps(index, ensure_ascii=False, separators=(',', ':'))
    (OUT_DIR / 'price-index.json').write_text(t, encoding='utf-8', newline='')
    print('price shards', len(shards), 'keys', len(index), round(size / 1e6, 2), 'MB; index', round(len(t) / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
