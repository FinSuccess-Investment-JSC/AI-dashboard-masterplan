#!/usr/bin/env python3
"""Báo cáo bán hàng VAMA gốc (vama.org.vn) → data/auto/sales/raw/vama_official.csv (02/12/2026).

Trang danh sách: http://vama.org.vn/vn/bao-cao-ban-hang.html?Page=N (chỉ mở được qua http; https bị ngắt kết nối).
Mỗi tháng VAMA đăng: thư bìa tiếng Việt (Cover Letter … VIE/VNese) và các file Summary, Detail, Lexus, BMW-Mini.
  - Thư bìa: "doanh số bán hàng của toàn thị trường đạt X xe, bao gồm A xe du lịch; B xe thương mại và C xe chuyên dụng";
    "xe lắp ráp trong nước đạt D xe … nhập khẩu nguyên chiếc là E xe". Chú thích của VAMA: "Số liệu toàn ngành" = bán lẻ thực tế
    của thành viên VAMA + nhập khẩu xe nguyên chiếc của đơn vị không phải thành viên.
  - Summary: "Total*" của bảng 1 = doanh số thành viên VAMA (không gồm khung xe buýt).
Chỉ ghi số đọc thẳng từ văn bản (kèm câu trích); số không khớp kiểm tra (A+B+C, D+E so với X) vẫn ghi nhưng đánh dấu check=fail.
PDF tải về bộ nhớ đệm .cache/vama/ (không commit), lỗi mạng thì giữ CSV cũ.

    python scripts/fetch_vama.py              # đọc mọi trang danh sách, tải PDF chưa có, trích lại toàn bộ
    python scripts/fetch_vama.py --pages 2    # chỉ 2 trang danh sách mới nhất (cập nhật hằng tháng)
"""
import csv
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'vama'
OUT = ROOT / 'data' / 'auto' / 'sales' / 'raw' / 'vama_official.csv'
BASE = 'http://vama.org.vn'
UA = {'User-Agent': 'Mozilla/5.0 (FinSuccess research dashboard; data refresh)'}
MONTHS = {m: i + 1 for i, m in enumerate(['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'])}
MONTHS.update({'janurary': 1, 'febuary': 2, 'septemper': 9, 'octorber': 10})
MONTHS.update({k[:3]: v for k, v in list(MONTHS.items())})
MONTHS.update({'sept': 9})
HEADER = ['period', 'metric', 'value', 'check', 'source_url', 'quote']


