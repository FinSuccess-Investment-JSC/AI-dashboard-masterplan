"""Cấu hình Chu kỳ ngành Sữa (chế độ momentum). Builder: scripts/sector_cycle_build.py dairy. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thu nhập, dân số, CPI -> sức mua bán lẻ + sản lượng sữa/sữa bột -> doanh thu (khối lượng x giá, giá bán hiếm đổi)
-> chi phí đầu vào (sữa bột SMP/WMP nhập khẩu, USD; trễ 1-3 quý do tồn kho/hợp đồng) -> biên gộp -> LNST.
Sữa là hàng thiết yếu, doanh thu VNM tăng đều 2019-2026, không có pha co hẹp doanh thu: ngành KHÔNG chu kỳ 4 pha, nên dùng chế độ
`momentum` (chỉ động lượng vận hành: tăng tốc / ổn định / chậm lại). Biến động chính nằm ở biên gộp theo giá SMP - được đưa vào như
chỉ báo chi phí (chiều -1) và kiểm định với biên/LNST, không dùng gán pha.
Chuỗi điều khiển (op) là chỉ số tổng hợp "Động lượng cầu sữa" = trung bình của (bán lẻ hàng hóa, trung bình[sữa tươi, sữa bột]); công thức tái lập được.
Dữ liệu thô: data/raw/cycle/dairy/series/*.json (đã chuẩn hóa, có `known`); BCTC: data/dairy-financials.json.
"""
from __future__ import annotations

import json
import statistics as st
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/dairy/series'

# Tháng dương lịch chứa kỳ nghỉ Tết (số tháng 1-2 lệch, yoy bị méo khi Tết dịch tháng) và cú sốc đã biết.
TET = {'2019-02': 'Tết 05/02', '2020-01': 'Tết 25/01', '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02', '2023-01': 'Tết 22/01',
       '2024-02': 'Tết 10/02', '2025-01': 'Tết 29/01', '2026-02': 'Tết 17/02'}
EVENTS = {'2020-04': 'Covid-19: giãn cách xã hội, bán lẻ giảm', '2021-07': 'Covid-19 đợt 4: giãn cách phía Nam',
          '2021-08': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-09': 'Covid-19 đợt 4: giãn cách phía Nam',
          '2021-10': 'Covid-19 đợt 4: mở cửa trở lại'}
VINTAGE = ('NSO: số hiệu chỉnh mới nhất (không phải số công bố lần đầu, có thể lệch vài % đến 20%) với ngày known ước +7 ngày: '
           'nguy cơ look-ahead nhẹ ở sản lượng/bán lẻ.')


def _flags(p):
    f = [x for x in (('Tết: ' + TET[p]) if p in TET else None, EVENTS.get(p)) if x]
    return '; '.join(f) or None


def _series(name, tag=True):
    d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
    out = []
    for x in d['rows']:
        row = {'p': x['p'], 'v': x['v'], 'known': x.get('known')}
        fl = _flags(x['p']) if tag else None
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def ind(name, tag=True):
    return lambda: _series(name, tag)


def _rebased(name):
    """Chuỗi quy về chỉ số 2019 = 100 (trung bình các tháng 2019 có số)."""
    rows = _series(name, tag=False)
    base = [x['v'] for x in rows if x['p'].startswith('2019') and x['v'] is not None]
    b = st.mean(base)
    return [{'p': x['p'], 'v': None if x['v'] is None else x['v'] / b * 100, 'known': x['known']} for x in rows]


def op_demand():
    """Động lượng cầu sữa (chỉ số 2019=100) = 0,5 x bán lẻ hàng hóa + 0,5 x trung bình(sữa tươi, sữa bột); known = max known các vế."""
    rows = A.combine({'ret': _rebased('retail_goods'), 'milk': _rebased('milk_output'), 'pow': _rebased('milkpowder_output')},
                     lambda ret, milk, pow: 0.5 * ret + 0.25 * milk + 0.25 * pow)
    for x in rows:
        fl = _flags(x['p'])
        if fl:
            x['flag'] = fl
    return rows


