#!/usr/bin/env python3
"""REE — sản lượng điện từ model REE-Fisc.xlsx của người dùng → data/hydro/ree.json + data/hydro-ree.js (window.HYDRO_REE), 04/12/2026.

Lấy: (1) sản lượng điện theo mảng (thủy điện, nhiệt điện, điện gió, điện mặt trời) từng quý, ghi LŨY KẾ TỪ ĐẦU NĂM như trong model (sheet Rev-YQ Break), kèm số quý tính từ
hiệu lũy kế (calculated_from_cumulative, chỉ khi hai mốc liên tiếp cùng năm); (2) số năm theo mảng (Rev-YQ Break, Information: điện bán lẻ); (3) sản lượng năm theo từng nhà máy thủy điện
(Track hydro, SỐ 100% NHÀ MÁY, kèm % sở hữu của REE và công suất). Không lấy doanh thu, lợi nhuận. Không sửa số bất thường: gắn cờ trong `issues`.

    python scripts/hydro/build_ree.py ["<đường dẫn REE-Fisc.xlsx>"]
"""
import json
import sys
from datetime import date
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
OUT_JSON, OUT_JS = ROOT / 'data' / 'hydro' / 'ree.json', ROOT / 'data' / 'hydro-ree.js'
DEFAULT = r'C:\Users\bomap\OneDrive\FISC_Research\Báo cáo cổ phiếu\Nhóm ngành điện\REE\REE-Fisc.xlsx'
# Nhiệt điện bỏ khỏi dữ liệu REE (04/12/2026, theo yêu cầu người dùng)
SEG = {107: ('solar', 'Điện mặt trời'), 108: ('wind', 'Điện gió'), 110: ('hydro', 'Thủy điện')}
SEG_Y = {132: 'solar', 133: 'wind', 135: 'hydro'}
# Giá bán theo quý chỉ tính cho gió và mặt trời: doanh thu mảng thủy điện là doanh thu hợp nhất (không gồm các công ty liên kết) trong khi sản lượng mảng thủy điện gồm cả nhà máy liên kết nên chia ra không phải giá bán.
SEG_REV = {114: 'wind', 115: 'solar'}  # Rev-YQ Break: doanh thu từng quý (tỷ đồng) theo mảng


