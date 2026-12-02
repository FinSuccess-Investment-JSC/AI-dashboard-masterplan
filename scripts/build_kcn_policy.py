#!/usr/bin/env python3
"""Chính sách ngành KCN (Bat-dong-san-KCN › Bức tranh ngành › 06 Chính sách), 03/12/2026.

  PYTHONUTF8=1 python scripts/build_kcn_policy.py            # dựng data/kcn-policy.js
  PYTHONUTF8=1 python scripts/build_kcn_policy.py --check    # chỉ kiểm

Đầu vào: data/kcn/policy.json (văn bản, 3 nhóm, 7 module, thuế Mỹ, ưu đãi TNDN, mốc hiệu lực, quyết định chủ trương)
         data/kcn-market.json (lấp đầy theo tỉnh/vùng), data/kcn-financials.json (doanh thu chưa thực hiện),
         data/kcn/company-policy.json (cách ghi nhận tiền thuê đất), data/kcn/project-status.json (khóa dự án).
Đầu ra:  data/kcn-policy.js (window.KCN_POLICY): mỗi module có sẵn nhận định (số tính từ dữ liệu) và đặc tả chart.
Thêm văn bản/số mới: sửa JSON rồi chạy lại.
"""
import datetime as dt
import json
import re
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/kcn/policy.json'
OUT = ROOT / 'data/kcn-policy.js'
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
BLOCK = re.compile(r'^kcn-cs-\d{2}$')
DIRS = {'up', 'down', 'flat'}
KINDS = {'direct', 'indirect', 'potential'}
CHANNELS = {'Doanh thu', 'Chi phí', 'Biên lợi nhuận', 'Vốn đầu tư', 'Dòng tiền', 'Diện tích cho thuê', 'Giá thuê'}
BADGE = {'draft': 'Dự thảo', 'upcoming': 'Sắp hiệu lực'}
BANNED = ['nội bộ', 'model fisc', 'đối chiếu', 'cần xác minh', 'thiếu dữ liệu', 'chưa xác minh']
TICKERS = {'KBC', 'IDC', 'BCM', 'SZC', 'SIP', 'VGC', 'LHG', 'NTC', 'D2D', 'TIP'}
CHARTS = {'approval', 'occupancy', 'tariffs', 'tariff_steps', 'gmt', 'cit', 'unearned', 'timeline'}
METHOD = {'one_off': 'Ghi nhận một lần', 'straight_line': 'Phân bổ đều', 'mixed': 'Hỗn hợp'}


def J(p):
    return json.loads((ROOT / p).read_text(encoding='utf-8'))


def vn(x, d=1):
    """Số kiểu Việt: 12,5 · 1.234 ; bỏ số 0 thừa."""
    s = f'{x:,.{d}f}'
    if d and '.' in s:
        s = s.rstrip('0').rstrip('.')
    return s.replace(',', '#').replace('.', ',').replace('#', '.')


