#!/usr/bin/env python3
"""Chuỗi NSO cho Dầu khí › Phân phối xăng dầu (08/12/2026): sản lượng "Xăng, dầu" sản xuất trong nước, xuất khẩu xăng dầu
(lượng), vận tải hàng hóa / hành khách đường bộ và tổng luân chuyển.

Dùng lại bộ đọc workbook của scripts/fetch_nso.py (không sửa file đó): cùng biểu "02.-Bieu-T<m>.<yyyy>.xlsx" NSO đính kèm
thông cáo hằng tháng. Chỉ thay bảng chỉ tiêu (SPEC) bằng các dòng riêng của tab 05 và thêm bảng Hàng hóa xuất khẩu
(lượng xăng dầu) mà fetch_nso.py chưa đọc.

Ưu tiên giá trị trong một tháng: số sơ bộ (cột "sơ bộ tháng trước" của workbook tháng sau) > số ước tính tháng hiện tại;
workbook mới hơn thắng khi cùng loại. Mức cùng kỳ suy từ % so cùng kỳ chỉ lưu riêng ở fuel_output_ly (trạng thái suy_tu_yoy)
để build_fuel_tracker.py đối chiếu với số sơ bộ. Lỗi tải giữ file cũ (không ghi đè rỗng).

    python scripts/fetch_fuel_nso.py [--cache DIR] [--recent N]   # ghi data/fuel/nso-fuel.json
"""
import argparse, datetime as dt, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_nso as N  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/fuel/nso-fuel.json'
NSO_INDEX = ROOT / 'data/raw/public/nso-monthly.json'  # danh sách workbook đã biết (fetch_nso.py ghi), đỡ phải liệt kê lại cả lịch sử

SPEC = {
    'fuel_output': ('prod', r'^xăng,? dầu', 'cur'),                       # nghìn tấn
    'road_freight_t': ('freight', r'sec:1|^đường bộ', 'cur'),             # nghìn tấn
    'road_freight_tkm': ('freight', r'sec:2|^đường bộ', 'cur'),           # triệu tấn.km
    'freight_tkm_total': ('freight', r'sec:2|^ii\.\s*luân chuyển', 'cur'),
    'road_pax': ('pax', r'sec:1|^đường bộ', 'cur'),                       # nghìn lượt khách
    'road_paxkm': ('pax', r'sec:2|^đường bộ', 'cur'),                     # triệu lượt khách.km
    'paxkm_total': ('pax', r'sec:2|^ii\.\s*luân chuyển', 'cur'),
}
META = {
    'fuel_output': ('Sản xuất xăng, dầu (sản phẩm công nghiệp chủ yếu)', 'nghìn tấn'),
    'fuel_export_q': ('Xuất khẩu xăng dầu (lượng, biểu Hàng hóa xuất khẩu)', 'nghìn tấn'),
    'fuel_import_q_nso': ('Nhập khẩu xăng dầu (lượng, biểu Hàng hóa nhập khẩu, đối chiếu)', 'nghìn tấn'),
    'road_freight_t': ('Vận chuyển hàng hóa đường bộ', 'nghìn tấn'),
    'road_freight_tkm': ('Luân chuyển hàng hóa đường bộ', 'triệu tấn.km'),
    'freight_tkm_total': ('Luân chuyển hàng hóa, mọi phương thức', 'triệu tấn.km'),
    'road_pax': ('Vận chuyển hành khách đường bộ', 'nghìn lượt khách'),
    'road_paxkm': ('Luân chuyển hành khách đường bộ', 'triệu lượt khách.km'),
    'paxkm_total': ('Luân chuyển hành khách, mọi phương thức', 'triệu lượt khách.km'),
}


def trade_qty(wb, y, m, kind):
    """Lượng xăng dầu tháng m (và tháng trước nếu biểu có) trong biểu Hàng hóa xuất/nhập khẩu. kind: 'xuất' | 'nhập'."""
    for ws in wb.worksheets:
        head = ' '.join(N.norm(c) for r in ws.iter_rows(max_row=3, values_only=True) for c in r if c)
        if not re.search(r'hàng hó?a %s khẩu' % kind, head) or 'quý' in head:
            continue
        rows = list(ws.iter_rows(values_only=True))
        hi = next((i for i, r in enumerate(rows[:15]) if sum(N.norm(c) == 'lượng' for c in r) >= 2), None)
        if hi is None:
            return {}
        # nhãn cột: ghép các dòng tiêu đề phía trên (ô gộp để trống → lấy ô bên trái gần nhất)
        width = len(rows[hi])
        lab = []
        for c in range(width):
            parts = []
            for r in rows[max(0, hi - 4):hi]:
                cc = c
                while cc >= 0 and (cc >= len(r) or r[cc] in (None, '')):
                    cc -= 1
                if cc >= 0:
                    parts.append(N.norm(int(r[cc]) if isinstance(r[cc], float) else r[cc]))
            lab.append(' '.join(parts))
        cols = {}
        for c in range(width):
            if N.norm(rows[hi][c]) != 'lượng':
                continue
            h = lab[c]
            if 'so với' in h or 'cùng kỳ' in h or '%' in h:
                continue
            if re.search(r'(?<![\d.])\d{1,2} tháng', h):  # lũy kế
                continue
            if re.search(r'tháng %d\b' % m, h) and 'cur' not in cols:
                cols['cur'] = c
            elif re.search(r'tháng %d\b' % (12 if m == 1 else m - 1), h) and 'prev' not in cols:
                cols['prev'] = c
        for r in rows[hi + 1:]:
            lb = N.label(r)
            if re.fullmatch(r'xăng dầu( các loại)?', lb):
                out = {k: r[c] for k, c in cols.items() if c < len(r) and isinstance(r[c], (int, float))}
                return out
        return {}
    return {}


