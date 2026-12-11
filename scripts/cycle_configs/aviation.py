"""Cấu hình Chu kỳ ngành Hàng không. Builder: scripts/sector_cycle_build.py aviation. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu (thu nhập, du lịch, khách quốc tế, công tác) -> sản lượng (HK, HK.km) x giá vé/yield -> chi phí
(nhiên liệu ~25-35%, thuê/khấu hao tàu bay và lãi vay USD, phí sân bay) -> biên (đòn bẩy hoạt động cao) -> LNST.
Cung bị chặn bởi đội tàu bay, động cơ và slot nên yield khá bền khi cầu mạnh.
Pha điều khiển bởi luân chuyển hành khách HK.km của NSO (từ 2018; phủ đầy, không phụ thuộc giá).
Chỉ báo giá nhiên liệu/tỷ giá là lớp giải thích biên (không tham gia gán pha).

Dữ liệu thô: data/raw/cycle/aviation/series/*.json (scout), nguồn gốc data/aviation-data.json và data/aviation-financials.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SERIES_DIR = ROOT / 'data/raw/cycle/aviation/series'

# Cờ chế độ Covid-19 (giai đoạn stress). Theo SPEC phương pháp luận v2 mục 2: giai đoạn stress NẰM TRONG kết quả chính
# (exclude_from_backtest = False); bản loại tháng có cờ chỉ là độ nhạy (research.sensitivity.no_covid, dùng cờ 'stress').
# Cờ được gắn vào từng dòng (rows[].flag, rows[].stress) và khai ở CONFIG['regime_flags'] để research/UI/test cùng đọc.
# Không xóa, không nội suy số thật.
COVID_SHOCK = ('2020-02', '2022-03')   # hạn chế đi lại / đóng biên quốc tế (mở lại bay quốc tế thường lệ 15/03/2022)
COVID_BASE = ('2022-04', '2023-03')    # YoY còn so với nền bị Covid: tăng trưởng phục hồi, không phải chu kỳ
FLAG_SHOCK = 'Covid-19: giai đoạn stress, cầu bị chặn bởi hạn chế đi lại (vẫn nằm trong kết quả chính)'
FLAG_BASE = 'Hậu Covid: YoY so nền thấp (vẫn nằm trong kết quả chính)'


def _regime_flag(p: str, covid: bool):
    if not covid:
        return None
    if COVID_SHOCK[0] <= p <= COVID_SHOCK[1]:
        return FLAG_SHOCK
    if COVID_BASE[0] <= p <= COVID_BASE[1]:
        return FLAG_BASE
    return None


def series(name: str, covid: bool = False) -> list:
    """Đọc series/<name>.json của scout -> [{p, v, known, flag?}]; v=None giữ nguyên (không nội suy)."""
    d = json.loads((SERIES_DIR / f'{name}.json').read_text(encoding='utf-8'))
    out = []
    for x in d['rows']:
        if x.get('v') is None:
            continue
        row = {'p': x['p'], 'v': float(x['v']), 'known': x.get('known')}
        f = _regime_flag(x['p'], covid)
        if f:
            row['flag'] = f
        out.append(row)
    return out


def op_paxkm():
    return series('air_paxkm', covid=True)


CONFIG = {
    'key': 'aviation', 'page': 'Hang-khong', 'label': 'Hàng không', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': ('Lợi nhuận hãng bay rất chu kỳ: Covid-19 2020-2022, cú sốc nhiên liệu 2022 và 2026, biên đảo dấu theo giá dầu/tỷ giá '
                    'nhờ đòn bẩy hoạt động cao. Lượng khách có xu hướng tăng cấu trúc nên pha dùng YoY 3 tháng; Covid-19 gắn cờ regime.'),
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.02},
    'fin': {'path': 'data/aviation-financials.json'},
    'market': {'path': 'data/raw/cycle/aviation/market.json'},
    'regime_flags': {
        'covid_shock': {'from': COVID_SHOCK[0], 'to': COVID_SHOCK[1], 'label': FLAG_SHOCK, 'exclude_from_backtest': False,
                        'exclude_from_validation': False, 'stress': True},
        'covid_base': {'from': COVID_BASE[0], 'to': COVID_BASE[1], 'label': FLAG_BASE, 'exclude_from_backtest': False,
                       'exclude_from_validation': False, 'stress': True},
    },
    'ops': {
        'air_paxkm': {
            'label': 'Luân chuyển hành khách đường không', 'unit': 'triệu HK.km/tháng', 'scope': 'Doanh nghiệp vận tải hàng không Việt Nam (nội địa + quốc tế)',
            'adapter': op_paxkm, 'source': 'Cục Thống kê (NSO) - biểu số liệu kinh tế - xã hội hằng tháng',
            'note': 'HK.km phản ánh cả quãng đường bay (quốc tế/đường dài) nên sát doanh thu hơn số lượt khách. Tháng 3/2018 và 3/2019 NSO gộp quý nên thiếu; 2/2020 bị loại do lỗi nguồn (âm). Covid-19 (2/2020-3/2022) và nền thấp tới 3/2023 gắn cờ nhưng vẫn nằm trong kết quả chính; bản loại Covid chỉ là độ nhạy.',
            'phase_note': 'Giai đoạn 2/2020-3/2023 bị Covid-19 làm méo pha (cầu bị chặn rồi phục hồi từ nền thấp): vẫn tính trong kết quả chính, kèm bản độ nhạy loại Covid; đọc pha giai đoạn này như stress, không phải chu kỳ thông thường.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành hàng không', 'color': '#2938A8', 'groups': ['airline', 'airport', 'cargo', 'service'], 'op': 'air_paxkm'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'air_paxkm', 'source_chart': {'el': 'hkRpk', 'block': 'hk-21', 'tab': 'mt2', 'sub': 'rf-mt2-supply', 'label': 'Luân chuyển hành khách (RPK) và số khách của hãng Việt'},
         'transform_note': 'Chart gốc vẽ giá trị tháng (triệu HK.km), 36 tháng gần nhất; chu kỳ dùng YoY 3 tháng trên toàn chuỗi từ 2018 và đã bỏ điểm lỗi nguồn (2/2020).',
         'label': 'Luân chuyển hành khách (HK.km)', 'unit': 'triệu HK.km/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('air_paxkm', True), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Chuỗi điều khiển pha; đồng pha doanh thu vận tải hành khách (lượt khách x quãng bay).'},
        {'id': 'air_pax', 'source_chart': {'el': 'hkRpk', 'block': 'hk-21', 'tab': 'mt2', 'sub': 'rf-mt2-supply', 'label': 'Luân chuyển hành khách (RPK) và số khách của hãng Việt'},
         'transform_note': 'Chart gốc vẽ đường số khách tháng (nghìn lượt) trên cùng trục với HK.km, 36 tháng; chu kỳ dùng YoY 3 tháng và đã bỏ 4 điểm lỗi nguồn.',
         'label': 'Hành khách vận chuyển (lượt)', 'unit': 'nghìn lượt/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('air_pax', True), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Số lượt khách của hãng bay trong nước; bỏ 4 điểm lỗi nguồn (1/2018, 12/2018, 1/2019, 2/2020). Số 9/2022 và 10/2022 là 4.023,5 và 4.024,3 (khác nhau, không phải điểm lặp).'},
        {'id': 'visitors_air', 'source_chart': {'el': 'hkVisAir', 'block': 'hk-14', 'tab': 'mt2', 'sub': 'rf-mt2-demand', 'label': 'Khách quốc tế đến bằng đường không'},
         'transform_note': 'Chart gốc chia 1.000 (nghìn lượt), 36 tháng; chu kỳ dùng lượt, đã chuẩn hóa đơn vị trước 4/2019 và tính YoY 3 tháng.',
         'label': 'Khách quốc tế đến bằng đường không', 'unit': 'lượt/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('visitors_air', True), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Cầu quốc tế (yield cao). Kiểm định cho lag tốt nhất 0 tháng với doanh thu (đồng pha), nên gắn nhãn đồng thời, không phải dẫn dắt.'},
        {'id': 'air_freight', 'source_chart': {'el': 'hkAirFreight', 'block': 'hk-51', 'tab': 'mt2', 'sub': 'rf-mt2-cargo', 'label': 'Hàng hóa vận chuyển đường hàng không'},
         'transform_note': 'Chart gốc vẽ nghìn tấn theo tháng, 36 tháng; chu kỳ dùng YoY 3 tháng và đã bỏ điểm lỗi nguồn (2/2020, 1/2021).',
         'label': 'Hàng hóa vận chuyển đường không', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: series('air_freight', True), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Chuỗi nhiều lỗ hổng (thiếu 12/2018-4/2019, 12/2019, 2/2020, 1/2021); tỷ trọng nhỏ trong doanh thu hãng bay, liên quan nhà ga hàng hóa (SCS, NCT).'},
        {'id': 'jetfuel_usgc', 'source_chart': {'el': 'hkFuel', 'block': 'hk-30', 'tab': 'mt2', 'sub': 'rf-mt2-cost', 'label': 'Giá nhiên liệu bay và tỷ giá USD/VND'},
         'transform_note': 'Chart gốc vẽ giá tháng (USD/gallon) từ 1/2025; chu kỳ dùng YoY 3 tháng trên chuỗi đầy đủ từ 2015.',
         'label': 'Nhiên liệu phản lực (Jet A1 proxy, US Gulf Coast)', 'unit': 'USD/gallon', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'targets': ['npat_yoy', 'gm_chg'], 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': lambda: series('jetfuel_usgc'), 'source': 'EIA (kerosene-type jet fuel, US Gulf Coast, giá giao ngay), bình quân tháng',
         'source_url': 'https://www.eia.gov/dnav/pet/hist/EER_EPJK_PF4_RGC_DPGD.htm',
         'formula': 'mean(giá ngày EER_EPJK_PF4_RGC_DPG) theo tháng; proxy xu hướng, KHÔNG phải giá Jet A1 hãng Việt Nam mua (Singapore, có hedge)',
         'note': 'Nhiên liệu ~25-35% chi phí. Giá dầu tăng nén biên và LNST (nghịch chiều), không ảnh hưởng ngay doanh thu nên chỉ kiểm định LNST và biên gộp. Nhãn dẫn dắt là cơ chế chi phí; kiểm định chính chưa có kết quả supported (xem kiểm tra phụ ngoài Covid).'},
        {'id': 'brent', 'label': 'Dầu Brent (bình quân tháng)', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'targets': ['npat_yoy', 'gm_chg'], 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': lambda: series('brent'), 'source': 'FRED (EIA) - DCOILBRENTEU', 'source_url': 'https://fred.stlouisfed.org/series/DCOILBRENTEU',
         'note': 'Đối chiếu với nhiên liệu phản lực; cùng cơ chế chi phí, không đếm là bằng chứng độc lập. Không có chart gốc ở Bức tranh ngành (IATA Brent trên trang là chuỗi khác); chỉ hiển thị ở tab này.'},
        {'id': 'usdvnd_sbv', 'source_chart': {'el': 'hkFx', 'block': 'hk-30', 'tab': 'mt2', 'sub': 'rf-mt2-cost', 'label': 'Giá nhiên liệu bay và tỷ giá USD/VND'},
         'transform_note': 'Chart gốc vẽ tỷ giá trung tâm tháng (đồng/USD) từ 1/2025; chu kỳ dùng YoY 3 tháng trên cùng chuỗi.',
         'label': 'Tỷ giá trung tâm USD/VND', 'unit': 'đồng/USD', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'targets': ['npat_yoy'], 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 1, 'lag_range': [0, 3],
         'adapter': lambda: series('usdvnd_sbv'), 'source': 'Ngân hàng Nhà nước - tỷ giá trung tâm', 'source_url': 'https://sbv.gov.vn/',
         'note': 'Chỉ từ 1/2025 (23 tháng): chưa đủ cho kiểm định. Hãng bay vay/thuê tàu bay bằng USD nên VND yếu gây lỗ chênh lệch tỷ giá.'},
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Cầu du lịch và đi lại', 'text': 'Thu nhập, du lịch nội địa và khách quốc tế đến quyết định lượng khách; khách quốc tế mang yield cao.',
         'indicators': ['visitors_air']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản lượng vận chuyển', 'text': 'Lượt khách, HK.km và hàng hóa phản ánh sản lượng; cung bị giới hạn bởi tàu bay, động cơ và slot.',
         'indicators': ['air_paxkm', 'air_pax', 'air_freight']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Nhiên liệu và tỷ giá', 'text': 'Nhiên liệu chiếm khoảng 25-35% chi phí; thuê tàu bay và nợ USD khiến tỷ giá tác động lên lợi nhuận tài chính.',
         'indicators': ['jetfuel_usgc', 'brent', 'usdvnd_sbv']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên', 'text': 'Chi phí cố định lớn nên biên rất nhạy: +/-5% doanh thu hoặc +/-20% giá dầu có thể đảo dấu lợi nhuận.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = lượt khách x quãng bay x yield; LNST còn chịu lãi/lỗ tỷ giá và khoản bất thường (bán và thuê lại tàu bay).', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 3], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - HK.km, lượt khách, hàng hóa vận chuyển, khách quốc tế đến',
        'prices': 'EIA (nhiên liệu phản lực US Gulf Coast), FRED/EIA (Brent), Ngân hàng Nhà nước (tỷ giá trung tâm)',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/aviation-financials.json',
    },
    'notes': [
        'Phân ngành: không tách view. Nhóm hãng bay có 2 mã (HVN, VJC), cảng 1 (ACV), nhà ga hàng hóa 2 (SCS, NCT; NCT hợp nhất vào HVN nên bị loại khỏi tổng hợp), dịch vụ 3 nhưng không cùng chuỗi cầu; dưới 3 mã/nhóm có BCTC nên dùng một view toàn ngành.',
        'Covid-19: 2/2020-3/2022 là chế độ sốc, 4/2022-3/2023 là nền thấp (cờ trong rows[].flag và CONFIG.regime_flags). Pha giai đoạn này giữ trong kết quả chính; độ nhạy loại Covid nằm ở research.sensitivity.no_covid.',
        'Sau 3/2023 chỉ còn khoảng 1,5 đợt trạng thái: kết quả kiểm định và backtest có thể ở mức "chưa đủ bằng chứng".',
        'LNST HVN và VJC có khoản bất thường (lãi/lỗ tỷ giá, thanh lý và bán lại tàu bay): đọc kèm doanh thu và biên gộp.',
        'Chưa có chuỗi load factor, yield, đội tàu bay, hedge nhiên liệu và số khách theo hãng theo tháng.',
        'Pha là pha khối lượng (HK.km). Lợi nhuận hãng bay còn chịu chu kỳ biên (nhiên liệu, tỷ giá) nên pha khối lượng và biên/LNST có thể lệch nhau: đọc kèm biên gộp và LNST của rổ. Regime "down" chỉ là dấu gia tốc, không phải tăng trưởng âm.',
        'LNST rổ là tổng gộp nên bị HVN chi phối (khoảng một nửa LNST quý ở nhiều kỳ); LNST ở tab này là cổ đông công ty mẹ, khác LNST hợp nhất ở Tài chính ngành.',
    ],
    'meta_notes': [
        'method_notes: op = HK.km (NSO) YoY 3 tháng, trễ 1 kỳ, xác nhận 3 tháng. Nhãn role dẫn dắt/đồng thời là giả thuyết kinh tế; validation và độ trễ do builder quyết.',
        'Nhiên liệu và Brent chỉ kiểm định với LNST và biên (không với doanh thu); tỷ giá chỉ với LNST và chưa đủ số tháng.',
        'Covid-19 gắn cờ trong dữ liệu và NẰM TRONG kiểm định chính: verdict "supported" của lượng khách -> doanh thu trên toàn mẫu có thể do cú sốc Covid chi phối (đọc kèm kiểm tra phụ loại Covid bên dưới).',
        'Kiểm tra phụ ngoài builder (loại quý 2020Q1-2023Q1, 17-22 quý còn lại): lượng khách -> doanh thu chỉ r 0,23-0,30 (HK.km: weak); nhiên liệu phản lực -> biên gộp r -0,76 (n 18, supported); các cặp với LNST n 12-14 quý: chưa đủ bằng chứng.',
    ],
}
