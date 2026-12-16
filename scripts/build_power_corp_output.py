#!/usr/bin/env python3
"""Dựng data/power-corp-output.js (window.POWER_CORP_OUTPUT) cho Điện › Bức tranh ngành › Sản lượng điện doanh nghiệp (03/12/2026).

Chỉ lấy sản lượng phát và sản lượng hợp đồng Qc từng nhà máy theo tháng (triệu kWh); không lấy doanh thu, giá bán.

    python scripts/build_power_corp_output.py POW "<đường dẫn POW-Fisc.xlsx>"

Đọc sheet "Volume tracking": mỗi năm có khối "Sản lượng điện/phát" và khối "Sản lượng Qc" (T1..T12 ở cột C..N).
Doanh nghiệp khác: thêm một mục vào COMPANIES (tên sheet, nhà máy cần lấy) rồi chạy lại; các doanh nghiệp đã có được giữ nguyên.
"""
import json
import sys
from datetime import date
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
JSON_OUT = ROOT / 'data' / 'power-corp-output.json'
JS_OUT = ROOT / 'data' / 'power-corp-output.js'

COMPANIES = {
    'POW': {
        'name': 'PV Power (POW)', 'sheet': 'Volume tracking',
        # nhãn trong file → (mã, tên hiển thị, loại hình, màu); nhà máy điện khí và than (Vũng Áng 1 thêm 16/12/2026)
        'plants': {
            'NMĐ Cà Mau 1&2': ('camau', 'Cà Mau 1&2', 'gas', '#1D2678'),
            'NMĐ Vũng Áng 1': ('va1', 'Vũng Áng 1', 'coal', '#B8443A'),
            'NMĐ Nhơn Trạch 1': ('nt1', 'Nhơn Trạch 1', 'gas', '#6171C5'),
            'NMĐ Nhơn Trạch 2': ('nt2', 'Nhơn Trạch 2', 'gas', '#C98A00'),
            'NT 3&4': ('nt34', 'Nhơn Trạch 3&4', 'gas', '#861C52'),
        },
    },
}
YEARS = (2024, 2025, 2026)

