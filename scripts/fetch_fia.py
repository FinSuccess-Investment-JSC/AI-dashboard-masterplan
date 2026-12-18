#!/usr/bin/env python3
"""FDI by industry from the Foreign Investment Agency (Cục Đầu tư nước ngoài, fia.mof.gov.vn) monthly reports.

The "Báo cáo tình hình đầu tư nước ngoài" list page links one article per month; each article attaches a text PDF
("Clean_FDI MM.YYYY (F).pdf"). From each report:
  * total registered capital year to date by industry (new + adjusted + share purchases, mn USD) and its change vs
    the same period last year (the same-period value of last year = value / (1 + change));
  * realized capital year to date; cumulative valid registered capital of real estate (lũy kế còn hiệu lực).
Rows are matched by industry name. Reports accumulate in the output file, so history grows month by month; the
list page shows about nine recent months.

Guards (18/12/2026), all applied before any regex runs on a document:
  * every download must answer HTTP 200; HTML pages must be text/html and decode as UTF-8; attachments must be
    served as PDF (Content-Type application/pdf, or application/octet-stream with a %PDF- header) and start with %PDF-;
  * extracted text must decode as UTF-8 and must not be empty (a scanned PDF gives no text: skip, do not parse).
Text extraction: `pdftotext -layout -enc UTF-8` first, then pypdf (layout mode) as a fallback. The Windows (mingw)
build of pdftotext breaks the column layout of the industry table, so every industry row is accepted only if its
own columns add up (new + adjusted + share purchases = total, ±0.03) and the realized-capital row only if its two
years agree with the printed change; rows that fail are dropped rather than guessed. When two extractors both give a
checked value for the same key and they differ, the key is dropped for that month.

    python3 scripts/fetch_fia.py      # writes data/raw/public/fia-fdi.json
"""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/fia-fdi.json'
BASE = 'https://fia.mof.gov.vn'
LIST = BASE + '/List/CatID/5102536e-ffed-4c97-83c9-24788f5e7d0c'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
IND = {'fdi_mfg_ytd': r'công nghiệp chế biến,? chế tạo', 'fdi_re_ytd': r'kinh doanh bất động sản', 'fdi_construction_ytd': r'^\s*xây dựng',
       'fdi_accommodation_ytd': r'lưu trú và ăn uống', 'fdi_transport_ytd': r'vận tải kho bãi', 'fdi_ict_ytd': r'thông tin và truyền thông',
       'fdi_total_ytd': r'^\s*tổng số'}
MIN_TEXT = 200  # characters; below this the PDF is treated as having no text layer


class FetchError(Exception):
    pass


def check_response(status, ctype, body, kind):
    """Validate one HTTP response before anything parses it. kind: 'html' or 'pdf'. Returns the body (str for html)."""
    if status != 200:
        raise FetchError(f'HTTP {status}')
    ct = (ctype or '').lower()
    if kind == 'pdf':
        if 'pdf' not in ct and 'octet-stream' not in ct:
            raise FetchError(f'Content-Type không phải PDF: {ctype!r}')
        if not body.startswith(b'%PDF-'):
            raise FetchError('nội dung không bắt đầu bằng %PDF-')
        return body
    if 'html' not in ct:
        raise FetchError(f'Content-Type không phải HTML: {ctype!r}')
    try:
        return body.decode('utf-8')
    except UnicodeDecodeError as e:
        raise FetchError(f'không giải mã được UTF-8: {e}')


def fetch(url, kind='html'):
    """Download with curl (works on the CI runner and on Windows); returns the checked body."""
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / 'body'
        p = subprocess.run(['curl', '-sL', '-m', '120', '-A', UA, '-o', str(f), '-w', '%{http_code}\n%{content_type}', url],
                           capture_output=True)
        if p.returncode != 0:
            raise FetchError(f'curl lỗi {p.returncode}: {p.stderr.decode("utf-8", "replace").strip()}')
        status, _, ctype = p.stdout.decode('ascii', 'replace').partition('\n')
        body = f.read_bytes() if f.exists() else b''
    return check_response(int(status or 0), ctype.strip(), body, kind)


