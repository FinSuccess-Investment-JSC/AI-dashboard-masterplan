#!/usr/bin/env python3
"""Xuất nhập khẩu dầu khí theo nước/vùng lãnh thổ, hằng tháng, từ biểu 5N/5X của Cục Hải quan (08/12/2026, Dầu khí).

Biểu 5N "Nhập khẩu hàng hóa từ một số nước/vùng lãnh thổ chia theo mặt hàng chủ yếu" và 5X "Xuất khẩu hàng hóa sang một số
nước/vùng lãnh thổ chia theo mặt hàng chủ yếu": mỗi nước một khối, mỗi mặt hàng chủ yếu một dòng gồm lượng, trị giá của
tháng và lũy kế. Chỉ lấy hai cột của THÁNG. Biểu chỉ có nhóm hàng chính của Hải quan (không có mã HS 6/8 số):
  * "Dầu thô" (HS 2709), "Xăng dầu các loại" (nhóm xăng dầu thành phẩm trong 2710, không có chủng loại xăng/diesel/jet),
  * "Khí đốt hóa lỏng" (cả nhóm HS 2711: LPG + LNG; đã đối chiếu tháng 7/2023 = tổng HS 2711 Việt Nam báo cáo UN Comtrade),
  * "Sản phẩm khác từ dầu mỏ".
Nước là nước/vùng lãnh thổ đối tác Hải quan ghi trong biểu (nhập khẩu: nước xuất xứ), không phải cảng trung chuyển.

Đọc PDF bằng pdfplumber theo tọa độ chữ: cột của từng số được xác định theo mép phải so với tiêu đề "Lượng"/"Trị giá (USD)",
nên ô trống không làm lệch cột (pdftotext -layout của xpdf trên Windows làm lệch). Danh mục và cách chọn bản (chính thức >
điều chỉnh > sơ bộ) như scripts/fetch_customs.py; không sửa file đó.

    python scripts/fetch_customs_country.py [--since 2019] [--recent 70]   # ghi data/raw/public/customs-country-oil.json

Lỗi tải/đọc một tháng: giữ số cũ của tháng đó (không ghi đè bằng rỗng). PDF lưu tạm ở data/raw/customs-pdf/ (không đưa lên repo).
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

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_customs as fc  # noqa: E402

OUT = ROOT / 'data/raw/public/customs-country-oil.json'
CACHE = ROOT / 'data/raw/customs-pdf'
GOODS = {  # tên dòng (đã chuẩn hóa) -> khóa
    'dầu thô': 'crude', 'xăng dầu các loại': 'fuel', 'khí đốt hóa lỏng': 'gas2711', 'khí đốt hoá lỏng': 'gas2711',
    'sản phẩm khác từ dầu mỏ': 'oilprod',
}
NUM = re.compile(r'^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?$')


def norm(s):
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', s or '')).strip()


def releases(since, recent=0):
    """{(report, y, m): (url, kind)} cho biểu 5N/5X (nhận theo tiêu đề, mã file không ổn định qua các năm)."""
    rows = json.loads(fc.curl(fc.INDEX))['data']
    cut = dt.date.today() - dt.timedelta(days=recent) if recent else None
    when = lambda x: dt.datetime.strptime(x, '%d/%m/%Y').date() if x else dt.date.min  # noqa: E731
    out = {}
    for e in rows:
        t = norm(e.get('tieuDe'))
        if 'mặt hàng chủ yếu' not in t or 'nước' not in t:
            continue
        m = re.search(r'tháng\s+(\d{1,2})/(\d{4})', t)
        u, kind = fc.pick_file(e)
        if not m or not u:
            continue
        y, mo = int(m.group(2)), int(m.group(1))
        if y < since:
            continue
        if cut and max(when(e.get('ngaySoBo')), when(e.get('ngayDieuChinh')), when(e.get('ngayChinhThuc')) if kind == 'fileChinhThuc' else dt.date.min) < cut:
            continue
        rep = '5N' if t.lower().startswith('nhập') else '5X'
        rank = {'fileChinhThuc': 3, 'fileDieuChinh': 2, 'fileSoBo': 1}[kind]
        if (rep, y, mo) not in out or rank > out[(rep, y, mo)][2]:
            out[(rep, y, mo)] = (u, kind, rank)
    return {k: v[:2] for k, v in out.items()}


def parse(pdf_path, by_country=True):
    """{country: {good: (qty_t or None, value_usd)}} cho cột tháng. Biểu 2N/2X (by_country=False): khóa nước là 'ALL'."""
    import pdfplumber
    res, country, prev_upper = {}, (None if by_country else 'ALL'), False
    with pdfplumber.open(str(pdf_path)) as pdf:
        for page in pdf.pages:
            words = page.extract_words(keep_blank_chars=False, use_text_flow=False)
            heads = sorted([w for w in words if w['text'] == 'Lượng'], key=lambda w: w['x0'])
            usd = sorted([w for w in words if w['text'] == '(USD)'], key=lambda w: w['x0'])
            if len(heads) < 2 or len(usd) < 2:
                continue
            htop = max(heads[0]['bottom'], usd[0]['bottom'])
            rights = [heads[0]['x1'], usd[0]['x1'], heads[1]['x1'], usd[1]['x1']]  # lượng tháng, trị giá tháng, lượng lũy kế, trị giá lũy kế
            lines = {}
            for w in words:
                if w['top'] <= htop + 1:
                    continue
                key = next((k for k in lines if abs(k - w['top']) < 3), w['top'])
                lines.setdefault(key, []).append(w)
            for top in sorted(lines):
                ws = sorted(lines[top], key=lambda w: w['x0'])
                nums = [w for w in ws if NUM.match(w['text']) and w['x0'] > rights[0] - 80]
                text = norm(' '.join(w['text'] for w in ws if w not in nums))
                text = re.sub(r'\s+(USD|Tấn|Chiếc|Kg|Lít|M3)$', '', text, flags=re.I).strip()
                if not by_country:
                    text = re.sub(r'^\d+\s+', '', text)
                if not text or re.search(r'trang\s*\d|^\d+\.T', text):
                    continue
                if by_country and any(ch.isalpha() for ch in text) and text == text.upper():  # tên nước (in hoa); dòng in hoa không số là phần tiếp tên
                    country = text if nums or country is None or not prev_upper else country + ' ' + text
                    prev_upper = True
                    continue
                prev_upper = False
                good = GOODS.get(text.lower())
                if not good or not country:
                    continue
                cols = {}
                for w in nums:
                    i = min(range(4), key=lambda j: abs(w['x1'] - rights[j]))
                    if abs(w['x1'] - rights[i]) < 25:
                        cols[i] = float(w['text'].replace('.', '').replace(',', '.'))
                if 1 in cols:
                    res.setdefault(country, {})[good] = (cols.get(0), cols[1])
    return res



def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=2019)
    ap.add_argument('--recent', type=int, default=0, help='chỉ các biểu công bố trong N ngày gần nhất; gộp vào file cũ')
    ap.add_argument('--no-main', dest='main', action='store_false', help='bỏ biểu tổng 2N/2X')
    a = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    data, files = old.get('data', {}), old.get('files', {})
    rel = releases(a.since, a.recent)
    if a.main:  # tổng tháng 2N/2X (đối chiếu/bù tháng bot fetch_customs.py không đọc được)
        try:
            rel.update({k: v for k, v in fc.releases(a.since, a.recent).items() if k[0] in ('2N', '2X')})
        except Exception as e:  # noqa: BLE001
            print('danh mục 2N/2X lỗi', e, file=sys.stderr)
    for (rep, y, m), (u, kind) in sorted(rel.items()):
        month = f'{y}-{m:02d}'
        if not a.recent and files.get(month, {}).get(rep, {}).get('url') == u:
            continue  # đã đọc đúng file này
        f = CACHE / re.sub(r'[^\w.()-]', '_', u.split('TONG_CUC/')[-1])
        try:
            if not f.exists():
                fc.curl(u, f)
            table = parse(f, by_country=rep in ('5N', '5X'))
        except Exception as e:  # noqa: BLE001
            print('bỏ qua', rep, month, e, file=sys.stderr)
            continue
        if not table:
            print('không đọc được', rep, month, file=sys.stderr)
            continue
        cell = {}
        for c, goods in table.items():
            for g, (q, v) in goods.items():
                cell.setdefault(g, {})[c] = [q, round(v)]
        data.setdefault(rep, {})[month] = cell
        files.setdefault(month, {})[rep] = {'url': u, 'status': {'fileChinhThuc': 'chính thức', 'fileDieuChinh': 'điều chỉnh', 'fileSoBo': 'sơ bộ'}[kind],
                                            'sha256': hashlib.sha256(f.read_bytes()).hexdigest()[:16], 'parsed': dt.date.today().isoformat()}
        print(rep, month, {g: len(v) for g, v in cell.items()}, flush=True)
    out = {'source': 'Cục Hải quan · biểu 2N/2X (tổng) và 5N/5X (theo nước) – mặt hàng chủ yếu, theo tháng', 'url': fc.PAGE,
           'unit': {'q': 'tấn', 'v': 'USD'}, 'note': 'Cột tháng; [lượng, trị giá]. 2N/2X: tổng cả nước (khóa ALL); 5N/5X: theo nước. gas2711 = "Khí đốt hóa lỏng" = cả nhóm HS 2711 (LPG + LNG).',
           'files': dict(sorted(files.items())), 'data': {r: dict(sorted(v.items())) for r, v in data.items()}}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
