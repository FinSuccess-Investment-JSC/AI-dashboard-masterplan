"""Cấu hình Chu kỳ ngành Dầu khí. Builder: scripts/sector_cycle_build.py oil. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cung - cầu dầu thế giới (OPEC+, địa chính trị) -> giá Brent -> (a) ngân sách thăm dò khai thác (số giàn) -> doanh thu dịch vụ
thượng nguồn PVS/PVD/PVB (trễ vài quý); (b) crack lọc dầu + lãi lỗ tồn kho -> BSR; (c) giá cơ sở + tồn kho ngắn hạn -> PLX/OIL; (d) giá khí
theo công thức gắn dầu/LNG (trễ) -> GAS. Sản lượng dầu khí nội địa là biến khối lượng (giảm 2016-2024, hồi phục 2025-2026), không điều khiển pha.
Dữ liệu thô: data/raw/cycle/oil/series/*.json (thu bởi data/raw/cycle/oil/extract_series.py từ file trong repo).
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402

SER = 'data/raw/cycle/oil/series/{}.json'

COVID = 'Covid-19: cầu dầu sụp (3-6/2020), Brent EIA trung bình tháng 4/2020 chỉ 18,4 USD (Pink Sheet 23,3); giữ nguyên số thật, không loại'
SHOCK = ('Cú sốc giá dầu 2026 (căng thẳng eo biển Hormuz theo tin tức trong repo): Brent EIA từ ~71 USD (2/2026) lên 103,1 (3/2026), 123,9 (10/2026) '
         'rồi 95,7 (11/2026); chênh Brent - Dubai theo Pink Sheet 5,1-27,7 USD/thùng, đỉnh 4/2026 (2,7-2,9 ở 1-2/2026), giữ nguyên, không loại. Dubai KNOC dùng cho crack là bảng giá KNOC khác phương pháp Dubai Pink Sheet (không phải cùng một chuỗi, không so trực tiếp)')
FLAG_BRENT = {**{p: COVID for p in ('2020-03', '2020-04', '2020-05', '2020-06')},
              **{p: SHOCK for p in ('2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11')}}
FLAG_CRACK = {p: ('Crack tăng vọt cùng cú sốc giá dầu 2026 (xăng dầu thành phẩm tăng mạnh hơn dầu thô); giữ nguyên số thật' if p >= '2026-03' else COVID)
              for p in ['2020-03', '2020-04', '2020-05', '2020-06'] + [f'2026-{m:02d}' for m in range(3, 12)]}
EST = 'NSO ước tính tháng cuối, có thể điều chỉnh khi công bố chính thức; giữ để theo dõi, không dùng như số chốt'


def ser(sid, flags=None):
    """Đọc chuỗi tháng do scout thu (đã có p, v, known); thêm cờ chú thích, KHÔNG xóa/sửa số."""
    out = []
    for x in A.records(SER.format(sid), 'rows'):
        row = {'p': x['p'], 'v': x.get('v'), 'known': x.get('known')}
        flag = (flags or {}).get(x['p']) or (EST if x.get('est') else None)
        if flag:
            row['flag'] = flag
        out.append(row)
    return out


def op_brent():
    return ser('brent_usd', FLAG_BRENT)


def op_rigs():
    return ser('us_oil_rigs')


CONFIG = {
    'key': 'oil', 'page': 'Dau-khi', 'label': 'Dầu khí', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Dầu khí là ngành chu kỳ hàng hóa: giá dầu, crack lọc dầu và ngân sách khoan đảo chiều rõ theo cung-cầu thế giới; lợi nhuận BSR/PLX/PVD '
                   'đổi dấu nhiều lần (2020 sập, 2022 sốc, 2026 sốc), nên gán 4 pha theo động lực giá dầu.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'path': 'data/oil-financials.json'},
    'market': {'path': 'data/raw/cycle/oil/market.json'},
    'ops': {
        'brent': {
            'label': 'Giá dầu Brent', 'unit': 'USD/thùng', 'scope': 'Giá dầu thế giới (trung bình tháng)', 'adapter': op_brent,
            'source': 'EIA - Europe Brent Spot FOB (bình quân các ngày giao dịch trong tháng)',
            'note': 'Tăng trưởng 3 tháng so cùng kỳ của giá dầu trung bình. Có hai cú sốc được gắn cờ, không loại: Covid-19 (3-6/2020) và cú sốc giá 2026 '
                    '(Brent EIA 123,9 USD tháng 10, 95,7 tháng 11). Pha chỉ nói giá dầu đang tăng hay giảm, không bảo đảm lợi nhuận từng doanh nghiệp cùng chiều.'},
        'us_rigs': {
            'label': 'Số giàn khoan dầu đang hoạt động (Mỹ)', 'unit': 'giàn', 'scope': 'Đại diện chu kỳ ngân sách thăm dò khai thác toàn cầu', 'adapter': op_rigs,
            'source': 'Baker Hughes / EIA (số giàn khoan dầu Mỹ, trung bình tháng)',
            'note': 'Chỉ báo gián tiếp (proxy): giàn khoan Mỹ thiên về dầu đá phiến, còn PVD/PVS hoạt động jack-up Đông Nam Á. Dùng làm đại diện nhịp đầu tư thượng nguồn, '
                    'chưa thay được số giàn/hiệu suất giàn của PVD (chưa có chuỗi công khai).',
            'phase_note': 'Số giàn phản ứng chậm hơn giá dầu 2-4 quý; do vậy pha thượng nguồn thường trễ pha giá dầu.'},
    },
    'views': {
        'all': {'label': 'Toàn ngành', 'color': '#2938A8', 'groups': ['upstream', 'gas', 'shipping', 'refining', 'distribution', 'other'], 'op': 'brent'},
        'upstream': {'label': 'Dịch vụ thượng nguồn', 'color': '#59C5C8', 'groups': ['upstream'], 'op': 'us_rigs'},
        'downstream': {'label': 'Lọc hóa & phân phối', 'color': '#c98a00', 'groups': ['refining', 'distribution', 'other'], 'op': 'brent'},
    },
    'view_order': ['all', 'upstream', 'downstream'],
    'indicators': [
        {'id': 'brent_usd', 'label': 'Giá dầu Brent', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['all', 'upstream', 'downstream'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': op_brent,
         'source': 'EIA - Europe Brent Spot FOB (RBRTE)', 'source_url': 'https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D',
         'source_chart': {'el': 'oc-price', 'tab': 'mt2', 'sub': 'of-mt2-crude', 'label': 'Giá dầu Brent và WTI (chọn Tháng)'},
         'transform_note': 'Chart gốc oc-price vẽ Brent EIA ngày/tháng; chu kỳ dùng cùng chuỗi EIA bình quân tháng rồi YoY 3 tháng (đổi từ Pink Sheet theo quy tắc EIA > Pink Sheet). Chart Brent - Dubai dùng Pink Sheet cho cả hai chuẩn nên lệch Brent EIA 0-5 USD/thùng.',
         'note': 'Biến giá gốc của cả chuỗi; nhãn dẫn dắt chỉ là giả thuyết kinh tế, kiểm định lag quyết định. Cú sốc 2026 gắn cờ. Bình quân tháng theo EIA (bình quân ngày giao dịch). Bản Pink Sheet (World Bank) vẫn ở data/oil/refinery/refinery_crude_benchmarks.json làm đối chiếu và là nguồn của chart chênh lệch Brent - Dubai.'},
        {'id': 'us_oil_rigs', 'label': 'Số giàn khoan dầu Mỹ', 'unit': 'giàn', 'freq': 'M', 'role': 'leading', 'direction': 1, 'transform': 'yoy3m', 'season': False,
         'views': ['all', 'upstream'], 'status': 'proxy', 'known_lag_days': 5, 'lag_range': [0, 9], 'adapter': op_rigs,
         'formula': 'Số giàn khoan dầu Mỹ đang hoạt động, trung bình tháng; đại diện cho nhịp đầu tư thượng nguồn thế giới, không phải số giàn của PVD',
         'source': 'Baker Hughes / EIA', 'source_url': None,
         'source_chart': {'el': 'oc-us', 'tab': 'mt2', 'sub': 'of-mt2-crude', 'label': 'Sản lượng dầu thô Mỹ và giàn khoan dầu'},
         'transform_note': 'Chart gốc vẽ số giàn dầu Mỹ theo tháng (EIA); chu kỳ dùng YoY 3 tháng. Chuỗi EIA lặp đúng số tháng trước ở 11 điểm (đặc tính nguồn).',
         'note': 'Ngân sách khoan phản ứng chậm hơn giá dầu; PVD/PVS ký hợp đồng giàn nhiều tháng nên có thể trễ thêm.'},
        {'id': 'sg_crack', 'label': 'Biên lọc dầu Singapore (crack)', 'unit': 'USD/thùng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'target_directions': {'revenue_yoy': 1, 'npat_yoy': 1, 'gm_chg': 1}, 'transform': 'diff3m', 'season': False,
         'views': ['all', 'downstream'], 'status': 'proxy', 'known_lag_days': 1, 'lag_range': [0, 3], 'adapter': lambda: ser('sg_crack_usd', FLAG_CRACK),
         'formula': 'Trung bình ngày của (RON92 + gasoil 0,05%S)/2 trừ dầu Dubai KNOC, USD/thùng; đại diện biên lọc dầu, không phải biên thực của Dung Quất',
         'source': 'KNOC Opinet (giá sản phẩm và Dubai Singapore)', 'source_url': None,
         'source_chart': {'el': 'chRfCrack', 'tab': 'mt2', 'sub': 'of-mt2-refining', 'label': 'Crack spread Singapore'},
         'transform_note': 'Khác chart gốc: chart tách crack xăng RON92 và dầu diesel 0,001%S, mỗi sản phẩm một đường; chu kỳ gộp (RON92 + gasoil 0,05%S)/2 (trọng số 50/50 tùy ý) rồi lấy chênh 3 tháng. Số tháng 9/2026: 39,4 so với 43,2 nếu dùng diesel 0,001%S.',
         'note': 'Biên lọc dầu tham chiếu của BSR; đồng pha với lợi nhuận quý theo giả thuyết, kiểm định lag quyết định.'},
        {'id': 'vn_crude_output', 'label': 'Sản lượng dầu thô khai thác trong nước', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all', 'upstream'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: ser('vn_crude_output'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'source_chart': {'el': 'up-oil', 'tab': 'mt2', 'sub': 'of-mt2-upstream', 'label': 'Sản lượng khai thác dầu thô'},
         'transform_note': 'Chart gốc vẽ sản lượng tháng/quý/năm theo cùng file NSO; chu kỳ dùng YoY 3 tháng có hiệu chỉnh mùa vụ.',
         'note': 'Biến khối lượng, không phải chu kỳ giá: tổng T1-T11 giảm 14.830 (2016) xuống 7.430 (2024) nghìn tấn, rồi 7.468 (2025) và 8.176 (2026, +9,5%). Tháng cuối NSO ước tính (gắn cờ).'},
        {'id': 'vn_fuel_output', 'label': 'Sản lượng xăng dầu sản xuất trong nước', 'unit': 'nghìn tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all', 'downstream'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': lambda: ser('vn_fuel_output'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'source_chart': {'el': 'chRfVnOutput', 'tab': 'mt2', 'sub': 'of-mt2-refining', 'label': 'Sản lượng xăng dầu sản xuất trong nước'},
         'transform_note': 'Chart gốc vẽ sản lượng tháng theo cùng file NSO; chu kỳ dùng YoY 3 tháng có hiệu chỉnh mùa vụ.',
         'note': 'Sản lượng xăng dầu từ lọc dầu Dung Quất và Nghi Sơn (chuỗi từ 2019); đại diện khối lượng hạ nguồn. Tháng cuối ước tính (gắn cờ).'},
        {'id': 'lng_japan', 'label': 'Giá LNG nhập Nhật Bản', 'unit': 'USD/triệu BTU', 'freq': 'M', 'role': 'lagging', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': lambda: ser('lng_japan_usd'), 'source': 'Ngân hàng Thế giới - Pink Sheet', 'source_url': None,
         'source_chart': {'el': 'chGasBench', 'tab': 'mt2', 'sub': 'of-mt2-gas', 'label': 'Giá LNG châu Á và các benchmark khí'},
         'transform_note': 'Chart gốc vẽ LNG Nhật cùng các benchmark khí (USD/MMBtu, Pink Sheet); chu kỳ dùng YoY 3 tháng của LNG Nhật.',
         'note': 'Đại diện giá khí/LNG quốc tế; giá bán khí của GAS gắn công thức dầu/LNG với độ trễ, nên là giả thuyết trễ.'},
        {'id': 'pgv_gas_price', 'label': 'Giá khí nội địa cấp cho Phú Mỹ (EVNGENCO3)', 'unit': 'USD/triệu BTU', 'freq': 'M', 'role': 'lagging', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 16, 'lag_range': [0, 6],
         'adapter': lambda: ser('pgv_domestic_gas_price'), 'source': 'EVNGENCO3 - bản tin (giá khí PV GAS bán)', 'source_url': None,
         'transform_note': 'Chưa có chart gốc trong Bức tranh ngành. Số bản tin EVNGENCO3 (giá khí nội địa cấp Phú Mỹ), không phải giá bán trung bình của PV GAS; ngày công bố lấy theo bản tin chứa số liệu.',
         'note': 'Chuỗi có tháng thiếu (3 tháng); không nội suy. Giá khí nội địa cấp Phú Mỹ theo bản tin EVNGENCO3, bám giá dầu với độ trễ; ngày known theo ngày phát hành bản tin có số của tháng đó.'},
    ],
    'drivers': [
        {'id': 'd_econ', 'stage': 'economic', 'label': 'Cung - cầu dầu và địa chính trị', 'text': 'OPEC+, tồn kho và căng thẳng nguồn cung quyết định giá dầu thế giới.',
         'indicators': ['brent_usd']},
        {'id': 'd_capex', 'stage': 'volume', 'label': 'Ngân sách khoan và khối lượng dịch vụ', 'text': 'Giá dầu cao kéo ngân sách thăm dò khai thác và số giàn, tạo việc cho PVD/PVS/PVB sau vài quý.',
         'indicators': ['us_oil_rigs', 'vn_crude_output']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá khí và giá bán sản phẩm', 'text': 'Giá khí bán ra gắn dầu/LNG với độ trễ; giá bán lẻ xăng dầu theo giá cơ sở.',
         'indicators': ['lng_japan', 'pgv_gas_price']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Chi phí đầu vào lọc hóa dầu', 'text': 'Dầu thô là chi phí chính của lọc dầu; chênh với giá thành phẩm quyết định biên.',
         'indicators': ['brent_usd']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên lọc dầu và lãi lỗ tồn kho', 'text': 'Crack và biến động giá dầu (lãi tồn kho khi giá tăng, lỗ khi giảm) quyết định biên BSR, PLX, OIL.',
         'indicators': ['sg_crack', 'vn_fuel_output']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu theo giá x lượng; LNST nhạy với biên và lãi lỗ tồn kho; cổ phiếu thường chạy trước LNST 1-2 quý.',
         'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - sản lượng dầu thô, khí, xăng dầu; Cục Hải quan - nhập khẩu dầu thô, xăng dầu',
        'prices': 'EIA - Brent giao ngay (bình quân tháng); Ngân hàng Thế giới (Pink Sheet) - Dubai, LNG, TTF; KNOC Opinet - crack Singapore; Baker Hughes/EIA - số giàn khoan Mỹ',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/oil-financials.json (từ 2018Q1)',
    },
    'meta_notes': [
        'Cú sốc giá dầu 2026 (Brent EIA 123,9 USD tháng 10, 95,7 tháng 11; chênh Brent - Dubai Pink Sheet 5,1-27,7 USD từ 3/2026) được gắn cờ trong chuỗi, không loại; pha giá dầu 2026 phản ánh cú sốc, không phải chu kỳ thông thường.',
        'Báo cáo tài chính chỉ từ 2018Q1: kiểm định quý có ít đợt trạng thái; nhiều kết quả sẽ ở mức Chưa đủ bằng chứng hoặc yếu.',
        'Kiểm định theo trạng thái pha (khoảng nắm giữ x trạng thái x phân ngành) chủ yếu ở mức yếu hoặc chưa đủ bằng chứng: pha mô tả vị trí giá và động lượng, chưa phải bằng chứng dự báo vượt trội so với VN-Index.',
        'Rổ giá cổ phiếu gồm cả CNG, PLC, PVP (công ty con của GAS, PLX, PVT) nên công ty mẹ được tính hai lần trong rổ giá, trong khi phần LNST đã loại các mã con để không tính trùng.',
        'Kết quả "ủng hộ" nghiêng về doanh thu (truyền dẫn giá dầu vào giá bán), ít hơn ở LNST; LNST toàn ngành do BSR chiếm phần lớn (72-99% các quý gần đây) nên kết quả toàn ngành chủ yếu phản ánh BSR.',
        'Một số quý dùng hạn công bố luật định thay cho ngày công bố thực (cột ngày công bố ở tab Chu kỳ), nên ngày vào lệnh trong backtest có thể sớm hơn thực tế.',
    ],
    'notes': [
        'Giá thuê giàn và hiệu suất giàn của PVD chưa có chuỗi công khai (chỉ 2 điểm rời rạc), nên không đưa vào chỉ báo.',
        'Số giàn khoan Mỹ là đại diện gián tiếp cho capex thượng nguồn; PVD/PVS hoạt động tại Đông Nam Á.',
        'PVS ghi nhận doanh thu EPC/FSO theo tiến độ dự án nên ít phản ứng với giá dầu; GAS/CNG/PVT/PVP chỉ nằm trong view Toàn ngành.',
        'PLC (công ty con của PLX), PVP (của PVT) và CNG (của GAS) bị loại khỏi tổng hợp để không tính trùng.',
    ],
}
