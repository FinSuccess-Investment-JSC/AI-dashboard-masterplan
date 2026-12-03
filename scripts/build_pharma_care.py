#!/usr/bin/env python3
"""Dựng data/pharma-care.js (window.PHARMA_CARE) cho Dược › Bức tranh ngành › Nhà thuốc & dịch vụ y tế (03/12/2026).

Đọc:
  data/pharma/care/*.json                  ← số chép tay có trích nguyên văn (nhà thuốc, tiêm chủng, BHYT, bệnh viện)
  data/raw/public/pharma-care/worldbank.json ← scripts/fetch_pharma_care.py (giường, bác sĩ trên 1.000 dân)
  data/raw/public/pharma-care/vnvc-prices/*.json ← scripts/fetch_vaccine_prices.py (bảng giá vaccine tiêm lẻ VNVC, mỗi ngày chạy một snapshot)
Ghi: data/pharma/care/derived.json (các số tính từ số công bố, kèm phương pháp) và data/pharma-care.js.
Quy tắc: mỗi quan sát phải có đường dẫn nguồn, trích nguyên văn, ngày mở nguồn; thiếu thì dừng (không đưa số không kiểm chứng lên chart).
Số tính: doanh thu quý = hiệu hai kỳ lũy kế liên tiếp; tăng ròng = hiệu hai mốc cuối kỳ liền nhau; chi phí/lượt = chi ÷ lượt cùng nguồn, cùng kỳ.
Chạy lại bao nhiêu lần cũng cho cùng kết quả (trừ built_at).
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CARE = ROOT / 'data/pharma/care'
RAW = ROOT / 'data/raw/public/pharma-care/worldbank.json'
VNVC = ROOT / 'data/raw/public/pharma-care/vnvc-prices'
REQ = ('series_id', 'entity', 'period', 'value', 'unit', 'source_url', 'source_document', 'opened_at', 'evidence_quote', 'data_status')


def jl(name):
    return json.loads((CARE / name).read_text(encoding='utf-8'))


def check(obs, where):
    for r in obs:
        miss = [k for k in REQ if r.get(k) in (None, '')]
        if miss:
            raise SystemExit(f'{where}: {r.get("series_id")} {r.get("entity")} {r.get("period")} thiếu {miss}')
        if not str(r['source_url']).startswith('https://'):
            raise SystemExit(f'{where}: nguồn không phải https: {r["source_url"]}')
        if not isinstance(r['value'], (int, float)):
            raise SystemExit(f'{where}: giá trị không phải số: {r}')


def qkey(p):
    """'2024' (cuối năm) → (2024, 4); '2025Q1' → (2025, 1); kỳ khác → None."""
    m = re.fullmatch(r'(\d{4})(?:Q([1-4]))?', p)
    return (int(m.group(1)), int(m.group(2) or 4)) if m else None


def qname(k):
    return f'{k[0]}Q{k[1]}'


def net_adds(obs, ent):
    pts = {qkey(r['period']): r for r in obs if r['entity'] == ent and qkey(r['period'])}
    out = []
    for k in sorted(pts):
        prev = (k[0], k[1] - 1) if k[1] > 1 else (k[0] - 1, 4)
        if prev in pts:
            out.append({'period': qname(k), 'value': pts[k]['value'] - pts[prev]['value'], 'from': qname(prev),
                        'method': 'số cuối kỳ − số cuối kỳ liền trước (cả hai do doanh nghiệp công bố); là tăng ròng, chưa tách mở mới và đóng'})
    return out


def yoy_counts(obs, ent):
    pts = {qkey(r['period']): r['value'] for r in obs if r['entity'] == ent and qkey(r['period'])}
    return [{'period': qname(k), 'value': round((v / pts[(k[0] - 1, k[1])] - 1) * 100, 2), 'base': qname((k[0] - 1, k[1])),
             'method': 'số cuối kỳ ÷ số cuối cùng kỳ năm trước − 1'} for k, v in sorted(pts.items()) if (k[0] - 1, k[1]) in pts]


def lc_revenue_quarterly(cum):
    c = {r['period']: r for r in cum}
    out = []
    for y in sorted({int(p[:4]) for p in c}):
        seq = [(f'{y}Q1', c.get(f'{y}Q1'), None), (f'{y}Q2', c.get(f'{y}H1'), c.get(f'{y}Q1')), (f'{y}Q3', c.get(f'{y}M9'), c.get(f'{y}H1')), (f'{y}Q4', c.get(f'{y}'), c.get(f'{y}M9'))]
        for q, a, b in seq:
            if not a or (q[-1] != '1' and not b):
                continue
            v = a['value'] if q[-1] == '1' else a['value'] - b['value']
            out.append({'period': q, 'value': v, 'method': 'công bố trực tiếp' if q[-1] == '1' else 'lũy kế kỳ này − lũy kế kỳ liền trước (cả hai do FRT công bố)'})
    by = {r['period']: r for r in out}
    for r in out:
        p = by.get(f'{int(r["period"][:4]) - 1}{r["period"][4:]}')
        if p and p['value'] > 0:
            r['yoy_pct'] = round((r['value'] / p['value'] - 1) * 100, 2)
    return out


def main():
    net, rev, vac, ins, hmk, hop = jl('pharmacy-network.json'), jl('pharmacy-revenue.json'), jl('vaccination-network.json'), jl('health-insurance.json'), jl('hospital-market.json'), jl('hospital-operating.json')
    check(net['observations'], 'pharmacy-network'); check(vac['observations'], 'vaccination-network'); check(ins['observations'], 'health-insurance')
    check(hmk['observations'], 'hospital-market'); check(hop['observations'], 'hospital-operating')
    for k in ('cumulative', 'per_store_month', 'an_khang_revenue', 'an_khang_growth'):
        check(rev[k], 'pharmacy-revenue.' + k)
    today = dt.date.today().isoformat()
    for blk in (net['observations'], vac['observations'], ins['observations'], hop['observations']):
        for r in blk:
            if r['opened_at'] > today:
                raise SystemExit('ngày mở nguồn ở tương lai: ' + str(r))
    derived = {
        'lc_revenue_quarterly': lc_revenue_quarterly(rev['cumulative']),
        'net_adds_pharmacy': {e: net_adds(net['observations'], e) for e in ('LC', 'AK', 'PC')},
        'yoy_pharmacy': {e: yoy_counts(net['observations'], e) for e in ('LC', 'AK', 'PC')},
        'net_adds_vaccination': {'LC': net_adds(vac['observations'], 'LC')},
        'yoy_vaccination': {'LC': yoy_counts(vac['observations'], 'LC')},
    }
    # chi phí bình quân/lượt: cùng nguồn, cùng kỳ lũy kế 8 tháng/2026
    v = {r['part']: r for r in ins['observations'] if r['series_id'] == 'visits_ytd'}
    c = {r['part']: r for r in ins['observations'] if r['series_id'] == 'cost_ytd'}
    derived['cost_per_visit_2026M8'] = [{'part': p, 'value': round(c[p]['value'] / v[p]['value'], 1), 'unit': 'nghìn đồng/lượt', 'method': 'tổng chi KCB BHYT ÷ số lượt KCB BHYT, cùng nguồn BHXH, cùng kỳ lũy kế 8 tháng/2026'} for p in ('total', 'out', 'in') if p in v and p in c]
    for p, tot in (('visits', ('out', 'in')), ('cost', ('out', 'in'))):
        a = {r['part']: r['value'] for r in ins['observations'] if r['series_id'] == p + '_ytd'}
        if abs(a['total'] - a['out'] - a['in']) > max(0.5, a['total'] * 0.005):
            raise SystemExit(f'8 tháng/2026: {p} ngoại trú + nội trú không khớp tổng: {a}')
    # doanh thu theo cơ sở: tổng phải khớp doanh thu hợp nhất công bố (185 tỷ Q3/2026, tính tròn)
    q3 = sum(r['value'] for r in hop['observations'] if r['series_id'] == 'revenue_by_unit' and r['period'] == '2026Q3')
    if not 180 <= q3 <= 190:
        raise SystemExit(f'doanh thu theo cơ sở Q3/2026 cộng = {q3}, lệch doanh thu hợp nhất ~185 tỷ')
    wb = json.loads(RAW.read_text(encoding='utf-8')) if RAW.exists() else {'series': {}}
    wbo = {k: {'name': s['name'], 'unit': s['unit'], 'url': s.get('url'), 'lastupdated': s.get('lastupdated'), 'records': [[int(y), val] for y, val in s['records'].items()], 'status': s.get('status')} for k, s in wb['series'].items() if s.get('records')}
    snaps = sorted(VNVC.glob('*.json')) if VNVC.exists() else []
    vp = None
    if snaps:
        last = json.loads(snaps[-1].read_text(encoding='utf-8'))
        for r in last['rows']:
            if not isinstance(r.get('listed_price'), int) or r['listed_price'] <= 0:
                raise SystemExit('giá vaccine không hợp lệ: ' + str(r))
        vp = {'chain': 'VNVC', 'source_url': last['source_url'], 'unit': last['unit'], 'snapshot_date': last['snapshot_date'], 'effective_from': last.get('effective_from'), 'rows': last['rows'],
              'snapshots': [{'date': json.loads(f.read_text(encoding='utf-8'))['snapshot_date'], 'n': json.loads(f.read_text(encoding='utf-8'))['n']} for f in snaps]}
    (CARE / 'derived.json').write_text(json.dumps({'note': 'Số tính từ số công bố trong các file cùng thư mục; mỗi mục có phương pháp.', 'built': today, **derived}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='')
    cov = []
    for name, obs in (('pharmacy_chain_network', net['observations']), ('vaccination_chain_network', vac['observations']), ('health_insurance', ins['observations']), ('hospital_operating', hop['observations'])):
        key = lambda r: r['period']
        for ser in sorted({(r['series_id'], r['entity']) for r in obs}):
            rows = sorted((r for r in obs if (r['series_id'], r['entity']) == ser), key=key)
            cov.append({'dataset': name, 'series': ser[0], 'entity': ser[1], 'first': rows[0]['period'], 'last': rows[-1]['period'], 'n': len(rows)})
    bundle = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
              'pharmacy': {'network': net['observations'], 'revenue': rev},
              'vaccination': {'centers': vac['observations']},
              'insurance': ins['observations'],
              'hospitals': {'market': hmk['observations'], 'operating': hop['observations'], 'worldbank': wbo},
              'vaccine_prices': vp, 'derived': derived, 'coverage': cov}
    text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    (ROOT / 'data/pharma-care.js').write_text('window.PHARMA_CARE = ' + text + ';\n', encoding='utf-8', newline='')
    print('pharma-care.js', len(text) // 1024, 'KB;', len(cov), 'chuỗi')
    return 0


if __name__ == '__main__':
    sys.exit(main())
