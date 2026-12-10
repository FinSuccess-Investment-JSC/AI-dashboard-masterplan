#!/usr/bin/env python3
"""Overlay cột nhập tay cho hai bảng sinh tự động (company_financials, company_market_metrics).

scripts/fetch_re_explorer_fin.py dựng lại hai bảng này từ VNDirect mỗi lần chạy (kể cả --offline) và đặt các cột thuyết minh về null.
Số nhập tay từ BCTC/CBTT (staging) được giữ ở data/realestate/explorer/overlay/<bảng>.json và áp lại sau mỗi lần dựng:
  - company_financials: khóa ticker+period+basis (basis 9M/H1 quy về YTD), chỉ các cột trong FIN_MANUAL.
  - company_market_metrics: dòng cổ tức khóa ticker+ex_date (as_of luôn null); dòng P/RNAV khóa ticker+as_of (data_type estimate).
Nguồn của cột nhập tay nằm ở manual_source_id/manual_published/manual_note/manual_cols trên dòng; source_id gốc (VNDirect) giữ nguyên.
"""
import json
from pathlib import Path

FIN_MANUAL = ['inv_wip_bn', 'inv_finished_bn', 'inv_land_bn', 'inventory_bn', 'debt_bank_bn', 'debt_bond_bn', 'capitalized_interest_bn', 'revenue_bn']
MKT_DIV = ['cash_dps_vnd', 'ex_date', 'pay_date', 'dividend_year', 'source_id', 'published', 'definition', 'note', 'data_type']
BASIS_MAP = {'9M': 'YTD', 'H1': 'YTD'}
TABLES = ('company_financials', 'company_market_metrics')


def _path(t, d):
    return Path(d) / 'overlay' / f'{t}.json'


def load_overlay(t, d):
    p = _path(t, d)
    return json.loads(p.read_text(encoding='utf-8')).get('rows', []) if p.exists() else []


