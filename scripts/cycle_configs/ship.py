"""Cấu hình Chu kỳ ngành Vận tải biển. Builder: scripts/sector_cycle_build.py ship. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thương mại/nhu cầu hàng hóa và ton-mile (hành trình dài hơn: Hormuz, Mũi Hảo Vọng, Suez) -> cước spot (BDTI/BCTI tàu dầu,
BDI/BSI hàng rời) và giá thuê định hạn -> doanh thu và biên gộp (cước trừ nhiên liệu, khấu hao, lãi vay; hợp đồng định hạn làm lợi nhuận trễ
cước 0-1 quý) -> LNST. Cung (đội tàu, orderbook, phá dỡ) quyết định độ nhạy của cước với cầu; chuỗi cung chỉ có 2 điểm nên không đưa vào kiểm định.
Dữ liệu thô: data/raw/cycle/ship/series/*.json (thu bởi data/raw/cycle/ship/collect_ship_series.py).
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SER = 'data/raw/cycle/ship/series/{}.json'

HORMUZ = ('Cú sốc Hormuz từ 03/2026: trọng tải tàu dầu qua eo biển sụp từ khoảng 46-57 triệu DWT/tháng xuống dưới 1 triệu DWT; cước tàu dầu tăng vọt '
          'vì hành trình dài hơn và nguồn cung hẹp. Đây là cú sốc cung hành trình, không phải chu kỳ thông thường; giữ nguyên số thật, không loại')
REG_MONTHS = [f'2026-{m:02d}' for m in range(3, 13)]


def _flag(rows, flags):
    out = []
    for x in rows:
        y = dict(x)
        if flags.get(x['p']):
            y['flag'] = flags[x['p']]
        out.append(y)
    return out


def _daily(sid):
    return {x['p']: x['v'] for x in A.records(SER.format(sid), 'rows') if x.get('v') is not None}


def _dmonth(sid):
    """Chỉ số cước ngày (Baltic) -> trung bình tháng; tháng đang chạy dở (< ngày 25) bị loại."""
    return A.monthly_from_daily(_daily(sid), agg='mean', min_days=10)


def _mser(sid, flags=None):
    """Chuỗi tháng do scout thu (đã có p, v, known)."""
    rows = [{'p': x['p'], 'v': x.get('v'), 'known': x.get('known')} for x in A.records(SER.format(sid), 'rows')]
    return _flag(rows, flags or {})


HZ = {p: HORMUZ for p in REG_MONTHS}


def op_tanker():
    return _flag(A.combine({'t': _dmonth('bdti'), 'c': _dmonth('bcti')}, lambda t, c: t + c), HZ)


def op_bdi():
    return _dmonth('bdi')


def ind_bdti():
    return _flag(_dmonth('bdti'), HZ)


def ind_bcti():
    return _flag(_dmonth('bcti'), HZ)


CONFIG = {
    'key': 'ship', 'page': 'Van-tai-bien', 'label': 'Vận tải biển', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Vận tải biển là ngành chu kỳ cước hàng hóa: BDI, BDTI, BCTI biến động mạnh và hồi về trung bình theo cung - cầu tàu; '
                   'lợi nhuận PVT, VOS, HAH đổi dấu theo cước nên gán 4 pha theo động lực cước. Cú sốc Hormuz 2026 được gắn cờ regime, không loại.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'path': 'data/ship-financials.json'},
    'market': {'path': 'data/raw/cycle/ship/market.json'},
    'ops': {
        'tanker_rates': {
            'label': 'Cước tàu dầu (BDTI + BCTI)', 'unit': 'điểm (tổng hai chỉ số)', 'scope': 'Tàu dầu thô và sản phẩm (spot)', 'adapter': op_tanker,
            'source': 'Baltic Exchange qua East Money (BDTI: tàu dầu thô; BCTI: tàu dầu sản phẩm), trung bình ngày -> tháng',
            'note': 'Tổng hai chỉ số cước spot tàu dầu, đo bằng tăng trưởng 3 tháng so cùng kỳ. Từ 03/2026 chuỗi bị cú sốc Hormuz chi phối (gắn cờ, giữ số thật); '
                    'pha giai đoạn này phản ánh cú sốc cung hành trình hơn là chu kỳ thông thường. PVT, VTO, VIP, GSP có nhiều hợp đồng định hạn nên lợi nhuận trễ và mượt hơn cước spot.',
            'phase_note': 'Chỉ báo điều khiển pha view Tàu dầu; công thức: BDTI + BCTI (trung bình tháng).'},
        'bdi': {
            'label': 'Chỉ số cước hàng rời Baltic (BDI)', 'unit': 'điểm', 'scope': 'Hàng rời khô toàn cầu (Capesize, Panamax, Supramax)', 'adapter': op_bdi,
            'source': 'Baltic Exchange qua East Money, trung bình ngày -> tháng',
            'note': 'Đại diện cước hàng rời cho VOS, VNA và là nhịp thương mại hàng hóa chung cho Toàn ngành (tàu dầu, container có chỉ báo riêng). '
                    'Nhóm hàng rời (VOS, VNA) và container (HAH) dưới 3 mã nên không có view/backtest riêng. Ngày lễ Baltic lặp lại số cũ, chấp nhận trong trung bình tháng.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['tanker', 'bulk', 'container'], 'op': 'bdi'},
        'tanker': {'label': 'Tàu dầu', 'color': '#59C5C8', 'groups': ['tanker'], 'op': 'tanker_rates'},
    },
    'view_order': ['all', 'tanker'],
    'indicators': [
        {'id': 'bdti', 'label': 'Cước tàu dầu thô (BDTI)', 'unit': 'điểm', 'freq': 'M', 'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['tanker'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 4], 'adapter': ind_bdti,
         'source': 'Baltic Exchange qua East Money (trung bình ngày -> tháng)', 'source_url': None,
         'note': 'Cước spot tàu dầu thô, đồng thời với doanh thu spot; nhãn vai trò chỉ là giả thuyết, lag do kiểm định quyết định. Từ 03/2026 chịu cú sốc Hormuz (gắn cờ).'},
        {'id': 'bcti', 'label': 'Cước tàu dầu sản phẩm (BCTI)', 'unit': 'điểm', 'freq': 'M', 'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['tanker'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 4], 'adapter': ind_bcti,
         'source': 'Baltic Exchange qua East Money (trung bình ngày -> tháng)', 'source_url': None,
         'note': 'Cước spot tàu dầu sản phẩm (tham chiếu VTO, VIP, PVT); hợp đồng định hạn làm lợi nhuận trễ 0-1 quý.'},
        {'id': 'bdi', 'label': 'Chỉ số cước hàng rời (BDI)', 'unit': 'điểm', 'freq': 'M', 'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 4], 'adapter': op_bdi,
         'source': 'Baltic Exchange qua East Money (trung bình ngày -> tháng)', 'source_url': None,
         'note': 'Cước hàng rời; chỉ VOS, VNA liên quan trực tiếp nên tổng hợp Toàn ngành nhiễu hơn.'},
        {'id': 'bsi', 'label': 'Cước hàng rời Supramax (BSI)', 'unit': 'điểm', 'freq': 'M', 'role': 'coincident', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['all'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 4], 'adapter': lambda: _dmonth('bsi'),
         'source': 'Baltic Exchange qua East Money (trung bình ngày -> tháng)', 'source_url': None,
         'note': 'Cỡ tàu Supramax sát đội tàu VOS, VNA hơn BDI (BDI thiên về Capesize).'},
        {'id': 'pw_hormuz_tanker', 'label': 'Trọng tải tàu dầu qua eo Hormuz', 'unit': 'DWT/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1, 'transform': 'yoy3m',
         'season': False, 'views': ['tanker'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': lambda: _mser('pw_hormuz_tanker_dwt', HZ), 'source': 'IMF PortWatch (dữ liệu AIS)', 'source_url': None,
         'note': 'Đo cú sốc Hormuz: sụp dưới 1 triệu DWT từ 03/2026. Hướng tác động lên cước ngược lại với lưu lượng (mất lưu lượng làm cước tăng), '
                 'nên kiểm định hướng kỳ vọng dương chỉ mang tính giả thuyết; chuỗi bị hiệu chỉnh hồi tố.'},
        {'id': 'vn_overseas_freight', 'label': 'Khối lượng hàng vận chuyển đường biển ngoài nước (VN)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: _mser('vn_overseas_freight'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Khối lượng vận chuyển hàng hóa đường biển ngoài nước của Việt Nam (từ 2018-05); cầu nội địa của đội tàu.'},
        {'id': 'vn_imports', 'label': 'Kim ngạch nhập khẩu Việt Nam', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'yoy3m',
         'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 10, 'lag_range': [0, 3],
         'adapter': lambda: _mser('vn_imports'), 'source': 'Cục Hải quan / NSO', 'source_url': None,
         'note': 'Nhu cầu thương mại hàng hóa (nguyên liệu, hàng rời, container); kim ngạch theo USD gộp giá và lượng.'},
        {'id': 'gscpi', 'label': 'Chỉ số áp lực chuỗi cung ứng toàn cầu (GSCPI)', 'unit': 'độ lệch chuẩn', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'level',
         'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 5, 'lag_range': [0, 3],
         'adapter': lambda: _mser('gscpi'), 'source': 'Ngân hàng Dự trữ Liên bang New York', 'source_url': None,
         'note': 'Áp lực chuỗi cung ứng (tắc nghẽn làm tăng cước container, HAH); chỉ số mức, đã chuẩn hóa nên dùng mức thay vì tăng trưởng.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Thương mại và ton-mile', 'text': 'Nhu cầu hàng hóa, đường đi dài hơn (Hormuz, Mũi Hảo Vọng) và áp lực chuỗi cung ứng quyết định cầu tàu.',
         'indicators': ['vn_imports', 'gscpi', 'pw_hormuz_tanker']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Khối lượng hàng vận chuyển', 'text': 'Khối lượng hàng đường biển ngoài nước của Việt Nam là cầu trực tiếp của đội tàu nội địa.',
         'indicators': ['vn_overseas_freight']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Cước spot và định hạn', 'text': 'Cước spot (BDTI, BCTI, BDI, BSI) đổi nhanh; hợp đồng định hạn làm doanh thu trễ 0-1 quý.',
         'indicators': ['bdti', 'bcti', 'bdi', 'bsi']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Nhiên liệu, khấu hao, lãi vay', 'text': 'Chi phí nhiên liệu thường chuyển sang chủ hàng trong hợp đồng định hạn; khấu hao và lãi vay cố định theo đội tàu. Chưa có chuỗi chi phí công khai đủ dài.',
         'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Cước trừ chi phí cố định: cước tăng khuếch đại biên gộp vì chi phí tàu gần như cố định.',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu theo cước x số ngày tàu; LNST nhạy với cước, lãi vay và lãi bán tàu bất thường.',
         'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 4], 'seed': 7},
    'sources': {
        'operating': 'Baltic Exchange (qua East Money) - BDI, BSI, BDTI, BCTI; IMF PortWatch; Cục Thống kê (NSO); Cục Hải quan; NY Fed GSCPI',
        'prices': 'Giá cổ phiếu và VN-Index (VNDirect finfo)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/ship-financials.json (từ 2018Q1)',
    },
    'meta_notes': [
        'Cú sốc Hormuz từ 03/2026 làm cước tàu dầu và lưu lượng PortWatch bất thường; chuỗi giữ số thật, gắn cờ regime, pha giai đoạn này không nên đọc như chu kỳ thông thường.',
        'Ngày công bố BCTC quý chỉ là ước lượng (cuối quý + 30 ngày) khi chưa có ngày công bố thực; kiểm định và A/B dùng ước lượng này.',
        'Nhóm hàng rời (VOS, VNA) và container (HAH) dưới 3 mã nên không có view hay backtest riêng; chỉ tham gia view Toàn ngành.',
    ],
    'notes': [
        'PVP là công ty con hợp nhất của PVT nên bị loại khỏi tổng hợp BCTC để không tính trùng (vẫn hiển thị giá).',
        'PVT là mã hỗn hợp (tàu dầu thô, sản phẩm, LPG, FSO/FPSO, hàng rời) nên cước spot BDTI/BCTI chỉ giải thích một phần lợi nhuận.',
        'Chưa có SCFI/CCFI cho container, chuỗi giá thuê định hạn Fearnleys chỉ từ 2024, orderbook chỉ 2 điểm: không đưa vào kiểm định.',
    ],
}
