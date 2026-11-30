#!/usr/bin/env python3
"""Tải một bảng PX-Web của Cục Thống kê (pxweb.nso.gov.vn, PX-Web 2014) dưới dạng bảng số, không qua API.

Cơ sở dữ liệu Nông nghiệp (PLV06 = 34 tỉnh sau sắp xếp, V06 = 63 tỉnh) không mở qua /api/v1 (API chỉ liệt kê 8 cơ sở
dữ liệu khác), nên hàm này làm đúng thao tác người dùng: mở trang chọn biến, chọn TẤT CẢ giá trị của mọi biến, chọn định dạng
xuất bảng và bấm "Xem bảng"/xuất. Không vượt qua đăng nhập hay giới hạn truy cập nào.

    from nso_pxweb import fetch_table
    rows, meta = fetch_table(url_trang_chon_bien)   # rows: list[dict] theo cột của bảng

Lưu nguyên văn phản hồi (raw) để truy ngược; mã nguồn/chú thích bảng (meta) đọc từ trang.
"""
import csv
import hashlib
import html
import io
import re
import time

import requests

UA = {'User-Agent': 'Mozilla/5.0 (compatible; FinSuccess-dashboard/1.0)'}
PFX = 'ctl00$ContentPlaceHolderMain$VariableSelector1$VariableSelector1$'


def _inputs(page):
    """Các trường ẩn và listbox của form ASP.NET."""
    data = {}
    for m in re.finditer(r'<input[^>]+type="hidden"[^>]*>', page):
        n = re.search(r'name="([^"]+)"', m.group(0))
        v = re.search(r'value="([^"]*)"', m.group(0))
        if n:
            data[html.unescape(n.group(1))] = html.unescape(v.group(1)) if v else ''
    boxes = {}
    for m in re.finditer(r'<select[^>]+name="([^"]+ValuesListBox)"[^>]*>(.*?)</select>', page, re.S):
        boxes[html.unescape(m.group(1))] = [html.unescape(x) for x in re.findall(r'<option[^>]*value="([^"]*)"', m.group(2))]
    fmt = re.search(r'<select[^>]+name="([^"]+OutputFormatDropDownList)"[^>]*>(.*?)</select>', page, re.S)
    fmts = [html.unescape(x) for x in re.findall(r'<option[^>]*value="([^"]*)"', fmt.group(2))] if fmt else []
    return data, boxes, (html.unescape(fmt.group(1)) if fmt else None), fmts


def fetch_table(url, retries=3):
    s = requests.Session()
    s.headers.update(UA)
    last = None
    for k in range(retries):
        try:
            page = s.get(url, timeout=120).text
            title = re.search(r'<h1[^>]*>(.*?)</h1>', page, re.S)
            data, boxes, fmt_name, fmts = _inputs(page)
            if not boxes:
                raise RuntimeError('không thấy danh sách biến trên trang')
            post = dict(data)
            post = list(post.items())
            for name, vals in boxes.items():
                post += [(name, v) for v in vals]
            # định dạng: ưu tiên CSV có tiêu đề, phân cách tab/; – PX-Web 2014 đặt tên như FileTypeCsvWithHeadingAndTab
            want = 'FileTypeJsonStat' if 'FileTypeJsonStat' in fmts else next((f for f in fmts if 'csv' in f.lower()), None)
            if fmt_name and want:
                post.append((fmt_name, want))
            post.append((PFX + 'ButtonViewTable', 'x'))
            r = s.post(url, data=post, timeout=180, allow_redirects=True)
            body = r.content
            text = body.decode('utf-8-sig', errors='replace')
            if want == 'FileTypeJsonStat' and text.lstrip().startswith('{'):
                rows = _jsonstat(text)
            elif '<html' in text[:500].lower():
                # trả về trang bảng HTML thay vì file: đọc bảng
                rows = _html_table(text)
            else:
                rows = _csv(text)
            if not rows:
                raise RuntimeError('bảng rỗng')
            meta = {'url': url, 'title': html.unescape(re.sub('<[^>]+>', '', title.group(1))).strip() if title else '',
                    'format': want, 'sha256': hashlib.sha256(body).hexdigest(), 'bytes': len(body)}
            return rows, meta, body
        except Exception as e:  # thử lại có giãn cách
            last = e
            time.sleep(3 * (k + 1))
    raise RuntimeError(f'PX-Web lỗi {url}: {last}')


def _jsonstat(text):
    """JSON-stat 1.x (PX-Web 2014): trả về list[dict] mỗi ô một dòng, khóa = nhãn biến, 'value' = số (None nếu thiếu)."""
    import json, itertools
    j, _ = json.JSONDecoder().raw_decode(text.lstrip())  # PX-Web nối thêm nội dung sau JSON
    ds = j.get('dataset') or next(iter(j.values()))
    dims = ds['dimension']['id']
    labels = []
    for d in dims:
        cat = ds['dimension'][d]['category']
        idx = cat['index']
        order = sorted(idx, key=idx.get) if isinstance(idx, dict) else list(idx)
        labels.append([(cat.get('label') or {}).get(k, k) for k in order])
    vals = ds['value']
    if isinstance(vals, dict):
        vals = [vals.get(str(i)) for i in range(len(list(itertools.product(*labels))))]
    names = [ds['dimension'][d].get('label', d) for d in dims]
    out = []
    for i, combo in enumerate(itertools.product(*labels)):
        r = dict(zip(names, combo))
        r['value'] = vals[i] if i < len(vals) else None
        out.append(r)
    return out


def _csv(text):
    dialect = '\t' if text.count('\t') > text.count(';') else ';' if text.count(';') > text.count(',') else ','
    rd = csv.reader(io.StringIO(text), delimiter=dialect)
    rows = [r for r in rd if any(c.strip() for c in r)]
    if len(rows) < 2:
        return []
    head = [h.strip().strip('"') for h in rows[0]]
    return [dict(zip(head, [c.strip().strip('"') for c in r])) for r in rows[1:]]


def _html_table(text):
    t = re.search(r'<table[^>]*>(.*?)</table>', text, re.S)
    if not t:
        return []
    out = []
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', t.group(1), re.S):
        out.append([html.unescape(re.sub('<[^>]+>', '', c)).strip() for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', tr, re.S)])
    if len(out) < 2:
        return []
    return [dict(zip(out[0], r)) for r in out[1:]]


def to_num(s):
    """Số kiểu Việt Nam/PX: '1.275,9' hoặc '1275.9' → float; '..', '-', '' → None (thiếu, không phải 0)."""
    s = (s or '').strip().replace('\xa0', '').replace(' ', '')
    if s in ('', '..', '...', '-', '..."', '.'):
        return None
    if ',' in s and '.' in s:
        s = s.replace('.', '').replace(',', '.')
    elif ',' in s:
        s = s.replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return None
