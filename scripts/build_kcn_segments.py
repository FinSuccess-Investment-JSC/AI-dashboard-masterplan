#!/usr/bin/env python3
"""BĐS KCN · chuẩn hóa file CSV số liệu BCTC (thuyết minh) thành data/kcn/segments.json + segments.js.

Đầu vào : data/raw/kcn/bctc-notes-2023Q4-2026Q3.csv (13 cột: ticker, period, period_type, report_scope, item_group,
          item_name, value, unit, source_doc, source_url, page_or_note, audit_status, note), giá trị VND.
Đầu ra  : data/kcn/segments.json  {rev_cost: doanh thu / giá vốn / lợi nhuận gộp theo hoạt động (nhóm 1, 2),
                                    unearned: biến động doanh thu chưa thực hiện, nhóm 5, 7 (số dư theo khoản mục)}
          data/kcn/segments.js    window.KCN_SEG = {...}   (trang tĩnh nạp bằng <script>)
Quy tắc  : không nội suy, không ghi 0 thay số thiếu; dòng "không cộng" (đã nằm trong dòng khác) không vào tổng;
           mỗi kỳ chỉ dùng cho chart khi tổng các dòng chi tiết khớp doanh thu thuần của chính BCTC (sai số ≤ 0,3% hoặc 0,6 tỷ).
Chạy     : python scripts/build_kcn_segments.py [--src file.csv]
"""
import argparse, csv, json, re, sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/raw/kcn/bctc-notes-2023Q4-2026Q3.csv'
OUT = ROOT / 'data/kcn/segments.json'

CATS = [  # thứ tự hiển thị
    ('land', 'Cho thuê đất & hạ tầng KCN', '#2f6fdb'),
    ('factory', 'Nhà xưởng, kho, văn phòng', '#16a6b6'),
    ('util', 'Điện, nước, xử lý nước thải, dịch vụ KCN', '#43a047'),
    ('re', 'Bất động sản (dân cư, nhà ở, chuyển nhượng)', '#f0a020'),
    ('ops', 'Hoạt động khác có doanh thu riêng', '#8e6bd0'),
    ('other', 'Khác', '#9aa3b2'),
]


def strip_prefix(name):
    n = name.strip()
    for p in ('Doanh thu ', 'Giá vốn ', 'Lợi nhuận gộp ', 'Lợi nhuận ghi nhận '):
        if n.lower().startswith(p.lower()):
            return n[len(p):].strip()
    return n


def classify(name):
    """Phân loại tên hoạt động (đã bỏ tiền tố Doanh thu / Giá vốn / Lợi nhuận gộp) vào 6 nhóm."""
    n = strip_prefix(name).lower()
    if any(k in n for k in ('giáo dục', 'chợ', 'kios', 'ki-ốt', 'sạp', 'golf', 'đường bộ', 'xây dựng', 'xây lắp', 'vận chuyển', 'thủy điện', 'kinh doanh điện', 'sản phẩm và dịch vụ khác', 'các hoạt động khác', 'hàng hóa')):
        if 'kios' in n and 'văn phòng' in n:
            return 'factory'
        return 'ops'
    if any(k in n for k in ('nhà xưởng', 'nhà xương', 'xưởng', 'kho,', 'kho ', 'văn phòng')):
        return 'factory'
    if any(k in n for k in ('điện, nước', 'nước sạch', 'cung cấp nước', 'nước thải', 'tiện ích', 'rác thải', 'phí dịch vụ', 'dịch vụ khu công nghiệp', 'dịch vụ quản lý khu công nghiệp', 'cung cấp điện', 'dịch vụ cung cấp')) and 'đất' not in n:
        return 'util'
    if any(k in n for k in ('bất động sản đầu tư', 'cho thuê đất', 'cho thuê lại đất', 'thuê lại đất', 'chuyển quyền thuê', 'chuyển nhượng đất', 'hạ tầng', 'kcn', 'khu công nghiệp', 'một lần', 'phí cơ sở', 'cho thuê dài hạn đất')):
        return 'land'
    if any(k in n for k in ('bất động sản', 'bđs', 'khu dân cư', 'nhà liên kế', 'nhà ở', 'shophouse', 'bán nhà', 'dự án')):
        return 're'
    if n in ('khác', 'các hoạt động khác') or 'khác' in n:
        return 'other'
    return 'other'


