"""Cấu hình Chu kỳ ngành Ngân hàng. Builder: scripts/sector_cycle_build.py bank. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: tăng trưởng GDP/đầu tư -> cầu tín dụng và hạn mức NHNN -> dư nợ -> thu nhập lãi thuần (NII = dư nợ x NIM)
-> tổng thu nhập hoạt động (TOI) -> lợi nhuận sau thuế, sau chi phí hoạt động và dự phòng. Chi phí vốn (lãi huy động, liên ngân hàng,
CASA) quyết định NIM; nợ xấu tăng trễ vài quý sau pha tăng tốc tín dụng.
Pha điều khiển bởi tăng trưởng 3 tháng so cùng kỳ của dư nợ tín dụng toàn nền kinh tế (NHNN qua WiData, từ 12/2014). Tín dụng
chưa bao giờ giảm YoY trong mẫu nên chỉ xuất hiện Mở rộng (tăng tốc) và Giảm tốc; Phục hồi/Suy giảm (g < 0) không xảy ra - đây là
kết quả thật, không ép.

Quy ước fin cho ngân hàng (giữ nguyên tên khóa của builder chung): revenue = tổng thu nhập hoạt động (TOI, mã 421701),
gross = thu nhập lãi thuần (NII, mã 421900), gm = NII/TOI (tỷ trọng thu nhập lãi), npat_parent = LNST cổ đông công ty mẹ (mã 23000,
đối chiếu WiData isx02 khớp tuyệt đối VCB/ACB 2025Q2-Q3, 2026Q2-Q3). Đơn vị tỷ đồng.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SER = ROOT / 'data/raw/cycle/bank/series'
FS = ROOT / 'data/raw/cycle/bank/fs_bank_vndirect.json'

GROUPS = {
    'sob': ['VCB', 'BID', 'CTG'],
    'priv_large': ['TCB', 'MBB', 'VPB', 'ACB', 'STB', 'VIB', 'HDB', 'TPB'],
    'priv_small': ['SHB', 'LPB', 'EIB', 'NAB', 'KLB', 'NVB', 'PGB', 'SGB', 'BVB', 'ABB', 'OCB', 'SSB', 'MSB'],
}


def _rows(name):
    return json.loads((SER / f'{name}.json').read_text(encoding='utf-8'))['rows']


def _monthly(name):
    return [{'p': x['p'], 'v': x['v'], 'known': x['known']} for x in _rows(name)]


def _quarter_month(name):
    """Chỉ báo quý -> điểm tại tháng cuối quý (các tháng giữa quý để trống, không nội suy)."""
    return [{'p': f"{x['p'][:4]}-{int(x['p'][5]) * 3:02d}", 'v': x['v'], 'known': x['known']} for x in _rows(name)]


def ind_ib_on():
    return A.monthly_from_daily([(x['p'], x['v']) for x in _rows('ib_on')], agg='mean')


def _qlabel(d):
    return f"{d[:4]}Q{int(d[5:7]) // 3}"


def fin_obj():
    """BCTC hợp nhất quý từng ngân hàng (VNDirect finfo, hiển thị là WiData) -> định dạng data/<key>-financials.json."""
    raw = json.loads(FS.read_text(encoding='utf-8'))['quarter']
    periods = sorted({_qlabel(k) for t in sum(GROUPS.values(), []) for k in raw[t]})
    cmap = {'revenue': '421701', 'gross': '421900', 'npat_parent': '23000', 'npat': '23003'}
    data = {}
    for t in sum(GROUPS.values(), []):
        by_q = {_qlabel(k): v for k, v in raw[t].items()}
        data[t] = {item: [(by_q[q][c] / 1e9 if q in by_q and c in by_q[q] else None) for q in periods] for item, c in cmap.items()}
    labels = {'sob': ('Quốc doanh', '#2938A8'), 'priv_large': ('Tư nhân lớn', '#59C5C8'), 'priv_small': ('Tư nhân nhỏ', '#c29100')}
    return {
        'schema': 'sector-financials/bank', 'unit': 'tỷ đồng', 'periods': periods,
        'groups': [{'id': g, 'label': labels[g][0], 'color': labels[g][1], 'default': True} for g in GROUPS],
        'companies': [{'ticker': t, 'group': g} for g, ts in GROUPS.items() for t in ts], 'consolidation': [],
        'items': [{'id': 'revenue', 'name': 'Tổng thu nhập hoạt động (TOI)', 'code': 421701}, {'id': 'gross', 'name': 'Thu nhập lãi thuần (NII)', 'code': 421900},
                  {'id': 'npat_parent', 'name': 'LNST cổ đông công ty mẹ', 'code': 23000}, {'id': 'npat', 'name': 'LNST hợp nhất', 'code': 23003}],
        'data': data,
    }


CONFIG = {
    'key': 'bank', 'page': 'Bank', 'label': 'Ngân hàng', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Ngân hàng chịu chu kỳ tín dụng - lãi suất - nợ xấu: tín dụng tăng tốc rồi giảm tốc theo hạn mức NHNN và lãi suất, '
                   'nợ xấu và trích lập đảo chiều trễ vài quý. Chỉ có hai pha thật (Mở rộng, Giảm tốc) vì tăng trưởng tín dụng toàn nền kinh tế luôn dương trong mẫu 2015-2026.',
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 3, 'band_g': 0.01, 'band_d': 0.01},
    'fin': {'obj': fin_obj()},
    'market': {'path': 'data/raw/cycle/bank/market.json'},
    'tickers': GROUPS,
    'ops': {
        'credit_total': {
            'label': 'Tổng dư nợ tín dụng nền kinh tế', 'unit': 'nghìn tỷ đồng', 'scope': 'Toàn hệ thống ngân hàng Việt Nam (cuối tháng)',
            'adapter': lambda: [{'p': x['p'], 'v': x['v'] / 1000, 'known': x['known']} for x in _monthly('credit_total_level')],
            'source': 'NHNN qua WiData (bảng 19, chỉ tiêu 75931), số dư cuối tháng, chuỗi liên tục 12/2014-09/2026',
            'note': 'Tăng trưởng 3 tháng = trung bình dư nợ 3 tháng so cùng kỳ năm trước. Ngày biết = cuối tháng + 45 ngày (bảo thủ; NHNN công bố sơ bộ sớm hơn). '
                    'Dùng chung cho mọi nhóm vì không có chuỗi tín dụng theo tháng từng nhóm ngân hàng.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['sob', 'priv_large', 'priv_small'], 'op': 'credit_total'},
        'sob': {'label': 'Quốc doanh (VCB, BID, CTG)', 'color': '#59C5C8', 'groups': ['sob'], 'op': 'credit_total'},
        'priv_large': {'label': 'Tư nhân lớn', 'color': '#c29100', 'groups': ['priv_large'], 'op': 'credit_total'},
        'priv_small': {'label': 'Tư nhân nhỏ', 'color': '#7a4fb3', 'groups': ['priv_small'], 'op': 'credit_total'},
    },
    'view_order': ['all', 'sob', 'priv_large', 'priv_small'],
    'indicators': [
        {'id': 'credit_total', 'label': 'Tín dụng toàn nền kinh tế', 'unit': 'tỷ đồng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'sob', 'priv_large', 'priv_small'], 'status': 'actual', 'known_lag_days': 45,
         'lag_range': [0, 6], 'adapter': lambda: _monthly('credit_total_level'),
         'source': 'NHNN qua WiData (bảng 19, chỉ tiêu 75931)', 'source_url': None,
         'note': 'Quy mô cho vay quyết định thu nhập lãi; giả thuyết đồng pha với NII. Giả thuyết kinh tế (chưa kiểm định trong mẫu): tín dụng tăng nóng dẫn trước nợ xấu vài quý; NPL chỉ có 10 quý nên không kiểm được độ trễ.',
         'source_chart': [{'el': 'bank-credit', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Tín dụng nền kinh tế'}, {'el': 'bank-funding', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Huy động & cung tiền (tín dụng YoY)'}],
         'transform_note': 'Chart gốc vẽ dư nợ và tăng trưởng YoY theo điểm tháng (từ 06/2023); chu kỳ dùng tăng trưởng 3 tháng so cùng kỳ (yoy3m, trung bình 3 tháng) từ 12/2014 nên số cùng tháng lệch nhẹ.'},
        {'id': 'deposits_total', 'label': 'Huy động toàn nền kinh tế', 'unit': 'tỷ đồng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all', 'sob', 'priv_large', 'priv_small'], 'status': 'actual', 'known_lag_days': 45,
         'lag_range': [0, 6], 'adapter': lambda: _monthly('deposits_total_level'),
         'source': 'NHNN qua WiData (bảng điều chỉnh 302, chỉ tiêu 265969)', 'source_url': None,
         'note': 'Nguồn vốn cho tăng tín dụng; giả thuyết dẫn trước tín dụng (chưa kiểm định với tín dụng: kiểm định hiện chỉ so với doanh thu và LNST ngân hàng).',
         'source_chart': [{'el': 'bank-funding', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Huy động & cung tiền'}],
         'transform_note': 'Chart gốc vẽ tăng trưởng YoY theo điểm tháng (tổng và theo dân cư/TCKT) từ 06/2023; chu kỳ dùng yoy3m từ 12/2014. Cả hai dùng bảng đã điều chỉnh 302.'},
        {'id': 'deposit_rate_large', 'label': 'Lãi suất huy động 12 tháng nhóm NHTM lớn', 'unit': '%/năm', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'diff3m', 'season': False, 'views': ['all', 'sob', 'priv_large', 'priv_small'], 'status': 'actual', 'known_lag_days': 3,
         'lag_range': [0, 6], 'adapter': lambda: _monthly('deposit_rate_12m_large_wi'),
         'source': 'WiData macro (bảng 42, chỉ tiêu 242557), bình quân tháng, 05/2015-11/2026', 'source_url': None,
         'note': 'Chi phí vốn: lãi huy động tăng nén NIM ngắn hạn (kỳ vọng dấu âm với lợi nhuận); giả thuyết kinh tế, chưa kiểm định trong mẫu.',
         'source_chart': [{'el': 'bank-deposit-rates', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Lãi suất huy động theo bank & nhóm'}],
         'transform_note': 'Chart gốc vẽ bình quân tháng nhóm Lớn 12T (cùng chuỗi Wi) từ 06/2024; chu kỳ dùng thay đổi 3 tháng (diff3m) trên chuỗi 05/2015-11/2026.'},
        {'id': 'interbank_on', 'label': 'Lãi suất liên ngân hàng qua đêm', 'unit': '%/năm', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 1, 'lag_range': [0, 3],
         'adapter': ind_ib_on, 'source': 'NHNN/SBV qua WiData (lãi suất liên ngân hàng, ngày -> trung bình tháng)', 'source_url': None,
         'note': 'Chỉ có 06/2026-11/2026 trong repo (chưa kéo dài lịch sử): chỉ để theo dõi thanh khoản hiện tại, không kiểm định.',
         'source_chart': [{'el': 'bank-money-market', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Liên ngân hàng & lãi suất điều hành'}],
         'transform_note': 'Chart gốc vẽ lãi suất qua đêm theo ngày; chu kỳ lấy trung bình tháng (level).'},
        {'id': 'sector_nim', 'label': 'NIM toàn ngành (quý, chưa annualize)', 'unit': '%', 'freq': 'Q', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 0],
         'adapter': lambda: _quarter_month('sector_nim'), 'source': 'WiData tổng hợp ngành 107 (BCTC ngân hàng niêm yết)', 'source_url': None,
         'note': 'Chỉ 10 quý (2024Q1-2026Q2): thiếu chuỗi dài nên chưa kiểm định được.',
         'source_chart': [{'el': 'bank-bank-ratios', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'NIM · CIR · CASA · ROA · ROE'}],
         'transform_note': 'Chart gốc vẽ NIM TTM (4 quý, đã annualize); chu kỳ dùng NIM của riêng quý, chưa annualize (khoảng một phần tư mức TTM) nên không so số trực tiếp.'},
        {'id': 'sector_casa', 'label': 'CASA toàn ngành', 'unit': '%', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 0],
         'adapter': lambda: _quarter_month('sector_casa_ratio'), 'source': 'WiData tổng hợp ngành 107', 'source_url': None,
         'note': 'Giả thuyết: CASA cao -> chi phí vốn thấp -> NIM tốt; chỉ 10 quý nên chưa kiểm định được.',
         'source_chart': [{'el': 'bank-bank-ratios', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'NIM · CIR · CASA · ROA · ROE'}],
         'transform_note': 'Cùng nguồn Wi ngành 107: chart gốc vẽ CASA theo quý; chu kỳ giữ nguyên mức (level), điểm đặt ở tháng cuối quý.'},
        {'id': 'sector_npl', 'label': 'Tỷ lệ nợ xấu (nhóm 3-5) toàn ngành', 'unit': '%', 'freq': 'Q', 'role': 'lagging', 'direction': -1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 0],
         'adapter': lambda: _quarter_month('sector_npl_ratio'), 'source': 'WiData tổng hợp ngành 107', 'source_url': None,
         'note': 'Chỉ báo trễ theo giả thuyết kinh tế (chưa kiểm định trong mẫu): nợ xấu có thể tăng sau vài quý tín dụng nóng rồi nén lợi nhuận qua trích lập; chỉ 10 quý nên không kiểm được độ trễ. Định nghĩa: npl_ratio của Wi ngành 107, khác mẫu số của chart chất lượng tài sản.',
         'source_chart': [{'el': 'bank-asset-quality', 'tab': 'mt2', 'sub': 'geo-pane-vn', 'label': 'Chất lượng tài sản & credit cost'}],
         'transform_note': 'Chart gốc vẽ nhóm 3-5 / tổng nợ phân loại 1-5 (cùng mẫu Wi); chu kỳ dùng npl_ratio Wi (hai mẫu số khác nhau, chênh nhỏ). Cùng mức: chart gốc chia nghìn tỷ, chu kỳ giữ mức %.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Tăng trưởng kinh tế và hạn mức tín dụng', 'text': 'GDP, đầu tư và hạn mức tăng trưởng tín dụng của NHNN quyết định cầu và cung vốn vay.',
         'indicators': ['credit_total']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Dư nợ và huy động', 'text': 'Dư nợ cho vay là sản lượng của ngân hàng; huy động là nguồn vốn cho tăng tín dụng.',
         'indicators': ['credit_total', 'deposits_total']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí vốn', 'text': 'Lãi huy động, lãi liên ngân hàng và CASA quyết định chi phí vốn.',
         'indicators': ['deposit_rate_large', 'interbank_on', 'sector_casa']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'NIM và chất lượng tài sản', 'text': 'NIM = lãi cho vay - chi phí vốn; nợ xấu tăng trễ làm tăng trích lập và nén lợi nhuận.',
         'indicators': ['sector_nim', 'sector_npl']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Thu nhập và LNST', 'text': 'TOI = NII + thu nhập ngoài lãi; LNST = TOI - chi phí hoạt động - dự phòng.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'NHNN qua WiData - dư nợ tín dụng, huy động toàn nền kinh tế; lãi suất huy động 12 tháng (WiData macro)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData): TOI mã 421701, NII mã 421900, LNST mẹ mã 23000',
        'ratios': 'WiData tổng hợp ngành 107 (NIM, CASA, nợ xấu), chỉ 10 quý',
    },
    'notes': [
        'Nhãn pha (Mở rộng/Giảm tốc) mô tả đạo hàm của tăng trưởng tín dụng theo hạn mức NHNN, không phải mức tăng trưởng hay chu kỳ lợi nhuận: Giảm tốc vẫn có thể đi cùng tăng trưởng ở vùng cao của mẫu (đọc g3 và phân vị cạnh nhãn pha). Bốn view dùng chung một chuỗi tín dụng nên phần vận hành (op) giống hệt nhau, chỉ phần tài chính (fin) khác. Bằng chứng kiểm định còn yếu (xem validation): không dùng pha làm tín hiệu mua/bán.',
        'Cờ VCB 2026Q2: LNST 14.542 tỷ (mã 23000, khớp WiData isx02) cao bất thường so 9.033 tỷ quý 3 và 9.457 tỷ quý 1 (nguyên nhân chưa xác minh, nghi khoản thu nhập bất thường; chưa đối chiếu thuyết minh BCTC). Không loại khỏi số; xem npat_yoy_ex_top ở nhóm quốc doanh. Quý 2/2027 sẽ có hiệu ứng cơ sở cao.',
        'Quy ước fin: revenue = TOI, gross = NII, gm = NII/TOI (tỷ trọng thu nhập lãi, không phải biên gộp).',
        'Phân nhóm phạm vi niêm yết: nhiều ngân hàng tư nhân nhỏ giao dịch trên UPCoM, thanh khoản thấp: xem kết luận khả thi đầu tư ở nghiên cứu.',
        'VBB, BAB loại khỏi tổng hợp vì thiếu lịch sử so với phần còn lại của nhóm.',
        'NIM, CASA, nợ xấu chỉ có 10 quý (WiData tổng hợp ngành 107): chưa đủ để kiểm định; chi phí tín dụng chưa có chuỗi dài.',
    ],
}