def months(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days / 30.4375


def q_label(p):
    return f'Q{p[-1]}/{p[:4]}'


def nums_approval(d):
    rows = []
    for r in d['approval']:
        m = round(months(r['decision'], r['end']), 1) if r['kind'] == 'start' else None
        rows.append({**r, 'months': m})
    ttg = [r['months'] for r in rows if r['issuer'] == 'ttg' and r['months'] is not None]
    ub = [r['months'] for r in rows if r['issuer'] == 'ubnd' and r['months'] is not None]
    n = {
        'ubnd_n': str(sum(r['issuer'] == 'ubnd' for r in rows)), 'all_n': str(len(rows)),
        'ubnd_started': str(len(ub)), 'ubnd_lags': ' và '.join(vn(x) for x in sorted(ub)),
        'ttg_median': vn(statistics.median(ttg)), 'ttg_started': str(len(ttg)),
    }
    return rows, n


def nums_occ(m):
    P = {}
    for r in m['province']:
        if r.get('occ') is not None and r['province_vi'] in ('TP.HCM', 'Đồng Nai', 'Tây Ninh'):
            P.setdefault(r['province_vi'], {})[r['period']] = round(r['occ'] * 100, 1)
    periods = sorted({p for v in P.values() for p in v})
    north = {r['period']: round(r['occ'] * 100, 1) for r in m['market'] if r['region'] == 'North' and r['cohort'] == 'POST'}
    series = [{'name': k, 'values': [P[k].get(p) for p in periods]} for k in ('TP.HCM', 'Đồng Nai', 'Tây Ninh')]
    series.append({'name': 'Miền Bắc (cả vùng)', 'values': [north.get(p) for p in periods]})
    last = periods[-1]
    n = {'last_q': q_label(last), 'hcm': vn(P['TP.HCM'][last]), 'dn': vn(P['Đồng Nai'][last]), 'tn': vn(P['Tây Ninh'][last]),
         'tn_gap': vn(P['Tây Ninh'][last] - 60), 'north': vn(north[last])}
    return {'x': [q_label(p) for p in periods], 'series': series, 'threshold': 60}, n


def nums_unearned(f, cp):
    meth = {c['ticker']: c['land_lease_recognition']['method'] for c in cp['companies']}
    last = len(f['periods']) - 1
    rows = []
    for t, dd in f['data'].items():
        if 'unearned_st' not in dd:
            continue
        v = (dd['unearned_st'][last] or 0) + (dd['unearned_lt'][last] or 0)
        rows.append({'t': t, 'value': round(v, 1), 'method': METHOD[meth[t]], 'm': meth[t]})
    rows.sort(key=lambda r: -r['value'])
    top = next(r for r in rows if r['m'] == 'straight_line')
    kbc = next(r for r in rows if r['t'] == 'KBC')
    pq = f['periods'][last]
    n = {'top_t': top['t'], 'top_v': vn(top['value'], 0), 'kbc_v': vn(kbc['value'], 0),
         'q_label': 'quý ' + {'1': 'I', '2': 'II', '3': 'III', '4': 'IV'}[pq[-1]] + '/' + pq[:4]}
    return rows, n


def derive(d):
    m, f, cp = J('data/kcn-market.json'), J('data/kcn-financials.json'), J('data/kcn/company-policy.json')
    out = json.loads(json.dumps(d))
    appr, n1 = nums_approval(d)
    occ, n2 = nums_occ(m)
    t = d['tariffs']
    C = {c['c']: c for c in t['countries']}
    low = min(C[x]['now'] for x in ('Malaysia', 'Indonesia', 'Ấn Độ'))
    n3 = {'vn_now': vn(C['Việt Nam']['now']), 'low_now': vn(low), 'vn_max': vn(C['Việt Nam']['max']), 'vn_deal': vn(C['Việt Nam']['deal']),
          'asean_max': vn(max(C[x]['max'] for x in ('Thái Lan', 'Malaysia', 'Indonesia')))}
    g = d['gmt']
    n4 = {'lost_exempt': vn(g['floor'] - g['phases'][0]['rate'], 0), 'lost_half': vn(g['floor'] - g['phases'][1]['rate'], 0)}
    rows = d['cit']['rows']
    n5 = {'kcn_old_avg': vn(sum(rows[0]['rates'][:6]) / 6), 'kcn_new_avg': vn(sum(rows[1]['rates'][:6]) / 6)}
    un, n6 = nums_unearned(f, cp)
    n7 = {'m_eff': str(round(months(d['as_of'], '2027-07-01')))}
    N = {**n1, **n2, **n3, **n4, **n5, **n6, **n7}
    viz = {
        'approval': {'rows': appr, 'from': '2021-01-01', 'to': '2027-01-01'},
        'occupancy': occ,
        'tariffs': {'countries': t['countries']},
        'tariff_steps': {'steps': t['vn_steps'], 'proposed': t['vn_proposed'], 'to': '2027-03-01'},
        'gmt': {'floor': g['floor'], 'phases': g['phases']},
        'cit': {'rows': rows, 'years': len(rows[0]['rates'])},
        'unearned': {'rows': un},
        'timeline': {'events': [{**e, 'plan': e['date'] > d['as_of']} for e in d['timeline']], 'transition': d['transition']},
    }
    mods = []
    for mod in d['modules']:
        x = {k: mod[k] for k in ('id', 'block', 'short', 'title', 'impacts', 'channels', 'tickers', 'explain', 'basis', 'docs', 'source')}
        x['insight'] = re.sub(r'\{(\w+)\}', lambda mm: N[mm.group(1)], mod['insight'])
        x['badges'] = [BADGE[b] for b in mod.get('badges', [])]
        v = [{'type': mod['chart'], 'title': mod['chart_title'], 'unit': mod['unit'], **viz[mod['chart']]}]
        if mod.get('chart2'):
            v.append({'type': mod['chart2'], 'title': mod['chart2_title'], 'unit': mod['unit2'], **viz[mod['chart2']]})
        x['viz'] = v
        mods.append(x)
    out['modules'] = mods
    for k in ('approval', 'tariffs', 'cit', 'gmt', 'timeline', 'transition'):
        out.pop(k, None)
    out['numbers'] = N
    return out


def validate(d):
    err = []
    docs = {x['id'] for x in d['docs']}
    for x in d['docs']:
        for k in ('issued', 'effective', 'expired'):
            if x.get(k) is not None and not DATE.match(x[k]):
                err.append(f"{x['id']}.{k}: ngày sai dạng")
    ids = [m['id'] for m in d['modules']]
    if len(ids) != len(set(ids)):
        err.append('module id trùng')
    blocks = [m['block'] for m in d['modules']]
    if len(blocks) != len(set(blocks)) or any(not BLOCK.match(b) for b in blocks):
        err.append('data-block-id sai hoặc trùng')
    if not 2 <= len(d['groups']) <= 4:
        err.append('cần 2–4 nhóm')
    grouped = [i for g in d['groups'] for i in g['modules']]
    if sorted(grouped) != sorted(ids):
        err.append('nhóm không phủ đúng các module')
    for g in d['groups']:
        if not 2 <= len(g['modules']) <= 4:
            err.append(f"nhóm {g['id']}: cần 2–4 module")
    if not 5 <= len(ids) <= 10:
        err.append('tổng cần 5–10 module')
    for m in d['modules']:
        i = m['id']
        for k in ('title', 'insight', 'source', 'explain', 'chart', 'chart_title', 'unit'):
            if not m.get(k):
                err.append(f'{i}: thiếu {k}')
        if m['chart'] not in CHARTS or (m.get('chart2') and m['chart2'] not in CHARTS):
            err.append(f'{i}: loại chart lạ')
        if not re.search(r'\d', m['insight']):
            err.append(f'{i}: nhận định cần có số')
        if any(x['dir'] not in DIRS for x in m['impacts']):
            err.append(f'{i}: hướng tác động lạ')
        if any(t['k'] not in KINDS or t['t'] not in TICKERS for t in m['tickers']):
            err.append(f'{i}: mã hoặc loại mã lạ')
        if any(c not in CHANNELS for c in m['channels']):
            err.append(f'{i}: kênh tài chính lạ')
        if any(x not in docs for x in m['docs']):
            err.append(f'{i}: văn bản lạ')
        if any(b not in BADGE for b in m.get('badges', [])):
            err.append(f'{i}: badge lạ')
        low = json.dumps(m, ensure_ascii=False).lower()
        for w in BANNED:
            if w in low:
                err.append(f'{i}: cụm cấm "{w}"')
    ps = {p['key'] for p in J('data/kcn/project-status.json')['projects']}
    for r in d['approval']:
        if not DATE.match(r['decision']) or (r['end'] and not DATE.match(r['end'])):
            err.append(f"{r['key']}: ngày sai dạng")
        if r['kind'] == 'start' and not r['end']:
            err.append(f"{r['key']}: thiếu ngày mốc")
        if r['key'] not in ps:
            err.append(f"{r['key']}: không có trong project-status.json")
    return err


def build(check_only=False):
    d = json.loads(SRC.read_text(encoding='utf-8'))
    err = validate(d)
    if err:
        print('LỖI:\n  ' + '\n  '.join(err))
        sys.exit(1)
    out = derive(d)
    left = re.findall(r'\{\w+\}', json.dumps(out, ensure_ascii=False))
    if left:
        print('LỖI: còn chỗ chưa thay số', left)
        sys.exit(1)
    if check_only:
        print(f"OK: {len(out['docs'])} văn bản, {len(out['groups'])} nhóm, {len(out['modules'])} module")
        return
    OUT.write_bytes(('/* Dựng bởi scripts/build_kcn_policy.py từ data/kcn/policy.json — không sửa tay. */\nwindow.KCN_POLICY=' +
                     json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print(f"{OUT.relative_to(ROOT)}: {len(out['docs'])} văn bản, {len(out['groups'])} nhóm, {len(out['modules'])} module")


if __name__ == '__main__':
    build('--check' in sys.argv)
