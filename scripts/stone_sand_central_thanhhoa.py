#!/usr/bin/env python3
"""Thanh Hóa: giá đá/cát theo mỏ từ trang công khai giá VLXD của Sở XD (giavlxd.thanhhoa.gov.vn).

Trang chủ liệt kê ~700 dòng giá doanh nghiệp/mỏ tự kê khai (Sở công khai), chia 14+ trang (?page=N).
Mỗi dòng có data-* (tên vật liệu, giá VNĐ/m3, nơi sản xuất, điều kiện giao, ghi chú "Giá từ ngày ...").
Trang chỉ có giá HIỆN HÀNH (không lưu lịch sử, Wayback chưa lưu) nên mỗi lần chạy ghi một ảnh chụp:
frequency=D, period=ngày tải. Chạy định kỳ (ví dụ hằng tháng) để tích lũy chuỗi.

    python -I scripts/stone_sand_central_thanhhoa.py --html-dir <thư mục chứa p1.html..pN.html đã tải>
    python -I scripts/stone_sand_central_thanhhoa.py --fetch --html-dir <thư mục trống>   # tự tải rồi parse
Không ghi tên/điện thoại chủ doanh nghiệp (data-company-owner-name, data-company-tel).
"""
import argparse
import html
import re
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stone_sand_central_common import UA, make_row, num, save_obs, load_manifest, save_manifest, sha256  # noqa: E402

BASE = 'https://giavlxd.thanhhoa.gov.vn'
MAT = {
    'Đá 1x2': ('STONE', 'da_1x2'), 'Đá 2x4': ('STONE', 'da_2x4'), 'Đá 4x6': ('STONE', 'da_4x6'),
    'Đá 0.5': ('STONE', 'da_0x5'), 'Đá mạt': ('STONE', 'da_mat'), 'Đá hộc': ('STONE', 'da_hoc'),
    'Cấp phối đá dăm loại 1': ('STONE', 'cap_phoi_loai1'), 'Cấp phối đá dăm loại 2': ('STONE', 'cap_phoi_loai2'),
    'Cát nghiền': ('SAND', 'cat_nghien'), 'Cát bê tông': ('SAND', 'cat_be_tong'), 'Cát xây trát': ('SAND', 'cat_xay_to'),
    'Đất san lấp': ('SAND', 'dat_san_lap'),
}
SKIP = {'Đất đá thải', 'Đất san lấp đạt K90', 'Đất san lấp đạt K95', 'Đất san lấp đạt K98'}


def fetch(d):
    d.mkdir(parents=True, exist_ok=True)
    p, last = 1, 1
    while p <= last:
        out = d / f'p{p}.html'
        subprocess.run(['curl', '-sfL', '-m', '60', '-A', UA, '-o', str(out), f'{BASE}?page={p}'], check=True)
        t = out.read_text(encoding='utf-8', errors='ignore')
        pages = [int(x) for x in re.findall(r'\?page=(\d+)"', t)]
        last = max([last] + pages)
        p += 1
        time.sleep(1.2)


def delivery(t):
    s = t.lower()
    if 'phương tiện' in s and 'mỏ' in s:
        return 'trên phương tiện bên mua tại mỏ'
    if 'mỏ' in s:
        return 'tại mỏ'
    if 'xưởng' in s:
        return 'tại xưởng sản xuất'
    if 'phương tiện' in s or 'bên mua' in s:
        return 'trên phương tiện bên mua (không nêu tại mỏ)'
    return 'không nêu'


def vat(*txt):
    s = ' '.join(txt).lower()
    if re.search(r'(chưa|không)\s*(bao gồm|gồm|có)?\s*(thuế\s*)?(vat|gtgt)', s):
        return 'chưa VAT'
    if re.search(r'(đã|có)\s*(bao gồm|gồm)?\s*(thuế\s*)?(vat|gtgt)', s):
        return 'có VAT'
    return 'không nêu'


