"""Cấu hình Chu kỳ ngành Nông nghiệp (rổ nông sản cốt lõi). Builder: scripts/sector_cycle_build.py agri. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thời tiết (ENSO) + giá lương thực/nông sản thế giới + cầu nhập khẩu (Trung Quốc, Philippines, Indonesia)
-> sản lượng x giá xuất khẩu (gạo, cà phê, hồ tiêu, điều, chè, rau quả) -> doanh thu/biên của doanh nghiệp (giống, lúa gạo,
cây ăn trái, chế biến) -> LNST (trễ 1-2 quý: tồn kho, vụ mùa, hợp đồng G2G).

Quyết định phương pháp (xem data/raw/cycle/agri/RESEARCH.md, phần Quyết định):
- Chế độ `momentum`: rổ không thuần nhất (giống/vật tư, thương mại gạo, cây ăn trái, chế biến), không có chu kỳ chung; lợi nhuận niêm yết
  còn do yếu tố riêng (nợ, đất, tái cơ cấu HAG/HNG). Kiểm nhanh tương quan XK cốt lõi -> doanh thu rổ yếu (r ~ 0,14, n = 20). Không ép 4 pha.
- Chuỗi động lượng = tăng trưởng 3 tháng so cùng kỳ của KIM NGẠCH XUẤT KHẨU 6 nhóm nông sản cốt lõi (Hải quan, gồm cả lượng và giá).
  Chỉ có từ 2019 (Hải quan), nên chuỗi động lượng bắt đầu 2020-03; số năm 2020-2021 mang cờ Covid-19 (giữ nguyên số thật).
- Một view duy nhất, 9 mã hiển thị; không nhóm nào đủ >= 3 mã có BCTC liên tục, nên không tách phân ngành. LTG (BCTC dừng 2024Q1) và CAP
  (thiếu 2023Q3, 2026Q3) vẫn hiển thị và đưa vào backtest giá nhưng KHÔNG vào tổng hợp BCTC (fin_exclude).
- Nhãn vai trò chỉ báo (dẫn dắt/đồng thời) là giả thuyết kinh tế; kiểm định lag thật (builder) quyết định bằng chứng.
- Gạo VN FOB (rice_vn5_wb) và kim ngạch gạo (exp_rice_usd) cũng nằm trong bộ chỉ báo Phân bón (nhu cầu phân theo giá nông sản):
  khi xếp hạng chéo ngành không được cộng điểm hai lần.
- Số tháng cuối của Hải quan là số sơ bộ; ngày biết (known) = cuối tháng + 9 ngày là ước lượng.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/agri/series'
_CACHE = {}
TICKERS = ['NSC', 'SSC', 'TAR', 'LTG', 'VSF', 'HAG', 'HNG', 'PAN', 'CAP']
FIN_EXCLUDE = {'LTG': 'BCTC dừng sau 2024Q1', 'CAP': 'thiếu BCTC 2023Q3 và 2026Q3'}
# Cú sốc có thật, KHÔNG xóa số: chỉ gắn cờ để người đọc biết kỳ bất thường.
COVID_FLAG = {p: 'Covid-19: gián đoạn thương mại/logistics 2020' for p in ('2020-03', '2020-04', '2020-05', '2020-06')}
COVID_FLAG.update({p: 'Covid-19: giãn cách phía Nam, gián đoạn thu hoạch/vận chuyển' for p in ('2021-07', '2021-08', '2021-09', '2021-10')})


def _series(name: str) -> list:
    """Đọc series/<name>.json của scout -> chuỗi tháng [{p, v, known}] (giữ nguyên số gốc, bỏ v=None)."""
    if name not in _CACHE:
        d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
        _CACHE[name] = [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in d['rows'] if x.get('v') is not None]
    return _CACHE[name]


def s(name):
    return lambda: _series(name)


def flagged(name):
    """Chuỗi xuất khẩu Hải quan + cờ Covid-19 ở các tháng bị gián đoạn."""
    return lambda: [{**x, **({'flag': COVID_FLAG[x['p']]} if x['p'] in COVID_FLAG else {})} for x in _series(name)]


def _fin():
    """Mục fin của data/agri-data.json, chỉ 9 mã của rổ (các mã mía đường, cao su, chăn nuôi, gỗ đã có ngành riêng)."""
    fin = A.read_json('data/agri-data.json')['fin']
    keep = set(TICKERS)
    return {'periods': fin['periods'], 'companies': [c for c in fin['companies'] if c['ticker'] in keep], 'consolidation': [],
            'data': {t: fin['data'][t] for t in TICKERS}}


CONFIG = {
    'key': 'agri', 'page': 'Nong-nghiep', 'label': 'Nông nghiệp', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': 'Rổ nông nghiệp niêm yết không đồng nhất (giống/vật tư, thương mại gạo, cây ăn trái, chế biến) và không có chu kỳ chung: '
                   'chu kỳ gắn từng nông sản (gạo 2-3 năm, cà phê/hồ tiêu/điều 3-5 năm), lợi nhuận còn do nợ, đất, tái cơ cấu từng doanh nghiệp; '
                   'tương quan xuất khẩu nông sản với doanh thu rổ yếu. Chỉ theo dõi động lượng (tăng tốc/ổn định/chậm lại), không gán 4 pha.',
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.05},
    'tickers': TICKERS,
    'fin': {'obj': _fin()},
    'fin_cov': 0.70,
    'market': {'path': 'data/raw/cycle/agri/market.json'},
    'ops': {
        'exp_agri_core_usd': {
            'label': 'Kim ngạch xuất khẩu 6 nhóm nông sản cốt lõi', 'unit': 'triệu USD/tháng', 'scope': 'Gạo, cà phê, hồ tiêu, hạt điều, chè, rau quả',
            'adapter': flagged('exp_agri_core_usd'), 'source': 'Tổng cục Hải quan - thống kê xuất nhập khẩu tháng (tổng 6 nhóm)',
            'note': 'Không gồm thủy sản, gỗ, cao su, chăn nuôi (đã có ngành riêng). Kim ngạch gộp lượng và giá; từ 2019-01 (chưa có 2015-2018). '
                    'Tháng cuối là số sơ bộ. Tháng Covid-19 (2020, giữa 2021) giữ nguyên số, gắn cờ.',
            'phase_note': 'Chế độ động lượng: tăng trưởng 3 tháng so cùng kỳ và thay đổi so với 3 tháng trước, không gán pha chu kỳ.'},
    },
    'views': {
        'all': {'label': 'Nông sản cốt lõi', 'color': '#2938A8', 'tickers': TICKERS, 'op': 'exp_agri_core_usd',
                'fin_exclude': FIN_EXCLUDE},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'exp_agri_core_usd', 'label': 'Xuất khẩu 6 nhóm nông sản cốt lõi', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 9, 'lag_range': [0, 3],
         'adapter': flagged('exp_agri_core_usd'), 'formula': 'tổng kim ngạch xuất khẩu gạo + cà phê + hồ tiêu + hạt điều + chè + rau quả (triệu USD, Hải quan)',
         'source': 'Tổng cục Hải quan', 'source_url': None,
         'note': 'Cầu ngoài x giá xuất khẩu; chuỗi điều khiển động lượng. Tháng cuối sơ bộ. Cà phê, điều, hồ tiêu, chè chiếm phần lớn kim ngạch nhưng rổ niêm yết không có doanh nghiệp thuần các nhóm này; gạo gắn với TAR, VSF, LTG, rau quả gắn với HAG, HNG, PAN: chỉ báo tổng đo cầu ngoài chung, không đo trực tiếp doanh thu từng mã.'},
        {'id': 'exp_rice_usd', 'label': 'Kim ngạch xuất khẩu gạo', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 9, 'lag_range': [0, 3],
         'adapter': flagged('exp_rice_usd'), 'source': 'Tổng cục Hải quan', 'source_url': None,
         'note': 'Doanh thu TAR, VSF, LTG bám xuất khẩu gạo và hợp đồng G2G. Cũng nằm trong bộ chỉ báo Phân bón: không cộng điểm hai lần khi xếp hạng chéo ngành.'},
        {'id': 'exp_fruit_usd', 'label': 'Kim ngạch xuất khẩu rau quả', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 9, 'lag_range': [0, 3],
         'adapter': flagged('exp_fruit_usd'), 'source': 'Tổng cục Hải quan', 'source_url': None,
         'note': 'Nhóm tăng trưởng cấu trúc (sầu riêng, chuối, thanh long sang Trung Quốc); liên quan HAG, HNG, PAN.'},
        {'id': 'rice_vn5_wb', 'label': 'Giá gạo Việt Nam 5% tấm (FOB)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 4],
         'adapter': s('rice_vn5_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Giá bán gạo xuất khẩu. Cũng nằm trong bộ chỉ báo Phân bón (cầu phân theo giá nông sản): tránh đếm trùng khi xếp hạng.'},
        {'id': 'ffpi_cereals', 'label': 'Chỉ số giá ngũ cốc FAO', 'unit': 'chỉ số 2014-16 = 100', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 5, 'lag_range': [0, 6],
         'adapter': s('ffpi_cereals'), 'source': 'FAO - Food Price Index', 'source_url': None,
         'note': 'Giả thuyết dẫn dắt: giá ngũ cốc toàn cầu lan sang giá gạo và cà phê. Vai trò do kiểm định lag quyết định.'},
        {'id': 'noaa_oni', 'label': 'Chỉ số ENSO (ONI)', 'unit': 'độ C', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 12, 'lag_range': [0, 9],
         'adapter': s('noaa_oni'), 'source': 'NOAA Climate Prediction Center', 'source_url': None,
         'note': 'El Nino (ONI > +0,5) gây hạn và xâm nhập mặn, giảm sản lượng sau 3-9 tháng, nâng giá nông sản. Dẫn dắt yếu, cần kiểm định; giữ nguyên dấu hướng kỳ vọng dương.'},
        {'id': 'urea_wb', 'label': 'Giá urê (chi phí phân bón)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'coincident',
         'direction': -1, 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 4],
         'targets': ['gm_chg'], 'adapter': s('urea_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Chi phí đầu vào trồng trọt (phân đạm); chỉ kiểm định với thay đổi biên gộp. Cũng nằm trong bộ chỉ báo Phân bón.'},
    ],
    'drivers': [
        {'id': 'd_weather', 'stage': 'economic', 'label': 'Thời tiết và giá nông sản thế giới',
         'text': 'ENSO (El Nino/La Nina) quyết định sản lượng; giá ngũ cốc toàn cầu và cầu nhập khẩu quyết định mặt bằng giá nông sản.',
         'indicators': ['noaa_oni', 'ffpi_cereals']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá xuất khẩu', 'text': 'Giá gạo FOB và đơn giá xuất khẩu quyết định ASP của doanh nghiệp thương mại gạo.',
         'indicators': ['rice_vn5_wb']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Kim ngạch xuất khẩu', 'text': 'Lượng x giá xuất khẩu gạo, rau quả và các nhóm nông sản khác.',
         'indicators': ['exp_agri_core_usd', 'exp_rice_usd', 'exp_fruit_usd']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí đầu vào', 'text': 'Phân bón, nhiên liệu là chi phí trồng trọt/vận chuyển; tác động lên biên với độ trễ theo vụ.',
         'indicators': ['urea_wb']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên mỏng ở thương mại gạo; cao hơn ở giống, cây ăn trái. Trễ 1-2 quý do tồn kho và vụ mùa.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'LNST còn chịu yếu tố riêng (nợ, đất, tái cơ cấu HAG, HNG) nên liên hệ với chu kỳ nông sản yếu.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Tổng cục Hải quan - kim ngạch xuất khẩu gạo, cà phê, hồ tiêu, hạt điều, chè, rau quả (tháng)',
        'prices': 'World Bank Pink Sheet - gạo VN 5%, urê; FAO - chỉ số giá ngũ cốc; NOAA CPC - ONI',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/agri-data.json mục fin; 7 mã tổng hợp: NSC, SSC, TAR, VSF, HAG, HNG, PAN',
    },
    'notes': [
        'LTG (BCTC dừng sau 2024Q1) và CAP (thiếu 2023Q3, 2026Q3) hiển thị trong rổ và backtest giá nhưng không vào tổng hợp BCTC.',
        'VSF thiếu BCTC 2019Q4-2020Q3 nên các quý đó và quý so cùng kỳ tương ứng không có mẫu tổng hợp đủ mã.',
        'HAG, HNG đổi mô hình kinh doanh nhiều lần: số lịch sử không so sánh trực tiếp; HAG/HNG chi phối LNST rổ.',
        'Hải quan chỉ có từ 2019-01; số tháng cuối sơ bộ; ngày biết ước = cuối tháng + 9 ngày.',
        'rice_vn5_wb, exp_rice_usd, urea_wb trùng bộ chỉ báo Phân bón: không cộng trùng khi xếp hạng chéo ngành.',
        'Mã kém thanh khoản (TAR, VSF, NSC, SSC) vẫn vào backtest theo chuẩn thanh khoản chung; rổ liquidity-adjusted có thể ít mã hoặc không đủ bằng chứng.',
    ],
}


# Liên kết hai chiều Chu kỳ <-> Bức tranh ngành (research-audit/LINK_DESIGN.md mục 1). el = id host chart ('<block>-host'), block = data-block-id
# của thẻ; tab/sub là gợi ý, runtime suy ra từ DOM. Chỉ báo không có chart gốc thật thì không gán (không có mục nào bị bỏ trống trong bộ hiện tại).
_P = 'Nong-nghiep'
SOURCE_CHART = {
    'exp_agri_core_usd': ({'el': 'nn-48-host', 'block': 'nn-48', 'tab': 'mt2', 'sub': 'nn-pp-trade', 'label': 'Kim ngạch xuất khẩu 6 nhóm nông sản cốt lõi (tổng)', 'page': _P},
                          'Chart gốc là tổng kim ngạch tháng (triệu USD, tháng đủ cả 6 nhóm); chu kỳ dùng tăng trưởng 3 tháng so cùng kỳ (yoy3m) của chính tổng này. Thành phần từng nhóm ở thẻ nn-40.'),
    'exp_rice_usd': ({'el': 'nn-40-host', 'block': 'nn-40', 'tab': 'mt2', 'sub': 'nn-pp-trade', 'label': 'Lượng, đơn giá, kim ngạch xuất khẩu (chọn Gạo)', 'page': _P},
                      'Chart gốc là kim ngạch tháng (triệu USD) của nhóm đang chọn, cần chọn Gạo; chu kỳ dùng yoy3m.'),
    'exp_fruit_usd': ({'el': 'nn-40-host', 'block': 'nn-40', 'tab': 'mt2', 'sub': 'nn-pp-trade', 'label': 'Lượng, đơn giá, kim ngạch xuất khẩu (chọn Rau quả)', 'page': _P},
                       'Chart gốc là kim ngạch tháng (triệu USD) của nhóm đang chọn, cần chọn Rau quả; chu kỳ dùng yoy3m. Hải quan không ghi lượng rau quả nên không có đơn giá.'),
    'rice_vn5_wb': ([{'el': 'nn-31-host', 'block': 'nn-31', 'tab': 'mt2', 'sub': 'nn-pp-price', 'label': 'Benchmark theo mặt hàng (chọn Gạo VN 5%)', 'page': _P},
                     {'el': 'nn-43-host', 'block': 'nn-43', 'tab': 'mt2', 'sub': 'nn-pp-trade', 'label': 'Đơn giá xuất khẩu so với benchmark (chọn Gạo)', 'page': _P}],
                    'Chart gốc là giá World Bank bình quân tháng (USD/tấn); chu kỳ dùng yoy3m. Chart gạo chính nn-33 dùng FAO nên số tháng khác (cùng loại gạo, khác nguồn).'),
    'ffpi_cereals': ({'el': 'nn-55-host', 'block': 'nn-55', 'tab': 'mt2', 'sub': 'nn-pp-balance', 'label': 'Chỉ số giá ngũ cốc FAO theo tháng', 'page': _P},
                     'Chart gốc là chỉ số tháng (2014-2016 = 100); chu kỳ dùng yoy3m. Thẻ nn-54 chỉ có FFPI chung một kỳ.'),
    'noaa_oni': ({'el': 'nn-56-host', 'block': 'nn-56', 'tab': 'mt2', 'sub': 'nn-pp-balance', 'label': 'Chỉ số ENSO (ONI) theo tháng', 'page': _P},
                 'Chart gốc và chu kỳ đều là mức ONI (độ C), không biến đổi.'),
    'urea_wb': ([{'el': 'nn-31-host', 'block': 'nn-31', 'tab': 'mt2', 'sub': 'nn-pp-price', 'label': 'Benchmark theo mặt hàng (chọn Urê)', 'page': _P},
                 {'el': 'nn-30-host', 'block': 'nn-30', 'tab': 'mt2', 'sub': 'nn-pp-price', 'label': 'Giá đầu vào quốc tế (chỉ số 100)', 'page': _P}],
                'Chart gốc là giá urê World Bank (USD/tấn; nn-30 là dạng chỉ số 100); chu kỳ dùng yoy3m với dấu kỳ vọng âm và chỉ kiểm định với thay đổi biên gộp.'),
}
for _ind in CONFIG['indicators']:
    if _ind['id'] in SOURCE_CHART:
        _ind['source_chart'], _ind['transform_note'] = SOURCE_CHART[_ind['id']]