# PGV (EVNGENCO3): bảng "Kết quả sản xuất điện" trong Bản tin Nhà đầu tư hằng tháng (scripts/parse_pgv_bulletins.py).
PGV_PLANTS = [  # (mã, tên, loại hình, màu)
    ('phumy', 'Phú Mỹ', 'gas', '#1D2678'), ('baria', 'Bà Rịa', 'gas', '#6171C5'),
    ('mongduong', 'Mông Dương', 'coal', '#861C52'), ('vt2', 'Vĩnh Tân 2', 'coal', '#C98A00'), ('ninhbinh', 'Ninh Bình', 'coal', '#B8443A'),
    ('buonkuop', 'Buôn Kuốp', 'hydro', '#2E8B8B'), ('lienket', 'Công ty liên kết (VSH, TBC, S3A)', 'hydro', '#7FB7B7'), ('dmt', 'Điện mặt trời Vĩnh Tân 2', 'solar', '#E0A526'),
]
# Bản tin dựng bảng thành ảnh (không đọc được bằng máy): chép tay từ bảng gốc, (tháng, lũy kế) triệu kWh. Tháng chỉ dùng để đối chiếu, số tháng lấy từ hiệu lũy kế.
PGV_MANUAL = {
    (2024, 1): {'phumy': (378, 378), 'buonkuop': (159, 159), 'vt2': (473, 473), 'mongduong': (597, 597), 'dmt': (5.1, 5.1), 'baria': (0, 0), 'ninhbinh': (55, 55), 'lienket': (278, 278)},  # trang 3 bản tin tháng 1/2024 (bảng dựng thành ảnh)
    (2025, 4): {'phumy': (893, 2814), 'buonkuop': (119, 591), 'vt2': (763, 2668), 'mongduong': (726, 2440), 'dmt': (6.1, 22.0), 'baria': (2, 2), 'ninhbinh': (3, 3), 'lienket': (254, 1031)},
    (2025, 5): {'phumy': (749, 3563), 'buonkuop': (165, 755), 'vt2': (701, 3369), 'mongduong': (647, 3087), 'dmt': (5.1, 27.1), 'baria': (0, 2), 'ninhbinh': (30, 33), 'lienket': (253, 1284)},
    (2025, 7): {'phumy': (604, 4657), 'buonkuop': (272, 1300), 'vt2': (409, 4260), 'mongduong': (331, 3843), 'dmt': (4.4, 35.8), 'baria': (0, 2), 'ninhbinh': (28, 61), 'lienket': (245, 1775)},
    (2025, 8): {'phumy': (567, 5224), 'buonkuop': (291, 1590), 'vt2': (480, 4740), 'mongduong': (299, 4142), 'dmt': (5.1, 40.9), 'baria': (3, 5), 'ninhbinh': (27, 88), 'lienket': (350, 2124)},
    (2025, 9): {'phumy': (504, 5727), 'buonkuop': (384, 1974), 'vt2': (447, 5187), 'mongduong': (197, 4339), 'dmt': (4.4, 45.3), 'baria': (2, 7), 'ninhbinh': (0, 88), 'lienket': (341, 2466)},
    (2025, 10): {'phumy': (611, 6339), 'buonkuop': (404, 2377), 'vt2': (574, 5760), 'mongduong': (249, 4588), 'dmt': (4.1, 49.4), 'baria': (3, 10), 'ninhbinh': (0, 88), 'lienket': (312, 2777)},
    (2025, 11): {'phumy': (570, 6909), 'buonkuop': (373, 2750), 'vt2': (555, 6315), 'mongduong': (343, 4931), 'dmt': (3.0, 52.4), 'baria': (3, 13), 'ninhbinh': (0, 88), 'lienket': (330, 3107)},
}


def num(v):
    return round(float(v), 1) if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def read(code, path):
    cfg = COMPANIES[code]
    ws = openpyxl.load_workbook(path, data_only=True, read_only=True)[cfg['sheet']]
    months = [f'{y}-{m:02d}' for y in YEARS for m in range(1, 13)]
    out = {pid: {m: None for m in months} for pid, *_ in cfg['plants'].values()}
    qc = {pid: {m: None for m in months} for pid, *_ in cfg['plants'].values()}
    year, sect = None, None
    for r in ws.iter_rows(min_row=1, max_row=130, values_only=True):
        lab = r[1] if len(r) > 1 else None
        if isinstance(lab, int) and lab in YEARS:
            year, sect = lab, 'out'  # 2026 bắt đầu bằng dòng năm; khối đầu là sản lượng phát
            continue
        if not isinstance(lab, str):
            continue
        if lab in ('Sản lượng điện', 'Sản lượng phát'):
            sect = 'out'
        elif lab == 'Sản lượng Qc':
            sect = 'qc'
        elif lab in ('Doanh thu', 'Giá bán TB', 'Tỷ lệ Qc/sản lượng') or lab.startswith(('Tổng', 'Trung bình', 'Giá ')):
            sect = None
        elif sect and year and lab in cfg['plants']:
            pid = cfg['plants'][lab][0]
            for k in range(12):
                v = num(r[2 + k]) if len(r) > 2 + k else None
                (out if sect == 'out' else qc)[pid][f'{year}-{k + 1:02d}'] = v
    # tháng chưa có số (cả tháng đều trống) thì bỏ khỏi trục
    last = max(m for m in months if any(out[p][m] is not None or qc[p][m] is not None for p in out))
    months = [m for m in months if m <= last]
    plants = [{'id': pid, 'name': name, 'type': typ, 'color': color} for pid, name, typ, color in cfg['plants'].values()]
    return {'name': cfg['name'], 'source': 'Số liệu sản lượng điện từng nhà máy theo tháng của PV Power (POW)', 'plants': plants, 'months': months,
            'output': {p: [out[p][m] for m in months] for p in out}, 'qc': {p: [qc[p][m] for m in months] for p in qc}}


