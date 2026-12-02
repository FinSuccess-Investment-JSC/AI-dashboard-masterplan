#!/usr/bin/env python3
"""Thu thập doanh số ô tô đa nguồn cho O-to-xe-may (02/12/2026) → data/auto/sales/raw/*.csv.

Nguồn (mỗi nguồn một hàm, lỗi nguồn nào thì giữ nguyên file cũ của nguồn đó, không xoá dữ liệu đã có):
  tc      Tier 1 · thông cáo doanh số Hyundai của Tập đoàn Thành Công (thanhcong.vn, sitemap WordPress công khai)
  dlkt    Tier 3 · trang công khai dulieukinhte.com (cây "Tổng doanh số ô tô VAMA", "Ngoài VAMA"): mỗi trang
          chỉ hiện 10 tháng gần nhất; KHÔNG gọi /api/internal (robots.txt cấm) và không dùng chức năng export thành viên
  github  Tier 3 · repo Zephyr-Song/sea-auto-market-data (data/csv/sales_vn_maker.csv, sales_vn_model.csv; trích PDF VAMA)
Số báo chí (Tier 2, kèm link từng tháng) nằm ở raw/press_*.csv, nhập tay qua phiên nghiên cứu, không tự cập nhật.

    python scripts/fetch_auto_sales.py [tc] [dlkt] [github]     # mặc định: cả ba
Mỗi lần chạy: thử lại 3 lần/URL, ghi log vào data/auto/sales/fetch-log.json (giữ 50 lần gần nhất).
"""
import csv
import datetime as dt
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'auto' / 'sales' / 'raw'
LOG = ROOT / 'data' / 'auto' / 'sales' / 'fetch-log.json'
UA = {'User-Agent': 'Mozilla/5.0 (FinSuccess research dashboard; data refresh)'}


def get(url, tries=3, wait=3, timeout=40):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read().decode('utf-8', 'ignore')
        except Exception:  # noqa: BLE001 — mạng chập chờn: thử lại, hết lượt thì ném lỗi cho nguồn đó
            if i == tries - 1:
                raise
            time.sleep(wait)


def write_csv(path, header, rows, keys):
    """Gộp với file cũ theo khoá `keys`: dòng mới thay dòng cũ cùng khoá, dòng cũ không còn trong lần tải vẫn giữ."""
    old = []
    if path.exists():
        old = list(csv.DictReader(open(path, encoding='utf-8')))
    merged = {tuple(r[k] for k in keys): r for r in old}
    for r in rows:
        merged[tuple(str(r[k]) for k in keys)] = {h: r.get(h, '') for h in header}
    out = sorted(merged.values(), key=lambda r: tuple(str(r[k]) for k in keys))
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        w = csv.DictWriter(f, fieldnames=header, lineterminator='\n')
        w.writeheader()
        w.writerows(out)
    return len(out)


num = lambda x: int(x.replace('.', '').replace(',', ''))


# ---------------- Hyundai Thành Công (Tier 1) ----------------
TC_HEADER = ['period', 'metric', 'value', 'source_url', 'published_date', 'quote']
TC_MODELS = ['Accent', 'Grand i10', 'Creta', 'Tucson', 'Santa Fe', 'Stargazer', 'Custin', 'Venue', 'Elantra', 'Palisade', 'Kona']


def tc_text(s):
    m = re.search(r'<article(.*?)</article>', s, re.S)
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', m.group(1) if m else s)))


def tc_period(u):
    m = re.search(r'thang-12-va-nam-(\d{4})', u)
    if m:
        return m.group(1) + '-12'
    m = re.search(r'nam-(\d{4})\.html$', u)
    if m and 'thang' not in u:
        return m.group(1) + '-12'  # "kết quả bán hàng năm YYYY" mở đầu bằng số tháng 12
    m = re.search(r'thang-0?(\d{1,2})-(\d{4})', u)
    return f'{m.group(2)}-{int(m.group(1)):02d}' if m else None


def fetch_tc():
    sm = get('https://thanhcong.vn/wp-sitemap-posts-post-1.xml')
    links = [u for u in re.findall(r'<loc>([^<]+)</loc>', sm)
             if re.search(r'(ket-qua-ban-hang|doanh-so-ban-hang)', u) and not re.search(r'toan-cau|boc-tham|giai-thuong', u)]
    rows = []
    for u in links:
        per = tc_period(u)
        if not per:
            continue
        try:
            t = tc_text(get(u))
        except Exception as e:  # noqa: BLE001
            print('tc: bỏ qua', u, e)
            continue
        pub = re.search(r'Đăng ngày:\s*(\d{2}/\d{2}/\d{4})', t)
        pub = pub.group(1) if pub else ''
        base = dict(period=per, source_url=u, published_date=pub)
        for mm in re.finditer(r'([Tt]ổng (?:doanh số|số lượng xe|số xe)[^.]{0,90}?(?:đạt|là)\s*([\d.]+)\s*(?:xe|chiếc))', t):
            if re.search(r'[Ll]ũy kế|cả năm|năm 20\d\d|đầu năm|tháng đầu', mm.group(1)):
                continue
            rows.append(dict(base, metric='hyundai_tc_total', value=num(mm.group(2)), quote=mm.group(1)[:200]))
            break
        c = re.search(r'((?:mẫu|dòng) xe thương mại[^.]{0,60}?(?:đạt|ghi nhận)[^.\d]{0,30}([\d.]+)\s*xe)', t)
        if c:
            rows.append(dict(base, metric='hyundai_tc_commercial', value=num(c.group(2)), quote=c.group(1)[:200]))
        e = re.search(r'(có\s*([\d.]+)\s*xe[^.]{0,30}xuất khẩu)', t)
        if e:
            rows.append(dict(base, metric='hyundai_tc_export', value=num(e.group(2)), quote=e.group(1)[:200]))
        for md in TC_MODELS:
            mm = re.search(r'((?:Hyundai )?' + re.escape(md) + r'\b[^.]{0,70}?(?<![\d.,])([\d.]{1,5})\s*(?:xe|chiếc))', t)
            if mm and not re.search(r'[Ll]ũy kế|năm 20\d\d|cả năm', mm.group(1)):
                rows.append(dict(base, metric='hyundai_tc_model_' + md.replace(' ', '_'), value=num(mm.group(2)), quote=mm.group(1)[:200]))
        time.sleep(0.4)
    return write_csv(RAW / 'tc_hyundai.csv', TC_HEADER, rows, ['period', 'metric'])


