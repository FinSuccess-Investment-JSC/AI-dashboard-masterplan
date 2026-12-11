"""Cấu hình Chu kỳ ngành Xây dựng - Đầu tư công. Builder: scripts/sector_cycle_build.py construction. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: vốn NSNN thực hiện (giải ngân đầu tư công) + tín dụng xây dựng + đầu tư tư nhân/BĐS -> hợp đồng mới, tạm ứng khách hàng (backlog)
-> khối lượng thi công (doanh thu ghi nhận theo tiến độ) -> biên gộp (nhựa đường, thép, xi măng, nhân công, lãi vay) -> LNST và vốn lưu động.
Pha điều khiển bởi vốn đầu tư thực hiện từ NSNN (NSO, tháng, yoy 3 tháng); backlog/tín dụng/GDP xây dựng là lớp giải thích được kiểm định.

PHẠM VI: chỉ nhà thầu xây lắp/hạ tầng (CTD, HBC, VCG, FCN, DPG, C4G, LCG) và BOT/thu phí (HHV, CII, HUT). Vật liệu xây dựng (HT1, BCC, VLB, KSB, DHA, PLC, VGC)
thuộc ngành khác (khóa construction_materials) và bị loại ở đây dù cùng file BCTC.
Dữ liệu thô do scout chép: data/raw/cycle/construction/series/*.json (đọc trực tiếp, không ghép chuỗi khác định nghĩa).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/construction/series'
TICKERS = ['CTD', 'HBC', 'VCG', 'FCN', 'DPG', 'C4G', 'LCG', 'HHV', 'CII', 'HUT']
CONTRACTORS = ['CTD', 'HBC', 'VCG', 'FCN', 'DPG', 'C4G', 'LCG']

# Cờ ngoại lệ (KHÔNG xóa số): giãn cách Covid-19 làm công trường đình trệ.
PUB_INV_FLAGS = {
    '2020-04': 'Giãn cách xã hội toàn quốc (Covid-19)',
    '2021-07': 'Giãn cách TP.HCM và phía Nam (Covid-19)', '2021-08': 'Giãn cách TP.HCM và phía Nam (Covid-19)',
    '2021-09': 'Giãn cách TP.HCM và phía Nam (Covid-19)',
}
CREDIT_FLAGS = {
    '2026-09': 'Giảm 10,4% so tháng trước (từ nguồn NSO/NHNN công khai), chưa đối chiếu được nguyên nhân: có thể điều chỉnh phân loại ngành; giữ nguyên số công bố',
}


def _series(name):
    return json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))


def _monthly(name, flags=None):
    rows = _series(name)['rows']
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known'), **({'flag': flags[x['p']]} if flags and x['p'] in flags else {})} for x in rows]


GDP_REAL_BREAK_YEAR = '2026'


def _q_to_month(p):
    """'2024Q3' -> '2024-09' (tháng cuối quý). Chuỗi quý đặt tại tháng cuối quý, các tháng khác để trống (không nội suy)."""
    return f"{p[:4]}-{int(p[5]) * 3:02d}"


def _quarterly(name):
    return [{'p': _q_to_month(x['p']), 'v': x['v'], 'known': x.get('known')} for x in _series(name)['rows']]


def op_pub_inv():
    return _monthly('pub_inv', PUB_INV_FLAGS)


def ind_credit():
    return _monthly('credit_construction', CREDIT_FLAGS)


def ind_cement():
    return _monthly('cement_output')


def ind_asphalt():
    return _monthly('asphalt_shfe')


def ind_backlog():
    """Người mua trả tiền trước (ngắn + dài hạn) cuối quý của 7 nhà thầu - proxy backlog đã khởi công; tồn kho, đặt tại tháng cuối quý."""
    return _quarterly('contractor_backlog_adv')


def ind_gdp_construction():
    """GDP xây dựng giá so sánh: nguồn là LŨY KẾ từ đầu năm -> tách lẻ quý = lũy kế quý này - lũy kế quý trước cùng năm. Q1 = lũy kế Q1."""
    rows = _series('gdp_construction_real')['rows']
    cum = {x['p']: x for x in rows}
    out = []
    for x in rows:
        y, q = x['p'][:4], int(x['p'][5])
        if q == 1:
            v = x['v']
        else:
            prev = cum.get(f'{y}Q{q - 1}')
            v = None if prev is None else x['v'] - prev['v']
        row = {'p': _q_to_month(x['p']), 'v': v, 'known': x.get('known')}
        if y >= GDP_REAL_BREAK_YEAR:
            # Lũy kế 2026 của Wi đã sang năm gốc mới trong khi 2025 trở về trước còn năm gốc cũ: YoY 58-64% là nhân tạo. Giữ dòng, đặt v=None (không 0, không nội suy).
            row['v'] = None
            row['flag'] = 'Gãy năm gốc: chuỗi giá so sánh Wi nhảy +58-64% so cùng kỳ từ 2026Q1, không so được với 2025 trở về trước; số gốc vẫn ở data/raw/cycle/construction/series/gdp_construction_real.json'
        out.append(row)
    return out


def sensitivity_ex_ctd():
    """Độ nhạy: backlog (người mua trả trước) tổng và tăng trưởng YoY có/không CTD; doanh thu composite. Đọc từ BCTC, không ghi vào dashboard."""
    fin = json.loads((ROOT / 'data/construction-financials.json').read_text(encoding='utf-8'))
    per = fin['periods']
    D = fin['data']

    def tot(tickers, item_list, q):
        i = per.index(q)
        vals = []
        for t in tickers:
            s = 0.0
            for it in item_list:
                a = (D.get(t, {}).get(it) or [None] * len(per))[i]
                s += a or 0.0
            vals.append(s)
        return sum(vals)

    res = {}
    for label, tk in (('all7', CONTRACTORS), ('ex_ctd', [t for t in CONTRACTORS if t != 'CTD'])):
        res[label] = {q: {'adv': tot(tk, ['adv_customers', 'adv_customers_lt'], q), 'rev': tot(tk, ['revenue'], q)} for q in per}
    return res


CONFIG = {
    'key': 'construction', 'page': 'Xay-dung', 'label': 'Xây dựng - Đầu tư công', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Doanh thu nhà thầu theo ngân sách đầu tư công và chu kỳ BĐS có biên độ rõ (giảm 2022-2023, hồi phục 2024-2026, backlog CTD/FCN/LCG tăng mạnh 2025-2026); không phải ngành tăng trưởng cấu trúc đều.',
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'path': 'data/construction-financials.json'},
    'market': {'path': 'data/raw/cycle/construction/market.json'},
    'tickers': TICKERS,
    'ops': {
        'pub_inv': {
            'label': 'Vốn đầu tư thực hiện từ NSNN', 'unit': 'tỷ VND/tháng', 'scope': 'Đầu tư công toàn quốc (ngân sách Nhà nước)', 'adapter': op_pub_inv,
            'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'Chuỗi có mùa vụ mạnh (Tết, dồn cuối năm): dùng tăng trưởng tổng 3 tháng cùng kỳ. Số tháng gần nhất thường được NSO điều chỉnh; known là ngày công bố ước tính lần đầu. Tháng 2018 (trừ 01/2018) không có số.',
            'phase_note': 'Pha theo tăng trưởng vốn NSNN thực hiện 3 tháng (giá hiện hành, gồm lạm phát xây dựng); lợi nhuận nhà thầu trễ 2-6 quý so với giải ngân. Pha mô tả nhịp giải ngân danh nghĩa, chưa phải dự báo lợi nhuận hay giá cổ phiếu: xem tab Kiểm định để biết mức bằng chứng.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành (10 mã)', 'color': '#2938A8', 'groups': ['civil', 'infra', 'bot'], 'op': 'pub_inv'},
        'contractor': {'label': 'Nhà thầu xây lắp (7 mã)', 'color': '#59C5C8', 'groups': ['civil', 'infra'], 'op': 'pub_inv'},
        'infra': {'label': 'Hạ tầng giao thông (5 mã)', 'color': '#c29100', 'groups': ['infra'], 'op': 'pub_inv'},
        'bot': {'label': 'BOT & thu phí (3 mã)', 'color': '#8a5cf5', 'groups': ['bot'], 'op': 'pub_inv', 'no_phase': True,
                'reason': 'Doanh thu BOT/thu phí theo lưu lượng xe và giá vé, không theo giải ngân; chưa có chuỗi lưu lượng đủ dài nên không gán pha. Vốn NSNN chỉ hiển thị tham khảo.'},
    },
    'view_order': ['all', 'contractor', 'infra', 'bot'],
    'indicators': [
        {'id': 'pub_inv', 'label': 'Vốn đầu tư thực hiện từ NSNN', 'unit': 'tỷ VND/tháng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all', 'contractor', 'infra'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 12],
         'adapter': op_pub_inv, 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'source_chart': [{'el': 'chPubInv', 'block': 'xd-40', 'tab': 'mt2', 'sub': 'mt2-xd-infra', 'label': 'Vốn NSNN thực hiện theo tháng'}, {'el': 'chPubYtd', 'block': 'xd-41', 'tab': 'mt2', 'sub': 'mt2-xd-infra', 'label': 'Vốn NSNN lũy kế theo năm'}],
         'transform_note': 'Chart gốc vẽ cột tháng Trung ương + địa phương (nghìn tỷ) và lũy kế theo năm; chu kỳ dùng tổng 3 tháng so cùng kỳ (yoy3m). Số là bản hiện hành (NSO có điều chỉnh) trong khi known = ngày công bố lần đầu.',
         'note': 'Biến điều khiển pha. Nhà nước là bên trả tiền chính của nhóm hạ tầng; doanh thu nhà thầu ghi nhận theo tiến độ nên trễ so với giải ngân.'},
        {'id': 'credit_construction', 'label': 'Dư nợ tín dụng ngành xây dựng', 'unit': 'tỷ VND', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all', 'contractor', 'infra'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 9],
         'source_chart': {'el': 'chCredit', 'block': 'xd-30', 'tab': 'mt2', 'sub': 'mt2-xd-market', 'label': 'Dư nợ tín dụng xây dựng'},
         'transform_note': 'Chart gốc vẽ mức dư nợ cuối tháng (nghìn tỷ); chu kỳ dùng YoY dư nợ. Chart ghi chú điểm 09/2026 giảm so tháng trước.',
         'adapter': ind_credit, 'source': 'Ngân hàng Nhà nước (qua WiData) và số công khai NSO/NHNN cho tháng gần nhất', 'source_url': None,
         'note': 'Tồn kho cuối tháng (không phải dòng). Điểm 09/2026 giảm 10,4% so tháng trước nên chỉ báo ở trạng thái partial.'},
        {'id': 'contractor_backlog_adv', 'label': 'Người mua trả tiền trước, 7 nhà thầu', 'unit': 'tỷ VND', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all', 'contractor'], 'status': 'proxy', 'known_lag_days': 45, 'lag_range': [0, 6],
         'source_chart': {'el': 'xd-fin-balances-host', 'block': 'xd-fin-balances', 'tab': 'mt14', 'sub': 'pf-sec-cash', 'label': 'Phải thu, ứng trước, tồn kho (dòng Người mua trả tiền trước)'},
         'transform_note': 'Chart gốc vẽ số dư theo nhóm hoặc mã đang chọn; chu kỳ cộng 7 nhà thầu (chọn civil + infra) rồi YoY. Là tạm ứng của chủ đầu tư, không phải backlog hợp đồng.',
         'adapter': ind_backlog,
         'formula': 'tổng (13130 người mua trả tiền trước ngắn hạn + 13311 dài hạn) cuối quý của CTD, HBC, VCG, FCN, DPG, C4G, LCG; chỉ giữ quý đủ 7 mã; đặt tại tháng cuối quý',
         'source': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Proxy backlog đã khởi công; gồm tạm ứng khách hàng BĐS của VCG/LCG/DPG. CTD chiếm tỷ trọng lớn (xem độ nhạy trong meta).'},
        {'id': 'cement_output', 'label': 'Sản lượng xi măng', 'unit': 'triệu tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all', 'contractor', 'infra'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ind_cement, 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Chỉ báo khối lượng xây dựng đồng pha (thuộc nhóm VLXD, dùng chung). Chart gốc (chCement) nằm ở trang Vật liệu xây dựng, không có trên trang Xây dựng nên không gắn source_chart.'},
        {'id': 'gdp_construction', 'label': 'GDP xây dựng (giá so sánh, quý lẻ)', 'unit': 'tỷ VND/quý', 'freq': 'Q', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy', 'season': True, 'views': ['all', 'contractor'], 'status': 'partial', 'known_lag_days': 6, 'lag_range': [0, 3],
         'source_chart': {'el': 'chGdpCons', 'block': 'xd-31', 'tab': 'mt2', 'sub': 'mt2-xd-market', 'label': 'GDP xây dựng lũy kế, giá hiện hành'},
         'transform_note': 'Chart gốc vẽ YoY lũy kế theo giá hiện hành (từ 2025, sơ bộ); chu kỳ dùng quý lẻ theo giá so sánh rồi YoY. Hai định nghĩa khác nhau, không so trực tiếp. Quý 2026 bỏ vì Wi gãy năm gốc.',
         'adapter': ind_gdp_construction, 'source': 'Cục Thống kê (NSO) qua WiData', 'source_url': None,
         'formula': 'GDP xây dựng lũy kế quý này - lũy kế quý trước cùng năm (Q1 giữ nguyên); một vintage Wi nhất quán, không ghép bản NSO công khai',
         'note': 'Giá trị tăng thêm toàn ngành xây dựng quốc gia, đồng pha với doanh thu nhà thầu. Các quý 2026 để trống vì chuỗi giá so sánh Wi gãy năm gốc (YoY 58-64% là nhân tạo); chuỗi hiệu lực đến 2025Q4.'},
        {'id': 'asphalt_shfe', 'label': 'Nhựa đường (SHFE, hợp đồng chính)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'coincident', 'direction': -1,
         'target_directions': {'gm_chg': -1, 'npat_yoy': -1}, 'targets': ['gm_chg', 'npat_yoy'],
         'transform': 'yoy', 'season': False, 'views': ['contractor', 'infra'], 'status': 'proxy', 'known_lag_days': 0, 'lag_range': [0, 3],
         'source_chart': {'el': 'chBasket', 'block': 'xd-72', 'tab': 'mt2', 'sub': 'mt2-xd-infra', 'label': 'Rổ giá vật liệu nhà thầu đường (đường Nhựa đường)'},
         'transform_note': 'Chart gốc vẽ chỉ số 2024 = 100 của nhựa đường cùng đá, xi măng, thép; chu kỳ dùng YoY giá SHFE cuối tháng. Chart có điểm tháng đang chạy, chu kỳ bỏ.',
         'adapter': ind_asphalt, 'formula': 'giá thanh toán hợp đồng nhựa đường có OI lớn nhất, phiên giao dịch cuối tháng (SHFE, CNY/tấn); proxy, không phải giá nội địa', 'source': 'Sở Giao dịch Hợp đồng tương lai Thượng Hải (SHFE)', 'source_url': None,
         'note': 'Proxy chi phí đầu vào hạ tầng giao thông (giá TQ, không phải giá nhựa đường nội địa); chỉ từ 10/2023 nên chưa đủ quý để kiểm định.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Vốn đầu tư công và tín dụng', 'text': 'Giải ngân vốn NSNN và tín dụng xây dựng quyết định dòng tiền chủ đầu tư; BĐS/KCN tư nhân bổ sung cầu dân dụng.',
         'indicators': ['pub_inv', 'credit_construction']},
        {'id': 'd_backlog', 'stage': 'volume', 'label': 'Tạm ứng của người mua (proxy backlog)', 'text': 'Tạm ứng của chủ đầu tư (người mua trả tiền trước) là proxy của hợp đồng mới, chuyển thành khối lượng thi công sau 2-6 quý; không phải giá trị backlog hợp đồng công bố.',
         'indicators': ['contractor_backlog_adv']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Khối lượng thi công', 'text': 'Sản lượng xi măng và GDP xây dựng phản ánh khối lượng công trình đồng thời.',
         'indicators': ['cement_output', 'gdp_construction']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí đầu vào', 'text': 'Nhựa đường, thép, xi măng, nhân công và lãi vay quyết định biên gộp (hợp đồng thường giá cố định, nhà thầu gánh rủi ro giá).',
         'indicators': ['asphalt_shfe']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên gộp nhà thầu thấp (5-10%), nhạy với giá vật liệu và tiến độ giải phóng mặt bằng.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu, LNST và vốn lưu động', 'text': 'Doanh thu theo tiến độ; LNST và dòng tiền bị chi phối bởi phải thu chủ đầu tư và tạm ứng.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 12], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - vốn đầu tư thực hiện từ NSNN, sản lượng xi măng, GDP xây dựng; Ngân hàng Nhà nước - dư nợ tín dụng xây dựng',
        'prices': 'Sở Giao dịch Hợp đồng tương lai Thượng Hải (SHFE) - nhựa đường',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/construction-financials.json; chỉ nhóm civil, infra, bot',
    },
    'meta_notes': [
        'Chỉ báo điều khiển pha: vốn NSNN thực hiện (NSO, tháng, yoy 3 tháng). Doanh thu và LNST nhà thầu là xác nhận (trễ 2-6 quý), nằm ở bảng quý, không điều khiển pha.',
        'Không dùng doanh thu 7 nhà thầu làm chỉ báo riêng: trùng với bảng tài chính quý của dashboard.',
        'Độ nhạy khi bỏ CTD (data/raw/cycle/construction/sensitivity_ex_ctd.json): backlog 7 mã 2026Q3 tăng 49,3% YoY, bỏ CTD còn 31,1%; doanh thu quý 2026Q3 tăng 29,3% còn 11,5%. Số pha và số sự kiện không đổi (9 sự kiện, pha hiện tại Mở rộng) và mọi kiểm định vẫn ở mức Yếu, nên kết luận định tính không phụ thuộc CTD nhưng mức tăng trưởng gần đây phụ thuộc nhiều vào CTD.',
        'Giải ngân đầu tư công % kế hoạch (Bộ Tài chính) chưa có chuỗi lịch sử đủ dài nên chưa đưa vào.',
    ],
    'notes': [
        'CTD niên độ 1/7-30/6 nhưng quý lấy theo nhãn quý dương lịch của BCTC quý.',
        'VCG, DPG, LCG, HHV, CII, HUT là mã mixed (kèm BĐS, thủy điện, năng lượng, thu phí): chu kỳ giải ngân chỉ giải thích một phần doanh thu.',
        'Chuỗi quý (backlog, GDP xây dựng) đặt tại tháng cuối quý nên mục "khoảng trống" của chỉ báo liệt kê các tháng giữa quý: đó là cấu trúc dữ liệu, không phải thiếu số.',
        'Nhóm nhà thầu dân dụng (CTD, HBC) chỉ 2 mã nên không tách view riêng; vật liệu xây dựng thuộc ngành construction_materials.',
    ],
}
