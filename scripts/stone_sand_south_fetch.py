#!/usr/bin/env python3
"""Giá đá/cát phía Nam - lớp raw: tải và tách bảng "giá bán VLXD tại mỏ" của Sở Xây dựng Đồng Nai.

Nguồn tự động: https://sxd.dongnai.gov.vn/vi/news/gia-vlxd-nhan-cong-may-thi-cong/ (chuyên mục công khai, NukeViet).
  - Từ 04/2025 Sở XD Đồng Nai công bố riêng hằng tháng "giá (bán) vật liệu xây dựng tại (các) mỏ": bảng PDF có lớp chữ,
    cột STT | Nơi bán (mỏ) | Tên vật liệu | [Tỷ trọng] | ĐVT | Đơn giá chưa VAT | Nhà sản xuất | Ghi chú (ô gộp).
  - Script này: (1) quét chuyên mục, (2) tải file đính kèm (PDF/ZIP) vào thư mục cache (KHÔNG commit),
    (3) tách từng dòng giá bằng hình học bảng (pdfplumber: dải giữa các đường kẻ ngang cắt qua từng cột gộp),
    (4) ghi data/raw/stone-sand/south_dn_mine_extracted.csv + cập nhật south_docs.json (url, sha256, số trang, ngày đăng).
  - Không tạo số cho kỳ không có văn bản; không nội suy. Bảng tách được đối chiếu với bản Excel đi kèm (T4/2025: 226/226 dòng khớp)
    và soát ảnh trang theo mẫu; dòng nào bất thường để build gắn use_in_chain=no.
Các nguồn khác (Bình Dương qua Wayback, Đồng Nai 2020-2021 bản scan) là ảnh scan: đọc bằng mắt, chép vào south_transcribed.txt.

    python -I scripts/stone_sand_south_fetch.py --cache <dir>               # quét + tải + tách các văn bản trong DN_MINE_DOCS
    python -I scripts/stone_sand_south_fetch.py --cache <dir> --list-new    # chỉ liệt kê bài "tại mỏ" mới chưa có trong DN_MINE_DOCS
Sau đó chạy scripts/stone_sand_south_build.py để dựng obs_south.csv.
"""
import argparse
import csv
import datetime as dt
import hashlib
import html
import json
import re
import subprocess
import sys
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/stone-sand'
DOCS = RAW / 'south_docs.json'
EXTRACTED = RAW / 'south_dn_mine_extracted.csv'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
DN_BASE = 'https://sxd.dongnai.gov.vn'
DN_CAT = DN_BASE + '/vi/news/gia-vlxd-nhan-cong-may-thi-cong/'

# Văn bản "giá bán tại mỏ" của Sở XD Đồng Nai đã kiểm (post id -> kỳ, lần, mẫu tên file bảng trong zip).
# revision: 0 = bản gốc của tháng; 1,2,3 = điều chỉnh lần n (bản cuối cùng của tháng được dùng cho chuỗi).
DN_MINE_DOCS = {
    4343: ('2025-04', 0, r'1525-.*\.pdf$'),
    4413: ('2025-05', 0, None),
    12260: ('2025-08', 0, None),
    12394: ('2025-10', 0, r'4849-.*\.pdf$'),
    12832: ('2026-01', 0, None),
    13020: ('2026-02', 0, None),
    13096: ('2026-03', 0, r'2627-.*\.pdf$'),
    13185: ('2026-04', 0, None),
    13168: ('2026-04', 1, None),
    13233: ('2026-04', 2, None),
    13273: ('2026-04', 3, None),
    13316: ('2026-05', 0, None),
    13380: ('2026-06', 0, None),
    13488: ('2026-06', 2, None),
    13599: ('2026-07', 0, None),
    13805: ('2026-09', 0, r'(?i)GI.*TH.*9-2026\.pdf'),
    13964: ('2026-10', 0, r'Bang_cong_bo_gia.*\.pdf$'),
    14012: ('2026-11', 0, r'Bang_cong_bo_gia.*\.pdf$'),
}
MINE_SLUG = re.compile(r'(tai-cac-mo|tai-mo)')


def now():
    return dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def curl(url, out=None):
    args = ['curl', '-sfL', '-m', '300', '-A', UA]
    if out:
        args += ['-o', str(out)]
    args.append(url)
    r = subprocess.run(args, capture_output=True)
    time.sleep(1.2)
    if r.returncode:
        raise RuntimeError(f'curl {r.returncode} {url}')
    return r.stdout.decode('utf-8', 'replace') if out is None else None


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for c in iter(lambda: f.read(1 << 20), b''):
            h.update(c)
    return h.hexdigest()


def crawl(max_pages=12):
    posts = {}
    for p in range(1, max_pages + 1):
        url = DN_CAT if p == 1 else f'{DN_CAT}page-{p}/'
        try:
            t = curl(url)
        except RuntimeError:
            break
        found = re.findall(r'href="/vi/news/gia-vlxd-nhan-cong-may-thi-cong/([^"]+?-(\d+)\.html)"', t)
        if not found:
            break
        for slug, pid in found:
            posts[int(pid)] = slug
    return posts


