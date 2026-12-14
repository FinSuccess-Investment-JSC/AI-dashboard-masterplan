"""Cấu hình Chu kỳ ngành Thép (pilot). Builder: scripts/sector_cycle_build.py steel. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: quặng sắt / than luyện cốc / phế -> chênh lệch giá thép - nguyên liệu (biên gộp công nghệ lò cao)
-> sản lượng thép cán và tiêu thụ nội địa -> doanh thu, biên gộp -> LNST. Giá nguyên liệu thế giới biến động trước,
giá bán trong nước điều chỉnh theo; biên gộp phản ánh độ trễ tồn kho 1-3 tháng.
Pha điều khiển bởi sản lượng thép cán NSO (từ 2018, đủ 8 năm); các chỉ báo giá/chi phí là lớp giải thích và được kiểm định.
"""
from __future__ import annotations

import collections
import glob
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

PUB = 'data/steel-public-data.json'
NSO_KNOWN = A.known_day(6)  # NSO công bố số tháng trước vào khoảng ngày 2-6 tháng sau: lấy ngày 6 (bảo thủ)
_WI_CACHE = {}


def wi_daily(indicator_id: int) -> dict:
    """Gộp mọi file data/raw/wi/steel-daily/*.json (WiData) thành {ngày: giá trị} của một indicator_id."""
    if not _WI_CACHE:
        for f in sorted(glob.glob(str(ROOT / 'data/raw/wi/steel-daily/*.json'))):
            d = json.loads(Path(f).read_text(encoding='utf-8'))
            for it in d.get('response', {}).get('data', []):
                for v in it.get('values', []):
                    _WI_CACHE.setdefault(it['indicator_id'], {})[v['date']] = v['value']
    return _WI_CACHE.get(indicator_id, {})


def _daily_month(iid, agg='mean'):
    return A.monthly_from_daily(wi_daily(iid), agg=agg)


def _nso(name):
    recs = A.records(PUB, f'blocks.macro.series.{name}.records')
    return A.monthly_from_records(recs, agg='first', known_rule=NSO_KNOWN)


def op_steel_rolled():
    return _nso('steel_rolled')


def op_steel_bar():
    return _nso('steel_bar')


def op_steel_export():
    return _nso('steel_export')


def ind_spread():
    """Chênh lệch thép thanh TQ - (1,6 x quặng + 0,5 x than cốc), CNY/tấn: biên gộp công nghệ lò cao tham chiếu."""
    return A.combine({'r': _daily_month(203137), 'o': _daily_month(203221), 'c': _daily_month(203131)},
                     lambda r, o, c: r - 1.6 * o - 0.5 * c)


def ind_rebar_vn():
    """Giá thép CB300 D10 Hòa Phát (nghìn VND/kg), số cuối tháng; tháng đang chạy dở bị loại."""
    d = wi_daily(74362)
    last = max(d)
    recs = [{'date': k, 'value': v} for k, v in d.items() if k[:7] < last[:7]]
    return A.monthly_from_records(recs, agg='last', known_rule=A.known_month_end_plus(1))


