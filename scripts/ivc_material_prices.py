#!/usr/bin/env python3
"""Giá vật liệu xây dựng theo vùng — Viện Kinh tế xây dựng (Bộ Xây dựng), báo cáo diễn biến thị trường VLXD theo quý.

Lớp 1 (raw) của hệ thống tracking giá VLXD (VLXD › Bức tranh ngành › 01 Toàn ngành › Diễn biến giá vật liệu xây dựng):
  fetch    quét chuyên mục "Các báo cáo nghiên cứu thị trường", tìm báo cáo VLXD theo quý (2022 trở đi), tải file gốc
           (PDF/DOCX) vào data/raw/ivc-material/files/, ghi manifest.json (URL trang, URL file, ngày tải lên theo đường dẫn,
           ngày báo cáo, sha256, ngày truy cập). File cùng URL đổi nội dung → lưu bản mới (phiên bản), không ghi đè.
  extract  bóc các bảng "Giá <vật liệu> tại các vùng/khu vực" của từng file → data/raw/ivc-material/extracted/<id>.json
           (giữ nguyên chữ nhãn, số thô, trang, chú thích bảng). Không sửa số; đối chiếu, chọn số làm ở build_material_prices.py.

    python scripts/ivc_material_prices.py            # fetch + extract (CI hằng tuần)
    python scripts/ivc_material_prices.py extract    # chỉ bóc lại từ file đã có

Lỗi mạng: giữ nguyên dữ liệu đã có, ghi trạng thái vào manifest["last_run"]; không bao giờ tạo số cho kỳ mới.
"""
import datetime as dt
import hashlib
import html
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/ivc-material'
FILES = RAW / 'files'
EXTRACTED = RAW / 'extracted'
MANIFEST = RAW / 'manifest.json'
BASE = 'https://kinhtexaydung.gov.vn'
LISTING = BASE + '/chuyen-muc-thong-tin-cong-bo/cac-bao-cao-nghien-cuu-thi-truong/'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
# Trang báo cáo VLXD theo quý: "...thi-truong-vat-lieu-xay-dung-quy-iv-2025/", "...thi-truong-vlxd-quy-iii-2023-va-du-bao-..."
REPORT = re.compile(r'href="(https://kinhtexaydung\.gov\.vn/thong-tin-cong-bo/[^"]*?(?:vat-lieu-xay-dung|vlxd)-quy-(i|ii|iii|iv)-(\d{4})[^"]*/)"')
ROMAN = {'i': 1, 'ii': 2, 'iii': 3, 'iv': 4}
ATTACH = re.compile(r'href="(https://kinhtexaydung\.gov\.vn/wp-content/uploads/(\d{4})/(\d{2})/[^"]+\.(?:pdf|docx))"', re.I)
FIRST_YEAR = 2022  # 2021 trở về trước báo cáo ghi giá theo chủng loại, không phải giá bình quân vùng → không cùng định nghĩa

MATERIALS = [  # (khóa, mẫu chú thích bảng, đơn vị mặc định)
    ('steel', r'giá thép', 'VND/kg'),
    ('cement', r'giá xi măng', 'VND/kg'),
    ('sand', r'giá cát', 'VND/m3'),
    ('stone', r'giá đá', 'VND/m3'),
    ('asphalt', r'giá nhựa đường', 'VND/kg'),
    ('brick', r'giá gạch xây tại các (vùng|khu vực)', 'VND/viên'),
]
GEO = [  # nhãn trong báo cáo → mã vùng (6 vùng của nguồn + 2 thành phố)
    (r'trung du', 'V1'), (r'đồng bằng sông hồng', 'V2'), (r'bắc trung bộ', 'V3'), (r'tây nguyên', 'V4'),
    (r'đông nam bộ', 'V5'), (r'cửu long', 'V6'), (r'^vùng ?([1-6])$', None), (r'hà ?nội', 'HN'), (r'hồ ?chí ?minh', 'HCM'),
]
NUM = re.compile(r'^\d{1,3}(?:\.\d{3})+$|^\d{3,}$')
PERIOD = re.compile(r'(?:Q|Quý\s*)?\s*(IV|III|II|I)\s*/\s*(\d{4})')


def now():
    return dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def get(url, out=None):
    args = ['curl', '-sfL', '-m', '180', '-A', UA, url] + (['-o', str(out)] if out else [])
    r = subprocess.run(args, check=True, capture_output=True)
    return r.stdout.decode('utf-8', 'replace') if out is None else None


