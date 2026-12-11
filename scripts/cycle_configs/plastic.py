"""Cấu hình Chu kỳ ngành Nhựa. Builder: scripts/sector_cycle_build.py plastic. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu cuối (xây dựng, cấp thoát nước, bao bì xuất khẩu, điện tử - xe máy) -> sản lượng nhựa và giá bán ->
giá vốn = hạt nhựa nhập khẩu (PE/PP/PVC, theo dầu/naphtha/khí/điện thạch than) -> biên gộp (độ trễ tồn kho 1-3 tháng) -> LNST.
Doanh nghiệp là "người nhận giá" nguyên liệu: giá hạt tăng nhanh làm hụt biên rồi được bù khi nâng giá bán; giá giảm thì lãi tồn kho
mỏng đi. Chu kỳ kinh doanh = khối lượng; chu kỳ lợi nhuận = biên gộp quý.

Pha điều khiển bởi KHỐI LƯỢNG nhập khẩu chất dẻo nguyên liệu (suy ra = kim ngạch / đơn giá, nghìn tấn/tháng), vì (a) ít nhiễu giá
hơn kim ngạch, (b) là đầu vào vật lý của cả ngành, (c) có từ 2015. IIP cao su-plastic (NSO) là chỉ báo đối chiếu (đã là %
yoy, gộp cao su nên không dùng gán pha). Giá hạt TQ, đơn giá nhập khẩu, Brent, PPI hạt nhựa Mỹ là lớp chi phí và được kiểm định.
Không có giá bán ống/bao bì công khai nên KHÔNG dựng spread thật: spread chỉ là proxy biên gộp quý từ BCTC.
Nhãn vai trò (dẫn dắt/đồng thời) chỉ là giả thuyết kinh tế; độ trễ và chiều tác động do validation (lag riêng, HAC, Holm) quyết định.
Dữ liệu thô: data/raw/cycle/plastic/series/*.json (đã chuẩn hóa, có `known`); BCTC: data/plastic-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES = ROOT / 'data/raw/cycle/plastic/series'
LAST_FULL_MONTH = '2026-11'  # 2026-12 chỉ có tới ngày 08/12 (chưa trọn tháng): loại
FETCHED = '2026-12-10'  # ngày tải: số đã có trong dữ liệu thì chắc chắn đã công bố trước hoặc đúng ngày này

# Tết Nguyên đán (tháng dương lịch chứa kỳ nghỉ chính): số lượng thấp, yoy lệch khi Tết dịch tháng.
TET = {'2015-02': 'Tết 19/02', '2016-02': 'Tết 08/02', '2017-01': 'Tết 28/01', '2018-02': 'Tết 16/02', '2019-02': 'Tết 05/02',
       '2020-01': 'Tết 25/01', '2021-02': 'Tết 12/02', '2022-02': 'Tết 01/02', '2023-01': 'Tết 22/01', '2024-02': 'Tết 10/02',
       '2025-01': 'Tết 29/01', '2026-02': 'Tết 17/02'}
COVID = {'2020-04': 'Covid-19: giãn cách xã hội', '2021-07': 'Covid-19 đợt 4: giãn cách phía Nam', '2021-08': 'Covid-19 đợt 4: giãn cách phía Nam',
         '2021-09': 'Covid-19 đợt 4: giãn cách phía Nam'}
SHOCK_2026 = 'Cú sốc 2026: giá hạt và dầu tăng mạnh từ 03/2026 (PP Trung Quốc +40% T3 so T2, Brent 69 -> 99 USD/thùng); số từ tháng này là giai đoạn đặc biệt, không phải chu kỳ thường'
# Cờ riêng theo từng chuỗi (số tính từ chính chuỗi trong data/raw/cycle/plastic/series; T2/2026 = mốc trước cú sốc).
SHOCK_BY = {
    'pp_china': 'Cú sốc 2026: PP Trung Quốc 6.663 -> 9.317 CNY/tấn (+40%) T3 so T2, +72% đến T10; giai đoạn đặc biệt, không phải chu kỳ thường',
    'hdpe_china': 'Cú sốc 2026: HDPE Trung Quốc 7.318 -> 10.138 CNY/tấn (+39%) T3 so T2; giai đoạn đặc biệt, không phải chu kỳ thường',
    'pvc_china': 'Cú sốc 2026: PVC Trung Quốc tăng ít hơn PE/PP (4.555 -> 5.462 CNY/tấn, +20% T3 so T2; +12% đến T11); giai đoạn đặc biệt, không phải chu kỳ thường',
    'vn_resin_import_price': 'Cú sốc 2026: đơn giá nhập khẩu 1,22 -> 1,64 USD/kg (+34%) từ T2 đến T6; giai đoạn đặc biệt, không phải chu kỳ thường',
    'brent': 'Cú sốc 2026: Brent 69 USD/thùng (T2) -> 99 (T3), dao động 84-108 USD/thùng từ T3 đến T10 (không luôn trên 100); giai đoạn đặc biệt, không phải chu kỳ thường',
    'us_resin_ppi': 'Cú sốc 2026: PPI hạt nhựa Mỹ 258,5 (T2) -> 310,0 (T5), +20%; giai đoạn đặc biệt, không phải chu kỳ thường',
}
SHOCK_FROM = '2026-03'


def _flag(p, tet=False, shock=False):
    f = []
    shock_text = shock if isinstance(shock, str) else SHOCK_2026
    if tet and p in TET:
        f.append(TET[p])
    if p in COVID:
        f.append(COVID[p])
    if shock and SHOCK_FROM <= p <= LAST_FULL_MONTH:
        f.append(shock_text)
    return '; '.join(f) or None


def _series(name, tet=False, shock=False):
    if shock is True and name in SHOCK_BY:
        shock = SHOCK_BY[name]
    d = json.loads((SERIES / f'{name}.json').read_text(encoding='utf-8'))
    out = []
    for x in d['rows']:
        if x['p'] > LAST_FULL_MONTH:
            continue
        known = x.get('known')
        if known and known > FETCHED:
            known = FETCHED
        row = {'p': x['p'], 'v': x['v'], 'known': known}
        fl = _flag(x['p'], tet, shock)
        if fl:
            row['flag'] = fl
        out.append(row)
    return out


def ind(name, tet=False, shock=False):
    return lambda: _series(name, tet, shock)


def resin_import_volume():
    """Khối lượng nhập khẩu chất dẻo nguyên liệu (nghìn tấn) = kim ngạch (triệu USD) / đơn giá (USD/kg). Suy ra, không phải số công bố."""
    usd = _series('vn_resin_import_usd', tet=True, shock=True)
    price = _series('vn_resin_import_price')
    rows = A.combine({'u': usd, 'p': price}, lambda u, p: u / p)
    fl = {x['p']: x.get('flag') for x in usd}
    for x in rows:
        if fl.get(x['p']):
            x['flag'] = fl[x['p']]
    return rows


COST_TD = {'revenue_yoy': 1, 'npat_yoy': -1, 'gm_chg': -1}  # giả thuyết: giá hạt tăng -> doanh thu (giá bán) tăng, biên và LNST bị nén

CONFIG = {
    'key': 'plastic', 'page': 'Nhua', 'label': 'Nhựa', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Nhựa là ngành chu kỳ chi phí - biên: khối lượng nhập hạt (tiêu thụ) và giá hạt nhập khẩu (giá vốn) đảo chiều rõ theo dầu/naphtha và cầu xây dựng, bao bì; biên gộp quý dao động theo độ trễ tồn kho. Lực phân biệt pha vừa phải do ít mã và ít đợt trạng thái.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.03, 'band_d': 0.02},
    'fin': {'path': 'data/plastic-financials.json'},
    'market': {'path': 'data/raw/cycle/plastic/market.json'},
    'ops': {
        'resin_import_vol': {
            'label': 'Khối lượng nhập khẩu chất dẻo nguyên liệu (suy ra)', 'unit': 'nghìn tấn/tháng', 'scope': 'Nhập khẩu hạt nhựa của cả nước (đầu vào của toàn ngành)',
            'adapter': resin_import_volume,
            'source': 'Hải quan/NSO qua WiData: kim ngạch nhập khẩu chất dẻo nguyên liệu (92760) chia đơn giá nhập khẩu (93000)',
            'note': 'Khối lượng suy ra = kim ngạch / đơn giá, không phải số công bố trực tiếp. 03/2026 trở đi là cú sốc giá hạt và dầu: gắn cờ, không xóa số. Từ 08/2025 Long Sơn thay một phần nhập khẩu; 03/2026 có tích trữ.',
            'phase_note': 'Pha đo khối lượng nhập hạt: kiểm định ở mục Kiểm định không thấy liên hệ có ý nghĩa của chuỗi này với doanh thu, biên gộp hay LNST; biên chịu chi phối bởi giá hạt (đơn giá nhập, PPI hạt Mỹ), nên đọc pha cùng pha lợi nhuận quý. Các phân ngành (xây dựng, bao bì, phụ gia) dùng chung chuỗi vận hành này vì không có sản lượng theo phân ngành đủ dài, nên pha trùng nhau từng tháng và không phải bằng chứng độc lập; chỉ BCTC và rổ cổ phiếu khác nhau. Long Sơn thay thế nhập khẩu từ 08/2025 làm khối lượng nhập thấp hơn cầu thực.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['build', 'pack', 'tech', 'additive'], 'op': 'resin_import_vol'},
        'build': {'label': 'Nhựa xây dựng (BMP, NTP, DNP)', 'color': '#59C5C8', 'groups': ['build'], 'op': 'resin_import_vol'},
        'pack': {'label': 'Bao bì (AAA, TDP, TPP)', 'color': '#c29100', 'groups': ['pack'], 'op': 'resin_import_vol'},
        'additive': {'label': 'Phụ gia và hạt nhựa (HII, PLP, HCD)', 'color': '#8d6bd1', 'groups': ['additive'], 'op': 'resin_import_vol'},
    },
    'view_order': ['all', 'build', 'pack', 'additive'],
    'indicators': [
        {'id': 'resin_import_vol', 'label': 'Khối lượng nhập khẩu hạt nhựa (suy ra)', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all', 'build', 'pack', 'additive'], 'status': 'proxy', 'known_lag_days': 12,
         'lag_range': [0, 3], 'adapter': resin_import_volume,
         'formula': 'kim ngạch nhập khẩu chất dẻo nguyên liệu (triệu USD) / đơn giá nhập khẩu (USD/kg) = nghìn tấn; tháng nào thiếu một vế thì để trống',
         'source': 'Hải quan/NSO qua WiData (92760, 93000)', 'source_url': None,
         'source_chart': {'el': 'chNhImport', 'block': 'nh-31', 'tab': 'mt2', 'sub': 'vn', 'label': 'Nhập khẩu và xuất khẩu chất dẻo nguyên liệu'},
         'transform_note': 'Chart gốc là số năm và lũy kế 10T (Hải quan sơ bộ, nghìn tấn); chu kỳ dùng chuỗi tháng suy ra = kim ngạch / đơn giá, tổng 3 tháng so cùng kỳ (yoy3m). Số năm hai nơi lệch tối đa 0,3%.',
         'note': 'Chuỗi điều khiển pha. Đo nhu cầu hạt của doanh nghiệp (cầu cuối cộng tích trữ), không phải sản lượng thành phẩm. Từ 08/2025 nhà máy Long Sơn (1,4 triệu tấn PE, PP/năm) thay một phần hạt nhập khẩu nên khối lượng nhập thấp hơn cầu thực; 03/2026 có tích trữ trước đợt tăng giá (outlier gắn cờ).'},
        {'id': 'iip_rubber_plastic', 'label': 'Chỉ số sản xuất công nghiệp: sản phẩm cao su và plastic', 'unit': '% yoy', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'level', 'season': False, 'views': ['all', 'build', 'pack', 'additive'], 'status': 'partial', 'known_lag_days': 6,
         'lag_range': [0, 3], 'adapter': ind('vn_iip_rubber_plastic', tet=True, shock=True),
         'source': 'Cục Thống kê (NSO) qua WiData (202912)', 'source_url': None,
         'note': 'Số đã là % so cùng kỳ (đơn vị tăng trưởng, không có mức); GỘP cao su, không tách nhựa. Ngày công bố là ước bảo thủ theo lịch NSO.'},
        {'id': 'resin_import_price', 'label': 'Đơn giá nhập khẩu chất dẻo nguyên liệu', 'unit': 'USD/kg', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False,
         'views': ['all', 'build', 'pack', 'additive'], 'status': 'actual', 'known_lag_days': 12, 'lag_range': [0, 6],
         'adapter': ind('vn_resin_import_price', shock=True),
         'source': 'Hải quan/NSO qua WiData (93000): kim ngạch / khối lượng', 'source_url': None,
         'source_chart': {'el': 'chNhImport', 'block': 'nh-31', 'tab': 'mt2', 'sub': 'vn', 'label': 'Nhập khẩu và xuất khẩu chất dẻo nguyên liệu'},
         'transform_note': 'Chart gốc không vẽ giá; phần phương pháp của chart nêu giá nhập bình quân năm (USD/tấn, khớp chuỗi này trong 4 USD/tấn). Chu kỳ dùng đơn giá tháng, yoy 3 tháng.',
         'note': 'Giá vốn thực tế của doanh nghiệp VN (gộp nhiều loại hạt). Chiều tác động lên LNST là giả thuyết: lãi tồn kho khi giá lên có thể đảo dấu.'},
        {'id': 'pvc_china', 'label': 'Giá hạt PVC giao ngay (Trung Quốc)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False, 'views': ['all', 'build'], 'status': 'partial', 'known_lag_days': 1,
         'lag_range': [0, 6], 'adapter': ind('pvc_china', shock=True),
         'source': 'WiData (Wi commodity 203192): giá giao ngay PVC Trung Quốc, số cuối tháng', 'source_url': None,
         'note': 'Đầu vào của ống uPVC (BMP, NTP). Chỉ từ 2021-01 và là số cuối tháng (không phải trung bình); giá TQ không phải giá VN, chỉ làm proxy xu hướng.'},
        {'id': 'pp_china', 'label': 'Giá hạt PP giao ngay (Trung Quốc)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False, 'views': ['all', 'pack', 'additive'], 'status': 'partial', 'known_lag_days': 1,
         'lag_range': [0, 6], 'adapter': ind('pp_china', shock=True),
         'source': 'WiData (Wi commodity 203191): giá giao ngay PP Trung Quốc, số cuối tháng', 'source_url': None,
         'note': 'Đầu vào của bao bì màng, túi. Chỉ từ 2021-01, số cuối tháng; số 03/2026 và 04/2026 trùng nhau trong nguồn, được gắn cờ, giữ nguyên.'},
        {'id': 'hdpe_china', 'label': 'Giá hạt HDPE giao ngay (Trung Quốc)', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False, 'views': ['all', 'build', 'pack'], 'status': 'partial', 'known_lag_days': 1,
         'lag_range': [0, 6], 'adapter': ind('hdpe_china', shock=True),
         'source': 'WiData (Wi commodity 203200): giá giao ngay HDPE Trung Quốc, số cuối tháng', 'source_url': None,
         'note': 'Đầu vào của ống HDPE (DNP, BMP) và bao bì; chuỗi dài nhất trong nhóm giá hạt (từ 2018-01).'},
        {'id': 'brent', 'label': 'Giá dầu Brent', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'coincident',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False, 'views': ['all', 'build', 'pack', 'additive'], 'status': 'actual', 'known_lag_days': 3,
         'lag_range': [0, 6], 'adapter': ind('brent', shock=True),
         'source': 'EIA - Europe Brent Spot FOB (RBRTE), bình quân các ngày giao dịch trong tháng', 'source_url': 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D',
         'source_chart': {'el': 'chNhPrice', 'block': 'nh-20', 'tab': 'mt2', 'sub': 'world', 'label': 'Giá hạt nhựa (PPI Mỹ), Brent, Henry Hub'},
         'transform_note': 'Chu kỳ dùng Brent EIA bình quân tháng (EIA > nhà tổng hợp), yoy 3 tháng. Chart chNhPrice vẽ bản IMF/FRED (% so T1/2007) vì EIA chỉ từ 2010, đổi sẽ mất 2007-2009; IMF thấp hơn EIA 15-17 USD/thùng ở 03-10/2026. Bản IMF giữ ở series/brent_imf.json.',
         'note': 'Nhãn đồng thời vì kiểm định chỉ cho thấy liên hệ ở lag 0 (không dẫn trước). Nguồn gốc chi phí PE/PP qua naphtha; PVC phụ thuộc điện thạch than và muối nhiều hơn dầu. Chuỗi này cùng nguồn EIA với chart Brent/WTI của trang Dầu khí; bản IMF/FRED (chart chNhPrice) thấp hơn 15-17 USD/thùng ở 03-10/2026 nên không dùng cho chu kỳ.'},
        {'id': 'us_resin_ppi', 'label': 'Chỉ số giá nhà sản xuất hạt nhựa và vật liệu nhựa (Mỹ)', 'unit': '1982 = 100', 'freq': 'M', 'role': 'leading',
         'direction': -1, 'target_directions': COST_TD, 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 15,
         'lag_range': [0, 6], 'adapter': ind('us_resin_ppi', shock=True),
         'source': 'FRED (St. Louis Fed) WPU066', 'source_url': 'https://fred.stlouisfed.org/series/WPU066',
         'source_chart': {'el': 'chNhPrice', 'block': 'nh-20', 'tab': 'mt2', 'sub': 'world', 'label': 'Giá hạt nhựa (PPI Mỹ), Brent, Henry Hub'},
         'transform_note': 'Chart gốc là % thay đổi so với T1/2007 của cùng chuỗi FRED WPU066 (142/142 tháng trùng); chu kỳ dùng yoy 3 tháng.',
         'note': 'Giá hạt nhựa Mỹ, đối chiếu chu kỳ giá hạt toàn cầu; không phản ánh giá nhập khẩu của Việt Nam.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Dầu và cầu cuối', 'text': 'Giá dầu/naphtha quyết định mặt bằng giá hạt PE/PP; xây dựng, cấp thoát nước và đơn hàng xuất khẩu quyết định cầu thành phẩm.',
         'indicators': ['brent', 'us_resin_ppi']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Giá hạt nhựa (giá vốn)', 'text': 'Hạt PVC/PP/HDPE nhập khẩu chiếm phần lớn giá vốn; doanh nghiệp là người nhận giá.',
         'indicators': ['resin_import_price', 'pvc_china', 'pp_china', 'hdpe_china']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Khối lượng nhập hạt và sản xuất', 'text': 'Nhập hạt và chỉ số sản xuất cao su-plastic phản ánh nhu cầu sản xuất thực.',
         'indicators': ['resin_import_vol', 'iip_rubber_plastic']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Giá bán bám giá hạt với độ trễ 1-3 tháng (tồn kho); giá hạt tăng nhanh nén biên, giảm nhanh bào mòn lãi tồn kho. Không có giá bán công khai nên biên chỉ đo qua BCTC.',
         'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = khối lượng x giá bán; LNST nhạy với biên gộp và lãi/lỗ tồn kho.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Hải quan/NSO qua WiData - nhập khẩu chất dẻo nguyên liệu (kim ngạch, đơn giá); NSO - IIP sản phẩm cao su và plastic',
        'prices': 'WiData (Wi commodity) - giá giao ngay PVC/PP/HDPE Trung Quốc; EIA - Brent giao ngay (bình quân tháng); FRED - PPI hạt nhựa Mỹ',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/plastic-financials.json',
    },
    'meta_notes': [
        'Phương pháp: pha gán từ yoy 3 tháng của khối lượng nhập hạt (suy ra), xác nhận 3 kỳ; chỉ báo giá là lớp giải thích, độ trễ và chiều tác động do kiểm định quyết định.',
        'Spread giá bán - giá hạt KHÔNG dựng được (không có giá bán công khai); biên gộp quý từ BCTC là proxy duy nhất.',
    ],
    'notes': [
        'Giai đoạn 2026-03 trở đi là cú sốc giá hạt và dầu (PP Trung Quốc +40% T3 so T2 và +72% đến T10, đơn giá nhập VN +34% T2-T6, PPI Mỹ +20% T2-T5, Brent 84-108 USD/thùng; PVC chỉ +12% T2-T11); gắn cờ riêng từng chuỗi, không xóa số, không coi là chu kỳ thường.',
        'Từ 08/2025 nhà máy Long Sơn (1,4 triệu tấn PE, PP/năm) thay một phần hạt nhập khẩu; 03/2026 nhập 1.015 nghìn tấn so 624 của 02/2026 do tích trữ trước tăng giá (outlier gắn cờ). Khối lượng nhập vì vậy thấp hơn hoặc lệch so với cầu thực từ các mốc này.',
        'Kiểm định cho thấy giá hạt (không phải khối lượng nhập) liên hệ với biên gộp; doanh thu danh nghĩa đồng biến với giá hạt do giá bán bám giá vốn, không phải bằng chứng về cầu. Chưa chỉ báo nào cho liên hệ có ý nghĩa với LNST.',
        'Điểm 2026-12 của giá hạt TQ (ngày 08/12) chưa trọn tháng nên bị loại. Giá hạt TQ trước 2021 chỉ có theo quý (khác định nghĩa) nên không ghép.',
        'Phân ngành Tech/gia dụng (NHH, VTZ) chỉ có 2 mã nên chỉ nằm trong Toàn ngành. DNP (nước sạch), AAA và HII (thương mại hạt), HCD (thép) là doanh nghiệp hỗn hợp.',
        'Khối lượng nhập khẩu là suy ra (kim ngạch/đơn giá); IIP cao su-plastic gộp cao su; không có giá bán/khối lượng bán sản phẩm nhựa công khai.',
        'Ngày công bố (known) của số Hải quan/NSO là ước bảo thủ theo lịch công bố, không phải ngày thực.',
        'Kiểm chứng cổ phiếu theo pha: nhiều ô chưa đủ quan sát (insufficient), chưa có mã hủy niêm yết nên thiên lệch sống sót chưa đo được, rổ gồm mã vốn hóa nhỏ và không có free-float theo thời điểm; đọc kết quả s5 như tham khảo.',
    ],
}
