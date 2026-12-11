"""Cấu hình Chu kỳ ngành Bán lẻ (chế độ momentum). Builder: scripts/sector_cycle_build.py retail. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thu nhập, việc làm, tín dụng/lãi suất, lạm phát (+ khách quốc tế) -> sức mua hộ gia đình -> volume (lượt mua) + ASP/mix
(điện thoại cao cấp, vàng) -> biên gộp (giá nhập, khuyến mãi, mix nhà thuốc/thực phẩm) -> LNST (đòn bẩy hoạt động, mở/đóng cửa hàng,
lãi vay vốn lưu động) -> dòng tiền -> cổ phiếu.
Doanh thu chuỗi niêm yết do mở cửa hàng và tăng thị phần (Long Châu, Bách Hóa Xanh, TopZone) chi phối nhiều hơn tăng trưởng tổng cầu;
kiểm tra sơ bộ cho thấy tương quan doanh thu quý nhóm niêm yết với bán lẻ NSO yếu, chỉ có một chu kỳ lớn (Covid 2020-2022) trong mẫu 2019-2026
-> chế độ `momentum` (động lượng vận hành: tăng tốc / ổn định / chậm lại), không ép 4 pha.
Chuỗi điều khiển (op): bán lẻ hàng hóa NSO (không gồm dịch vụ lưu trú, ăn uống, lữ hành), yoy 3 tháng. Một view duy nhất: nhóm 5 mã
bán lẻ/phân phối hàng hóa (MWG, FRT, DGW, PET, PNJ); MSN, KDC là nhà sản xuất hàng tiêu dùng (MSN gồm cả nguyên liệu công nghệ cao, thịt)
nên không vào view này. Không nhóm con nào đủ >= 3 mã.
Dữ liệu thô: data/raw/cycle/retail/series/*.json (đã chuẩn hóa, có `known`, một vintage Wi); BCTC: data/retail-financials.json.
KHÔNG dùng data/raw/public/nso-monthly.json để tính yoy (số công bố lần đầu từng tháng, trộn vintage, lệch tới +-10 điểm %).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402,F401

SERIES = ROOT / 'data/raw/cycle/retail/series'

# Tháng dương lịch chứa kỳ nghỉ Tết (số tháng 1-2 lệch, yoy 3 tháng méo khi Tết dịch tháng) và cú sốc đã biết. Chỉ gắn cờ, không xóa số.
TET = {'2016-02': 'Tết 08/02', '2017-01': 'Tết 28/01', '2018-02': 'Tết 16/02', '2019-02': 'Tết 05/02', '2020-01': 'Tết 25/01',
       '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02', '2023-01': 'Tết 22/01', '2024-02': 'Tết 10/02', '2025-01': 'Tết 29/01',
       '2026-02': 'Tết 17/02'}
EVENTS = {'2020-03': 'Covid-19: giãn cách xã hội', '2020-04': 'Covid-19: giãn cách xã hội, bán lẻ giảm',
          '2021-07': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-08': 'Covid-19 đợt 4: giãn cách phía Nam',
          '2021-09': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-10': 'Covid-19 đợt 4: mở cửa trở lại'}
VINTAGE = ('Chuỗi NSO lấy qua WiData (số hiệu chỉnh mới nhất, một vintage); ngày known ước = ngày 6 tháng sau (NSO thực tế công bố từ ngày 2-6), '
           'còn nguy cơ look-ahead nhẹ vì số tháng gần nhất có thể được hiệu chỉnh.')


def _flags(p):
    f = [x for x in (('Tết: ' + TET[p]) if p in TET else None, EVENTS.get(p)) if x]
    return '; '.join(f) or None


# Khách quốc tế: file nguồn (NSO) đổi thang giữa 2019-05 (nghìn lượt) và 2019-06 (lượt). Chuẩn hóa về nghìn lượt theo đúng nhãn `unit`;
# không đổi file thô. Sau chuẩn hóa chuỗi liên tục (2019-05 = 1.326,7; 2019-06 = 1.185,4 nghìn lượt).
RESCALE = {'intl_tourists': ('2019-06', 1000.0)}


def _series(name, tag=True):
    d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
    out = []
    cut, div = RESCALE.get(name, (None, 1.0))
    for x in d['rows']:
        v = x['v'] / div if cut and x['p'] >= cut and x['v'] is not None else x['v']
        row = {'p': x['p'], 'v': v, 'known': x.get('known')}
        fl = _flags(x['p']) if tag else None
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def ind(name, tag=True):
    return lambda: _series(name, tag)


def op_retail_goods():
    return _series('retail_goods')


CONFIG = {
    'key': 'retail', 'page': 'Ban-le', 'label': 'Bán lẻ', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': ('Bán lẻ ít chu kỳ: cầu thiết yếu (thực phẩm, thuốc) ổn định, chỉ hàng lâu bền và vàng có chu kỳ thay thế; doanh thu chuỗi niêm yết '
                    'tăng theo mở cửa hàng và thị phần hơn là theo tổng cầu (tương quan quý với bán lẻ NSO yếu). Mẫu có một chu kỳ lớn (Covid 2020-2022) '
                    'nên không đủ bằng chứng để ép 4 pha; chỉ theo dõi động lượng vận hành (tăng tốc/ổn định/chậm lại).'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.02, 'band_d': 0.015},
    'fin': {'path': 'data/retail-financials.json'},
    'market': {'path': 'data/raw/cycle/retail/market.json'},
    'tickers': ['MWG', 'FRT', 'DGW', 'PET', 'PNJ'],
    'ops': {
        'retail_goods': {
            'label': 'Doanh thu bán lẻ hàng hóa', 'unit': 'tỷ đồng/tháng',
            'scope': 'Bán lẻ hàng hóa toàn quốc (giá hiện hành), không gồm dịch vụ lưu trú, ăn uống, lữ hành',
            'adapter': op_retail_goods,
            'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng, qua WiData (chỉ tiêu 74450)',
            'note': ('Chuỗi danh nghĩa theo giá hiện hành, gồm cả lạm phát. Gần phạm vi doanh thu chuỗi bán lẻ niêm yết hơn tổng mức bán lẻ + dịch vụ (74449). '
                     'Tết và Covid-19 được gắn cờ, không xóa số. ' + VINTAGE),
            'phase_note': 'Chế độ momentum: chỉ đo tăng tốc/chậm lại của tăng trưởng 3 tháng so cùng kỳ, không gán pha chu kỳ.'},
    },
    'views': {
        'all': {'label': 'Bán lẻ hàng hóa (MWG, FRT, DGW, PET, PNJ)', 'color': '#2938A8', 'tickers': ['MWG', 'FRT', 'DGW', 'PET', 'PNJ'],
                'op': 'retail_goods'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'retail_goods', 'label': 'Doanh thu bán lẻ hàng hóa (NSO)', 'unit': 'tỷ đồng/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'source_chart': [{'el': 'chRetail', 'block': 'bl-10', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Tổng mức bán lẻ hàng hóa và dịch vụ'},
                          {'el': 'chRetailYoY', 'block': 'bl-16', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Tăng trưởng so cùng kỳ: tổng mức và riêng hàng hóa'}],
         'transform_note': 'Chart gốc vẽ mức tháng và YoY tháng (nghìn tỷ, %); Chu kỳ dùng YoY 3 tháng (tổng 3 tháng so cùng kỳ). Hai nguồn NSO khác vintage nên số tháng cũ có thể lệch nhẹ.',
         'adapter': ind('retail_goods'), 'source': 'Cục Thống kê (NSO) qua WiData (74450)', 'source_url': None,
         'note': 'Cầu tiêu dùng hàng hóa, giá hiện hành; chuỗi điều khiển động lượng. ' + VINTAGE},
        {'id': 'retail_goods_real_yoy', 'label': 'Bán lẻ hàng hóa thực (yoy trừ CPI yoy)', 'unit': 'điểm %', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ind('retail_goods_real_yoy'), 'source': 'Tính từ NSO qua WiData (bán lẻ hàng hóa, CPI)', 'source_url': None,
         'formula': '(retail_goods[t] / retail_goods[t-12] - 1) x 100 - CPI yoy[t] (điểm %); xấp xỉ tuyến tính. NSO chỉ công bố mức loại trừ giá cộng dồn (9T/2026: +7,8%), không có chuỗi tháng; cùng kỳ 9T/2026 xấp xỉ này ≈ +7,6% (yoy cộng dồn 12,1% − CPI bình quân 4,5%), gần số NSO',
         'note': 'Tách phần giá khỏi phần lượng; tháng 1-2 nhiễu do Tết.'},
        {'id': 'credit_yoy', 'label': 'Tăng trưởng tín dụng toàn nền kinh tế (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 20, 'lag_range': [0, 6],
         'source_chart': {'el': 'chCredit', 'block': 'bl-12', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Tiền gửi dân cư và tín dụng'},
         'transform_note': 'Chart gốc tự tính YoY từ mức tuyệt đối NHNN; Chu kỳ dùng trực tiếp % so cùng kỳ (không biến đổi thêm). Hai nguồn khớp số.',
         'adapter': ind('credit_yoy', False), 'source': 'Ngân hàng Nhà nước qua WiData (75847)', 'source_url': None,
         'note': 'Gồm cả tín dụng tiêu dùng nhưng không tách riêng; giả thuyết dẫn cầu hàng lâu bền 1-3 tháng. Dữ liệu dừng ở 2026-08 (Wi chưa cập nhật). Vai trò dẫn là giả thuyết: xem bảng kiểm định để biết độ trễ thực sự chọn và bằng chứng.'},
        {'id': 'household_deposits_yoy', 'label': 'Tăng trưởng tiền gửi dân cư (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 20, 'lag_range': [0, 6],
         'source_chart': {'el': 'chCredit', 'block': 'bl-12', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Tiền gửi dân cư và tín dụng'},
         'transform_note': 'Chart gốc dùng cùng chuỗi % so cùng kỳ này (WiData, cùng cơ sở thống kê); không dùng YoY tự tính từ mức tuyệt đối công khai vì NHNN đổi phương pháp từ 10/2025.',
         'adapter': ind('household_deposits_yoy', False), 'source': 'Ngân hàng Nhà nước qua WiData', 'source_url': None,
         'note': 'Giả thuyết: hộ tích lũy nhanh = chi tiêu chậm (chiều ngược), nhưng cũng nhiễu bởi lãi suất huy động; cần kiểm định. Dừng ở 2026-08. Vai trò dẫn là giả thuyết: xem bảng kiểm định. NHNN đổi phương pháp thống kê tiền gửi từ 10/2025; chuỗi này (WiData) cùng cơ sở, khác YoY tự tính từ mức tuyệt đối công khai.'},
        {'id': 'cpi_yoy', 'label': 'CPI (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident',
         'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'level', 'season': False,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'source_chart': {'el': 'chCpi', 'block': 'bl-11', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Lạm phát: CPI chung và nhóm tiêu dùng'},
         'transform_note': 'Chart gốc vẽ CPI chung % so cùng kỳ (36 tháng gần nhất); Chu kỳ dùng cùng chuỗi, không biến đổi.',
         'adapter': ind('cpi_yoy', False), 'source': 'Cục Thống kê (NSO) qua WiData', 'source_url': None,
         'note': 'Hai chiều đối nghịch: lạm phát nâng doanh thu danh nghĩa (+) nhưng làm giảm sức mua thực và nén biên (-); chiều doanh thu = +, lợi nhuận/biên = -. Chỉ là nền, không phải chỉ báo dẫn.'},
        {'id': 'intl_tourists', 'label': 'Khách quốc tế đến Việt Nam', 'unit': 'nghìn lượt/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 6, 'lag_range': [0, 3],
         'source_chart': {'el': 'chTourist', 'block': 'bl-33', 'tab': 'mt2', 'sub': 'rf-mt2-all', 'label': 'Khách quốc tế'},
         'transform_note': 'Chart gốc vẽ mức tháng (triệu lượt, 36 tháng gần nhất); Chu kỳ dùng YoY 3 tháng trên nghìn lượt (đã chuẩn hóa thang từ 2019-06).',
         'adapter': ind('intl_tourists', False), 'source': 'Cục Thống kê (NSO) qua WiData', 'source_url': None,
         'note': 'Chi tiêu mua sắm/trang sức của khách quốc tế (liên quan PNJ); thiếu tháng 3 hằng năm (nguồn chỉ có lũy kế quý) nên yoy 3 tháng bị trống quanh T3-T5.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Thu nhập, tín dụng và lạm phát', 'text': 'Tín dụng, tiết kiệm hộ gia đình và CPI quyết định sức mua; khách quốc tế bổ sung cầu mua sắm.',
         'indicators': ['credit_yoy', 'household_deposits_yoy', 'cpi_yoy', 'intl_tourists']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Doanh thu bán lẻ hàng hóa', 'text': 'Tổng mức bán lẻ hàng hóa (danh nghĩa và thực) đo cầu; doanh thu chuỗi niêm yết còn do mở cửa hàng và thị phần.',
         'indicators': ['retail_goods', 'retail_goods_real_yoy']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá và cơ cấu hàng bán', 'text': 'ASP và mix (điện thoại cao cấp, vàng, nhà thuốc) quyết định doanh thu/lượt mua; chưa có chuỗi ngành hàng đủ dài.',
         'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên gộp phụ thuộc giá nhập, khuyến mãi và mix; nhóm niêm yết giữ 17-18% 2024-2026. Chưa có chuỗi chi phí đầu vào riêng.',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'LNST nhạy với đòn bẩy chi phí cố định (thuê mặt bằng, nhân sự), cửa hàng mới và khoản một lần (dự phòng vàng miếng PNJ).',
         'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - bán lẻ hàng hóa, CPI, khách quốc tế (WiData); NHNN - tín dụng, tiền gửi dân cư (WiData)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/retail-financials.json',
    },
    'notes': [
        'Chế độ momentum đo động lượng cầu bán lẻ vĩ mô (NSO), không phải chu kỳ lợi nhuận doanh nghiệp: tăng trưởng LNST gộp của rổ có thể do một mã (xem npat_yoy_ex_top trong views.all.fin) và bằng chứng kiểm định giữa chỉ báo vĩ mô với doanh thu, LNST, biên gộp niêm yết chưa đạt mức supported.',
        'Chế độ momentum: không gán pha và không có sự kiện A/B; chỉ động lượng vận hành, chỉ báo và kiểm định.',
        'View gồm 5 mã bán lẻ/phân phối hàng hóa (MWG, FRT, DGW, PET, PNJ). MSN và KDC (nhà sản xuất hàng tiêu dùng; MSN gồm cả nguyên liệu công nghệ cao, thịt) không vào rổ và tổng hợp BCTC; không có nhóm con nào >= 3 mã.',
        'FRT là mã hỗn hợp (FPT Shop và Long Châu nhà thuốc): số hợp nhất, không tách được theo mảng.',
        'PNJ LNST âm 2026Q2 (-739 tỷ) và 2026Q3 (-257 tỷ) là khoản thật: trích lập dự phòng vàng miếng đã bán (kế hoạch 2026 LNST âm 6.271 tỷ, dự phòng hơn 7.071 tỷ theo bài báo 09/2026); giữ nguyên số, ảnh hưởng mạnh lên tổng LNST và tăng trưởng LNST nhóm.',
        'MWG chiếm tỷ trọng lớn trong doanh thu và LNST tổng hợp (npat_yoy_ex_top cho biết tăng trưởng khi bỏ mã đóng góp lớn nhất).',
        'Tăng trưởng doanh thu quý nhóm niêm yết chủ yếu do mở chuỗi và thị phần; kiểm tra sơ bộ cho thấy tương quan yếu với bán lẻ NSO (n nhỏ, nhiễu Covid).',
        'Chưa có: số cửa hàng, same-store sales, tín dụng tiêu dùng riêng, lãi suất cho vay tiêu dùng, niềm tin tiêu dùng, doanh thu theo ngành hàng; thu nhập bình quân lao động (quý, từ 2020) và lãi suất huy động 12 tháng, giá vàng nhẫn (từ 2024) quá ngắn nên chưa đưa vào chỉ báo.',
        'Cú sốc giá vàng và chính sách vàng 2026 được giữ nguyên số liệu thật; không loại ngoại lệ.',
        'Xử lý Tết: dùng yoy 3 tháng (không gộp tháng 1-2); Tết và Covid được gắn cờ, không xóa số.',
    ],
}
