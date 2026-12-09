#!/usr/bin/env python3
"""Dữ liệu tab "05 Kính & gạch" (Vật liệu xây dựng): doanh thu, giá vốn theo nhóm sản phẩm của Viglacera (VGC)
và chỉ tiêu tài chính theo quý của các doanh nghiệp gạch, kính niêm yết.

  python scripts/build_glass_tile_fin.py            # dựng lại từ raw (không cần mạng)
  python scripts/build_glass_tile_fin.py --fetch    # tải lại BCTC quý của nhóm so sánh từ VNDirect finfo rồi dựng

Nguồn (raw, trong data/raw/glass-tile-fin/):
  vgc_notes/<YYYY>Q<n>_<m>M.md  bảng thuyết minh "Doanh thu thuần" và "Giá vốn hàng bán" của BCTC hợp nhất quý VGC,
                                chép nguyên số VND từ bản PDF gốc (ảnh quét; đối chiếu bằng mắt, trang ghi trong file).
                                Cột 1 = kỳ báo cáo (lũy kế từ đầu năm), cột 2 = cột so sánh cùng kỳ năm trước.
  vgc_inventory_note.csv        thuyết minh hàng tồn kho VGC (giá gốc, dự phòng) ở các ngày có trong BCTC bán niên/năm.
  vgc_events.json               thay đổi phạm vi hợp nhất, sự kiện ảnh hưởng so sánh cùng kỳ.
  peers_vndirect.json           BCTC quý của VIT, VHL, TCR, TTC, CVT (VNDirect finfo, VND) — ghi khi chạy --fetch.
  pdf_manifest.json             sha256, số trang của từng PDF (PDF không commit).
Số hợp nhất VGC theo quý dùng lại data/raw/public/fs_xd_full_vndirect.json (pipeline xây dựng sẵn có).

Ra: data/glass-tile-fin.json, data/glass-tile-fin.js (window.GLASS_TILE_FIN) và data/raw/glass-tile-fin/observations.csv.
Quy tắc: nhóm sản phẩm nhận theo tên dòng (không theo số thứ tự thuyết minh); quý riêng = lũy kế − lũy kế kỳ trước,
làm riêng cho doanh thu và giá vốn; LN gộp = DT − GV; biên = LN gộp / DT. Không nội suy, không điền tiếp;
thiếu số thì null kèm lý do. Lỗi kiểm tổng → dừng, giữ bản xuất trước.
"""
import argparse, csv, datetime as dt, hashlib, io, json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/glass-tile-fin'
NOTES = RAW / 'vgc_notes'
OUT_JSON = ROOT / 'data/glass-tile-fin.json'
OUT_JS = ROOT / 'data/glass-tile-fin.js'
OUT_CSV = RAW / 'observations.csv'
PEERS_RAW = RAW / 'peers_vndirect.json'
XD_RAW = ROOT / 'data/raw/public/fs_xd_full_vndirect.json'

FIRST, LAST = (2022, 1), (2026, 3)
UNIT = 'tỷ đồng'
TOL_VND = 2  # sai số làm tròn cho phép khi kiểm tổng (đồng)

SEGMENTS = {
    'glass': 'Kính, gương',
    'tile': 'Gạch ốp lát',
    'clay_brick': 'Gạch, ngói đất sét nung',
    'sanitary': 'Sứ vệ sinh, sen vòi, phụ kiện',
    'other': 'Khác (bao bì, bê tông khí, khoáng sản, hàng & dịch vụ khác, hợp đồng xây dựng)',
    're_property': 'BĐS: bán hàng hóa bất động sản (gồm điều chỉnh tổng mức đầu tư dự án)',
    'kcn_infra': 'KCN: cho thuê đất đã phát triển hạ tầng',
    'kcn_services': 'KCN/KĐT: dịch vụ quản lý, vận hành',
    'unallocated': 'Giá vốn không phân bổ theo nhóm (dự phòng giảm giá tồn kho, hoàn nhập dự phòng sửa chữa lớn)',
}
MATERIALS = ['glass', 'tile', 'clay_brick', 'sanitary']

