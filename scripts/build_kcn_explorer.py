#!/usr/bin/env python3
"""KCN Company Explorer (Bat-dong-san-KCN › Bức tranh ngành › 05 Doanh nghiệp & Quỹ đất).

  python scripts/build_kcn_explorer.py                  # kiểm + ghi data/kcn-explorer.js
  python scripts/build_kcn_explorer.py --check          # chỉ kiểm
  python scripts/build_kcn_explorer.py --merge-staging  # gộp data/kcn/explorer/staging/*.json vào các bảng rồi build

Đầu vào (data/kcn/explorer/, xem SCHEMA.md): companies, projects, project_ownership, project_landbank_snapshots,
project_legal_milestones, project_operating_metrics, company_segment_financials, data_sources (nhập tay / bán tự động);
company_financials, company_market_metrics (sinh bởi scripts/build_kcn_explorer_fin.py); data/valuation-daily/kcn.json (P/E, P/B ngày).
Đầu ra: data/kcn-explorer.js (window.KCN_EXPLORER) + data/kcn-explorer-qa.json (báo cáo kiểm).

Quy tắc: project_id duy nhất; mọi số có source_id trỏ tới data_sources; data_type ∈ actual/calculated/estimate/forecast;
số thiếu = null (không 0); tọa độ chỉ 'verified' khi có coord_source; tổng của một mã chỉ cộng dự án sở hữu trực tiếp/công ty con
(liên doanh, liên kết tách riêng); lấp đầy tính trên đất thương phẩm. Lỗi chặn (error) → không ghi file.
"""
import argparse, datetime as dt, json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data/kcn/explorer'
STAGING = DIR / 'staging'
OUT = ROOT / 'data/kcn-explorer.js'
QA_OUT = ROOT / 'data/kcn-explorer-qa.json'
VAL = ROOT / 'data/valuation-daily/kcn.json'

TABLES = ['companies', 'projects', 'project_ownership', 'project_landbank_snapshots', 'project_legal_milestones',
          'project_operating_metrics', 'company_segment_financials', 'company_custom_metrics', 'data_sources']
KEYS = {  # khóa trùng khi gộp staging
    'companies': ('ticker',), 'projects': ('project_id',), 'project_ownership': ('project_id', 'ticker', 'entity'),
    'project_landbank_snapshots': ('project_id', 'period', 'source_id', 'definition'),
    'project_legal_milestones': ('project_id', 'milestone', 'date', 'doc_no'),
    'project_operating_metrics': ('ticker', 'project_id', 'period', 'metric', 'basis'),
    'company_segment_financials': ('ticker', 'period', 'basis', 'segment'),
    'company_custom_metrics': ('ticker', 'period', 'metric'), 'data_sources': ('source_id',)}
UNIVERSE = ['KBC', 'IDC', 'VGC', 'BCM', 'SIP', 'SZC', 'NTC', 'LHG', 'GVR', 'PHR', 'DPR', 'D2D', 'TIP', 'SZL', 'SNZ', 'ITA', 'TID', 'SZG', 'HPI', 'IDV', 'DTD']
DTYPES = {'actual', 'calculated', 'estimate', 'forecast'}
CATS = {'existing', 'approved_dev', 'proposed', 'jv'}
STATUSES = {'full', 'leasing', 'construction', 'legal_pending', 'proposed'}
OWN_DIRECT = {'direct', 'subsidiary'}
OWN_JV = {'jv', 'associate'}
AREAS = ['gross_ha', 'commercial_ha', 'leased_ha', 'remaining_ha', 'clean_land_ha', 'backlog_ha']
VN_BOX = (8.0, 23.5, 102.0, 110.0)


def load(name):
    p = DIR / f'{name}.json'
    if not p.exists():
        return []
    j = json.loads(p.read_text(encoding='utf-8'))
    return j.get('rows', []) if isinstance(j, dict) else j


