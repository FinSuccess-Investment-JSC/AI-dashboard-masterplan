"""Cấu hình Chu kỳ ngành Chăn nuôi (heo). Builder: scripts/sector_cycle_build.py livestock. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cung heo (đàn nái -> heo thịt trễ ~10 tháng, dịch tả ASF, nhập khẩu thịt) quyết định giá heo hơi (cầu thịt kém co giãn)
-> doanh thu = sản lượng bán x giá (+ thức ăn/con giống) -> biên gộp = giá heo - chi phí thức ăn (ngô, khô đậu nhập khẩu, quy VND qua tỷ giá)
-> LNST (trễ ~1 quý do tồn kho đàn và nguyên liệu đã mua).
Pha điều khiển bởi giá heo hơi toàn quốc (YoY 3 tháng). Dữ liệu thô đã thu ở data/raw/cycle/livestock/series/*.json (scout).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SER = ROOT / 'data/raw/cycle/livestock/series'
HOG_DEF_CHANGE = '2023-08'  # trước tháng này: giá chốt cuối tháng (1 điểm/tháng); từ đây: bình quân các điểm có trong tháng
# (kiểm data/raw/public/cmd-prices.json items.hog: 2023 = 29 điểm, 2024 = 58, 2025 = 57, 2026 = 147 điểm; tức 2-5 điểm/tháng đến 2025, hằng ngày từ 2026-10).
# Bức tranh ngành (chart cn-10) dùng giá phiên CUỐI THÁNG của cùng nguồn Wi (agri-public-data commodity.hog) nên khác chuỗi này từ 2023-08.


def _series(name, flag_before=None, flag_text=None):
    d = json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))
    out = []
    for r in d['rows']:
        x = {'p': r['p'], 'v': r.get('v'), 'known': r.get('known')}
        if flag_before and r['p'] < flag_before and r.get('v') is not None:
            x['flag'] = flag_text
        out.append(x)
    return out


HOG_FLAG = 'Giá heo chốt cuối tháng (1 điểm/tháng); từ 2023-08 là bình quân các điểm có trong tháng (2-5 điểm/tháng đến 2025, hằng ngày từ 2026): YoY giai đoạn này nhiễu hơn'


def op_hog_price():
    return _series('hog_price', HOG_DEF_CHANGE, HOG_FLAG)


def ind_hog_feed_ratio():
    return _series('hog_feed_ratio', HOG_DEF_CHANGE, HOG_FLAG)


def ind_feed_cost():
    return _series('feed_cost_vnd')


def ind_maize():
    return _series('maize_usd')


def ind_soymeal():
    return _series('soymeal_usd')


def ind_herd():
    return _series('herd_pig_yoy')


def ind_feed_output():
    return _series('feed_output')


def _hag_note():
    """Cảnh báo HAG chi phối rổ 4 mã: số lấy động từ data/livestock-financials.json (không hardcode)."""
    try:
        f = json.loads((ROOT / 'data/livestock-financials.json').read_text(encoding='utf-8'))
        P, D = f['periods'], f['data']
        basket = ['DBC', 'BAF', 'MML', 'HAG']
        parts, spikes = [], []
        for q in P[-4:]:
            i = P.index(q)
            tot = sum((D[t]['npat_parent'][i] or 0) for t in basket)
            h = D['HAG']['npat_parent'][i]
            if tot > 0 and h is not None:
                parts.append('%s %d%%' % (q, round(h / tot * 100)))
            o = D['HAG'].get('other', [None] * len(P))[i]
            if o is not None and abs(o) >= 500:
                spikes.append('%s %+d tỷ' % (q, round(o)))
        if not parts:
            return None
        return ('HAG chi phối LNST cổ đông mẹ của rổ 4 mã (tỷ trọng theo quý: ' + ', '.join(parts) + ')'
                + ('; lợi nhuận khác của HAG ' + ', '.join(spikes) + ' (khoản bất thường)' if spikes else '')
                + '. Pha tài chính và kiểm định LNST/biên gộp của rổ vì vậy chịu ảnh hưởng của HAG (biên gộp HAG cao hơn DBC nhiều) và khoản bất thường, chưa tách riêng.')
    except Exception:
        return None


CONFIG = {
    'key': 'livestock', 'page': 'Chan-nuoi', 'label': 'Chăn nuôi', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Giá heo hơi dao động mạnh theo chu kỳ cung kiểu cobweb (32-78 nghìn đồng/kg): ASF 2019, đỉnh-đáy 2021-22, nhịp 2025-26. '
                   'Đủ đảo chiều để gán 4 pha, nhưng chỉ có 2-3 đợt trạng thái từ 2021 nên bằng chứng thống kê hạn chế.',
    'phase': {'transform': 'yoy3m', 'lag': 6, 'confirm': 2, 'band_g': 0.05, 'band_d': 0.05},
    'fin': {'path': 'data/livestock-financials.json'},
    'market': {'path': 'data/raw/cycle/livestock/market.json'},
    'tickers': ['DBC', 'BAF', 'MML', 'HAG', 'HPA'],
    'ops': {
        'hog_price': {
            'label': 'Giá heo hơi toàn quốc (bình quân tháng)', 'unit': 'nghìn VND/kg', 'scope': 'Toàn ngành chăn nuôi heo Việt Nam',
            'adapter': op_hog_price, 'source': 'Wigroup tổng hợp qua WiData (bảng giá hàng hóa vĩ mô)',
            'note': 'Trước 2023-08 chỉ có giá chốt cuối tháng (1 điểm); từ 2023-08 là bình quân các điểm giá có trong tháng (2-5 điểm/tháng đến 2025, hằng ngày từ 2026) nên độ làm mượt khác nhau giữa các năm. '
                    'Số thật giữ nguyên, các tháng trước 2023-08 gắn cờ. Chart gốc ở Bức tranh ngành (Giá heo hơi toàn quốc nhiều năm và mùa vụ) vẽ giá phiên cuối tháng nên khác chuỗi này từ 2023-08. '
                    'Tháng 12/2026 chưa đủ tháng nên bỏ.',
            'phase_note': 'Pha tính trên YoY 3 tháng của giá heo; giai đoạn 2018-2019 chịu ảnh hưởng cú sốc dịch tả ASF (cung giảm đột ngột, giá tăng gấp đôi).'},
    },
    'views': {
        'all': {'label': 'Toàn ngành chăn nuôi', 'color': '#2938A8', 'tickers': ['DBC', 'BAF', 'MML', 'HAG'], 'op': 'hog_price'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'hog_price', 'label': 'Giá heo hơi toàn quốc', 'unit': 'nghìn VND/kg', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 4],
         'adapter': op_hog_price, 'source': 'Wigroup tổng hợp qua WiData (bảng giá hàng hóa vĩ mô)', 'source_url': None,
         'source_chart': {'el': 'chHog', 'block': 'cn-10', 'tab': 'mt2', 'sub': 'heo', 'label': 'Giá heo hơi toàn quốc nhiều năm và mùa vụ'},
         'transform_note': 'Chart gốc vẽ giá phiên cuối tháng (nghìn đ/kg); chu kỳ dùng bình quân các điểm giá trong tháng rồi YoY 3 tháng nên hai chuỗi khác nhau từ 2023-08.',
         'note': 'Giá bán trực tiếp của DBC, BAF, MML, HAG; chuỗi điều khiển pha. Trước 2023-08 là giá chốt cuối tháng (khác định nghĩa).'},
        {'id': 'hog_feed_ratio', 'label': 'Tỷ lệ giá heo hơi / chi phí thức ăn (tham chiếu)', 'unit': 'lần', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 4],
         'adapter': ind_hog_feed_ratio,
         'formula': 'hog_price (nghìn VND/kg) / [(0,6 x ngô_USD + 0,4 x khô_đậu_USD) x USDVND / 1e6]; tỷ trọng 60% ngô + 40% khô đậu là giả định quy ước, KHÔNG phải công thức thức ăn thực của doanh nghiệp',
         'source': 'Tính từ giá heo (WiData), World Bank Pink Sheet (ngô, khô đậu), tỷ giá trung tâm NHNN (WiData)', 'source_url': None,
         'note': 'Đại diện biên người nuôi: cao = lãi tốt. Giai đoạn trước 2023-08 dùng giá heo chốt cuối tháng. Chưa có chart gốc: chart giá heo so với nguyên liệu ở Bức tranh dùng đơn giá nhập khẩu Hải quan, không phải Pink Sheet 60/40.'},
        {'id': 'feed_cost_vnd', 'label': 'Chi phí nguyên liệu thức ăn tham chiếu', 'unit': 'nghìn VND/kg', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': ind_feed_cost,
         'formula': '(0,6 x ngô_USD + 0,4 x khô_đậu_USD) x USDVND / 1e6; tỷ trọng 60/40 là giả định quy ước đơn giản hóa',
         'source': 'World Bank Pink Sheet (ngô, khô đậu), tỷ giá trung tâm NHNN (WiData)', 'source_url': None,
         'note': 'Thức ăn chiếm 60-70% giá thành. Giá nguyên liệu tăng nén biên gộp (trễ 1-2 quý do tồn kho) nhưng được chuyển một phần sang giá thức ăn bán ra, nên doanh thu kỳ vọng cùng chiều.'},
        {'id': 'maize_usd', 'label': 'Ngô giá thế giới', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': ind_maize,
         'source_chart': {'el': 'chGrain', 'block': 'cn-h2', 'tab': 'mt2', 'sub': 'feed', 'label': 'Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới'},
         'transform_note': 'Chart gốc vẽ giá tháng USD/tấn (cùng nguồn Pink Sheet); chu kỳ dùng YoY 3 tháng.',
         'source': 'World Bank Commodity Price Data (Pink Sheet)', 'source_url': None, 'note': 'Nguyên liệu năng lượng chính của thức ăn heo.'},
        {'id': 'soymeal_usd', 'label': 'Khô đậu tương giá thế giới', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'],
         'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': ind_soymeal,
         'source_chart': {'el': 'chGrain', 'block': 'cn-h2', 'tab': 'mt2', 'sub': 'feed', 'label': 'Giá ngô, khô đậu tương, đậu tương, lúa mì thế giới'},
         'transform_note': 'Chart gốc vẽ giá tháng USD/tấn (cùng nguồn Pink Sheet); chu kỳ dùng YoY 3 tháng. Ô KPI khô đậu đầu trang cũng dùng Pink Sheet.',
         'source': 'World Bank Commodity Price Data (Pink Sheet)', 'source_url': None, 'note': 'Nguyên liệu đạm chính của thức ăn heo.'},
        {'id': 'herd_pig_yoy', 'label': 'Tổng đàn heo cuối tháng (so cùng kỳ)', 'unit': '%', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 6, 'lag_range': [0, 6], 'adapter': ind_herd,
         'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội hằng tháng', 'source_url': None,
         'source_chart': [{'el': 'chHerd', 'block': 'cn-21h', 'tab': 'mt2', 'sub': 'heo', 'label': 'Tổng đàn heo cuối kỳ so cùng kỳ'},
                          {'el': 'chHerdF', 'block': 'cn-f1', 'tab': 'mt2', 'sub': 'feed', 'label': 'Sản lượng thức ăn và tổng đàn heo so cùng kỳ'}],
         'transform_note': 'Chart gốc và chu kỳ cùng dùng % so cùng kỳ của tổng đàn (NSO ước tính); chu kỳ để mức, không biến đổi thêm. NSO không công bố T9 và T12/2025 nên để trống.',
         'note': 'Chỉ 20 tháng (từ 2025-01); đàn tăng nhanh báo hiệu dư cung giá heo 6-10 tháng sau. Quá ngắn để kiểm định.'},
        {'id': 'feed_output', 'label': 'Sản lượng thức ăn gia súc (NSO)', 'unit': 'nghìn tấn', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3], 'adapter': ind_feed_output,
         'source': 'Cục Thống kê (NSO) biểu số liệu kinh tế - xã hội hằng tháng', 'source_url': None,
         'source_chart': [{'el': 'chFeed', 'block': 'cn-11', 'tab': 'mt2', 'sub': 'feed', 'label': 'Sản lượng thức ăn gia súc'},
                          {'el': 'chHerdF', 'block': 'cn-f1', 'tab': 'mt2', 'sub': 'feed', 'label': 'Sản lượng thức ăn và tổng đàn heo so cùng kỳ'}],
         'transform_note': 'Chart gốc vẽ sản lượng tháng (nghìn tấn, NSO); chu kỳ dùng YoY 3 tháng.',
         'note': 'Cầu thức ăn phản ánh quy mô đàn thực; một số tháng NSO không công bố riêng (T1-T2 gộp) để trống, không nội suy.'},
    ],
    'drivers': [
        {'id': 'd_supply', 'stage': 'economic', 'label': 'Cung heo và đàn', 'text': 'Cầu thịt kém co giãn nên cung (đàn nái, ASF, nhập khẩu thịt) quyết định giá; tái đàn khi giá cao gây dư cung sau 8-12 tháng.',
         'indicators': ['herd_pig_yoy', 'feed_output']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá heo hơi', 'text': 'Giá heo hơi là giá bán trực tiếp của heo thịt và quyết định doanh thu nhóm khép kín.', 'indicators': ['hog_price']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí thức ăn', 'text': 'Ngô và khô đậu nhập khẩu (quy VND qua tỷ giá) chiếm 60-70% giá thành nuôi heo.',
         'indicators': ['maize_usd', 'soymeal_usd', 'feed_cost_vnd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên người nuôi', 'text': 'Chênh lệch giá heo / chi phí thức ăn quyết định biên gộp (trễ 1-2 quý do tồn kho đàn và nguyên liệu).', 'indicators': ['hog_feed_ratio']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = sản lượng heo x giá (+ thức ăn); LNST nhạy với biên gộp, trễ khoảng một quý so với giá heo.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Wigroup tổng hợp qua WiData (giá heo hơi); Cục Thống kê (NSO) - thức ăn gia súc, tổng đàn heo',
        'prices': 'World Bank Pink Sheet (ngô, khô đậu); NHNN tỷ giá trung tâm (WiData)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/livestock-financials.json',
    },
    'meta_notes': [
        'Pha dựa trên giả thuyết kinh tế (giá heo hơi điều khiển chu kỳ), chưa được kiểm định ủng hộ: chỉ chỉ báo nào đạt "supported" trong bảng kiểm định mới có bằng chứng thống kê; còn lại là "weak" hoặc "insufficient". Backtest pha có ít đợt trạng thái nên không dùng làm tín hiệu.',
        'Pha dựa trên YoY nên có thể báo "Ổn định" khi giá đã ở sát đáy cùng kỳ năm trước; đối chiếu mức giá (chart giá heo nhiều năm ở Bức tranh ngành) và tổng đàn so cùng kỳ trước khi đọc pha.',
        'Phương pháp: pha điều khiển bởi giá heo hơi (YoY 3 tháng, so với 6 tháng trước, xác nhận 2 kỳ; chọn lag 6 vì lag ngắn (1-3) tạo đảo chiều nhiễu trong nhịp heo 2-3 năm). hog_feed_ratio xác nhận biên (cùng chiều giá heo, trừ chi phí thức ăn).',
        'Nhãn vai trò (dẫn dắt/đồng thời/trễ) chỉ là giả thuyết kinh tế; kết luận dựa trên kiểm định lag (validation).',
        'Chỉ báo hog_feed_ratio và feed_cost_vnd là proxy: tỷ trọng 60% ngô + 40% khô đậu là giả định quy ước. Ngô và khô đậu cũng được đưa riêng.',
        'Giá heo trước 2023-08 là giá chốt cuối tháng (1 điểm/tháng), từ 2023-08 là bình quân các điểm giá có trong tháng (2-5 điểm/tháng đến 2025, hằng ngày từ 2026): các tháng trước gắn cờ, không ghép/nội suy. Chart giá heo ở Bức tranh ngành dùng giá phiên cuối tháng của cùng nguồn Wi nên khác chuỗi chu kỳ từ 2023-08 (cú hồi cuối tháng không hiện hết ở chuỗi bình quân).',
        'Chỉ 2-3 đợt trạng thái từ 2021 và 4 mã có BCTC (DBC, BAF, MML, HAG); HPA (BCTC từ 2025Q1) chỉ là mã tham chiếu. DBC có mảng bất động sản, HAG đa ngành (chuối, sầu riêng) gây nhiễu.',
        'Điểm ngoại lai giá heo 2019-12 và 2020-05 là cú sốc cung do dịch tả ASF (số thật, giữ nguyên). Ngô/khô đậu 2020-10..2021-06 là đợt tăng giá hàng hóa nông sản thật.',
        'Kiểm định lag cho thấy chi phí thức ăn tác động biên gộp cùng quý/trễ 1 quý (không dẫn trước rõ rệt): nhãn "dẫn dắt" là giả thuyết kinh tế, kết luận theo validation.',
    ],
    'notes': ['HPA không nằm trong rổ/tổng hợp vì chỉ có BCTC từ 2025Q1 (thiếu lịch sử).'],
}
_hn = _hag_note()
if _hn:
    CONFIG['meta_notes'].append(_hn)
