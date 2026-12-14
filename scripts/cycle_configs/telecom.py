"""Cấu hình Chu kỳ ngành Viễn thông (chế độ momentum). Builder: scripts/sector_cycle_build.py telecom. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: dân số/thu nhập/số hóa -> thuê bao + ARPU + giá cước -> doanh thu dịch vụ (thuê bao định kỳ, ít nhạy chu kỳ) -> biên
(chi phí cố định cao: khấu hao mạng, thuê trạm, tần số) -> LNST -> dòng tiền (capex 5G, cáp quang) -> cổ phiếu.
Ba nhà mạng lớn (Viettel, VNPT, MobiFone) không niêm yết; nhóm niêm yết là FOX (cáp quang cố định), CTR (xây lắp + TowerCo cho Viettel),
VGI (nhà mạng ở nước ngoài). Doanh thu ngành tăng đều, không có pha co hẹp => chế độ `momentum`, không ép 4 pha.

Giới hạn dữ liệu (hiển thị trung thực):
- Không có chuỗi THÁNG liên tục cấp ngành (doanh thu, ARPU, thuê bao). Chuỗi vận hành điều khiển là doanh thu QUÝ của FOX + CTR (BCTC),
  đưa vào builder (nhận chuỗi tháng) bằng cách gán mức bình quân tháng của quý (doanh thu quý / 3) cho cả 3 tháng của quý. Đây là số quý,
  KHÔNG phải số tháng thật: chỉ các tháng cuối quý (3, 6, 9, 12) có g3 đúng bằng tăng trưởng quý so cùng quý năm trước; tháng 1-2 của quý
  là giá trị pha trộn hai quý (gắn cờ), không dùng để suy luận.
- NSO công bố doanh thu viễn thông chỉ có 6 quý 2025-2026 (lần đầu): làm đối chiếu, KHÔNG làm chỉ báo chính.
- Chuỗi tháng của Bộ (băng rộng di động) chỉ 10 điểm rải rác: chỉ hiển thị.
Dữ liệu thô: data/raw/cycle/telecom/series/*.json (từ data/telecom-financials.json và nguồn công khai); BCTC: data/telecom-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/telecom/series'

SHOCK_Q = {'2020Q1': 'Covid-19: giãn cách quý 1-2/2020', '2020Q2': 'Covid-19: giãn cách quý 1-2/2020',
           '2021Q3': 'Covid-19 đợt 4: giãn cách phía Nam', '2021Q4': 'Covid-19 đợt 4: mở cửa trở lại'}
MIDQ = 'Giữa quý: g3 pha trộn hai quý (số quý chia đều 3 tháng), không dùng để suy luận; chỉ tháng cuối quý là số quý thật'


def _load(name):
    return json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))


def _qend(q):
    return f'{q[:4]}-{int(q[5]) * 3:02d}'


def _q_rows(name):
    """Chuỗi quý -> chuỗi tháng: giá trị đặt tại THÁNG CUỐI QUÝ, các tháng khác không có dòng (không nội suy)."""
    d = _load(name)
    out = []
    for x in d['rows']:
        if x['v'] is None:
            continue
        row = {'p': _qend(x['p']), 'v': x['v'], 'known': x.get('known')}
        if x['p'] in SHOCK_Q:
            row['flag'] = SHOCK_Q[x['p']]
        out.append(row)
    return out


def ind_q(name):
    return lambda: _q_rows(name)


def ind_m(name):
    def f():
        return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _load(name)['rows']]
    return f


def ind_mob_bb():
    rows = ind_m('mob_bb')()
    for x in rows:
        if x['p'] == '2026-07':
            x['flag'] = 'Nhảy 110,5 (2026-04) -> 131,7 (2026-07) khả nghi khác định nghĩa nguồn; giữ nguyên, chưa kiểm'
    return rows


def ind_nso():
    return [{'p': _qend(x['p']), 'v': x['v'], 'known': x.get('known')} for x in _load('nso_rev_yoy')['rows'] if x['v'] is not None]


def op_domestic_rev():
    """Doanh thu quý FOX + CTR (tỷ đồng) chia đều 3 tháng của quý; known = ngày công bố quý (max hai mã)."""
    fox = {x['p']: x for x in _load('fox_rev')['rows'] if x['v'] is not None}
    ctr = {x['p']: x for x in _load('ctr_rev')['rows'] if x['v'] is not None}
    out = []
    for q in sorted(set(fox) & set(ctr)):
        v = (fox[q]['v'] + ctr[q]['v']) / 3
        kn = max(fox[q]['known'], ctr[q]['known'])
        y, m3 = int(q[:4]), int(q[5]) * 3
        for k in (m3 - 2, m3 - 1, m3):
            row = {'p': f'{y}-{k:02d}', 'v': v, 'known': kn}
            fl = [SHOCK_Q[q]] if q in SHOCK_Q else []
            if k != m3:
                fl.append(MIDQ)
            if fl:
                row['flag'] = '; '.join(fl)
            out.append(row)
    return out


CONFIG = {
    'key': 'telecom', 'page': 'Vien-thong', 'label': 'Viễn thông', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': ('Viễn thông là dịch vụ thuê bao thiết yếu: doanh thu ngành (NSO) tăng 5-8% mỗi quý 2025-2026 và doanh thu FOX/CTR tăng gần như liên tục, '
                    'không có pha co hẹp doanh thu để gán 4 pha. Thuê bao di động đã bão hòa; tăng trưởng đến từ băng rộng cố định, 5G và B2B. '
                    'Lợi nhuận niêm yết biến động theo mô hình riêng từng mã (FOX cáp quang, CTR thầu xây lắp/TowerCo theo ngân sách capex Viettel, VGI '
                    'nhà mạng nước ngoài chịu tỷ giá). Vì vậy chỉ theo dõi động lượng vận hành (tăng tốc/ổn định/chậm lại).'),
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 2, 'band_g': 0.02, 'band_d': 0.03},
    'fin': {'path': 'data/telecom-financials.json'},
    'market': {'path': 'data/raw/cycle/telecom/market.json'},
    'tickers': ['FOX', 'CTR', 'VGI'],
    'ops': {
        'tel_domestic_rev': {
            'label': 'Doanh thu quý FOX + CTR (nhà mạng cố định và hạ tầng trong nước)', 'unit': 'tỷ đồng/tháng (bình quân quý)',
            'scope': 'Hai doanh nghiệp viễn thông niêm yết hoạt động trong nước (loại VGI vì doanh thu ở nước ngoài, chịu tỷ giá)',
            'adapter': op_domestic_rev,
            'source': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData): FOX + CTR',
            'note': ('Doanh thu quý chia đều 3 tháng (số quý, không phải số tháng thật; không nội suy). Chỉ tháng cuối quý (3/6/9/12) có g3 đúng bằng '
                     'tăng trưởng quý so cùng quý năm trước; tháng 1-2 của quý là số pha trộn hai quý (gắn cờ). Là chỉ báo cấp doanh nghiệp niêm yết thay '
                     'cho cấp ngành vì không có chuỗi tháng/quý liên tục của toàn ngành. CTR chịu ảnh hưởng ngân sách capex của Viettel và có phần '
                     'xây lắp nội bộ; FOX là cáp quang cố định.'),
            'phase_note': 'Chế độ momentum: chỉ đo tăng tốc/chậm lại của tăng trưởng doanh thu quý so cùng kỳ (lag 3 tháng = 1 quý), không gán pha chu kỳ.'},
    },
    'views': {
        'all': {'label': 'Viễn thông niêm yết (FOX, CTR, VGI)', 'color': '#2938A8', 'tickers': ['FOX', 'CTR', 'VGI'], 'op': 'tel_domestic_rev'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'fox_rev_yoy', 'source_chart': [{'el': 'vt-fin-pnl-host', 'block': 'vt-fin-pnl', 'tab': 'mt14', 'sub': 'fin', 'label': 'Doanh thu và lợi nhuận theo nhóm mô hình (nhóm Internet cố định = FOX)'}, {'block': 'vt-fx-fox-scope', 'tab': 'mt2', 'sub': 'fixed', 'label': 'FOX: doanh thu theo phạm vi báo cáo'}], 'transform_note': 'Chart gốc vẽ doanh thu quý theo nhóm mô hình (nhóm Internet cố định = FOX, tỷ đồng; có chế độ so cùng kỳ) và doanh thu FOX theo năm; chu kỳ dùng doanh thu quý FOX đặt tại tháng cuối quý, tăng trưởng so cùng quý năm trước (yoy).', 'label': 'Doanh thu quý FOX (FPT Telecom)', 'unit': 'tỷ đồng/quý', 'freq': 'Q', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 3],
         'adapter': ind_q('fox_rev'), 'source': 'BCTC hợp nhất quý FOX (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Internet cáp quang, truyền hình, dữ liệu. Là cấu phần của doanh thu rổ nên tương quan với doanh thu rổ mang tính cơ học, không phải bằng chứng dẫn dắt.'},
        {'id': 'ctr_rev_yoy', 'source_chart': [{'el': 'vt-fin-pnl-host', 'block': 'vt-fin-pnl', 'tab': 'mt14', 'sub': 'fin', 'label': 'Doanh thu và lợi nhuận theo nhóm mô hình (nhóm hạ tầng & TowerCo = CTR)'}, {'block': 'vt-tw-seg', 'tab': 'mt2', 'sub': 'tower', 'label': 'CTR: doanh thu theo mảng'}], 'transform_note': 'Chart gốc vẽ doanh thu quý theo nhóm mô hình (nhóm hạ tầng & TowerCo = CTR) và doanh thu CTR theo mảng, theo năm; chu kỳ dùng doanh thu quý CTR tại tháng cuối quý, yoy.', 'label': 'Doanh thu quý CTR (xây lắp, TowerCo)', 'unit': 'tỷ đồng/quý', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 3],
         'adapter': ind_q('ctr_rev'), 'source': 'BCTC hợp nhất quý CTR (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Giả thuyết kinh tế: phản ánh ngân sách xây lắp/capex hạ tầng của nhà mạng (Viettel), có thể đi trước doanh thu dịch vụ; vai trò chỉ là giả thuyết, kiểm định quyết định. Cũng là cấu phần của rổ.'},
        {'id': 'fox_capex', 'source_chart': {'el': 'vt-fin-capex-host', 'block': 'vt-fin-capex', 'tab': 'mt14', 'sub': 'fin', 'label': 'CAPEX theo nhóm mô hình'}, 'transform_note': 'Chart gốc vẽ CAPEX quý (tiền chi mua sắm TSCĐ, LCTT) theo nhóm mô hình, có chế độ so cùng kỳ; chu kỳ dùng CAPEX quý FOX tại tháng cuối quý, yoy.', 'label': 'Capex quý FOX (chi mua sắm TSCĐ)', 'unit': 'tỷ đồng/quý', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 6],
         'adapter': ind_q('fox_capex'), 'source': 'BCTC hợp nhất quý FOX, lưu chuyển tiền tệ (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Chu kỳ đầu tư mạng cáp quang; giả thuyết đi trước doanh thu và nén dòng tiền. Thiếu một số quý đầu mẫu.'},
        {'id': 'fox_gm', 'source_chart': {'el': 'vt-fin-margin-host', 'block': 'vt-fin-margin', 'tab': 'mt14', 'sub': 'fin', 'label': 'Biên lợi nhuận theo thời gian'}, 'transform_note': 'Chart gốc vẽ biên gộp theo nhóm mô hình (chọn FOX) ở chế độ năm hoặc TTM; chu kỳ dùng biên gộp QUÝ của FOX (mức, %), không phải TTM.', 'label': 'Biên gộp quý FOX', 'unit': '%', 'freq': 'Q', 'role': 'coincident', 'direction': 1, 'transform': 'level',
         'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [0, 3], 'adapter': ind_q('fox_gm'),
         'source': 'BCTC hợp nhất quý FOX (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Lợi nhuận gộp / doanh thu thuần; đo áp lực chi phí khấu hao và thuê hạ tầng. Biên giảm về 43,4% ở 2026Q3 theo số công bố.'},
        {'id': 'nso_rev_yoy', 'label': 'Doanh thu viễn thông toàn ngành, so cùng kỳ (NSO, công bố lần đầu)', 'unit': '% so cùng kỳ', 'freq': 'Q',
         'role': 'coincident', 'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 6,
         'lag_range': [0, 3], 'adapter': ind_nso, 'source': 'Cục Thống kê (NSO) báo cáo KT-XH quý, số ước tính lần đầu (tổng hợp từ báo cáo/thông cáo)', 'source_url': None,
         'note': 'Chỉ 6 quý (2025Q1, 2025Q3 - 2026Q3), thiếu 2025Q2 và mọi quý trước 2025; dùng làm đối chiếu, không đủ để kiểm định. Số lấy qua tổng hợp, chưa đối chiếu bản gốc nso.gov.vn; chỉ dùng tốc độ tăng lần đầu, không ghép mức giữa các vintage.'},
        {'id': 'mob_bb', 'source_chart': {'block': 'vt-gr-netadd', 'tab': 'mt2', 'sub': 'market', 'label': 'Thuê bao tăng thêm ròng trong năm'}, 'transform_note': 'Chart gốc lấy thuê bao băng rộng di động cuối năm và vẽ chênh lệch hai năm liền kề (triệu); chu kỳ dùng điểm tháng rải rác 2020-2026 ở mức (triệu thuê bao).', 'label': 'Thuê bao băng rộng di động (Bộ TT&TT / Bộ KH&CN)', 'unit': 'triệu thuê bao', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 30, 'lag_range': [0, 6],
         'adapter': ind_mob_bb, 'source': 'Bộ TT&TT / Bộ KH&CN; Trung tâm WTO; VietNamNet; VnEconomy (công bố rải rác)', 'source_url': None,
         'note': 'Chỉ 10 điểm tháng rải rác 2020-06..2026-07 nên chỉ hiển thị, không kiểm định. Thuê bao di động giảm ~8% so cùng kỳ từ T9/2026 do chuẩn hóa thuê bao (TT08/2026): nhiễu cấu trúc, không phải cầu.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Số hóa, thu nhập và chính sách', 'text': 'Dân số, thu nhập, nhu cầu dữ liệu và chính sách (chuẩn hóa thuê bao, tần số, 5G) quyết định cầu viễn thông - dịch vụ thuê bao thiết yếu.',
         'indicators': ['nso_rev_yoy', 'mob_bb']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Thuê bao, băng rộng và doanh thu dịch vụ', 'text': 'Doanh thu theo thuê bao định kỳ (băng rộng cố định, di động, B2B); tăng trưởng đến từ băng rộng, 5G, không từ thêm SIM.',
         'indicators': ['fox_rev_yoy']},
        {'id': 'd_capex', 'stage': 'cost', 'label': 'Vòng đầu tư mạng', 'text': 'Capex cáp quang/5G và xây lắp trạm (CTR) là chi phí cố định lớn, đi trước doanh thu và khấu hao về sau.',
         'indicators': ['fox_capex', 'ctr_rev_yoy']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Khấu hao mạng, thuê hạ tầng và cạnh tranh giá cước quyết định biên gộp; doanh thu tăng đều nhưng biên có thể giảm.', 'indicators': ['fox_gm']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu tăng đều; LNST nhạy với biên, chi phí tài chính và tỷ giá (VGI).', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'BCTC quý FOX, CTR (VNDirect finfo, hiển thị là WiData); NSO - doanh thu viễn thông quý (đối chiếu); Bộ TT&TT/KH&CN - thuê bao băng rộng di động',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/telecom-financials.json',
    },
    'notes': [
        'Không đưa tổng doanh thu FOX + CTR + VGI làm chỉ báo: nó đồng nhất với doanh thu rổ (r = 1), kiểm định sẽ cho kết quả "supported" giả. Với FOX và CTR (cấu phần của rổ) tương quan vẫn mang tính cơ học một phần.',
        'Chế độ momentum: không gán pha và không có sự kiện A/B; chỉ động lượng vận hành, chỉ báo và kiểm định.',
        'Chuỗi vận hành là doanh thu QUÝ FOX + CTR chia đều 3 tháng (builder nhận chuỗi tháng): chỉ tháng cuối quý là số quý thật; tháng 1-2 là số pha trộn, gắn cờ.',
        'Chỉ báo quý được đặt tại tháng cuối quý (không nội suy): số "tháng thiếu" trong data_quality.gaps là hai tháng đầu mỗi quý, không phải dữ liệu bị mất.',
        'Nhà mạng chính (Viettel, VNPT, MobiFone) không niêm yết nên không có trong rổ; chỉ có số năm trong data/telecom-industry.json.',
        'Rổ chỉ 3 mã (FOX, CTR, VGI) có BCTC quý đủ: kết luận thống kê yếu; CTR là nhà thầu của Viettel, VGI kinh doanh ở nước ngoài (tỷ giá, chuyển từ lỗ sang lãi).',
        'Các mã dịch vụ/thiết bị nhỏ (TTN, VTC, ABC, SGT, ELC, ICT, POT, MFS) có doanh thu lệch pha theo dự án và thanh khoản thấp: không đưa vào rổ.',
        'Thuê bao di động giảm từ T9/2026 do chuẩn hóa thuê bao (TT08/2026) là nhiễu cấu trúc, không phải cầu.',
        'Doanh thu NSO bị hiệu chỉnh giữa các vintage; chỉ dùng tốc độ tăng công bố lần đầu.',
        'Covid-19 (2020Q1-Q2, 2021Q3-Q4) gắn cờ, giữ nguyên số thật.',
    ],
}
