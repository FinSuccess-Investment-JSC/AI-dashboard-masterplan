"""Cấu hình Chu kỳ ngành BĐS khu công nghiệp. Builder: scripts/sector_cycle_build.py kcn. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: FDI đăng ký (cam kết) -> thuê đất tại KCN (hấp thụ ròng, ha) -> nhà đầu tư giải ngân, nhập máy móc, xây nhà máy (FDI thực hiện,
nhập khẩu máy móc khối FDI) -> bàn giao đất, doanh thu ghi nhận MỘT LẦN theo diện tích bàn giao (lumpy) -> biên gộp 50-70% (đất đã giải phóng) -> LNST.

Phương pháp (xem meta.method_notes):
- Chuỗi điều khiển pha (op) = trung bình nhân của FDI thực hiện và nhập khẩu máy móc khối FDI (triệu USD/tháng), pha trên tăng trưởng 3 tháng.
  Trung bình nhân bất biến theo thang đo nên tăng trưởng của nó là trung bình có trọng số bằng nhau theo log của hai chuỗi, không cần z-score
  trên tăng trưởng (z-score có thể âm, builder tính tăng trưởng trên mức nên không dùng được). Bản z-score gộp được đưa vào chỉ báo `fdi_activity_z`.
- Doanh thu KCN lumpy theo bàn giao: BCTC quý được thay bằng TTM 4 quý (tổng 4 quý gần nhất) trước khi tính YoY, pha tài chính và kiểm định.
  Hệ quả: tăng trưởng/biên của mỗi `FinRow` là TTM (xem meta.notes); chồng lấn 3/4 mẫu nên HAC lag 2 của builder có thể đánh giá thấp sai số.
- FDI đăng ký dẫn doanh thu khoảng 5-6 quý (giả thuyết, kiểm định chưa xác nhận): lag_range tới 18 tháng; p đã nhân số lag thử và hiệu chỉnh Holm.
- Hấp thụ CBRE chỉ từ 2022Q1 (TTM yoy từ 2023Q4, 12 quý): luôn "chưa đủ bằng chứng", chỉ hiển thị.
Dữ liệu thô do scout thu: data/raw/cycle/kcn/series/*.json (đọc trực tiếp). BCTC: data/kcn-financials.json (VNDirect finfo, hiển thị là WiData).
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/kcn/series'
PURE = ['KBC', 'IDC', 'SZC', 'SIP', 'LHG', 'NTC', 'D2D', 'TIP']
REF = ['BCM', 'VGC']

# Cờ ngoại lệ (KHÔNG xóa số): giãn cách Covid-19 làm FDI thực hiện/nhập máy móc lệch mạnh.
COVID_FLAGS = {
    '2020-04': 'Giãn cách xã hội toàn quốc (Covid-19)',
    '2021-07': 'Giãn cách TP.HCM và phía Nam (Covid-19)', '2021-08': 'Giãn cách TP.HCM và phía Nam (Covid-19)',
    '2021-09': 'Giãn cách TP.HCM và phía Nam (Covid-19)',
}
REG_FLAGS = {
    '2026-03': 'Có dự án siêu lớn tại TP.HCM (vốn đăng ký tháng 9,2-9,8 tỷ USD); số tháng mới nhất có thể được điều chỉnh',
    '2026-06': 'Có dự án siêu lớn tại TP.HCM (vốn đăng ký tháng 9,2-9,8 tỷ USD); số tháng mới nhất có thể được điều chỉnh',
    '2026-09': 'Có dự án siêu lớn tại TP.HCM (vốn đăng ký tháng 9,2-9,8 tỷ USD); số tháng mới nhất có thể được điều chỉnh',
}


def _series(name):
    return json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))


def _monthly(name, flags=None):
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known'), **({'flag': flags[x['p']]} if flags and x['p'] in flags else {})}
            for x in _series(name)['rows']]


def _q_to_month(p):
    """'2024Q3' -> '2024-09' (tháng cuối quý); chuỗi quý đặt tại tháng cuối quý, tháng khác để trống (không nội suy)."""
    return f"{p[:4]}-{int(p[5]) * 3:02d}"


def _trailing_sum(rows, n, step):
    """Tổng n kỳ liên tiếp gần nhất (step = số tháng giữa hai kỳ); thiếu bất kỳ kỳ nào -> không có điểm. known = known kỳ cuối."""
    m = A.to_map(rows)
    out = []
    for p in sorted(m):
        ps = [ce.month_add(p, -step * i) for i in range(n)]
        if all(q in m and m[q]['v'] is not None for q in ps):
            out.append({'p': p, 'v': sum(m[q]['v'] for q in ps), 'known': m[p].get('known')})
    return out


# ---------- vận hành / chỉ báo ----------
def op_fdi_activity():
    """Trung bình nhân (FDI thực hiện x nhập khẩu máy móc khối FDI), triệu USD/tháng; known = ngày muộn hơn của hai vế."""
    rows = A.combine({'a': _monthly('fdi_realized_m'), 'b': _monthly('fdi_mach_import_fdi_m')}, lambda a, b: math.sqrt(a * b))
    return [{**x, **({'flag': COVID_FLAGS[x['p']]} if x['p'] in COVID_FLAGS else {})} for x in rows]


def ind_registered_ttm():
    return _trailing_sum(_monthly('fdi_registered_m', REG_FLAGS), 12, 1)


def ind_realized():
    return _monthly('fdi_realized_m', COVID_FLAGS)


def ind_mach_fdi():
    return _monthly('fdi_mach_import_fdi_m', COVID_FLAGS)


def ind_activity_z():
    """Trung bình z-score cuốn chiếu 36 tháng (chỉ dữ liệu đến t) của tăng trưởng 3 tháng: FDI thực hiện và nhập khẩu máy móc FDI."""
    a, b = _monthly('fdi_realized_m'), _monthly('fdi_mach_import_fdi_m')
    za = A.rolling_z([{'p': p, 'v': v} for p, v in A.yoy3m_series(a).items()])
    zb = A.rolling_z([{'p': p, 'v': v} for p, v in A.yoy3m_series(b).items()])
    ka, kb = {x['p']: x['known'] for x in a}, {x['p']: x['known'] for x in b}
    out = []
    for p in sorted(set(za) & set(zb)):
        v = None if za[p] is None or zb[p] is None else (za[p] + zb[p]) / 2
        out.append({'p': p, 'v': v, 'known': max(ka[p], kb[p]) if v is not None else None})
    return out


def ind_absorption_ttm():
    n, s = _series('kcn_absorption_north_q')['rows'], _series('kcn_absorption_south_q')['rows']
    sm = {x['p']: x for x in s}
    rows = [{'p': _q_to_month(x['p']), 'v': x['v'] + sm[x['p']]['v'], 'known': max(x['known'], sm[x['p']]['known'])}
            for x in n if x['p'] in sm and x['v'] is not None and sm[x['p']]['v'] is not None]
    return _trailing_sum(rows, 4, 3)


def ind_iip():
    return _monthly('iip_mfg_yoy_m')


def ind_pmi():
    return _monthly('pmi_mfg_m')


# ---------- BCTC: TTM 4 quý ----------
def fin_ttm():
    """data/kcn-financials.json với doanh thu, lợi nhuận gộp, LNST cổ đông mẹ thay bằng TTM 4 quý (thiếu bất kỳ quý nào -> None)."""
    f = json.loads((ROOT / 'data/kcn-financials.json').read_text(encoding='utf-8'))
    P = f['periods']
    data = {}
    for t, items in f['data'].items():
        data[t] = {}
        for k in ('revenue', 'gross', 'npat_parent'):
            arr = items.get(k) or []
            out = []
            for i in range(len(P)):
                w = arr[i - 3:i + 1] if i >= 3 and i < len(arr) else []
                out.append(round(sum(w), 3) if len(w) == 4 and all(x is not None for x in w) else None)
            data[t][k] = out
    return {'schema': f.get('schema'), 'basis': 'ttm_4q', 'source': f.get('source'), 'periods': P, 'companies': f['companies'],
            'consolidation': f.get('consolidation', []), 'data': data}


CONFIG = {
    'key': 'kcn', 'page': 'Bat-dong-san-KCN', 'label': 'BĐS khu công nghiệp', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'BĐS KCN có chu kỳ vốn FDI và hấp thụ đất rõ (chậm lại 2022-23 khi tín dụng thắt chặt, phục hồi theo FDI 2024-26); '
                   'pha tính trên FDI thực hiện và nhập máy móc khối FDI (đủ 2015+), doanh thu lumpy theo bàn giao nên BCTC dùng TTM 4 quý.',
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 4, 'band_g': 0.03, 'band_d': 0.05},
    'fin': {'obj': fin_ttm()},
    'market': {'path': 'data/raw/cycle/kcn/market.json'},
    'tickers': PURE + REF,
    'ops': {
        'fdi_activity': {
            'label': 'Hoạt động FDI (trung bình nhân FDI thực hiện và nhập khẩu máy móc khối FDI)', 'unit': 'triệu USD/tháng',
            'scope': 'FDI toàn quốc: cầu thuê đất, nhà xưởng KCN', 'adapter': op_fdi_activity,
            'source': 'Tổng cục Thống kê (FDI thực hiện), Cục Hải quan (nhập khẩu máy móc, thiết bị, phụ tùng khác của doanh nghiệp FDI) qua WiData',
            'note': 'Công thức: sqrt(FDI thực hiện x nhập khẩu máy móc khối FDI). Cờ Covid-19 ở 2020-04 và 2021-07..09, giữ nguyên số. '
                    'Chuỗi tháng 2026-11 chưa có nhập khẩu máy móc nên để trống.'},
    },
    'views': {
        'all': {'label': 'KCN thuần (8 mã)', 'color': '#2938A8', 'tickers': PURE, 'op': 'fdi_activity'},
        'ref': {'label': 'Đa ngành (BCM, VGC) - tham khảo', 'color': '#9AA3BD', 'tickers': REF, 'op': 'fdi_activity', 'no_phase': True,
                'reason': 'Chỉ 2 mã và đa ngành (đô thị, hạ tầng giao thông, vật liệu xây dựng): doanh thu KCN không tách riêng, chỉ tham khảo.'},
    },
    'view_order': ['all', 'ref'],
    'indicators': [
        {'id': 'fdi_registered_ttm', 'label': 'FDI đăng ký toàn nền kinh tế, tổng 12 tháng', 'unit': 'triệu USD/12 tháng', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'yoy', 'season': False, 'views': ['all', 'ref'], 'status': 'actual', 'known_lag_days': 6,
         'lag_range': [0, 18], 'adapter': ind_registered_ttm,
         'formula': 'tổng vốn FDI đăng ký (cấp mới + tăng vốn + góp vốn mua cổ phần) 12 tháng gần nhất; tăng trưởng so với 12 tháng cùng kỳ',
         'source': 'Tổng cục Thống kê / Bộ Tài chính (Cục Đầu tư nước ngoài) qua WiData', 'source_url': None,
         'note': 'Phạm vi toàn nền kinh tế (cấp mới + tăng vốn + góp vốn), gồm TP.HCM và dự án siêu lớn; không riêng chế biến chế tạo (nhóm hưởng cầu KCN). '
                 'Giả thuyết dẫn doanh thu KCN khoảng 5-6 quý (đăng ký -> thuê đất -> bàn giao), kiểm định chưa xác nhận; lag do kiểm định chọn, không gán trước. '
                 'Các dự án siêu lớn tại TP.HCM 2026 làm số tháng méo (đỉnh quý vẫn nằm trong tổng 12 tháng).',
         'source_chart': [{'block': 'kcn-de-fdiflow', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'FDI đăng ký và thực hiện, 2022–2028F (HSC Hình 11)'},
                          {'block': 'kcn-de-fdiprov', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'FDI đăng ký theo tỉnh, 10T/2026 (HSC Hình 7)'}],
         'transform_note': 'Chart gốc là FDI đăng ký theo NĂM (cột, đã gồm góp vốn) và theo tỉnh, không phải chuỗi tháng; chu kỳ dùng tổng 12 tháng rồi YoY. Cộng 12 tháng khớp chart ở 2022, 2024, 2025; 2023 lệch (chart 39,4, chuỗi NSO 36,6 tỷ USD).'},
        {'id': 'fdi_realized', 'label': 'FDI thực hiện', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all', 'ref'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 8],
         'adapter': ind_realized, 'source': 'Tổng cục Thống kê qua WiData', 'source_url': None,
         'note': 'Vốn giải ngân thực tế của nhà đầu tư nước ngoài; một vế của chuỗi điều khiển pha. Vai trò đồng pha theo cấu hình; file series thu thập ghi "leading", chưa có kiểm chứng riêng.',
         'source_chart': {'block': 'kcn-de-fdiflow', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'FDI đăng ký và thực hiện, 2022–2028F (HSC Hình 11)'},
         'transform_note': 'Chart gốc là FDI thực hiện theo NĂM; cộng 12 tháng khớp chart 2022-2025 (22,4/23,2/25,4/27,6 tỷ USD). Chu kỳ dùng tổng 3 tháng so cùng kỳ (yoy3m).'},
        {'id': 'fdi_mach_import', 'label': 'Nhập khẩu máy móc khối FDI', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all', 'ref'], 'status': 'actual', 'known_lag_days': 15,
         'lag_range': [0, 8], 'adapter': ind_mach_fdi, 'source': 'Tổng cục Hải quan qua WiData', 'source_url': None,
         'note': 'Nhà máy FDI đang lắp đặt thường SAU khi thuê đất, nên có thể trùng pha hoặc trễ so với doanh thu bàn giao; vai trò do kiểm định quyết. '
                 'Một vế của chuỗi điều khiển pha. Vai trò đồng pha theo cấu hình; file series thu thập ghi "leading". Chưa có chart gốc trong Bức tranh ngành.'},
        {'id': 'fdi_activity_z', 'label': 'Chỉ số hoạt động FDI (z-score gộp)', 'unit': 'độ lệch chuẩn', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all', 'ref'], 'status': 'proxy', 'known_lag_days': 15,
         'lag_range': [0, 8], 'adapter': ind_activity_z,
         'formula': 'trung bình của z-score cuốn chiếu 36 tháng (>= 18 quan sát, chỉ dữ liệu đến t) của tăng trưởng 3 tháng so cùng kỳ: '
                    'FDI thực hiện và nhập khẩu máy móc khối FDI',
         'source': 'Tính từ WiData (Tổng cục Thống kê, Hải quan)', 'source_url': None,
         'note': 'Bản tổng hợp tái lập được của hai vế điều khiển pha, dùng để so sánh mức độ so với lịch sử gần đây.'},
        {'id': 'iip_mfg', 'label': 'IIP ngành chế biến, chế tạo', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all', 'ref'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 8],
         'adapter': ind_iip, 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Sản xuất công nghiệp của khối FDI quyết định cầu thuê nhà xưởng, đất KCN. Chuỗi từ 2019-01.',
         'source_chart': {'block': 'kcn-de-iip', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'IIP công nghiệp chế biến, chế tạo so cùng kỳ'},
         'transform_note': 'Chart gốc và chu kỳ cùng chuỗi IIP chế biến, chế tạo (% so cùng kỳ, theo tháng); chu kỳ dùng mức, không biến đổi. Chart nằm trong mục "Chỉ báo bổ trợ" (mở rộng).'},
        {'id': 'pmi_mfg', 'label': 'PMI ngành sản xuất', 'unit': 'điểm', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all', 'ref'], 'status': 'actual', 'known_lag_days': 1, 'lag_range': [0, 8],
         'adapter': ind_pmi, 'source': 'S&P Global qua WiData', 'source_url': None,
         'note': 'Trên 50 là mở rộng. Chuỗi từ 2015-07; đo tâm lý sản xuất, không riêng khối FDI. Chưa có chart gốc trong Bức tranh ngành.'},
        {'id': 'kcn_absorption_ttm', 'label': 'Hấp thụ KCN cấp 1 (Bắc + Nam), tổng 4 quý', 'unit': 'ha/4 quý', 'freq': 'Q', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy', 'season': False, 'views': ['all', 'ref'], 'status': 'partial', 'known_lag_days': 35,
         'lag_range': [0, 6], 'adapter': ind_absorption_ttm,
         'formula': 'tổng diện tích hấp thụ ròng (ha) của thị trường cấp 1 miền Bắc và miền Nam trong 4 quý gần nhất; đặt tại tháng cuối quý, tăng trưởng so với 4 quý cùng kỳ',
         'source': 'CBRE Việt Nam (Tier-1) qua báo cáo Vietcap 03/11/2026; đọc từ biểu đồ, không gồm MOU', 'source_url': None,
         'note': 'Chỉ từ 2022Q1 (19 quý): tăng trưởng 4 quý chỉ có từ 2023Q4 nên chưa đủ n kiểm định. Địa giới đổi sau sáp nhập tỉnh 7/2025. '
                 'Ngày công bố (known) là giả định quý + 35 ngày; số lấy từ báo cáo 03/11/2026, có thể đã được CBRE hiệu chỉnh. '
                 'Số Q3/2026 là phần dư ước tính (9 tháng trừ nửa đầu năm), CBRE không công bố trực tiếp.',
         'source_chart': [{'block': 'kcn-de-roll', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'Tổng hấp thụ 4 quý trượt · CBRE Tier 1'},
                          {'block': 'kcn-de-abs', 'tab': 'mt2', 'sub': 'mt2-pp-demand', 'label': 'Hấp thụ ròng đất KCN theo quý · CBRE Tier 1'}],
         'transform_note': 'Chart gốc cùng bộ số CBRE (Bắc, Nam tách hai đường, số hóa từ biểu đồ ±1 ha); chu kỳ cộng Bắc + Nam rồi lấy tổng 4 quý và YoY.'},
    ],
    'drivers': [
        {'id': 'd_fdi_commit', 'stage': 'economic', 'label': 'Vốn FDI cam kết', 'text': 'Giả thuyết: vốn FDI đăng ký (toàn nền kinh tế, gồm góp vốn và TP.HCM) đi trước cầu thuê đất KCN; kiểm định chưa xác nhận. Thuế quan Mỹ và chính sách thu hút đầu tư làm thay đổi dòng vốn.',
         'indicators': ['fdi_registered_ttm']},
        {'id': 'd_fdi_exec', 'stage': 'volume', 'label': 'Giải ngân, máy móc và sản xuất', 'text': 'FDI thực hiện, nhập khẩu máy móc khối FDI, IIP và PMI cho biết nhà đầu tư đang triển khai nhà máy thật.',
         'indicators': ['fdi_realized', 'fdi_mach_import', 'fdi_activity_z', 'iip_mfg', 'pmi_mfg']},
        {'id': 'd_absorption', 'stage': 'volume', 'label': 'Hấp thụ và bàn giao đất', 'text': 'Diện tích thuê ròng cấp 1 là sản lượng của doanh nghiệp KCN; bàn giao đất mới được ghi nhận doanh thu một lần.',
         'indicators': ['kcn_absorption_ttm']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá thuê đất', 'text': 'Quỹ đất sạch hạn chế nên giá thuê đi lên; chuỗi giá thuê công khai mới 7 quý và đứt địa giới 2025Q3, chưa dùng làm chỉ báo.',
         'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên gộp phụ thuộc giá vốn đền bù, san lấp, hạ tầng và tỷ trọng đất đã giải phóng bàn giao trong kỳ (50-70%).',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST theo lô', 'text': 'Doanh thu ghi nhận theo diện tích bàn giao nên lệch pha 2-3 quý so với hấp thụ; dùng TTM 4 quý để giảm nhiễu lô lớn.',
         'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 8], 'seed': 7},
    'sources': {
        'operating': 'Tổng cục Thống kê (FDI thực hiện, IIP), Hải quan (nhập khẩu máy móc khối FDI) qua WiData',
        'prices': 'VNDirect finfo (giá điều chỉnh cổ tức, ngày nạp BCTC)',
        'financials': 'BCTC quý (VNDirect finfo, hiển thị là WiData), data/kcn-financials.json, quy đổi TTM 4 quý',
        'market_survey': 'CBRE Việt Nam qua báo cáo Vietcap 03/11/2026 (hấp thụ)',
    },
    'notes': [
        'Chu kỳ chỉ đo phía cầu vĩ mô (FDI, IIP, PMI, hấp thụ). Giá thuê, biên gộp và doanh thu bàn giao có driver nhưng chưa có chỉ báo; pha FDI (cầu vĩ mô) và pha lợi nhuận (doanh nghiệp, theo lô bàn giao) có thể lệch nhau, không đồng nghĩa với giá cổ phiếu.',
        'Tổng 8 mã trộn BCTC hợp nhất (KBC, IDC, SZC, SIP, TIP) với BCTC riêng (LHG, NTC, D2D).',
        'BCTC dùng TTM 4 quý (doanh thu, lợi nhuận gộp, LNST cổ đông mẹ): mỗi dòng tài chính, tăng trưởng và biên là TTM, không phải quý riêng lẻ; quý thiếu 1 trong 4 quý thì để trống.',
        'Doanh thu KCN ghi nhận theo lô bàn giao nên một quý lẻ có thể gấp nhiều lần quý khác; TTM giảm nhưng không loại bỏ hiệu ứng lô lớn (xem top_share).',
        'Kiểm định dùng chuỗi TTM chồng lấn 3/4 mẫu liền kề: HAC lag 2 có thể đánh giá thấp sai số, nên đọc kết quả thận trọng.',
        'KBC, D2D, SIP, IDC có thêm mảng đô thị, thủy điện, tiện ích: doanh thu KCN không tách riêng được từ BCTC.',
        'Không dùng SNZ, SZL, TID (công ty mẹ của SZC, D2D, TIP: trùng lặp) và PHR, GVR, DPR (thuộc ngành Cao su).',
        'Chỉ báo hấp thụ CBRE là chuỗi quý đặt tại tháng cuối quý nên data_quality liệt kê các tháng giữa quý là khoảng trống (không nội suy).',
        'Giá thuê và tỷ lệ lấp đầy C&W chỉ 7-8 quý và đứt địa giới 2025Q3: chưa dùng làm chỉ báo điều khiển.',
    ],
    'meta_notes': [
        'method_notes: gia tốc d so với 3 tháng trước (lag 3), cần 4 tháng liên tiếp để xác nhận chuyển chế độ và biên độ d 5 điểm %: chuỗi FDI tháng nhiễu, lag 1 hoặc xác nhận 3 tháng cho nhiều tín hiệu đảo chiều giả khi tăng trưởng vẫn cao.',
        'method_notes: chuỗi điều khiển pha là trung bình nhân của FDI thực hiện và nhập khẩu máy móc khối FDI (thay cho z-score gộp vì z-score có thể âm); '
        'z-score gộp được cung cấp riêng ở chỉ báo fdi_activity_z.',
        'method_notes: FDI đăng ký (toàn nền kinh tế) chỉ là giả thuyết dẫn doanh thu 5-6 quý, kiểm định chưa xác nhận; lag chọn bởi kiểm định trong [0, 18] tháng, p nhân số lag đã thử và hiệu chỉnh Holm.',
        'method_notes: nhập khẩu máy móc khối FDI có thể là chỉ báo đồng pha hoặc trễ (máy móc về sau khi đã thuê đất); không gắn nhãn dẫn dắt.',
        'method_notes: các dòng tài chính là TTM 4 quý (cơ sở: ttm_4q), không so sánh trực tiếp với số quý đơn lẻ.',
    ],
}
