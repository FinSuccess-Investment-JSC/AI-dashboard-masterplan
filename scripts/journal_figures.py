#!/usr/bin/env python3
"""Ảnh gốc (chart/bảng) trong tóm tắt Nhật ký chuyên viên (18/12/2026).

Hai bước, dùng trong routine C (updates/sector-journal-routine.md):

1) Xem trang:   python3 scripts/journal_figures.py pages <file.pdf> [--first 1 --last 8] [--out DIR]
   Xuất ảnh từng trang (PNG 100 dpi) có lưới 10% để AI đọc bằng Read và ước vùng cần cắt.

2) Gắn ảnh:     python3 scripts/journal_figures.py embed <Ngành> <id>
   Thay mọi chỗ giữ chỗ trong bodyHtml của mục <id> trong <Ngành>/journal.json:
       {{FIG:<đường dẫn file trong repo>|<trang>|<x0>,<y0>,<x1>,<y1>}}
   (tọa độ là tỷ lệ 0–1 của bề ngang/bề cao trang, gốc ở góc trên trái)
   hoặc với file ảnh: {{FIG:<đường dẫn ảnh>}}
   bằng khung ảnh của trang nhật ký: <div data-fr="1"><div data-sl data-r=".."><img src="data:image/jpeg;base64,.."></div></div>.
   Hai chỗ giữ chỗ liền nhau trong cùng một <p data-pair> thì xếp thành khung đôi.
   Bản xem trước từng ảnh cắt ở /tmp/journal-fig/<id>-N.jpg để kiểm lại bằng Read.
"""
import base64, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIG = re.compile(r'\{\{FIG:([^|}]+)(?:\|(\d+)\|([\d.]+),([\d.]+),([\d.]+),([\d.]+))?\}\}')
DPI, MAXW, PREV = 170, 1400, '/tmp/journal-fig'


def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout


def page_size(pdf, page):
    out = run(['pdfinfo', '-f', str(page), '-l', str(page), pdf])
    m = re.search(r'Page\s+%d size:\s+([\d.]+) x ([\d.]+)' % page, out) or re.search(r'Page size:\s+([\d.]+) x ([\d.]+)', out)
    return float(m.group(1)), float(m.group(2))


def jpeg_size(b):
    i = 2
    while i < len(b):
        if b[i] != 0xFF: i += 1; continue
        mk = b[i + 1]
        if mk in (0xC0, 0xC1, 0xC2):
            return int.from_bytes(b[i + 7:i + 9], 'big'), int.from_bytes(b[i + 5:i + 7], 'big')
        i += 2 + int.from_bytes(b[i + 2:i + 4], 'big')
    return 1, 1


def crop_pdf(pdf, page, box):
    x0, y0, x1, y1 = box
    if not (0 <= x0 < x1 <= 1 and 0 <= y0 < y1 <= 1):
        raise ValueError('vùng cắt phải là tỷ lệ 0–1, x0<x1, y0<y1: %s' % (box,))
    w, h = page_size(pdf, page)
    dpi = DPI
    if (x1 - x0) * w / 72 * dpi > MAXW: dpi = int(MAXW / ((x1 - x0) * w / 72))
    W, H = w / 72 * dpi, h / 72 * dpi
    with tempfile.TemporaryDirectory() as d:
        run(['pdftoppm', '-f', str(page), '-l', str(page), '-r', str(dpi), '-jpeg', '-jpegopt', 'quality=82',
             '-x', str(int(x0 * W)), '-y', str(int(y0 * H)), '-W', str(int((x1 - x0) * W)), '-H', str(int((y1 - y0) * H)),
             '-singlefile', pdf, os.path.join(d, 'c')])
        return open(os.path.join(d, 'c.jpg'), 'rb').read()


def image_file(path):
    ext = path.lower().rsplit('.', 1)[-1]
    try:
        from PIL import Image
        im = Image.open(path).convert('RGB')
        if max(im.size) > MAXW: im.thumbnail((MAXW, MAXW))
        import io; bio = io.BytesIO(); im.save(bio, 'JPEG', quality=82); return bio.getvalue()
    except ImportError:
        if ext in ('jpg', 'jpeg'): return open(path, 'rb').read()
        raise SystemExit('Cần Pillow để đọc ảnh %s (pip install pillow)' % path)


