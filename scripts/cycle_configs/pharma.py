"""Cấu hình Chu kỳ ngành Dược & y tế (chế độ momentum). Builder: scripts/sector_cycle_build.py pharma. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: dân số già + thu nhập + độ phủ BHYT (~99 triệu người) -> lượt khám chữa bệnh, đơn thuốc (kênh ETC đấu thầu bệnh viện, OTC nhà thuốc)
-> sản lượng sản xuất thuốc (IIP) và giá bán bị quản lý (thầu, kê khai; CPI y tế chỉ là proxy) -> chi phí đầu vào (API/tá dược nhập ~80-90%,
phần lớn từ Trung Quốc, Ấn Độ; USD/VND) -> biên gộp -> LNST.
Dược là nhu cầu thiết yếu, giá bị quản lý: chu kỳ kinh doanh yếu; biến động doanh thu/lợi nhuận đến từ lịch thầu, giá API/tỷ giá, đợt dịch.
Vì vậy dùng chế độ `momentum` (tăng tốc / ổn định / chậm lại), không ép 4 pha.
Chuỗi điều khiển (op) = chỉ số liên hoàn IIP sản xuất thuốc, hóa dược và dược liệu (NSO) dựng từ yoy; xem RESEARCH.md phần "Quyết định".
Dữ liệu thô: data/raw/cycle/pharma/series/*.json (scout) + data/pharma-financials.json (6 mã sản xuất).
"""
from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SERIES = 'data/raw/cycle/pharma/series/'
FIN_SRC = 'data/pharma-financials.json'
TICKERS = ['DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN']
GROUPS = {t: 'mfg' for t in TICKERS}
# Mốc "hôm nay" dùng để loại điểm có ngày known ở tương lai (as-of). Có thể ghi đè bằng biến môi trường CYCLE_ASOF khi dựng lại lịch sử.
import os  # noqa: E402
TODAY = os.environ.get('CYCLE_ASOF') or dt.date.today().isoformat()

TET = {'2019-02': 'Tết 05/02', '2020-01': 'Tết 25/01', '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02', '2023-01': 'Tết 22/01',
       '2024-02': 'Tết 10/02', '2025-01': 'Tết 29/01', '2026-02': 'Tết 17/02'}
EVENTS = {'2020-03': 'Covid-19 đợt đầu: nhu cầu/tích trữ thuốc', '2020-04': 'Covid-19: giãn cách xã hội', '2020-09': 'Nền tháng 9/2019 rất thấp (-23%): yoy 2020 bị khuếch đại',
          '2021-07': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-08': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-09': 'Covid-19 đợt 4: giãn cách phía Nam',
          '2025-10': 'Tháng nền thấp (-19% yoy): làm tăng yoy 10/2026',
          '2026-10': 'IIP +49,6% yoy: chủ yếu hiệu ứng nền tháng 10/2025 thấp (-19%), không phải tăng tốc thật; giữ nguyên số'}
VINTAGE = ('NSO: số hiệu chỉnh mới nhất của từng kỳ (không phải số công bố lần đầu); ngày known ước +7 ngày: nguy cơ look-ahead nhẹ.')


def _flags(p):
    f = [x for x in (('Tết: ' + TET[p]) if p in TET else None, EVENTS.get(p)) if x]
    return '; '.join(f) or None


def _rows(name):
    return A.read_json(SERIES + name + '.json')['rows']


def _series(name, tag=False):
    """Đọc chuỗi scout; loại điểm có known sau TODAY (chưa công bố thật theo lịch bảo thủ) - không look-ahead."""
    out = []
    for x in _rows(name):
        if not x.get('known') or x['known'] > TODAY:
            continue
        row = {'p': x['p'], 'v': x['v'], 'known': x['known']}
        fl = _flags(x['p']) if tag else None
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def ser(name, tag=False):
    return lambda: _series(name, tag)


def op_iip_index():
    """Chỉ số liên hoàn IIP sản xuất thuốc dựng từ yoy NSO: 2018 = 100 mỗi tháng (mức cơ sở quy ước);
    chỉ số(m, Y) = chỉ số(m, Y-1) x (1 + yoy(m, Y)). Chỉ số/chỉ số cùng tháng năm trước - 1 = yoy NSO công bố."""
    src = _series('iip_pharma_yoy')
    yoy = {x['p']: x['v'] for x in src}
    known = {x['p']: x['known'] for x in src}
    first = min(yoy)
    out, level = [], {}
    for m in range(1, 13):
        p = f'{int(first[:4]) - 1}-{m:02d}'
        level[p] = 100.0
        out.append({'p': p, 'v': 100.0, 'known': known.get(first[:5] + f'{m:02d}'), 'flag': 'Mức cơ sở quy ước (2018 = 100), không phải số công bố'})
    for p in sorted(yoy):
        base = level.get(ce.month_add(p, -12))
        v = None if yoy[p] is None or base is None else base * (1 + yoy[p] / 100)
        level[p] = v
        row = {'p': p, 'v': v, 'known': known.get(p)}
        fl = _flags(p)
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def ind_iip_yoy():
    return _series('iip_pharma_yoy', tag=True)


