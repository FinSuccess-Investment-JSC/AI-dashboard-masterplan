"""Cấu hình Chu kỳ ngành Thủy sản (Cá tra + Tôm). Builder: scripts/sector_cycle_build.py seafood. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu nhập khẩu (Mỹ, Trung Quốc, EU) + thuế chống bán phá giá -> kim ngạch/sản lượng xuất khẩu; cung nuôi (thả giống trước
6-8 tháng) -> giá nguyên liệu -> doanh thu và biên gộp (DN khép kín hưởng giá cao, DN mua ngoài chịu) -> LNST.
Hai view:
 - `pang` (VHC, ANV, IDI): chu kỳ giá cá tra nguyên liệu rõ (2016-2026) -> pha điều khiển bởi giá cá tra thịt trắng Đồng Tháp (YoY 3 tháng).
 - `shrimp` (FMC, CMX, MPC): không có chu kỳ giá nội địa riêng, lịch sử tôm chỉ từ 2022/2023 -> pha điều khiển bởi kim ngạch xuất khẩu
   thủy sản cả nước (proxy, 2019+), ghi rõ hạn chế; kiểm định/backtest dự kiến ở mức "chưa đủ bằng chứng".
Dữ liệu thô: data/raw/cycle/seafood/series/*.json (scout thu 10/12/2026); BCTC: data/seafood-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/seafood/series'
TICKERS = ['VHC', 'ANV', 'IDI', 'FMC', 'CMX', 'MPC']


def series(sid: str) -> list:
    """Chuỗi tháng gốc của scout: [{p, v, known}] (giữ nguyên số thật, tháng thiếu không có dòng)."""
    d = json.loads((SERIES / f'{sid}.json').read_text(encoding='utf-8'))
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in d['rows']]


def meta(sid: str, key: str):
    return json.loads((SERIES / f'{sid}.json').read_text(encoding='utf-8')).get(key)


def _ind(sid, label=None, role=None, direction=None, transform=None, views=None, lag_range=None, season=False, note=None, **kw):
    m = json.loads((SERIES / f'{sid}.json').read_text(encoding='utf-8'))
    return {'id': sid, 'label': label or m['label'], 'unit': m['unit'], 'freq': 'M', 'role': role or m['role'],
            'direction': m['direction'] if direction is None else direction, 'transform': transform or m.get('transform_hint', 'yoy3m'),
            'season': season, 'views': views or m['views'], 'status': m['status'], 'known_lag_days': m.get('publication_lag_days'),
            'lag_range': lag_range, 'adapter': (lambda s=sid: series(s)), 'source': m['source'], 'source_url': None,
            'note': note or m.get('note'), **kw}


FEED = {'revenue_yoy': -1, 'npat_yoy': -1, 'gm_chg': -1}

CONFIG = {
    'key': 'seafood', 'page': 'Ca-tra và Tom', 'label': 'Thủy sản (Cá tra + Tôm)', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Cá tra có chu kỳ giá nguyên liệu rõ (2016: 20,6; 2018: 31,0; 2020: 18,6; 2022: 29,0; 2025-26: ~31 nghìn đ/kg) do thả nuôi trễ 6-8 tháng -> '
                   'dùng 4 pha. Tôm chịu cung Ecuador/Ấn Độ và thuế Mỹ, chỉ có lịch sử giá nội địa từ 2022 -> view tôm cũng chạy theo kim ngạch '
                   'xuất khẩu thủy sản cả nước (proxy 2019+) nhưng thận trọng: kiểm định/backtest nhiều khả năng chưa đủ bằng chứng.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/seafood-financials.json'},
    'market': {'path': 'data/raw/cycle/seafood/market.json'},
    'tickers': TICKERS,
    'ops': {
        'pang_raw_price': {
            'label': 'Giá cá tra thịt trắng nguyên liệu (Đồng Tháp)', 'unit': 'nghìn VND/kg', 'scope': 'Cá tra thương phẩm ĐBSCL',
            'adapter': lambda: series('pang_raw_price'), 'source': 'VASEP (giá nguyên liệu thủy sản Đồng Tháp) qua WiData 74384',
            'note': 'Quan sát cuối tháng (WiData nén chuỗi ngày/tuần); tháng đang chạy bị loại. Giá cao khuyến khích thả nuôi, cung dư 12-18 tháng sau kéo giá giảm.'},
        'seafood_export_total': {
            'label': 'Kim ngạch xuất khẩu thủy sản cả nước', 'unit': 'triệu USD/tháng', 'scope': 'Toàn ngành thủy sản (không tách tôm/cá tra)',
            'adapter': lambda: series('seafood_export_total'), 'source': 'Cục Thống kê/Hải quan qua WiData',
            'note': 'Proxy cả ngành do chưa có chuỗi HS 0306/1605 tháng đủ dài; kim ngạch theo USD gộp giá và lượng. Dùng làm op cho view Tôm (thận trọng).'},
    },
    'views': {
        'pang': {'label': 'Cá tra', 'color': '#2938A8', 'groups': ['pang'], 'op': 'pang_raw_price'},
        'shrimp': {'label': 'Tôm', 'color': '#c29100', 'groups': ['shrimp'], 'op': 'seafood_export_total'},
    },
    'view_order': ['pang', 'shrimp'],
    'indicators': [
        _ind('pang_raw_price', role='coincident', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 3],
             note='Giá nguyên liệu quyết định giá vốn của DN mua ngoài (IDI) và biên của DN khép kín (VHC, ANV); chuỗi điều khiển pha view Cá tra.'),
        _ind('pang_fry_price', role='leading', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 6],
             note='Giá cá giống phản ánh ý định thả nuôi; chuỗi chỉ từ 2023-06 nên số quý kiểm định rất ít.'),
        _ind('pang_export_value', role='coincident', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 3], season=True,
             note='Kim ngạch xuất khẩu cá tra (VASEP/Hải quan); thiếu 2023-03, 2023-04, 2023-07, 2024-12, không nội suy; tháng 2026-11 là ước tính.'),
        _ind('us_pang_fillet_value', role='coincident', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 3], season=True,
             note='Nhập khẩu phi lê cá tra (HTS 0304620020) của Mỹ từ mọi nước theo NOAA FOSS, trễ 60 ngày; nhạy với thuế POR.'),
        _ind('seafood_export_total', role='coincident', direction=1, transform='yoy3m', views=['pang', 'shrimp'], lag_range=[0, 3], season=True,
             note='Proxy cả ngành thủy sản (không tách cá tra/tôm); chuỗi điều khiển pha view Tôm.', formula=
             'Kim ngạch xuất khẩu thủy sản cả nước theo tháng (NSO/Hải quan qua WiData); không phải chuỗi riêng của cá tra hay tôm'),
        _ind('soymeal_usd', role='leading', direction=-1, transform='yoy3m', views=['pang', 'shrimp'], lag_range=[0, 6],
             targets=['npat_yoy', 'gm_chg'], target_directions={'npat_yoy': -1, 'gm_chg': -1},
             note='Khô đậu (IMF): thức ăn chiếm 50-70% giá thành nuôi; chỉ kiểm định với LNST và biên (chi phí chưa chắc đổi doanh thu).'),
        _ind('fishmeal_usd', role='leading', direction=-1, transform='yoy3m', views=['shrimp'], lag_range=[0, 6],
             targets=['npat_yoy', 'gm_chg'], target_directions={'npat_yoy': -1, 'gm_chg': -1},
             note='Bột cá (IMF): chi phí thức ăn tôm; chỉ kiểm định với LNST và biên.'),
        _ind('shrimp_export_value', role='coincident', direction=1, transform='yoy3m', views=['shrimp'], lag_range=[0, 3], season=True,
             note='Kim ngạch xuất khẩu tôm (VASEP/Hải quan) từ 2024-01; một số tháng có 2 bài với số khác nhau, đã chọn bài mới nhất; tháng 2026-11 là ước tính.'),
        _ind('us_shrimp_value_vn', role='coincident', direction=1, transform='yoy3m', views=['shrimp'], lag_range=[0, 3], season=True,
             note='Nhập khẩu tôm của Mỹ từ Việt Nam (NOAA FOSS), 2023+; chuỗi ngắn nên kiểm định chủ yếu "chưa đủ bằng chứng".'),
        _ind('shrimp_price_camau', role='coincident', direction=1, transform='yoy3m', views=['shrimp'], lag_range=[0, 3],
             note='Giá tôm thẻ Cà Mau từ 2022-01 (WiData 74379); giá thế giới chịu cung Ecuador/Ấn Độ nên không phải chu kỳ nội địa.'),
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Cầu nhập khẩu và chính sách', 'text': 'Cầu của Mỹ, Trung Quốc, EU và thuế chống bán phá giá/thuế đối ứng quyết định sản lượng xuất khẩu (>90% doanh thu).',
         'indicators': ['us_pang_fillet_value', 'us_shrimp_value_vn', 'seafood_export_total']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Kim ngạch xuất khẩu', 'text': 'Kim ngạch xuất khẩu cá tra và tôm phản ánh khối lượng x giá bán.',
         'indicators': ['pang_export_value', 'shrimp_export_value']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá nguyên liệu', 'text': 'Cá tra: giá cao thả nhiều giống 6-8 tháng trước, cung dư 12-18 tháng sau kéo giá giảm. Tôm: giá chịu cung thế giới.',
         'indicators': ['pang_raw_price', 'pang_fry_price', 'shrimp_price_camau']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Thức ăn', 'text': 'Khô đậu và bột cá là 50-70% giá thành nuôi; DN mua ngoài chịu giá nguyên liệu, DN khép kín chịu thức ăn.',
         'indicators': ['soymeal_usd', 'fishmeal_usd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Giá nguyên liệu tăng giúp DN khép kín (VHC, ANV) nhưng ép DN mua ngoài (IDI); thức ăn tăng nén biên.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = khối lượng xuất khẩu x giá; LNST nhạy với biên và chênh lệch tỷ giá.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'VASEP/WiData (giá cá tra, tôm); Cục Thống kê/Hải quan qua WiData (kim ngạch thủy sản); NOAA FOSS (nhập khẩu Mỹ); IMF (khô đậu, bột cá)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/seafood-financials.json',
    },
    'notes': [
        'method_notes: view Cá tra op = giá cá tra thịt trắng Đồng Tháp (2016-2026, 131 tháng), YoY 3 tháng, trễ 1 kỳ, xác nhận 3 tháng. Nhãn role dẫn dắt/đồng thời là giả thuyết kinh tế; độ trễ và kết luận do validation quyết.',
        'method_notes: view Tôm op = kim ngạch xuất khẩu thủy sản cả nước (proxy, không tách tôm), YoY 3 tháng từ 2020; năm 2020 (Covid) và 2026 (thuế đối ứng) giữ nguyên số thật, không điều chỉnh.',
        'method_notes: phân ngành Cá tra = VHC, ANV, IDI (ASM loại vì mô hình hỗn hợp, IDI là công ty con của ASM); Tôm = FMC, CMX, MPC (đúng 3 mã, ngưỡng tối thiểu nên kiểm định nhóm kém sức mạnh).',
        'method_notes: giá cá tra nguyên liệu tác động ngược chiều theo mô hình (DN khép kín VHC/ANV hưởng giá cao, DN mua ngoài IDI chịu) nên tổng hợp rổ có thể triệt tiêu; kiểm định chạy trên tổng hợp, không thay thế phân tích từng mã.',
        'method_notes: không đưa vào chỉ báo: sản lượng NSO lũy kế cá tra (bị điều chỉnh số tháng trước, không chuyển được thành chuỗi tháng), Ecuador CNA (dừng 2026-05), HS 0304/0306 EU/Mỹ gộp mã khác (proxy), tỷ lệ YoY VASEP công bố (định nghĩa mức khác nhau giữa các bài): tránh ghép chuỗi khác định nghĩa. Giá cá giống (từ 2023-06) và giá tôm Cà Mau (từ 2022-01) giữ nhưng chỉ đủ "chưa đủ bằng chứng" trong kiểm định.',
        'CẢNH BÁO dữ liệu: MPC doanh thu quý lệch bất thường (2026Q1 5.706 tỷ, Q2 1.849, Q3 4.742 so cùng kỳ 2025: 2.847, 3.621, 3.783) chưa đối chiếu BCTC gốc; số giữ nguyên, view Tôm (doanh thu, tăng trưởng quý 2026Q1-Q2) cần đọc thận trọng.',
        'Thiếu dữ liệu: NOAA FOSS lỗi 503 lúc tải (không có tôm Mỹ trước 2023, cá tra Mỹ trước 2018, sau 2026-09); kim ngạch cá tra tháng chỉ từ 2023, tôm từ 2024 (VASEP trả phí).',
    ],
}
