#!/usr/bin/env python3
"""Dữ liệu vận hành CHP (CTCP Thủy điện Miền Trung) do người dùng cung cấp ngày 03/12/2026 → data/hydro/chp.json + data/hydro-chp.js (window.HYDRO_CHP).

Nhà máy: A Lưới (thủy điện, 170 MW) và Cư Jút (điện mặt trời, 50 MWac / 61,926 MWp), lưu riêng theo plant_id.
Mọi chỉ tiêu có trạng thái riêng (reported, chart_extracted, derived, estimated, estimated_zero, pre_cod, missing), định nghĩa chỉ tiêu và nguồn.
Không nội suy tháng từ quý; không biến số ước tính thành số công bố; không đổi số thiếu thành 0 (trừ A Lưới Q1/2021 đã giải thích).

    python scripts/hydro/build_chp.py
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_JSON = ROOT / 'data' / 'hydro' / 'chp.json'
OUT_JS = ROOT / 'data' / 'hydro-chp.js'

SOURCES = {
    'S01': {'document': 'FPTS – Báo cáo định giá lần đầu CHP, 02/04/2025', 'pages': 'tr.5 (nhà máy), tr.8 (A Lưới), tr.9 (A Lưới theo quý), tr.12 (Cư Jút theo năm), tr.14 (Cư Jút theo quý)',
            'url': 'https://file.fpts.com.vn/FileStore2/File/2025/04/03/CHP_-_Bao_cao_dinh_gia_lan_dau_-_20250402_f6d62a4c.pdf'},
    'S02': {'document': 'Bản cáo bạch CHP, 25/01/2024', 'url': 'https://storage.googleapis.com/hsc-cweb/auction/cong-ty-co-phan-thuy-dien-mien-trung/20240125-20240125-daugia-chp-ban-cao-bach-chao-ban.pdf'},
    'S03': {'document': 'Bản cáo bạch CHP, 06/03/2025', 'url': 'https://www.vietcap.com.vn/api/cms-api/uploads/froala/files/20250306_20250306%20-%20Canhtranh%20CHP%20-%20Ban%20cao%20bach.pdf'},
    'S04': {'document': 'Tài liệu ĐHĐCĐ thường niên CHP 2025 (gồm báo cáo đánh giá chiến lược 2020–2025)', 'url': 'https://file.fpts.com.vn/FileStore2/File/2025/03/28/20250328_20250328_-CHP_-_TAI_LIEU_DHDCD_THUONG_NIEN_NAM_2025.pdf'},
    'S05': {'document': 'Công bố sự cố A Lưới Q1/2021 (CafeF, 24/04/2021)', 'url': 'https://cafef.vn/nha-may-a-luoi-gap-su-co-khien-thuy-dien-mien-trung-lo-lon-trong-quy-1-20210424151434825.chn'},
    'S06': {'document': 'Công bố thông tin CHP: công văn giải trình BCTC Q1, bán niên, Q3, Q4/2025 và Q1, Q2, Q3/2026; báo cáo thường niên 2021, 2025', 'url': None},
}

PLANTS = {
    'chp-a-luoi': {'name': 'Thủy điện A Lưới', 'type': 'hydro', 'ac': 170, 'dc': None, 'cod': '2012-05', 'capex_bn': 3274, 'design_gwh': 649, 'regime': 'Điều tiết tuần', 'reservoir_mcm': 60.2},
    'chp-cu-jut': {'name': 'Điện mặt trời Cư Jút', 'type': 'solar', 'ac': 50, 'dc': 61.926, 'cod': '2019-04-20', 'capex_bn': 1367, 'design_gwh': 94.71, 'regime': None, 'reservoir_mcm': None},
}

QUARTERS = """2019Q1,134.8,null
2019Q2,51.7,18.5
2019Q3,70.0,17.8
2019Q4,237.4,20.9
2020Q1,42.1,27.1
2020Q2,48.4,24.1
2020Q3,142.9,22.7
2020Q4,364.2,16.5
2021Q1,0.0,21.6
2021Q2,73.6,23.4
2021Q3,130.8,15.7
2021Q4,354.3,18.4
2022Q1,154.2,22.8
2022Q2,185.7,22.0
2022Q3,163.0,18.6
2022Q4,342.5,16.4
2023Q1,189.4,22.9
2023Q2,83.2,20.8
2023Q3,82.1,18.2
2023Q4,369.791,15.516
2024Q1,88.3,24.4
2024Q2,68.9,22.6
2024Q3,153.9,19.0
2024Q4,365.6,15.6
2025Q1,171.0,21.5
2025Q2,204.2,22.4
2025Q3,221.6,18.9
2025Q4,343.7,12.6
2026Q1,138.5,23.0
2026Q2,63.7,22.6
2026Q3,113.0,18.0"""

# (trạng thái, định nghĩa chỉ tiêu, nguồn) theo từng quý và nhà máy; mặc định theo giai đoạn
CHART = ('chart_extracted', 'chưa rõ (biểu đồ FPTS; tổng năm gần khớp sản lượng thương phẩm)', 'S01')
OVERRIDE = {
    ('2023Q4', 'both'): ('derived', 'thương phẩm (số cả năm trừ 9 tháng do CHP công bố)', 'S06'),
    ('2025Q1', 'chp-a-luoi'): ('reported', 'sản xuất', 'S06'), ('2025Q1', 'chp-cu-jut'): ('derived', 'sản xuất', 'S06'),
    ('2025Q2', 'both'): ('derived', 'thương phẩm', 'S06'), ('2025Q3', 'both'): ('derived', 'sản xuất', 'S06'), ('2025Q4', 'both'): ('estimated', 'thương phẩm', 'S06'),
    ('2026Q1', 'chp-a-luoi'): ('derived', 'sản xuất', 'S06'), ('2026Q1', 'chp-cu-jut'): ('reported', 'sản xuất', 'S06'),
    ('2026Q2', 'both'): ('reported', 'thương phẩm', 'S06'), ('2026Q3', 'both'): ('reported', 'sản xuất', 'S06'),
}
NOTE = {('2021Q1', 'chp-a-luoi'): 'Nhà máy tạm dừng phát điện do sự cố đường ống áp lực và trùng tu hai tổ máy.',
        ('2019Q1', 'chp-cu-jut'): 'Chưa vận hành thương mại (COD 20/04/2019), không phải thiếu dữ liệu.'}

ANNUAL_COMM = {'chp-a-luoi': {2019: 493.9, 2020: 597.446, 2021: 558.406, 2022: 845.580, 2023: 722.6, 2024: 676.456, 2025: 940.0},
               'chp-cu-jut': {2019: 57.22, 2020: 90.44, 2021: 79.131, 2022: 79.910, 2023: 77.930, 2024: 81.612, 2025: 75.30}}
ANNUAL_COMM_NOTE = {('chp-a-luoi', 2019): ('derived', 'tổng các quý trích xuất từ biểu đồ FPTS'), ('chp-a-luoi', 2025): ('reported', 'doanh nghiệp công bố ở dạng làm tròn'), ('chp-cu-jut', 2025): ('reported', 'doanh nghiệp công bố ở dạng làm tròn')}
ANNUAL_PROD = {'chp-a-luoi': {2020: 601.131, 2021: 561.918, 2022: 850.998, 2023: 726.815, 2024: 678.932},
               'chp-cu-jut': {2020: 91.719, 2021: 80.001, 2022: 81.039, 2023: 78.933, 2024: 82.778, 2025: 76.300}}
REV_Q = {'2025Q1': (184.00, 49.40, 'reported', 'công bố trực tiếp'), '2025Q2': (184.27, 51.60, 'derived', 'doanh thu bán niên trừ Q1'),
         '2025Q3': (148.71, 45.73, 'derived', 'tính ngược từ tỷ lệ YoY trong công văn Q3/2026'), '2025Q4': (302.02, 29.27, 'derived', 'số năm trừ 9 tháng, có sai số làm tròn'),
         '2026Q1': (145.00, 53.30, 'reported', 'công bố trực tiếp'), '2026Q2': (69.60, 53.20, 'reported', 'công bố trực tiếp'), '2026Q3': (126.40, 43.90, 'reported', 'công bố trực tiếp')}
REV_Y = {'chp-a-luoi': {2021: 615.666, 2022: 925.970, 2023: 703.6, 2024: 626.4, 2025: 819.0}, 'chp-cu-jut': {2021: 171.306, 2022: 174.004, 2023: 173.4, 2024: 184.7, 2025: 176.0}}
INFLOW_Y = {2022: 38.37, 2023: 32.06, 2024: 25.67, 2025: 59.81}
INFLOW_AVG = 27.78
INFLOW_P = [('2024H1', 9.54, 'reported'), ('2025H1', 30.43, 'reported'), ('2025H2', 88.71, 'derived'), ('2026Q1', 16.8, 'reported'), ('2026Q2', 7.3, 'reported')]
CURTAIL = {2020: 0.755, 2021: 8.606, 2022: 4.835, 2023: 7.735, 2024: 4.320, 2025: 7.790}
IRR = {2024: (1833.8, 9.77), 2025: (1759.0, 18.00)}


def num(s):
    return None if s == 'null' else float(s)


def main():
    q = {}
    for line in QUARTERS.split('\n'):
        per, a, c = line.split(',')
        q[per] = {'chp-a-luoi': num(a), 'chp-cu-jut': num(c)}
    gen = []
    for per, vals in q.items():
        for pid, v in vals.items():
            st, df, src = OVERRIDE.get((per, pid)) or OVERRIDE.get((per, 'both')) or CHART
            note = NOTE.get((per, pid))
            if (per, pid) == ('2021Q1', 'chp-a-luoi'):
                st = 'estimated_zero'
            if (per, pid) == ('2019Q1', 'chp-cu-jut'):
                st, v = 'pre_cod', None
            y, qq = int(per[:4]), int(per[5])
            gen.append({'plant_id': pid, 'frequency': 'quarter', 'period': per, 'period_start': f'{y}-{3 * (qq - 1) + 1:02d}-01', 'generation_gwh': v, 'metric_definition': df, 'data_status': st, 'source_id': src, 'notes': note})
    for pid, ys in ANNUAL_COMM.items():
        for y, v in ys.items():
            st, nt = ANNUAL_COMM_NOTE.get((pid, y), ('reported', None))
            gen.append({'plant_id': pid, 'frequency': 'year', 'period': str(y), 'period_start': f'{y}-01-01', 'commercial_generation_gwh': v, 'metric_definition': 'thương phẩm', 'data_status': st, 'source_id': 'S01' if y == 2019 else 'S06', 'notes': nt})
    for pid, ys in ANNUAL_PROD.items():
        for y, v in ys.items():
            gen.append({'plant_id': pid, 'frequency': 'year', 'period': str(y), 'period_start': f'{y}-01-01', 'generation_gwh': v, 'metric_definition': 'sản xuất', 'data_status': 'reported', 'source_id': 'S04', 'notes': None})
    rev = []
    for per, (a, c, st, nt) in REV_Q.items():
        y, qq = int(per[:4]), int(per[5])
        for pid, v in (('chp-a-luoi', a), ('chp-cu-jut', c)):
            rev.append({'plant_id': pid, 'frequency': 'quarter', 'period': per, 'period_start': f'{y}-{3 * (qq - 1) + 1:02d}-01', 'revenue_bn': v, 'data_status': st, 'source_id': 'S06', 'notes': nt})
    for pid, ys in REV_Y.items():
        for y, v in ys.items():
            rev.append({'plant_id': pid, 'frequency': 'year', 'period': str(y), 'period_start': f'{y}-01-01', 'revenue_bn': v, 'data_status': 'reported', 'source_id': 'S06', 'notes': None})
    doc = {'schema': 1, 'source': 'chp', 'tickers': ['CHP'], 'retrieved_at': date.today().isoformat(), 'provided_by': 'người dùng (03/12/2026), chưa đối chiếu độc lập với tài liệu gốc',
           'plants': [{'plant_id': k, 'name': v['name'], 'plant_name': v['name'], 'energy_type': v['type'], 'capacity_mw_ac': v['ac'], 'capacity_mwp_dc': v['dc'], 'cod': v['cod'], 'capex_bn': v['capex_bn'], 'design_generation_gwh_per_year': v['design_gwh'],
                       'regime': v['regime'], 'reservoir_useful_capacity_mcm': v['reservoir_mcm']} for k, v in PLANTS.items()],
           'generation': gen, 'revenue': rev,
           'hydrology': {'plant_id': 'chp-a-luoi', 'inflow_m3s_year': INFLOW_Y, 'inflow_long_term_avg_m3s': INFLOW_AVG, 'inflow_m3s_period': [{'period': p, 'inflow_m3s': v, 'data_status': s} for p, v, s in INFLOW_P],
                         'note': 'Lưu lượng H2/2025 tính bình quân gia quyền theo số ngày từ số cả năm và H1/2025; không cộng lưu lượng bình quân giữa các kỳ.'},
           'curtailment': {'plant_id': 'chp-cu-jut', 'curtailed_generation_gwh': CURTAIL, 'solar_irradiation_kwh_m2': {y: v[0] for y, v in IRR.items()}, 'estimated_lost_revenue_bn': {y: v[1] for y, v in IRR.items()},
                           'year_2025': {'curtailment_rate': 0.093, 'self_use_and_loss_rate': 0.0121, 'commercial_generation_gwh': 75.3, 'estimated_lost_revenue_bn': 18.0}},
           'other': {'chp-a-luoi': {'self_use_and_loss_rate_2025': 0.0033}},
           'sources': SOURCES,
           'issues': ['Số liệu quý 2019–2024 (trừ Q4/2023) đọc từ biểu đồ PDF FPTS: không ghi rõ định nghĩa sản xuất hay thương phẩm; không dùng để ép khớp với số năm.',
                      'Q4/2025 là số ước tính; Q2/2025, Q3/2025 và các số "derived" là số tính từ số công bố khác.',
                      'URL nguồn do người dùng cung cấp, chưa được kiểm tra lại tự động.']}
    OUT_JSON.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    OUT_JS.write_text('window.HYDRO_CHP=' + json.dumps(doc, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(len(gen), 'dòng sản lượng,', len(rev), 'dòng doanh thu')


if __name__ == '__main__':
    main()