PEERS = {
    'VIT': {'name': 'CTCP Viglacera Tiên Sơn', 'exchange': 'HNX', 'segment': 'tile', 'status': 'listed',
            'activity': 'Sản xuất, kinh doanh gạch ốp lát (ceramic, granite) tại Bắc Ninh',
            'ownership': 'Công ty con của VGC (VGC sở hữu 51,00% theo BCTC hợp nhất VGC 2024, 6T/2025). Đã nằm trong số hợp nhất VGC — không cộng vào VGC.',
            'consolidated_in': 'VGC',
            'note': 'Từ 30/03/2026 nhận sáp nhập CTCP Viglacera Thăng Long và CTCP Viglacera Hà Nội: số liệu từ Q2/2026 không cùng phạm vi với trước đó.',
            'ownership_source': 'https://mcp.widata.vn/nguon/Afb4pQGHqwIS_a2RxZySbQsw'},
    'VHL': {'name': 'CTCP Viglacera Hạ Long', 'exchange': 'HNX', 'segment': 'clay_brick', 'status': 'listed',
            'activity': 'Sản xuất, kinh doanh gạch ngói đất sét nung (Quảng Ninh)',
            'ownership': 'Công ty con của VGC (VGC sở hữu 50,48% theo BCTC hợp nhất VGC 2024, 6T/2025). Đã nằm trong số hợp nhất VGC — không cộng vào VGC.',
            'consolidated_in': 'VGC', 'note': '',
            'ownership_source': 'https://mcp.widata.vn/nguon/Afb4pQGHqwIS_a2RxZySbQsw'},
    'TTC': {'name': 'CTCP Gạch men Thanh Thanh', 'exchange': 'HNX', 'segment': 'tile', 'status': 'listed',
            'activity': 'Sản xuất gạch ốp lát (KCN Biên Hòa 1, Đồng Nai)',
            'ownership': 'Công ty mẹ là Tổng công ty VLXD số 1 - CTCP (FICO); không thuộc Viglacera (không có trong danh sách công ty con, liên kết của VGC).',
            'consolidated_in': None, 'note': 'Quy mô nhỏ (vốn điều lệ 59,9 tỷ đồng).',
            'ownership_source': 'https://mcp.widata.vn/nguon/AdrFTZeXAQU1CBwwIhO7_Pg'},
    'TCR': {'name': 'CTCP Công nghiệp Gốm sứ Taicera', 'exchange': 'HOSE', 'segment': 'tile', 'status': 'listed',
            'activity': 'Sản xuất gạch ốp lát granite, ceramic (Đồng Nai)',
            'ownership': 'Không thuộc Viglacera (không có trong danh sách công ty con, liên kết của VGC).',
            'consolidated_in': None, 'note': '', 'ownership_source': ''},
    'CVT': {'name': 'CTCP CMC', 'exchange': 'HOSE', 'segment': 'tile', 'status': 'listed',
            'activity': 'Sản xuất gạch ốp lát ceramic, granite (Phú Thọ)',
            'ownership': 'Không thuộc Viglacera (không có trong danh sách công ty con, liên kết của VGC).',
            'consolidated_in': None, 'note': '', 'ownership_source': ''},
}
# VNDirect finfo: (modelType, itemCode)
PEER_ITEMS = {
    'revenue': (2, 21001), 'cogs': (2, 22100), 'gross_profit': (2, 23100), 'op_profit': (2, 23110),
    'npat': (2, 23003), 'npat_parent': (2, 23000), 'inventory_net': (1, 11400), 'inventory_gross': (1, 11410),
    'inventory_provision': (1, 11490), 'cfo': (3, 32000), 'da': (3, 22230),
}
PEER_LABELS = {
    'revenue': 'Doanh thu thuần', 'cogs': 'Giá vốn hàng bán', 'gross_profit': 'Lợi nhuận gộp', 'gross_margin': 'Biên lợi nhuận gộp (%)',
    'op_profit': 'Lợi nhuận thuần từ HĐKD', 'npat': 'LNST (hợp nhất)', 'npat_parent': 'LNST cổ đông công ty mẹ',
    'inventory_net': 'Hàng tồn kho (thuần, cuối kỳ)', 'inventory_gross': 'Hàng tồn kho (giá gốc, cuối kỳ)',
    'inventory_provision': 'Dự phòng giảm giá hàng tồn kho (cuối kỳ, số âm)', 'inventory_finished': 'Thành phẩm tồn kho (cuối kỳ)',
    'cfo': 'Lưu chuyển tiền thuần từ HĐKD (quý riêng)', 'da': 'Khấu hao TSCĐ (LCTT, quý riêng)',
}
VND = 'https://api-finfo.vndirect.com.vn/v4/financial_statements'


def periods():
    y, q = FIRST
    out = []
    while (y, q) <= LAST:
        out.append(f'{y}Q{q}')
        y, q = (y, q + 1) if q < 4 else (y + 1, 1)
    return out


PERIODS = periods()


def to_vnd(s):
    s = s.strip().replace(' ', '')
    if s in ('', '-'):
        return 0 if s == '-' else None
    neg = s.startswith('(') and s.endswith(')')
    s = s.strip('()')
    if not re.fullmatch(r'\d{1,3}(\.\d{3})*', s):
        raise ValueError(f'số không hợp lệ: {s!r}')
    v = int(s.replace('.', ''))
    return -v if neg else v


def ty(v):
    return None if v is None else round(v / 1e9, 6)


