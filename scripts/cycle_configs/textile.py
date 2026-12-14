"""Cấu hình Chu kỳ ngành Dệt may. Builder: scripts/sector_cycle_build.py textile. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: tiêu dùng và tồn kho bán lẻ Mỹ/EU -> đơn đặt hàng của thương hiệu -> nhập vải, bông, xơ sợi (đầu vào) ->
sản lượng may và xuất khẩu -> doanh thu quý -> biên gộp (giá bông/PSF, lương, tỷ giá, thuế quan Mỹ) -> LNST.
Pha điều khiển bởi kim ngạch xuất khẩu dệt may (Hải quan/NSO, tháng, từ 2019): trùng pha với doanh thu, công bố sớm nhất (ngày 6 tháng sau).
Nhãn vai trò (dẫn dắt/đồng thời) chỉ là giả thuyết kinh tế; kết luận về độ trễ do validation (lag riêng, HAC, Holm) quyết định.
Dữ liệu thô: data/raw/cycle/textile/series/*.json (đã chuẩn hóa, có `known`); BCTC: data/textile-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/textile/series'

# Tết Nguyên đán (tháng dương lịch chứa kỳ nghỉ chính) - số tháng này thấp do nghỉ, yoy bị lệch khi Tết dịch tháng.
TET = {'2019-02': 'Tết 05/02', '2020-01': 'Tết 25/01', '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02', '2023-01': 'Tết 22/01',
       '2024-02': 'Tết 10/02', '2025-01': 'Tết 29/01', '2026-02': 'Tết 17/02'}
EVENTS = {
    '2020-04': 'Covid-19: giãn cách, đơn hàng bị hủy/hoãn', '2020-05': 'Covid-19: giãn cách, đơn hàng bị hủy/hoãn',
    '2021-07': 'Covid-19 đợt 4: giãn cách các tỉnh phía Nam', '2021-08': 'Covid-19 đợt 4: giãn cách các tỉnh phía Nam',
    '2021-09': 'Covid-19 đợt 4: giãn cách các tỉnh phía Nam', '2021-10': 'Covid-19 đợt 4: mở cửa trở lại, nhà máy thiếu lao động',
    '2025-04': 'Mỹ công bố thuế đối ứng (02/04/2025): đơn hàng dồn trước hạn/hoãn', '2025-08': 'Thuế đối ứng 20% với hàng VN có hiệu lực (07/08/2025)',
}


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


def op_exports():
    return _series('vn_exp_textile')


def ind(name, tag=True):
    return lambda: _series(name, tag)


GARMENT_BREAK = ('2023-01', '2023-12')
GARMENT_BREAK_FLAG = 'Nghi gãy chuỗi NSO: sản lượng 2023 +28,5% (6.891 so 5.363 triệu cái) khi xuất khẩu dệt may -11,4%; chưa xác minh biểu gốc'


def garment_output():
    rows = _series('vn_garment_output')
    for r in rows:
        if GARMENT_BREAK[0] <= r['p'] <= GARMENT_BREAK[1]:
            r['flag'] = (r['flag'] + '; ' if r.get('flag') else '') + GARMENT_BREAK_FLAG
    return rows


CONFIG = {
    'key': 'textile', 'page': 'Det-may', 'label': 'Dệt may', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Dệt may xuất khẩu phụ thuộc đơn hàng của Mỹ/EU nên có chu kỳ rõ (bùng nổ 2021, suy giảm 2023, hồi phục 2024-26) và nhạy chính sách thuế; tăng trưởng nền 6-7%/năm chỉ là xu hướng, không che đảo chiều.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/textile-financials.json'},
    'market': {'path': 'data/raw/cycle/textile/market.json'},
    # Covid-19 (cờ stress để research sinh bản độ nhạy loại Covid; vẫn nằm trong kết quả chính).
    'regime_flags': {
        'covid_shock': {'from': '2020-04', 'to': '2021-10', 'label': 'Covid-19: giãn cách, đơn hàng hủy/hoãn, nhà máy thiếu lao động (vẫn nằm trong kết quả chính)',
                        'exclude_from_backtest': False, 'exclude_from_validation': False, 'stress': True},
    },
    'tickers': ['TNG', 'MSH', 'TCM', 'VGG', 'HTG', 'STK', 'ADS'],
    'ops': {
        'textile_exports': {
            'label': 'Kim ngạch xuất khẩu dệt may', 'unit': 'triệu USD/tháng', 'scope': 'Xuất khẩu hàng dệt, may Việt Nam (mọi thị trường)',
            'adapter': op_exports,
            'source': 'Cục Hải quan / Cục Thống kê - xuất nhập khẩu hằng tháng (số sơ bộ, có thể được điều chỉnh)',
            'note': 'Kim ngạch theo USD (gồm giá và lượng); số sơ bộ, không có vintage lịch sử nên `known` là ngày 6 tháng sau (bảo thủ). Chuỗi từ 2019-01, pha bắt đầu 2020. Tết, Covid-19 và thuế đối ứng Mỹ được gắn cờ trên từng tháng, không xóa số.',
            'phase_note': 'Tăng trưởng 3 tháng so cùng kỳ làm trơn lệch Tết một phần; năm 2020-21 là cú sốc Covid nên pha 2020-2022 phản ánh sự kiện hơn là chu kỳ đơn hàng.'},
    },
    'views': {
        'all': {'label': 'Dệt may (may mặc + sợi)', 'color': '#2938A8', 'groups': ['yarn', 'garment'], 'op': 'textile_exports'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'input_imports', 'label': 'Nhập khẩu vải, bông, xơ sợi', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 6],
         'adapter': ind('vn_textile_input_imports'),
         'source_chart': {'el': 'chImpYoy', 'block': 'dm-48', 'tab': 'mt2', 'sub': 'of-mt2-garment', 'label': 'Tăng trưởng nhập khẩu nguyên liệu dệt may'},
         'transform_note': 'Chart gốc có đường “Vải + bông + xơ sợi (3 nhóm)” cùng định nghĩa chỉ báo (chọn cách tính “3 tháng so cùng kỳ” = yoy3m); đường “Tổng 4 nhóm” gồm cả nguyên phụ liệu nên khác chỉ báo.',
         'formula': 'vn_imp_fabric + vn_imp_cotton + vn_imp_yarn (kim ngạch nhập khẩu vải, bông, xơ sợi dệt, triệu USD)',
         'source': 'Cục Hải quan qua WiData', 'source_url': None,
         'note': 'Giả thuyết ban đầu là dẫn trước xuất khẩu 1-2 tháng, nhưng kiểm định chọn độ trễ 0 (r~0,76 với xuất khẩu cùng tháng, giảm khi tăng độ trễ) nên gắn nhãn đồng thời, không phải dẫn dắt.'},
        {'id': 'us_inv_sales', 'label': 'Tồn kho/doanh số bán lẻ quần áo Mỹ', 'unit': 'lần', 'freq': 'M', 'role': 'coincident', 'direction': -1,
         'transform': 'diff3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 6],
         'adapter': ind('us_apparel_is', False), 'source': 'US Census (qua FRED), chuỗi điều chỉnh mùa', 'source_url': None,
         'source_chart': {'el': 'chUsIS', 'block': 'dm-32', 'tab': 'mt2', 'sub': 'of-mt2-market', 'label': 'Tồn kho / doanh số cửa hàng quần áo Mỹ'},
         'transform_note': 'Chart gốc vẽ mức tỷ lệ tồn kho/doanh số (lần); chỉ báo dùng thay đổi 3 tháng (diff3m), chiều âm.',
         'note': 'Tồn kho cao so với doanh số làm nhà bán lẻ cắt đơn mới (chiều âm). Kiểm định chọn độ trễ 0 với LNST/biên nên gắn nhãn đồng thời; vì công bố trễ 45 ngày, thông tin này chỉ biết sau kết quả vận hành tháng.'},
        {'id': 'us_retail', 'label': 'Bán lẻ cửa hàng quần áo Mỹ', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 16, 'lag_range': [0, 6],
         'adapter': ind('us_apparel_retail', False), 'source': 'US Census (qua FRED), chuỗi điều chỉnh mùa, giá hiện hành', 'source_url': None,
         'source_chart': {'el': 'chUsRetail', 'block': 'dm-27', 'tab': 'mt2', 'sub': 'of-mt2-market', 'label': 'Bán lẻ quần áo, phụ kiện của Mỹ'},
         'transform_note': 'Chart gốc vẽ doanh thu bán lẻ (tỷ USD) kèm YoY 1 tháng; chỉ báo dùng YoY 3 tháng (yoy3m) nên số % không trùng chart.',
         'note': 'Cầu cuối của thị trường xuất khẩu lớn nhất (Mỹ ~45% kim ngạch theo Hải quan: 2025 45,1%). Giá trị FRED hiện hành (vintage đã điều chỉnh); known theo lịch công bố.'},
        {'id': 'eu_imports', 'label': 'EU nhập khẩu may mặc từ ngoài khối', 'unit': 'triệu EUR/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 6],
         'adapter': ind('eu_apparel_imp_ext', False), 'source': 'Eurostat Comext (HS 61+62)', 'source_url': None,
         'source_chart': {'el': 'txEuDemand', 'block': 'dm-58', 'tab': 'mt2', 'sub': 'of-mt2-market', 'label': 'EU nhập khẩu may mặc từ ngoài EU'},
         'transform_note': 'Chart gốc có chế độ Kim ngạch (EUR), Khối lượng & đơn giá, Lượng – giá; chỉ báo dùng kim ngạch, YoY 3 tháng.',
         'note': 'Cầu nhập khẩu của EU; đồng pha với xuất khẩu VN (r~0,75 cùng tháng).'},
        {'id': 'us_imp_6204', 'label': 'Mỹ nhập khẩu quần áo nữ dệt thoi (HS 6204)', 'unit': 'USD/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 40, 'lag_range': [0, 6],
         'adapter': ind('us_imp_apparel_6204_total', False), 'source': 'US Census qua WiData', 'source_url': None,
         'source_chart': [{'el': 'chUsHsShare', 'block': 'dm-36', 'tab': 'mt2', 'sub': 'of-mt2-market', 'label': 'Thị phần Việt Nam và Trung Quốc trong nhập khẩu HS 6204 của Mỹ'},
                          {'el': 'chUsHsVn', 'block': 'dm-37', 'tab': 'mt2', 'sub': 'of-mt2-garment', 'label': 'Mỹ nhập từ Việt Nam theo mã HS'}],
         'transform_note': 'Chỉ báo là tổng nhập khẩu HS 6204 của Mỹ từ mọi đối tác (YoY 3 tháng); chart gốc hiển thị phần của Việt Nam, Trung Quốc nên không cùng phạm vi.',
         'note': 'Chỉ một nhóm HS nên là đại diện một phần cho tổng nhập khẩu may mặc của Mỹ; chuỗi từ 2019.'},
        {'id': 'vn_garment_vol', 'label': 'Sản lượng quần áo mặc thường', 'unit': 'triệu cái/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 5, 'lag_range': [0, 3],
         'adapter': garment_output, 'source': 'Cục Thống kê (NSO) qua WiData', 'source_url': None,
         'source_chart': {'el': 'chGarment', 'block': 'dm-06', 'tab': 'mt2', 'sub': 'of-mt2-garment', 'label': 'Sản lượng quần áo và IIP sản xuất trang phục'},
         'transform_note': 'Chart gốc vẽ sản lượng (triệu cái) cạnh IIP ×10; chỉ báo dùng YoY 3 tháng của sản lượng. Cả 3 kiểm định ngược dấu nên không dùng làm tín hiệu.',
         'note': 'Khối lượng sản xuất may; chuỗi từ 2018 (thiếu 2018-03, để trống không nội suy). KHÔNG dùng làm tín hiệu: cả ba kiểm định ngược dấu kỳ vọng (r âm), sản lượng 2023 +28,5% trong khi xuất khẩu -11,4% nên nghi gãy chuỗi NSO (chưa xác minh biểu gốc); mức percentile và điểm cuối của chỉ báo này không phản ánh nhịp đơn hàng.'},
        {'id': 'cotton_price', 'label': 'Giá bông thế giới (IMF)', 'unit': 'US cent/lb', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 10, 'lag_range': [0, 6], 'adapter': ind('cotton_imf', False),
         'source': 'IMF Primary Commodity Prices (qua FRED), bình quân tháng', 'source_url': None,
         'source_chart': {'el': 'chCotton', 'block': 'dm-10', 'tab': 'mt2', 'sub': 'of-mt2-yarn', 'label': 'Giá bông thế giới: Cotlook A'},
         'transform_note': 'Chart gốc vẽ mức giá tháng (US cent/lb, từ 2015); chỉ báo dùng YoY 3 tháng, chiều âm với biên (chi phí) và dương với doanh thu theo target_directions.',
         'note': 'Chi phí đầu vào chính của sợi/dệt. Chỉ đạt kiểm định với doanh thu (lag 3, có thể do cùng chu kỳ hàng hóa 2020-24), KHÔNG đạt với biên và LNST nên không dùng làm tín hiệu biên.'},
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Tiêu dùng và tồn kho bán lẻ Mỹ/EU',
         'text': 'Sức mua và mức tồn kho của nhà bán lẻ Mỹ/EU quyết định ngân sách đặt hàng may mặc; thuế đối ứng Mỹ làm đơn hàng dồn hoặc dời.',
         'indicators': ['us_inv_sales', 'us_retail']},
        {'id': 'd_orders', 'stage': 'volume', 'label': 'Đơn hàng và nhập đầu vào',
         'text': 'Đơn hàng thể hiện qua nhập khẩu vải, bông, xơ sợi và cầu nhập khẩu may mặc của Mỹ/EU.',
         'indicators': ['input_imports', 'us_imp_6204', 'eu_imports']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng và xuất khẩu', 'text': 'Sản lượng may và kim ngạch xuất khẩu phản ánh đơn hàng đã giao (chuỗi điều khiển pha).',
         'indicators': ['vn_garment_vol']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí nguyên liệu', 'text': 'Giá bông và xơ sợi quyết định giá vốn; lương tối thiểu vùng và tỷ giá là biến chi phí bổ sung chưa có chuỗi tháng.',
         'indicators': ['cotton_price']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên theo tỷ lệ lấp đầy chuyền, cơ cấu đơn (gia công/FOB), giá nguyên liệu, tỷ giá và thuế quan; đơn hàng gần như cố định giá 3-6 tháng.',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = đơn giao x giá; LNST nhạy với lấp đầy chuyền và biên gộp.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Hải quan / Cục Thống kê (NSO) qua WiData - xuất khẩu dệt may, sản lượng may, nhập khẩu đầu vào',
        'demand': 'US Census (FRED) - bán lẻ, tồn kho quần áo; Eurostat Comext - EU nhập khẩu HS 61+62; US Census qua WiData - HS 6204',
        'prices': 'IMF (FRED) - giá bông thế giới',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/textile-financials.json',
    },
    'notes': [
        'Rổ 7 mã: may mặc (TNG, MSH, TCM, VGG, HTG) và sợi (STK, ADS). GIL (hàng gia dụng + BĐS KCN) và VGT (công ty mẹ Vinatex, hợp nhất HTG) bị loại khỏi tính pha vì số liệu hỗn hợp/trùng.',
        'Nhóm sợi chỉ có 2 mã (<3) nên không tách phân ngành riêng; STK (sợi polyester) chịu giá dầu/PTA nhiều hơn xuất khẩu may.',
        'Không có chuỗi đơn hàng thật, tỷ giá USD/VND dài và lương tối thiểu theo tháng; hai biến sau chưa nằm trong kiểm định.',
        'Xuất khẩu VN chỉ từ 2019-01 nên tăng trưởng 3 tháng bắt đầu 2020-03; giai đoạn Covid chiếm phần lớn mẫu pha đầu.',
        'Giá bông ICE (Wi, 2023+) không dùng; IMF Cotlook A khác định nghĩa ICE No.2, không ghép chuỗi.',
    ],
}
