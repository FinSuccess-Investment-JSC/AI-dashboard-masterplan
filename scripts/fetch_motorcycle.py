#!/usr/bin/env python3
"""Xe máy (O-to-xe-may › Bức tranh ngành › 02 Xe máy), 03/12/2026 → data/moto/raw/*.csv.

  vamm   Tier 1 · thông cáo doanh số quý/năm của VAMM (vamm.vn, sitemap WordPress công khai):
         "… cùng công bố doanh số bán hàng Quý 4 năm 2025 (…) là 709.034 xe …"; "Tổng doanh số bán hàng năm 2025 là 2.615.057 xe";
         số thành viên ("bao gồm 5 thành viên là …"). Báo cáo cũ theo 6 tháng (04–09, 01–06, 07–12) ghi đúng kỳ của bài.
  honda  Tier 1 · thông cáo kết quả kinh doanh tháng của Honda Việt Nam (honda.com.vn, vamm.vn): bảng tháng gồm doanh số bán lẻ
         xe máy trong tháng, lũy kế năm tài chính (tháng 4 → tháng 3 năm sau), xuất khẩu (xe nguyên chiếc); doanh số ô tô Honda.
Chỉ ghi số đọc thẳng trong bài, kèm câu trích. YoY không lấy từ bài (tự tính từ số tuyệt đối ở bước build).
Lỗi mạng: thử lại 3 lần; nguồn lỗi thì giữ dòng cũ. Log: data/moto/fetch-log.json.

    python scripts/fetch_motorcycle.py [vamm] [honda]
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
RAW = ROOT / 'data' / 'moto' / 'raw'
LOG = ROOT / 'data' / 'moto' / 'fetch-log.json'
UA = {'User-Agent': 'Mozilla/5.0 (FinSuccess research dashboard; data refresh)'}
HEADER = ['period', 'metric', 'value', 'source_url', 'published_date', 'quote']
ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4}


def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read().decode('utf-8', 'ignore')
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if i == tries - 1:
                raise
        except Exception:  # noqa: BLE001
            if i == tries - 1:
                raise
        time.sleep(3)


def text(page):
    m = re.search(r'<article(.*?)</article>', page, re.S)
    t = re.sub(r'<[^>]+>', ' ', m.group(1) if m else page)
    t = html.unescape(re.sub(r'\s+', ' ', t))
    return re.sub(r'(?<=\d) (?=\d{2,3}\.\d{3})', '', t)  # "1 64.273" → "164.273" (lỗi tách chữ của trang)


num = lambda s: int(s.replace('.', '').replace(',', '').replace(' ', ''))


def write(name, rows, keys=('period', 'metric')):
    path = RAW / name
    old = list(csv.DictReader(open(path, encoding='utf-8'))) if path.exists() else []
    merged = {tuple(r[k] for k in keys): r for r in old}
    for r in rows:
        merged[tuple(str(r[k]) for k in keys)] = {h: r.get(h, '') for h in HEADER}
    out = sorted(merged.values(), key=lambda r: (r['period'], r['metric']))
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        w = csv.DictWriter(f, fieldnames=HEADER, lineterminator='\n')
        w.writeheader()
        w.writerows(out)
    return len(out)


def sitemap_posts():
    urls = []
    for sm in ('post-sitemap.xml', 'post-sitemap2.xml'):
        try:
            urls += re.findall(r'<loc>([^<]+)</loc>', get('https://vamm.vn/' + sm) or '')
        except Exception as e:  # noqa: BLE001
            print('sitemap', sm, e)
    return urls


def pub_of(t):
    m = re.search(r'ngày (\d{1,2}) tháng (\d{1,2}) năm (20\d\d)', t)
    return f'{int(m.group(1)):02d}/{int(m.group(2)):02d}/{m.group(3)}' if m else ''


def fetch_vamm():
    posts = [u for u in sitemap_posts() if re.search(r'vamm-cong-bo-doanh-so|bao-cao-doanh-so-ban-hang', u)]
    rows = []
    for u in posts:
        try:
            page = get(u)
        except Exception as e:  # noqa: BLE001
            print('vamm bỏ qua', u, e)
            continue
        if not page:
            continue
        t = text(page)
        pub = pub_of(t)
        base = dict(source_url=u, published_date=pub)
        for m in re.finditer(r'(doanh số bán hàng\s+(?:của\s+)?(?:các thành viên\s+)?(?:trong\s+)?[Qq]uý\s*(IV|III|II|I|\d)\s*(?:năm\s*|/\s*)?(20\d\d)[^.]{0,160}?(?:là|đạt)\s*(\d{1,3}(?:[.,]\d{3})+)\s*xe)', t):
            q = ROMAN.get(m.group(2), None) or int(m.group(2))
            rows.append(dict(base, period=f'{m.group(3)}-Q{q}', metric='vamm_quarter', value=num(m.group(4)), quote=m.group(1)[:220]))
        for m in re.finditer(r'((?:[Tt]ổng\s+)?doanh số bán hàng\s+(?:cả\s+)?năm\s*(20\d\d)\s*(?:là|đạt)\s*(\d{1,3}(?:[.,]\d{3})+)\s*xe)', t):
            rows.append(dict(base, period=m.group(2), metric='vamm_year', value=num(m.group(3)), quote=m.group(1)[:220]))
        for m in re.finditer(r'(doanh số bán hàng\s+(?:từ\s+)?tháng\s*(\d{1,2})\s*(?:năm\s*(20\d\d)\s*)?(?:đến|-)\s*(?:hết\s+)?tháng\s*(\d{1,2})\s*(?:năm\s*)?(20\d\d)[^.]{0,80}?(?:là|đạt)\s*(\d{1,3}(?:[.,]\d{3})+)\s*xe)', t, re.I):
            y0 = m.group(3) or m.group(5)
            rows.append(dict(base, period=f'{y0}-{int(m.group(2)):02d}..{m.group(5)}-{int(m.group(4)):02d}', metric='vamm_span', value=num(m.group(6)), quote=m.group(1)[:220]))
        for m in re.finditer(r'(doanh số bán hàng\s+6 tháng\s+(đầu|cuối)\s+năm\s*(20\d\d)[^.]{0,120}?(?:là|đạt)\s*(\d{1,3}(?:[.,]\d{3})+)\s*xe)', t, re.I):
            rows.append(dict(base, period=f'{m.group(3)}-H{1 if m.group(2).lower() == "đầu" else 2}', metric='vamm_half', value=num(m.group(4)), quote=m.group(1)[:220]))
        mm = re.search(r'(bao gồm\s*(\d{1,2})\s*(?:thành viên|nhà sản xuất))', t)
        if mm:
            for r in rows:
                if r['source_url'] == u and r['metric'] == 'vamm_quarter':
                    rows.append(dict(base, period=r['period'], metric='vamm_members', value=int(mm.group(2)), quote=mm.group(1)))
                    break
        time.sleep(0.5)
    return write('vamm.csv', rows)


def honda_urls():
    found = [u for u in sitemap_posts() if 'honda-viet-nam-cong-bo-ket-qua' in u and 'thang' in u]
    today = dt.date.today()
    for y in range(2018, today.year + 1):
        for m in range(1, 13):
            if (y, m) >= (today.year, today.month):
                break
            if any(re.search(rf'thang-{m}-?{y}\b', u) for u in found):
                continue
            # Từ 11/2026 Honda đăng ở mục xe-may, slug dính tháng-năm ("thang-112026").
            for u in (f'https://www.honda.com.vn/tin-tuc/ve-honda/honda-viet-nam-cong-bo-ket-qua-kinh-doanh-thang-{m}-{y}',
                      f'https://www.honda.com.vn/tin-tuc/xe-may/honda-viet-nam-cong-bo-ket-qua-kinh-doanh-thang-{m}{y}',
                      f'https://vamm.vn/honda-viet-nam-cong-bo-ket-qua-kinh-doanh-thang-{m}-{y}/',
                      f'https://vamm.vn/honda-viet-nam-cong-bo-ket-qua-hoat-dong-kinh-doanh-thang-{m}-{y}/'):
                try:
                    if get(u):
                        found.append(u)
                        break
                except Exception:  # noqa: BLE001
                    pass
                time.sleep(0.3)
    return sorted(set(found))


def fetch_honda():
    rows = []
    for u in honda_urls():
        try:
            page = get(u)
        except Exception as e:  # noqa: BLE001
            print('honda bỏ qua', u, e)
            continue
        if not page:
            continue
        t = text(page)
        base = dict(source_url=u, published_date=pub_of(t))
        # Bảng xe máy (đọc từng ô <td>, chữ thuần bị dính ô): [10/2026][198.366][+5,5][1.271.454][+4,5][20.468];
        # năm cũ thêm cột "so với tháng trước". Ô có dấu +/−/% là tỷ lệ, bỏ; còn lại theo thứ tự: tháng, cộng dồn năm tài chính, xuất khẩu.
        cells = [html.unescape(re.sub(r'<[^>]+>|\s+', ' ', c)).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', page, re.S)]
        # Đọc theo từng hàng <tr> của bảng xe máy (bảng đầu tiên có ô kỳ "M/YYYY"). Tháng 12 có thêm cột "cả năm" (năm dương lịch):
        # 3 số = tháng, cộng dồn năm tài chính, xuất khẩu; 4 số = tháng, cộng dồn năm tài chính, cả năm, xuất khẩu.
        vals = None
        for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S):
            tds = [html.unescape(re.sub(r'<[^>]+>|\s+', ' ', c)).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)]
            pm = re.fullmatch(r'(\d{1,2})/(20\d\d)', (tds[0] if tds else '').replace(' ', ''))
            if pm:
                nums = [x for x in tds[1:] if re.fullmatch(r'\d{1,3}(?:\.\d{3})+|\d{1,3}', x.replace(' ', ''))]
                if len(nums) in (3, 4):
                    vals = (f'{pm.group(2)}-{int(pm.group(1)):02d}', nums, ' | '.join(tds))
                break
        if vals:
            per, ns, q = vals
            rows += [dict(base, period=per, metric='honda_moto_retail', value=num(ns[0]), quote=q),
                     dict(base, period=per, metric='honda_moto_fy_cum', value=num(ns[1]), quote=q),
                     dict(base, period=per, metric='honda_moto_export', value=num(ns[-1]), quote=q)]
            if len(ns) == 4:
                rows.append(dict(base, period=per[:4], metric='honda_moto_year', value=num(ns[2]), quote=q))
        else:
            m2 = re.search(r'(DOANH SỐ BÁN XE MÁY\s*:?\s*([\d.]+)\s*xe)', t)
            mp = re.search(r'thang-(\d{1,2})-?(20\d\d)', u)
            if m2 and mp:
                rows.append(dict(base, period=f'{mp.group(2)}-{int(mp.group(1)):02d}', metric='honda_moto_retail', value=num(m2.group(2)), quote=m2.group(1)))
        c = re.search(r'(DOANH SỐ BÁN Ô\s?TÔ\s*:?\s*([\d.]+)\s*xe)', t)
        mp = re.search(r'thang-(\d{1,2})-?(20\d\d)', u)
        if c and mp:
            rows.append(dict(base, period=f'{mp.group(2)}-{int(mp.group(1)):02d}', metric='honda_auto_retail', value=num(c.group(2)), quote=c.group(1)))
        time.sleep(0.4)
    return write('honda.csv', rows)


SOURCES = {'vamm': fetch_vamm, 'honda': fetch_honda}

if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    log = json.loads(LOG.read_text(encoding='utf-8')) if LOG.exists() else []
    for k in (sys.argv[1:] or list(SOURCES)):
        t0 = time.time()
        try:
            n = SOURCES[k]()
            log.append({'at': dt.datetime.now().isoformat(timespec='seconds'), 'source': k, 'ok': True, 'rows': n, 'sec': round(time.time() - t0, 1)})
            print(k, 'ok', n)
        except Exception as e:  # noqa: BLE001
            log.append({'at': dt.datetime.now().isoformat(timespec='seconds'), 'source': k, 'ok': False, 'error': str(e)[:200]})
            print(k, 'LỖI, giữ dữ liệu cũ:', e)
    LOG.write_text(json.dumps(log[-50:], ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
