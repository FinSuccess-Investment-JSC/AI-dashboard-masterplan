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


# Tháng cuối chưa chốt (TS-15, F13): ước tính/sơ bộ, có thể được sửa; ghi cờ để UI nêu, KHÔNG đổi số, KHÔNG nội suy.
ESTIMATE_FLAGS = {
    'pang_export_value': {'2026-11': 'ước tính (VASEP), có thể điều chỉnh'},
    'shrimp_export_value': {'2026-11': 'sơ bộ, chưa chốt (known sau ngày dựng)'},
}
STATUS_TEXT = {'chart_digitized': 'đọc từ biểu đồ nguồn, sai số vài triệu USD', 'preliminary': 'sơ bộ, có thể được sửa',
               'calculated': 'số tính lại, không phải số công bố', 'reported_rounded': 'số công bố đã làm tròn'}


def _shrimp_status() -> dict:
    """data_status từng tháng của kim ngạch tôm (data/shrimp/vn_exports.json, tổng ALL, tháng đơn) -> cờ cho chỉ báo (T10)."""
    f = ROOT / 'data/shrimp/vn_exports.json'
    if not f.exists():
        return {}
    out = {}
    for x in json.loads(f.read_text(encoding='utf-8')).get('records', []):
        if x.get('series') == 'total' and x.get('market') == 'ALL' and x.get('period_type') == 'M' and x.get('data_status') in STATUS_TEXT:
            out[x['period']] = STATUS_TEXT[x['data_status']]
    return out