def cmd_pages(args):
    pdf = args[0]
    first = int(args[args.index('--first') + 1]) if '--first' in args else 1
    last = int(args[args.index('--last') + 1]) if '--last' in args else first + 9
    out = args[args.index('--out') + 1] if '--out' in args else os.path.join(PREV, 'pages')
    os.makedirs(out, exist_ok=True)
    base = os.path.join(out, os.path.splitext(os.path.basename(pdf))[0])
    run(['pdftoppm', '-f', str(first), '-l', str(last), '-r', '100', '-png', pdf, base])
    try:
        from PIL import Image, ImageDraw
        for f in sorted(os.listdir(out)):
            if not f.startswith(os.path.basename(base)) or not f.endswith('.png'): continue
            p = os.path.join(out, f); im = Image.open(p).convert('RGB'); dr = ImageDraw.Draw(im); w, h = im.size
            for k in range(1, 10):
                dr.line([(w * k / 10, 0), (w * k / 10, h)], fill=(255, 0, 0), width=1)
                dr.line([(0, h * k / 10), (w, h * k / 10)], fill=(255, 0, 0), width=1)
                dr.text((w * k / 10 + 2, 2), '.%d' % k, fill=(255, 0, 0)); dr.text((2, h * k / 10 + 2), '.%d' % k, fill=(255, 0, 0))
            im.save(p)
    except ImportError:
        print('(không có Pillow: ảnh trang không có lưới)')
    print('\n'.join(sorted(os.path.join(out, f) for f in os.listdir(out) if f.startswith(os.path.basename(base)))))


def frame(slots):
    return '<div data-fr="%d">%s</div>' % (len(slots), ''.join(
        '<div data-sl data-r="%.3f"><img src="data:image/jpeg;base64,%s" data-w="l"></div>' % (r, b64) for b64, r in slots))


def cmd_embed(args):
    sector, eid = args[0], args[1]
    jp = os.path.join(ROOT, sector, 'journal.json')
    data = json.load(open(jp, encoding='utf-8'))
    e = next((x for x in data.get('entries', []) if x.get('id') == eid), None)
    if not e: raise SystemExit('Không thấy mục %s trong %s' % (eid, jp))
    html, n, errs = e.get('bodyHtml', ''), [0], []
    os.makedirs(PREV, exist_ok=True)

    def one(m):
        path = os.path.join(ROOT, m.group(1).strip())
        if m.group(2): b = crop_pdf(path, int(m.group(2)), tuple(float(m.group(i)) for i in range(3, 7)))
        else: b = image_file(path)
        n[0] += 1
        open(os.path.join(PREV, '%s-%d.jpg' % (eid, n[0])), 'wb').write(b)
        w, h = jpeg_size(b)
        return base64.b64encode(b).decode(), w / max(h, 1)

    def safe(m):
        try: return frame([one(m)])
        except Exception as ex: errs.append('%s: %s' % (m.group(0), ex)); return ''

    def pair(m):
        figs = list(FIG.finditer(m.group(1)))
        try: return frame([one(f) for f in figs[:2]])
        except Exception as ex: errs.append('%s: %s' % (m.group(0), ex)); return ''

    html = re.sub(r'<p data-pair>\s*((?:\{\{FIG:[^}]+\}\}\s*){2})</p>', pair, html)
    html = re.sub(r'<p>\s*(\{\{FIG:[^}]+\}\})\s*</p>', lambda m: safe(FIG.match(m.group(1))), html)
    html = FIG.sub(safe, html)
    e['bodyHtml'] = html
    json.dump(data, open(jp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(jp, 'a').write('\n')
    print('Đã gắn %d ảnh vào %s/%s; xem trước ở %s/%s-*.jpg' % (n[0], sector, eid, PREV, eid))
    for x in errs: print('LỖI', x)
    if errs: sys.exit(1)


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('pages', 'embed'): raise SystemExit(__doc__)
    (cmd_pages if sys.argv[1] == 'pages' else cmd_embed)(sys.argv[2:])
