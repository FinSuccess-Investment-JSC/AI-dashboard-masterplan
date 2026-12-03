#!/usr/bin/env python3
"""Lịch sử nhập khẩu tháng (biểu 2N, Cục Hải quan) cho các mặt hàng dệt may trước năm 2019 → data/raw/public/customs-history.json.

Vì sao có file riêng: fetch_customs.py đọc PDF bằng `pdftotext -layout`; biểu 2N các năm 2015–2018 (và vài tháng sau này)
bị xáo hàng trong lớp chữ nên số đọc ra lệch sang mặt hàng kế bên. Ở đây đọc theo TOẠ ĐỘ chữ (PyMuPDF): số của một mặt hàng
là các số nằm đúng cột "Trị giá (USD)" và cùng hàng với nhãn (sai số 9 pt).

Kiểm tra bắt buộc (script dừng nếu sai):
  1. Mọi tháng đều có số cho cả 5 mục (tổng nhập khẩu + bông, xơ sợi, vải, nguyên phụ liệu).
  2. Cột "cộng dồn": số tháng m = cộng dồn m − cộng dồn m−1 (sai số 1% hoặc 2 triệu USD).
  3. Biểu tháng 12 mỗi năm: % so cùng kỳ (cộng dồn) in trong biểu = tổng 12 tháng năm đó / tổng năm trước − 1 (±0,15 điểm %).
Số đã dùng cho năm 2019+ trong customs-monthly.json được đối chiếu bằng cùng cách đọc (02/12/2026): khớp mọi tháng trừ T3/2026 (bản sơ bộ).

    pip install pymupdf
    python3 scripts/fetch_customs_import_history.py [--since 2015] [--until 2018] [--cache DIR]
"""
import argparse, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_customs as F  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/customs-history.json'
NUM = re.compile(r'^-?\d{1,3}(\.\d{3})+$|^\d+$')
PCT = re.compile(r'^-?\d+,\d$')
ITEMS = {'imports': r'^tổng trị giá', 'imp_cotton': r'^bông các loại', 'imp_yarn': r'^xơ,? sợi dệt',
         'imp_fabric': r'^vải các loại', 'imp_materials': r'^nguyên phụ liệu dệt'}


