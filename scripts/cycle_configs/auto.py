"""Cấu hình Chu kỳ ngành Ô tô - Xe máy. Builder: scripts/sector_cycle_build.py auto. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: thu nhập hộ gia đình + tín dụng/lãi suất + chính sách thuế phí (lệ phí trước bạ, TTĐB, ưu đãi xe điện)
-> cầu xe (doanh số giao khách) -> volume + ASP/mix (khuyến mãi, CBU vs CKD, xe điện) -> biên gộp (đại lý mỏng 6-9%; nhà lắp ráp
chịu đòn bẩy hoạt động, tỷ giá, linh kiện nhập) -> LNST (cộng lãi vay tồn kho, liên doanh hạch toán vốn chủ).
Pha điều khiển bởi doanh số ô tô CKD thành viên VAMA (chuỗi nhất quán định nghĩa 2014-2026, có số gốc VAMA).
KHÔNG gồm VinFast (ngoài VAMA, ~40-45% thị trường 2025-26) và Hyundai Thành Công (công bố riêng).
Biến chính sách (giảm 50% lệ phí trước bạ, 4 đợt) chỉ là chú thích/điều kiện trên chuỗi, không vào op và không vào validation.

Dữ liệu thô: data/raw/cycle/auto/series/*.json (scout), gốc data/auto-sales.json, data/auto-financials.json, NSO, Hải quan (Wi 92797), Wi bảng lãi suất.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES_DIR = ROOT / 'data/raw/cycle/auto/series'

# Các tháng nằm trọn trong thời gian hiệu lực giảm 50% lệ phí trước bạ ô tô lắp ráp trong nước (series/auto_regfee_cut.json):
# 2020-07..12 (NĐ 70/2020), 2021-12..2022-05 (NĐ 103/2021), 2023-07..12 (NĐ 41/2023), 2024-09..11 (NĐ 109/2024).
# Chính sách kéo cầu về trước rồi hụt sau: gắn cờ điều kiện, KHÔNG loại số thật.
FLAG_REGFEE = 'Đang giảm 50% lệ phí trước bạ ô tô lắp ráp trong nước (điều kiện chính sách; cầu bị kéo trước/hụt sau)'
# VAMA đổi phạm vi báo cáo TỔNG ở 2017-01 và 2025-04 (CKD không đổi); chỉ dùng cho chuỗi tổng.
BREAK_VAMA_TOTAL = ('2017-01', '2025-04')


def _raw(name: str) -> dict:
    return json.loads((SERIES_DIR / f'{name}.json').read_text(encoding='utf-8'))


def series(name: str, flags: dict | None = None, upto: str | None = None) -> list:
    """Đọc series/<name>.json của scout -> [{p, v, known, flag?}]. v=None bị bỏ; tháng khuyết để trống (không nội suy)."""
    out = []
    for x in _raw(name)['rows']:
        if x.get('v') is None or (upto and x['p'] > upto):
            continue
        row = {'p': x['p'], 'v': float(x['v']), 'known': x.get('known')}
        if flags and x['p'] in flags:
            row['flag'] = flags[x['p']]
        out.append(row)
    return out


def _regfee_months() -> dict:
    return {x['p']: FLAG_REGFEE for x in _raw('auto_regfee_cut')['rows'] if x.get('v') == 1}


def op_vama_ckd():
    return series('auto_vama_ckd', _regfee_months())


def ind_vama_total():
    """Tổng VAMA chỉ lấy đoạn 2018-01..2025-03 (cùng phạm vi thành viên VAMA, liền mạch) để YoY không vượt mốc đổi phạm vi
    2017-01 / 2025-04. Từ 2025-04 (toàn thị trường, cao hơn 6.000-8.700 xe/tháng) chưa đủ 12 tháng cùng phạm vi để tính YoY nên không đưa vào."""
    rows = [x for x in series('auto_vama_total', upto='2025-03') if x['p'] >= '2018-01']
    if rows:
        rows[-1] = {**rows[-1], 'flag': 'Đứt gãy phạm vi từ 2025-04 (VAMA báo toàn thị trường): chuỗi dừng ở đây, không tính YoY xuyên mốc'}
    return rows


def op_car_output():
    return series('auto_car_output')


def _recon_note():
    """Đối chiếu cố định (tính từ data/auto-sales.json mỗi lần dựng): YoY 3 tháng gần nhất của CKD (điều khiển pha) với VAMA công bố,
    Hyundai TC, VinFast và tổng 3 nguồn (cùng cách cộng với chart asHero 'Tất cả'). Thiếu số ở cửa sổ nào thì bỏ cả ghi chú, không điền."""
    try:
        s = json.loads((ROOT / 'data/auto-sales.json').read_text(encoding='utf-8'))
        ser = {'ckd': s['vama']['ckd'], 'rep': s['vama']['reported'], 'hy': s['hyundai']['total'], 'vf': s['vinfast']['month']}
    except (OSError, KeyError, ValueError):
        return None
    ser['tot'] = {k: ser['rep'][k] + ser['hy'][k] + ser['vf'][k] for k in set(ser['rep']) & set(ser['hy']) & set(ser['vf'])}

    def win(d, end, shift):
        y, m = map(int, end.split('-'))
        ks = []
        for i in range(3):
            t = y * 12 + (m - 1) - i - shift
            ks.append(f'{t // 12}-{t % 12 + 1:02d}')
        return sum(d[k] for k in ks) if all(k in d for k in ks) else None

    end = min(max(ser['hy']), max(ser['vf']), max(ser['rep']), max(ser['ckd']))
    out = {}
    for k, d in ser.items():
        a, b = win(d, end, 0), win(d, end, 12)
        if not a or not b:
            return None
        out[k] = (a / b - 1) * 100
    f = lambda v: ('+' if v > 0 else '-' if v < 0 else '') + f'{abs(v):.1f}'.replace('.', ',') + '%'
    t = end.split('-')
    return (f'Đối chiếu YoY 3 tháng đến T{int(t[1])}/{t[0]}: CKD VAMA {f(out["ckd"])} (điều khiển pha) so với VAMA công bố {f(out["rep"])}, '
            f'Hyundai TC {f(out["hy"])}, VinFast {f(out["vf"])}, tổng ba nguồn {f(out["tot"])}. Pha chỉ đo CKD thành viên VAMA, không phải toàn thị trường '
            '(xem chart doanh số theo nguồn công bố ở Bức tranh ngành, tab Ô tô).')


_RECON = _recon_note()


CONFIG = {
    'key': 'auto', 'page': 'O-to-xe-may', 'label': 'Ô tô - Xe máy', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': ('Cầu ô tô là chu kỳ tín dụng - chính sách rõ: 2020 (Covid, giảm lệ phí trước bạ), 2022 (nới chính sách, bùng nổ cầu), 2023 (lãi suất cao, '
                    'doanh số rơi), 2024-2025 (phục hồi theo giảm lệ phí và lãi suất thấp lại). Doanh số CKD đảo chiều theo YoY 3 tháng; '
                    'nhưng bằng chứng backtest hẹp (5 mã, 1-3 chu kỳ) nên kết luận đầu tư có thể là "chưa đủ bằng chứng".'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.02},
    'fin': {'path': 'data/auto-financials.json'},
    'market': {'path': 'data/raw/cycle/auto/market.json'},
    'regime_flags': {
        'regfee_cut': {'months': 'series/auto_regfee_cut.json (v=1)', 'label': FLAG_REGFEE, 'exclude_from_backtest': False,
                       'exclude_from_validation': False, 'role': 'điều kiện/chú thích, không phải chỉ báo'},
        'vama_total_scope_break': {'at': list(BREAK_VAMA_TOTAL), 'label': 'VAMA đổi phạm vi báo cáo tổng; không tính YoY xuyên mốc', 'applies_to': 'auto_vama_total'},
        'covid_shock': {'from': '2020-04', 'to': '2020-09', 'label': 'Covid-19 (quý 2-3/2020): cầu xe bị chặn bởi giãn cách, vẫn nằm trong kết quả chính; bản loại Covid chỉ là độ nhạy', 'exclude_from_backtest': False,
                        'exclude_from_validation': False, 'stress': True},
        'hax_scope_break': {'from': '2026Q2', 'label': 'HAX hợp nhất đại lý VinFast (Tương Lai Việt) từ cuối 2026Q1: phạm vi doanh thu/LNST nhóm tăng, YoY từ 2026Q2 không so cùng phạm vi'},
    },
    'ops': {
        'auto_vama_ckd': {
            'label': 'Doanh số ô tô lắp ráp CKD thành viên VAMA', 'unit': 'xe/tháng', 'scope': 'Ô tô CKD thành viên VAMA, không gồm VinFast và Hyundai Thành Công (đối chiếu các nguồn khác ở mục Giới hạn)',
            'adapter': op_vama_ckd, 'source': 'VAMA (thư bìa tháng) và báo chí dẫn VAMA; data/auto-sales.json vama.ckd',
            'note': ('Chuỗi nhất quán định nghĩa qua mốc đổi phạm vi VAMA 04/2025 (chỉ tổng và CBU đổi). Không gồm VinFast (~40-45% thị trường 2025-26, thuần điện, công bố riêng) '
                     'nên không phải toàn thị trường. Tháng thiếu số gốc (2014-03/04, 2015-08, 2017-10, 2018-08, 2019-04, 2020-06, 2023-02) để trống: YoY 3 tháng '
                     'trống tại các cửa sổ chứa tháng đó và cùng cửa sổ 12 tháng sau, không nội suy. Một số tháng nguồn là báo chí dẫn VAMA. '
                     'Tháng đang giảm 50% lệ phí trước bạ được gắn cờ (điều kiện chính sách).'),
            'phase_note': 'Pha đọc dưới điều kiện chính sách: cầu bị kéo về trước rồi hụt sau mỗi đợt giảm lệ phí trước bạ (2020-H2, 2021-12..2022-05, 2023-H2, 2024-09..11).'},
        'auto_car_output': {
            'label': 'Sản lượng ô tô sản xuất, lắp ráp trong nước (NSO)', 'unit': 'nghìn chiếc/tháng', 'scope': 'Toàn bộ doanh nghiệp (con, tải, khách), gồm VinFast',
            'adapter': op_car_output, 'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'Phương án dự phòng (đủ chuỗi tới 2026-11); gồm VinFast, xe tải, xe khách nên khác phạm vi VAMA; tháng gần nhất là số ước tính.'},
    },
    'views': {
        'all': {'label': 'Ô tô', 'color': '#2938A8', 'groups': ['dealer', 'maker', 'owner'], 'op': 'auto_vama_ckd'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'auto_vama_ckd', 'source_chart': {'el': 'asOrigin', 'block': 'oto-109', 'tab': 'mt2', 'sub': 'all', 'label': 'Nguồn gốc xe bán ra: lắp ráp trong nước (CKD) và nhập khẩu (CBU)'},
         'transform_note': 'Chart gốc (chế độ So cùng kỳ) vẽ CKD YoY theo từng tháng; chu kỳ dùng YoY 3 tháng (tổng 3 tháng so cùng kỳ), trễ 1 kỳ. Chart tổng hợp doanh số (asHero) là VAMA công bố + Hyundai TC + VinFast, khác phạm vi.',
         'label': 'Doanh số ô tô CKD thành viên VAMA', 'unit': 'xe/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 20, 'lag_range': [0, 3],
         'adapter': op_vama_ckd, 'source': 'VAMA (thư bìa) và báo chí dẫn VAMA', 'source_url': None,
         'note': 'Chuỗi điều khiển pha; đồng pha doanh thu đại lý. Không gồm VinFast. Số tháng khuyết để trống.'},
        {'id': 'auto_vama_total', 'source_chart': {'el': 'asHero', 'block': 'oto-101', 'tab': 'mt2', 'sub': 'all', 'label': 'Doanh số ô tô theo nguồn công bố'},
         'transform_note': 'Chart gốc vẽ số xe theo tháng/quý/năm (VAMA công bố, Hyundai TC, VinFast); chu kỳ chỉ dùng đoạn VAMA thành viên 2018-01..2025-03 và YoY 3 tháng.',
         'label': 'Tổng doanh số VAMA (đoạn 2018-01..2025-03, thành viên)', 'unit': 'xe/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 20, 'lag_range': [0, 3],
         'adapter': ind_vama_total, 'source': 'VAMA (thư bìa tháng); data/auto-sales.json vama.reported', 'source_url': None,
         'note': 'VAMA đứt gãy phạm vi ở 2017-01 và 2025-04: chỉ dùng đoạn cùng phạm vi (2018-01..2025-03), dừng ở mốc đổi; trùng nguồn với CKD nên không là bằng chứng độc lập.'},
        {'id': 'auto_car_output', 'source_chart': {'el': 'asSupply', 'block': 'oto-108', 'tab': 'mt2', 'sub': 'all', 'label': 'Sản xuất, nhập khẩu và doanh số ô tô'},
         'transform_note': 'Chart gốc vẽ sản lượng NSO (nghìn xe) theo tháng/quý cùng nhập khẩu và doanh số VAMA; chu kỳ dùng YoY 3 tháng của chuỗi sản lượng.',
         'label': 'Sản lượng ô tô trong nước (NSO)', 'unit': 'nghìn chiếc/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': op_car_output, 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Sản xuất (không phải bán lẻ), gồm VinFast và xe thương mại; tương quan với doanh thu đại lý thấp hơn CKD VAMA.'},
        {'id': 'auto_car_import_usd', 'source_chart': {'el': 'asImport', 'block': 'oto-110', 'tab': 'mt2', 'sub': 'all', 'label': 'Nhập khẩu ô tô nguyên chiếc theo nước'},
         'transform_note': 'Chart gốc vẽ kim ngạch USD theo nước và tổng theo quý (Wi 92797); chu kỳ dùng YoY 3 tháng của tổng tháng. KPI nhập khẩu ở Tổng quan dùng chuỗi Hải quan khác (số liệu có thể lệch).',
         'label': 'Kim ngạch nhập khẩu ô tô nguyên chiếc', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 10, 'lag_range': [0, 3],
         'adapter': lambda: series('auto_car_import_usd'), 'source': 'Tổng cục Hải quan qua WiData (Nhập khẩu Ô tô nguyên chiếc các loại)', 'source_url': None,
         'note': 'Giả thuyết dẫn 0-2 tháng, chưa kiểm chứng: validation chưa cho thấy độ trễ dương. Hàng về cảng trước khi đăng ký/giao khách. Theo USD nên gồm giá; tháng gần nhất là số sơ bộ.'},
        {'id': 'auto_retail_goods', 'label': 'Tổng mức bán lẻ hàng hóa', 'unit': 'tỷ đồng/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('auto_retail_goods'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Sức mua hộ gia đình theo giá hiện hành (gồm lạm phát). Tương quan cao với đại lý một phần do xu hướng chung, không là bằng chứng nhân quả.'},
        {'id': 'auto_moto_output', 'source_chart': {'el': 'mProd', 'block': 'oto-128', 'tab': 'mt2', 'sub': 'moto', 'label': 'Sản xuất và bán ra xe máy'},
         'transform_note': 'Chart gốc vẽ sản lượng xe máy NSO theo quý; chu kỳ dùng YoY 3 tháng của chuỗi tháng.',
         'label': 'Sản lượng xe máy (NSO)', 'unit': 'nghìn chiếc/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('auto_moto_output'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Xe máy ổn định, ít chu kỳ, không có mã niêm yết trong rổ; chỉ là chỉ báo phụ về sức mua.'},
        {'id': 'auto_credit_total', 'label': 'Dư nợ tín dụng toàn nền kinh tế', 'unit': 'tỷ đồng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 30, 'lag_range': [0, 3],
         'adapter': lambda: series('auto_credit_total'), 'source': 'NHNN qua WiData (macro_funding_credit_monthly) đối chiếu sbv-monthly', 'source_url': None,
         'note': 'Giả thuyết dẫn, chưa kiểm chứng (chỉ 9 quý, dấu ngược kỳ vọng). Chỉ từ 2023-06 (YoY từ 2024-06): quá ngắn để kiểm định. Proxy khả năng vay mua xe; chưa có dư nợ vay mua ô tô/tiêu dùng.'},
        {'id': 'auto_deposit_rate_12m', 'label': 'Lãi suất huy động 12 tháng (bình quân 3 nhóm NHTM)', 'unit': '% /năm', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 5, 'lag_range': [0, 3],
         'adapter': lambda: series('auto_deposit_rate_12m'),
         'formula': 'mean(lãi suất huy động 12 tháng bình quân tháng của NHTM Nhà nước, nhóm lớn MBB/ACB/TCB/VPB, nhóm khác); proxy chi phí vốn vay mua xe',
         'source': 'Ngân hàng thương mại qua WiData (bảng 42, tháng)', 'source_url': None,
         'note': 'Giả thuyết dẫn, chưa kiểm chứng (chỉ 9-10 quý). Chỉ từ 2024-06, chưa đủ một chu kỳ lãi suất; lãi suất vay mua xe không có chuỗi công khai.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Thu nhập, tín dụng và chính sách', 'text': 'Thu nhập hộ gia đình, tín dụng/lãi suất vay mua xe và chính sách thuế phí (giảm lệ phí trước bạ) quyết định cầu; chính sách kéo cầu về trước rồi hụt sau.',
         'indicators': ['auto_retail_goods', 'auto_credit_total', 'auto_deposit_rate_12m']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Doanh số và sản lượng', 'text': 'Doanh số CKD thành viên VAMA, sản lượng lắp ráp và nhập khẩu nguyên chiếc phản ánh lượng; VinFast nằm ngoài VAMA nên khối lượng thị trường lớn hơn.',
         'indicators': ['auto_vama_ckd', 'auto_vama_total', 'auto_car_output', 'auto_car_import_usd', 'auto_moto_output']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán và cơ cấu', 'text': 'ASP và cơ cấu (khuyến mãi, xe điện giá thấp, CBU/CKD) tác động doanh thu trên mỗi xe; chưa có chuỗi giá/khuyến mãi công khai.', 'indicators': []},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí linh kiện và tỷ giá', 'text': 'Nhà lắp ráp chịu giá linh kiện nhập và tỷ giá; đại lý chịu lãi vay tồn kho. Chưa có chuỗi chi phí đầu vào riêng.', 'indicators': []},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Đại lý có biên mỏng 6-9% nhưng ổn định; nhà lắp ráp đòn bẩy hoạt động cao khi sản lượng giảm.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu đại lý bám doanh số giao khách; LNST nhạy với biên, lãi vay tồn kho và (VEA) lãi liên doanh hạch toán vốn chủ.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 3], 'seed': 7},
    'sources': {
        'operating': 'VAMA (doanh số CKD, tổng) qua data/auto-sales.json; Cục Thống kê (NSO) - sản lượng ô tô, xe máy, bán lẻ hàng hóa',
        'prices': 'Tổng cục Hải quan qua WiData (nhập khẩu ô tô nguyên chiếc); NHTM/NHNN qua WiData (lãi suất huy động, tín dụng); giá cổ phiếu VNDirect',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/auto-financials.json',
        'policy': 'NĐ 70/2020, 103/2021, 41/2023, 109/2024 (giảm 50% lệ phí trước bạ ô tô lắp ráp trong nước); 2025-2026 chưa xác minh đợt mới',
    },
    'notes': [
        'Phân ngành: một view "Ô tô" gồm 5 mã HAX, SVC, CTF (đại lý), TMT (lắp ráp), VEA (sở hữu liên doanh Honda/Toyota/Ford VN). Chỉ nhóm đại lý đủ 3 mã; không tách phân ngành.',
        'op = doanh số CKD thành viên VAMA, KHÔNG gồm VinFast (~40-45% thị trường 2025-26) và Hyundai Thành Công: không phải toàn thị trường.',
        'Đứt gãy phạm vi: VAMA đổi báo cáo tổng ở 2017-01 và 2025-04 (chuỗi tổng chỉ dùng đoạn 2018-01..2025-03, không YoY xuyên mốc; CKD nhất quán). HAX hợp nhất đại lý VinFast từ 2026Q2 nên YoY doanh thu/LNST nhóm từ 2026Q2 không cùng phạm vi.',
        'VEA (UPCoM, Nhà nước nắm đa số, lãi từ liên doanh hạch toán vốn chủ) và các mã nhỏ có thể không đạt chuẩn thanh khoản; backtest tự loại mã không đạt.',
        'Biến chính sách giảm 50% lệ phí trước bạ (2020-07..12, 2021-12..2022-05, 2023-07..12, 2024-09..11) chỉ gắn cờ trên chuỗi, không vào op/validation; 2025-2026 chưa xác minh đợt giảm mới.',
        'Chưa có: lãi suất vay mua xe, dư nợ vay tiêu dùng, số đăng ký theo tháng, tồn kho/ASP ngành, doanh số VinFast và Hyundai Thành Công đủ chuỗi, mã phụ tùng/lốp.',
        'VAMA 2026-11 chưa công bố tại thời điểm dựng; không ghép số NSO 2026-11 vào VAMA.',
        'Kiểm định: nhãn "dẫn dắt" của nhập khẩu nguyên chiếc, tín dụng, lãi suất huy động là giả thuyết; ở bản dựng này độ trễ tối ưu chủ yếu = 0 (chạm biên khoảng thử) và tín dụng/lãi suất chỉ 9-10 quý (chưa đủ), nên chưa chứng minh tính dẫn.',
        'LNST nhóm = tổng cổ đông mẹ 5 mã, trong đó VEA (lãi liên doanh hạch toán vốn chủ) chiếm tỷ trọng áp đảo: kết quả kiểm định LNST phản ánh chủ yếu VEA, không phải riêng đại lý.',
    ] + ([_RECON] if _RECON else []),
    'meta_notes': [
        'method_notes: op = doanh số CKD VAMA, YoY 3 tháng, trễ 1 kỳ, xác nhận 3 tháng. Nhãn role dẫn dắt/đồng thời là giả thuyết kinh tế; validation và độ trễ do builder quyết.',
        'method_notes: yêu cầu cửa sổ 3 tháng đủ số; 6 tháng khuyết của VAMA CKD làm YoY 3 tháng trống tại cửa sổ chứa tháng đó và cửa sổ cùng kỳ năm sau (không nội suy).',
        'Phạm vi op: không gồm VinFast. Biến chính sách chỉ là điều kiện chú thích. HAX đứt gãy phạm vi từ 2026Q2. Một view 5 mã.',
    ],
}