def post_files(slug):
    t = curl(f'{DN_CAT}{slug}')
    m = re.search(r'(\d{2}/\d{2}/\d{4} \d{2}:\d{2})', t)
    posted = m.group(1) if m else ''
    files = [(html.unescape(a), n) for a, n in re.findall(r'<a href="([^"]+)" title="Tập tin ([^"]+)" download', t)]
    if not files:
        files = [(a, a.split('/')[-1]) for a in sorted(set(re.findall(r'href="(/uploads/sxd/news/[^"]+)"', t)))]
    return posted, [(a if a.startswith('http') else DN_BASE + a, n.strip()) for a, n in files]


# ---------------------------------------------------------------- table parser
def _clean(x):
    return re.sub(r'\s+', ' ', x or '').strip()


NUM = re.compile(r'^\d{1,3}(?:[.,]\d{3})+(?:,\d+)?$|^\d+$')
ROLE = [('stt', r'^STT'), ('noiban', r'^Nơi bán'), ('ten', r'^Tên vật'), ('tytrong', r'^Tỷ trọng'), ('dvt', r'^Đơn vị'),
        ('gia', r'^(Đơn giá|gồm thuế)'), ('nsx', r'^Nhà sản'), ('ghichu', r'^Ghi chú')]


def _dark(r):
    c = r.get('non_stroking_color')
    if isinstance(c, (list, tuple)):
        c = sum(c) / len(c) if c else 1
    return c is not None and c < 0.5


def parse_mine_pdf(path):
    """Trả về list dòng giá: page, stt, noiban, ten, dvt, gia, tytrong, nsx, ghichu (ô gộp đã điền xuống từng dòng)."""
    import pdfplumber
    out = []
    cols = None
    with pdfplumber.open(path) as pdf:
        for pi, pg in enumerate(pdf.pages):
            for tb in pg.find_tables():
                hdr_bottom = None
                for r in tb.rows:
                    cs = [c for c in r.cells if c]
                    ts = [_clean(pg.crop(c).extract_text()) for c in cs]
                    if any(t.startswith('Nơi bán') for t in ts):
                        cols = {}
                        for c, t in zip(cs, ts):
                            for role, rx in ROLE:
                                if re.match(rx, t):
                                    cols[role] = (c[0], c[2])
                        hdr_bottom = max(c[3] for c in cs)
                        break
                if not cols or 'gia' not in cols or 'ten' not in cols:
                    continue
                top = hdr_bottom or tb.bbox[1]
                thin = [(r['top'], r['x0'], r['x1']) for r in pg.rects if r['bottom'] - r['top'] < 1.6 and _dark(r)]
                thin += [(l['top'], l['x0'], l['x1']) for l in pg.lines if abs(l['top'] - l['bottom']) < 1]

                def bands(role):
                    a, b = cols[role]
                    c = (a + b) / 2
                    ys = sorted(y for y, x0, x1 in thin if x0 <= c <= x1 and top - 2 <= y <= tb.bbox[3] + 2)
                    yy = []
                    for y in [top] + ys + [tb.bbox[3]]:
                        if not yy or y - yy[-1] > 2:
                            yy.append(y)
                    return [(yy[i], yy[i + 1]) for i in range(len(yy) - 1)]

                B = {k: bands(k) for k in cols if k != 'gia'}
                subhdr = {}

                def ctext(role, y0, y1):
                    if role not in cols:
                        return ''
                    a, b = cols[role]
                    return _clean(pg.crop((a + 0.5, y0 + 0.5, b - 0.5, y1 - 0.5)).extract_text())

                def btext(role, y):
                    if role not in cols:
                        return '', None
                    for y0, y1 in B[role]:
                        if y0 <= y <= y1:
                            return ctext(role, y0, y1), (y0, y1)
                    return '', None

                for (y0, y1) in B['ten']:
                    if y1 - y0 < 4:
                        continue
                    ten, gia = ctext('ten', y0, y1), ctext('gia', y0, y1).replace(' ', '')
                    if not ten:
                        continue
                    yc = (y0 + y1) / 2
                    if not gia:  # dòng tiêu đề con trong khối mỏ (vd "Đá Khu A"): gắn vào quy cách các dòng sau
                        hb = btext('noiban', yc)[1]
                        subhdr[(pi, hb)] = ten
                        continue
                    if not NUM.match(gia):
                        continue
                    rec = {'page': pi + 1, 'ten': ten, 'gia': gia, 'tytrong': ctext('tytrong', y0, y1)}
                    hb = btext('noiban', yc)[1]
                    if (pi, hb) in subhdr:
                        rec['ten'] = f'{ten} ({subhdr[(pi, hb)]})'
                    for role in ('stt', 'noiban', 'dvt', 'nsx', 'ghichu'):
                        t, bb = btext(role, yc)
                        rec[role] = t
                        rec['_' + role] = (pi + 1, round(bb[0], 1)) if bb else None
                        rec['_' + role + '_top'] = bool(bb and abs(bb[0] - top) < 3)
                        rec['_' + role + '_bot'] = bool(bb and abs(bb[1] - tb.bbox[3]) < 3)
                    out.append(rec)
    # ô gộp bị ngắt trang: dải chạm đáy bảng trang trước nối với dải chạm đỉnh bảng trang sau (khi không mâu thuẫn STT/Nơi bán)
    for role in ('stt', 'noiban', 'dvt', 'nsx', 'ghichu'):
        groups = []
        for r in out:
            if groups and groups[-1][0] == r['_' + role]:
                groups[-1][1].append(r)
            else:
                groups.append((r['_' + role], [r]))
        for i in range(len(groups) - 1):
            g, h = groups[i][1], groups[i + 1][1]
            a_s, b_s, a_n, b_n = g[-1]['stt'], h[0]['stt'], g[-1]['noiban'], h[0]['noiban']
            same = (not b_s or not a_s or a_s == b_s) and (not b_n or not a_n or a_n == b_n)
            if g[-1]['_' + role + '_bot'] and h[0]['_' + role + '_top'] and h[0]['page'] == g[-1]['page'] + 1 and same:
                txt = _clean(g[0][role] + ' ' + h[0][role])
                for r in g + h:
                    r[role] = txt
    for r in out:
        for k in [k for k in r if k.startswith('_')]:
            del r[k]
    return out