def basis_of(note, period, ptype):
    """(cơ sở kỳ, năm, nhãn) của một dòng số theo ghi chú: Y = cả năm, 9M = lũy kế 9 tháng, 6M, Q = quý riêng."""
    low = note.lower()
    y = int(period[:4])
    q = int(period[-1]) if 'Q' in period else None
    if ptype == 'năm' or 'cả năm' in low:
        return 'Y', y
    if 'lũy kế 9 tháng' in low:
        return '9M', y
    if 'lũy kế 6 tháng' in low or 'lũy kế 6' in low:
        return '6M', y
    if 'quý riêng' in low:
        return 'Q', y
    if 'lũy kế từ đầu năm' in low and q:
        return {1: 'Q', 2: '6M', 3: '9M', 4: 'Y'}[q], y
    return None, y


def num(v):
    try:
        return float(v)
    except ValueError:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=str(SRC))
    a = ap.parse_args()
    rows = list(csv.DictReader(open(a.src, encoding='utf-8-sig')))
    warns = []

    # ---------- nhóm 1, 2: doanh thu, giá vốn theo hoạt động ----------
    groups = defaultdict(lambda: {'rev': {}, 'cogs': {}, 'gp': {}, 'src': {}})
    cands = defaultdict(list)       # tổng doanh thu thuần ứng viên theo (ticker, period)
    cost_cands = defaultdict(list)  # tổng giá vốn ứng viên
    for x in rows:
        if x['item_group'] not in ('1', '2') or not x['value'].strip():
            continue
        t, p, name, note = x['ticker'], x['period'], x['item_name'].strip(), x['note']
        v = num(x['value']) / 1e9
        detail = 'chi tiết theo' in note.lower()
        b, y = basis_of(note, p, x['period_type'])
        if x['item_group'] == '1' and not detail:
            if name == 'check_total' or name.startswith('Doanh thu thuần') or name == 'Doanh thu bán hàng và cung cấp dịch vụ':
                cands[(t, p)].append((name, v, b))
            continue
        if x['item_group'] == '2' and not detail:
            if name.startswith('Giá vốn hàng bán'):
                cost_cands[(t, p)].append((name, abs(v), b))
            continue
        if not detail or b is None:
            continue
        key = (t, f'{b}{y}' if b != 'Q' else f'Q{p}', p)
        g = groups[key]
        g['basis'], g['year'] = b, y
        g['scope'] = x['report_scope']
        g['src'] = {'doc': x['source_doc'], 'url': x['source_url'], 'page': x['page_or_note']}
        addv = not ('không cộng' in note.lower() or 'đã nằm trong' in note.lower())
        if name.startswith('Lợi nhuận'):
            g['gp'][name] = v
            continue
        kind = 'rev' if x['item_group'] == '1' else 'cogs'
        if name in g[kind] and abs(g[kind][name]['v'] - v) > 1e-6:
            warns.append(f'trùng khác số {key} {name}')
            continue
        g[kind][name] = {'n': name, 'cat': 'adj' if 'giảm trừ' in name.lower() else classify(name), 'v': round(v, 3), 'add': addv}

    vnd = json.load(open(ROOT / 'data/kcn-financials.json', encoding='utf-8'))
    VP = vnd['periods']

    def vnd_sum(t, m, basis, year, period):
        """Số VNDirect cùng kỳ (tổng các quý); thiếu một quý thì None."""
        ser = vnd['data'].get(t, {}).get(m)
        if not ser:
            return None
        qs = {'Y': [1, 2, 3, 4], '9M': [1, 2, 3], '6M': [1, 2], 'Q': [int(period[-1])]}[basis]
        idx = [VP.index(f'{year}Q{q}') if f'{year}Q{q}' in VP else -1 for q in qs]
        vals = [ser[i] if i >= 0 else None for i in idx]
        return None if any(v is None for v in vals) else sum(vals)

    out_rows = []
    for (t, bk, p), g in sorted(groups.items()):
        if not g['rev'] and not g['cogs']:
            continue
        rev = list(g['rev'].values()); cogs = list(g['cogs'].values())
        rsum = sum(i['v'] for i in rev if i['add'])
        csum = sum(i['v'] for i in cogs if i['add'])
        tol = lambda tot: max(0.6, abs(tot) * 0.003)
        rtotal = next((c for c in cands.get((t, p), []) if abs(c[1] - rsum) <= tol(c[1])), None)
        ctotal = next((c for c in cost_cands.get((t, p), []) if abs(c[1] - csum) <= tol(c[1])), None)
        # tổng ứng viên cùng cơ sở kỳ (để ghi chênh lệch nếu không khớp)
        same = next((c for c in cands.get((t, p), []) if c[2] == g['basis']), None)
        row = {'t': t, 'key': bk, 'basis': g['basis'], 'year': g['year'], 'period': p, 'scope': g['scope'], 'src': g['src'],
               'rev': rev, 'cogs': cogs}
        if rev:
            row['rev_sum'] = round(rsum, 3)
            row['rev_status'] = 'ok' if rtotal else 'mismatch'
            if rtotal:
                row['rev_total'] = round(rtotal[1], 3)
            elif same:
                row['rev_total'] = round(same[1], 3)
                warns.append(f'KHÔNG KHỚP doanh thu {t} {bk}: tổng dòng {rsum:.1f} ≠ doanh thu thuần {same[1]:.1f}')
            else:
                row['rev_status'] = 'no_total'
                warns.append(f'không có doanh thu thuần để đối chiếu {t} {bk}: tổng dòng {rsum:.1f}')
        if cogs:
            row['cogs_sum'] = round(csum, 3)
            row['cogs_status'] = 'ok' if ctotal else 'no_total'
            if ctotal:
                row['cogs_total'] = round(ctotal[1], 3)
        vr, vg = vnd_sum(t, 'revenue', g['basis'], g['year'], p), vnd_sum(t, 'gross', g['basis'], g['year'], p)
        if vr is not None:
            row['vnd_rev'] = round(vr, 3)
        if vr is not None and vg is not None:
            row['vnd_cogs'] = round(vr - vg, 3)
            if cogs and abs(csum - (vr - vg)) <= max(1.0, abs(vr - vg) * 0.01):
                row['cogs_status'] = 'ok'
                row.setdefault('cogs_total', round(vr - vg, 3))
                row['cogs_check'] = 'vnd'
        if cogs and row.get('cogs_status') != 'ok':
            warns.append(f'giá vốn chưa đối chiếu được {t} {bk}: tổng dòng {csum:.1f}; VNDirect {row.get("vnd_cogs")}')
        out_rows.append(row)

    # ---------- nhóm 5, 7, 4: số dư doanh thu chưa thực hiện, người mua trả tiền trước, diện tích ----------
    bal = []
    for x in rows:
        if x['item_group'] not in ('4', '5', '7') or not x['value'].strip():
            continue
        v = num(x['value'])
        if v is None:
            continue
        unit = x['unit']
        bal.append({'t': x['ticker'], 'period': x['period'], 'ptype': x['period_type'], 'scope': x['report_scope'], 'g': int(x['item_group']),
                    'n': x['item_name'].strip(), 'v': round(v / 1e9, 3) if unit == 'VND' else v, 'unit': 'tỷ đồng' if unit == 'VND' else unit,
                    'page': x['page_or_note'], 'url': x['source_url'], 'note': x['note'][:160]})

    data = {'generated': '2026-12-05', 'unit': 'tỷ đồng', 'cats': [{'id': i, 'label': l, 'color': c} for i, l, c in CATS],
            'rev_cost': out_rows, 'balances': bal}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    OUT.with_suffix('.js').write_text('window.KCN_SEG=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    ok = sum(1 for r in out_rows if r.get('rev_status') == 'ok')
    print(f'{len(out_rows)} nhóm kỳ, {ok} khớp doanh thu thuần, {len(bal)} dòng số dư')
    for w in warns:
        print('!', w)


if __name__ == '__main__':
    sys.exit(main())