def check_text(text):
    """Reject empty extractions before parsing (scanned PDF or failed extractor)."""
    if text is None or len(text.strip()) < MIN_TEXT:
        raise FetchError('text rỗng sau khi trích PDF')
    return text


def text_pdftotext(path):
    if not shutil.which('pdftotext'):
        raise FetchError('không có pdftotext')
    p = subprocess.run(['pdftotext', '-layout', '-enc', 'UTF-8', str(path), '-'], capture_output=True)
    if p.returncode != 0:
        raise FetchError(f'pdftotext lỗi {p.returncode}')
    try:
        return check_text(p.stdout.decode('utf-8'))
    except UnicodeDecodeError as e:
        raise FetchError(f'pdftotext trả về không phải UTF-8: {e}')


def text_pypdf(path):
    try:
        from pypdf import PdfReader
    except ImportError:
        raise FetchError('không có pypdf')
    r = PdfReader(str(path))
    return check_text('\n'.join(pg.extract_text(extraction_mode='layout') or '' for pg in r.pages))


EXTRACTORS = (('pdftotext', text_pdftotext), ('pypdf', text_pypdf))


def vn(t):
    return float(t.replace('.', '').replace(',', '.'))


NUM = r'\d{1,3}(?:\.\d{3})*(?:,\d+)?'


def row_values(rest):
    """Numeric columns of one industry row after its name: [n_new, cap_new, n_adj, cap_adj, n_deal, val_deal, total]
    and the change (fraction) — or None when the row does not hold exactly these columns."""
    ch = re.search(r'([↑↓])\s*([\d.,]+)\s*%', rest)
    body = rest[:ch.start()] if ch else rest
    toks = re.findall(r'-|' + NUM, body)
    i = 0
    while len(toks) > 7 and i < len(toks) - 1:   # "-   38,76" is a negative adjustment, a lone "-" is zero
        if toks[i] == '-' and toks[i + 1] != '-':
            toks[i:i + 2] = ['-' + toks[i + 1]]
        i += 1
    if len(toks) != 7:
        return None
    try:
        v = [0.0 if t == '-' else (-vn(t[1:]) if t.startswith('-') else vn(t)) for t in toks]
    except ValueError:
        return None
    if abs(v[1] + v[3] + v[5] - v[6]) > 0.03:     # columns must add up, else the layout was misread
        return None
    c = (1 if ch.group(1) == '↑' else -1) * vn(ch.group(2)) / 100 if ch else None
    return v, c


def parse(text):
    """Parse one report text. Returns (YYYY-MM, {key: (value, same_period_last_year or None)}) or (None, {})."""
    m = re.search(r'BÁO CÁO NHANH ĐẦU TƯ NƯỚC NGOÀI\s+(\d{1,2})\s+THÁNG\s+NĂM\s+(\d{4})', text, re.I)
    if not m:
        return None, {}
    key, out = f'{m.group(2)}-{int(m.group(1)):02d}', {}
    r = re.search(r'Vốn thực hiện\s+triệu USD\s+(' + NUM + r')\s+(' + NUM + r')\s+([↑↓])\s*([\d.,]+)\s*%', text)
    if r:
        prev, cur = vn(r.group(1)), vn(r.group(2))
        c = (1 if r.group(3) == '↑' else -1) * vn(r.group(4))
        if prev > 0 and abs((cur / prev - 1) * 100 - c) <= 0.15:
            out['fdi_realized_ytd'] = (cur, prev)
    a = text.find('THEO NGÀNH')
    b = text.find('THEO ĐỐI TÁC', a + 1) if a >= 0 else -1
    sec = text[a:b] if a >= 0 and b > a else ''
    for line in sec.splitlines():
        s = re.sub(r'^\s*\d+\s+', '', line.strip())   # drop the TT column
        if not s:
            continue
        name = re.split(r'\s{2,}|\s(?=\d)', s, maxsplit=1)[0].lower()
        for k, rx in IND.items():
            if k in out or not re.search(rx, name):
                continue
            rv = row_values(s[len(name):])
            if rv:
                v, c = rv
                out[k] = (v[6], v[6] / (1 + c) if c is not None and c > -1 else None)
    st = re.search(r'Hoạt động kinh doanh bất động sản\s+[\d.]+\s+([\d.]+,\d+)\s+[\d,]+%', text)
    if st:
        out['fdi_re_stock'] = (vn(st.group(1)), None)
    return key, out