def save(name, rows):
    (DIR / f'{name}.json').write_text(json.dumps({'table': name, 'rows': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


def fin(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def score(r):
    return sum(1 for v in r.values() if v not in (None, '', [], {}))


def merge_staging():
    files = sorted(STAGING.glob('*.json'))
    if not files:
        print('Không có file staging.'); return
    al = json.loads((DIR / 'aliases.json').read_text(encoding='utf-8')).get('aliases', {}) if (DIR / 'aliases.json').exists() else {}
    def fix(t, r):
        if r.get('project_id') in al:
            if t == 'projects': return None
            r = {**r, 'project_id': al[r['project_id']]}
        return r
    for t in TABLES:
        cur = {tuple(str(r.get(k)) for k in KEYS[t]): r for r in (fix(t, x) for x in load(t)) if r}
        for f in files:
            j = json.loads(f.read_text(encoding='utf-8'))
            src = j.get(t) or (j.get('rows') if t == 'company_segment_financials' and 'rows' in j else None) or \
                (j.get('custom_metrics') if t == 'company_custom_metrics' else None) or []
            for r in src:
                r = fix(t, r)
                if r is None: continue
                k = tuple(str(r.get(x)) for x in KEYS[t])
                old = cur.get(k)
                if old is None:
                    cur[k] = r
                elif t == 'projects':  # cùng dự án từ hai nhóm: giữ bản có tọa độ xác minh, bổ sung trường còn trống
                    rk = {'verified': 2, 'unverified': 1}  # bản có tọa độ tốt hơn thắng (verified > unverified > missing)
                    a, b = (r, old) if rk.get(r.get('coord_status'), 0) > rk.get(old.get('coord_status'), 0) else (old, r)
                    cur[k] = {**{x: y for x, y in b.items() if y not in (None, '', [])}, **{x: y for x, y in a.items() if y not in (None, '', [])}}
                    for x in set(a) | set(b):
                        cur[k].setdefault(x, None)
                else:  # cùng khóa: bổ sung trường còn trống, số mới (khác null) ghi đè (ví dụ thêm interest_pct cho dòng sở hữu cũ)
                    cur[k] = {**old, **{x: y for x, y in r.items() if y not in (None, '', [])}}
        save(t, list(cur.values()))
        print(f'{t}: {len(cur)} dòng')


def pkey(p):
    """Thứ tự kỳ: 2026Q3 > 9M2026 > H1/2026 > FY2025 > 2025-12-31."""
    s = str(p or '')
    m = re.match(r'^(\d{4})Q([1-4])$', s)
    if m: return int(m[1]) * 10 + int(m[2]) * 2
    m = re.match(r'^(\d{4})-(\d{2})(?:-(\d{2}))?$', s)
    if m: return int(m[1]) * 10 + (int(m[2]) + 2) // 3 * 2
    m = re.match(r'^(?:9M|9T)/?(\d{4})$', s)
    if m: return int(m[1]) * 10 + 6
    m = re.match(r'^(?:H1|6M|6T)/?(\d{4})$', s)
    if m: return int(m[1]) * 10 + 4
    m = re.match(r'^(?:FY)?/?(\d{4})$', s)
    if m: return int(m[1]) * 10 + 8
    m = re.search(r'(20\d{2})', s)
    return int(m[1]) * 10 if m else 0


def build(check_only=False):
    T = {t: load(t) for t in TABLES}
    issues = []

    def err(code, msg, **k): issues.append({'level': 'error', 'code': code, 'msg': msg, **k})
    def warn(code, msg, **k): issues.append({'level': 'warn', 'code': code, 'msg': msg, **k})

    src = {s['source_id']: s for s in T['data_sources'] if s.get('source_id')}
    proj = {}
    for p in T['projects']:
        pid = p.get('project_id')
        if not pid: err('E_PID', 'dự án thiếu project_id', name=p.get('name')); continue
        if pid in proj: err('E_DUP_PID', 'trùng project_id', project_id=pid)
        proj[pid] = p
        if p.get('category') not in CATS: warn('W_CAT', f"category lạ: {p.get('category')}", project_id=pid)
        if p.get('status') not in STATUSES: warn('W_STATUS', f"status lạ: {p.get('status')}", project_id=pid)
        cs, la, lo = p.get('coord_status'), p.get('lat'), p.get('lon')
        if cs == 'verified':
            if not (fin(la) and fin(lo) and p.get('coord_source')):
                err('E_COORD', 'verified nhưng thiếu lat/lon hoặc coord_source', project_id=pid)
            elif not (VN_BOX[0] <= la <= VN_BOX[1] and VN_BOX[2] <= lo <= VN_BOX[3]):
                err('E_COORD_BOX', 'tọa độ ngoài Việt Nam', project_id=pid)
        elif cs == 'unverified':
            if fin(la) and not p.get('coord_note'): warn('W_COORD_NOTE', 'tọa độ chưa xác minh nhưng không ghi chú cách xác định', project_id=pid)
        else:
            p['coord_status'] = 'missing'
            if fin(la) or fin(lo): err('E_COORD_MISSING', 'coord_status missing nhưng có lat/lon', project_id=pid)
        if p.get('polygon') and not p.get('polygon_source'): err('E_POLY', 'polygon không có nguồn', project_id=pid)

    def need_src(r, table):
        sid = r.get('source_id')
        if not sid: err('E_SRC', f'{table}: thiếu source_id', row={k: r.get(k) for k in ('project_id', 'ticker', 'period', 'metric')}); return
        if sid not in src: err('E_SRC_REF', f'{table}: source_id {sid} không có trong data_sources')
        if r.get('data_type') and r['data_type'] not in DTYPES: err('E_DTYPE', f"{table}: data_type lạ {r['data_type']}", source_id=sid)

    for r in T['project_ownership']:
        if r.get('project_id') not in proj: err('E_OWN_REF', 'ownership trỏ tới dự án không có', project_id=r.get('project_id'))
        ip = r.get('interest_pct')
        if ip is not None and not (fin(ip) and 0 < ip <= 100): err('E_OWN_PCT', 'interest_pct ngoài (0,100]', project_id=r.get('project_id'), ticker=r.get('ticker'))
        if r.get('source_id'): need_src(r, 'project_ownership')
    # Đếm trùng: một dự án do hai mã cùng nắm trực tiếp/qua con mà không có quan hệ mẹ–con giữa hai mã
    parent = {c['ticker']: c.get('parent_ticker') for c in T['companies']}
    by_pid = {}
    for r in T['project_ownership']:
        if r.get('relation') in OWN_DIRECT: by_pid.setdefault(r['project_id'], set()).add(r['ticker'])
    for pid, ts in by_pid.items():
        ts = sorted(ts)
        for i, a in enumerate(ts):
            for b in ts[i + 1:]:
                if parent.get(a) != b and parent.get(b) != a:
                    warn('W_DOUBLE', f'{pid} được {a} và {b} cùng ghi là sở hữu trực tiếp/công ty con (không có quan hệ mẹ–con trong companies)', project_id=pid)

    for r in T['project_landbank_snapshots']:
        pid = r.get('project_id')
        if pid not in proj: err('E_SNAP_REF', 'snapshot trỏ tới dự án không có', project_id=pid); continue
        need_src(r, 'project_landbank_snapshots')
        for k in AREAS:
            v = r.get(k)
            if v is not None and (not fin(v) or v < 0): err('E_AREA', f'{k} âm hoặc không phải số', project_id=pid, period=r.get('period'))
        if r.get('occupancy') is not None and not (fin(r['occupancy']) and 0 <= r['occupancy'] <= 1.0001):
            err('E_OCC', 'occupancy phải là tỷ lệ 0–1', project_id=pid, period=r.get('period'))
        c, l, rem = r.get('commercial_ha'), r.get('leased_ha'), r.get('remaining_ha')
        if fin(c) and fin(l) and l > c * 1.02: err('E_LEASED_GT', f'đã thuê {l} > thương phẩm {c}', project_id=pid, period=r.get('period'))
        if fin(c) and fin(l) and fin(rem) and c > 0:
            gap = abs(c - l - rem) / c
            r['_recon'] = round(gap, 4)
            if gap > 0.02: warn('W_RECON', f'thương phẩm {c} ≠ đã thuê {l} + còn lại {rem} (lệch {gap:.1%}); có thể khác định nghĩa', project_id=pid, period=r.get('period'))
        if fin(c) and fin(l) and fin(r.get('occupancy')) and c > 0 and abs(l / c - r['occupancy']) > 0.03:
            warn('W_OCC', f"lấp đầy công bố {r['occupancy']:.1%} ≠ đã thuê/thương phẩm {l / c:.1%}", project_id=pid, period=r.get('period'))
        if fin(c) and proj[pid].get('category') == 'proposed':
            warn('W_PROPOSED_COMM', 'dự án đề xuất có đất thương phẩm — kiểm lại (đất cao su chưa chuyển đổi không tính thương phẩm)', project_id=pid)
        if r.get('data_type') == 'actual' and not r.get('quote'):
            warn('W_QUOTE', 'số actual chưa có đoạn trích nguyên văn', project_id=pid, period=r.get('period'))

    for r in T['project_legal_milestones']:
        if r.get('project_id') not in proj: err('E_MILE_REF', 'mốc pháp lý trỏ tới dự án không có', project_id=r.get('project_id'))
        if r.get('source_id'): need_src(r, 'project_legal_milestones')
    for r in T['project_operating_metrics']:
        need_src(r, 'project_operating_metrics')
        if r.get('value') is not None and not fin(r['value']): err('E_OPS', 'giá trị không phải số', ticker=r.get('ticker'), metric=r.get('metric'))
        if r.get('data_type') == 'forecast' and re.match(r'^\d{4}Q[1-4]$', str(r.get('period'))):
            err('E_OPS_FC_Q', 'dự phóng gắn kỳ quý (không chia dự phóng năm cho quý)', ticker=r.get('ticker'), metric=r.get('metric'), period=r.get('period'))
    for t in ('company_segment_financials', 'company_custom_metrics'):
        for r in T[t]:
            need_src(r, t)

    # ---- tổng hợp theo dự án / mã ----
    snaps = {}
    for r in T['project_landbank_snapshots']:
        snaps.setdefault(r['project_id'], []).append({k: v for k, v in r.items()})
    for v in snaps.values():
        v.sort(key=lambda r: (pkey(r.get('period')), score(r)), reverse=True)
    miles = {}
    for r in T['project_legal_milestones']:
        miles.setdefault(r.get('project_id'), []).append(r)
    owners = {}
    for r in T['project_ownership']:
        owners.setdefault(r.get('project_id'), []).append(r)

    # Bản tổng hợp mới nhất: mỗi chỉ tiêu lấy từ snapshot mới nhất có số đó (ưu tiên actual), ghi kỳ từng chỉ tiêu ở _periods.
    # Các số đối chiếu cùng kỳ (thương phẩm = đã thuê + còn lại) vẫn kiểm trên từng snapshot gốc ở trên.
    LATEST_KEYS = AREAS + ['occupancy', 'rent_usd_m2_term', 'rent_note', 'lease_basis']
    def latest(ss):
        if not ss: return None
        out, per = {}, {}
        for k in LATEST_KEYS:
            for r in sorted(ss, key=lambda r: (pkey(r.get('period')), r.get('data_type') == 'actual'), reverse=True):
                if r.get(k) not in (None, '') and not (r.get('data_type') == 'forecast' and k != 'gross_ha'):  # dự phóng không thay số thực tế
                    out[k] = r[k]; per[k] = r.get('period')
                    if k == 'leased_ha' or k == 'commercial_ha': out.setdefault('_src_' + k, r.get('source_id'))
                    break
        head = ss[0]
        return {**{k: None for k in LATEST_KEYS}, **out, 'period': head.get('period'), 'source_id': head.get('source_id'), 'data_type': head.get('data_type'),
                'definition': head.get('definition'), '_periods': per}
    projects_out = []
    for pid, p in proj.items():
        ss = snaps.get(pid, [])
        projects_out.append({**p, 'owners': owners.get(pid, []), 'snaps': ss, 'latest': latest(ss), 'miles': sorted(miles.get(pid, []), key=lambda m: str(m.get('date') or ''))})

    comps = {c['ticker']: c for c in T['companies'] if c.get('ticker')}
    for t in UNIVERSE:
        comps.setdefault(t, {'ticker': t, 'name': t, 'note': 'Chưa có hồ sơ doanh nghiệp trong cơ sở dữ liệu.'})
    summary = {}
    for t in comps:
        mine = [(p, o) for p in projects_out for o in p['owners'] if o.get('ticker') == t]
        direct = [(p, o) for p, o in mine if o.get('relation') in OWN_DIRECT]
        jv = [(p, o) for p, o in mine if o.get('relation') in OWN_JV]
        def tot(rows, k, adj=False):
            vals = []
            for p, o in rows:
                s = p['latest']
                v = s.get(k) if s else None
                if fin(v):
                    w = (o.get('interest_pct') / 100) if adj and fin(o.get('interest_pct')) else (None if adj else 1)
                    if w is not None: vals.append(v * w)
            return (round(sum(vals), 2) if vals else None), len(vals)
        s = {'n_projects': len({p['project_id'] for p, _ in mine}), 'n_direct': len(direct), 'n_jv': len(jv),
             'by_category': {c: len([1 for p, o in direct if p.get('category') == c]) for c in sorted(CATS)}}
        for k in AREAS:
            s[k], s[k + '_n'] = tot(direct, k)
            s[k + '_adj'], _ = tot(direct, k, adj=True)
            s[k + '_jv'], _ = tot(jv, k)
        # Lấp đầy tổng: chỉ trên các dự án có cả thương phẩm và đã thuê cùng snapshot
        pairs = [(p['latest']['commercial_ha'], p['latest']['leased_ha']) for p, _ in direct if p['latest'] and fin(p['latest'].get('commercial_ha')) and fin(p['latest'].get('leased_ha'))]
        s['occupancy_calc'] = round(sum(b for _, b in pairs) / sum(a for a, _ in pairs), 4) if pairs and sum(a for a, _ in pairs) > 0 else None
        s['occupancy_calc_n'] = len(pairs)
        periods = [p['snaps'][0].get('period') for p, _ in mine if p['snaps']]
        s['periods'] = sorted(set(map(str, periods)), key=pkey)
        s['has_landbank'] = bool(mine)
        summary[t] = s

    # ---- tài chính + thị trường (bảng sinh tự động) ----
    fin_tab = json.loads((DIR / 'company_financials.json').read_text(encoding='utf-8')) if (DIR / 'company_financials.json').exists() else None
    mkt_tab = json.loads((DIR / 'company_market_metrics.json').read_text(encoding='utf-8')) if (DIR / 'company_market_metrics.json').exists() else None
    if not fin_tab: warn('W_FIN', 'chưa có company_financials.json (chạy scripts/fetch_kcn_explorer_fin.py + build_kcn_explorer_fin.py)')
    val = None
    if VAL.exists():
        v = json.loads(VAL.read_text(encoding='utf-8'))
        dates = v.get('dates', [])
        # nén về ngày cuối tháng để file nhỏ
        idx = [i for i, d in enumerate(dates) if i == len(dates) - 1 or dates[i + 1][:7] != d[:7]]
        val = {'source': v.get('source'), 'captured': v.get('captured'), 'dates': [dates[i] for i in idx], 'tickers': {}}
        for t, s in (v.get('tickers') or {}).items():
            if t not in comps: continue
            val['tickers'][t] = {k: [s[k][i] if i < len(s[k]) else None for i in idx] for k in s if isinstance(s.get(k), list)}

    errors = [i for i in issues if i['level'] == 'error']
    payload = {'schema': 'kcn-explorer/1', 'built': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
               'universe': UNIVERSE, 'companies': list(comps.values()), 'projects': projects_out, 'summary': summary,
               'ops': T['project_operating_metrics'], 'segments': T['company_segment_financials'], 'custom': T['company_custom_metrics'],
               'fin': fin_tab, 'market': mkt_tab, 'valuation': val, 'sources': src,
               'qa': {'errors': len(errors), 'warnings': len(issues) - len(errors), 'items': issues[:400]}}
    QA_OUT.write_text(json.dumps({'built': payload['built'], 'issues': issues}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print(f"{len(proj)} dự án · {len(T['project_landbank_snapshots'])} snapshot · {len(T['project_operating_metrics'])} số vận hành · "
          f"{sum(1 for p in proj.values() if p.get('coord_status') == 'verified')} tọa độ xác minh · {len(errors)} lỗi · {len(issues) - len(errors)} cảnh báo")
    for i in errors[:30]:
        print('  LỖI', i['code'], i['msg'], {k: v for k, v in i.items() if k not in ('level', 'code', 'msg')})
    if errors:
        print('Không ghi file vì còn lỗi.'); return 1
    if check_only:
        return 0
    OUT.write_text('/* Dựng bởi scripts/build_kcn_explorer.py từ data/kcn/explorer/ — không sửa tay. */\nwindow.KCN_EXPLORER=' +
                   json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), f'{OUT.stat().st_size / 1024:.0f} KB')
    return 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--merge-staging', action='store_true')
    a = ap.parse_args()
    if a.merge_staging:
        merge_staging()
    sys.exit(build(a.check))
