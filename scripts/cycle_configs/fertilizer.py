"""Cấu hình Chu kỳ ngành Phân bón. Builder: scripts/sector_cycle_build.py fertilizer. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu nông nghiệp (vụ mùa, giá nông sản) và giá phân thế giới (urê, DAP) -> giá bán (ASP) và sản lượng
-> biên gộp = giá bán - chi phí đầu vào (khí neo dầu/FO cho DPM/DCM, than cho DHB, quặng phốt phát/amoniac cho lân) -> LNST
(độ trễ tồn kho 1-2 quý, hợp đồng khí). Cầu nội địa kém co giãn: chu kỳ do GIÁ và biên, không do sản lượng.

Quyết định phương pháp (xem data/raw/cycle/fertilizer/RESEARCH.md, phần Quyết định):
- Chế độ `cycle`: giá urê/DAP xoay vòng rõ (đỉnh 2021-2022, đáy 2020/2023/2026).
- Chuỗi điều khiển pha = tăng trưởng 3 tháng so cùng kỳ của GIÁ (không dùng spread): DPM/DCM mua khí theo hợp đồng neo
  dầu/FO nên chi phí đầu vào là biến chậm; giá khí thực không có số liệu công khai, nên không dựng spread giả.
  Spread DAP - quặng chỉ là chỉ báo giải thích (proxy có công thức).
- 3 view: Toàn ngành (chỉ số giá urê + DAP), Đạm (urê WB), Lân & NPK (DAP WB). Đạm có 3 mã (DPM, DCM, DHB), Lân & NPK có 6 mã.
- Mùa vụ (LAS, BFC, SFG): tăng trưởng quý và pha đều so cùng kỳ năm trước (YoY 4 quý), nên mùa vụ tự triệt tiêu.
- Cú sốc giá 2026 (urê 857 USD/tấn tháng 4 -> 453 tháng 6) giữ nguyên số thật; chỉ báo giá của WB không bị loại.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/fertilizer/series'
_CACHE = {}


def _series(name: str) -> list:
    """Đọc series/<name>.json của scout -> chuỗi tháng [{p, v, known}] (giữ nguyên số gốc, bỏ v=None)."""
    if name not in _CACHE:
        d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
        _CACHE[name] = [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in d['rows'] if x.get('v') is not None]
    return _CACHE[name]


def s(name):
    return lambda: _series(name)


def urea_zce():
    # Tháng cuối của hợp đồng UR0 là tháng đang chạy (ngày quan sát cuối chưa phải cuối tháng): loại, không dùng số chưa trọn kỳ.
    rows = _series('urea_zce_m')
    last = rows[-1]
    return rows[:-1] if last['known'] < A.ce.month_end(last['p']) else rows


def _base(rows, lo='2015-01', hi='2019-12'):
    xs = [x['v'] for x in rows if lo <= x['p'] <= hi]
    return sum(xs) / len(xs)


def op_price_index():
    """Chỉ số giá phân bón = 50 x urê/TB(2015-2019) + 50 x DAP/TB(2015-2019); gốc cố định, không look-ahead về hình dạng chu kỳ."""
    u, d = _series('urea_wb'), _series('dap_wb')
    bu, bd = _base(u), _base(d)
    return A.combine({'u': u, 'd': d}, lambda u, d: 50 * u / bu + 50 * d / bd)


def ind_dap_spread():
    """DAP - 1,7 x quặng phốt phát (USD/tấn): biên tham chiếu lân. 1,7 = 0,46 P2O5/DAP / 0,30 P2O5/quặng / 0,9 hiệu suất thu hồi."""
    return A.combine({'d': _series('dap_wb'), 'r': _series('phosrock_wb')}, lambda d, r: d - 1.7 * r)


def _fin():
    """Mục fin của data/fertilizer-data.json. DHB 2023Q4 thiếu giá vốn/lợi nhuận gộp (nguồn báo giá vốn = 0): builder cộng gộp cần đủ
    doanh thu/gộp, nên coi DHB là CHƯA CÓ số quý này (doanh thu đặt null trong bản sao; file gốc không đổi) thay vì cộng số lệch."""
    fin = A.read_json('data/fertilizer-data.json')['fin']
    i = fin['periods'].index('2023Q4')
    if fin['data']['DHB']['gross'][i] is None:
        fin['data']['DHB']['revenue'][i] = None
    return fin


CONFIG = {
    'key': 'fertilizer', 'page': 'Phan-bon', 'label': 'Phân bón', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Phân bón là hàng hóa nông nghiệp: giá urê/DAP và biên gộp xoay vòng rõ theo cung biên (Trung Quốc, Ấn Độ, giá khí châu Âu) và cầu vụ mùa; không phải tăng trưởng cấu trúc.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'tickers': ['DPM', 'DCM', 'DHB', 'DDV', 'LAS', 'VAF', 'NFC', 'BFC', 'SFG'],
    'fin': {'obj': _fin()},
    'fin_cov': 0.6,  # đạm chỉ 3 mã: DHB 2023Q4 thiếu thì vẫn đủ 2/3 mã để tổng hợp quý đó
    'market': {'path': 'data/raw/cycle/fertilizer/market.json'},
    'ops': {
        'price_index': {
            'label': 'Chỉ số giá phân bón (urê + DAP)', 'unit': 'chỉ số (TB 2015-2019 = 100)', 'scope': 'Toàn ngành phân bón',
            'adapter': op_price_index, 'source': 'World Bank Pink Sheet - giá urê FOB Trung Đông và DAP FOB Mỹ (tháng)',
            'note': 'Tổng hợp 50% urê + 50% DAP so với trung bình 2015-2019. Cú sốc giá 2026 (urê giảm từ 857 xuống 453 USD/tấn tháng 4-6) giữ nguyên số thật.',
            'phase_note': 'Pha theo giá (ASP), không theo sản lượng: cầu nội địa kém co giãn, lợi nhuận nhạy giá bán và biên. Chỉ số này (gốc TB 2015-2019 = 100) khác chỉ số giá phân bón World Bank (gốc 2010 = 100) ở chart Bức tranh ngành, nên tăng trưởng 1-3 tháng có thể lệch.'},
        'urea_wb': {
            'label': 'Giá urê thế giới (FOB Trung Đông)', 'unit': 'USD/tấn', 'scope': 'Đạm urê (DPM, DCM, DHB)', 'adapter': s('urea_wb'),
            'source': 'World Bank Pink Sheet',
            'note': 'Giá bình quân tháng; giá bán nội địa bám giá thế giới và xuất khẩu. Không có giá bán nội địa theo tháng nên dùng giá WB làm đại diện.',
            'phase_note': 'Dùng giá thay spread vì giá khí của DPM/DCM neo FO/dầu theo hợp đồng (không có số khí thực công khai).'},
        'dap_wb': {
            'label': 'Giá DAP thế giới (FOB Mỹ)', 'unit': 'USD/tấn', 'scope': 'Lân và NPK (DDV, LAS, VAF, NFC, BFC, SFG)', 'adapter': s('dap_wb'),
            'source': 'World Bank Pink Sheet',
            'note': 'Giá DAP bình quân tháng, đại diện giá lân/NPK. Tăng trưởng quý đều so cùng kỳ nên triệt tiêu mùa vụ của LAS, BFC, SFG.',
            'phase_note': 'Quặng phốt phát và amoniac là chi phí; spread DAP - quặng được kiểm định như chỉ báo, không điều khiển pha.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['urea_gas', 'urea_coal', 'phosphate', 'npk'], 'op': 'price_index'},
        'dam': {'label': 'Đạm (urê)', 'color': '#59C5C8', 'groups': ['urea_gas', 'urea_coal'], 'op': 'urea_wb'},
        'lan': {'label': 'Lân & NPK', 'color': '#c29100', 'groups': ['phosphate', 'npk'], 'op': 'dap_wb'},
    },
    'view_order': ['all', 'dam', 'lan'],
    'indicators': [
        {'id': 'urea_wb', 'label': 'Giá urê thế giới (FOB Trung Đông)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'dam'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': s('urea_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Giá bán đạm: doanh thu và biên của DPM, DCM, DHB bám giá urê; tồn kho làm LNST trễ 1-2 quý.',
         'source_chart': [{'el': 'pb-10-host', 'block': 'pb-10', 'tab': 'mt2', 'sub': 'fb-pp-urea', 'label': 'Giá urê thế giới — so cùng tháng'}, {'block': 'pb-13', 'tab': 'mt2', 'sub': 'fb-pp-urea', 'label': 'Giá urê tăng giảm so cùng kỳ, từng tháng'}],
         'transform_note': 'Chart gốc vẽ giá urê bình quân tháng (USD/tấn); chu kỳ dùng cùng chuỗi, đổi sang tăng trưởng 3 tháng so cùng kỳ (yoy3m).'},
        {'id': 'urea_zce', 'label': 'Giá urê kỳ hạn Trung Quốc (ZCE UR0)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'dam'], 'status': 'partial', 'known_lag_days': 0, 'lag_range': [0, 6],
         'adapter': urea_zce, 'source': 'Sina Finance - hợp đồng liên tục ZCE UR0 (giá đóng cửa ngày cuối tháng)', 'source_url': None,
         'note': 'Giả thuyết dẫn dắt: nhạy với chính sách xuất khẩu Trung Quốc. Chuỗi từ 2019-08, tháng đang chạy bị loại; vai trò dẫn dắt do kiểm định quyết định.',
         'source_chart': [{'el': 'pb-11-host', 'block': 'pb-11', 'tab': 'mt2', 'sub': 'fb-pp-urea', 'label': 'Urê tương lai Trịnh Châu — 1 năm'}],
         'transform_note': 'Chart gốc vẽ giá đóng cửa hằng ngày trong 1 năm; chu kỳ dùng giá ngày cuối tháng từ 2019-08, đổi sang yoy3m.'},
        {'id': 'dap_wb', 'label': 'Giá DAP thế giới (FOB Mỹ)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'lan'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': s('dap_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Giá bán lân/DAP và tham chiếu cho NPK; chuỗi điều khiển pha view Lân & NPK.',
         'source_chart': [{'el': 'pb-15-host', 'block': 'pb-15', 'tab': 'mt2', 'sub': 'fb-pp-phos', 'label': 'Giá DAP thế giới — so cùng tháng'}, {'block': 'pb-16', 'tab': 'mt2', 'sub': 'fb-pp-phos', 'label': 'Giá DAP tăng giảm so cùng kỳ, từng tháng'}],
         'transform_note': 'Chart gốc vẽ giá DAP bình quân tháng (USD/tấn); chu kỳ dùng cùng chuỗi, đổi sang yoy3m.'},
        {'id': 'dap_spread', 'label': 'Chênh lệch DAP - quặng phốt phát', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'diff3m', 'season': False, 'views': ['lan'], 'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 6],
         'formula': 'DAP (USD/tấn) - 1,7 x quặng phốt phát (USD/tấn); 1,7 = 0,46 P2O5 trong DAP / 0,30 P2O5 trong quặng / 0,9 hiệu suất thu hồi; chưa tính amoniac, lưu huỳnh',
         'adapter': ind_dap_spread, 'source': 'World Bank Pink Sheet (DAP, quặng phốt phát)', 'source_url': None,
         'note': 'Biên tham chiếu cho nhà sản xuất lân; không phải chi phí thực của từng doanh nghiệp. Hệ số 1,7 là giả định kỹ thuật (không phải định mức nhà máy) và chuỗi này không có chart gốc ở Bức tranh ngành. Vai trò dẫn dắt là giả thuyết, xem kiểm định.'},
        {'id': 'brent_wb', 'label': 'Dầu Brent (proxy chi phí khí đầu vào)', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'targets': ['gm_chg'], 'transform': 'yoy3m', 'season': False, 'views': ['dam'], 'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 6],
         'formula': 'Brent bình quân tháng làm đại diện giá khí neo dầu/FO của DPM, DCM; không phải giá khí thực của nhà máy',
         'adapter': s('brent_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Chỉ kiểm định với thay đổi biên gộp (chi phí tăng nén biên); doanh thu cùng chiều giá năng lượng nên không gán hướng. Nếu r thực nghiệm ngược hướng kỳ vọng thì Brent chưa phải proxy tốt cho chi phí khí.',
         'source_chart': [{'el': 'pb-u-brent-host', 'block': 'pb-u-brent', 'tab': 'mt2', 'sub': 'fb-pp-gas', 'label': 'Dầu Brent, bình quân tháng'}],
         'transform_note': 'Chart gốc vẽ Brent bình quân tháng (USD/thùng); chu kỳ dùng cùng chuỗi, đổi sang yoy3m và chỉ kiểm định với thay đổi biên gộp.'},
        {'id': 'urea_output', 'label': 'Sản lượng phân urê (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'targets': ['revenue_yoy'], 'transform': 'yoy3m', 'season': True, 'views': ['all', 'dam'], 'status': 'actual', 'known_lag_days': 7,
         'lag_range': [0, 3], 'adapter': s('urea_output'), 'source': 'Cục Thống kê (NSO) - biểu số liệu KT-XH hằng tháng', 'source_url': None,
         'note': 'Sản lượng xác nhận khối lượng; công suất nhà máy cố định nên thường ổn định, nhưng có năm lệch mạnh khỏi giá. NSO điều chỉnh số sau công bố: chuỗi dùng là bản hiện hành, không phải số lúc công bố.',
         'source_chart': [{'el': 'pb-30-host', 'block': 'pb-30', 'tab': 'mt2', 'sub': 'fb-pp-urea', 'label': 'Sản lượng phân urê — so cùng tháng'}, {'block': 'pb-32', 'tab': 'mt2', 'sub': 'fb-pp-urea', 'label': 'Sản lượng phân urê tăng giảm so cùng kỳ, từng tháng'}],
         'transform_note': 'Chart gốc vẽ sản lượng urê tháng (nghìn tấn); chu kỳ dùng cùng chuỗi, đổi sang yoy3m. Số NSO bị điều chỉnh sau công bố, chuỗi dùng là bản hiện hành.'},
        {'id': 'npk_output', 'label': 'Sản lượng phân NPK (NSO)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'targets': ['revenue_yoy'], 'transform': 'yoy3m', 'season': True, 'views': ['all', 'lan'], 'status': 'actual', 'known_lag_days': 7,
         'lag_range': [0, 3], 'adapter': s('npk_output'), 'source': 'Cục Thống kê (NSO) - biểu số liệu KT-XH hằng tháng', 'source_url': None,
         'note': 'Khối lượng NPK toàn quốc, mùa vụ rõ (Đông Xuân, Hè Thu); so cùng kỳ năm trước. NSO điều chỉnh số sau công bố: chuỗi dùng là bản hiện hành, không phải số lúc công bố.',
         'source_chart': [{'el': 'pb-33-host', 'block': 'pb-33', 'tab': 'mt2', 'sub': 'fb-pp-npk', 'label': 'Sản lượng phân NPK — so cùng tháng'}, {'block': 'pb-34', 'tab': 'mt2', 'sub': 'fb-pp-npk', 'label': 'Sản lượng phân NPK tăng giảm so cùng kỳ, từng tháng'}],
         'transform_note': 'Chart gốc vẽ sản lượng NPK tháng (nghìn tấn); chu kỳ dùng cùng chuỗi, đổi sang yoy3m. Số NSO bị điều chỉnh sau công bố, chuỗi dùng là bản hiện hành.'},
        {'id': 'rice5', 'label': 'Giá gạo 5% tấm An Giang', 'unit': 'VND/kg', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'targets': ['revenue_yoy'], 'transform': 'yoy3m', 'season': False, 'views': ['all', 'lan'], 'status': 'actual', 'known_lag_days': 30,
         'lag_range': [0, 6], 'adapter': s('rice5_angiang'), 'source': 'FAO GIEWS FPMA (giá bán buôn)', 'source_url': None,
         'note': 'Đại diện thu nhập nông dân/cầu phân bón; giả thuyết dẫn dắt cầu lân và NPK nội địa (xem kiểm định; nếu r ngược hướng kỳ vọng thì chưa ủng hộ giả thuyết).',
         'source_chart': [{'block': 'pb-all-42', 'tab': 'mt2', 'sub': 'fb-pp-all', 'label': 'Giá nông sản chủ lực (gồm gạo 5% tấm An Giang)'}],
         'transform_note': 'Chart gốc vẽ gạo An Giang cùng 4 đơn giá xuất khẩu nông sản; chu kỳ chỉ dùng chuỗi gạo 5% tấm An Giang, đổi sang yoy3m.'},
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Cầu nông nghiệp và cung biên thế giới',
         'text': 'Giá nông sản, vụ mùa và chính sách xuất khẩu Trung Quốc, nhu cầu Ấn Độ, giá khí châu Âu quyết định mặt bằng giá phân.',
         'indicators': ['rice5', 'urea_zce']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán phân', 'text': 'Giá urê và DAP thế giới là mốc cho giá bán đạm và lân trong nước.',
         'indicators': ['urea_wb', 'dap_wb']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng', 'text': 'Công suất nhà máy cố định nên sản lượng nội địa thường ổn định; khối lượng xuất khẩu và cơ cấu bán có thể đổi mạnh theo năm, phần này pha chỉ theo giá chưa phản ánh.',
         'indicators': ['urea_output', 'npk_output']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí đầu vào', 'text': 'Khí neo dầu/FO (DPM, DCM), than (DHB), quặng phốt phát và amoniac (lân).',
         'indicators': ['brent_wb']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên = giá bán - chi phí đầu vào; tồn kho làm biên trễ 1-2 quý so với giá.',
         'indicators': ['dap_spread']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = sản lượng x giá; LNST nhạy với biên và hợp đồng khí.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'World Bank Pink Sheet - giá urê, DAP, kali, quặng phốt phát; Cục Thống kê (NSO) - sản lượng urê, NPK; Sina/ZCE - urê kỳ hạn',
        'prices': 'World Bank Pink Sheet; Sina Finance (ZCE UR0); FAO GIEWS (gạo)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), mục fin của data/fertilizer-data.json',
    },
    'notes': [
        'BCTC bắt đầu 2019Q1: chu kỳ 2015-2018 chưa có phần lợi nhuận.',
        'DHB thiếu giá vốn 2023Q4 (nguồn báo giá vốn 0) và LNST mẹ quý này gồm khoản ghi nhận một lần: quý đó tổng hợp không gồm DHB (độ phủ 2/3 mã, fin_cov 0,6), DHB cũng không vào mẫu cùng kỳ 2023Q4 và 2024Q4. Tab Tài chính ngành vẫn dùng số nguồn nên tổng quý này khác chu kỳ.',
        'Giá khí thực của DPM/DCM không có số công khai: Brent chỉ là proxy.',
        'Chính sách hạn ngạch xuất khẩu Trung Quốc chỉ có dạng sự kiện, chưa có chuỗi số (Comtrade dừng 2024-12).',
        'Chưa đưa vào kiểm định dù đã có chuỗi trong Bức tranh ngành: xuất khẩu Trung Quốc, nhập khẩu Ấn Độ, khí TTF, kali, xuất/nhập khẩu phân bón của Việt Nam.',
        'Mẫu kiểm định hiệu dụng chỉ gồm khoảng 2 chu kỳ giá lớn (2021-2022 và 2026) trên 27 quý YoY: kết quả mang tính mô tả.',
    ],
}
