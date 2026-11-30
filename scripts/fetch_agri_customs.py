#!/usr/bin/env python3
"""Xuất nhập khẩu nông sản theo tháng từ biểu 2X/2N của Cục Hải quan, cho dashboard Nông nghiệp (Nong-nghiep/, S05).

Bổ sung cho scripts/fetch_customs.py (bot dùng chung mọi ngành, đọc bằng `pdftotext -layout` của poppler): connector này đọc
PDF bằng pypdf nên chạy được cả trên Windows (pdftotext của xpdf/MinGW làm hỏng tiếng Việt). Danh mục công bố, chọn bản
chính thức > điều chỉnh > sơ bộ: dùng lại fetch_customs.releases().

Mỗi dòng mặt hàng trong biểu có dạng "<stt> <tên> <đơn vị> <lượng tháng> <trị giá tháng> <lượng lũy kế> <trị giá lũy kế><%…>";
dòng chỉ có trị giá: "<tên> USD <trị giá tháng> <trị giá lũy kế><%…>". Chỉ lấy hai cột của THÁNG (cột lũy kế dính với cột %,
không dùng). Dòng con bắt đầu bằng "-" (vd "- Sắn") lưu riêng, gắn parent, không cộng vào nhóm cha.

    python scripts/fetch_agri_customs.py [--since 2019] [--recent 60]   # ghi data/raw/public/agri-customs.json

Lưu theo tháng: URL file, loại bản (sơ bộ/điều chỉnh/chính thức), SHA-256 của PDF, thời điểm tải. PDF lưu tạm ở
data/raw/customs-pdf/ (không đưa lên repo). Đối soát: trị giá cà phê/gạo phải khớp bot fetch_customs.py cùng tháng, cùng file.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import pypdf

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_customs as fc  # noqa: E402

OUT = ROOT / 'data/raw/public/agri-customs.json'
CACHE = ROOT / 'data/raw/customs-pdf'
# khóa -> (biểu, regex tên dòng sau khi chuẩn hóa, tên hiển thị, dòng cha nếu là dòng con)
SPEC = {
    'x_fruit': ('2X', r'^hàng rau quả$', 'Hàng rau quả', None),
    'x_cashew': ('2X', r'^hạt điều$', 'Hạt điều', None),
    'x_coffee': ('2X', r'^cà phê$', 'Cà phê', None),
    'x_tea': ('2X', r'^chè$', 'Chè', None),
    'x_pepper': ('2X', r'^hạt tiêu$', 'Hạt tiêu', None),
    'x_cinnamon': ('2X', r'^quế và hoa quế$', 'Quế và hoa quế', None),
    'x_rice': ('2X', r'^gạo$', 'Gạo', None),
    'x_cassava': ('2X', r'^sắn và (các )?sản phẩm (từ )?sắn$', 'Sắn và sản phẩm sắn', None),
    'x_cassava_raw': ('2X', r'^- ?sắn$', 'Sắn (dòng con)', 'x_cassava'),
    'x_rubber': ('2X', r'^cao su$', 'Cao su', None),
    'x_seafood': ('2X', r'^hàng thu?ỷ sản$|^hàng thủy sản$', 'Hàng thủy sản', None),
    'x_wood': ('2X', r'^gỗ và sản phẩm gỗ$', 'Gỗ và sản phẩm gỗ', None),
    'x_veg_oil': ('2X', r'^dầu mỡ động,? thực vật$', 'Dầu mỡ động thực vật', None),
    'x_feed': ('2X', r'^thức ăn gia súc và nguyên liệu$', 'Thức ăn gia súc và nguyên liệu', None),
    'x_fert': ('2X', r'^phân bón các loại$', 'Phân bón các loại', None),
    'm_fruit': ('2N', r'^hàng rau quả$', 'Hàng rau quả', None),
    'm_cashew': ('2N', r'^hạt điều$', 'Hạt điều', None),
    'm_wheat': ('2N', r'^lúa mì$', 'Lúa mì', None),
    'm_corn': ('2N', r'^ngô$', 'Ngô', None),
    'm_soy': ('2N', r'^đậu tương$', 'Đậu tương', None),
    'm_feed': ('2N', r'^thức ăn gia súc và nguyên liệu$', 'Thức ăn gia súc và nguyên liệu', None),
    'm_fert': ('2N', r'^phân bón các loại$', 'Phân bón các loại', None),
    'm_pesticide': ('2N', r'^thuốc trừ sâu và nguyên liệu$', 'Thuốc trừ sâu và nguyên liệu', None),
    'm_cassava': ('2N', r'^sắn và (các )?sản phẩm (từ )?sắn$', 'Sắn và sản phẩm sắn', None),
    'm_rubber': ('2N', r'^cao su$', 'Cao su', None),
    'm_cotton': ('2N', r'^bông các loại$', 'Bông các loại', None),
    'm_wood': ('2N', r'^gỗ và sản phẩm gỗ$', 'Gỗ và sản phẩm gỗ', None),
    'm_veg_oil': ('2N', r'^dầu mỡ động,? thực vật$', 'Dầu mỡ động thực vật', None),
    'm_milk': ('2N', r'^sữa và sản phẩm sữa$', 'Sữa và sản phẩm sữa', None),
    'm_meat': ('2N', r'^thịt và (các )?sản phẩm (từ )?thịt$', 'Thịt và sản phẩm từ thịt', None),
    'm_seafood': ('2N', r'^hàng thủy sản$|^hàng thuỷ sản$', 'Hàng thủy sản', None),
}
ROW = re.compile(r'^\s*(?:\d+\s+|-\s*)?(?P<name>.+?)\s+(?P<unit>Tấn|USD)\s+(?P<rest>[\d.,\s-].*)$')
NUM = re.compile(r'^\d{1,3}(?:\.\d{3})*$')


def norm(s):
    s = unicodedata.normalize('NFC', s or '').replace('thuỷ', 'thủy').replace('hoá', 'hóa')
    return re.sub(r'\s+', ' ', s).strip().lower()


def parse(pdf):
    """{tên chuẩn hóa: (lượng tháng hoặc None, trị giá tháng USD)} — lấy dòng đầu tiên gặp của mỗi tên."""
    out = {}
    text = '\n'.join((p.extract_text() or '') for p in pypdf.PdfReader(str(pdf)).pages)
    for ln in text.split('\n'):
        child = bool(re.match(r'^\s*-\s*\S', ln))
        m = ROW.match(ln)
        if not m:
            continue
        name = ('- ' if child else '') + norm(m.group('name'))
        toks = [t for t in re.split(r'\s{2,}|\s(?=\d)', m.group('rest').strip()) if t]
        toks = [t.strip() for t in toks]
        def num(t):
            return int(t.replace('.', '')) if t and NUM.match(t) else None
        if m.group('unit') == 'Tấn':
            q, v = (num(toks[0]) if toks else None), (num(toks[1]) if len(toks) > 1 else None)
        else:
            q, v = None, num(toks[0]) if toks else None
        if v is not None and name not in out:
            out[name] = (q, v)
    # bản chính thức 2023–2026: mỗi ô một dòng, có khi tách từng chữ → đọc theo luồng ô; giữ cách đọc ra nhiều dòng hơn
    cells = parse_cells(text.split('\n'))
    return cells if len(cells) > len(out) else out


def parse_cells(lines):
    """Đọc luồng ô: [stt] <tên (có thể bị tách mảnh)> <Tấn|USD> <lượng tháng> <trị giá tháng> … (bản chính thức)."""
    out, buf, i = {}, [], 0
    cells = [c for c in (x.strip() for x in lines) if c]
    while i < len(cells):
        c = cells[i]
        if c in ('Tấn', 'USD') and buf:
            raw = buf
            child = raw[0].startswith('-')
            parts = [p.lstrip('-').strip() for p in raw if p.lstrip('-').strip()]
            name = ''.join(parts) if parts and all(len(p) <= 4 for p in parts) else ' '.join(parts)
            name = ('- ' if child else '') + norm(name)
            nums = []
            j = i + 1
            while j < len(cells) and len(nums) < 2 and NUM.match(cells[j]):
                nums.append(int(cells[j].replace('.', '')))
                j += 1
            if c == 'Tấn' and len(nums) == 2:
                val = (nums[0], nums[1])
            elif c == 'USD' and nums:
                val = (None, nums[0])
            else:
                val = None
            if val and name not in out:
                out[name] = val
            buf, i = [], j
            continue
        if NUM.match(c) or re.fullmatch(r'-?\d+,\d+', c):
            buf = []
        else:
            buf.append(c)
            buf = buf[-12:]
        i += 1
    return out


def get(table, rx, child):
    for name, val in table.items():
        is_child = name.startswith('- ')
        if is_child != bool(child):
            continue
        if re.search(rx, name if child else name):
            return val
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=2019)
    ap.add_argument('--recent', type=int, default=0, help='chỉ các bản công bố trong N ngày gần nhất; gộp vào file cũ')
    a = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    rel = {k: v for k, v in fc.releases(a.since, a.recent).items() if k[0] in ('2X', '2N')}
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'series': {}, 'files': {}}
    series = {k: dict(v) for k, v in old.get('series', {}).items()}
    files = dict(old.get('files', {}))
    miss = []
    for (rep, y, mo), (url, kind) in sorted(rel.items()):
        f = CACHE / re.sub(r'[^\w.()-]', '_', url.split('TONG_CUC/')[-1])
        if not f.exists():
            try:
                fc.curl(url, f)
            except Exception as e:
                print('bỏ qua', url, e, file=sys.stderr)
                continue
        try:
            table = parse(f)
        except Exception as e:
            print('lỗi đọc', f.name, e, file=sys.stderr)
            continue
        month = f'{y}-{mo:02d}'
        files.setdefault(month, {})[rep] = {'url': url, 'status': {'fileSoBo': 'sơ bộ', 'fileDieuChinh': 'điều chỉnh', 'fileChinhThuc': 'chính thức'}.get(kind, kind),
                                           'sha256': hashlib.sha256(f.read_bytes()).hexdigest(), 'retrieved_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}
        for key, (r, rx, _, parent) in SPEC.items():
            if r != rep:
                continue
            v = get(table, rx, parent)
            if v is None:
                miss.append((key, month))
                continue
            q, val = v
            series.setdefault(key, {})[month] = {'v': val, **({'q': q} if q is not None else {})}
    meta = {k: {'flow': 'export' if s[0] == '2X' else 'import', 'name': s[2], 'parent': s[3], 'report': s[0]} for k, s in SPEC.items()}
    OUT.write_text(json.dumps({'schema': 1, 'source': 'Cục Hải quan · biểu 2X (xuất khẩu) và 2N (nhập khẩu) theo tháng', 'url': fc.PAGE,
                               'unit': {'v': 'USD', 'q': 'tấn'}, 'reader': 'pypdf', 'meta': meta, 'files': dict(sorted(files.items())),
                               'series': {k: dict(sorted(v.items())) for k, v in sorted(series.items())}}, ensure_ascii=False, separators=(',', ':')) + '\n',
                   encoding='utf-8', newline='\n')
    print(len(files), 'tháng ·', {k: len(v) for k, v in series.items()})
    if miss:
        print('không thấy dòng:', len(miss), miss[:30])


if __name__ == '__main__':
    main()
