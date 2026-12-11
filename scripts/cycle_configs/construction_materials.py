"""Cấu hình Chu kỳ ngành Vật liệu xây dựng (xi măng, đá, nhựa đường, kính - gạch). Builder: scripts/sector_cycle_build.py construction_materials.
Hợp đồng: data/cycle/SCHEMA.md. Dữ liệu thô: data/raw/cycle/construction_materials/series/*.json (scout) + data/construction-financials.json.

Chuỗi kinh tế: đầu tư công + xây dựng nhà ở/BĐS (tín dụng, giải ngân NSNN) + xuất khẩu clinker -> sản lượng khoáng phi kim loại
-> giá bán (cung vượt cầu xi măng, giá thiếu sức định giá) -> giá vốn (than, khí/LNG, bitum) -> biên gộp (đòn bẩy hoạt động cao) -> LNST.
Chu kỳ vận hành điều khiển bởi chỉ số sản xuất công nghiệp khoáng phi kim loại (IIP, NSO). Sản lượng xi măng NSO KHÔNG làm chuỗi điều khiển
vì gãy định nghĩa/mức từ 2025-05 (xem RESEARCH.md phần Quyết định).
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SERIES = 'data/raw/cycle/construction_materials/series/'
FIN_SRC = 'data/construction-financials.json'
TICKERS = ['HT1', 'BCC', 'VLB', 'KSB', 'DHA', 'PLC', 'VGC']
GROUPS = {'HT1': 'cement', 'BCC': 'cement', 'VLB': 'stone', 'KSB': 'stone', 'DHA': 'stone', 'PLC': 'asphalt', 'VGC': 'glass_tile'}
CEMENT_BREAK = '2025-05'  # từ tháng này chuỗi xi măng NSO không còn cùng định nghĩa/mức với trước đó


def _rows(name):
    return A.read_json(SERIES + name + '.json')['rows']


def _monthly(name):
    return [{'p': x['p'], 'v': x['v'], 'known': x.get('known')} for x in _rows(name)]


def _quarter_end_month(q):
    return f"{q[:4]}-{int(q[5]) * 3:02d}"


def _quarterly_as_month(name):
    """Chuỗi quý -> đặt tại tháng cuối quý (tháng khác để trống); biến đổi yoy (12 tháng) so cùng quý năm trước."""
    return [{'p': _quarter_end_month(x['p']), 'v': x['v'], 'known': x.get('known')} for x in _rows(name)]


def op_iip_index():
    """Chỉ số liên hoàn IIP khoáng phi kim loại dựng từ tăng trưởng so cùng tháng (NSO): 2018 = 100 mỗi tháng (mức cơ sở quy ước),
    chỉ số tháng m năm Y = chỉ số tháng m năm Y-1 x (1 + yoy). Theo cấu trúc, chỉ số/chỉ số cùng tháng năm trước - 1 = yoy công bố NSO."""
    yoy = {x['p']: x['v'] for x in _rows('nso_iip_nonmetal_yoy')}
    known = {x['p']: x.get('known') for x in _rows('nso_iip_nonmetal_yoy')}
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
        out.append({'p': p, 'v': v, 'known': known.get(p)})
    return out


def ind_cement_output():
    """Sản lượng xi măng NSO: chỉ giữ số trước điểm gãy; từ 2025-05 đặt v=None và ghi số công bố trong cờ (không xóa số thật, không ghép định nghĩa)."""
    out = []
    for x in _rows('nso_cement_output'):
        if x['p'] >= CEMENT_BREAK:
            out.append({'p': x['p'], 'v': None, 'known': x.get('known'),
                        'flag': f"NSO công bố {x['v']:.2f} triệu tấn; loại khỏi tính toán vì gãy mức/định nghĩa từ 2025-05 (lệch IIP khoáng phi kim +20%)"})
        else:
            out.append({'p': x['p'], 'v': x['v'], 'known': x.get('known')})
    return out


def ind_credit():
    out = _monthly('credit_construction')
    for x in out:
        if x['p'] in ('2026-08', '2026-09'):
            x['flag'] = 'Gãy chuỗi 2026-08 -> 09 (-10% trong một tháng) chưa giải thích được: nghi đổi phân loại/hiệu chỉnh của NHNN'
    return out


def build_fin():
    """Chỉ lấy 7 mã VLXD từ BCTC xây dựng (VNDirect finfo). Giữ nguyên số, chỉ lọc mã và gắn nhóm phụ."""
    f = A.read_json(FIN_SRC)
    items = ('revenue', 'gross', 'npat_parent')
    return {'schema': f.get('schema'), 'captured': f.get('captured'), 'source': f.get('source'), 'unit': f.get('unit'),
            'periods': f['periods'], 'companies': [{'ticker': t, 'group': GROUPS[t]} for t in TICKERS], 'consolidation': [],
            'data': {t: {k: f['data'][t][k] for k in items} for t in TICKERS}}


NSO_URL = None  # không link ngoài trên trang

CONFIG = {
    'key': 'construction_materials', 'page': 'Vat-lieu-xay-dung', 'label': 'Vật liệu xây dựng', 'benchmark': 'VNINDEX',
    'mode': 'cycle',
    'mode_reason': 'Vật liệu xây dựng là ngành chu kỳ theo đầu tư xây dựng (đầu tư công, BĐS, tín dụng): sản xuất khoáng phi kim loại đảo chiều rõ theo từng nhịp 2019-2026; không phải ngành tăng trưởng cấu trúc.',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.02, 'band_d': 0.02},
    'fin': {'obj': build_fin()},
    'market': {'path': 'data/raw/cycle/construction_materials/market.json'},
    'tickers': TICKERS,
    'ops': {
        'iip_nonmetal': {
            'label': 'Chỉ số sản xuất khoáng phi kim loại (liên hoàn, 2018 = 100)', 'unit': 'chỉ số liên hoàn', 'adapter': op_iip_index,
            'scope': 'Xi măng, gạch, kính, vôi, bê tông - toàn ngành', 'source': 'Cục Thống kê (NSO) - chỉ số sản xuất công nghiệp (IIP) so cùng tháng',
            'note': 'Dựng từ tăng trưởng so cùng tháng NSO (không có mức tuyệt đối): chỉ số tháng = chỉ số cùng tháng năm trước x (1 + yoy), mức cơ sở 2018 = 100 mỗi tháng. '
                    'Tăng trưởng 3 tháng thể hiện trung bình có trọng số của yoy ba tháng; T1/2026 +48% là hiệu ứng nền Tết.',
            'phase_note': 'Sản lượng xi măng NSO không dùng điều khiển pha vì gãy mức 05/2025.'},
    },
    'views': {
        'all': {'label': 'Vật liệu xây dựng (rổ lõi 7 mã)', 'color': '#59C5C8', 'tickers': TICKERS, 'op': 'iip_nonmetal'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'iip_nonmetal', 'label': 'IIP khoáng phi kim loại (chỉ số liên hoàn)', 'unit': 'chỉ số liên hoàn (2018 = 100)', 'freq': 'M', 'role': 'coincident',
         'direction': 1, 'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': op_iip_index, 'formula': 'chỉ số(m, Y) = chỉ số(m, Y-1) x (1 + yoy NSO(m, Y)); 2018 = 100 mỗi tháng. yoy của chỉ số bằng đúng yoy công bố',
         'source': 'Cục Thống kê (NSO) - IIP khoáng phi kim loại', 'source_url': None,
         'source_chart': {'el': 'chIipNon', 'block': 'xd-25', 'tab': 'mt2', 'sub': 'mt2-xd-glass', 'label': 'IIP sản phẩm khoáng phi kim (% so cùng kỳ)'},
         'transform_note': 'Chart gốc vẽ tăng trưởng so cùng tháng (%) của 24 tháng gần nhất; chu kỳ dựng chỉ số liên hoàn (2018 = 100) từ cùng chuỗi rồi lấy tăng trưởng 3 tháng. Chuỗi gộp xi măng, gạch, kính, vôi, bê tông (không có đá, nhựa đường); tăng trưởng 3 tháng chịu hiệu ứng nền Tết đầu năm.',
         'note': 'Chuỗi điều khiển pha. Đồng thời với doanh thu; bao cả xi măng, gạch, kính. Hạn chế: NSO công bố tăng trưởng đã hiệu chỉnh (không có bản công bố đầu tiên), chuỗi chỉ từ 2019, không gồm đá và nhựa đường.'},
        {'id': 'public_investment', 'label': 'Vốn đầu tư công thực hiện từ NSNN', 'unit': 'tỷ VND/tháng', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 6],
         'adapter': lambda: _monthly('nso_public_investment'), 'source': 'Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Cầu hạ tầng cho xi măng, đá, nhựa đường; giải ngân dồn cuối năm nên dùng tổng 3 tháng so cùng kỳ. Số tháng gần nhất có thể được NSO điều chỉnh nhẹ.',
         'source_chart': {'el': 'xd-asph-dem', 'tab': 'mt2', 'sub': 'mt2-xd-asphalt', 'label': 'Vốn NSNN thực hiện theo tháng (tab Nhựa đường)'},
         'transform_note': 'Chart gốc vẽ vốn thực hiện theo tháng và so cùng kỳ; chu kỳ dùng tổng 3 tháng so cùng kỳ. Chart chỉ có ở tab Nhựa đường, chưa có ở tab Xi măng, Đá và cát.'},
        {'id': 'credit_construction', 'label': 'Dư nợ tín dụng ngành xây dựng', 'unit': 'tỷ VND (cuối tháng)', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 6],
         'adapter': ind_credit, 'source': 'Ngân hàng Nhà nước (NHNN) - dư nợ tín dụng theo ngành', 'source_url': None,
         'note': 'Dẫn cầu nhà thầu/chủ đầu tư. Gãy chuỗi 2026-08/09 chưa giải thích được nên tăng trưởng từ 2026-08 trở đi không tin cậy; số tháng 10-11/2026 chưa công bố.'},
        {'id': 'cement_export_usd', 'label': 'Kim ngạch xuất khẩu clinker và xi măng', 'unit': 'triệu USD/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'actual', 'known_lag_days': 15, 'lag_range': [0, 3],
         'adapter': lambda: _monthly('customs_cement_export_usd'), 'source': 'Tổng cục Hải quan', 'source_url': None,
         'note': 'Van xả công suất dư (công suất trên 130 triệu tấn/năm, tiêu thụ nội địa 2025 ước 75 triệu tấn, xuất khẩu 37,5 triệu tấn; số có nguồn ở data/construction/evidence.json). Kim ngạch gồm cả giá, không có lượng.',
         'source_chart': {'el': 'chCementExp', 'block': 'xd-21', 'tab': 'mt2', 'sub': 'mt2-xd-cement', 'label': 'Xuất khẩu clinker và xi măng (triệu USD)'},
         'transform_note': 'Chart gốc vẽ kim ngạch tháng (triệu USD) 36 tháng gần nhất; chu kỳ dùng tăng trưởng 3 tháng cùng chuỗi. Kim ngạch gồm cả giá, không có lượng.'},
        {'id': 'coal_australia', 'label': 'Giá than Úc (Newcastle)', 'unit': 'USD/tấn', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 0, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual',
         'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': lambda: _monthly('wb_coal_australia'),
         'source': 'World Bank - Commodity Price Data (Pink Sheet)', 'source_url': None,
         'note': 'Than là nhiên liệu chính lò nung clinker (~25-30% giá vốn xi măng); giá thế giới chỉ là tham chiếu, không phải giá than nội địa. Chiều tác động lên doanh thu không giả định trước.',
         'source_chart': {'el': 'xd-cement-coal', 'tab': 'mt2', 'sub': 'mt2-xd-cement', 'label': 'Giá than Newcastle, cuối tháng (USD/tấn)'},
         'transform_note': 'Khác định nghĩa: chart gốc là giá ICE phiên cuối tháng (chỉ từ 12/2024); chu kỳ dùng World Bank bình quân tháng (từ 2015), nên hai số cùng tháng có thể lệch vài phần trăm.'},
        {'id': 'lng_japan', 'label': 'Giá LNG nhập Nhật', 'unit': 'USD/MMBtu', 'freq': 'M', 'role': 'leading', 'direction': -1,
         'target_directions': {'revenue_yoy': 0, 'npat_yoy': -1, 'gm_chg': -1}, 'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'proxy',
         'known_lag_days': 3, 'lag_range': [0, 6], 'adapter': lambda: _monthly('wb_lng_japan'),
         'formula': 'Giá LNG nhập Nhật (World Bank) làm đại diện chi phí khí cho kính nổi và gạch ốp lát; không phải giá khí bán cho nhà máy Việt Nam',
         'source': 'World Bank - Commodity Price Data (Pink Sheet)', 'source_url': None,
         'note': 'Chỉ liên quan VGC (kính, gạch) trong rổ 7 mã; hiệu lực kiểm định yếu là điều dễ hiểu.',
         'source_chart': {'el': 'xd-glass-fuel', 'tab': 'mt2', 'sub': 'mt2-xd-glass', 'label': 'Giá năng lượng tham chiếu quốc tế (chỉ số bình quân 2024 = 100)'},
         'transform_note': 'Chart gốc vẽ chỉ số giá LNG Nhật (bình quân 2024 = 100) cùng các năng lượng khác; chu kỳ dùng giá USD/MMBtu cùng nguồn, tăng trưởng 3 tháng.'},
        {'id': 'apartments_completed', 'label': 'Căn hộ thương mại hoàn thành', 'unit': 'căn hộ/quý', 'freq': 'Q', 'role': 'lagging', 'direction': 1,
         'transform': 'yoy', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 45, 'lag_range': [0, 6],
         'adapter': lambda: _quarterly_as_month('apartments_completed'), 'source': 'Bộ Xây dựng / Cục Thống kê (NSO)', 'source_url': None,
         'note': 'Cầu vật liệu hoàn thiện (gạch ốp lát, kính) trễ 2-4 quý sau khởi công. Số theo quý đặt tại tháng cuối quý; thiếu 2025Q2 và 2025Q4.',
         'source_chart': {'el': 'xd-glass-demand', 'tab': 'mt2', 'sub': 'mt2-xd-glass', 'label': 'Căn hộ thương mại hoàn thành trên cả nước (căn)'},
         'transform_note': 'Chart gốc vẽ số căn theo quý (cột); chu kỳ dùng tăng trưởng so cùng quý năm trước. Chỉ gồm căn hộ thương mại; thiếu 2025Q2 và 2025Q4 nên mất 4 điểm tăng trưởng.'},
        {'id': 'cement_output_nso', 'label': 'Sản lượng xi măng (NSO)', 'unit': 'triệu tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ind_cement_output, 'source': 'Cục Thống kê (NSO) - sản phẩm công nghiệp chủ yếu', 'source_url': None,
         'note': 'Chỉ dùng đến 2025-04: từ 2025-05 số công bố gãy mức (~-30%, mâu thuẫn IIP khoáng phi kim +20%), nhiều tháng lệch (12/2025, 01/2026, 03/2026) và đi ngang bất thường ~10,3 triệu tấn; không ghép hai định nghĩa. Số công bố giữ trong cờ từng tháng.',
         'source_chart': {'el': 'chCement', 'block': 'xd-20', 'tab': 'mt2', 'sub': 'mt2-xd-cement', 'label': 'Sản lượng xi măng (triệu tấn)'},
         'transform_note': 'Chart gốc vẽ nguyên chuỗi NSO 36 tháng, kể cả các tháng sau điểm gãy 2025-05; chu kỳ loại các tháng này (v = null). Tăng trưởng và lũy kế qua mốc 2025-05 không so sánh được.'},
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Đầu tư công, tín dụng và nhà ở', 'text': 'Giải ngân đầu tư công, tín dụng xây dựng và căn hộ hoàn thành tạo cầu cho xi măng, đá, nhựa đường, kính, gạch.',
         'indicators': ['public_investment', 'credit_construction', 'apartments_completed']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Sản xuất và xuất khẩu', 'text': 'Chỉ số sản xuất khoáng phi kim loại và kim ngạch xuất khẩu clinker, xi măng phản ánh sản lượng tiêu thụ.',
         'indicators': ['iip_nonmetal', 'cement_export_usd', 'cement_output_nso']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá bán', 'text': 'Công suất xi măng vượt cầu nội địa nên giá bán thiếu sức định giá, xuất khẩu là van xả; chưa có chuỗi giá bán tháng đủ dài nên chưa gắn chỉ báo.',
         'indicators': []},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Giá vốn', 'text': 'Than (lò nung clinker), khí/LNG (kính, gạch) và bitum (nhựa đường) quyết định giá vốn.',
         'indicators': ['coal_australia', 'lng_japan']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Đòn bẩy hoạt động cao do khấu hao cố định: sản lượng tăng 10% làm lợi nhuận gộp tăng mạnh hơn; biên đo từ BCTC nhóm 7 mã.',
         'indicators': ['coal_australia']},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'LNST còn chịu thoái vốn, lãi BĐS/KCN (VGC, KSB) và một lần, nên chu kỳ lợi nhuận khác chu kỳ sản lượng.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Cục Thống kê (NSO) - IIP khoáng phi kim loại, vốn đầu tư NSNN, sản lượng xi măng, căn hộ hoàn thành; Tổng cục Hải quan - xuất khẩu clinker và xi măng; NHNN - tín dụng xây dựng',
        'prices': 'World Bank (Pink Sheet) - giá than Úc, LNG Nhật',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/construction-financials.json - 7 mã HT1, BCC, VLB, KSB, DHA, PLC, VGC',
    },
    'notes': [
        'Rổ 7 mã có mã hỗn hợp: VGC (kính, gạch + KCN, BĐS), KSB (đá + KCN, BĐS), PLC (nhựa đường + dầu nhớt); LNST bị thoái vốn/BĐS chi phối ở các mã này.',
        'Chỉ có 2 mã xi măng (HT1, BCC), 3 mã đá, 1 mã kính-gạch (VGC; VIT là công ty con trùng) nên không tách phân ngành; gộp một view.',
        'VCG thuộc ngành Xây dựng, không đưa vào để tránh trùng.',
        'Chuỗi xi măng NSO không dùng điều khiển pha: gãy mức 2025-05 (xem chỉ báo cement_output_nso); chưa có chuỗi tiêu thụ xi măng theo lượng (VNCA/Bộ Xây dựng) hay giá xi măng tháng.',
        'Tín dụng xây dựng gãy 2026-08/09 chưa giải thích được; chỉ báo ghi cờ partial.',
        'Chuỗi IIP bắt đầu 2019-01 nên tăng trưởng 3 tháng có từ 2019-03: đợt trạng thái ít (Covid 2020, 2021, 2023, 2025 bùng nổ).',
    ],
    'meta_notes': [
        'Phương pháp: chuỗi điều khiển pha = IIP khoáng phi kim loại (tăng trưởng 3 tháng, độ trễ 1 kỳ, xác nhận 3 kỳ); nhãn vai trò dẫn dắt/đồng thời/trễ của chỉ báo chỉ là giả thuyết kinh tế, kết luận lấy từ kiểm định lag.',
        'Chế độ chu kỳ (không phải động lượng) vì sản xuất khoáng phi kim loại đảo chiều rõ 2019-2026; nếu backtest không đủ đợt trạng thái thì kết luận là chưa đủ bằng chứng chứ không ép đẹp.',
        'Ngoại lệ: Covid 2020 và hiệu ứng Tết xử lý bằng tăng trưởng 3 tháng, không xóa số; tháng 1/2026 +48% là hiệu ứng nền Tết; không nội suy tháng thiếu.',
        'Chỉ số IIP liên hoàn là chuỗi dựng lại từ yoy NSO, không phải mức tuyệt đối; các tháng 2018 là mức cơ sở quy ước.',
        'Số liệu quý của nhóm 7 mã chỉ cộng khi đủ mọi mã; quý 4 là hiệu lũy kế do VNDirect xử lý.',
    ],
}
