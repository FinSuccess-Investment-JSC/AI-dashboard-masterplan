"""Cấu hình Chu kỳ ngành Hóa chất (xút-clo). Builder: scripts/sector_cycle_build.py chloralkali. Hợp đồng: data/cycle/SCHEMA.md.

Chuỗi kinh tế: cầu công nghiệp (dệt nhuộm, nhôm-alumina, giấy, xử lý nước, hóa chất) + giá xút TQ/khu vực -> giá bán và sản lượng xút
(CSV, HVT) -> biên gộp = giá xút - điện (~50% giá thành, ~2.200-2.500 kWh/t NaOH) và muối -> LNST. DGC khác mô hình: lợi nhuận chủ yếu từ
phốt pho vàng (P4) và hóa chất xuất khẩu (~69% doanh thu 2024), chịu giá P4, điện, quặng apatit; dự án xút-clo Nghi Sơn chưa phải động lực lợi nhuận hiện tại.

Quyết định phương pháp (xem data/raw/cycle/chloralkali/RESEARCH.md phần "Quyết định"):
- Chỉ 3 mã có BCTC -> MỘT view "Hóa chất cơ bản" (không đủ >=3 mã/nhóm để phân ngành).
- op = giá xút NaOH giao ngay TQ (Sunsirs qua WiData), tăng trưởng 3 tháng. Đây là pha GIÁ xút, KHÔNG phải pha sản lượng: không có sản lượng/giá bán nội địa
  xút theo tháng. Giá cuối tháng nhiễu điểm -> pha dựa trên tổng 3 tháng (builder) và các điểm lệch được gắn cờ, không xóa.
- p4_cn_spot là chỉ báo riêng cho DGC (không đổi pha). iip_* là xác nhận cầu; naoh_import_vn chỉ tới 2023-12.
- Tổng hợp BCTC 3 mã bị DGC chi phối (doanh thu và LNST lớn gấp nhiều lần CSV+HVT) -> kiểm định giá xút với tổng hợp phản ánh chủ yếu DGC; xem ghi chú dữ liệu.
- Không dùng giá điện QĐ 2892/2026 (chưa xác minh, đổi cấp điện áp) làm op và không đưa vào chuỗi chỉ báo.
Dữ liệu thô: data/raw/cycle/chloralkali/series/*.json; BCTC: data/raw/public/fs_chloralkali_full_vndirect.json (VNDirect finfo, hiển thị là WiData).
"""
from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
import cycle_adapters as A  # noqa: E402
import cycle_engine as ce  # noqa: E402

SER = 'data/raw/cycle/chloralkali/series/{}.json'
FS = 'data/raw/public/fs_chloralkali_full_vndirect.json'
TICKERS = ['CSV', 'HVT', 'DGC']
# Mã VNDirect: 23000 = LNST cổ đông công ty mẹ, 23003 = LNST hợp nhất (đối chiếu 2026Q3: CSV 85,4 vs 96,3; DGC 478,2 vs 506,7 tỷ). Trước 11/12/2026 hai mã bị đảo nên nhãn 'cổ đông mẹ' cộng LNST hợp nhất.
CODES = {'revenue': '21001', 'gross': '23100', 'npat': '23003', 'npat_parent': '23000'}

SPIKE = {
    '2021-09': 'Điểm cuối tháng tăng vọt so với tháng trước; nhiễu điểm của nguồn, giữ nguyên số',
    '2021-10': 'Điểm cuối tháng đột biến (xút 1540, P4 52900) rồi quay đầu 2021-11; giữ nguyên số, chưa đối chiếu nguyên nhân bằng nguồn thứ hai',
    '2022-01': 'Số lẻ: có thể là trung bình nhiều quan sát thay vì giá cuối tháng; 2021-12 không có số',
    '2022-02': 'Số lẻ: có thể là trung bình nhiều quan sát thay vì giá cuối tháng',
}


def ser(sid, flags=None):
    """Chuỗi thô của scout đã chuẩn {p, v, known}; gắn cờ (không xóa số)."""
    def f():
        out = []
        for x in A.read_json(SER.format(sid))['rows']:
            row = {'p': x['p'], 'v': x.get('v'), 'known': x.get('known')}
            if flags and x['p'] in flags:
                row['flag'] = flags[x['p']]
            out.append(row)
        return out
    return f