def parse(path):
    N.SPEC, N.QSPEC = SPEC, {}
    rm, vals = N.parse(path)
    if not rm:
        return None, {}
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True)
    y, m = rm
    for key, kind in (('fuel_export_q', 'xuất'), ('fuel_import_q_nso', 'nhập')):
        q = trade_qty(wb, y, m, kind)
        if q:
            vals[key] = {k: v for k, v in q.items()}
    for key in list(vals):
        v = vals[key]
        ly = v.pop('ly', None)  # không dùng số suy từ % so cùng kỳ làm mức của năm trước
        if ly and v.get('cur') is not None and key != 'fuel_output':
            vals[key + '_yoy'] = {'cur': round(v['cur'] / ly * 100 - 100, 2)}  # % so cùng kỳ NSO công bố cho tháng báo cáo
        if ly and key == 'fuel_output':
            vals['fuel_output_ly'] = {'ly': ly}  # mức cùng kỳ năm trước suy từ % so cùng kỳ: CHỈ để kiểm tra chéo, không vẽ
    return rm, vals


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', default=str(Path.home() / '.cache/nso-workbooks'))
    ap.add_argument('--recent', type=int, default=0, help='chỉ workbook tải lên trong N ngày gần đây; gộp vào file cũ')
    a = ap.parse_args()
    cache = Path(a.cache)
    cache.mkdir(parents=True, exist_ok=True)
    urls = set()
    if NSO_INDEX.exists():
        urls |= set(json.loads(NSO_INDEX.read_text(encoding='utf-8')).get('files', {}).values())
    try:
        urls |= set(N.list_workbooks(first_year=dt.date.today().year - (1 if a.recent else 7)))
    except Exception as e:  # liệt kê lỗi thì dùng danh sách đã biết
        print('list_workbooks lỗi', e, file=sys.stderr)
    urls = sorted(urls)
    if a.recent:
        cutoff = (dt.date.today() - dt.timedelta(days=a.recent)).strftime('%Y/%m')
        urls = [u for u in urls if u.split('uploads/')[1][:7] >= cutoff]
    by_month = {}
    for u in urls:
        f = cache / u.split('uploads/')[1].replace('/', '_')
        if not f.exists():
            try:
                N.curl(u, f)
            except Exception as e:
                print('skip', u, e, file=sys.stderr)
                continue
        try:
            rm, vals = parse(f)
        except Exception as e:
            print('bad', f.name, e, file=sys.stderr)
            continue
        if rm and vals and (rm not in by_month or u > by_month[rm][0]):
            by_month[rm] = (u, vals)
    if not by_month:
        print('NSO fuel: không đọc được workbook nào; giữ', OUT, file=sys.stderr)
        sys.exit(1)
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'series': {}, 'status': {}, 'files': {}}
    series = {k: dict(v) for k, v in old.get('series', {}).items()}
    status = {k: dict(v) for k, v in old.get('status', {}).items()}
    files = dict(old.get('files', {}))
    rank = {}
    for (y, m) in sorted(by_month):
        u, vals = by_month[(y, m)]
        cur, prev = f'{y}-{m:02d}', '%d-%02d' % N.ym_prev(y, m)
        for key, v in vals.items():
            s, st = series.setdefault(key, {}), status.setdefault(key, {})
            for slot, month, pr in (('cur', cur, 0), ('prev', prev, 1), ('ly', f'{y - 1}-{m:02d}', 0)):
                if v.get(slot) is None:
                    continue
                r = (pr, y, m)  # sơ bộ thắng ước tính; cùng loại thì workbook mới hơn thắng
                if (key, month) in rank and rank[(key, month)] > r:
                    continue
                if (key, month) not in rank and a.recent and st.get(month) == 'so_bo' and pr == 0:
                    continue  # chạy --recent: không để số ước tính đè số sơ bộ đã có
                s[month] = round(v[slot], 4)
                st[month] = 'suy_tu_yoy' if slot == 'ly' else 'so_bo' if pr else 'uoc_tinh'
                rank[(key, month)] = r
        files[cur] = u
    out = {'source': 'Cục Thống kê (NSO) · biểu số liệu kinh tế – xã hội hằng tháng', 'url': 'https://www.nso.gov.vn/',
           'retrieved_at': dt.date.today().isoformat(),
           'note': 'so_bo = số sơ bộ (cột tháng trước của biểu tháng sau); uoc_tinh = số ước tính tháng báo cáo. Không dùng số suy từ % so cùng kỳ.',
           'meta': {k: {'name': n, 'unit': u} for k, (n, u) in META.items()},
           'files': dict(sorted(files.items())),
           'series': {k: dict(sorted(v.items())) for k, v in sorted(series.items())},
           'status': {k: dict(sorted(v.items())) for k, v in sorted(status.items())}}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(json.dumps(out, ensure_ascii=False, indent=0) + '\n')
    print(len(by_month), 'tháng', min(by_month), max(by_month), {k: (min(v), max(v), len(v)) for k, v in out['series'].items() if v})


if __name__ == '__main__':
    main()
