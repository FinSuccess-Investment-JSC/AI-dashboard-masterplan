#!/usr/bin/env python3
"""Dựng data/pharma-social.js (window.PHARMA_SOCIAL) cho Dược › Bức tranh ngành › 05 An sinh xã hội (09/12/2026).

Đọc: data/pharma/social/*.json — số chép tay từ trang gốc đã mở, mỗi quan sát có trích nguyên văn (evidence_quote).
Ghi: data/pharma/social/derived.json (số tính, kèm phương pháp) và data/pharma-social.js.

Quy tắc (người dùng, 09/12/2026):
- Chỉ số thực tế hoặc ước thực hiện chính thức; mục tiêu (target) giữ riêng, không ghép vào chuỗi thực hiện.
- Không nội suy. Số trong kỳ chỉ tính từ hai mốc lũy kế liền nhau cùng năm, cùng loại chi phí, cùng phạm vi.
- YoY so cùng kỳ năm trước, cùng cơ sở (tháng/lũy kế), cùng loại chi phí.
- Chi phí bình quân/lượt = chi ÷ lượt cùng kỳ, cùng nguồn công bố.
- Chi phí tách theo cost_type (09/12/2026): de_nghi (đề nghị thanh toán), thuc_hien (tổng chi/thanh toán thực hiện), du_toan (số chi tính vào
  sử dụng dự toán), gom_dong_chi_tra (gồm phần người bệnh cùng chi trả), chua_ro (nguồn không nêu loại). Không ghép khác loại.
- lower_bound = nguồn ghi "trên/hơn": không dùng để suy số trong quý (phép trừ khuếch đại sai số); tooltip ghi rõ.
- % so cùng kỳ: ưu tiên % nguồn công bố (yoy_published), không có thì tính từ hai mốc cùng cơ sở.
Thiếu trường bắt buộc, nguồn không phải https hoặc số không có trong trích dẫn thì dừng.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOC = ROOT / 'data/pharma/social'
REQ = ('series_id', 'period', 'value', 'unit', 'basis', 'source_url', 'source_document', 'opened_at', 'evidence_quote', 'data_status')
STATUS = {'actual', 'preliminary', 'target'}
BASIS = {'month', 'ytd', 'quarter', 'year', 'date', 'point'}
COST_TYPES = {'de_nghi', 'thuc_hien', 'du_toan', 'gom_dong_chi_tra', 'chua_ro'}
FILES = ('bhyt-coverage.json', 'kcb-demand.json', 'drug-spend.json', 'capacity.json')


def digits(x):
    return re.sub(r'[^0-9]', '', str(x))


def num_in_quote(v, q):
    """Số có trong đoạn trích (bỏ dấu phân cách); số tính lại đơn vị (vd tỷ → nghìn tỷ) cho qua nếu ghi value_quoted."""
    d = digits(q)
    s = repr(float(v)).rstrip('0').rstrip('.') if '.' in repr(float(v)) else str(int(v))
    return digits(s) in d


def check(obs, where):
    today = dt.date.today().isoformat()
    for r in obs:
        miss = [k for k in REQ if r.get(k) in (None, '')]
        if miss:
            raise SystemExit(f'{where}: {r.get("series_id")} {r.get("period")} thiếu {miss}')
        if not str(r['source_url']).startswith('https://'):
            raise SystemExit(f'{where}: nguồn không phải https: {r["source_url"]}')
        if not isinstance(r['value'], (int, float)):
            raise SystemExit(f'{where}: giá trị không phải số: {r}')
        if r['data_status'] not in STATUS or r['basis'] not in BASIS:
            raise SystemExit(f'{where}: data_status/basis lạ: {r}')
        if r['opened_at'] > today:
            raise SystemExit(f'{where}: ngày mở nguồn ở tương lai: {r}')
        q = r.get('value_quoted', r['value'])
        if not r.get('derived_from_quote') and not num_in_quote(q, r['evidence_quote']):
            raise SystemExit(f'{where}: số {q} không có trong trích dẫn: {r["series_id"]} {r["period"]}')
        if r.get('cost_type') and r['cost_type'] not in COST_TYPES:
            raise SystemExit(f'{where}: cost_type lạ: {r}')
        if r['period'][:4] < '2010':
            raise SystemExit(f'{where}: kỳ lạ {r["period"]}')


def ym(p):
    m = re.fullmatch(r'(\d{4})-(\d\d)', p)
    return (int(m.group(1)), int(m.group(2))) if m else None


def key(r):
    return (r['series_id'], r.get('part', 'total'), r.get('cost_type', ''), r['basis'])


def index(obs):
    out = {}
    for r in obs:
        if r['data_status'] == 'target':
            continue
        out.setdefault(key(r), {})[r['period']] = r
    return out


def prev_year(p):
    if re.fullmatch(r'\d{4}', p):
        return str(int(p) - 1)
    m = re.fullmatch(r'(\d{4})(.*)', p)
    return str(int(m.group(1)) - 1) + m.group(2)


def yoy_all(idx):
    out = []
    for k, pts in idx.items():
        sid, part, ct, basis = k
        if basis not in ('month', 'ytd', 'quarter', 'year'):
            continue
        for p, r in sorted(pts.items()):
            b = pts.get(prev_year(p))
            if isinstance(r.get('yoy_published'), (int, float)):
                out.append({'series_id': sid, 'part': part, 'cost_type': ct, 'basis': basis, 'period': p, 'base': None, 'published': True,
                            'value': r['yoy_published'], 'method': '% so cùng kỳ do nguồn công bố'})
            elif b and b['value']:
                out.append({'series_id': sid, 'part': part, 'cost_type': ct, 'basis': basis, 'period': p, 'base': b['period'],
                            'value': round((r['value'] / b['value'] - 1) * 100, 2), 'method': 'so cùng kỳ năm trước, cùng cơ sở và cùng loại số liệu'})
    return out


def quarters_from_ytd(idx, sid):
    """Số theo quý = hiệu hai mốc lũy kế cuối quý liền nhau cùng năm (Q1 = lũy kế 3 tháng)."""
    out = []
    for k, pts in idx.items():
        if k[0] != sid or k[3] != 'ytd':
            continue
        for p, r in sorted(pts.items()):
            t = ym(p)
            if not t or t[1] % 3:
                continue
            q = t[1] // 3
            if q == 1:
                if r.get('lower_bound'):
                    continue
                v, frm = r['value'], None
            else:
                b = pts.get(f'{t[0]}-{t[1] - 3:02d}')
                if not b or b.get('scope') != r.get('scope') or b.get('lower_bound') or r.get('lower_bound'):
                    continue
                v, frm = r['value'] - b['value'], b['period']
            out.append({'series_id': sid, 'part': k[1], 'cost_type': k[2], 'basis': 'quarter', 'period': f'{t[0]}Q{q}', 'value': round(v, 3),
                        'from': [x for x in (frm, p) if x], 'method': 'lũy kế 3 tháng' if q == 1 else 'lũy kế cuối quý − lũy kế cuối quý trước (cùng năm, cùng phạm vi, cùng loại chi phí)'})
    by = {(r['part'], r['cost_type'], r['period']): r for r in out}
    for r in out:
        b = by.get((r['part'], r['cost_type'], prev_year(r['period'])))
        if b and b['value']:
            r['yoy_pct'] = round((r['value'] / b['value'] - 1) * 100, 2)
    return sorted(out, key=lambda r: (r['part'], r['cost_type'], r['period']))


def cost_per_visit(idx):
    """Chi ÷ lượt cùng kỳ, cùng cơ sở, cùng phần (tổng/nội trú/ngoại trú), cùng nguồn (cùng source_url)."""
    out = []
    for k, pts in idx.items():
        sid, part, ct, basis = k
        if sid != 'kcb_cost':
            continue
        vis = idx.get(('kcb_visits', part, '', basis), {})
        for p, c in pts.items():
            v = vis.get(p)
            # cùng kỳ, cùng cơ sở, cùng cơ quan công bố (BHXH với BHXH, Bộ Tài chính với Bộ Tài chính)
            # số "trên/hơn" chỉ ghép khi lượt và chi cùng một bài công bố
            if v and (v.get('lower_bound') or c.get('lower_bound')) and v['source_url'] != c['source_url']:
                continue
            if not v or not v['value'] or ('Bộ Tài chính' in v.get('note', '')) != ('Bộ Tài chính' in c.get('note', '')):
                continue
            out.append({'part': part, 'cost_type': ct, 'basis': basis, 'period': p, 'value': round(c['value'] * 1e3 / v['value'], 1), 'unit': 'nghìn đồng/lượt',
                        'method': ('bình quân lũy kế: ' if basis == 'ytd' else '') + 'chi phí KCB BHYT ÷ lượt KCB BHYT, cùng kỳ, cùng cơ quan công bố'})
    by = {(r['part'], r['cost_type'], r['basis'], r['period']): r for r in out}
    for r in out:
        b = by.get((r['part'], r['cost_type'], r['basis'], prev_year(r['period'])))
        if b:
            r['yoy_pct'] = round((r['value'] / b['value'] - 1) * 100, 2)
    return sorted(out, key=lambda r: (r['part'], r['basis'], r['period']))


def check_structures(obs):
    """Cơ cấu (series_id kết thúc bằng _structure): tổng các phần mỗi kỳ ≈ 100%."""
    sums = {}
    for r in obs:
        if r['series_id'].endswith('_structure') and r['unit'] == '%':
            sums.setdefault((r['series_id'], r['period']), 0)
            sums[(r['series_id'], r['period'])] += r['value']
    for k, s in sums.items():
        if abs(s - 100) > 1.5:
            raise SystemExit(f'cơ cấu {k} cộng = {s:.2f}%, lệch 100%')


def latest(obs):
    """Kỳ dữ liệu thực hiện mới nhất của sub-tab (tháng → Tm/yyyy, ngày → dd/mm/yyyy)."""
    best = None
    for r in obs:
        if r['data_status'] == 'target':
            continue
        p = r['period']
        m = re.fullmatch(r'(\d{4})-(\d\d)(?:-(\d\d))?', p)
        if not m:
            continue
        k = (m.group(1), m.group(2), m.group(3) or '00')
        if not best or k > best[0]:
            best = (k, p, r['series_id'])
    if not best:
        return None
    (y, mo, d), p, s = best
    return {'period': p, 'series_id': s, 'label': (f'{d}/{mo}/{y}' if d != '00' else f'T{int(mo)}/{y}')}


def main():
    obs, meta = [], {}
    for f in FILES:
        path = SOC / f
        if not path.exists():
            continue
        d = json.loads(path.read_text(encoding='utf-8'))
        check(d['observations'], f)
        obs += d['observations']
        meta[f] = {k: v for k, v in d.items() if k != 'observations'}
    if not obs:
        raise SystemExit('chưa có quan sát nào trong data/pharma/social/')
    seen = set()
    for r in obs:
        k = key(r) + (r['period'], r['data_status'])
        if k in seen:
            raise SystemExit(f'trùng quan sát: {k}')
        seen.add(k)
    check_structures(obs)
    idx = index(obs)
    derived = {
        'yoy': yoy_all(idx),
        'kcb_visits_quarter': quarters_from_ytd(idx, 'kcb_visits'),
        'kcb_cost_quarter': quarters_from_ytd(idx, 'kcb_cost'),
        'cost_per_visit': cost_per_visit(idx),
    }
    (SOC / 'derived.json').write_text(json.dumps({'note': 'Số tính từ số công bố trong các file cùng thư mục; mỗi mục có phương pháp.', **derived}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='')
    cov = []
    for k in sorted(idx):
        ps = sorted(idx[k])
        cov.append({'series': k[0], 'part': k[1], 'cost_type': k[2], 'basis': k[3], 'first': ps[0], 'last': ps[-1], 'n': len(ps)})
    bundle = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'latest': latest(obs),
              'meta': meta, 'observations': obs, 'derived': derived, 'coverage': cov}
    text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    (ROOT / 'data/pharma-social.js').write_text('window.PHARMA_SOCIAL = ' + text + ';\n', encoding='utf-8', newline='')
    print('pharma-social.js', len(text) // 1024, 'KB;', len(obs), 'quan sát;', len(cov), 'chuỗi')
    return 0


if __name__ == '__main__':
    sys.exit(main())
