"""Cấu hình Chu kỳ ngành Cảng biển. Builder: scripts/sector_cycle_build.py port. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thương mại/FDI/sản xuất xuất khẩu -> khối lượng hàng qua cảng (volume) -> doanh thu bốc xếp (giá phí VPA ít co giãn,
công suất mới Lạch Huyện/Cái Mép) -> biên gộp (khấu hao cố định lớn, đòn bẩy hoạt động cao) -> LNST (cộng lãi liên doanh) -> cổ phiếu.
Pha điều khiển bởi tổng kim ngạch XNK Hải quan (từ 2019-01; kiểm định r ~0,8 với doanh thu cảng); khối lượng vận chuyển NSO và PortWatch là chỉ báo đối chiếu.
Chuỗi cước container (WCI/FBX) chỉ có vài tháng nên không đưa vào chỉ báo; PPI dịch vụ theo quý, BDI thưa: ghi ở notes.
Số liệu thô: data/raw/cycle/port/series/*.json (scout 10/12/2026, gốc từ data/port-public-data.json và data/port-financials.json).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/port/series'


def series(name):
    """Đọc series/<name>.json của scout -> chuỗi tháng [{p, v, known}] (giữ nguyên số gốc, không nội suy)."""
    d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
    return [{'p': r['p'], 'v': r.get('v'), 'known': r.get('known')} for r in d['rows']]


CONFIG = {
    'key': 'port', 'page': 'Cang-bien', 'label': 'Cảng biển', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': ('Sản lượng hàng qua cảng tăng cấu trúc theo thương mại/FDI nhưng tốc độ tăng 3 tháng so cùng kỳ dao động rõ '
                    '(Covid 2020, đà 2021-2022, suy yếu 2023, phục hồi 2024-2025), nên gán 4 pha theo tốc độ tăng. '
                    'Biên độ thấp: pha Suy giảm (tăng trưởng âm) hiếm. Backtest/research quyết định có đủ đợt trạng thái hay không.'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/port-financials.json'},
    'market': {'path': 'data/raw/cycle/port/market.json'},
    'ops': {
        'customs_trade': {
            'label': 'Tổng kim ngạch xuất nhập khẩu hàng hóa', 'unit': 'triệu USD/tháng',
            'scope': 'Thương mại hàng hóa toàn quốc (cầu hàng qua cảng)',
            'adapter': lambda: series('customs_trade_total'),
            'source': 'Cục Hải quan / NSO - thống kê xuất nhập khẩu hằng tháng',
            'note': ('Chưa có sản lượng container (TEU) theo cảng/VPA chính thức dài hạn. Chọn kim ngạch XNK làm chuỗi điều khiển pha vì tương quan với doanh thu '
                     '7 mã cảng cao (r ~0,8, supported) trong khi khối lượng vận chuyển ngoài nước NSO gần như không tương quan (r ~0,1). '
                     'Kim ngạch tính USD nên gộp giá; chuỗi từ 2019-01 nên pha bắt đầu từ 2020.')},
        'overseas_freight': {
            'label': 'Khối lượng vận chuyển hàng hóa ngoài nước', 'unit': 'nghìn tấn/tháng',
            'scope': 'Vận chuyển hàng hóa ngoài nước, toàn quốc (tên chuỗi NSO; chủ yếu đường biển, chưa tách phương thức)',
            'adapter': lambda: series('nso_overseas_freight'),
            'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'Khối lượng vận chuyển hàng hóa ngoài nước (tấn, tên chuỗi NSO; chủ yếu đội tàu VN), không phải thông lượng cảng; chỉ dùng làm chỉ báo, không gán pha.'},
    },
    'views': {
        'all': {'label': 'Cảng biển niêm yết', 'color': '#2938A8',
                'tickers': ['GMD', 'PHP', 'SGP', 'VSC', 'CDN', 'DVP', 'PDN'], 'op': 'customs_trade'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'customs_trade', 'label': 'Tổng kim ngạch xuất nhập khẩu hàng hóa', 'unit': 'triệu USD/tháng', 'freq': 'M',
         'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual',
         'known_lag_days': 7, 'lag_range': [0, 6], 'adapter': lambda: series('customs_trade_total'),
         'formula': 'xuất khẩu + nhập khẩu cùng tháng (chỉ tháng có cả hai vế)',
         'source': 'Cục Hải quan / NSO', 'source_url': None,
         'note': 'Cầu hàng hóa qua cảng; kim ngạch tính USD nên gộp cả giá. Kiểm định lag 0 tháng với doanh thu cảng nên gán đồng pha, không dẫn dắt.',
         'source_chart': {'el': 'chTrade', 'block': 'cg-10', 'tab': 'mt2', 'sub': 'of-mt2-volume', 'label': 'Xuất nhập khẩu hàng hóa theo tháng'},
         'transform_note': 'Chart gốc vẽ xuất khẩu và nhập khẩu rời (tỷ USD/tháng, 36 tháng); chu kỳ dùng tổng X+N cùng tháng (chỉ tháng đủ hai vế) rồi so cùng kỳ 3 tháng (yoy3m).'},
        {'id': 'customs_exports', 'label': 'Kim ngạch xuất khẩu hàng hóa', 'unit': 'triệu USD/tháng', 'freq': 'M',
         'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual',
         'known_lag_days': 7, 'lag_range': [0, 6], 'adapter': lambda: series('customs_exports'),
         'source': 'Cục Hải quan / NSO', 'source_url': None,
         'note': 'Xuất khẩu là hàng container chủ lực qua cảng cửa ngõ; kiểm định cho lag 1 tháng với doanh thu cảng (đồng pha, không dẫn dắt sớm).',
         'source_chart': {'el': 'chTrade', 'block': 'cg-10', 'tab': 'mt2', 'sub': 'of-mt2-volume', 'label': 'Xuất nhập khẩu hàng hóa theo tháng (chuỗi Xuất khẩu)'},
         'transform_note': 'Chart gốc vẽ chuỗi Xuất khẩu (tỷ USD/tháng) cùng chuỗi Nhập khẩu; chu kỳ chỉ dùng xuất khẩu, so cùng kỳ 3 tháng (yoy3m).'},
        {'id': 'overseas_freight', 'label': 'Hàng vận chuyển ngoài nước (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M',
         'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual',
         'known_lag_days': 36, 'lag_range': [0, 3], 'adapter': lambda: series('nso_overseas_freight'),
         'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Khối lượng vận chuyển hàng hóa ngoài nước (chủ yếu đội tàu VN); kiểm định cho thấy gần như không tương quan với doanh thu cảng nên không dùng gán pha.',
         'source_chart': {'el': 'chSea', 'block': 'cg-14', 'tab': 'mt2', 'sub': 'of-mt2-freight', 'label': 'Vận chuyển đường biển và ngoài nước (đường tím)'},
         'transform_note': 'Chart gốc vẽ khối lượng (triệu tấn/tháng) ở dạng mức, đường tím; chu kỳ dùng so cùng kỳ 3 tháng (yoy3m). Tên chuỗi NSO là "Vận chuyển hàng hóa ngoài nước", chưa tách phương thức.'},
        {'id': 'sea_freight', 'label': 'Hàng vận chuyển đường biển (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M',
         'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual',
         'known_lag_days': 36, 'lag_range': [0, 3], 'adapter': lambda: series('nso_sea_freight'),
         'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Gồm cả tuyến nội địa và ngoài nước (phần lớn hàng rời); dùng đối chiếu chuỗi ngoài nước.',
         'source_chart': {'el': 'chSea', 'block': 'cg-14', 'tab': 'mt2', 'sub': 'of-mt2-freight', 'label': 'Vận chuyển đường biển và ngoài nước (cột)'},
         'transform_note': 'Chart gốc vẽ khối lượng (triệu tấn/tháng) ở dạng mức, cột xanh; chu kỳ dùng so cùng kỳ 3 tháng (yoy3m). Đội tàu Việt Nam, không phải thông lượng cảng.'},
        {'id': 'pw_container_total', 'label': 'Hàng container qua cảng VN (ước tính AIS)', 'unit': 'triệu tấn/tháng', 'freq': 'M',
         'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'proxy',
         'known_lag_days': 10, 'lag_range': [0, 3], 'adapter': lambda: series('portwatch_vn_container_total'),
         'formula': 'tấn container xuất + tấn container nhập qua các cảng VN theo ước tính AIS của IMF PortWatch',
         'source': 'IMF PortWatch (ước tính AIS) qua WiData', 'source_url': None,
         'note': 'Ước tính từ tín hiệu tàu, không phải số liệu cảng; chuỗi quốc gia đến 2026-10. Độ phủ không đầy đủ so với TEU cả nước, chỉ dùng đối chiếu.',
         'source_chart': {'el': 'chPwMonthly', 'block': 'cg-23', 'tab': 'mt2', 'sub': 'of-mt2-volume', 'label': 'Hàng container xuất, nhập qua cảng (PortWatch)'},
         'transform_note': 'Chart gốc vẽ xuất và nhập container rời (triệu tấn/tháng); chu kỳ dùng tổng xuất + nhập rồi so cùng kỳ 3 tháng (yoy3m).'},
    ],
    'drivers': [
        {'id': 'd_trade', 'stage': 'economic', 'label': 'Thương mại và FDI xuất khẩu',
         'text': 'Kim ngạch xuất nhập khẩu và đơn hàng sản xuất xuất khẩu quyết định lượng hàng cần bốc xếp.',
         'indicators': ['customs_trade', 'customs_exports']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Khối lượng qua cảng',
         'text': 'Chỉ báo đối chiếu khối lượng: đội tàu Việt Nam (NSO) và container qua cảng ước tính AIS (PortWatch, phủ một phần). Chưa chỉ báo nào xác nhận sản lượng TEU; TEU theo tháng của VPA chưa có chuỗi.',
         'indicators': ['overseas_freight', 'sea_freight', 'pw_container_total']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá dịch vụ bốc xếp',
         'text': 'Khung giá VPA điều chỉnh theo nấc, ít co giãn; chưa có chuỗi giá dài hạn trong bộ chỉ báo (PPI dịch vụ chỉ theo quý).',
         'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp và đòn bẩy hoạt động',
         'text': 'Khấu hao cố định lớn: sản lượng tăng làm lợi nhuận tăng nhanh hơn doanh thu; công suất mới kéo biên giảm giai đoạn đầu.',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST',
         'text': 'Doanh thu theo sản lượng và giá phí; LNST còn chịu lãi liên doanh, lãi vay vốn hóa và khoản một lần.',
         'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - khối lượng vận chuyển hàng hóa; Cục Hải quan - kim ngạch xuất nhập khẩu',
        'proxy': 'IMF PortWatch (ước tính AIS) qua WiData - hàng container qua cảng VN',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/port-financials.json',
    },
    'meta_notes': [
        'Phương pháp: op = tổng kim ngạch XNK (yoy3m, lag 1, xác nhận 3 kỳ); chỉ báo kiểm định lag 0-6 tháng trên doanh thu/LNST/biên gộp quý.',
        'Nhãn vai trò (leading/coincident) là giả thuyết kinh tế: kiểm định cho thấy kim ngạch XNK đồng pha (lag 0-1 tháng) với doanh thu cảng, không dẫn dắt sớm.',
        'Pha đo gia tốc của kim ngạch XNK tính USD (gộp giá hàng), không đo sản lượng TEU: chưa có chuỗi TEU theo tháng để xác nhận. Regime "down" nghĩa là tăng trưởng chậm lại so với kỳ trước, không phải tăng trưởng âm.',
        'Chuỗi tổng XNK thiếu nhập khẩu 01/2025 trong data/port-public-data.json nên tăng trưởng 3 tháng null cho 2025-01..04 và 2026-01..04 (không nội suy); pha các tháng này là "Chưa rõ".',
        'Chỉ doanh thu có bằng chứng (supported); LNST và biên gộp yếu do liên doanh, logistics, khấu hao công suất mới.',
    ],
    'notes': [
        'Mẫu 7 mã cảng không đồng nhất: GMD/VSC có logistics, SGP/GMD có liên doanh nên LNST không thuần cảng; công suất mới (Lạch Huyện 2020, Gemalink 2022) làm lệch kiểm định, ưu tiên doanh thu.',
        'Không dùng: cước container WCI/FBX (chỉ có 2026-08..12), BDI (mẫu thưa), bảng Cảng vụ (chưa xác minh, đơn vị chưa rõ, HCM đứt gãy 08/2025), PPI dịch vụ bốc xếp (theo quý).',
        'Covid 2020 và Tết giữ nguyên số thật; mùa vụ xử lý bằng so cùng kỳ 3 tháng, không xóa/nội suy.',
    ],
}
