#!/usr/bin/env python3
"""Giá VLXD nội địa (nhựa đường 60/70, gạch ốp lát) từ công bố giá của các Sở Xây dựng - lớp raw, chạy tăng dần.

Nguồn tự động:
  mirror   media.vatlieuxaydung.org.vn/media/gia-vlxd/<năm>/sxd_<tỉnh>_gia_vlxd_t<tháng>_<năm>.pdf
           (bản sao PDF công bố giá hằng tháng của các Sở XD; chỉ có từ 2026). Tỉnh theo PROVINCES.
  hanoi    soxaydung.hanoi.gov.vn/kinh-te-vat-lieu-xay-dung - "Công bố giá một số VLXD quý N" (Phụ lục 1, chỉ trang công khai).
Việc script làm (không bao giờ tạo số mới cho một kỳ):
  1. tải PDF mới/đổi vào data/raw/vlxd-prices/files/ (KHÔNG commit), ghi manifest.json (url, sha256, số trang, ngày tải);
  2. tìm các dòng "Nhựa đường ... 60/70" trong lớp chữ và ghi vào pending-review.csv cho tài liệu chưa có trong observations.csv.
Lớp chữ PDF của Sở XD thường LỆCH DÒNG (giá của dòng này nằm ở dòng kế). Vì vậy dòng chờ duyệt KHÔNG vào chuỗi: người/AI
đọc ảnh trang (pypdfium2 render + crop quanh từ "60/70") rồi mới thêm vào observations.csv (verification=image).
build_vlxd_prices.py chỉ đọc observations.csv.

    python -I scripts/fetch_vlxd_prices.py                    # mirror + hanoi, năm hiện tại
    python -I scripts/fetch_vlxd_prices.py --provinces ninh_binh,hung_yen --no-hanoi
Lỗi mạng: giữ nguyên dữ liệu, ghi manifest["last_run"].
"""
import argparse
import csv
import datetime as dt
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/vlxd-prices'
FILES = RAW / 'files'
MANIFEST = RAW / 'manifest.json'
OBS = RAW / 'observations.csv'
PENDING = RAW / 'pending-review.csv'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
MIRROR = 'https://media.vatlieuxaydung.org.vn/media/gia-vlxd/{y}/sxd_{p}_gia_vlxd_t{m}_{y}.pdf'
# Tỉnh đã đọc kỹ cấu trúc bảng nhựa đường (đủ để kiểm ảnh trang): ninh_binh, hung_yen, hai_phong (Bắc); quang_tri (PLC Cửa Lò +
# Thọ Quang), khanh_hoa (PLC Cam Ranh), dak_lak (PLC Quy Nhơn), an_giang (Trường Thắng) - Trung/Nam. hcm có trên bản sao nhưng bảng
# nhựa đường là ảnh scan (chỉ T7/2026 đọc được) nên chỉ tải, không có dòng chờ duyệt. Tỉnh khác có 60/70 nhưng chưa kiểm bố cục:
# thai_nguyen, lang_son, gia_lai, dien_bien, bac_ninh, quang_ninh. Không có dòng nhựa đường: da_nang, can_tho (nhóm trống), hue
# (bản "t6" là công bố Quảng Trị T7). Đồng Nai, Tây Ninh... chỉ có Excel tháng 10/2026 ở bài viết theo quý, không theo mẫu URL này.
PROVINCES = ['ninh_binh', 'hung_yen', 'hai_phong', 'quang_tri', 'khanh_hoa', 'dak_lak', 'an_giang', 'hcm']
FIRST_YEAR = 2026  # mirror chỉ có từ 2026
HANOI_BASE = 'https://soxaydung.hanoi.gov.vn'
HANOI_LIST = HANOI_BASE + '/kinh-te-vat-lieu-xay-dung'
HANOI_NOTICE = re.compile(r'href="(/kinh-te-vat-lieu-xay-dung/cong-bo-gia-mot-so-vat-lieu-xay-dung-quy-(i|ii|iii|iv)-nam-(\d{4})-\d+\.htm)"')
ROMAN = {'i': 1, 'ii': 2, 'iii': 3, 'iv': 4}
LINE = re.compile(r'60/70')


def now():
    return dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def curl(url, out=None, head=False):
    args = ['curl', '-sfL', '-m', '180', '-A', UA]
    if head:
        args += ['-I']
    if out:
        args += ['-o', str(out)]
    args.append(url)
    return subprocess.run(args, check=True, capture_output=True, text=out is None)


def head_length(url):
    try:
        r = curl(url, head=True)
    except subprocess.CalledProcessError:
        return None
    m = re.findall(r'(?im)^content-length:\s*(\d+)', r.stdout)
    return int(m[-1]) if m else -1


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def pdf_text(path):
    out = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', str(path), '-'], check=True, capture_output=True)
    return out.stdout.decode('utf-8', 'replace')


def load_manifest():
    return json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {'schema': 1, 'docs': {}, 'last_run': {}}


def known_doc_ids():
    out = set()
    for path in sorted(RAW.glob('observations*.csv')):  # observations.csv + file bổ sung (observations_depots.csv...)
        with open(path, encoding='utf-8-sig', newline='') as f:
            out |= {r['doc_id'] for r in csv.DictReader(f)}
    return out