# ---------- thuyết minh VGC ----------
SUBTOTAL = re.compile(r'^(doanh thu (thuần )?bán hàng|doanh thu (thuần )?cung cấp dịch vụ|giá vốn bán hàng|giá vốn của hàng h(?:oá|óa), thành phẩm đã bán'
                      r'|giá vốn của hàng h(?:oá|óa) đã bán|giá vốn của dịch vụ đã cung cấp|giá vốn dịch vụ (đã )?cung cấp|doanh thu thuần về bán hàng và cung cấp dịch vụ)$')
DEDUCTION = re.compile(r'giảm trừ doanh thu')


def classify(label):
    t = unicodedata.normalize('NFC', label).lower().strip()
    if t == 'tổng':
        return 'total'
    if SUBTOTAL.match(t):
        return 'subtotal'
    if DEDUCTION.search(t):
        return 'deduction'
    if 'kính, gương' in t:
        return 'glass'
    if 'sứ, sen vòi' in t:
        return 'sanitary'
    if 'gạch ốp lát' in t:
        return 'tile'
    if 'gạch, ngói' in t:
        return 'clay_brick'
    if 'tổng mức đầu tư' in t or ('bất động sản' in t and 'hạ tầng' not in t):
        return 're_property'
    if 'hạ tầng' in t:
        return 'kcn_infra'
    if 'quản lý, vận hành' in t:
        return 'kcn_services'
    if 'dự phòng' in t or 'hoàn nhập' in t:
        return 'unallocated'
    if re.search(r'khác|bao bì|bê tông khí|khoáng sản|tư vấn|hợp đồng xây dựng|thương hiệu|lắp đặt', t):
        return 'other'
    raise ValueError(f'không nhận được nhóm cho dòng: {label!r}')


