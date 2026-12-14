"""Cấu hình Chu kỳ ngành Bất động sản dân cư. Builder: scripts/sector_cycle_build.py re. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: lãi suất / tín dụng / pháp lý dự án (driver) -> số căn đủ điều kiện bán, giao dịch, tiền người mua trả trước (volume)
-> doanh thu CHỈ ghi nhận khi BÀN GIAO (VAS) nên lợi nhuận trễ 4-8 quý so với bán hàng -> biên (giá đất, xây dựng, lãi vay vốn hóa) -> LNST.
Cổ phiếu đi trước lợi nhuận và rất nhạy lợi suất/lãi suất.

QUYẾT ĐỊNH PHƯƠNG PHÁP (bằng chứng, 10/12/2026):
- Chuỗi quý Bộ Xây dựng (giao dịch) KHÔNG làm chuỗi điều khiển pha: builder cần chuỗi THÁNG đủ 12 tháng trước để tính tổng 3 tháng và
  YoY; Bộ XD chỉ có 26 quý từ 2019Q3, bước nhảy phạm vi 4 lần giữa 2021Q2 (29,9 nghìn) và 2021Q3 (118,8 nghìn) do phủ tỉnh chưa đủ.
  Bản WiData ghi Q3/2023 và Q3/2024 cùng 121.000; 11/12/2026 đã đối chiếu moc_quarterly: Q3/2023 = 29.700 + 91.200 = 120.900 (giữ 121.000),
  Q3/2024 = 141.363 (bổ sung), Q3/2026 = 92.004 (bổ sung); Q2/2024 150.876 (WiData) vs 150.785 (moc_quarterly) giữ nguyên, ghi CONFLICT.
- Chuỗi điều khiển pha = dư nợ tín dụng nhóm "Các hoạt động dịch vụ khác" (NHNN qua WiData 75930, tháng, 2015-01..2026-09, 141 điểm):
  proxy tín dụng BĐS/vay mua nhà, khép kín 27 quý có BCTC, tương quan thăm dò với doanh thu/LNST 11 mã 0,57-0,67 ở lag ~6 tháng
  (so với txn BXD: 13 quý, dấu đảo theo lag). Là PROXY, không phải tín dụng BĐS riêng (NHNN không công bố).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

RAW = ROOT / 'data/raw/cycle/re/series'
FIN = 'data/re-financials.json'
TICKERS = ['VHM', 'NVL', 'KDH', 'NLG', 'DXG', 'AGG', 'PDR', 'DIG', 'CEO', 'TCH', 'NTL']  # loại VRE (cho thuê TTTM) và DXS (môi giới, con của DXG)


def _series(name):
    return json.loads((RAW / f'{name}.json').read_text(encoding='utf-8'))['rows']


def _q_month(p):
    """'2024Q3' -> '2024-09' (tháng cuối quý). Chuỗi quý đặt ở tháng cuối quý, tháng khác để trống (không nội suy)."""
    return f"{p[:4]}-{int(p[5]) * 3:02d}"


def _quarterly(name, start=None, drop=()):
    return [{'p': _q_month(x['p']), 'v': x['v'], 'known': x.get('known')} for x in _series(name)
            if (not start or x['p'] >= start) and x['p'] not in drop]


def op_credit_other():
    """Dư nợ tín dụng 'dịch vụ khác' (tỷ VND, cuối tháng). Gãy chuỗi 12/2016 -> 01/2017 (-7%, phân loại lại) gắn cờ, không xóa."""
    rows = []
    for x in _series('re_credit_other_level'):
        o = {'p': x['p'], 'v': x['v'], 'known': x['known']}
        if x['p'] == '2017-01':
            o['flag'] = 'Gãy chuỗi 12/2016 -> 01/2017 (-7%, nghi phân loại lại): YoY 2017 không đáng tin'
        rows.append(o)
    return rows


def ind_yield10y():
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _series('re_gov_yield10y')]


def ind_bond_issuance():
    """Phát hành TPDN của tổ chức BĐS (tỷ VND/tháng). Tháng thiếu dòng (2019-02, 2023-01, 2024-02, 2025-01..03) để trống, không điền 0.
    Tháng 10/2026 (số chưa chốt, thấp bất thường so với 12 tháng) bị loại khỏi chuỗi."""
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _series('re_bond_issuance') if x['p'] < '2026-10']


def ind_bond_late():
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _series('re_bond_late_debt')]


def ind_eligible():
    return _quarterly('re_eligible_q')


def ind_txn():
    """Giao dịch BĐS thành công (Bộ XD): chỉ từ 2021Q3 vì 2019Q3-2021Q2 phủ tỉnh chưa đủ (bước nhảy x4) - không ghép hai định nghĩa phạm vi.
    Q3/2023, Q3/2024, Q3/2026 đã bổ sung từ moc_quarterly (xem re_txn_q.json, trường src); không còn quý nào bị loại sau 2021Q3."""
    return _quarterly('re_txn_q', start='2021Q3')


def ind_gdp_re():
    return _quarterly('re_gdp_re_q')


def ind_adv_customers():
    """Tổng 'người mua trả tiền trước ngắn hạn' (mục 13130) của 11 mã cuối quý; chỉ giữ quý có đủ 11 mã. known = hạn công bố BCTC (45 ngày; Q4 90 ngày)."""
    fin = A.read_json(FIN)
    P, D = fin['periods'], fin['data']
    out = []
    for i, q in enumerate(P):
        vals = [D.get(t, {}).get('adv_customers', [None] * len(P))[i] for t in TICKERS]
        if any(v is None for v in vals):
            continue
        import datetime as dt
        known = (dt.date.fromisoformat(ce.q_end(q)) + dt.timedelta(days=90 if q.endswith('Q4') else 45)).isoformat()
        out.append({'p': _q_month(q), 'v': sum(vals), 'known': known})
    return out


CONFIG = {
    'key': 're', 'page': 'Bat-dong-san', 'label': 'Bất động sản dân cư', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': ('BĐS dân cư nhạy tín dụng, lãi suất và pháp lý dự án nên đảo chiều rõ (giao dịch đỉnh 2022Q2, đáy 2023, hồi phục 2024-2026). '
                    'Pha điều khiển bởi tốc độ tăng dư nợ tín dụng (luôn dương nên chỉ có Mở rộng/Giảm tốc, không có Phục hồi/Suy giảm); '
                    'lợi nhuận ghi nhận lúc bàn giao nên lệch pha 4-8 quý so với bán hàng, nằm ở bảng quý và kiểm định.'),
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.01},
    'fin': {'path': FIN},
    'market': {'path': 'data/raw/cycle/re/market.json'},
    'tickers': TICKERS,
    'ops': {
        'credit_other': {
            'label': 'Dư nợ tín dụng nhóm "dịch vụ khác" (proxy tín dụng BĐS)', 'unit': 'tỷ VND', 'scope': 'Toàn hệ thống ngân hàng (cho vay kinh doanh BĐS, vay mua nhà, tiêu dùng)',
            'adapter': op_credit_other, 'source': 'NHNN qua WiData (indicator 75930)',
            'note': 'NHNN không công bố tín dụng BĐS riêng: nhóm "Các hoạt động dịch vụ khác" là proxy. Đây là cung vốn, không phải doanh số bán hàng.',
            'phase_note': 'Pha theo tốc độ tăng dư nợ 3 tháng (g3); lợi nhuận doanh nghiệp trễ 4-8 quý do ghi nhận lúc bàn giao.'},
    },
    'views': {
        'all': {'label': 'BĐS dân cư (11 mã)', 'color': '#2938A8', 'tickers': TICKERS, 'op': 'credit_other'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'credit_other', 'label': 'Dư nợ tín dụng "dịch vụ khác" (proxy BĐS)', 'unit': 'tỷ VND', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 70, 'lag_range': [6, 24], 'adapter': op_credit_other,
         'formula': 'dư nợ cuối tháng nhóm "Các hoạt động dịch vụ khác" (NHNN 75930); không phải tín dụng BĐS riêng',
         'source': 'NHNN qua WiData (75930)', 'source_url': None,
         'note': 'Cung vốn cho người mua và chủ đầu tư; giả thuyết dẫn trước doanh thu bàn giao 2-8 quý.'},
        {'id': 'yield10y', 'label': 'Lợi suất TPCP 10 năm', 'unit': '%/năm', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'diff3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 1, 'lag_range': [0, 18], 'adapter': ind_yield10y,
         'source': 'HNX - đường cong lợi suất TPCP (par yield cuối tháng)', 'source_url': None,
         'note': 'Chỉ từ 01/2024 trong dữ liệu hiện có (33 tháng): chưa đủ quý để kiểm định; cần kéo dài về 2015.'},
        {'id': 'adv_customers', 'source_chart': [{'el': 're-fin-advance-host', 'block': 're-fin-advance', 'tab': 'mt14', 'sub': 'of-mt14-listed', 'label': 'Người mua trả tiền trước theo nhóm doanh nghiệp'}, {'el': 'chBacklogCover', 'block': 'bds-53', 'tab': 'mt14', 'sub': 'of-mt14-listed', 'label': 'Tiền khách trả trước ÷ doanh thu (lần)'}], 'transform_note': 'Chart gốc vẽ theo nhóm doanh nghiệp (trả trước ngắn hạn, tỷ đồng); chu kỳ cộng 11 mã rồi tính YoY. Chưa gồm phần dài hạn.', 'label': 'Người mua trả tiền trước (ngắn hạn, 11 mã)', 'unit': 'tỷ VND', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 45, 'lag_range': [3, 24], 'adapter': ind_adv_customers,
         'formula': 'tổng mục 13130 (người mua trả tiền trước ngắn hạn) cuối quý của 11 mã, chỉ quý đủ 11 mã; đặt tại tháng cuối quý',
         'source': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData)', 'source_url': None,
         'note': 'Tiền cọc/bán trước chờ bàn giao = doanh thu tương lai; chuỗi tồn kho, đứng trước doanh thu ghi nhận. Chưa gồm phần dài hạn.'},
        {'id': 'eligible', 'label': 'Số căn đủ điều kiện bán (Bộ Xây dựng)', 'unit': 'căn/quý', 'freq': 'Q', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [6, 24], 'adapter': ind_eligible,
         'source': 'Bộ Xây dựng (bản tin thị trường BĐS quý) qua WiData', 'source_url': None,
         'note': 'Nguồn cung đủ pháp lý; thiếu Q4/2025. Chuỗi ngắn (từ 2019Q3).'},
        {'id': 'txn', 'source_chart': {'el': 'chMocTx', 'block': 'bds-07', 'tab': 'mt2', 'sub': 'of-mt2-output', 'label': 'Giao dịch thành công cả nước'}, 'transform_note': 'Chart gốc xếp chồng căn hộ + nhà riêng lẻ và đất nền (nghìn giao dịch/quý); chu kỳ dùng tổng quý rồi YoY.', 'label': 'Giao dịch BĐS thành công (Bộ Xây dựng)', 'unit': 'giao dịch/quý', 'freq': 'Q', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [6, 24], 'adapter': ind_txn,
         'source': 'Bộ Xây dựng (bản tin thị trường BĐS quý) qua WiData', 'source_url': None,
         'note': 'Chỉ từ 2021Q3 (trước đó phủ tỉnh chưa đủ). Q3/2023 (121.000, làm tròn từ 29.700 + 91.200), Q3/2024 (141.363) và Q3/2026 (92.004) lấy từ moc_quarterly; Q2/2024 có hai số (150.876 / 150.785), giữ số WiData.'},
        {'id': 'bond_issuance', 'source_chart': {'el': 'chBondIssuance', 'block': 'bds-28', 'tab': 'mt2', 'sub': 'of-mt2-input', 'label': 'Phát hành trái phiếu BĐS'}, 'transform_note': 'Chart gốc là cột tháng (tỷ VND, nguồn HNX trực tiếp, gồm tháng tạm tính); chu kỳ dùng tổng 3 tháng rồi YoY, bản WiData, bỏ 10/2026. Hai bản có thể lệch vài tháng (CONFLICT, giữ nguyên).', 'label': 'Phát hành trái phiếu DN của tổ chức BĐS', 'unit': 'tỷ VND/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 15, 'lag_range': [3, 18], 'adapter': ind_bond_issuance,
         'source': 'HNX (cbonds.hnx.vn), qua WiData', 'source_url': None,
         'note': 'Vốn huy động của chủ đầu tư, rất nhiễu (lô lớn). Tháng thiếu dòng để trống, không điền 0; 10/2026 chưa chốt nên bị loại.'},
        {'id': 'gdp_re', 'source_chart': {'el': 'chGdpRe', 'block': 'bds-04', 'tab': 'mt2', 'sub': 'of-mt2-market', 'label': 'GDP hoạt động kinh doanh bất động sản'}, 'transform_note': 'Chart gốc chỉ vẽ từ 2024Q1 (nghìn tỷ); chu kỳ dùng toàn chuỗi từ 2011Q4 rồi YoY, giá hiện hành, có thể lệch số sơ bộ ở vài quý (CONFLICT, giữ nguyên).', 'label': 'GDP ngành kinh doanh BĐS (giá hiện hành)', 'unit': 'tỷ VND/quý', 'freq': 'Q', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 6], 'adapter': ind_gdp_re,
         'source': 'Cục Thống kê (NSO) qua WiData', 'source_url': None,
         'note': 'Chuỗi dài nhất (2011Q4+); gồm cả tiền thuê ở nhà tự có nên phản ứng chậm với chu kỳ bán dự án.'},
        {'id': 'bond_late', 'source_chart': {'el': 'chBondLate', 'block': 'bds-30', 'tab': 'mt2', 'sub': 'of-mt2-input', 'label': 'Dư nợ chậm trả trái phiếu BĐS'}, 'transform_note': 'Chart gốc là số dư cuối tháng (nghìn tỷ), chu kỳ dùng mức tuyệt đối (tỷ VND), không chuyển đổi.', 'label': 'Dư nợ trái phiếu BĐS chậm thanh toán', 'unit': 'tỷ VND', 'freq': 'M', 'role': 'lagging', 'direction': -1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 15, 'lag_range': [0, 6], 'adapter': ind_bond_late,
         'source': 'HNX (cbonds.hnx.vn), qua WiData', 'source_url': None,
         'note': 'Chỉ từ 2022-01 khi HNX bắt đầu ghi nhận chậm trả (các tháng trước bị bỏ vì không phải quan sát thật); tín hiệu căng thẳng nợ, không dùng gán pha.'},
    ],
    'drivers': [
        {'id': 'd_fund', 'stage': 'economic', 'label': 'Vốn và lãi suất', 'text': 'Tín dụng, lợi suất TPCP và trái phiếu DN quyết định khả năng vay của người mua và chủ đầu tư.',
         'indicators': ['credit_other', 'yield10y', 'bond_issuance']},
        {'id': 'd_vol', 'stage': 'volume', 'label': 'Nguồn cung và giao dịch', 'text': 'Số căn đủ điều kiện bán và giao dịch thành công là khối lượng bán hàng.',
         'indicators': ['eligible', 'txn']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Tiền cọc và giá bán', 'text': 'Tiền người mua trả trước phản ánh sức mua và giá; chưa có chuỗi giá sơ cấp đủ dài.',
         'indicators': ['adv_customers']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên theo giá đất, chi phí xây dựng, lãi vay vốn hóa; thay đổi theo cơ cấu dự án bàn giao (chưa có chỉ báo riêng).',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST (bàn giao)', 'text': 'Ghi nhận khi bàn giao nên trễ 4-8 quý so với bán hàng; lệch pha giữa chu kỳ bán hàng và lợi nhuận.',
         'indicators': ['gdp_re', 'bond_late']},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 24], 'seed': 7},
    'sources': {
        'operating': 'NHNN qua WiData - dư nợ tín dụng nhóm "dịch vụ khác" (proxy); Bộ Xây dựng - nguồn cung/giao dịch quý',
        'prices': 'VNDirect finfo - giá, VN-Index (xem fetch_cycle_market)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/re-financials.json; 11 mã',
    },
    'notes': [
        'Phạm vi: 11 mã BĐS dân cư (VHM, NVL, KDH, NLG, DXG, AGG, PDR, DIG, CEO, TCH, NTL). Loại VRE (cho thuê TTTM) và DXS (môi giới, con của DXG).',
        'Chuỗi vận hành là tín dụng (cung vốn), không phải doanh số bán hàng: pha mô tả tốc độ tăng tín dụng, không phải lợi nhuận.',
        'Loại có chủ đích (số thật nhưng nghi lỗi, giữ trong file thô data/raw/cycle/re/series): giao dịch Bộ XD Q3/2024 bản WiData (121.000, trùng Q3/2023; đã thay bằng 141.363 từ moc_quarterly), cấp phép xây dựng Q2/2026 (103.205 so 2.408 quý trước); giao dịch 2019Q3-2021Q2 bỏ vì phạm vi phủ chưa đủ.',
        'Ngoại lệ lợi nhuận: NVL (lỗ ròng nhiều quý 2024-2025, trích lập và tái cấu trúc nợ; LNST dương 2025Q4 trở lại), PDR (lợi nhuận rất nhỏ, đột biến 2025Q4 rồi về 10 tỷ ở 2026Q3), NTL/DIG/NLG (quý lỗ hoặc đột biến do bàn giao dự án lớn). Tăng trưởng LNST tổng hợp bị chi phối bởi VHM (xem top_share/npat_yoy_ex_top ở bảng quý); các mã tái cấu trúc nợ không nên diễn giải như tín hiệu chu kỳ.',
        'Doanh thu ghi nhận lúc bàn giao: LNST trễ 4-8 quý so với bán hàng; lag kiểm định cho phép tới 24 tháng với chỉ báo dẫn dắt (kèm nhân số lag đã thử vào p).',
        'Chuỗi quý (người mua trả trước, căn đủ điều kiện, giao dịch, GDP BĐS) đặt ở tháng cuối quý nên các tháng giữa quý hiện là khoảng trống do cấu trúc, không phải thiếu số.',
        'Lợi suất TPCP 10 năm chỉ từ 2024-01 (33 tháng); chưa có lãi suất cho vay mua nhà theo tháng, giá sơ cấp/thứ cấp, hấp thụ: xem lỗ hổng dữ liệu.',
    ],
    'fin_exceptions': {
        'NVL': 'Tái cấu trúc nợ, lỗ ròng 2023Q2, 2024Q1-Q2, 2024Q4-2025Q3; LNST dương từ 2025Q4',
        'PDR': 'Lợi nhuận nhỏ và đột biến theo bàn giao (2025Q4 314 tỷ, 2026Q3 10 tỷ); chịu áp lực nợ trái phiếu',
        'DIG': 'Quý lỗ 2024Q1, 2025Q1, 2026Q1 xen đột biến bàn giao',
        'NTL': 'LNST đột biến theo bàn giao (2023Q4 363, 2024Q2 647 tỷ, 2026Q3 lỗ 77 tỷ)',
        'KDH': 'LNST cổ đông mẹ lệch xa doanh thu do lợi nhuận ngoài hoạt động bán hàng (2026Q2 doanh thu 160,6 tỷ, LNST 751,6 tỷ; 2026Q3 doanh thu 41,4 tỷ, LNST 175,6 tỷ)',
        'TCH': 'LNST lớn so với doanh thu (2026Q3 LNST 537,7 tỷ trên doanh thu 1.958 tỷ): không diễn giải như tín hiệu chu kỳ bàn giao',
    },
}