def pending_rows(key, url, text, done):
    """Dòng 60/70 trong lớp chữ của tài liệu chưa có trong observations.csv (chờ đọc ảnh)."""
    if key in done:
        return []
    rows = []
    for pi, page in enumerate(text.split('\f')):
        for line in page.split('\n'):
            if LINE.search(line) and re.search(r'nhựa|nhua', line, re.I):
                rows.append({'doc_key': key, 'url': url, 'page': pi + 1, 'text_line': re.sub(r'\s{2,}', ' | ', line.strip())[:240]})
    return rows


def write_pending(rows):
    old = []
    if PENDING.exists():
        with open(PENDING, encoding='utf-8-sig', newline='') as f:
            old = list(csv.DictReader(f))
    have = {(r['doc_key'], r['page'], r['text_line']) for r in old}
    new = [r for r in rows if (r['doc_key'], str(r['page']), r['text_line']) not in have]
    if not new and PENDING.exists():
        return 0
    with open(PENDING, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=['doc_key', 'url', 'page', 'text_line'])
        w.writeheader()
        w.writerows(old + new)
    return len(new)


def fetch_one(man, key, url, done, log):
    """Tải tăng dần: bỏ qua nếu đã có và dung lượng không đổi."""
    rec = man['docs'].get(key)
    size = head_length(url)
    if size is None:
        if rec is None:
            log.append(f'{key}: chưa có (404/lỗi mạng)')
        return []
    if rec and rec.get('status') == 'ok' and (size in (-1, rec['bytes'])):
        return []
    FILES.mkdir(parents=True, exist_ok=True)
    path = FILES / (key + '.pdf')
    curl(url, out=path)
    text = pdf_text(path)
    new_hash = sha256(path)
    man['docs'][key] = {'url': url, 'bytes': path.stat().st_size, 'sha256': new_hash, 'pages': text.count('\f') or 1,
                        'fetched_at': now(), 'status': 'ok', 'previous_sha256': (rec or {}).get('sha256')}
    log.append(f'{key}: {"cập nhật" if rec else "mới"} ({man["docs"][key]["pages"]} trang)')
    return pending_rows(key, url, text, done)


def run_mirror(man, provinces, done, log):
    today = dt.date.today()
    rows = []
    for y in range(FIRST_YEAR, today.year + 1):
        for m in range(1, 13):
            if (y, m) > (today.year, today.month):
                break
            for p in provinces:
                key = f'{p}-{y}-{m:02d}'
                try:
                    rows += fetch_one(man, key, MIRROR.format(y=y, m=m, p=p), done, log)
                except (subprocess.CalledProcessError, OSError) as e:
                    log.append(f'{key}: lỗi {type(e).__name__}')
    return rows


def run_hanoi(man, done, log):
    rows = []
    try:
        listing = curl(HANOI_LIST).stdout
    except (subprocess.CalledProcessError, OSError) as e:
        log.append(f'hanoi: lỗi trang danh sách {type(e).__name__}')
        return rows
    for path, q, year in sorted(set(HANOI_NOTICE.findall(listing))):
        key = f'hanoi-{year}-Q{ROMAN[q]}'
        if key in man['docs'] and man['docs'][key].get('status') == 'ok':
            continue
        try:
            page = curl(HANOI_BASE + path).stdout
            pdf = re.search(r'href="(https://[^"]+phu-luc-1[^"]+\.pdf)"', page)
            if not pdf:
                log.append(f'{key}: không thấy Phụ lục 1')
                continue
            rows += fetch_one(man, key, pdf.group(1), done, log)
            man['docs'][key]['page_url'] = HANOI_BASE + path
        except (subprocess.CalledProcessError, OSError) as e:
            log.append(f'{key}: lỗi {type(e).__name__}')
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--provinces', default=','.join(PROVINCES))
    ap.add_argument('--no-hanoi', action='store_true')
    ap.add_argument('--no-mirror', action='store_true')
    a = ap.parse_args()
    RAW.mkdir(parents=True, exist_ok=True)
    man = load_manifest()
    # tài liệu đã nhập vào observations.csv: doc_id kiểu SXD-NinhBinh-T4-2026 -> khóa manifest ninh_binh-2026-04
    done = set()
    for d in known_doc_ids():
        m = re.match(r'SXD-(NinhBinh|HungYen|HaiPhong|QuangTri|KhanhHoa|DakLak|AnGiang|HCM)-T(\d+)-(\d{4})$', d)
        if m:
            slug = {'NinhBinh': 'ninh_binh', 'HungYen': 'hung_yen', 'HaiPhong': 'hai_phong', 'QuangTri': 'quang_tri', 'KhanhHoa': 'khanh_hoa',
                    'DakLak': 'dak_lak', 'AnGiang': 'an_giang', 'HCM': 'hcm'}[m.group(1)]
            done.add(f'{slug}-{m.group(3)}-{int(m.group(2)):02d}')
        m = re.match(r'SXD-HaNoi-Q(\d)-(\d{4})', d)
        if m:
            done.add(f'hanoi-{m.group(2)}-Q{m.group(1)}')
    log, pend = [], []
    if not a.no_mirror:
        pend += run_mirror(man, [p for p in a.provinces.split(',') if p], done, log)
    if not a.no_hanoi:
        pend += run_hanoi(man, done, log)
    man['last_run'] = {'at': now(), 'log': log, 'new_pending_rows': write_pending(pend) if pend else 0}
    MANIFEST.write_text(json.dumps(man, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
    print('\n'.join(log) or 'không có tài liệu mới')
    print('dòng chờ duyệt mới:', man['last_run']['new_pending_rows'])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