def save_overlay(t, rows, d):
    p = _path(t, d)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({'table': t, 'rows': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


def _num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _p(p):
    """Chuẩn hóa kỳ: '2026Q3' -> '2026-Q3' (fetch ghi dạng không gạch, builder chuẩn hóa khi đọc)."""
    return f'{p[:4]}-{p[4:]}' if isinstance(p, str) and len(p) == 6 and p[4] == 'Q' else p


def fin_key(r):
    return (r.get('ticker'), _p(r.get('period')), BASIS_MAP.get(r.get('basis'), r.get('basis') or 'Q'))


def mkt_key(r):
    if r.get('ex_date') or r.get('cash_dps_vnd') is not None:
        return ('div', r.get('ticker'), r.get('ex_date'))
    return ('rnav', r.get('ticker'), r.get('as_of'))


def merge_staged(t, staged, d):
    """Gộp dòng staging vào overlay (theo khóa). Trả (số dòng nạp, danh sách dòng bỏ qua kèm lý do)."""
    cur = {(fin_key if t == 'company_financials' else mkt_key)(r): r for r in load_overlay(t, d)}
    ok, skipped = 0, []
    for r in staged:
        if t == 'company_financials':
            cols = [c for c in FIN_MANUAL if _num(r.get(c))]
            if not cols:
                skipped.append((r.get('ticker'), r.get('period'), 'không có cột nhập tay có số'))
                continue
            if not r.get('source_id'):
                skipped.append((r.get('ticker'), r.get('period'), 'thiếu source_id'))
                continue
            k = fin_key(r)
            o = cur.get(k, {'ticker': k[0], 'period': k[1], 'basis': k[2], 'manual_cols': []})
            for c in cols:
                o[c] = r[c]
            o['manual_cols'] = sorted(set(o.get('manual_cols', [])) | set(cols))
            o.update({'manual_source_id': r['source_id'], 'manual_published': r.get('published'), 'manual_note': r.get('note'),
                      'manual_definition': r.get('definition'), 'data_type': r.get('data_type') or 'actual'})
            if r.get('basis') in BASIS_MAP:
                o['basis_raw'] = r['basis']
        else:
            if not r.get('source_id'):
                skipped.append((r.get('ticker'), r.get('as_of') or r.get('ex_date'), 'thiếu source_id'))
                continue
            k = mkt_key(r)
            if k[0] == 'div' and (not r.get('ex_date') or not _num(r.get('cash_dps_vnd'))):
                skipped.append((r.get('ticker'), r.get('ex_date'), 'cổ tức thiếu ex_date hoặc số tiền'))
                continue
            o = {x: r[x] for x in MKT_DIV + ['ticker', 'as_of', 'p_rnav'] if r.get(x) is not None}
            if k[0] == 'div':
                o['as_of'] = None  # dòng cổ tức đã công bố: as_of null (ngày GDKHQ có thể sau ngày dựng)
            elif _num(r.get('p_rnav')):
                o['data_type'] = 'estimate'
            else:
                skipped.append((r.get('ticker'), r.get('as_of'), 'không có cổ tức/p_rnav'))
                continue
        cur[k] = o
        ok += 1
    save_overlay(t, list(cur.values()), d)
    return ok, skipped


def _qkey(date):
    return f'{date[:4]}-Q{(int(date[5:7]) - 1) // 3 + 1}'


def apply_overlay(t, rows, d):
    """Áp overlay lên danh sách dòng của bảng (kết quả từ fetch hoặc file đã có). Trả danh sách dòng mới (đã sửa tại chỗ)."""
    ov = load_overlay(t, d)
    if not ov:
        return rows
    if t == 'company_financials':
        idx = {fin_key(r): r for r in rows}
        for o in ov:
            k = fin_key(o)
            base = idx.get(k)
            if base is None:
                tmpl = next(iter(rows), {})
                base = {c: None for c in tmpl}
                base.update({'ticker': k[0], 'period': k[1], 'basis': k[2], 'published': o.get('manual_published'), 'data_type': o.get('data_type') or 'actual',
                             'source_id': o['manual_source_id'], 'definition': o.get('manual_definition'), 'note': 'Dòng chỉ có cột nhập tay từ thuyết minh BCTC (staging).'})
                rows.append(base)
                idx[k] = base
            for c in o.get('manual_cols', []):
                base[c] = o[c]
            base['manual_cols'] = o.get('manual_cols', [])
            base['manual_source_id'] = o.get('manual_source_id')
            base['manual_published'] = o.get('manual_published')
            base['manual_note'] = o.get('manual_note')
            base['manual_definition'] = o.get('manual_definition')
        return rows
    div = {(r.get('ticker'), r.get('ex_date')): r for r in rows if r.get('ex_date') and r.get('as_of') is None}
    rn = {(r.get('ticker'), r.get('as_of')): r for r in rows if r.get('as_of')}
    for o in ov:
        if o.get('ex_date') and o.get('cash_dps_vnd') is not None:
            base = div.get((o['ticker'], o['ex_date']))
            if base is None:
                base = {c: None for c in (next(iter(rows), {}) or MKT_DIV)}
                base.update({'ticker': o['ticker'], 'period': _qkey(o['ex_date']), 'as_of': None})
                rows.append(base)
                div[(o['ticker'], o['ex_date'])] = base
            base.update({x: y for x, y in o.items() if y is not None})
        elif o.get('p_rnav') is not None:
            base = rn.get((o['ticker'], o.get('as_of')))
            if base is None:
                base = {c: None for c in (next(iter(rows), {}) or MKT_DIV)}
                base.update({'ticker': o['ticker'], 'as_of': o.get('as_of'), 'period': _qkey(o['as_of']) if o.get('as_of') else None})
                rows.append(base)
            base['p_rnav'] = o['p_rnav']
            base.update({x: o[x] for x in ('source_id', 'published', 'definition', 'note') if o.get(x)})
            base['data_type'] = 'estimate'
    return rows


def apply_to_file(t, d):
    """Áp overlay lên file bảng đã có (giữ nguyên các khóa bao ngoài). Trả số dòng sau áp."""
    p = Path(d) / f'{t}.json'
    j = json.loads(p.read_text(encoding='utf-8'))
    j['rows'] = apply_overlay(t, j['rows'], d)
    p.write_text(json.dumps(j, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    return len(j['rows'])