def read_pgv(ir_dir):
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import parse_pgv_bulletins as P
    import re
    cum, mon, seen = {}, {}, set()   # cum[(y,m)][plant] = lũy kế; mon[(y,m)][plant] = số tháng nếu bản tin có
    for y in YEARS:
        for f in sorted((Path(ir_dir) / str(y)).glob('*.pdf')):
            mc, rows = P.parse(f, drop2=(y == 2024))
            if not rows:
                continue
            t = P.pymupdf.open(f)[0].get_text()
            m = re.search(r'TH[ÁA]NG\s*0?(\d{1,2})\s*(?:/|-|VÀ|NĂM)?\s*0?\d*\s*(?:/|-)?\s*(20\d\d)', t) or re.search(r'QUÝ I', t)
            mm = re.search(r'TH[ÁA]NG\s*0?(\d{1,2})', t); mo = int(mm.group(1)) if mm else 3
            if 'QUÝ I' in t[:200]:
                mo = 3
            if (y, mo) == (2024, 1):
                continue  # bản tháng 1/2024 chỉ có biểu đồ tổng, không có bảng theo nhà máy
            if y == 2024 and mo not in (11, 12):
                mc = False  # bản 2024 (trừ tháng 11, 12) chỉ có lũy kế từ đầu năm
            if (y, mo) in seen:
                continue  # trùng (file tháng 6/2025 thực chất là bản tháng 7)
            seen.add((y, mo))
            r = {}
            for code in [p[0] for p in PGV_PLANTS] + ['me', 'con', 'tong', 'baria', 'ninhbinh']:
                v = rows.get('vt2_nd') if (code == 'vt2' and 'vt2_nd' in rows) else rows.get(code)
                if v:
                    r[code] = (v[-2] if mc and len(v) >= 2 else None, v[-1])
            if 'lienket' not in r and all(k in r for k in ('tong', 'me', 'con')):
                r['lienket'] = tuple(None if None in (a, b, c) else a - b - c for a, b, c in zip(r['tong'], r['me'], r['con']))
            if 'baria' not in r and all(k in r for k in ('con', 'ninhbinh')):
                r['baria'] = tuple(None if None in (a, b) else a - b for a, b in zip(r['con'], r['ninhbinh']))
            if 'ninhbinh' not in r and all(k in r for k in ('con', 'baria')):
                r['ninhbinh'] = tuple(None if None in (a, b) else a - b for a, b in zip(r['con'], r['baria']))
            cum[(y, mo)] = {k: v[1] for k, v in r.items()}
            mon[(y, mo)] = {k: v[0] for k, v in r.items() if v[0] is not None}
    for k, d in PGV_MANUAL.items():
        cum[k] = {c: v[1] for c, v in d.items()}; mon[k] = {c: v[0] for c, v in d.items()}
    # bản có cột tháng cho lũy kế tháng trước: cum(m-1) = cum(m) - tháng(m)
    for (y, mo), mv in sorted(mon.items()):
        prev = (y, mo - 1)
        if mo > 1 and prev not in cum:
            cum[prev] = {c: round(cum[(y, mo)][c] - v, 1) for c, v in mv.items() if c in cum[(y, mo)]}
    months = [f'{y}-{m:02d}' for y in YEARS for m in range(1, 13)]
    out = {}
    for code, *_ in PGV_PLANTS:
        ser = []
        for mstr in months:
            y, mo = int(mstr[:4]), int(mstr[5:])
            c1 = cum.get((y, mo), {}).get(code)
            c0 = 0 if mo == 1 else cum.get((y, mo - 1), {}).get(code)
            said = mon.get((y, mo), {}).get(code)  # số tháng bản tin ghi; không có (bản 2024 chỉ lũy kế, tháng thiếu bản tin) thì lấy hiệu lũy kế
            v = said if said is not None else (None if c1 is None or c0 is None else round(c1 - c0, 1))
            if v is not None:
                v = None if v < -2 else max(v, 0.0)  # lệch làm tròn nhỏ coi là 0; âm lớn là số không khớp giữa hai bản tin
            ser.append(v)
        out[code] = ser
    # Tháng bản tin không công bố riêng (2, 3, 5, 6/2024): chia số lũy kế của hai tháng liền nhau.
    # Tháng 2–3: Phú Mỹ chia theo lượng khí tiêu thụ từng tháng (bản tin Q1/2024: 90,51 và 198,6 triệu m3), các nhà máy khác chia theo số ngày (29:31).
    # Tháng 5–6: toàn Tổng công ty tháng 6 đạt 2.176 triệu kWh (bản tin tháng 6/2024), tháng 5 là phần còn lại của lũy kế; mỗi nhà máy chia theo tỷ lệ đó.
    est = []
    def split(code, i0, i1, total, w0):
        i_a, i_b = months.index(i0), months.index(i1)
        if out[code][i_a] is None and out[code][i_b] is None and total is not None:
            out[code][i_a] = round(total * w0, 1); out[code][i_b] = round(total * (1 - w0), 1)
    c3, c4, c6 = cum.get((2024, 3), {}), cum.get((2024, 4), {}), cum.get((2024, 6), {})
    for code, *_ in PGV_PLANTS:
        jan = out[code][0]
        if jan is not None and code in c3:
            w = 90.51 / (90.51 + 198.6) if code == 'phumy' else 29 / 60
            split(code, '2024-02', '2024-03', c3[code] - jan, w)
        if code in c6 and code in c4 and 'tong' in c6 and 'tong' in c4:
            share6 = 2176 / (c6['tong'] - c4['tong'])
            split(code, '2024-05', '2024-06', c6[code] - c4[code], 1 - share6)
    est = ['2024-02', '2024-03', '2024-05', '2024-06']
    last = max(i for i, m in enumerate(months) if any(out[c][i] is not None for c in out))
    months = months[:last + 1]
    plants = [{'id': i, 'name': n, 'type': t, 'color': c} for i, n, t, c in PGV_PLANTS]
    return {'name': 'EVNGENCO3 (PGV)', 'plants': plants, 'months': months, 'output': {c: out[c][:last + 1] for c in out}, 'qc': None, 'estimated': est,
            'estimate_note': 'Tháng 2, 3, 5 và 6/2024 là số ước tính từ lũy kế của bản tin (các tháng này không công bố riêng từng nhà máy)',
            'source': 'Bản tin Nhà đầu tư hằng tháng của EVNGENCO3 (PGV); sản lượng tháng theo bản tin; tháng bản tin chỉ có lũy kế thì lấy hiệu số lũy kế'}


def main():
    code, path = sys.argv[1], sys.argv[2]
    old = json.loads(JSON_OUT.read_text(encoding='utf-8')) if JSON_OUT.exists() else {'companies': {}}
    old['companies'][code] = read_pgv(path) if code == 'PGV' else read(code, path)
    old.update({'schema': 1, 'unit': 'triệu kWh', 'as_of': date.today().isoformat(),
                'source': 'Số liệu sản lượng điện từng nhà máy theo tháng của doanh nghiệp'})
    txt = json.dumps(old, ensure_ascii=False, separators=(',', ':'))
    JSON_OUT.write_text(txt + '\n', encoding='utf-8', newline='\n')
    JS_OUT.write_text('window.POWER_CORP_OUTPUT=' + txt + ';\n', encoding='utf-8', newline='\n')
    c = old['companies'][code]
    print(code, len(c['plants']), 'nhà máy,', c['months'][0], '→', c['months'][-1])


if __name__ == '__main__':
    main()