FIELDS = ['doc_id', 'period', 'revision', 'page', 'stt', 'mine_raw', 'product_raw', 'unit_raw', 'value_raw', 'density_raw',
          'supplier_raw', 'note_raw']


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--cache', required=True, help='thư mục chứa file tải về (không commit)')
    ap.add_argument('--list-new', action='store_true', help='chỉ liệt kê bài "tại mỏ" chưa có trong DN_MINE_DOCS')
    ap.add_argument('--no-download', action='store_true', help='chỉ tách lại từ cache')
    a = ap.parse_args()
    cache = Path(a.cache)
    (cache / 'dn').mkdir(parents=True, exist_ok=True)
    docs = json.loads(DOCS.read_text(encoding='utf-8')) if DOCS.exists() else {'docs': {}}
    if a.list_new or not a.no_download:
        posts = crawl()
        new = {pid: s for pid, s in posts.items() if MINE_SLUG.search(s) and pid not in DN_MINE_DOCS and 'bo-sung' not in s}
        for pid, s in sorted(new.items()):
            print('NEW mine post (thêm vào DN_MINE_DOCS sau khi kiểm):', pid, s)
        if a.list_new:
            return
    rows = []
    for pid, (period, rev, pat) in sorted(DN_MINE_DOCS.items()):
        did = f'dn{pid}'
        d = docs['docs'].get(did, {})
        local = None
        hits = sorted((cache / 'dn').glob(f'{pid}__*'))
        if not hits and not a.no_download:
            try:
                slug = posts[pid]
                posted, files = post_files(slug)
                url, name = files[0]
                fn = cache / 'dn' / f'{pid}__{re.sub(r"[^\w.-]", "_", name)}'
                curl(url, fn)
                hits = [fn]
                d.update({'url': url, 'page_url': DN_CAT + slug, 'posted': posted, 'retrieved_at': now()})
            except Exception as e:  # mạng lỗi: giữ dữ liệu cũ
                print('download failed', pid, e, file=sys.stderr)
                continue
        if not hits:
            continue
        f = hits[0]
        d.setdefault('sha256', sha256(f))
        d.setdefault('bytes', f.stat().st_size)
        if f.suffix.lower() == '.zip':
            zd = cache / 'dnz' / str(pid)
            if not zd.exists():
                with zipfile.ZipFile(f) as z:
                    z.extractall(zd)
            cand = [p for p in zd.rglob('*.pdf') if re.search(pat or r'\.pdf$', p.name)]
            if not cand:
                print('no table pdf in zip', pid, file=sys.stderr)
                continue
            local = cand[0]
            d['inner_file'] = local.name
            d['inner_sha256'] = sha256(local)
        else:
            local = f
        import pypdfium2
        pdf = pypdfium2.PdfDocument(str(local))
        d['pages'] = len(pdf)
        d['text_layer'] = all(len(pdf[i].get_textpage().get_text_range()) > 200 for i in range(len(pdf)))
        pdf.close()
        recs = parse_mine_pdf(local)
        last = {}
        for r in recs:
            # STT/nơi bán trống do ô gộp lệch: kế thừa dòng trước cùng STT
            if not r['noiban'] and last.get('stt') == r['stt']:
                r['noiban'] = last['noiban']
            last = r
            rows.append({'doc_id': did, 'period': period, 'revision': rev, 'page': r['page'], 'stt': r['stt'],
                         'mine_raw': r['noiban'], 'product_raw': r['ten'], 'unit_raw': r['dvt'], 'value_raw': r['gia'],
                         'density_raw': r['tytrong'], 'supplier_raw': r['nsx'], 'note_raw': r['ghichu']})
        d['parsed_rows'] = len(recs)
        docs['docs'][did] = d
        print(did, period, rev, len(recs), 'rows')
    with open(EXTRACTED, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, FIELDS)
        w.writeheader()
        w.writerows(rows)
    docs['last_run'] = now()
    DOCS.write_text(json.dumps(docs, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