def parse_note(path):
    head, body = unicodedata.normalize('NFC', path.read_text(encoding='utf-8')).split('\n---\n', 1)
    meta = {}
    for line in head.splitlines():
        if ':' in line:
            k, v = line.split(':', 1)
            meta[k.strip()] = v.strip()
    cols = [c.strip() for c in meta['cols'].split('|')]
    months = int(meta['months'])
    side, rows = None, {'revenue': [], 'cogs': []}
    for line in body.splitlines():
        if line.startswith('## '):
            side = line[3:].strip()
            continue
        if not line.startswith('|'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        label, vals = cells[0], [to_vnd(c) for c in cells[1:3]]
        rows[side].append({'label': label, 'kind': classify(label), 'values': vals})
    return {'file': path.name, 'meta': meta, 'cols': cols, 'months': months, 'rows': rows}


# Bảng thuyết minh gốc tự cộng không khớp dòng Tổng (đã đọc trực tiếp ảnh PDF, số chép đúng).
# Khóa (file, phần, cột) -> chênh lệch đúng bằng VND (tổng dòng chi tiết − Tổng). Lệch khác số này vẫn làm hỏng build.
KNOWN_SOURCE_DIFFS = {
    ('2024Q1_3M.md', 'revenue', 1): 471_441_228,      # Q1/2024: DT thuần bán hàng + DT thuần dịch vụ = 2.639.665.493.567 nhưng dòng Tổng in 2.639.194.052.339
    ('2026Q1_3M.md', 'cogs', 1): -4_115_140_456,      # Q1/2026: 8 dòng giá vốn thiếu 4,12 tỷ so với Tổng in
    ('2026Q1_3M.md', 'cogs', 2): -8_176_842_669,      # cột Q1/2025 trình bày lại: thiếu đúng "giá vốn dịch vụ khác" 8.176.842.670 của BCTC Q1/2025
    ('2026Q2_6M.md', 'cogs', 1): -7_840_513_615,      # 6T/2026: 8 dòng giá vốn thiếu 7,84 tỷ so với Tổng in
    ('2026Q2_6M.md', 'cogs', 2): -21_302_664_687,     # cột 6T/2025 trình bày lại: thiếu 21,30 tỷ so với Tổng in
}


def check_note(doc):
    """Tổng các dòng chi tiết = dòng Tổng (nếu có) cho từng cột; dòng thuần bán hàng = tổng các dòng con khi có."""
    errs = []
    for side, rows in doc['rows'].items():
        for ci in range(2):
            leaf = [r['values'][ci] for r in rows if r['kind'] not in ('total', 'subtotal') and r['values'][ci] is not None]
            tot = [r['values'][ci] for r in rows if r['kind'] == 'total' and r['values'][ci] is not None]
            if tot and abs(sum(leaf) - tot[0]) > TOL_VND:
                if KNOWN_SOURCE_DIFFS.get((doc['file'], side, ci + 1)) == sum(leaf) - tot[0]:
                    continue  # lỗi cộng có sẵn trong BCTC gốc, đã đối chiếu bản PDF; giữ nguyên số báo cáo
                errs.append(f"{doc['file']} {side} cột {ci + 1}: tổng chi tiết {sum(leaf)} ≠ Tổng {tot[0]} (lệch {sum(leaf) - tot[0]})")
    return errs


def note_values(doc, ci):
    """{side: {segment: vnd}} cho cột ci; kèm tổng của thuyết minh."""
    out = {}
    for side, rows in doc['rows'].items():
        seg = {}
        for r in rows:
            v = r['values'][ci]
            if r['kind'] in ('subtotal',) or v is None:
                continue
            if r['kind'] == 'deduction':
                seg['deduction'] = seg.get('deduction', 0) + v
                continue
            seg[r['kind']] = seg.get(r['kind'], 0) + v
        out[side] = seg
    return out


def build_vgc(docs):
    ytd, comp, src = {}, {}, {}
    for d in docs:
        p0, p1 = d['cols']
        ytd[p0], src[p0] = note_values(d, 0), d
        comp[p1] = (note_values(d, 1), d)
    # quý riêng
    seg_ids = list(SEGMENTS)
    segments, obs = {}, []
    for s in seg_ids:
        segments[s] = {'revenue': {}, 'cogs': {}, 'gross_profit': {}, 'gross_margin': {}}
    status, notes = {}, {}

    def ytd_val(p, side, s):
        if p not in ytd:
            return None
        v = ytd[p][side].get(s)
        if v is None and ytd[p][side].get('total') is not None:
            return 0  # nhóm không có dòng trong kỳ đó → 0 theo báo cáo
        return v

    for p in PERIODS:
        y, q = int(p[:4]), int(p[-1])
        prev = f'{y}Q{q - 1}' if q > 1 else None
        for s in seg_ids:
            for side in ('revenue', 'cogs'):
                cur = ytd_val(p, side, s)
                if cur is None:
                    val, st, why = None, 'missing', f'thiếu BCTC hợp nhất {p} (lũy kế)'
                elif q == 1:
                    val, st, why = cur, 'reported', 'Q1: lũy kế 3 tháng = quý'
                else:
                    pv = ytd_val(prev, side, s)
                    if pv is None:
                        val, st, why = None, 'missing', f'thiếu lũy kế {prev} để trừ'
                    else:
                        val, st, why = cur - pv, 'calculated', f'lũy kế {p} − lũy kế {prev}'
                segments[s][side][p] = ty(val)
                status[(s, side, p)] = (st, why)
            r, c = segments[s]['revenue'][p], segments[s]['cogs'][p]
            gp = None if (r is None or c is None) else round(r - c, 6)
            segments[s]['gross_profit'][p] = gp
            segments[s]['gross_margin'][p] = None if (gp is None or not r or r <= 0) else round(gp / r * 100, 4)
    return ytd, comp, src, segments, status


def restatements(ytd, comp):
    out = []
    for p, (vals, d) in sorted(comp.items()):
        if p not in ytd:
            continue
        for side in ('revenue', 'cogs'):
            for s in sorted(set(vals[side]) | set(ytd[p][side])):
                if s in ('total', 'deduction'):
                    continue
                a, b = ytd[p][side].get(s, 0), vals[side].get(s, 0)
                if abs(a - b) >= 1e7:  # ≥ 0,01 tỷ
                    out.append({'period_ytd': p, 'side': side, 'segment': s, 'original': ty(a), 'restated': ty(b),
                                'diff': ty(b - a), 'restated_in': d['meta'].get('doc')})
    return out


# ---------- nhóm so sánh ----------
def fetch_peers():
    import fetch_power_financials as fpf  # dùng lại hàm tải VNDirect của pipeline sẵn có
    fpf.ITEMS = [{'model': m, 'code': c} for m, c in PEER_ITEMS.values()]
    old = json.loads(PEERS_RAW.read_text(encoding='utf-8')) if PEERS_RAW.exists() else {}
    quarter, annual, stale = {}, {}, []
    for t in PEERS:
        try:
            quarter[t], annual[t] = fpf.fetch(t, '2021-01-01')
            if not quarter[t]:
                raise ValueError('không có dữ liệu quý')
        except Exception as e:  # giữ bản trước
            quarter[t] = old.get('quarter', {}).get(t, {})
            annual[t] = old.get('annual', {}).get(t, {})
            stale.append({'ticker': t, 'error': str(e)[:200]})
        print(t, len(quarter[t]), 'quý', file=sys.stderr)
    PEERS_RAW.write_text(json.dumps({'captured': dt.date.today().isoformat(), 'source': 'VNDirect finfo · financial_statements (quý, năm)',
                                     'url': VND, 'unit': 'VND', 'quarter': quarter, 'annual': annual, 'stale': stale},
                                    ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')


def build_peers():
    raw = json.loads(PEERS_RAW.read_text(encoding='utf-8'))
    out = {}
    for t, meta in PEERS.items():
        q = raw['quarter'].get(t, {})
        a = raw['annual'].get(t, {})
        ser, why = {}, {}
        for k, (m, code) in PEER_ITEMS.items():
            ser[k] = {}
            for p in PERIODS:
                v = q.get(p, {}).get(str(code))
                ser[k][p] = ty(v)
                if v is None:
                    why.setdefault(k, {})[p] = 'VNDirect finfo không có số cho kỳ này'
        ser['gross_margin'] = {p: (None if (ser['gross_profit'][p] is None or not ser['revenue'][p] or ser['revenue'][p] <= 0)
                                   else round(ser['gross_profit'][p] / ser['revenue'][p] * 100, 4)) for p in PERIODS}
        ser['inventory_finished'] = {p: None for p in PERIODS}
        why['inventory_finished'] = {p: 'Thành phẩm chỉ có trong thuyết minh hàng tồn kho; chưa trích' for p in PERIODS}
        # kiểm LCTT quý riêng: tổng 4 quý so với năm
        cf_check = []
        for y in sorted({p[:4] for p in PERIODS}):
            qs = [q.get(f'{y}Q{i}', {}).get('32000') for i in range(1, 5)]
            ann = a.get(y, {}).get('32000')
            if None not in qs and ann is not None:
                cf_check.append({'year': y, 'sum_quarters': ty(sum(qs)), 'annual': ty(ann), 'diff': ty(sum(qs) - ann)})
        out[t] = dict(meta, series=ser, null_reasons=why, cfo_year_check=cf_check,
                      source={'name': 'VNDirect finfo (BCTC quý, hợp nhất nếu có công ty con)', 'url': VND, 'captured': raw.get('captured')})
    return out


# ---------- tồn kho ----------
def build_inventory(xd):
    rows = list(csv.DictReader(io.open(RAW / 'vgc_inventory_note.csv', encoding='utf-8')))
    detail = {}
    for r in rows:
        g, pv = int(r['gross_vnd']), int(r['provision_vnd'])
        detail.setdefault(r['item'], {})[r['date']] = {'gross': ty(g), 'provision': ty(pv), 'net': ty(g + pv),
                                                       'source': r['doc'], 'source_page': r['source_page'], 'source_url': r['source_url'],
                                                       'note': r['note'] or None}
    vq = xd['quarter'].get('VGC', {})
    total_net = {p: ty(vq.get(p, {}).get('11400')) for p in PERIODS}
    qend = {'1': '03-31', '2': '06-30', '3': '09-30', '4': '12-31'}
    dates = [f"{p[:4]}-{qend[p[-1]]}" for p in PERIODS]
    have = sorted({d for it in detail.values() for d in it if d in dates})
    return {'vgc': {'total_net_quarter': total_net, 'total_net_source': 'BCTC hợp nhất quý VGC qua VNDirect finfo (mã 11400)',
                    'detail': detail, 'detail_items': {
                        'in_transit': 'Hàng mua đang đi đường', 'raw_materials': 'Nguyên liệu, vật liệu', 'tools': 'Công cụ, dụng cụ',
                        'wip_total': 'Chi phí SXKD dở dang (tổng)', 'wip_materials': 'Dở dang: kính, sứ, sen vòi, khác (VLXD)',
                        'wip_real_estate': 'Dở dang: bất động sản, xây dựng', 'finished_total': 'Thành phẩm (tổng)',
                        'finished_materials': 'Thành phẩm: kính, sứ, sen vòi, khác (VLXD)', 'finished_real_estate': 'Thành phẩm: bất động sản, xây dựng',
                        'merchandise': 'Hàng hóa', 'consigned': 'Hàng gửi bán', 'total': 'Tổng hàng tồn kho'},
                    'detail_dates_in_range': have,
                    'detail_missing_dates': [d for d in dates if d not in have],
                    'detail_missing_reason': 'Chỉ trích thuyết minh tồn kho từ BCTC bán niên/năm (ngày 30/06, 31/12 có trong kho tài liệu); '
                                             'thuyết minh tồn kho của BCTC quý 1, 3 và một số kỳ chưa trích — để null, không nội suy.'},
            'peers_source': 'Xem peers[ticker].series.inventory_*'}


# ---------- độ phủ ----------
def tier(pct):
    return 'A' if pct >= 100 else 'B' if pct >= 95 else 'C' if pct >= 80 else 'D'


def coverage_of(series_id, values, reasons=None):
    avail = [p for p in PERIODS if values.get(p) is not None]
    miss = [p for p in PERIODS if values.get(p) is None]
    pct = round(len(avail) / len(PERIODS) * 100, 1)
    c = {'series_id': series_id, 'start': avail[0] if avail else None, 'end': avail[-1] if avail else None,
         'expected': len(PERIODS), 'available': len(avail), 'missing': miss, 'coverage_pct': pct, 'tier': tier(pct)}
    if reasons and miss:
        c['missing_reasons'] = {p: reasons.get(p) for p in miss}
    return c


def main():
    sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--fetch', action='store_true', help='tải lại BCTC nhóm so sánh từ VNDirect')
    a = ap.parse_args()
    sys.path.insert(0, str(ROOT / 'scripts'))
    if a.fetch:
        fetch_peers()

    docs = [parse_note(p) for p in sorted(NOTES.glob('*.md'))]
    errs = [e for d in docs for e in check_note(d)]
    seen = {}
    for d in docs:
        if d['cols'][0] in seen:
            errs.append(f"trùng kỳ {d['cols'][0]}: {seen[d['cols'][0]]} và {d['file']}")
        seen[d['cols'][0]] = d['file']
    if errs:
        print('LỖI KIỂM SỐ — giữ bản xuất trước:\n  ' + '\n  '.join(errs), file=sys.stderr)
        return 1

    manifest = json.loads((RAW / 'pdf_manifest.json').read_text(encoding='utf-8'))
    murl = {f['period']: f for f in manifest['files']}
    ytd, comp, src, segments, status = build_vgc(docs)

    xd = json.loads(XD_RAW.read_text(encoding='utf-8'))
    vq = xd['quarter'].get('VGC', {})
    consolidated = {k: {p: ty(vq.get(p, {}).get(code)) for p in PERIODS}
                    for k, code in (('revenue', '21001'), ('cogs', '22100'), ('gross_profit', '23100'),
                                    ('op_profit', '23110'), ('npat', '23003'), ('npat_parent', '23000'),
                                    ('cfo', '32000'), ('da', '22230'), ('inventory_net', '11400'))}
    consolidated['gross_margin'] = {p: (None if not consolidated['revenue'][p] or consolidated['gross_profit'][p] is None
                                        else round(consolidated['gross_profit'][p] / consolidated['revenue'][p] * 100, 4)) for p in PERIODS}

    # tổng thuyết minh theo quý (lũy kế trừ)
    note_tot = {'revenue': {}, 'cogs': {}}
    for side in note_tot:
        for p in PERIODS:
            y, q = int(p[:4]), int(p[-1])
            def tot(pp):
                return sum(v for k, v in ytd[pp][side].items() if k not in ('total',)) if pp in ytd else None
            cur = tot(p)
            prev = tot(f'{y}Q{q - 1}') if q > 1 else 0
            note_tot[side][p] = None if cur is None or prev is None else ty(cur - prev)

    reconcile = {}
    for p in PERIODS:
        rec = {}
        for side in ('revenue', 'cogs'):
            segsum = sum(v for s in SEGMENTS for v in [segments[s][side][p]] if v is not None) if note_tot[side][p] is not None else None
            mats = [segments[s][side][p] for s in MATERIALS]
            is_v = consolidated[side][p]
            rec[side] = {'note_total': note_tot[side][p],
                         'segments_sum': None if segsum is None else round(segsum, 6),
                         'materials_4_sum': None if None in mats else round(sum(mats), 6),
                         'income_statement': is_v,
                         'diff_note_vs_income_statement': None if note_tot[side][p] is None or is_v is None else round(note_tot[side][p] - is_v, 6)}
        rec['note'] = ('Thuyết minh theo nhóm là số hợp nhất sau loại trừ nội bộ, nên tổng các nhóm = tổng thuyết minh = doanh thu/giá vốn '
                       'trên báo cáo KQKD; chênh lệch còn lại (nếu có) do số trên VNDirect lấy từ bản trình bày lại.')
        reconcile[p] = rec

    # kiểm điểm chốt (9T2025, 9T2026) — từ cột kỳ báo cáo của BCTC Q3/2026 và Q3/2025
    checkpoint = {}
    expected = {'glass': (1417.8, 2109.4, -2.3, 8.8), 'tile': (2736.9, 3075.2, 19.1, 19.1),
                'clay_brick': (854.8, 730.0, 17.7, 19.6), 'sanitary': (782.2, 983.6, 32.6, 33.6)}
    for s, (r25, r26, m25, m26) in expected.items():
        got = {}
        for y, p in (('9M2025', '2025Q3'), ('9M2026', '2026Q3')):
            r, c = ytd[p]['revenue'][s], ytd[p]['cogs'][s]
            got[y] = {'revenue': ty(r), 'cogs': ty(c), 'gross_margin_pct': round((r - c) / r * 100, 2)}
        ok = (round(got['9M2025']['revenue'], 1) == r25 and round(got['9M2026']['revenue'], 1) == r26
              and round(got['9M2025']['gross_margin_pct'], 1) == m25 and round(got['9M2026']['gross_margin_pct'], 1) == m26)
        checkpoint[s] = dict(got, expected={'revenue_9M2025': r25, 'revenue_9M2026': r26, 'margin_9M2025': m25, 'margin_9M2026': m26}, match=ok)
    if not all(v['match'] for v in checkpoint.values()):
        print('LỖI: điểm chốt 9T2025/9T2026 không khớp', json.dumps(checkpoint, ensure_ascii=False), file=sys.stderr)
        return 1

    events = json.loads((RAW / 'vgc_events.json').read_text(encoding='utf-8'))
    peers = build_peers()
    inventory = build_inventory(xd)

    # độ phủ
    cov = []
    for s in SEGMENTS:
        for ind in ('revenue', 'cogs', 'gross_profit', 'gross_margin'):
            reasons = {p: status.get((s, 'revenue' if ind != 'cogs' else 'cogs', p), ('', ''))[1] for p in PERIODS}
            if ind == 'gross_margin':
                for p in PERIODS:
                    if segments[s]['gross_margin'][p] is None and segments[s]['revenue'][p] is not None:
                        reasons[p] = 'doanh thu ≤ 0 — không tính biên'
            cov.append(coverage_of(f'vgc.{s}.{ind}', segments[s][ind], reasons))
    for k in consolidated:
        cov.append(coverage_of(f'vgc.consolidated.{k}', consolidated[k]))
    for t, pr in peers.items():
        for k, v in pr['series'].items():
            cov.append(coverage_of(f'peers.{t}.{k}', v, pr['null_reasons'].get(k)))
    inv_vals = {p: (1 if f"{p[:4]}-{ {'1': '03-31', '2': '06-30', '3': '09-30', '4': '12-31'}[p[-1]] }" in inventory['vgc']['detail_dates_in_range'] else None) for p in PERIODS}
    cov.append(coverage_of('inventory.vgc.detail (finished_materials, raw_materials, wip, merchandise, provision)', inv_vals,
                           {p: inventory['vgc']['detail_missing_reason'] for p in PERIODS}))

    # quan sát gốc (CSV)
    obs = []
    for d in docs:
        m = d['meta']
        mf = murl.get(d['cols'][0], {})
        url = mf.get('url') or m.get('source_url') or m.get('wi_link')
        for ci, colp in enumerate(d['cols']):
            if not colp:
                continue
            vals = note_values(d, ci)
            for side in ('revenue', 'cogs'):
                for s, v in sorted(vals[side].items()):
                    obs.append({'series_id': f'vgc.{s}.{side}.ytd', 'period': colp, 'company': 'VGC', 'segment': s, 'indicator': side,
                                'value': ty(v), 'unit': UNIT, 'basis': f"ytd{d['months']}m", 'source_name': m.get('doc'),
                                'source_url': url, 'publication_date': m.get('publication_date', ''), 'source_page': m.get('source_page'),
                                'source_table': 'Thuyết minh Doanh thu thuần' if side == 'revenue' else 'Thuyết minh Giá vốn hàng bán',
                                'observation_status': 'reported' if ci == 0 else 'reported_comparative',
                                'notes': ('cột so sánh (năm trước) trong báo cáo này' if ci == 1 else '') + ('; ' + m['note'] if m.get('note') else '')})
    for s in SEGMENTS:
        for side in ('revenue', 'cogs'):
            for p in PERIODS:
                st, why = status[(s, side, p)]
                d = src.get(p)
                obs.append({'series_id': f'vgc.{s}.{side}.quarter', 'period': p, 'company': 'VGC', 'segment': s, 'indicator': side,
                            'value': segments[s][side][p], 'unit': UNIT, 'basis': 'quarter', 'source_name': d['meta'].get('doc') if d else '',
                            'source_url': (murl.get(p) or {}).get('url', ''), 'publication_date': d['meta'].get('publication_date', '') if d else '',
                            'source_page': d['meta'].get('source_page') if d else '', 'source_table': 'Thuyết minh Doanh thu/Giá vốn',
                            'observation_status': st, 'notes': why})
    for t, pr in peers.items():
        for k, v in pr['series'].items():
            if k in ('gross_margin', 'inventory_finished'):
                continue
            for p in PERIODS:
                obs.append({'series_id': f'peers.{t}.{k}', 'period': p, 'company': t, 'segment': pr['segment'], 'indicator': k,
                            'value': v[p], 'unit': UNIT, 'basis': 'quarter' if k not in ('inventory_net', 'inventory_gross', 'inventory_provision') else 'end_of_period',
                            'source_name': 'VNDirect finfo financial_statements', 'source_url': VND, 'publication_date': '',
                            'source_page': '', 'source_table': f'model {PEER_ITEMS[k][0]} item {PEER_ITEMS[k][1]}',
                            'observation_status': 'reported' if v[p] is not None else 'missing', 'notes': ''})
    fields = ['series_id', 'period', 'company', 'segment', 'indicator', 'value', 'unit', 'basis', 'source_name', 'source_url',
              'publication_date', 'source_page', 'source_table', 'observation_status', 'notes']
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=fields, lineterminator='\n')
    w.writeheader()
    for o in obs:
        w.writerow({k: ('' if o.get(k) is None else o.get(k)) for k in fields})
    OUT_CSV.write_text(buf.getvalue(), encoding='utf-8', newline='\n')

    sources = []
    for d in docs:
        p = d['cols'][0]
        mf = murl.get(p, {})
        sources.append({'period_ytd': p, 'months': d['months'], 'doc': d['meta'].get('doc'), 'url': mf.get('url') or d['meta'].get('source_url'),
                        'alt_url_company_site': mf.get('alt_url_company_site'), 'wi_link': d['meta'].get('wi_link'),
                        'sha256': mf.get('sha256'), 'pages': mf.get('pages'), 'source_page': d['meta'].get('source_page'),
                        'publication_date': d['meta'].get('publication_date') or None, 'verified': d['meta'].get('verified'),
                        'raw_file': f'data/raw/glass-tile-fin/vgc_notes/{d["file"]}'})

    payload = {
        'schema': 1, 'unit': UNIT, 'periods': PERIODS,
        'method': {'quarter': 'Q1 = lũy kế 3 tháng (reported); Q2..Q4 = lũy kế kỳ − lũy kế kỳ trước, tính riêng doanh thu và giá vốn (calculated)',
                   'gross_profit': 'doanh thu − giá vốn (giữ số âm)', 'gross_margin': 'LN gộp / doanh thu × 100; null khi doanh thu ≤ 0',
                   'ytd_source': 'cột kỳ báo cáo của BCTC hợp nhất quý (Q1, Q2, Q3, Q4) — cùng cách trình bày "doanh thu thuần" theo nhóm; '
                                 'không dùng BCTC bán niên soát xét vì doanh thu nhóm ở đó là trước giảm trừ',
                   'segment_mapping': 'nhận theo tên dòng thuyết minh (không theo số thứ tự)'},
        'vgc': {
            'segment_labels': SEGMENTS, 'materials_segments': MATERIALS,
            'segments': segments,
            'segment_status': {s: {side: {p: status[(s, side, p)][0] for p in PERIODS} for side in ('revenue', 'cogs')} for s in SEGMENTS},
            'ytd': {p: {side: {s: ty(v) for s, v in sorted(ytd[p][side].items())} for side in ('revenue', 'cogs')} for p in sorted(ytd)},
            'consolidated': consolidated,
            'consolidated_source': {'name': 'BCTC hợp nhất quý VGC qua VNDirect finfo', 'raw': 'data/raw/public/fs_xd_full_vndirect.json',
                                    'captured': xd.get('captured')},
            'reconcile': reconcile,
            'restatements': restatements(ytd, comp),
            'checkpoint_9m': checkpoint,
            'events': events,
            'source_inconsistencies': [{'file': f, 'side': sd, 'column': c, 'detail_minus_total_vnd': v}
                                       for (f, sd, c), v in KNOWN_SOURCE_DIFFS.items()],
            'limitations': [
                'Thuyết minh gốc Q1/2024 (doanh thu), Q1/2026 và 6T/2026 (giá vốn, cả cột so sánh) tự cộng không khớp dòng Tổng; số từng nhóm giữ nguyên như BCTC, chênh lệch ghi ở source_inconsistencies và hiện ra trong reconcile.',
                'Nhóm "other" đổi phạm vi theo năm: Q2/2023 tách bao bì, bê tông khí, khoáng sản; từ 2026 gộp cả dịch vụ khác và hợp đồng xây dựng. Không dùng để so sánh cùng kỳ.',
                'Giá vốn không phân bổ (dự phòng giảm giá tồn kho; hoàn nhập dự phòng sửa chữa lớn lò kính 274,99 tỷ Q4/2025) nằm ở nhóm "unallocated", không cộng vào nhóm kính trong segments.',
                'Một số kỳ được trình bày lại ở báo cáo năm sau (xem restatements); chuỗi quý dùng số gốc của từng kỳ báo cáo.',
                'Từ 05/06/2025 mảng kính gồm VFG (Kính nổi Việt Nam): tăng trưởng cùng kỳ Q2/2025–Q2/2026 không cùng phạm vi.',
            ],
        },
        'peers': peers,
        'inventory': inventory,
        'coverage': cov,
        'sources': {'vgc_notes': sources, 'pdf_manifest': 'data/raw/glass-tile-fin/pdf_manifest.json',
                    'peers': {'name': 'VNDirect finfo', 'url': VND, 'raw': 'data/raw/glass-tile-fin/peers_vndirect.json'},
                    'observations_csv': 'data/raw/glass-tile-fin/observations.csv'},
    }
    body = json.dumps(payload, ensure_ascii=False, sort_keys=False, separators=(',', ':'))
    digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:16]
    old = json.loads(OUT_JSON.read_text(encoding='utf-8')) if OUT_JSON.exists() else {}
    built = old.get('built_at') if old.get('content_hash') == digest else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    payload = {'built_at': built, 'content_hash': digest, **payload}
    text = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(text + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.GLASS_TILE_FIN = ' + text + ';\n', encoding='utf-8', newline='\n')
    print(f'{OUT_JSON.relative_to(ROOT)}: {len(docs)} BCTC VGC, {len(peers)} mã so sánh, {len(obs)} quan sát; hash {digest}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
