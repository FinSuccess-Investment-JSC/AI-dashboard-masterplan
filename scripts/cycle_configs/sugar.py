"""Cấu hình Chu kỳ ngành Đường. Builder: scripts/sector_cycle_build.py sugar. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu đường nội địa ổn định (~1,9-2,0 triệu tấn/năm) -> sản lượng gần cố định theo diện tích mía; biến động chủ yếu là
GIÁ BÁN (bám giá thế giới ICE #11, thuế/CBPG, đường lậu) và CHI PHÍ MÍA (giá thu mua chốt đầu vụ) -> biên gộp -> LNST (tồn kho trễ 1-2 quý,
vụ ép T11-T3 dồn doanh thu vào Q4-Q2).

Quyết định phương pháp (xem data/raw/cycle/sugar/RESEARCH.md, phần Quyết định):
- Chế độ `momentum` (đã thử `cycle` trước): khi chạy 4 pha, 13 sự kiện chuyển pha trong 2016-2026 (nhiều cặp đảo chiều trong <=6 tháng), toàn bộ
  14 kiểm định chỉ báo -> doanh thu/LNST/biên là 'weak' hoặc 'insufficient' (p_adj >= 0,05, tương quan LNST gần 0) và backtest theo pha
  'weak' ở mọi trạng thái/chân trời. Giá nội địa bị thuế/CBPG/đường lậu chi phối nên giá ICE không điều khiển lợi nhuận đủ chặt để ép 4 pha.
- Chuỗi điều khiển pha = tăng trưởng 3 tháng so cùng kỳ của giá ICE #11 CUỐI THÁNG. Chuỗi gốc đổi định nghĩa: 2015-01..2023-07 chỉ có
  1 quan sát/tháng (đóng cửa ngày cuối tháng), từ 2023-08 mới có ngày dày (trung bình tháng). Để không ghép hai định nghĩa, MỌI tháng đều
  dùng đóng cửa ngày giao dịch cuối tháng (2015-2021 từ ice11_m, 2022+ từ ice11_d). Trung bình tháng ice11_m 2023-08+ không dùng.
- Một view duy nhất "Toàn ngành" (SLS, LSS, KTS, SBT): không đủ >=3 mã/nhóm sau khi tách. QNS (đa ngành: sữa đậu nành, bia, bánh kẹo)
  không đại diện đường nên bị loại khỏi cả rổ tài chính lẫn rổ giá.
- SBT tích hợp + thương mại (cả đường nhập) nên biên gộp SBT không thuần mía; vẫn giữ vì chiếm đa số doanh thu nhóm, ghi chú trong notes.
- Sản lượng NSO có dịch chuyển cấu trúc 2019->2020 và tháng 2022-07/08 sai lệch: chỉ dùng từ 2020-01, theo tổng 12 tháng trượt (theo niên vụ,
  triệt tiêu mùa vụ); không dùng mức tuyệt đối trước 2020.
- Nhập khẩu HS1701 (Comtrade) chỉ đến 2021-11: chỉ để làm ngữ cảnh, kiểm định sẽ báo chưa đủ bằng chứng.
- Giá đường nội địa (VSSA) và giá mía thu mua không có chuỗi công khai: thiếu, ghi ở notes, không dựng proxy giả.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/sugar/series'
_CACHE = {}


def _raw(name: str) -> dict:
    if name not in _CACHE:
        _CACHE[name] = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
    return _CACHE[name]


def _series(name: str) -> list:
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _raw(name)['rows'] if x.get('v') is not None]


def s(name):
    return lambda: _series(name)


def ice_month_end():
    """ICE #11 đóng cửa ngày giao dịch cuối tháng (cent/lb). 2015-01..2021-12: ice11_m (1 quan sát/tháng = cuối tháng);
    2022+: quan sát cuối của từng tháng trong ice11_d. Tháng đang chạy (quan sát cuối chưa tới 5 ngày cuối tháng) bị loại."""
    out = {x['p']: {'p': x['p'], 'v': x['v'], 'known': x['known']} for x in _raw('ice11_m')['rows'] if x['p'] <= '2021-12' and x.get('v') is not None}
    last = {}
    for x in _raw('ice11_d')['rows']:
        if x['p'] >= '2022-01-01' and x.get('v') is not None:
            last[x['p'][:7]] = x
    for p, x in last.items():
        if x['p'] >= A.ce.month_end(p)[:8] + '25':  # có quan sát từ ngày 25 trở đi
            out[p] = {'p': p, 'v': x['v'], 'known': x['known']}
    return [out[p] for p in sorted(out)]


def output_ttm():
    """Sản lượng đường NSO, tổng 12 tháng trượt (nghìn tấn), chỉ từ 2020-01; known = max known 12 tháng cấu thành."""
    rows = [x for x in _series('vn_sugar_output_m') if x['p'] >= '2020-01']
    m = A.to_map(rows)
    out = []
    for x in rows:
        ps = [A.ce.month_add(x['p'], -k) for k in range(12)]
        if all(p in m for p in ps):
            out.append({'p': x['p'], 'v': sum(m[p]['v'] for p in ps), 'known': max(m[p]['known'] for p in ps)})
    return out


CONFIG = {
    'key': 'sugar', 'page': 'Sugar', 'label': 'Đường', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': 'Giá đường thế giới (ICE #11) có chu kỳ, nhưng kiểm định 2019-2026 không thấy giá điều khiển doanh thu, LNST hay biên gộp 4 mã (mọi kiểm định weak/insufficient) và 4 pha cho 13 lần đổi pha ngắn hạn, không có lợi thế rổ. Vì giá nội địa còn chịu thuế, CBPG và đường lậu, trang chỉ theo dõi động lượng giá ICE (tăng tốc/ổn định/chậm lại), không ép 4 pha.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'path': 'data/sugar-financials.json'},
    'fin_cov': 0.75,
    'market': {'path': 'data/raw/cycle/sugar/market.json'},
    'ops': {
        'ice11_me': {
            'label': 'Giá đường thô ICE #11 (đóng cửa cuối tháng)', 'unit': 'US cent/lb', 'scope': 'Toàn ngành đường (SLS, LSS, KTS, SBT)',
            'adapter': ice_month_end, 'source': 'ICE #11 hợp đồng liền kề (qua Wi/Yahoo Finance)',
            'note': 'Mọi tháng dùng giá đóng cửa ngày giao dịch cuối tháng để cùng định nghĩa (2015-2023 chỉ có quan sát cuối tháng). Giá nội địa còn do thuế, CBPG, đường lậu nên bám ICE không hoàn toàn.',
            'phase_note': 'Pha theo giá bán thế giới (ASP), không theo sản lượng: sản lượng mía gần cố định, lợi nhuận nhạy giá và giá mía đầu vụ.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['mill', 'trade'], 'op': 'ice11_me'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'ice11_m', 'label': 'Giá đường thô ICE #11 (cuối tháng)', 'unit': 'US cent/lb', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 0, 'lag_range': [0, 6],
         'adapter': ice_month_end, 'source': 'ICE #11 (qua Wi/Yahoo Finance)', 'source_url': None,
         'note': 'Giả thuyết dẫn dắt: giá bán và biên đi trước 1-2 quý do tồn kho; vai trò do kiểm định quyết định. Chuỗi cuối tháng, cùng định nghĩa 2015-2026.',
         'source_chart': {'el': 'chFastPrice', 'block': 'fast-price', 'tab': 'mt2', 'sub': 'sg-mt2-all', 'label': 'Giá đường thô thế giới (US cent/lb)'},
         'transform_note': 'Chart gốc là giá đóng cửa ngày của 90 phiên gần nhất (SB=F, Yahoo); chu kỳ dùng đóng cửa ngày giao dịch cuối tháng từ 2015, rồi tính tăng trưởng 3 tháng so cùng kỳ.'},
        {'id': 'sugar_wb_m', 'label': 'Giá đường thế giới (World Bank, ISA)', 'unit': 'USD/kg', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': s('sugar_wb_m'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Bình quân tháng, đối chiếu với ICE (độc lập định nghĩa); làm tròn 0,01 USD/kg nên thô.',
         'source_chart': [{'el': 'ch-sugar-cycle-price', 'block': 'sugar-cycle', 'tab': 'mt2', 'sub': 'sg-mt2-world', 'label': 'Giá đường thế giới theo tháng, 2010 đến nay'},
                          {'el': 'chWorldRecent', 'block': 'sugar-04', 'tab': 'mt2', 'sub': 'supply-world', 'label': 'Giá đường thế giới (USD/kg), 24 tháng'}],
         'transform_note': 'Chart gốc vẽ cùng chuỗi World Bank bình quân tháng (chart dài quy đổi cent/lb, chart 24 tháng USD/kg); chu kỳ dùng USD/kg và tính tăng trưởng 3 tháng so cùng kỳ.'},
        {'id': 'brlusd_m', 'label': 'Tỷ giá BRL/USD', 'unit': 'BRL/USD', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 2, 'lag_range': [0, 6],
         'adapter': s('brlusd_m'), 'source': 'NHTW Brazil (BCB SGS 3698)', 'source_url': None,
         'note': 'Real yếu -> nhà máy Brazil bán đường nhiều hơn -> giá USD giảm: tác động ngược chiều lên giá đường và lợi nhuận. Giả thuyết dẫn ICE.'},
        {'id': 'brent_wb', 'label': 'Dầu Brent (proxy parity ethanol)', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 6],
         'formula': 'Brent bình quân tháng làm đại diện parity ethanol-đường của Brazil (dầu cao -> mía chuyển sang ethanol -> cung đường giảm)',
         'adapter': s('brent_wb'), 'source': 'World Bank Pink Sheet', 'source_url': None,
         'note': 'Tác động gián tiếp qua giá ICE; không phải chi phí của nhà máy Việt Nam.'},
        {'id': 'vn_sugar_output_ttm', 'label': 'Sản lượng đường VN (NSO, tổng 12 tháng)', 'unit': 'nghìn tấn', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'targets': ['revenue_yoy'], 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 30,
         'lag_range': [0, 3],
         'formula': 'Tổng sản lượng "Đường kính" NSO 12 tháng liên tiếp, chỉ từ 2020-01 (chuỗi trước 2020 đổi phạm vi); chỉ dùng tăng trưởng, không dùng mức tuyệt đối',
         'adapter': output_ttm, 'source': 'Cục Thống kê (NSO) qua WiData (82085)', 'source_url': None,
         'note': 'Có thể gồm đường luyện từ đường thô nhập; tháng 2022-07/08 sai lệch ngày ghi nhận được làm mượt bằng tổng 12 tháng. Cầu cố định nên ít tín hiệu chu kỳ.'},
        {'id': 'vn_sugar_import_m', 'label': 'Nhập khẩu đường HS1701 (Comtrade)', 'unit': 'nghìn tấn', 'freq': 'M', 'role': 'coincident', 'direction': -1,
         'targets': ['gm_chg'], 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45,
         'lag_range': [0, 3], 'adapter': s('vn_sugar_import_m'), 'source': 'UN Comtrade (HS 1701, tổng đối tác)', 'source_url': None,
         'note': 'Chỉ ngữ cảnh: chuỗi dừng 2021-11 (chưa lấy được 2022-2026) nên không dùng cho pha hiện tại; kiểm định chưa đủ bằng chứng.'},
    ],
    'drivers': [
        {'id': 'd_world', 'stage': 'economic', 'label': 'Giá và cung đường thế giới',
         'text': 'Mùa vụ Brazil/Ấn Độ/Thái, tỷ giá real và parity ethanol-dầu quyết định giá đường thô ICE.', 'indicators': ['brlusd_m', 'brent_wb']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán', 'text': 'Giá bán nội địa bám giá thế giới nhưng bị thuế, CBPG và đường lậu chi phối; chưa có chuỗi giá nội địa công khai.',
         'indicators': ['ice11_m', 'sugar_wb_m']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng và nhập khẩu', 'text': 'Cầu nội địa ổn định; sản lượng theo diện tích mía, phần thiếu bù bằng nhập khẩu (thuế ATIGA, hạn ngạch).',
         'indicators': ['vn_sugar_output_ttm', 'vn_sugar_import_m']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí mía', 'text': 'Giá thu mua chốt đầu vụ là chi phí chính; chưa có chuỗi số công khai.', 'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên = giá bán - giá mía/đường thô nhập. Giả thuyết tồn kho làm biên trễ 1-2 quý so với giá chưa được kiểm định ủng hộ.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu dồn vụ ép T11-T3 (mùa vụ mạnh) nên so cùng kỳ năm trước.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7, 'npat_min_base': 10},
    'sources': {
        'operating': 'ICE #11 (Wi/Yahoo), World Bank Pink Sheet, NHTW Brazil (BCB), Cục Thống kê (NSO) qua WiData, UN Comtrade',
        'prices': 'Yahoo Finance (giá cổ phiếu), ICE #11',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/sugar-financials.json',
    },
    'notes': [
        'Kiểm định npat_yoy bỏ quý có nền LNST cùng kỳ < 10 tỷ đồng (2020Q2: nền 3,2 tỷ, +9094% là outlier làm tương quan nhạy); chỉ áp cho kiểm định, số tăng trưởng hiển thị ở fin giữ nguyên.',
        'BCTC bắt đầu 2019Q1: chu kỳ 2015-2018 chưa có phần lợi nhuận.',
        'QNS (đa ngành: sữa đậu nành, bia, bánh kẹo) bị loại khỏi rổ; còn 4 mã SLS, LSS, KTS, SBT nên rổ nhỏ, thanh khoản SLS/KTS/LSS thấp.',
        'SBT tích hợp + thương mại: biên gộp không thuần mía.',
        'Thiếu: giá đường nội địa (VSSA, đ/kg), giá thu mua mía theo niên vụ, hạn ngạch TRQ và đường lậu (chưa có chuỗi số công khai).',
        'Nhập khẩu Comtrade dừng 2021-11; sản lượng NSO chỉ dùng từ 2020.',
    ],
}