def sha256(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def load_manifest():
    return json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {'source': 'Viện Kinh tế xây dựng – Bộ Xây dựng', 'listing': LISTING, 'files': []}


def save_manifest(m):
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(m, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def report_date(name, text=''):
    """Ngày số liệu của báo cáo: tên file '...-16-12-2025.pdf' / 'quy-2-2024-20-06-24'; nếu không có thì câu 'Tính đến ngày dd/mm/yyyy'."""
    m = re.search(r'(\d{1,2})-(\d{1,2})-(\d{4}|\d{2})(?:-\d)?\.(?:pdf|docx)$', name)
    if m:
        y = int(m.group(3)); y = y + 2000 if y < 100 else y
        return f'{y:04d}-{int(m.group(2)):02d}-{int(m.group(1)):02d}'
    m = re.search(r'[Tt]ính đến ngày (\d{1,2})/(\d{1,2})/(\d{4})', text)
    return f'{m.group(3)}-{int(m.group(2)):02d}-{int(m.group(1)):02d}' if m else None


def fetch():
    m = load_manifest()
    pages, errors = {}, []
    for i in range(1, 15):
        url = LISTING if i == 1 else f'{LISTING}page/{i}/'
        try:
            body = get(url)
        except subprocess.CalledProcessError as e:
            if i == 1:
                errors.append(f'listing: curl {e.returncode}')
            break
        found = REPORT.findall(body)
        for href, q, y in found:
            if int(y) >= FIRST_YEAR:
                pages[href] = f'{y}Q{ROMAN[q]}'
        if 'page/%d/' % (i + 1) not in body:
            break
    known = {(f['file_url'], f['sha256']) for f in m['files']}
    by_url = {}
    for f in m['files']:
        by_url.setdefault(f['file_url'], []).append(f)
    new = 0
    for page, period in sorted(pages.items(), key=lambda x: x[1]):
        try:
            body = get(page)
        except subprocess.CalledProcessError as e:
            errors.append(f'{page}: curl {e.returncode}')
            continue
        pub = re.search(r'article:published_time" content="([^"]+)"', body)
        for furl, uy, um in sorted(set(ATTACH.findall(body))):
            name = furl.rsplit('/', 1)[-1]
            tmp = FILES / ('.tmp-' + name)
            FILES.mkdir(parents=True, exist_ok=True)
            try:
                get(furl, tmp)
            except subprocess.CalledProcessError as e:
                errors.append(f'{furl}: curl {e.returncode}')
                tmp.unlink(missing_ok=True)
                continue
            h = sha256(tmp)
            if (furl, h) in known:
                tmp.unlink()
                for f in by_url.get(furl, []):
                    f['last_checked_at'] = now()
                continue
            ver = len(by_url.get(furl, [])) + 1
            dest = FILES / (name if ver == 1 else f'v{ver}-{name}')
            tmp.replace(dest)
            fid = re.sub(r'[^a-z0-9]+', '-', f'{period}-{name.rsplit(".", 1)[0]}'.lower()).strip('-') + ('' if ver == 1 else f'-v{ver}')
            m['files'].append({'id': fid, 'report_period': period, 'page_url': page, 'file_url': furl, 'file': str(dest.relative_to(ROOT)).replace('\\', '/'),
                               'uploaded': f'{uy}-{um}', 'page_published_at': pub.group(1) if pub else None, 'report_date': report_date(name),
                               'sha256': h, 'bytes': dest.stat().st_size, 'version': ver, 'fetched_at': now(), 'last_checked_at': now()})
            new += 1
    m['last_run'] = {'at': now(), 'report_pages': len(pages), 'new_files': new, 'errors': errors, 'status': 'ok' if not errors else ('partial' if pages else 'failed')}
    save_manifest(m)
    print(f'ivc fetch: {len(pages)} trang báo cáo, {new} file mới, lỗi: {errors or "không"}')


# ---------------------------------------------------------------- bóc bảng
def geo_of(label):
    t = re.sub(r'\s+', ' ', label.replace('\n', ' ')).strip().lower()
    t = re.sub(r'^\d+\s*', '', t).replace('tp.', '').strip()
    for pat, code in GEO:
        mm = re.search(pat, t)
        if mm:
            return code or 'V' + mm.group(1)
    return None


def periods_from(text, count):
    """Dãy quý liên tiếp từ quý đầu tiên đọc được (tiêu đề PDF đôi khi vỡ chữ: 'III/202' + '5')."""
    toks = [(int(y), {'I': 1, 'II': 2, 'III': 3, 'IV': 4}[r]) for r, y in PERIOD.findall(text)]
    if not toks:
        return []
    y, q = toks[0]
    out = []
    for _ in range(count or len(toks)):
        out.append(f'{y}Q{q}')
        q += 1
        if q == 5:
            y, q = y + 1, 1
    # các quý đọc được phải nằm đúng thứ tự trong dãy (cho phép thiếu quý bị vỡ chữ)
    idx = [out.index(f'{a}Q{b}') if f'{a}Q{b}' in out else -1 for a, b in toks]
    seq_ok = all(i >= 0 for i in idx) and idx == sorted(idx) and len(set(idx)) == len(idx)
    return out if seq_ok else []


def parse_grid(rows, row_per_line=False):
    """rows: list of list[str|None] (một bảng). Trả {'periods': [...], 'rows': [{'label','geo','values'}]} hoặc None."""
    head_i, head = None, None
    for i, r in enumerate(rows[:4]):
        cells = [c or '' for c in r]
        if sum(1 for c in cells if re.search(r'Quý|/20\d\d|/202', c)) >= 3:
            head_i, head = i, cells
            break
    if head is None:
        return None
    # tiêu đề có thể trải 2 dòng ('Quý' một dòng, 'I/2024' dòng dưới)
    head_rows = [rows[head_i]] + ([rows[head_i + 1]] if head_i + 1 < len(rows) and not any(NUM.match((c or '').strip()) for c in rows[head_i + 1]) else [])
    text = ' '.join((c or '') for r in head_rows for c in r)
    pcols = sorted({j for r in head_rows for j, c in enumerate(r) if c and re.search(r'Quý|(IV|III|II|I)\s*/\s*20|/202', c)})
    n = sum(len(re.findall(r'Quý', c or '')) for c in head) or len(PERIOD.findall(text))
    periods = periods_from(text.replace('\n', ' '), n)
    if not periods:
        return None
    # cột của từng quý: gom các cột tiêu đề liền nhau thành n nhóm theo thứ tự
    groups = []
    for j in pcols:
        if groups and j - groups[-1][-1] <= 1 and len(groups) >= n:
            groups[-1].append(j)
        else:
            groups.append([j])
    centers = [sum(g) / len(g) for g in groups[:n]] if len(groups) >= n else None
    out, cur = [], None
    for r in rows[head_i + len(head_rows):]:
        cells = [(c or '').strip() for c in r]
        # số 1–2 chữ số là cột STT, trừ khi là nửa sau của nhãn 'Vùng' bị xuống dòng ('Vùng' / '3')
        wrap = cur is not None and cur['label'].strip().endswith('Vùng')
        labels = [c for c in cells if c and not NUM.match(c) and (wrap or not re.fullmatch(r'\d{1,2}', c))]
        nums = [(j, c) for j, c in enumerate(cells) if NUM.match(c)]
        lab = ' '.join(labels)
        starts = bool(re.match(r'(Vùng|TP|Thành phố|Trung du|Đồng bằng|Bắc Trung|Tây Nguyên|Đông Nam)', lab))
        if starts or cur is None or (row_per_line and nums):
            cur = {'label': lab, 'cells': []}
            out.append(cur)
        elif lab:
            cur['label'] += ' ' + lab
        cur['cells'] += nums
    res = []
    for g in out:
        vals = [None] * len(periods)
        if centers and len(g['cells']) <= len(periods):
            for j, c in g['cells']:
                k = min(range(len(centers)), key=lambda i: abs(centers[i] - j))
                if abs(centers[k] - j) <= 2.5 and vals[k] is None:
                    vals[k] = c
        if not centers or any(v is None for v in vals):
            if len(g['cells']) == len(periods):
                vals = [c for _, c in g['cells']]
        label = re.sub(r'\s+', ' ', g['label']).strip()
        res.append({'label': label, 'geo': geo_of(label), 'raw': vals, 'values': [int(v.replace('.', '')) if v else None for v in vals]})
    return {'periods': periods, 'rows': [r for r in res if r['label'] and any(v is not None for v in r['values'])]}


def material_of(caption):
    c = caption.lower()
    for key, pat, unit in MATERIALS:
        if re.search(pat, c):
            return key, unit
    return None, None


def unit_of(text, default):
    m = re.search(r'Đơn vị(?: tính)?\s*:\s*(đồng|nghìn đồng)\s*/\s*(kg|m3|m³|viên|tấn)', text)
    return ('VND/' + m.group(2).replace('m³', 'm3')) if m and m.group(1) == 'đồng' else default


def extract_pdf(path):
    import pdfplumber
    tables, caption, cap_page, cap_text = [], None, None, ''
    with pdfplumber.open(path) as pdf:
        full = []
        for pno, page in enumerate(pdf.pages, 1):
            text = page.extract_text() or ''
            full.append(text)
            lines = text.split('\n')
            caps = []  # (y, caption)
            for ln in lines:
                if re.match(r'^Bảng \d+\s*[:.]', ln.strip()):
                    hits = page.search(ln.strip()[:40]) if hasattr(page, 'search') else []
                    y = hits[0]['top'] if hits else 0
                    caps.append((y, ln.strip()))
            found = page.find_tables()
            for t in found:
                above = [c for c in caps if c[0] <= t.bbox[1]]
                if above:
                    caption, cap_page = above[-1][1], pno
                    idx = text.find(above[-1][1][:30])
                    cap_text = text[idx: idx + 300] if idx >= 0 else ''
                grid = parse_grid(t.extract())
                if not grid or not caption:
                    continue
                mat, unit = material_of(caption)
                if not mat:
                    continue
                tables.append({'caption': re.sub(r'\[\d+\]$', '', caption), 'material': mat, 'unit': unit_of(cap_text, unit), 'page': pno,
                               'caption_page': cap_page, **grid})
            if caps and not found:
                caption, cap_page = caps[-1][1], pno
    # bảng kéo sang trang sau (cùng chú thích): gộp hàng
    merged = []
    for t in tables:
        if merged and merged[-1]['caption'] == t['caption'] and merged[-1]['periods'] == t['periods']:
            merged[-1]['rows'] += t['rows']
            merged[-1]['pages'] = sorted(set(merged[-1]['pages'] + [t['page']]))
        else:
            t['pages'] = [t.pop('page')]
            merged.append(t)
    return merged, '\n'.join(full)


def extract_docx(path):
    x = zipfile.ZipFile(path).read('word/document.xml').decode('utf-8')
    body = re.search(r'<w:body>(.*)</w:body>', x, re.S).group(1)
    txt = lambda frag: html.unescape(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', frag)))
    tables, caption, unit_hint, full = [], None, '', []
    for blk in re.finditer(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>', body, re.S):
        frag = blk.group(0)
        if frag.startswith('<w:p'):
            t = txt(frag).strip()
            full.append(t)
            if re.match(r'^Bảng \d+\s*[:.]', t):
                caption, unit_hint = t, ''
            elif caption and re.match(r'Đơn vị', t):
                unit_hint = t
            continue
        rows = [[txt(c).strip() for c in re.findall(r'<w:tc>.*?</w:tc>', r, re.S)] for r in re.findall(r'<w:tr[ >].*?</w:tr>', frag, re.S)]
        if not caption:
            continue
        mat, unit = material_of(caption)
        kind = None
        if mat == 'cement' and rows and rows[0] and re.match(r'Đơn vị', rows[0][0]):
            kind = 'cement_plant'  # 2022–Q2/2024: giá xi măng theo nhà máy, không theo vùng
        grid = parse_grid(rows, row_per_line=bool(kind)) if mat else None
        if grid:
            if kind:
                for r in grid['rows']:
                    r['geo'] = None
            tables.append({'caption': caption, 'material': mat if not kind else 'cement_plant', 'unit': unit_of(unit_hint, unit), 'pages': None, **grid})
        caption = None
    return tables, '\n'.join(full)


def extract():
    m = load_manifest()
    EXTRACTED.mkdir(parents=True, exist_ok=True)
    for f in m['files']:
        p = ROOT / f['file']
        out = EXTRACTED / (f['id'] + '.json')
        if out.exists():
            prev = json.loads(out.read_text(encoding='utf-8'))
            if prev.get('sha256') == f['sha256'] and 'error' not in prev:  # lần trước lỗi thì trích lại
                continue
        try:
            tables, text = (extract_pdf if p.suffix.lower() == '.pdf' else extract_docx)(p)
        except Exception as e:  # file hỏng/định dạng lạ: ghi lỗi, không chặn các file khác
            out.write_text(json.dumps({'id': f['id'], 'sha256': f['sha256'], 'error': repr(e)}, ensure_ascii=False) + '\n', encoding='utf-8')
            continue
        f['report_date'] = f.get('report_date') or report_date(p.name, text)
        out.write_text(json.dumps({'id': f['id'], 'file': f['file'], 'sha256': f['sha256'], 'report_period': f['report_period'], 'report_date': f['report_date'],
                                   'extracted_at': now(), 'tables': tables}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print('extracted', f['id'], len(tables), 'bảng')
    save_manifest(m)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('fetch', 'all'):
        try:
            fetch()
        except Exception as e:  # mạng lỗi: giữ dữ liệu cũ
            mm = load_manifest(); mm['last_run'] = {'at': now(), 'status': 'failed', 'errors': [repr(e)]}; save_manifest(mm)
            print('ivc fetch lỗi, giữ dữ liệu cũ:', e)
    if cmd in ('extract', 'all'):
        extract()