def _p4_flags():
    fl = dict(SPIKE)
    for x in A.read_json(SER.format('p4_cn_spot'))['rows']:
        v = x['v']
        if x['p'] >= '2022-03' and v is not None and abs(v * 3 - round(v * 3)) < 0.02 and abs(v - round(v)) > 0.01:
            fl.setdefault(x['p'], 'Số lẻ (x,33/x,67): có thể là trung bình 3 quan sát thay vì giá cuối tháng; không đồng nhất với giai đoạn trước')
    return fl


def ind_tariff():
    """Giá điện bán lẻ bình quân (đ/kWh) theo quyết định còn hiệu lực ở NGÀY CUỐI tháng; bậc thang, KHÔNG nội suy.
    Chỉ 6 quyết định đã xác minh (2017-12..2025-05); QĐ 2892/2026 (01/11/2026) chưa xác minh và đổi cấp điện áp nên không đưa vào."""
    steps = [x for x in A.read_json(SER.format('evn_avg_tariff'))['rows'] if x['p'] < '2026-11']
    out, p = [], '2017-12'
    while p <= '2026-10':
        end = ce.month_end(p)
        cur = [s for s in steps if s['p'] <= end]
        out.append({'p': p, 'v': cur[-1]['v'], 'known': (dt.date.fromisoformat(end) + dt.timedelta(days=1)).isoformat()})
        p = ce.month_add(p, 1)
    return out


def fin_obj():
    """BCTC hợp nhất quý (tỷ đồng) của CSV, HVT, DGC từ fs_chloralkali_full_vndirect.json."""
    raw = A.read_json(FS)
    periods = sorted({q for t in TICKERS for q in raw['quarter'][t]})
    data = {}
    for t in TICKERS:
        data[t] = {}
        for k, code in CODES.items():
            data[t][k] = [None if raw['quarter'][t].get(q, {}).get(code) is None else round(raw['quarter'][t][q][code] / 1e9, 3) for q in periods]
    comps = [{'ticker': 'CSV', 'group': 'merchant', 'note': 'Hóa chất Cơ bản Miền Nam: xút, axit, sản phẩm gốc clo'},
             {'ticker': 'HVT', 'group': 'merchant', 'note': 'Hóa chất Việt Trì: xút, HCl, PAC, super phosphate'},
             {'ticker': 'DGC', 'group': 'project', 'note': 'Hóa chất Đức Giang: P4 và hóa chất gốc phốt pho (~69% doanh thu xuất khẩu 2024); xút-clo Nghi Sơn'}]
    return {'companies': comps, 'consolidation': [], 'periods': periods, 'data': data}