def ind_kcb_visits_yoy():
    """Lượt KCB BHYT lũy kế so cùng mốc YTD năm trước (%). Chỉ tính khi có cả hai mốc; known = max known hai mốc; không nội suy."""
    rows = _series('bhyt_kcb_visits_ytd')
    raw = {x['p']: x for x in _rows('bhyt_kcb_visits_ytd')}
    byp = {x['p']: x for x in rows}
    out = []
    for p in sorted(byp):
        b = byp.get(ce.month_add(p, -12))
        if not b or not b['v']:
            continue
        x = byp[p]
        lb = raw[p].get('lower_bound') or raw[b['p']].get('lower_bound')
        pre = raw[p].get('prelim') or raw[b['p']].get('prelim')
        fl = '; '.join(s for s in (('Số "trên/hơn" (cận dưới)' if lb else None), ('Sơ bộ' if pre else None)) if s) or None
        row = {'p': p, 'v': (x['v'] / b['v'] - 1) * 100, 'known': max(x['known'], b['known'])}
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def build_fin():
    """6 mã sản xuất thuốc (DHG, IMP, DBD, TRA, DMC, DVN). FRT (bán lẻ đa ngành: điện máy + Long Châu) và TNH (bệnh viện) không vào rổ vận hành."""
    f = A.read_json(FIN_SRC)
    items = ('revenue', 'gross', 'npat_parent')
    return {'schema': f.get('schema'), 'captured': f.get('captured'), 'source': f.get('source'), 'unit': f.get('unit'),
            'periods': f['periods'], 'companies': [{'ticker': t, 'group': 'mfg'} for t in TICKERS], 'consolidation': [],
            'data': {t: {k: f['data'][t][k] for k in items} for t in TICKERS}}