CONFIG = {
    'key': 'steel', 'page': 'Thep', 'label': 'Thép', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Thép là ngành chu kỳ hàng hóa: sản lượng và biên gộp đảo chiều rõ theo giá quặng/than cốc và cầu xây dựng.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/steel-financials.json'},
    'market': {'path': 'data/raw/cycle/steel/market.json'},
    'ops': {
        'steel_rolled': {
            'label': 'Sản lượng thép cán toàn quốc', 'unit': 'nghìn tấn/tháng', 'scope': 'Toàn ngành thép Việt Nam', 'adapter': op_steel_rolled,
            'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'Chuỗi tăng cơ cấu 2020-2023 do công suất mới (HRC Dung Quất), chưa hiệu chỉnh công suất. Pha đo sản lượng, không phải lợi nhuận hay giá cổ phiếu. Tháng thiếu để trống; số lặp đúng tháng trước được gắn cờ, không xóa. NSO có thể sửa số cũ; ngày công bố 6 hằng tháng là quy ước.'},
        'steel_bar': {
            'label': 'Sản lượng thép thanh, thép góc', 'unit': 'nghìn tấn/tháng', 'scope': 'Thép xây dựng (cán dài)', 'adapter': op_steel_bar,
            'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'Sản lượng giảm mạnh từ giữa 2025 trong số NSO; giữ nguyên số công bố, chưa đối chiếu được với VSA. Số NSO (xlsx) khác bản chart th-rb-21 (Wi) trước 2025-12: chưa chốt phiên bản.'},
        'steel_export': {
            'label': 'Kim ngạch xuất khẩu sắt thép', 'unit': 'triệu USD/tháng', 'scope': 'Xuất khẩu sắt thép các loại', 'adapter': op_steel_export,
            'source': 'Cục Hải quan - thống kê xuất nhập khẩu hằng tháng',
            'note': 'Kim ngạch theo USD (gồm biến động giá); là chuỗi hỗ trợ cho nhóm tôn mạ/ống, KHÔNG dùng gán pha.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['long', 'coat', 'trade'], 'op': 'steel_rolled'},
        'long': {'label': 'Thép xây dựng (cán dài)', 'color': '#59C5C8', 'groups': ['long'], 'op': 'steel_bar'},
        'coat': {'label': 'Tôn mạ & ống', 'color': '#c29100', 'groups': ['coat'], 'op': 'steel_export', 'no_phase': True,
                 'reason': 'Chưa có chuỗi sản lượng tôn mạ/ống theo tháng đủ dài (VSA chỉ từ 2023Q1, 15 quý); kim ngạch xuất khẩu sắt thép chỉ là chỉ báo hỗ trợ.'},
    },
    'view_order': ['all', 'long', 'coat'],
    'indicators': [
        {'id': 'spread_rebar_cn', 'label': 'Chênh lệch thép thanh - nguyên liệu (TQ)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'diff3m', 'season': False, 'views': ['all', 'long'], 'status': 'proxy', 'known_lag_days': 1,
         'adapter': ind_spread, 'lag_range': [0, 6],
         'formula': 'rebar_spot - 1.6 x ore_spot - 0.5 x coking_coal_spot (trung bình tháng, CNY/tấn); hệ số công nghệ lò cao tham chiếu, không phải chi phí thực của từng hãng',
         'source': 'WiData (nhà cung cấp Sunsir/LME): thép thanh, quặng sắt, than luyện cốc giao ngay TQ', 'source_url': None,
         'note': 'Đại diện biên gộp theo chu kỳ giá. Dẫn trước biên gộp doanh nghiệp chưa được kiểm định ủng hộ (lag tốt nhất 0 tháng, p hiệu chỉnh 1). Hệ số 1,6 và 0,5 là giả định công nghệ lò cao; dùng giá thép thanh TQ, không phải HRC. Chưa có chart gốc trên trang (chart spread lò cao đã bỏ 03/12/2026).',
         'source_chart': None,
         'transform_note': 'Chỉ báo tổng hợp từ giá thép thanh, quặng, than cốc (bình quân tháng); trang không còn chart spread riêng, ba thành phần xem ở chart giá nguyên liệu. Chu kỳ dùng chênh 3 tháng (diff3m).'},
        {'id': 'ore_spot', 'label': 'Quặng sắt giao ngay TQ', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'long'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 6],
         'adapter': lambda: _daily_month(203221), 'source': 'WiData (Sunsir/LME), giá ngày -> trung bình tháng', 'source_url': None,
         'note': 'Chi phí đầu vào chính của lò cao. Chưa kiểm chứng dẫn trước biên gộp: tương quan với biên và LNST trái dấu kỳ vọng; với doanh thu tương quan dương, lag chạm biên 6 tháng nhưng không đạt p hiệu chỉnh < 0,05 (kiểm định đã hiệu chỉnh bậc tự do hiệu dụng), có thể là chu kỳ hàng hóa chung.',
         'source_chart': {'el': None, 'block': 'th-rb-29', 'dynamic': True, 'tab': 'mt2', 'sub': 'all', 'label': 'Giá nguyên liệu đầu vào ngành thép'},
         'transform_note': 'Chart gốc vẽ giá tháng lấy giá trị cuối tháng; chu kỳ dùng bình quân tháng của giá ngày rồi tính YoY 3 tháng (yoy3m), nên số từng tháng không trùng chart.'},
        {'id': 'coal_spot', 'label': 'Than luyện cốc giao ngay TQ', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1, 'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'long'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 6],
         'adapter': lambda: _daily_month(203131), 'source': 'WiData (Sunsir/LME), giá ngày -> trung bình tháng', 'source_url': None,
         'note': 'Chi phí đầu vào thứ hai của lò cao. Chưa kiểm chứng dẫn trước biên gộp. Chuỗi Wi 203131 "Than luyện cốc"; chart th-cn-16 (Trung Quốc) dùng chuỗi "Than cốc" khác, số lệch 17-22%, chưa chốt chuỗi.',
         'source_chart': {'el': None, 'block': 'th-rb-29', 'dynamic': True, 'tab': 'mt2', 'sub': 'all', 'label': 'Giá nguyên liệu đầu vào ngành thép'},
         'transform_note': 'Chart gốc vẽ giá tháng lấy giá trị cuối tháng; chu kỳ dùng bình quân tháng của giá ngày rồi tính YoY 3 tháng (yoy3m).'},
        {'id': 'rebar_vn', 'label': 'Giá thép CB300 D10 Hòa Phát', 'unit': 'nghìn VND/kg', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': False, 'views': ['all', 'long'], 'status': 'partial', 'known_lag_days': 1,
         'lag_range': [0, 3], 'adapter': ind_rebar_vn, 'source': 'WiData (giá thép xây dựng trong nước), số cuối tháng', 'source_url': None,
         'note': 'Giá bán trong nước; chuỗi chỉ từ 2022-03 nên số quý kiểm định còn ít. Giá CB300 Hòa Phát giữ 14,21 từ tháng 7 đến tháng 11/2026 (nhiều hãng khác cũng đứng yên): có thể chưa được cập nhật ở nguồn, các tháng lặp đã gắn cờ.',
         'source_chart': [{'el': None, 'block': 'th-rb-27', 'dynamic': True, 'tab': 'mt2', 'sub': 'rebar', 'label': 'Giá thép xây dựng theo thương hiệu'}, {'el': None, 'block': 'th-rb-28', 'dynamic': True, 'tab': 'mt2', 'sub': 'rebar', 'label': 'Giá thép xây dựng Việt Nam và Trung Quốc'}],
         'transform_note': 'Cả chart gốc và chu kỳ dùng giá cuối tháng (Wi 74362); chu kỳ tính YoY 3 tháng (yoy3m).'},
        {'id': 'steel_rolled_vn', 'label': 'Sản lượng thép cán (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 36,
         'lag_range': [0, 3], 'adapter': op_steel_rolled, 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Khối lượng sản xuất; chuỗi điều khiển pha view Toàn ngành. Pha đo sản lượng, không phải lợi nhuận hay giá cổ phiếu: kiểm định cho thấy tương quan thấp với doanh thu (0,27) và LNST (-0,02). Số NSO (xlsx) khác bản chart th-rb-21 (Wi) ở nhiều tháng trước 2025-12: chưa chốt phiên bản.',
         'source_chart': {'el': None, 'block': 'th-rb-21', 'dynamic': True, 'tab': 'mt2', 'sub': 'rebar', 'label': 'Sản lượng thép cán, thép thanh và thép góc'},
         'transform_note': 'Chart gốc dùng bản NSO qua Wi (#82123/#82124), chu kỳ dùng bản NSO xlsx (data/steel-public-data.json); hai bản lệch ở nhiều tháng trước 2025-12 (chưa chốt). Chu kỳ tính YoY 3 tháng (yoy3m).'},
        {'id': 'steel_export_usd', 'label': 'Kim ngạch xuất khẩu sắt thép', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 36,
         'lag_range': [0, 3], 'adapter': op_steel_export, 'source': 'Cục Hải quan', 'source_url': None,
         'note': 'Kim ngạch theo USD (gộp giá và lượng); cầu ngoài, quan trọng cho tôn mạ và HRC.',
         'source_chart': {'el': None, 'block': 'th-30', 'dynamic': True, 'tab': 'mt2', 'sub': 'all', 'label': 'Kim ngạch xuất nhập khẩu sắt thép theo tháng'},
         'transform_note': 'Cùng chuỗi kim ngạch xuất khẩu tháng (triệu USD); chu kỳ tính YoY 3 tháng (yoy3m).'},
    ],
    'drivers': [
        {'id': 'd_inputs', 'stage': 'economic', 'label': 'Giá nguyên liệu và cầu', 'text': 'Giá quặng sắt, than cốc (TQ) và cầu xây dựng/đầu tư công quyết định mặt bằng giá thép.',
         'indicators': ['ore_spot', 'coal_spot']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán thép trong nước', 'text': 'Giá thép nội địa bám giá thế giới với độ trễ.', 'indicators': ['rebar_vn']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng và xuất khẩu', 'text': 'Sản lượng thép cán và kim ngạch xuất khẩu phản ánh cầu nội địa và ngoại.',
         'indicators': ['steel_rolled_vn', 'steel_export_usd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Chênh lệch giá thép - nguyên liệu quyết định biên gộp (trễ 1-3 tháng do tồn kho).', 'indicators': ['spread_rebar_cn']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = sản lượng x giá; LNST nhạy với biên gộp.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - sản lượng thép cán, thép thanh/góc; Cục Hải quan - xuất khẩu sắt thép',
        'prices': 'WiData (Sunsir/LME) - giá ngày quặng sắt, than luyện cốc, thép thanh TQ; giá thép Hòa Phát',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/steel-financials.json',
    },
    'notes': ['HSG niên độ 1/10-30/9: quý lấy theo nhãn quý của nguồn.', 'POM sản lượng nhỏ, tăng trưởng quý biến động mạnh nên bị trọng số HPG chi phối trong tổng hợp.'],
}