CONFIG = {
    'key': 'chloralkali', 'page': 'Xut-clo', 'label': 'Hóa chất (xút-clo)', 'benchmark': 'VNINDEX',
    'tickers': TICKERS,
    'mode': 'cycle',
    'mode_reason': 'Giá xút NaOH giao ngay TQ đảo chiều rõ qua hai chu kỳ lớn (2016-18 lên, 2019-21 xuống, 2021-22 đỉnh, 2023-26 đáy) nên gán 4 pha. '
                   'Lưu ý: đây là pha GIÁ xút, không phải pha sản lượng - nguồn không có sản lượng/giá bán xút nội địa theo tháng. '
                   'Chỉ 3 mã (CSV, HVT, DGC) nên n đợt trạng thái rất nhỏ; DGC lệch mô hình (P4 + xuất khẩu).',
    'phase': {'transform': 'yoy3m', 'lag': 1, 'confirm': 3, 'band_g': 0.05, 'band_d': 0.03},
    'fin': {'obj': fin_obj()},
    'market': {'path': 'data/raw/cycle/chloralkali/market.json'},
    'ops': {
        'naoh_cn_spot': {
            'label': 'Giá xút NaOH giao ngay Trung Quốc (pha GIÁ)', 'unit': 'CNY/tấn', 'scope': 'Giá xút tham chiếu khu vực, quan sát cuối tháng',
            'adapter': ser('naoh_cn_spot', SPIKE),
            'source': 'Sunsirs qua WiData (chỉ tiêu 73964)',
            'note': 'Pha GIÁ xút, KHÔNG phải sản lượng. Quan sát cuối tháng (không phải bình quân) nên nhiễu điểm; pha dùng tổng 3 tháng. '
                    '2016-01..2021-11 Wi gắn nhãn ngày đầu tháng (ngày quan sát chưa xác nhận); 2021-12 không có số; nồng độ xút không ghi.',
            'phase_note': 'Pha dựa trên giá xút TQ: CSV/HVT bán xút nội địa theo giá bám khu vực với độ trễ; DGC chủ yếu chịu giá P4 nên pha này chỉ mang tính tham chiếu cho DGC.'},
    },
    'views': {
        'all': {'label': 'Hóa chất cơ bản', 'color': '#2938A8', 'tickers': TICKERS, 'op': 'naoh_cn_spot'},
    },
    'view_order': ['all'],
    'indicators': [
        {'id': 'naoh_cn_spot', 'label': 'Giá xút NaOH giao ngay TQ', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': ser('naoh_cn_spot', SPIKE), 'source': 'Sunsirs qua WiData (chỉ tiêu 73964)', 'source_url': None,
         'source_chart': [{'el': 'xc-15-host', 'block': 'xc-15', 'tab': 'mt2', 'sub': 'xut', 'label': 'Giá xút NaOH TQ, theo quý'}, {'el': 'xc-16-host', 'block': 'xc-16', 'tab': 'mt2', 'sub': 'xut', 'label': 'Giá xút NaOH TQ, theo tuần'}],
         'transform_note': 'Chart gốc vẽ giá xút TQ theo quý (ngày ghi nhận của nguồn, 2018-nay) và theo tuần; chu kỳ dùng chuỗi tháng 2016-nay và tăng trưởng 3 tháng so cùng kỳ (yoy3m), lag 1 tháng.',
         'note': 'Chuỗi điều khiển pha. Cuối tháng nhiễu điểm (2021-10: 1540); kiểm định lag quyết định có dẫn trước doanh thu/biên hay không.'},
        {'id': 'p4_cn_spot', 'label': 'Giá phốt pho vàng (P4) giao ngay TQ', 'unit': 'CNY/tấn', 'freq': 'M', 'role': 'leading', 'direction': 1,
         'transform': 'yoy3m', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 3, 'lag_range': [0, 6],
         'adapter': ser('p4_cn_spot', _p4_flags()), 'source': 'Sunsirs qua WiData (chỉ tiêu 73965)', 'source_url': None,
         'source_chart': [{'el': 'xc-51-host', 'block': 'xc-51', 'tab': 'mt2', 'sub': 'p4', 'label': 'Giá P4 TQ, theo quý'}, {'el': 'xc-52-host', 'block': 'xc-52', 'tab': 'mt2', 'sub': 'p4', 'label': 'Giá P4 TQ, theo tuần'}],
         'transform_note': 'Chart gốc vẽ giá P4 TQ theo quý và theo tuần; chu kỳ dùng chuỗi tháng và yoy3m, kiểm định cho thấy lag 2-3 tháng.',
         'note': 'Chỉ báo riêng DGC (P4 + hóa chất gốc phốt pho), KHÔNG điều khiển pha. DGC lệch mô hình xút-clo nên đọc riêng; đỉnh 2021-10 là điểm cuối tháng nhiễu.'},
        {'id': 'iip_mfg', 'label': 'IIP công nghiệp chế biến, chế tạo', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ser('iip_mfg'), 'source': 'Cục Thống kê (NSO) - biểu số liệu KT-XH tháng', 'source_url': None,
         'note': 'Cầu công nghiệp nói chung (đã là tốc độ so cùng kỳ nên không biến đổi thêm).'},
        {'id': 'iip_textile', 'label': 'IIP dệt', 'unit': '% so cùng kỳ', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'level', 'season': False, 'views': ['all'], 'status': 'actual', 'known_lag_days': 6, 'lag_range': [0, 3],
         'adapter': ser('iip_textile'), 'source': 'Cục Thống kê (NSO) - biểu số liệu KT-XH tháng', 'source_url': None,
         'note': 'Dệt nhuộm là nhóm dùng xút lớn; đã là tốc độ so cùng kỳ.'},
        {'id': 'naoh_import_vn', 'label': 'Lượng nhập khẩu NaOH của Việt Nam', 'unit': 'tấn/tháng', 'freq': 'M', 'role': 'coincident', 'direction': 1,
         'transform': 'yoy3m', 'season': True, 'views': ['all'], 'status': 'partial', 'known_lag_days': 90, 'lag_range': [0, 3],
         'adapter': ser('naoh_import_vn'), 'source': 'UN Comtrade (Việt Nam báo cáo)', 'source_url': None,
         'source_chart': [{'el': 'xc-11-host', 'block': 'xc-11', 'tab': 'mt2', 'sub': 'xut', 'label': 'Lượng nhập khẩu xút, theo tháng'}, {'el': 'xc-13-host', 'block': 'xc-13', 'tab': 'mt2', 'sub': 'xut', 'label': 'Lượng nhập khẩu xút, theo năm'}],
         'transform_note': 'Chart gốc tách xút rắn và dung dịch (theo tháng hoặc năm); chu kỳ cộng hai mã (chưa quy về 100%) rồi yoy3m. Tổng 12 tháng 2019-2020 lệch số năm của chart (+5,7% và +4,9%).',
         'note': 'Chỉ tới 2023-12 (nguồn chưa cập nhật 2024-2026); gồm xút rắn và dung dịch, chưa quy về 100%; số tháng gần nhất có thể là ước tính của nguồn.'},
        {'id': 'evn_tariff', 'label': 'Giá điện bán lẻ bình quân (QĐ Bộ Công Thương)', 'unit': 'đ/kWh', 'freq': 'M', 'role': 'coincident', 'direction': -1,
         'transform': 'yoy', 'season': False, 'views': ['all'], 'status': 'proxy', 'known_lag_days': 1, 'lag_range': [0, 2], 'targets': ['gm_chg'],
         'adapter': ind_tariff,
         'source_chart': {'el': 'xc-41-host', 'block': 'xc-41', 'tab': 'mt2', 'sub': 'xut', 'label': 'Giá điện sản xuất theo khung giờ'},
         'transform_note': 'Chart gốc vẽ giá điện sản xuất theo khung giờ và cấp điện áp (gồm QĐ 2892 từ 01/11/2026); chu kỳ dùng giá điện bình quân bán lẻ dạng bậc thang, chưa gồm QĐ 2892, rồi yoy.',
         'formula': 'giá điện bình quân của quyết định còn hiệu lực ở ngày cuối tháng (đ/kWh); chuỗi bậc thang 6 quyết định 2017-12..2025-05, không nội suy; chưa gồm QĐ 2892/2026 (chưa xác minh, đổi cấp điện áp)',
         'source': 'Quyết định giá điện của Bộ Công Thương (4495/2017, 648/2019, 1062/2023, 2941/2023, 2699/2024, 1279/2025)', 'source_url': None,
         'note': 'Điện ~50% giá thành xút nên tăng giá điện ép biên; chỉ 6 bước thay đổi nên kiểm định biên chỉ mang tính mô tả. Giá điện bình quân bán lẻ, không phải giá 110 kV từng nhà máy.'},
    ],
    'drivers': [
        {'id': 'd_demand', 'stage': 'economic', 'label': 'Cầu công nghiệp', 'text': 'Dệt nhuộm, nhôm-alumina, giấy, xử lý nước, hóa chất quyết định cầu xút; clo là phụ phẩm khó bán nên xút quyết định doanh thu.',
         'indicators': ['iip_mfg', 'iip_textile']},
        {'id': 'd_price', 'stage': 'price', 'label': 'Giá xút và giá P4', 'text': 'Giá xút TQ/khu vực kéo giá bán nội địa của CSV, HVT; giá P4 quyết định biên DGC.',
         'indicators': ['naoh_cn_spot', 'p4_cn_spot']},
        {'id': 'd_volume', 'stage': 'volume', 'label': 'Nhập khẩu xút (cầu nội địa)', 'text': 'Lượng nhập NaOH phản ánh cầu nội địa trừ phần nguồn trong nước; dừng ở 2023-12.',
         'indicators': ['naoh_import_vn']},
        {'id': 'd_cost', 'stage': 'cost', 'label': 'Điện và muối', 'text': 'Điện ~50% giá thành xút (2.200-2.500 kWh/t NaOH), muối chịu hạn ngạch và thuế nhập khẩu.',
         'indicators': ['evn_tariff']},
        {'id': 'd_margin', 'stage': 'margin', 'label': 'Biên gộp', 'text': 'Biên gộp = giá xút - chi phí điện và muối. Chưa dựng được chênh lệch xút - điện vì thiếu giá muối và giá điện công nghiệp theo tháng.', 'indicators': []},
        {'id': 'd_earn', 'stage': 'earnings', 'label': 'Doanh thu và LNST', 'text': 'Doanh thu = sản lượng x giá; LNST nhạy với biên. DGC chiếm phần lớn LNST tổng hợp 3 mã.', 'indicators': []},
    ],
    'validation': {'targets': ['revenue_yoy', 'npat_yoy', 'gm_chg'], 'min_n': 16, 'lag_range': [0, 6], 'seed': 7},
    'sources': {
        'operating': 'Sunsirs qua WiData - giá xút NaOH (73964) và phốt pho vàng (73965); Cục Thống kê (NSO) - IIP; UN Comtrade - nhập khẩu NaOH',
        'prices': 'Giá cổ phiếu CSV, HVT, DGC và VN-Index: VNDirect/WiData',
        'financials': 'BCTC hợp nhất quý (VNDirect finfo, hiển thị là WiData), data/raw/public/fs_chloralkali_full_vndirect.json',
    },
    'notes': [
        'Chu kỳ lợi nhuận (biên) khác chu kỳ kinh doanh (sản lượng) và giá cổ phiếu; pha ở đây là pha GIÁ xút, không có sản lượng xút VN theo tháng.',
        'Giá xút/P4 trước 2024-03 do Wi trả qua lời gọi trực tiếp (không qua hook lưu file); 24 điểm cuối quý 2018-2023 đã đối chiếu khớp với data/chloralkali/naoh-price.json và p4-price.json (hook lưu file). Các tháng còn lại chưa có nguồn thứ hai.',
        'Wi gắn nhãn ngày đầu tháng cho 2016-01..2021-11 (ngày quan sát chưa xác nhận); ngày known đặt cuối tháng + 3 ngày, bảo thủ. 2021-12 không có số (để trống).',
        'Giá cuối tháng nhiễu điểm (2021-10: xút 1540, P4 52900); pha dùng tổng 3 tháng nên giảm nhiễu nhưng không loại bỏ. Một số tháng P4 là số lẻ (có thể trung bình nhiều quan sát).',
        'Tổng hợp BCTC bị DGC chi phối: kiểm định giá xút với tổng hợp phản ánh chủ yếu DGC, chưa phải CSV+HVT riêng; chưa tách view vì chỉ có 3 mã.',
        'Cảnh báo kiểm định: "supported" của giá xút và P4 (r 0,82-0,94, n = 25 quý) do MỘT giai đoạn (2021Q2-2023Q1) chi phối; bỏ giai đoạn này r(LNST) còn ~0,17 (n = 19; số đo trước khi sửa mã LNST mẹ/hợp nhất, chưa tính lại) và r(doanh thu) 0,44. DGC chiếm ~85-95% LNST tổng hợp (LNST cổ đông mẹ 2026Q3: DGC 478,2; CSV 85,4; HVT 28,3 tỷ). Đọc là tương quan mô tả trên một chu kỳ, không phải quy luật đã kiểm chứng.',
        'Backtest theo pha: chỉ 3 mã (rổ equal-weight 3 mã, DGC ~82% vốn hóa); n episode 3-7 mỗi pha nên mọi ô là weak/insufficient, KHÔNG diễn giải thành lợi thế hay win rate. Rổ thanh khoản không dựng được: HVT có GTGD trung vị 60 phiên ~0,15-0,24 tỷ < 1 tỷ nên rổ chỉ còn 2 mã (<3), khoảng 89% kỳ tái cân bằng không đại diện.',
        'Không dùng chỉ báo IIP phi kim loại, nhập khẩu nguyên liệu (hải quan, chưa rõ đơn vị) và giá điện QĐ 2892/2026 (chưa xác minh): loại khỏi chuỗi chỉ báo.',
        'Giá xút và P4 tương quan yoy3m ~0,7 (111 tháng, đo 12/2026) nên r cao không tách được tác động riêng của xút. Cùng kỳ 2026Q2-Q3 LNST CSV+HVT (không gồm DGC) tăng trong khi giá xút TQ giảm so cùng kỳ (CSV hưởng H2SO4, HCl theo tin e24): kết luận "giá xút dẫn dắt lợi nhuận" chưa được chứng minh cho CSV, HVT riêng.',
        'Nhãn pha mô tả GIA TỐC của giá xút (3 tháng so cùng kỳ), không mô tả MỨC giá: "Ổn định" có thể đi cùng giá thấp hơn nhiều so cùng kỳ; đọc kèm yoy ở bảng pha. Nhãn "Phục hồi" cho LNST tổng hợp cũng chỉ là xu hướng gia tốc.',
        'Độ trễ tín hiệu: tại 2 sự kiện gần nhất tín hiệu giá xút đến chậm hơn hoặc cùng lúc LNST (mẫu n=5 sự kiện) nên không dùng như tín hiệu dẫn trước.',
        'Thiếu: sản lượng/giá bán xút nội địa, giá xút nhập khẩu CIF, giá muối, nhập muối (HS 2501), tồn kho, công suất TQ, PVC.',
        'Ngày công bố BCTC quý dùng ngày VNDirect nạp BCTC khi có, nếu không thì hạn quy định; không phải ngày công bố thật.',
    ],
}