def series(sid: str) -> list:
    """Chuỗi tháng gốc của scout: [{p, v, known}] (giữ nguyên số thật, tháng thiếu không có dòng); thêm flag cho tháng ước tính/sơ bộ."""
    d = json.loads((SERIES / f'{sid}.json').read_text(encoding='utf-8'))
    fl = dict(_shrimp_status()) if sid == 'shrimp_export_value' else {}
    fl.update(ESTIMATE_FLAGS.get(sid, {}))
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known'), **({'flag': fl[x['p']]} if x['p'] in fl else {})} for x in d['rows']]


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
                   'xuất khẩu thủy sản cả nước (proxy 2019+) nhưng thận trọng: kiểm định/backtest nhiều khả năng chưa đủ bằng chứng. Pha Tôm là chu kỳ CẦU xuất khẩu của cả ngành, không phải chu kỳ cung nuôi (thả giống, giá Ecuador/Ấn Độ chưa là chỉ báo); '
                   'Tôm chỉ chiếm khoảng 37-43% kim ngạch nên pha có thể lệch với chuỗi tôm riêng (shrimp_export_value).',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/seafood-financials.json'},
    'market': {'path': 'data/raw/cycle/seafood/market.json'},
    'tickers': TICKERS,
    'ops': {
        'pang_raw_price': {
            'label': 'Giá cá tra thịt trắng nguyên liệu (Đồng Tháp)', 'unit': 'nghìn VND/kg', 'scope': 'Cá tra thương phẩm ĐBSCL',
            'adapter': lambda: series('pang_raw_price'), 'source': 'VASEP (giá nguyên liệu thủy sản Đồng Tháp) qua WiData 74384',
            'resolution': {'step': 1.0, 'note': 'Nguồn làm tròn số nguyên nghìn đ/kg: một bước = 1 nghìn đ/kg; pha có thể đổi vì độ phân giải khi |thay đổi| dưới 1 bước.'},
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
             note='Giá nguyên liệu quyết định giá vốn của DN mua ngoài (IDI) và biên của DN khép kín (VHC, ANV); chuỗi điều khiển pha view Cá tra. Nguồn làm tròn số nguyên nghìn đ/kg (chuỗi dạng bậc thang, nhiều tháng lặp giá): một bước 1 nghìn đ/kg tương đương khoảng 3% giá, bằng ngưỡng band_g 3%, nên pha có thể đổi chỉ vì độ phân giải dữ liệu, đọc thận trọng khi thay đổi dưới 1 bước.'),
        _ind('pang_fry_price', role='leading', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 9],
             note='Giá cá giống phản ánh ý định thả nuôi; chuỗi chỉ từ 2023-06 nên số quý kiểm định rất ít. Cơ chế giá giống -> cung -> giá cá thương phẩm sau 6-8 tháng: khoảng thử lag mở tới 9 tháng để chứa độ trễ này; kiểm trực tiếp tác động lên giá cá chưa làm (mục tiêu hiện chỉ gồm doanh thu, LNST, biên).'),
        _ind('pang_export_value', role='coincident', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 3], season=True,
             note='Kim ngạch xuất khẩu cá tra (VASEP/Hải quan); thiếu 2023-03, 2023-04, 2023-07, 2024-12, không nội suy; tháng 2026-11 là ước tính.'),
        _ind('us_pang_fillet_value', role='coincident', direction=1, transform='yoy3m', views=['pang'], lag_range=[0, 3], season=True,
             note='Nhập khẩu phi lê cá tra (HTS 0304620020) của Mỹ, xuất xứ Việt Nam, theo NOAA FOSS, trễ 60 ngày; nhạy với thuế POR.'),
        _ind('seafood_export_total', role='coincident', direction=1, transform='yoy3m', views=['pang', 'shrimp'], lag_range=[0, 3], season=True,
             note='Proxy cả ngành thủy sản (không tách cá tra/tôm); chuỗi điều khiển pha view Tôm. Là chu kỳ cầu xuất khẩu của cả ngành, không phải chu kỳ cung nuôi tôm; cặp "supported" của view Tôm nhờ proxy toàn ngành này, kim ngạch tôm riêng (shrimp_export_value) có thể chậm hơn hoặc lệch pha so với chuỗi này.', formula=
             'Kim ngạch xuất khẩu thủy sản cả nước theo tháng (NSO/Hải quan qua WiData); không phải chuỗi riêng của cá tra hay tôm'),
        _ind('soymeal_usd', role='leading', direction=-1, transform='yoy3m', views=['pang', 'shrimp'], lag_range=[0, 6],
             targets=['npat_yoy', 'gm_chg'], target_directions={'npat_yoy': -1, 'gm_chg': -1},
             note='Khô đậu (IMF): thức ăn khoảng 84% giá thành nuôi cá tra (chart pg-502, Funan 05/2026); chưa có số riêng cho tôm; chỉ kiểm định với LNST và biên (chi phí chưa chắc đổi doanh thu).'),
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
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Thức ăn', 'text': 'Thức ăn (khô đậu, bột cá) khoảng 84% giá thành nuôi cá tra (chart pg-502, Funan 05/2026; tôm chưa có số riêng); DN mua ngoài chịu giá nguyên liệu, DN khép kín chịu thức ăn.',
         'indicators': ['soymeal_usd', 'fishmeal_usd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Giá nguyên liệu tăng giúp DN khép kín (VHC, ANV) nhưng ép DN mua ngoài (IDI); thức ăn tăng nén biên.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = khối lượng xuất khẩu x giá; LNST nhạy với biên và chênh lệch tỷ giá.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7, 'by_ticker': True},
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


# Liên kết chỉ báo -> chart gốc (research audit 12/2026; gộp đề xuất Ca-tra + Tom, xem research-audit/mapping/seafood.*.json).
# Một khóa dùng cho hai trang: source_chart là mảng, UI dùng phần tử đầu tiên có trong DOM của trang đang mở.
SOURCE_CHART = {
 "pang_raw_price": [
  {
   "block": "pg-312",
   "tab": "mt2",
   "label": "Giá cá tra nguyên liệu (tuần)",
   "page": "Ca-tra"
  },
  {
   "block": "pg-321",
   "tab": "mt2",
   "label": "Giá phi lê vào Mỹ và giá cá nguyên liệu",
   "page": "Ca-tra"
  }
 ],
 "pang_fry_price": [
  {
   "block": "pg-301",
   "tab": "mt2",
   "label": "Giá cá tra giống (tuần)",
   "page": "Ca-tra"
  }
 ],
 "pang_export_value": [
  {
   "block": "pg-201",
   "tab": "mt2",
   "label": "Kim ngạch xuất khẩu cá tra theo tháng",
   "page": "Ca-tra"
  }
 ],
 "us_pang_fillet_value": [
  {
   "block": "pg-101",
   "tab": "mt2",
   "label": "Mỹ nhập khẩu phi lê cá tra Việt Nam theo tháng",
   "page": "Ca-tra"
  }
 ],
 "soymeal_usd": [
  {
   "block": "pg-302",
   "tab": "mt2",
   "label": "Giá bã đậu nành và ngô CBOT (tuần)",
   "page": "Ca-tra"
  },
  {
   "block": "pg-322",
   "tab": "mt2",
   "label": "Giá cá so với giá nguyên liệu thức ăn (chỉ số)",
   "page": "Ca-tra"
  },
  {
   "block": "ts-74",
   "tab": "mt2",
   "sub": "sf-q-shrimp-feed",
   "label": "Giá nguyên liệu thức ăn tôm (CBOT, tuần)",
   "page": "Tom"
  }
 ],
 "fishmeal_usd": [
  {
   "block": "pg-303",
   "tab": "mt2",
   "label": "Giá bột cá thế giới (USD/tấn)",
   "page": "Ca-tra"
  }
 ],
 "seafood_export_total": [
  {
   "el": "chMkt",
   "block": "ts-10",
   "tab": "mt2",
   "sub": "sf-q-market",
   "label": "Xuất khẩu thủy sản theo thị trường (cả ngành)",
   "page": "Tom"
  }
 ],
 "shrimp_export_value": [
  {
   "block": "ts-72",
   "tab": "mt2",
   "sub": "sf-q-shrimp-vnx",
   "label": "Kim ngạch xuất khẩu tôm Việt Nam theo tháng",
   "page": "Tom"
  }
 ],
 "us_shrimp_value_vn": [
  {
   "block": "ts-70",
   "tab": "mt2",
   "sub": "sf-q-shrimp-imp",
   "label": "Giá nhập khẩu tôm theo nước xuất xứ (Mỹ: HTS 0306 thô)",
   "page": "Tom"
  },
  {
   "el": "chUsShare",
   "tab": "mt2",
   "sub": "sf-q-usshare",
   "label": "Thị phần trong nhập khẩu thủy sản của Mỹ",
   "page": "Tom"
  }
 ],
 "shrimp_price_camau": [
  {
   "el": "chShrimp",
   "block": "ts-20",
   "tab": "mt2",
   "sub": "sf-q-shrimp-in",
   "label": "Giá tôm thẻ nguyên liệu Cà Mau 50 con/kg",
   "page": "Tom"
  }
 ]
}
TRANSFORM_NOTE = {
 "pang_raw_price": "Chart: giá tuần Đồng Tháp, giá thấp trong khoảng VASEP (hoặc TB tháng/quý); chu kỳ: giá cuối tháng WiData 74384, YoY 3 tháng. Hai nguồn lệch ở 46/71 tháng chung; KPI trang dùng điểm giữa khoảng VASEP. 11/12/2026: chart giữ VASEP trực tiếp; chu kỳ giữ VASEP qua WiData vì bản trực tiếp chỉ từ 2019 (96 vs 131 tháng); không ghép.",
 "pang_fry_price": "Chart: giá tuần Đồng Tháp kèm cùng tuần năm trước; chu kỳ: YoY 3 tháng của giá WiData 264825. Giá giống cao -> thả nhiều -> cung cá thương phẩm 6-8 tháng sau (ngược chiều). Cá giống: chart ghi rõ nguồn từng đường (VASEP trực tiếp chỉ có 13 điểm nên chart chu kỳ giống dùng WiData 264825; chPang cá giống VASEP 54,0 (2026-11) khác WiData 45 do định nghĩa điểm giữa khoảng vs số nguyên cuối tháng).",
 "pang_export_value": "Chart: triệu USD theo tháng và % so cùng kỳ VASEP (1 tháng); chu kỳ: YoY 3 tháng. Điểm 2026-11 là số ước tính.",
 "us_pang_fillet_value": "Chart và chu kỳ cùng chuỗi NOAA FOSS HTS 0304620020 xuất xứ Việt Nam (giá trị triệu USD); chu kỳ dùng YoY 3 tháng. Ghi chú config \"từ mọi nước\" sai: dữ liệu là xuất xứ Việt Nam.",
 "soymeal_usd": "CONFLICT chưa có căn cứ chọn: chu kỳ dùng IMF/FRED PSMEAUSDM (USD/tấn, 2026-10 = 488,26, YoY +64%), chart dùng CBOT (USD/short ton; 2026-10 = 348,04 = 383,6 USD/t, YoY +20%). IMF 2026-09 và 10 gần trùng sau bước nhảy +33% m/m. Chưa đối chiếu FRED. | KHÁC CHUỖI: IMF tháng vs CBOT tuần: 2023-12 454,2 vs 398,2; 2026-08 367,7 vs 316; 2026-09 488,27 vs 355,0; 2026-10 488,26 vs 348,0. IMF 2026-09/10 ngh",
 "fishmeal_usd": "Chart và chu kỳ cùng FRED PFISHUSDM (USD/tấn, 95/95 tháng khớp); chu kỳ dùng YoY 3 tháng. Chỉ gắn view Tôm dù chart nằm ở trang Cá tra.",
 "seafood_export_total": "KHỚP chart gốc 95/95 tháng. Chart vẽ tổng toàn ngành (cột chồng theo thị trường); chu kỳ dùng YoY 3 tháng của tổng này làm op cho view Tôm. Tôm chỉ 37-43% kim ngạch nên pha là của cả ngành.",
 "shrimp_export_value": "Khớp giá trị chart. Chart phân biệt reported/chart_digitized/calculated/preliminary (cột nhạt); chu kỳ coi mọi tháng như số thực. Tháng 2026-11 là sơ bộ, known 2026-12-25 sau ngày dựng.",
 "us_shrimp_value_vn": "LỆCH ĐỊNH NGHĨA: chỉ báo gồm HTS 0306+1605 (tôm chế biến, ~2/3 giá trị): 2023-01 40,72 tr USD vs ts-70 12,66 vs WiData HS0306 12,87; 2026-09 54,60 vs 18,71 vs 19,23. Chart gốc không vẽ giá trị này (ts-70 vẽ đơn giá USD/kg; chUsShare vẽ thị phần). CONFLICT định nghĩa, không tự chọn.",
 "shrimp_price_camau": "KHỚP từ 2023-11 (2026-11 115; 2026-10 112,5). Chart 37 điểm từ 2023-11, chỉ báo 59 điểm từ 2022-01 (22 tháng đầu không hiện ở Bức tranh). Dấu kỳ vọng +1 trong chu kỳ nhưng giá nguyên liệu là chi phí đầu vào của nhà chế biến: dấu thực chưa rõ."
}
for _ind in CONFIG['indicators']:
    if _ind['id'] in SOURCE_CHART:
        _ind['source_chart'] = SOURCE_CHART[_ind['id']]
    if _ind['id'] in TRANSFORM_NOTE:
        _ind['transform_note'] = TRANSFORM_NOTE[_ind['id']]