def op_retail():
    return _series('retail_goods')


CONFIG = {
    'key': 'dairy', 'page': 'Sua', 'label': 'Sữa', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': ('Sữa là hàng thiết yếu, cầu ổn định cấu trúc: doanh thu VNM quý tăng đều 2019-2026, không có pha co hẹp doanh thu. '
                    'Biến động chính là biên gộp theo giá sữa bột (SMP/WMP) - chu kỳ chi phí, không đủ để gán 4 pha. '
                    'Vì vậy chỉ theo dõi động lượng vận hành (tăng tốc/ổn định/chậm lại) và kiểm định biên theo giá SMP.'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.02, 'band_d': 0.015},
    'fin': {'path': 'data/dairy-financials.json'},
    'market': {'path': 'data/raw/cycle/dairy/market.json'},
    'tickers': ['VNM', 'MCM', 'IDP', 'HNM'],
    'ops': {
        'dairy_demand': {
            'label': 'Động lượng cầu sữa (chỉ số tổng hợp, 2019 = 100)', 'unit': 'chỉ số 2019=100',
            'scope': 'Cầu sữa Việt Nam: bán lẻ hàng hóa + sản lượng sữa tươi + sản lượng sữa bột (NSO)',
            'adapter': op_demand,
            'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng; tổng hợp: 0,5 x bán lẻ hàng hóa + 0,25 x sữa tươi + 0,25 x sữa bột, mỗi vế quy 2019=100',
            'note': ('Công thức: 0,5 x retail_goods + 0,25 x milk_output + 0,25 x milkpowder_output (mỗi vế chia trung bình 2019 x 100); tháng thiếu bất kỳ vế -> để trống (2018-03). '
                     'Bán lẻ hàng hóa theo giá hiện hành nên gồm cả lạm phát. ' + VINTAGE + ' Tết và Covid-19 được gắn cờ, không xóa số.'),
            'phase_note': 'Chế độ momentum: chỉ đo tăng tốc/chậm lại của tăng trưởng 3 tháng so cùng kỳ, không gán pha chu kỳ. Đây là động lượng cầu danh nghĩa, chưa kiểm định riêng với doanh thu: cả năm chỉ báo cầu đều yếu trong kiểm định; chỉ giá SMP/WMP (chi phí) có bằng chứng với biên gộp.'},
        'retail_goods': {
            'label': 'Tổng mức bán lẻ hàng hóa', 'unit': 'tỷ đồng/tháng', 'scope': 'Bán lẻ hàng hóa toàn quốc (giá hiện hành)',
            'adapter': op_retail, 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng',
            'note': 'Chuỗi cầu tiêu dùng chung, gồm lạm phát; chỉ dùng tham chiếu. ' + VINTAGE},
    },
    'views': {
        'all': {'label': 'Sữa (VNM, MCM, IDP, HNM)', 'color': '#2938A8', 'tickers': ['VNM', 'MCM', 'IDP', 'HNM'], 'op': 'dairy_demand'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'smp_price', 'label': 'Giá sữa bột gầy SMP (FOB châu Âu, châu Đại Dương)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 6], 'adapter': ind('smp_price', False),
         'source_chart': {'el': 'chDairyInput', 'block': 'sua-20', 'tab': 'mt2', 'sub': 'input', 'label': 'Giá sữa bột, đường và thức ăn chăn nuôi'},
         'transform_note': 'Chart gốc vẽ chỉ số T1/2024 = 100 từ 2023; chu kỳ dùng giá USD/tấn từ 2015, tăng trưởng 3 tháng so cùng kỳ (yoy3m).',
         'source': 'FAO GIEWS FPMA (bình quân giá chào bán GDT/EU), WiData/FAO', 'source_url': None,
         'note': 'Nguyên liệu chính của sữa bột/sữa nước hoàn nguyên; giá tăng nén biên gộp với độ trễ 1-3 quý do tồn kho và hợp đồng. Chuỗi USD, chưa quy VND (thiếu tỷ giá tháng trước 2025).'},
        {'id': 'wmp_price', 'label': 'Giá sữa bột nguyên kem WMP (FOB châu Âu, châu Đại Dương)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 6], 'adapter': ind('wmp_price', False),
         'source_chart': {'el': 'chDairyInput', 'block': 'sua-20', 'tab': 'mt2', 'sub': 'input', 'label': 'Giá sữa bột, đường và thức ăn chăn nuôi'},
         'transform_note': 'Chart gốc vẽ chỉ số T1/2024 = 100 từ 2023; chu kỳ dùng giá USD/tấn từ 2015, tăng trưởng 3 tháng so cùng kỳ (yoy3m).',
         'source': 'FAO GIEWS FPMA (bình quân giá chào bán GDT/EU), WiData/FAO', 'source_url': None,
         'note': 'Nguyên liệu thứ hai của sữa hoàn nguyên; cùng cơ chế với SMP, hai chuỗi tương quan cao nên không coi là bằng chứng độc lập.'},
        {'id': 'imp_milk_value', 'label': 'Kim ngạch nhập khẩu sữa và sản phẩm sữa', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': True,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 15, 'lag_range': [0, 3], 'adapter': ind('imp_milk_value'),
         'source_chart': [{'el': 'chDSImpMonth', 'block': 'sua-s05', 'tab': 'mt2', 'sub': 'supply', 'label': 'Nhập khẩu sữa theo tháng'}, {'el': 'chDSImpYear', 'block': 'sua-s04', 'tab': 'mt2', 'sub': 'supply', 'label': 'Nhập khẩu sữa và sản phẩm sữa'}],
         'transform_note': 'Chart gốc vẽ giá trị theo tháng và theo năm (triệu USD); chu kỳ dùng tăng trưởng 3 tháng so cùng kỳ (yoy3m), mùa vụ được tách.',
         'source': 'Hải quan Việt Nam qua WiData', 'source_url': None,
         'note': 'Giá trị = giá nguyên liệu x lượng nhập (không có khối lượng riêng); là chuỗi đồng pha, nhiễu Tết.'},
        {'id': 'milk_output', 'label': 'Sản lượng sữa tươi (NSO)', 'unit': 'triệu lít/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ind('milk_output'),
         'source_chart': [{'el': 'chMilk', 'block': 'sua-10', 'tab': 'mt2', 'sub': 'all', 'label': 'Sản lượng sữa tươi sản xuất'}, {'el': 'chMilkYoY', 'block': 'sua-12', 'tab': 'mt2', 'sub': 'all', 'label': 'Sản lượng so cùng kỳ và giá hàng ăn'}],
         'transform_note': 'Chart gốc vẽ mức theo tháng và % so cùng tháng năm trước; chu kỳ dùng yoy3m (trung bình 3 tháng so cùng kỳ), mùa vụ được tách.', 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'note': 'Khối lượng sản xuất. ' + VINTAGE},
        {'id': 'milkpowder_output', 'label': 'Sản lượng sữa bột (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ind('milkpowder_output'),
         'source_chart': {'el': 'chMilkPowder', 'block': 'sua-11', 'tab': 'mt2', 'sub': 'all', 'label': 'Sản lượng sữa bột sản xuất'},
         'transform_note': 'Chart gốc vẽ mức theo tháng (nghìn tấn); chu kỳ dùng yoy3m, mùa vụ được tách.', 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'note': 'Khối lượng sản xuất. ' + VINTAGE},
        {'id': 'retail_goods', 'label': 'Tổng mức bán lẻ hàng hóa (NSO)', 'unit': 'tỷ đồng/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ind('retail_goods'), 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'note': 'Cầu tiêu dùng chung, giá hiện hành. ' + VINTAGE},
        {'id': 'cpi_food_yoy', 'label': 'CPI hàng ăn và dịch vụ ăn uống (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ind('cpi_food_yoy'),
         'source_chart': {'el': 'chMilkYoY', 'block': 'sua-12', 'tab': 'mt2', 'sub': 'all', 'label': 'Sản lượng so cùng kỳ và giá hàng ăn'},
         'transform_note': 'Chart gốc vẽ % so cùng kỳ NSO công bố; chu kỳ dùng đúng mức này (level), không biến đổi.', 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'formula': 'CPI hàng ăn và dịch vụ ăn uống so cùng kỳ (proxy giá bán; không có CPI riêng nhóm sữa; nhãn theo scripts/build_sector_public.py)',
         'note': 'Chỉ là proxy lạm phát thực phẩm; không phải giá sữa bán lẻ.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Thu nhập và sức mua', 'text': 'Thu nhập, dân số và CPI quyết định cầu sữa - hàng thiết yếu, ít co giãn.',
         'indicators': ['retail_goods', 'cpi_food_yoy']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng sữa', 'text': 'Sản lượng sữa tươi và sữa bột theo cầu tiêu dùng; doanh thu bám khối lượng, giá bán hiếm đổi.',
         'indicators': ['milk_output', 'milkpowder_output']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Giá sữa bột nguyên liệu', 'text': 'SMP/WMP (USD) và nhập khẩu sữa là chi phí đầu vào chính; tác động lên giá vốn trễ 1-3 quý.',
         'indicators': ['smp_price', 'wmp_price', 'imp_milk_value']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Giá bán ổn định trừ giá nguyên liệu quyết định biên gộp; đây là nguồn biến động lợi nhuận chính.', 'indicators': ['smp_price']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu tăng đều; LNST nhạy với biên gộp.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - bán lẻ hàng hóa, sản lượng sữa tươi, sữa bột, CPI; Hải quan - nhập khẩu sữa (WiData)',
        'prices': 'FAO GIEWS FPMA - giá SMP/WMP bình quân tháng',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/dairy-financials.json',
    },
    'notes': [
        'Chế độ momentum: không gán pha và không có sự kiện A/B; chỉ động lượng vận hành, chỉ báo và kiểm định.',
        'QNS (đường, sữa đậu nành, bia, bánh kẹo; đa ngành) nằm ở trang Đường: chỉ tham chiếu, KHÔNG đưa vào rổ và tổng hợp BCTC của tab này.',
        'MCM là công ty con của VNM: không cộng dồn BCTC (builder loại khỏi tổng hợp), vẫn có trong rổ giá.',
        'VNM chiếm tỷ trọng áp đảo trong tổng hợp BCTC của rổ (npat_yoy_ex_top cho biết tăng trưởng khi bỏ mã lớn nhất).',
        VINTAGE,
        'Chuỗi SMP/WMP bằng USD; chưa quy VND do thiếu tỷ giá tháng trước 2025. Không có CPI riêng nhóm sữa và không có giá bán lẻ sữa.',
        'Cú sốc giá 2026 (SMP) được giữ nguyên số liệu thật; không loại ngoại lệ.',
        'Sản lượng sữa tươi NSO: tổng 2023 = 1.999,7 triệu lít, cao hơn 2022 (1.747,8) và 2024 (1.666,2; -16,7%); các năm 2019-2022 và 2025 quanh 1.680-1.750. Năm 2023 trông là điểm bất thường (có thể gãy chuỗi/hiệu chỉnh NSO), chưa đối chiếu được bản gốc nên giữ nguyên số liệu.',
        'Kết quả kiểm định mô tả rổ VNM + IDP + HNM do VNM chi phối, chưa tách IDP/HNM; mẫu 24 quý với tăng trưởng so cùng kỳ chồng lấn, nên đọc là tương quan, không phải nhân quả.',
    ],
}