# ---------------- dulieukinhte.com (Tier 3, trang công khai) ----------------
DL_HEADER = ['period', 'series_id', 'parent_id', 'name', 'unit', 'value', 'source_url']
DL_ROOTS = ('tong-doanh-so-o-to-vama-33449',)


def dlkt_series(page):
    chunks = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', page, re.S)
    txt = ''.join(json.loads('"' + c + '"') for c in chunks)
    out = []
    for m in re.finditer(r'\{"id":(\d+),"name":"([^"]+)","slug":"([^"]+)","unit":"([^"]*)"(.*?)"data":(\[\[.*?\]\])\}', txt):
        pid = re.search(r'"parrentId":(\d+)', m.group(5))
        for t, v in json.loads(m.group(6)):
            per = dt.datetime.fromtimestamp(t / 1000, dt.timezone(dt.timedelta(hours=7))).strftime('%Y-%m')
            out.append(dict(period=per, series_id=m.group(1), parent_id=pid.group(1) if pid else '', name=m.group(2), unit=m.group(4),
                            value='' if v is None else v, source_url='https://dulieukinhte.com/du-lieu-dong/' + m.group(3)))
    return out


def fetch_dlkt():
    sm = get('https://dulieukinhte.com/sitemap-du-lieu-dong.xml')
    urls = [u for u in re.findall(r'<loc>([^<]+)</loc>', sm)
            if re.search(r'/du-lieu-dong/(?:tong-doanh-so-o-to-vama|doanh-so-(?:o-to|xe|toyota))', u)]
    rows = []
    for u in urls:
        try:
            rows += dlkt_series(get(u))
        except Exception as e:  # noqa: BLE001
            print('dlkt: bỏ qua', u, e)
        time.sleep(0.8)
    return write_csv(RAW / 'dlkt_series.csv', DL_HEADER, rows, ['series_id', 'period'])


# ---------------- GitHub sea-auto-market-data (Tier 3) ----------------
GH = 'https://raw.githubusercontent.com/Zephyr-Song/sea-auto-market-data/master/data/csv/'
GH_HEADER_MK = ['period', 'maker', 'units', 'units_ytd', 'source_url']
GH_HEADER_MD = ['period', 'maker', 'model', 'vama_class', 'units', 'units_ytd', 'source_url']
CLEAN_MAKER = re.compile(r'^[A-Za-z][A-Za-z &.-]{1,30}$')


def fetch_github():
    n = 0
    for fn, header, keys in (('sales_vn_maker.csv', GH_HEADER_MK, ['period', 'maker']), ('sales_vn_model.csv', GH_HEADER_MD, ['period', 'maker', 'model'])):
        rows = []
        for r in csv.DictReader(get(GH + fn).splitlines()):
            if not CLEAN_MAKER.match(r['maker'] or '') or not r['units']:
                continue  # dòng lỗi trích PDF (vd "2. V THACO KIA") bị loại
            rows.append(dict(r, period=f"{r['year']}-{int(r['month']):02d}", source_url='https://github.com/Zephyr-Song/sea-auto-market-data/blob/master/data/csv/' + fn))
        n += write_csv(RAW / ('github_vn_' + fn.split('_')[-1]), header, rows, keys)
    return n


SOURCES = {'tc': fetch_tc, 'dlkt': fetch_dlkt, 'github': fetch_github}

if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    log = json.loads(LOG.read_text(encoding='utf-8')) if LOG.exists() else []
    for k in (sys.argv[1:] or list(SOURCES)):
        t0 = time.time()
        try:
            n = SOURCES[k]()
            log.append({'at': dt.datetime.now().isoformat(timespec='seconds'), 'source': k, 'ok': True, 'rows': n, 'sec': round(time.time() - t0, 1)})
            print(k, 'ok', n)
        except Exception as e:  # noqa: BLE001 — nguồn lỗi: giữ file cũ, ghi log, sang nguồn tiếp theo
            log.append({'at': dt.datetime.now().isoformat(timespec='seconds'), 'source': k, 'ok': False, 'error': str(e)[:200]})
            print(k, 'LỖI, giữ dữ liệu cũ:', e)
    LOG.write_text(json.dumps(log[-50:], ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