T = ['revenue_yoy', 'npat_yoy', 'gm_chg']
CONFIG = {
    'key': 'pharma', 'page': 'Duoc', 'label': 'Dược & y tế', 'benchmark': 'VNINDEX',
    'mode': 'momentum',
    'mode_reason': ('Dược là nhu cầu thiết yếu, giá bán bị quản lý (thầu, kê khai, thanh toán BHYT) nên chu kỳ kinh doanh yếu: sản xuất thuốc không có pha co hẹp-mở rộng đều đặn '
                    'mà dao động theo lịch thầu, đợt dịch (2020-2021) và hiệu ứng nền. Vì vậy chỉ theo dõi động lượng vận hành (tăng tốc/ổn định/chậm lại) '
                    'và kiểm định chỉ báo với doanh thu, LNST, biên của rổ sản xuất thuốc; không ép 4 pha.'),
    'phase': {'transform': 'yoy3m', 'lag': 3, 'confirm': 3, 'band_g': 0.02, 'band_d': 0.05},
    'fin': {'obj': build_fin()},
    'market': {'path': 'data/raw/cycle/pharma/market.json'},
    'tickers': TICKERS,
    'ops': {
        'iip_pharma': {
            'label': 'Chỉ số sản xuất thuốc, hóa dược và dược liệu (liên hoàn, 2018 = 100)', 'unit': 'chỉ số liên hoàn',
            'scope': 'Sản xuất thuốc, hóa dược và dược liệu toàn quốc (không riêng doanh nghiệp niêm yết)', 'adapter': op_iip_index,
            'source': 'Cục Thống kê (NSO) - chỉ số sản xuất công nghiệp (IIP) so cùng tháng năm trước',
            'note': ('Dựng lại từ yoy NSO: chỉ số(m, Y) = chỉ số(m, Y-1) x (1 + yoy), 2018 = 100 mỗi tháng (mức cơ sở quy ước), nên chỉ số/chỉ số cùng tháng - 1 = yoy công bố; '
                     'không phải mức tuyệt đối. Tăng trưởng 3 tháng (g3) làm mượt Tết và hiệu ứng nền. ' + VINTAGE),
            'phase_note': 'Chế độ momentum: chỉ đo tăng tốc/chậm lại của tăng trưởng 3 tháng so cùng kỳ (so với 3 tháng trước), không gán pha chu kỳ.'},
    },
    'views': {
        'all': {'label': 'Dược sản xuất (DHG, IMP, DBD, TRA, DMC, DVN)', 'color': '#2938A8', 'tickers': TICKERS, 'groups': ['mfg'], 'op': 'iip_pharma'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'iip_pharma_yoy', 'label': 'IIP sản xuất thuốc (tháng, so cùng tháng năm trước)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ser('iip_pharma_yoy', True), 'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'note': 'Đã là yoy nên không chuẩn hóa mùa vụ; tháng đơn nhiễu (Tết, Covid, hiệu ứng nền) - dùng chỉ số liên hoàn và g3 làm chuỗi điều khiển. ' + VINTAGE},
        {'id': 'import_api_usd', 'label': 'Nhập khẩu nguyên phụ liệu dược phẩm (API/tá dược)', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'leading',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 15, 'lag_range': [0, 6],
         'adapter': ser('import_api_usd'), 'source': 'Tổng cục Hải quan qua WiData', 'source_url': None,
         'note': 'Giả thuyết: nhập API tăng = đặt hàng sản xuất tăng, dẫn sản lượng 1-3 tháng; là giá trị tiền nên gồm cả giá API/tỷ giá. Nhãn dẫn dắt chỉ là giả thuyết; kết luận lấy từ kiểm định lag.'},
        {'id': 'import_api_china_share', 'label': 'Tỷ trọng Trung Quốc trong nhập API', 'unit': '%', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'targets': ['npat_yoy', 'gm_chg'], 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 15,
         'lag_range': [0, 6], 'adapter': ser('import_api_china_share'),
         'formula': 'nhập API từ Trung Quốc / (Trung Quốc + Ấn Độ + khác) x 100; chỉ tính tháng đủ 3 số, loại tháng "khác" <= 1 triệu USD (nghi lỗi trừ)',
         'source': 'Tổng cục Hải quan qua WiData (bảng 63 và 64)', 'source_url': None,
         'note': 'Rủi ro tập trung nguồn cung đầu vào: tỷ trọng cao = dễ tăng giá/đứt chuỗi cung ứng, nén biên. Chỉ kiểm với LNST và biên.'},
        {'id': 'import_drugs_usd', 'label': 'Nhập khẩu dược phẩm (thành phẩm)', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': -1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 15, 'lag_range': [0, 3],
         'adapter': ser('import_drugs_usd'), 'source': 'Tổng cục Hải quan', 'source_url': None,
         'note': 'Giả thuyết: thuốc ngoại (nhóm 1-2, kênh ETC) cạnh tranh thuốc nội nên chiều tác động lên doanh nghiệp nội là âm; chiều chưa chắc (cũng phản ánh nhu cầu thuốc đặc trị) - để kiểm định quyết định.'},
        {'id': 'cpi_health_yoy', 'label': 'CPI thuốc và dịch vụ y tế (so cùng kỳ)', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 7, 'lag_range': [0, 3],
         'adapter': ser('cpi_health_yoy'), 'formula': 'CPI nhóm thuốc và dịch vụ y tế so cùng kỳ (NSO) làm proxy giá bán; gồm cả giá dịch vụ khám chữa bệnh, không phải giá xuất xưởng',
         'source': 'Cục Thống kê (NSO) báo cáo kinh tế - xã hội tháng', 'source_url': None,
         'note': 'Giá thuốc bị quản lý nên ASP ít biến động; đây chỉ là proxy giá bán lẻ nhóm y tế.'},
        {'id': 'bhyt_kcb_visits_yoy', 'label': 'Lượt KCB BHYT lũy kế so cùng mốc năm trước', 'unit': '% so cùng mốc', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 15, 'lag_range': [0, 3],
         'adapter': ind_kcb_visits_yoy,
         'formula': 'lượt KCB BHYT lũy kế từ 1/1 đến cuối tháng p / lượt cùng mốc năm trước - 1 (chỉ khi có cả hai mốc); known = max known hai mốc',
         'source': 'BHXH Việt Nam (giao ban) qua Bộ Tài chính/báo chí', 'source_url': None,
         'note': 'Mốc thưa, chép tay từ báo chí; một số số "trên/hơn" (cận dưới) và sơ bộ - đánh dấu từng dòng. Chỉ so cùng mốc, không nội suy tháng thiếu. Quá ngắn để kiểm định.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Dân số già, thu nhập, độ phủ BHYT', 'text': 'Nhu cầu thuốc và dịch vụ y tế tăng cấu trúc theo dân số già và BHYT phủ ~99 triệu người; quỹ BHYT trả qua bệnh viện (ETC), người dân tự chi (OTC).',
         'indicators': ['bhyt_kcb_visits_yoy']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng sản xuất thuốc', 'text': 'Sản lượng generic nội địa (IIP), nhập API đặt hàng trước 1-3 tháng; thầu bệnh viện làm doanh thu dao động theo quý.',
         'indicators': ['iip_pharma_yoy', 'import_api_usd']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán bị quản lý', 'text': 'Giá thầu/kê khai ít biến động; thuốc ngoại nhập khẩu cạnh tranh nhóm 1-2; CPI y tế chỉ là proxy.',
         'indicators': ['cpi_health_yoy', 'import_drugs_usd']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'API và tỷ giá', 'text': 'API nhập ~80-90%, chủ yếu từ Trung Quốc và Ấn Độ; tỷ trọng nguồn Trung Quốc cao là rủi ro giá và chuỗi cung ứng.',
         'indicators': ['import_api_china_share', 'import_api_usd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên generic 40-50%; ETC thấp hơn OTC; giá API và cơ cấu kênh quyết định biên.', 'indicators': ['import_api_china_share']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu tăng khá đều; LNST nhạy với biên, chi phí bán hàng và lịch thầu.', 'indicators': []},
    ],
    'validation': {'targets': T, 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - IIP sản xuất thuốc, CPI thuốc và dịch vụ y tế; Tổng cục Hải quan - nhập API và thuốc (WiData); BHXH Việt Nam - lượt KCB BHYT',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/pharma-financials.json - 6 mã sản xuất thuốc',
    },
    'notes': [
        'Chế độ momentum: không gán pha và không có sự kiện A/B; chỉ động lượng vận hành, chỉ báo và kiểm định.',
        'Rổ vận hành 6 mã sản xuất thuốc (DHG, IMP, DBD, TRA, DMC, DVN). FRT (bán lẻ đa ngành: điện máy + nhà thuốc Long Châu, BCTC không tách mảng) và TNH (bệnh viện tư, lỗ kéo dài) không đại diện sản xuất thuốc nên loại khỏi rổ và tổng hợp BCTC; bán lẻ/bệnh viện chỉ 1 mã nên không tách phân ngành.',
        'DVN (Vinapharm) là tổng công ty có nhiều công ty con/liên kết, thiên phân phối; giữ trong rổ nhưng đóng góp lợi nhuận gộp thấp.',
        'Kênh ETC/OTC từng mã chưa có dữ liệu định lượng; mô tả DHG/TRA thiên OTC, IMP/DBD thiên ETC chỉ là ghi chú.',
        'IIP là đo vĩ mô toàn ngành chứ không riêng doanh nghiệp niêm yết; chu kỳ độc lập ít (2020-2021 Covid, 2023-2024 thầu).',
        'Ngày known của chuỗi Hải quan tháng 11/2026 là 15/12/2026 (lịch bảo thủ) - sau ngày dựng nên bị loại khỏi chuỗi (as-of); WiData đã có số từ 03/12 nhưng không dùng để không look-ahead theo lịch.',
        'Chưa có chuỗi doanh thu ETC/OTC theo quý; số liệu trúng thầu (Cục Quản lý Dược) chỉ từ 05/2025 (5 quý) nên không đưa vào chỉ báo; chi phí KCB BHYT lũy kế quá thưa (2 điểm so được cùng mốc).',
        VINTAGE,
    ],
    'meta_notes': [
        'Phương pháp: chuỗi điều khiển = chỉ số liên hoàn IIP sản xuất thuốc (g3 = tăng trưởng 3 tháng so cùng kỳ; d = đổi so 3 tháng trước; ngưỡng tăng tốc/chậm lại 5 điểm %). Nhãn dẫn dắt/đồng thời của chỉ báo chỉ là giả thuyết kinh tế, kết luận lấy từ kiểm định lag.',
        'Ngoại lệ: Tết, Covid-19 2020-2021 và hiệu ứng nền 10/2026 được gắn cờ từng tháng, không xóa số, không nội suy.',
        'Chỉ số IIP liên hoàn dựng lại từ yoy NSO, không phải mức tuyệt đối; các tháng 2018 là mức cơ sở quy ước.',
    ],
}