def get(url, binary=False, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                b = r.read()
                return b if binary else b.decode('utf-8', 'ignore')
        except Exception:  # noqa: BLE001
            if i == tries - 1:
                raise
            time.sleep(4)


def period_of(url):
    name = urllib.parse.unquote(url.rsplit('/', 1)[-1]).lower()
    alt = '|'.join(sorted(MONTHS, key=len, reverse=True))
    m = re.search(r'\b(' + alt + r')[a-z]*\.?\s*[-_ ]*\s*(20\d\d)', name)
    if m:
        return f'{m.group(2)}-{MONTHS[m.group(1)]:02d}'
    m = re.search(r'(20\d\d)\s*[-_ ]*\s*(' + alt + r')[a-z]*\b', name)  # "2014 Mar"
    if m:
        return f'{m.group(1)}-{MONTHS[m.group(2)]:02d}'
    # 2025: tên file chỉ có tháng ("Cover Letter Sales report - April (VIE).pdf"), năm nằm ở thư mục /files/2025/.
    m = re.search(r'\b(' + alt + r')[a-z]*\b', name)
    y = re.search(r'/files/(20\d\d)/', urllib.parse.unquote(url))
    return f'{y.group(1)}-{MONTHS[m.group(1)]:02d}' if m and y else None


def links(pages):
    out = {}
    for p in range(1, pages + 1):
        try:
            html = get(f'{BASE}/vn/bao-cao-ban-hang.html?Page={p}')
        except Exception as e:  # noqa: BLE001
            print('trang', p, e)
            continue
        for u in re.findall(r'href="(/Data/upload/[^"]+\.pdf)"', html, re.I):
            low = urllib.parse.unquote(u).lower()
            kind = 'cover' if 'cover' in low and not re.search(r'\beng\b|english', low) else 'summary' if 'summary' in low else None
            per = period_of(u)
            if kind and per:
                d = out.setdefault(per, {})
                # Bản "Revised"/"Edit" thay bản gốc.
                if kind not in d or re.search(r'revised|edit', low):
                    d[kind] = BASE + u
        time.sleep(0.8)
    return out


def text_of(url):
    import pdfplumber
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / re.sub(r'[^\w.-]+', '_', urllib.parse.unquote(url.rsplit('/Data/upload/', 1)[-1]))
    if not f.exists():
        f.write_bytes(get(url, binary=True))
        time.sleep(0.6)
    with pdfplumber.open(f) as pdf:
        return '\n'.join((pg.extract_text() or '') for pg in pdf.pages[:2])


n = lambda s: int(s.strip('.,').replace('.', '').replace(',', ''))


def parse_cover(t, url):
    t1 = re.sub(r'\s+', ' ', t)
    rows = []
    m = re.search(r'(toàn thị trường đạt\s*([\d.,]+)\s*xe)', t1)
    if not m:
        return rows
    tot = n(m.group(2))
    rows.append(('market_total', tot, '', m.group(1)))
    s = re.search(r'(bao gồm\s*([\d.,]+)\s*xe du lịch\s*[;,]\s*([\d.,]+)\s*xe thương mại\s*(?:và|;|,)\s*([\d.,]+)\s*xe chuyên dụng)', t1)
    if s:
        a, b, c = n(s.group(2)), n(s.group(3)), n(s.group(4))
        ok = 'ok' if a + b + c == tot else 'fail'
        rows += [('market_passenger', a, ok, s.group(1)), ('market_commercial', b, ok, s.group(1)), ('market_special', c, ok, s.group(1))]
    ck = re.search(r'(lắp ráp trong nước đạt\s*([\d.,]+)\s*xe)', t1)
    cb = re.search(r'(nhập khẩu nguyên chiếc (?:là|đạt)\s*(?:xe,?\s*)?([\d.,]+))', t1)
    if ck and cb:
        d, e = n(ck.group(2)), n(cb.group(2))
        ok = 'ok' if d + e == tot else 'fail'
        rows += [('market_ckd', d, ok, ck.group(1)), ('market_cbu', e, ok, cb.group(1))]
    return rows


def parse_summary(t, url):
    m = re.search(r'Total\*?\s+([\d,]{4,})', t)
    return [('members_total', n(m.group(1)), '', 'Total* ' + m.group(1))] if m else []


def main():
    pages = int(sys.argv[sys.argv.index('--pages') + 1]) if '--pages' in sys.argv else 26
    L = links(pages)
    old = list(csv.DictReader(open(OUT, encoding='utf-8'))) if OUT.exists() else []
    rows = {(r['period'], r['metric']): r for r in old}
    for per0, d in sorted(L.items()):
        for kind, parse in (('cover', parse_cover), ('summary', parse_summary)):
            if kind not in d:
                continue
            try:
                t = text_of(d[kind])
                per = per0
                # Kỳ theo chính nội dung thư bìa (tên thư mục có khi sai năm: thư 11, 12/2025 nằm trong /files/2026/).
                m = re.search(r'BÁO CÁO BÁN HÀNG VAMA\s+THÁNG\s+(\d{1,2})\s+NĂM\s+(20\d\d)', t, re.I) if kind == 'cover' else None
                if m:
                    per = f'{m.group(2)}-{int(m.group(1)):02d}'
                for metric, v, ok, q in parse(t, d[kind]):
                    rows[(per, metric)] = {'period': per, 'metric': metric, 'value': v, 'check': ok, 'source_url': d[kind], 'quote': q[:200]}
            except Exception as e:  # noqa: BLE001
                print('lỗi', per, kind, e)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        w = csv.DictWriter(f, fieldnames=HEADER, lineterminator='\n')
        w.writeheader()
        w.writerows(sorted(rows.values(), key=lambda r: (r['period'], r['metric'])))
    ps = sorted({r['period'] for r in rows.values()})
    print(len(rows), 'dòng', ps[:1], '→', ps[-1:], 'tháng:', len(ps))


if __name__ == '__main__':
    main()
