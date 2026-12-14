"""Cấu hình Chu kỳ ngành Cao su. Builder: scripts/sector_cycle_build.py rubber. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu lốp xe toàn cầu (OE ~30-40%, thay thế ~60%; Trung Quốc là nhà nhập cao su thiên nhiên lớn nhất) -> tồn kho/nhập NR
-> giá NR (TSR20/RSS3/SVR10; giá thay thế BR/SR theo Brent) -> đơn giá xuất khẩu VN -> biên gộp mảng mủ (chi phí khai thác gần như cố định:
nhân công + khấu hao vườn cây nên đòn bẩy giá lớn) -> LNST. Cung phản ứng chậm (cây 5-7 năm mới cho mủ; ENSO tác động sản lượng 6-12 tháng).
Mảng lốp (DRC, CSM, SRC) là người MUA NR: biên bị ép khi giá NR/Brent tăng.

Quyết định phương pháp (xem data/raw/cycle/rubber/RESEARCH.md phần "Quyết định"):
- op nhóm mủ = giá TSR20 World Bank (USD/kg, 2015-nay, liên tục, công bố ~4 ngày): đây là chu kỳ GIÁ hàng hóa, không phải sản lượng.
- Lốp: không gán pha (bằng chứng yếu, NR là chi phí chứ không phải động lực doanh thu; chuỗi cầu lốp TQ chỉ từ 2022); vẫn hiện chỉ báo + BCTC + kiểm định.
- GVR hợp nhất PHR/DPR/TRC/HRC/BRR/RTB: builder tự loại công ty con khỏi tổng hợp BCTC (không cộng trùng); rổ giá vẫn gồm mọi mã.
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SER = 'data/raw/cycle/rubber/series/{}.json'
FIN_PATH = 'data/rubber-data.json'


def ser(sid):
    """Đọc chuỗi thô của scout (đã chuẩn {p, v, known}); hàm adapter không đối số."""
    def f():
        return [{'p': x['p'], 'v': x.get('v'), 'known': x.get('known')} for x in A.read_json(SER.format(sid))['rows']]
    return f


def fin_obj():
    return A.read_json(FIN_PATH)['fin']


CONFIG = {
    'key': 'rubber', 'page': 'Cao-su', 'label': 'Cao su', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Cao su thiên nhiên là hàng hóa chu kỳ: giá TSR20 đảo chiều rõ (suy giảm 2019, 2022-23; phục hồi 2024-26) và quyết định biên gộp mảng mủ vì chi phí khai thác gần như cố định.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'obj': fin_obj()},
    'market': {'path': 'data/raw/cycle/rubber/market.json'},
    'ops': {
        'tsr20': {
            'label': 'Giá cao su TSR20 (SGX/SICOM)', 'unit': 'USD/kg', 'scope': 'Giá cao su thiên nhiên chuẩn kỹ thuật, bình quân tháng',
            'adapter': ser('wb_tsr20'),
            'source': 'World Bank Commodity Price Data (Pink Sheet)',
            'note': 'Chu kỳ giá, không phải sản lượng. Cú sốc Covid 2020 và giá dầu 2026 giữ nguyên số thật.'},
        'cn_tire_export': {
            'label': 'Lượng lốp xuất khẩu của Trung Quốc', 'unit': 'vạn chiếc/tháng', 'scope': 'Cầu lốp thế giới (chỉ báo hỗ trợ lốp)',
            'adapter': ser('cn_tire_export_qty'),
            'source': 'Tổng cục Hải quan Trung Quốc (GACC), bảng 13',
            'note': 'Chỉ từ 2022-01; không dùng gán pha.'},
    },
    'views': {
        'all': {'label': 'Trồng & khai thác mủ', 'color': '#2a9fa3', 'groups': ['group', 'upstream'], 'op': 'tsr20'},
        'tire': {'label': 'Lốp xe', 'color': '#c98a00', 'groups': ['tire'], 'op': 'cn_tire_export', 'no_phase': True,
                 'reason': 'Lốp là người mua cao su: giá NR là chi phí, tương quan với biên yếu/trễ và chuỗi cầu lốp (xuất khẩu TQ) chỉ từ 2022 nên không gán pha; chỉ hiện chỉ báo, BCTC và kiểm định.'},
    },
    'view_order': ['all', 'tire'],
    'indicators': [
        {'id': 'tsr20', 'label': 'Giá cao su TSR20', 'unit': 'USD/kg', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'yoy3m',
         'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 4, 'lag_range': [0, 6], 'adapter': ser('wb_tsr20'),
         'source': 'World Bank Pink Sheet (SGX/SICOM)', 'source_url': 'https://www.worldbank.org/en/research/commodity-markets',
         'note': 'Giá bán mủ của GVR/PHR/DPR bám SGX/SVR10; là chuỗi điều khiển pha view Trồng & khai thác mủ.',
         'source_chart': {'el': 'cs-10-host', 'block': 'cs-10', 'tab': 'mt2', 'sub': 'price', 'label': 'TSR 20 và RSS 3 — bình quân tháng'}, 'transform_note': "Chart gốc cs-10 vẽ giá bình quân tháng USD/kg (cs-12 là cùng chuỗi so theo từng tháng của các năm); chu kỳ dùng YoY 3 tháng (yoy3m) của cùng chuỗi World Bank. Role 'leading' là giả thuyết: kiểm định cho lag tối ưu 0 với doanh thu/LNST, 2 tháng với biên gộp."},
        {'id': 'export_uv', 'label': 'Đơn giá xuất khẩu cao su VN (proxy ASP)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ser('vn_rubber_export_unit_value'),
         'formula': 'kim ngạch xuất khẩu cao su (triệu USD) / lượng xuất khẩu (nghìn tấn) x 1000; Hải quan VN, tháng sau cùng tháng báo cáo',
         'source': 'Cục Hải quan - thống kê xuất nhập khẩu hằng tháng', 'source_url': None,
         'note': 'Gồm mọi chủng loại cao su; tương quan với TSR20 yoy cao nhưng số tháng gần nhất là sơ bộ.',
         'source_chart': {'el': 'cs-21-host', 'block': 'cs-21', 'tab': 'mt2', 'sub': 'export', 'label': 'Đơn giá xuất khẩu cao su'}, 'transform_note': 'Chart gốc cs-21 vẽ trị giá ÷ lượng theo tháng (USD/tấn, đủ rổ); chu kỳ dùng YoY 3 tháng. Cùng nhân tố giá với tsr20, không phải bằng chứng độc lập.'},
        {'id': 'export_qty', 'label': 'Lượng cao su xuất khẩu của VN', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ser('vn_rubber_export_qty'),
         'source': 'Cục Hải quan - thống kê xuất nhập khẩu hằng tháng', 'source_url': None,
         'note': 'Khối lượng bán ra theo mùa cạo mủ; số tháng gần nhất là sơ bộ (known ước ngày 6, có thể có điều chỉnh nhỏ).',
         'source_chart': {'el': 'cs-20-host', 'block': 'cs-20', 'tab': 'mt2', 'sub': 'export', 'label': 'Lượng xuất khẩu cao su'}, 'transform_note': 'Chart gốc cs-20 vẽ lượng xuất khẩu theo tháng (nghìn tấn; cs-24/cs-25 là so cùng tháng và so cùng kỳ); chu kỳ dùng YoY 3 tháng có mùa vụ.'},
        {'id': 'oni', 'label': 'Chỉ số ENSO (ONI), 3 tháng trượt', 'unit': 'độ C', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'level',
         'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 38, 'lag_range': [3, 15], 'adapter': ser('oni'),
         'source': 'NOAA Climate Prediction Center', 'source_url': 'https://origin.cpc.ncep.noaa.gov/products/analysis_monitoring/ensostuff/ONI_v5.php',
         'note': 'p = tháng giữa của mùa 3 tháng, công bố ~2 tháng sau. Giả thuyết: El Niño làm giảm sản lượng sau 6-12 tháng nên đẩy giá lên; kiểm định quyết định, không mặc định dẫn dắt.',
         'transform_note': 'Không có chart gốc trong trang Cao su (dữ liệu ONI chỉ ở chuỗi chu kỳ data/raw/cycle/rubber/series/oni.json). Kiểm định: lag tối ưu chạm biên khoảng quét, chưa xác lập vai trò dẫn dắt.'},
        {'id': 'cn_import', 'label': 'Nhập khẩu cao su thiên nhiên + tổng hợp của Trung Quốc', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 18, 'lag_range': [0, 3],
         'adapter': ser('cn_nr_sr_import_qty'),
         'source': 'Tổng cục Hải quan Trung Quốc (GACC), bảng 14', 'source_url': None,
         'note': 'Cầu lớn nhất thế giới; chỉ từ 2022-01 và làm tròn 10 nghìn tấn nên yoy nhiễu, thường không đủ quý để kết luận.',
         'source_chart': {'el': 'cs-33-host', 'block': 'cs-33', 'tab': 'mt2', 'sub': 'demand', 'label': 'Trung Quốc nhập khẩu cao su tự nhiên & tổng hợp'}, 'transform_note': 'Chart gốc cs-33 vẽ lượng nhập khẩu NR + SR của Trung Quốc theo tháng (GACC, từ 2022); chu kỳ dùng YoY 3 tháng. Khác phạm vi chart cs-34 (Comtrade HS 4001, dừng 12/2024).'},
        {'id': 'tsr20_cost', 'label': 'Giá TSR20 (chi phí đầu vào của lốp)', 'unit': 'USD/kg', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['tire'],
         'status': 'actual', 'known_lag_days': 4, 'lag_range': [0, 6], 'adapter': ser('wb_tsr20'),
         'source': 'World Bank Pink Sheet (SGX/SICOM)', 'source_url': 'https://www.worldbank.org/en/research/commodity-markets',
         'note': 'Cùng chuỗi TSR20 nhưng chiều ngược: NR tăng ép biên lốp, doanh thu lốp tăng theo giá bán (trễ).',
         'source_chart': {'el': 'cs-10-host', 'block': 'cs-10', 'tab': 'mt2', 'sub': 'price', 'label': 'TSR 20 và RSS 3 — bình quân tháng'}, 'transform_note': 'Cùng chuỗi TSR20 với chỉ báo tsr20 (chiều ngược cho lốp), không phải chỉ báo độc lập; chart gốc cs-10, chu kỳ dùng YoY 3 tháng.'},
        {'id': 'brent', 'label': 'Giá dầu Brent (chi phí cao su tổng hợp/chất độn)', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['tire'],
         'status': 'actual', 'known_lag_days': 4, 'lag_range': [0, 6], 'adapter': ser('brent_wb'),
         'source': 'World Bank Pink Sheet', 'source_url': 'https://www.worldbank.org/en/research/commodity-markets',
         'note': 'Chi phí BR/SR và carbon black của lốp; cú sốc giá dầu 2026 giữ nguyên số thật.',
         'source_chart': {'el': 'cs-19-host', 'block': 'cs-19', 'tab': 'mt2', 'sub': 'price', 'label': 'Dầu Brent'}, 'transform_note': 'Chart gốc cs-19 vẽ Brent theo ngày (EIA, BZ=F); chu kỳ dùng Brent World Bank bình quân tháng, YoY 3 tháng: khác nguồn và tần suất, số cùng cỡ.'},
        {'id': 'cn_tire_export', 'label': 'Lượng lốp xuất khẩu của Trung Quốc', 'unit': 'vạn chiếc/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['tire'], 'status': 'partial', 'known_lag_days': 18, 'lag_range': [0, 3],
         'adapter': ser('cn_tire_export_qty'),
         'source': 'Tổng cục Hải quan Trung Quốc (GACC), bảng 13', 'source_url': None,
         'note': 'Cầu lốp thế giới và áp lực cạnh tranh giá; chỉ từ 2022-01.',
         'source_chart': {'el': 'cs-31-host', 'block': 'cs-31', 'tab': 'mt2', 'sub': 'demand', 'label': 'Xuất khẩu lốp mới Trung Quốc'}, 'transform_note': 'Chart gốc cs-31 vẽ lượng lốp xuất khẩu Trung Quốc theo tháng (GACC, từ 2022); chu kỳ dùng YoY 3 tháng có mùa vụ.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Cầu lốp, thời tiết và nhập khẩu Trung Quốc',
         'text': 'Cầu lốp xe (OE + thay thế) và nhập khẩu của Trung Quốc quyết định cầu mủ; ENSO tác động nguồn cung sau 6-12 tháng.',
         'indicators': ['cn_import', 'oni', 'cn_tire_export']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá cao su TSR20 và đơn giá xuất khẩu',
         'text': 'Giá TSR20 (SGX) quyết định giá bán mủ; đơn giá xuất khẩu VN bám sát giá thế giới.', 'indicators': ['tsr20', 'export_uv']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng xuất khẩu',
         'text': 'Công ty VN là price-taker; khối lượng theo mùa cạo mủ và hầu như không phản ứng với giá trong ngắn hạn.', 'indicators': ['export_qty']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí đầu vào của lốp',
         'text': 'Lốp mua cao su thiên nhiên, BR/SR (theo dầu) và carbon black: giá tăng ép biên, giá bán lốp điều chỉnh trễ 1-2 quý.',
         'indicators': ['tsr20_cost', 'brent']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp',
         'text': 'Mảng mủ có chi phí gần cố định nên biên gộp rất nhạy giá; mảng lốp ngược chiều với giá NR.', 'indicators': ['tsr20', 'tsr20_cost']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST',
         'text': 'LNST nhóm mủ lẫn khu công nghiệp, đền bù đất và thanh lý vườn cây (GVR, PHR, DPR, TRC): đọc cùng biên gộp, không chỉ LNST.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'World Bank Pink Sheet (TSR20, Brent); Cục Hải quan VN (xuất khẩu cao su); GACC (nhập khẩu NR/xuất khẩu lốp TQ); NOAA CPC (ONI)',
        'prices': 'VNDirect finfo (giá cổ phiếu, hiển thị là WiData)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/rubber-data.json mục fin',
    },
    'notes': [
        'GVR hợp nhất PHR 66,6%, DPR 55,2%, TRC 60,0%, HRC 55,1%, BRR 97,5%, RTB 98,5%: tổng hợp BCTC view Trồng & khai thác mủ chỉ gồm GVR + DRI, TNC, DRG (công ty con bị loại, không cộng trùng); rổ giá gồm mọi mã (cổ phiếu niêm yết riêng).',
        'GVR/PHR/DPR/TRC có mảng khu công nghiệp và đền bù đất: LNST bị nhiễu thu thất thường, xác nhận lợi nhuận B nên đọc cùng biên gộp.',
        'Chưa đưa vào: tồn kho SHFE, giá SHFE RU/BR, SVR10 ARBC (chỉ từ 2023, dưới 16 quý), doanh số xe thương mại TQ (22 tháng), số liệu tháng của riêng DPR.',
    ],
    'meta_notes': [
        'op nhóm mủ = TSR20 yoy 3 tháng: pha là chu kỳ GIÁ hàng hóa, không phải sản lượng; công ty VN là price-taker.',
        'ONI là giả thuyết dẫn dắt (6-12 tháng qua thắt cung); nhãn role chỉ là giả thuyết kinh tế, kiểm định lag quyết định.',
        'Số xuất khẩu tháng gần nhất là sơ bộ (Hải quan công bố ngày 4-6), chưa lưu bản chính thức nên có look-ahead nhỏ do điều chỉnh.',
        'Pha chỉ dựa giá TSR20: lượng xuất khẩu (export_qty) và trị giá có thể phân kỳ với giá, đọc cùng chỉ báo export_qty.',
        'Số Trung Quốc (GACC) làm tròn; NBS gộp T1-T2 nên chuỗi sản lượng lốp NBS không dùng.',
    ],
}