def num(v):
    return round(float(v), 3) if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    rev = list(wb['Rev-YQ Break'].iter_rows(values_only=True))
    hdr = rev[1]
    cols = {j: x for j, x in enumerate(hdr) if isinstance(x, str) and x[0] == 'Q' and '/' in x and 22 <= j <= 41}
    per = lambda lab: f"20{lab[3:]}Q{lab[1]}"
    issues = []
    cum = {}  # {seg: {period: value}}
    for r, (sid, _) in SEG.items():
        cum[sid] = {}
        for j, lab in cols.items():
            v = num(rev[r - 1][j])
            p = per(lab)
            if v is None:
                continue
            if False:
                pass
            else:
                cum[sid][p] = {'value': v, 'status': 'reported_in_model'}
    quarter = {}
    for sid, d in cum.items():
        quarter[sid] = {}
        for p, o in d.items():
            y, q = p[:4], int(p[5])
            if o['status'] != 'reported_in_model':
                continue
            if q == 1:
                quarter[sid][p] = {'value': o['value'], 'status': 'calculated_from_cumulative'}
            else:
                prev = d.get(f'{y}Q{q - 1}')
                if prev and prev['status'] == 'reported_in_model':
                    quarter[sid][p] = {'value': round(o['value'] - prev['value'], 3), 'status': 'calculated_from_cumulative'}
    rev_q = {}
    for r, sid in SEG_REV.items():
        rev_q[sid] = {per(lab): num(rev[r - 1][j]) for j, lab in cols.items() if num(rev[r - 1][j]) is not None}
    asp = {}
    for sid, d in rev_q.items():
        asp[sid] = {}
        for p, rv in d.items():
            q = quarter.get(sid, {}).get(p)
            if q and q['value'] and q['value'] > 0:
                asp[sid][p] = {'value': round(rv / q['value'] * 1000, 1), 'status': 'calculated', 'revenue_bn': rv, 'volume_gwh': q['value']}
    annual = {}
    for r, sid in SEG_Y.items():
        annual[sid] = {}
        v21 = num(rev[r - 1][8])
        if v21 is not None:
            annual[sid]['2021'] = {'value': v21, 'status': 'reported_in_model'}
        for y in ('2022', '2023', '2024', '2025'):
            c = cum[sid].get(f'{y}Q4')
            if c and c['status'] == 'reported_in_model':
                annual[sid][y] = {'value': c['value'], 'status': 'reported_in_model'}
    info = list(wb['Information'].iter_rows(values_only=True))
    annual['retail'] = {str(2021 + k): {'value': num(info[30][2 + k]), 'status': 'reported_in_model'} for k in range(5) if num(info[30][2 + k]) is not None}
    total = {str(2021 + k): num(info[10][2 + k]) for k in range(5) if num(info[10][2 + k]) is not None}
    th = list(wb['Track hydro'].iter_rows(values_only=True))
    plants = []
    for i in range(59, 73):  # dòng 60–73 (chỉ số 0): nhà máy, bỏ dòng tổng
        r = th[i]
        if not r[2] or not isinstance(r[1], str) or r[1].startswith('Tổng'):
            continue
        plants.append({'code': r[2], 'name': r[1].split('–', 1)[-1].strip() if '–' in r[1] else r[1], 'ree_pct': num(r[3]), 'mw': num(r[4]),
                       'output_gwh': {str(2021 + k): num(r[5 + k]) for k in range(5) if num(r[5 + k]) is not None}})
    asp_rows = {}
    for i in range(110, 123):
        r = th[i]
        if isinstance(r[2], str) and r[2]:
            asp_rows[r[2]] = {str(2021 + k): num(r[5 + k]) for k in range(5) if num(r[5 + k]) is not None}
    asp_total = {str(2021 + k): num(th[123][5 + k]) for k in range(5) if num(th[123][5 + k]) is not None}
    hydro_total = {str(2021 + k): num(th[72][5 + k]) for k in range(5) if num(th[72][5 + k]) is not None}
    issues += [{'level': 'info', 'text': 'Giá bán điện gió, mặt trời từng quý = doanh thu của mảng trong quý (tỷ đồng) ÷ sản lượng quý (tính từ hiệu số lũy kế) × 1.000, đơn vị đồng/kWh; là số tính toán, không phải giá hợp đồng. Thủy điện không có giá bán theo quý vì doanh thu mảng là số hợp nhất còn sản lượng gồm cả công ty liên kết (khác phạm vi); giá bán thủy điện chỉ có theo năm, theo nhà máy (doanh thu ÷ sản lượng, từ sheet Track hydro).'},
               {'level': 'info', 'text': 'Số liệu từ model REE-Fisc.xlsx của người dùng, chưa đối chiếu độc lập với báo cáo của REE.'},
               {'level': 'info', 'text': 'Sản lượng theo nhà máy là số 100% nhà máy (không phải phần của REE); các nhà máy này trùng với VSH, TBC, SBH, CHP, TMP, SHP... trong Monitor nên không cộng REE với các doanh nghiệp đó.'},
               {'level': 'warn', 'text': 'Sản lượng mảng thủy điện (Rev-YQ Break) lệch nhẹ so với tổng danh mục Track hydro / Information (ví dụ 2022: 7.246 so với 7.082) — khác phạm vi hoặc cập nhật; giữ cả hai nguồn, không tự khớp.'}]
    doc = {'schema': 1, 'source': 'ree', 'tickers': ['REE'], 'retrieved_at': date.today().isoformat(), 'provided_by': 'người dùng (REE-Fisc.xlsx)', 'unit': 'triệu kWh',
           'segments': {k: n for _, (k, n) in SEG.items()} | {'retail': 'Điện bán lẻ'}, 'cumulative_ytd_by_quarter': cum, 'quarter_calculated': quarter, 'revenue_quarter_bn': rev_q, 'asp_quarter_vnd_kwh': asp, 'annual': annual, 'annual_total_energy_info': total,
           'hydro_portfolio': {'plants': plants, 'asp_annual_vnd_kwh': asp_rows, 'asp_annual_total': asp_total, 'total_output_gwh': hydro_total, 'scope': 'Số 100% nhà máy; % REE và MW theo model'}, 'issues': issues}
    OUT_JSON.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.HYDRO_REE=' + json.dumps(doc, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(len(plants), 'nhà máy thủy điện;', {k: len(v) for k, v in cum.items()}, 'quý lũy kế;', len(issues), 'ghi chú')


if __name__ == '__main__':
    main()
