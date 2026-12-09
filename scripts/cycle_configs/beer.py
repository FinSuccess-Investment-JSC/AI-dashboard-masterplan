"""Cấu hình Chu kỳ ngành Bia (chế độ momentum). Builder: scripts/sector_cycle_build.py beer. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thu nhập khả dụng + du lịch/ăn uống ngoài nhà -> sản lượng bia -> giá bán (nâng giá 1-2 năm/lần, nhạy thuế TTĐB)
-> giá vốn (malt/lúa mạch, nhôm lon, tỷ giá; mua kỳ hạn nên trễ 2-3 quý) -> biên gộp -> LNST.
Bia là cầu cấu trúc; cú sốc chính là chính sách (Nghị định 100/2020, Covid-19, tiêu dùng yếu 2023-24, lộ trình thuế TTĐB), không phải chu kỳ
hàng hóa. Chỉ 2 lần suy giảm sản lượng trong 2018-2026 -> KHÔNG gán 4 pha; dùng `momentum` (tăng tốc / ổn định / chậm lại).
Chuỗi điều khiển: sản lượng bia NSO, tổng 3 tháng so cùng kỳ (yoy3m). Sản lượng là chỉ báo ĐỒNG PHA với doanh thu; giá đầu vào mới là biến
dẫn dắt biên (builder kiểm định lag, không áp nhãn).
Dữ liệu thô: data/raw/cycle/beer/series/*.json (có `known`); BCTC: data/beer-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402,F401

SERIES = ROOT / 'data/raw/cycle/beer/series'

TET = {'2018-02': 'Tết 16/02', '2019-02': 'Tết 05/02', '2020-01': 'Tết 25/01', '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02',
       '2023-01': 'Tết 22/01', '2024-02': 'Tết 10/02', '2025-01': 'Tết 29/01', '2026-02': 'Tết 17/02'}
EVENTS = {'2020-01': 'Nghị định 100/2019 (xử phạt nồng độ cồn) có hiệu lực 01/01/2020',
          '2020-04': 'Covid-19: giãn cách xã hội, đóng cửa quán', '2021-05': 'Covid-19 đợt 4: giãn cách', '2021-07': 'Covid-19 đợt 4: giãn cách phía Nam',
          '2021-08': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-09': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-10': 'Covid-19: mở cửa trở lại',
          '2022-01': 'Covid-19: biến thể Omicron, Tết 2022'}
VINTAGE = ('NSO: số hiệu chỉnh mới nhất (không phải số công bố lần đầu); ngày known ước bảo thủ +6 ngày tháng sau (thực tế 2018-2019 công bố sớm hơn): '
           'nguy cơ look-ahead nhẹ.')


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


def op_beer_output():
    return _series('beer_output')


CONFIG = {
    'key': 'beer', 'page': 'Bia', 'label': 'Bia', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': ('Cầu bia là cầu cấu trúc (thu nhập, du lịch, ăn uống ngoài nhà); biến động chủ yếu do cú sốc chính sách (Nghị định 100 2020, Covid-19, '
                    'tiêu dùng yếu 2023-24, lộ trình thuế TTĐB 2026-2031) chứ không do chu kỳ kinh doanh. Trong 2018-2026 chỉ có khoảng 2 lần suy giảm sản lượng, '
                    'quá ít để gán và backtest 4 pha. Chu kỳ hàng hóa (malt, nhôm, tỷ giá) thuộc về biên gộp, không về sản lượng. '
                    'Vì vậy chỉ theo dõi động lượng sản lượng (tăng tốc/ổn định/chậm lại) và kiểm định biên theo giá đầu vào.'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.02, 'band_d': 0.015},
    'fin': {'path': 'data/beer-financials.json'},
    'market': {'path': 'data/raw/cycle/beer/market.json'},
    'tickers': ['SAB', 'BHN'],
    'ops': {
        'beer_output': {
            'label': 'Sản lượng bia sản xuất (NSO)', 'unit': 'triệu lít/tháng',
            'scope': 'Sản lượng bia các loại sản xuất toàn quốc trong tháng (không phải tiêu thụ; thiếu 2018-03)',
            'adapter': op_beer_output, 'source': 'Cục Thống kê (NSO), biểu số liệu kinh tế - xã hội hằng tháng',
            'note': ('Chuỗi đồng pha với doanh thu SAB+BHN (tương quan yoy quý 0,79 theo sơ bộ của scout), không dẫn trước. Mùa vụ mạnh (Tết, hè): chỉ so cùng kỳ. '
                     'Tết, Nghị định 100 và Covid-19 gắn cờ, không xóa số. Thiếu 2018-03 giữ trống nên tổng 3 tháng quanh 2018-03 và yoy tương ứng trống. ' + VINTAGE),
            'phase_note': 'Chế độ momentum: chỉ đo tăng tốc/chậm lại của sản lượng 3 tháng so cùng kỳ, không gán pha chu kỳ.'},
    },
    'views': {
        'all': {'label': 'Bia (SAB, BHN)', 'color': '#B8860B', 'tickers': ['SAB', 'BHN'], 'op': 'beer_output'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'tourists', 'label': 'Khách quốc tế đến Việt Nam', 'unit': 'lượt/tháng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 35, 'lag_range': [0, 3],
         'adapter': ind('tourists'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Giả thuyết: cầu on-trade (nhà hàng, quán) theo du lịch. Chuẩn hóa nghìn -> lượt trước 2019-06. Covid-19 2020-22 làm chuỗi gãy mạnh nên giữ cờ; kiểm định có thể bị chi phối bởi giai đoạn này. ' + VINTAGE},
        {'id': 'retail_total', 'label': 'Tổng mức bán lẻ hàng hóa và doanh thu dịch vụ', 'unit': 'tỷ đồng/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 35, 'lag_range': [0, 3],
         'adapter': ind('retail_total'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'formula': 'Bán lẻ hàng hóa + dịch vụ tiêu dùng danh nghĩa toàn nền kinh tế (proxy sức mua; không riêng ăn uống/đồ uống)',
         'note': 'Giá hiện hành nên gồm lạm phát. ' + VINTAGE},
        {'id': 'iip_bev', 'label': 'Chỉ số sản xuất đồ uống (IIP, so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 35, 'lag_range': [0, 3],
         'adapter': ind('iip_bev', False), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Gồm cả nước ngọt nên không thuần bia; đã là tăng trưởng so cùng kỳ nên không biến đổi thêm. Từ 2019-01.'},
        {'id': 'cpi_bev', 'label': 'CPI đồ uống và thuốc lá (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 35, 'lag_range': [0, 3],
         'adapter': ind('cpi_bev', False), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'formula': 'CPI nhóm đồ uống và thuốc lá so cùng kỳ (proxy giá bán; lẫn thuốc lá, không có giá bia riêng)',
         'note': 'Proxy kém cho giá bán bia (lẫn thuốc lá); thiếu 2019-03 và 2020-03. Từ 2019-01.'},
        {'id': 'input_barley', 'label': 'Giá lúa mạch thế giới', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 38, 'lag_range': [0, 6], 'adapter': ind('input_barley', False),
         'source': 'IMF Primary Commodity Prices (PBARLUSDM), qua FRED', 'source_url': None,
         'note': 'Nguyên liệu malt; mua kỳ hạn nên tác động lên giá vốn trễ 2-3 quý. Doanh thu không kỳ vọng ngược chiều, nên hướng riêng từng mục tiêu.'},
        {'id': 'input_aluminum', 'label': 'Giá nhôm (LME)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 38, 'lag_range': [0, 6], 'adapter': ind('input_aluminum', False),
         'source': 'IMF Primary Commodity Prices, qua FRED', 'source_url': None,
         'note': 'Nguyên liệu lon bia; cùng cơ chế trễ với lúa mạch, hai chuỗi chi phí không coi là bằng chứng độc lập.'},
        {'id': 'usdvnd', 'label': 'Tỷ giá trung tâm USD/VND', 'unit': 'VND/USD', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 6], 'adapter': ind('usdvnd', False),
         'source': 'Ngân hàng Nhà nước Việt Nam (tỷ giá trung tâm)', 'source_url': None,
         'note': 'VND mất giá làm tăng giá nguyên liệu nhập khẩu (malt, nhôm). Tỷ giá lấy theo tháng, 107 tháng 2018-01 đến 2026-11.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Thu nhập và du lịch', 'text': 'Sức mua, du lịch và ăn uống ngoài nhà (kênh on-trade) tạo cầu bia.',
         'indicators': ['retail_total', 'tourists']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng bia', 'text': 'Sản lượng bia và IIP đồ uống phản ánh cầu thực; đồng pha với doanh thu, không dẫn trước.',
         'indicators': ['iip_bev']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán', 'text': 'Giá bán nâng 1-2 năm/lần, nhạy thuế TTĐB; chưa có chuỗi giá bia riêng, chỉ có CPI đồ uống và thuốc lá làm proxy.',
         'indicators': ['cpi_bev']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Giá vốn đầu vào', 'text': 'Lúa mạch (malt), nhôm lon và tỷ giá quyết định giá vốn, tác động trễ 2-3 quý do mua kỳ hạn.',
         'indicators': ['input_barley', 'input_aluminum', 'usdvnd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Giá bán trừ giá vốn quyết định biên gộp SAB+BHN (đo từ BCTC); đây là nguồn biến động lợi nhuận chính.',
         'indicators': ['input_barley', 'input_aluminum']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu bám sản lượng; LNST nhạy biên gộp và chính sách thuế.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - sản lượng bia, IIP đồ uống, bán lẻ, du lịch, CPI',
        'prices': 'IMF Primary Commodity Prices (qua FRED) - lúa mạch, nhôm; NHNN - tỷ giá trung tâm',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/beer-financials.json',
    },
    'notes': [
        'Chế độ momentum: không gán pha và không có sự kiện A/B; chỉ động lượng vận hành, chỉ báo và kiểm định.',
        'Chỉ SAB và BHN là mã đại diện: các công ty con/liên kết (SMB, BSQ, BSL, WSB, BSP, BSH, SBL, HAD, THB, HAT) thanh khoản thấp, nhiều mã UPCoM, tương quan cao với mẹ; không đưa vào rổ và không tính như mẫu độc lập.',
        'Không tách phân ngành: một view "Bia" (SAB, BHN).',
        'Sản lượng NSO là sản xuất, không phải tiêu thụ (không tính nhập khẩu); không có chuỗi giá bia và chuỗi giấy.',
        'Chỉ ~8 năm dữ liệu, 31 quý lợi nhuận: kiểm định yếu: chỉ IIP đồ uống (đồng pha, chứa cả nước ngọt) đạt supported; chi phí đầu vào chưa kiểm chứng được độ dẫn biên. Không diễn giải như bằng chứng dự báo.',
        'Giai đoạn Covid-19 (2020-2022) gắn cờ, giữ số thật, không loại và không cửa sổ kiểm định riêng (mẫu quá ngắn để tách).',
        'Lộ trình thuế TTĐB bia 2026-2031 (Luật 66/2025) là chế độ chính sách mới: chưa đủ quan sát sau thay đổi để kiểm định riêng; chỉ ghi chú.',
        VINTAGE,
    ],
}