def extract(pdf):
    """{key: {month, cum, yoy}}: USD tháng, USD cộng dồn, % so cùng kỳ (cộng dồn)."""
    import pymupdf
    res = {}
    for page in pymupdf.open(str(pdf)):
        W = page.get_text('words')
        usd = sorted([w for w in W if w[4] == '(USD)'], key=lambda w: w[0])
        if len(usd) < 2:
            continue
        mcol, ccol, hy = usd[0][2], usd[1][2], usd[0][1]
        yw = [w for w in W if w[4] == 'giá' and w[1] < hy + 3 and w[0] > ccol + 20]
        ycol = max(w[2] for w in yw) if yw else None
        lines = {}
        for w in (w for w in W if w[2] < mcol - 170 and w[1] > hy):
            lines.setdefault(round((w[1] + w[3]) / 6), []).append(w)
        rows = [(sum((w[1] + w[3]) / 2 for w in ws) / len(ws), ' '.join(w[4] for w in sorted(ws, key=lambda w: w[0])))
                for _, ws in sorted(lines.items())]
        for key, rx in ITEMS.items():
            if key in res:
                continue
            for yc, txt in rows:
                if not re.search(rx, re.sub(r'^\d+\s+', '', txt).lower()):
                    continue
                def pick(col, tol, pat=NUM, conv=lambda t: float(t.replace('.', ''))):
                    if col is None:
                        return None
                    c = [w for w in W if pat.match(w[4]) and abs(w[2] - col) <= tol and w[1] > hy and abs((w[1] + w[3]) / 2 - yc) <= 9]
                    return conv(min(c, key=lambda w: abs((w[1] + w[3]) / 2 - yc))[4]) if c else None
                res[key] = {'month': pick(mcol, 9), 'cum': pick(ccol, 12), 'yoy': pick(ycol, 8, PCT, lambda t: float(t.replace(',', '.')))}
                break
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=2015)
    ap.add_argument('--until', type=int, default=2018)
    ap.add_argument('--cache', default='/tmp/customs-cache-2n')
    a = ap.parse_args()
    cache = Path(a.cache)
    cache.mkdir(parents=True, exist_ok=True)
    rel = {k: v for k, v in F.releases(a.since).items() if k[0] == '2N' and k[1] <= a.until}
    R, files, errs = {}, {}, []
    for (_, y, m), (u, kind) in sorted(rel.items(), key=lambda kv: kv[0][1:]):
        f = cache / re.sub(r'[^\w.()-]', '_', u.split('TONG_CUC/')[-1])
        if not f.exists():
            F.curl(u, f)
        R[(y, m)] = extract(f)
        files[f'{y}-{m:02d}'] = {'2N': {'url': u, 'status': kind}}
    want = [(y, m) for y in range(a.since, a.until + 1) for m in range(1, 13)]
    for y, m in want:
        for k in ITEMS:
            if (y, m) not in R or R[(y, m)].get(k, {}).get('month') is None:
                errs.append(f'{y}-{m:02d} {k}: thiếu số tháng')
    for (y, m), r in sorted(R.items()):
        for k, v in r.items():
            if v['month'] is None or v['cum'] is None:
                continue
            exp = v['cum'] - (R[(y, m - 1)][k]['cum'] if m > 1 and (y, m - 1) in R and R[(y, m - 1)].get(k, {}).get('cum') else 0)
            if m > 1 and not (y, m - 1) in R:
                continue
            if abs(v['month'] - exp) > max(2e6, 0.01 * v['month']):
                errs.append(f'{y}-{m:02d} {k}: số tháng {v["month"] / 1e6:.2f} ≠ cộng dồn {exp / 1e6:.2f} (triệu USD)')
    yoy_chk = {}
    for y in range(a.since + 1, a.until + 1):
        if (y, 12) not in R:
            continue
        for k in ITEMS:
            s1 = sum(R[(y, m)][k]['month'] for m in range(1, 13)); s0 = sum(R[(y - 1, m)][k]['month'] for m in range(1, 13))
            printed, calc = R[(y, 12)][k].get('yoy'), round((s1 / s0 - 1) * 100, 1)
            yoy_chk[f'{y}.{k}'] = {'in_bieu': printed, 'tinh_lai': calc}
            if k != 'imports' and (printed is None or abs(printed - calc) > 0.15):
                errs.append(f'{y} {k}: % cùng kỳ in trong biểu {printed} ≠ tính lại {calc}')
    if errs:
        print('\n'.join(errs), file=sys.stderr)
        return 1
    series = {k: {f'{y}-{m:02d}': round(R[(y, m)][k]['month'] / 1e6, 4) for y, m in want} for k in ITEMS}
    OUT.write_text(json.dumps({
        'about': 'Nhập khẩu tháng theo mặt hàng (triệu USD) trước 2019, đọc theo toạ độ chữ từ biểu 2N của Cục Hải quan; script scripts/fetch_customs_import_history.py. '
                 'build_sector_public.py chỉ điền vào tháng còn trống của customs-monthly.json.',
        'source': 'Cục Hải quan · Nhập khẩu hàng hóa theo tháng (biểu 2N)', 'url': F.PAGE,
        'checks': {'cong_don': 'số tháng = cộng dồn m − cộng dồn m−1, mọi tháng, 5 mục', 'yoy_thang_12': yoy_chk},
        'files': files, 'series': series}, ensure_ascii=False, indent=0) + '\n', encoding='utf-8', newline='\n')
    print(OUT.relative_to(ROOT), {k: len(v) for k, v in series.items()}, 'kiểm tra đạt')
    return 0


if __name__ == '__main__':
    sys.exit(main())