def parse(d, retrieved):
    rows, docs = [], {}
    for f in sorted(d.glob('p*.html'), key=lambda p: int(re.sub(r'\D', '', p.stem) or 0)):
        t = f.read_text(encoding='utf-8', errors='ignore')
        page = int(re.sub(r'\D', '', f.stem))
        url = f'{BASE}?page={page}' if page > 1 else BASE
        docs[f'thanh_hoa-giavlxd-{retrieved}-p{page}'] = {'url': url, 'published_at': '', 'sha256': sha256(f),
                                                          'pages': 1, 'bytes': f.stat().st_size, 'text_layer': 'html',
                                                          'status': 'ok', 'retrieved_at': retrieved,
                                                          'note': 'Ảnh chụp trang công khai giá hiện hành (không lưu lịch sử)'}
        for tag in re.findall(r'<tr class="btn-view-detail"(.*?)>', t, re.S):
            a = {k: html.unescape(v).strip() for k, v in re.findall(r'(data-[\w-]+)="([^"]*)"', tag)}
            name = a.get('data-material-name', '')
            if name in SKIP or name not in MAT:
                continue
            v = num(a.get('data-price', ''))
            if v is None:
                continue
            grp, mtype = MAT[name]
            company = a.get('data-company-name', '')
            place = a.get('data-place', '')
            cond = a.get('data-condition', '')
            note = a.get('data-note', '')
            tr = a.get('data-transport', '')
            r = make_row(
                'sxd_thanh_hoa_giavlxd', material_group=grp, material_type=mtype, product_specification=name,
                frequency='D', period=retrieved, value=v, original_value=a.get('data-price'), original_unit='VNĐ/m3',
                province='Thanh Hóa', geography_version='post_2025_07', mine_name=place, supplier_name=company,
                price_type='giá bán doanh nghiệp kê khai', delivery_terms=delivery(tr), vat_status=vat(note, cond, tr),
                source_name='Sở Xây dựng Thanh Hóa - Trang công khai thông tin giá VLXD (giavlxd.thanhhoa.gov.vn)',
                source_url=url, source_page=f'page={page}', published_at='', retrieved_at=retrieved,
                data_status='reported_market_quote', verification='html',
                notes='; '.join(x for x in [f'điều kiện giao gốc: {tr}' if tr and tr != '—' else '',
                                            f'ghi chú: {note}' if note and note != '—' else '',
                                            f'điều kiện thương mại: {cond}' if cond and cond not in ('—', 'Không có') else '',
                                            'còn hàng' if a.get('data-in-stock') == '1' else 'hết hàng',
                                            'giá hiện hành tại ngày tải; period = ngày tải'] if x))
            rows.append(r)
    return rows, docs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--html-dir', required=True, type=Path)
    ap.add_argument('--fetch', action='store_true')
    ap.add_argument('--date', help='ngày tải (YYYY-MM-DD), mặc định hôm nay')
    a = ap.parse_args()
    import datetime as dt
    retrieved = a.date or dt.date.today().isoformat()
    if a.fetch:
        fetch(a.html_dir)
    rows, docs = parse(a.html_dir, retrieved)
    # cùng nhà cung cấp/mỏ/quy cách có thể kê nhiều dòng (khác điều kiện thương mại): record_id phân biệt bằng ghi chú
    seen = {}
    for r in rows:
        k = r['record_id']
        if k in seen:
            r['record_id'] = k + '-' + str(sum(1 for x in seen if x.startswith(k)))
            r['use_in_chain'] = 'no'
            r['notes'] += '; trùng series với dòng khác cùng ngày (khác điều kiện thương mại) - không đưa vào chuỗi'
        seen[r['record_id']] = 1
    m = load_manifest()
    m['docs'].update(docs)
    save_manifest(m)
    n = save_obs(rows)
    print(f'Thanh Hóa: {len(rows)} dòng, tổng obs_central = {n}')


if __name__ == '__main__':
    main()