def parse_pdf(path, log=print):
    """Run every available extractor; keep values that pass the row checks; drop keys where extractors disagree."""
    key, vals = None, {}
    for name, fn in EXTRACTORS:
        try:
            text = fn(path)
        except FetchError as e:
            log(f'  {name}: {e}')
            continue
        k, v = parse(text)
        if not k:
            log(f'  {name}: không thấy tiêu đề báo cáo')
            continue
        if key and k != key:
            log(f'  {name}: kỳ {k} khác {key}, bỏ')
            continue
        key = k
        for kk, vv in v.items():
            if kk in vals and vals[kk] is not None and abs(vals[kk][0] - vv[0]) > 0.005:
                log(f'  {name}: {kk} {vv[0]} ≠ {vals[kk][0]}, bỏ chỉ tiêu')
                vals[kk] = None
            elif kk not in vals:
                vals[kk] = vv
        log(f'  {name}: {len(v)} chỉ tiêu qua kiểm tra')
    return key, {k: v for k, v in vals.items() if v is not None}


def main():
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'series': {}, 'files': {}}
    S, files = old['series'], old['files']
    try:
        ids = sorted(set(re.findall(r'CatID/5102536e-ffed-4c97-83c9-24788f5e7d0c/NewsID/([0-9a-f-]+)', fetch(LIST))))
    except FetchError as e:
        print(f'FIA: không tải được trang danh sách ({e}); giữ nguyên {OUT.name}', file=sys.stderr)
        return 1
    errors = 0
    for nid in ids:
        url = f'{BASE}/Detail/CatID/5102536e-ffed-4c97-83c9-24788f5e7d0c/NewsID/{nid}/MenuID/'
        try:
            page = fetch(url)
        except FetchError as e:
            print(f'FIA {nid}: {e}', file=sys.stderr)
            errors += 1
            continue
        pdf = next((p for p in re.findall(r'(/Portals/[^"\']*NewsAttach/[^"\']*\.pdf)', page) if 'FDI' in p), None)
        if not pdf:
            continue
        purl = BASE + pdf.replace(' ', '%20')
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / 'r.pdf'
            try:
                f.write_bytes(fetch(purl, 'pdf'))
            except FetchError as e:
                print(f'FIA {purl}: {e}', file=sys.stderr)
                errors += 1
                continue
            print(purl)
            key, vals = parse_pdf(f)
        if not key or not vals:
            print(f'FIA {purl}: không đọc được số liệu đã kiểm', file=sys.stderr)
            errors += 1
            continue
        files[key] = purl
        ly = f'{int(key[:4]) - 1}{key[4:]}'
        for k, (cur, prev) in vals.items():
            S.setdefault(k, {})[key] = round(cur, 2)
            if prev is not None:
                S[k].setdefault(ly, round(prev, 2))  # last year's same period, implied by the reported change
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps({'source': 'Cục Đầu tư nước ngoài · báo cáo tình hình thu hút FDI hằng tháng', 'url': LIST,
                             'files': dict(sorted(files.items())),
                             'series': {k: dict(sorted(v.items())) for k, v in S.items()}}, ensure_ascii=False, indent=0) + '\n')
    print({k: (len(v), list(sorted(v.items()))[-1]) for k, v in S.items()})
    return 0  # partial failures are logged above; the file keeps every month already read


if __name__ == '__main__':
    sys.exit(main())
