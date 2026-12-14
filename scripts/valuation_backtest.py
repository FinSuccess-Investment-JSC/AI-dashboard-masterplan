#!/usr/bin/env python3
"""Valuation Backtest engine (vbt-3.1): hàm thuần numpy/scipy/statsmodels, không sklearn, không số mock.

Quy ước: tại tháng t chỉ dùng thông tin <= t (percentile, robust Z, ngưỡng zone, walk-forward). Chuỗi tháng là phiên cuối tháng;
forward return t -> t+h tính trên chỉ số giá ngành (daily.px) tại phiên cuối tháng; excess = ngành - VN-Index cùng cửa sổ.
Cấu hình đăng ký trước nằm trong CONFIG và được ghi vào output (config); mọi thứ đã thử ghi vào tests.tried.
"""
import math
import warnings

import numpy as np
from scipy import stats as sps

METHODOLOGY = 'vbt-3.1'
H_LIST = [1, 3, 6, 12, 24]
WINDOWS = ['36', '60', '120', 'exp']
WIN_MONTHS = {'36': 36, '60': 60, '120': 120, 'exp': None}
# Percentile PIT nghiêm ngặt (SPEC mục 6): cửa sổ L THÁNG LỊCH trước t (không gồm t), mid-rank, thiếu giá trị -> N/A. '60' phải đủ 60/60; 36 đủ 36/36;
# 120 và exp là độ nhạy cho phép thiếu (tối thiểu khóa ở đây, mẫu số = số giá trị hợp lệ thực).
MIN_OBS_PCT = {'36': 36, '60': 60, '120': 60, 'exp': 36}
COVERAGE_MIN = 0.70    # vbt-3.1 (Q-14): tháng có coverage (tỷ trọng vốn hóa có đủ LNST/VCSH) < 0,70 -> P/E, P/B và chuỗi dẫn xuất = null (không điền, không nội suy)
COVERAGE_GATED = ('pe_agg', 'pb_agg', 'ey', 'pe_pos', 'pe_median', 'pb_median', 'pe_ew', 'pb_ew', 'pe_liq', 'pb_liq', 'pe_ex_top1', 'pb_ex_top1',
                  'pe_norm', 'pe_norm_roe', 'pb_resid', 'pb_just', 'pe_rel', 'pb_rel', 'pe_ref', 'pb_ref')


def apply_coverage_gate(inp, min_cov=COVERAGE_MIN):
    """Trả bản sao nông của inp với chuỗi định giá = None tại tháng coverage < min_cov. Idempotent (đặt inp['_coverage_gate']); không có coverage -> không đổi."""
    if inp.get('_coverage_gate') is not None:
        return inp
    mo = inp['monthly']; cov = mo.get('coverage')
    if cov is None:
        return dict(inp, _coverage_gate={'applied': False, 'min': min_cov, 'reason': 'input không có monthly.coverage'})
    c = np.array([np.nan if v is None else float(v) for v in cov], float)
    bad = np.isfinite(c) & (c < min_cov)
    mo2 = dict(mo); keys = []
    for k in COVERAGE_GATED:
        if mo.get(k) is None:
            continue
        mo2[k] = [None if bad[i] else v for i, v in enumerate(mo[k])]; keys.append(k)
    months = [str(d)[:7] for d, b in zip(mo['dates'], bad) if b]
    info = {'applied': True, 'min': min_cov, 'n_months_nulled': int(bad.sum()), 'months': months[:60], 'first': months[0] if months else None, 'last': months[-1] if months else None,
            'min_coverage': None if not np.isfinite(c).any() else round(float(np.nanmin(c)), 4), 'series': keys,
            'rule': f'coverage (tỷ trọng vốn hóa có đủ LNST và VCSH) < {min_cov:.2f}: P/E, P/B và chuỗi dẫn xuất = null tại tháng đó; percentile PIT 60T đòi đủ 60/60 tháng nên cửa sổ chứa tháng null cũng N/A'}
    return dict(inp, monthly=mo2, _coverage_gate=info)


EDGES = [0, 10, 20, 40, 60, 80, 90, 100]
LOW_CANDS = [5, 10, 15, 20, 25, 30]
HIGH_CANDS = [70, 75, 80, 85, 90, 95]
# Chỉ số chính theo ngành (đăng ký trước 09/12/2026, theo PROFILES trong assets/peer-valuation.js: ngành mà profile đặt
# P/B lên đầu hoặc nêu P/E một kỳ không đại diện thì dùng P/B; còn lại P/E). Ý định: không chọn theo kết quả backtest; nhưng primary_reason của các ngành trong OUTCOME_INFORMED có trích kết quả
# (Spearman, rho, H4...) và hồ sơ đăng ký 10/12/2026 sau output 09/12/2026 nên cờ primary_informed_by_outcomes = true (vbt-3.1, Q-06).
PRIMARY_PB = {'oil', 're', 'textile', 'steel', 'sugar', 'kcn', 'construction', 'ship', 'bank', 'aviation'}
# Lý do chọn P/B (đăng ký trước, theo độ phủ dữ liệu, KHÔNG theo kết quả backtest). Ghi vào config.primary_metric_reason.
PRIMARY_REASON = {'aviation': 'P/E tổng hợp là N/M (LNST tổng <= 0) ở 38/109 tháng nên percentile/thống kê thiếu mẫu; P/B có 109/109 tháng. '
                              'Chọn vì độ phủ dữ liệu, không vì kết quả backtest.'}
# Hồ sơ cấu hình riêng từng ngành (đăng ký 10/12/2026, theo khuyến nghị của agent chuyên gia và quyết định của người dùng; KHÔNG chọn theo kết quả backtest: xem OUTCOME_INFORMED).
# primary: 'pe' | 'pb' | 'pe_norm' | 'pb_resid' (id thật của chuỗi chỉ số chính); primary_reason <= 240 ký tự; descriptive_only: chỉ mô tả, không đạt lớp bằng chứng nào;
# universe_notes: <= 3 câu ngắn về rổ (mã chi phối, nhiều mô hình kinh doanh, thiếu doanh nghiệp không niêm yết). Ngành không khai báo: PRIMARY_PB -> 'pb', còn lại 'pe'.
# OUTCOME_INFORMED: ngành mà primary_reason trích số liệu kết quả kiểm định (Spearman/rho/H4/tín hiệu đảo chiều): lựa chọn chỉ số chính có thể đã nhìn kết quả, họ Holm chưa tính việc chọn giữa pe/pb/pe_norm/pb_resid.
# Hệ quả vbt-3.1: các ngành này bị chặn ở bậc 'descriptive' (không lên exploratory_retro/oos_retro) và config.primary_informed_by_outcomes = true.
SECTOR_PROFILES = {
    'oil': {'primary': 'pb',
            'primary_reason': 'Lợi nhuận dầu khí theo giá Brent và crack spread nên P/E TTM đo pha lợi nhuận (42,8 rồi 7,36); VCSH ổn định hơn nên giữ P/B, đọc kèm pb_resid và pe_norm.',
            'universe_notes': ['Tính trùng mẹ-con: CNG thuộc GAS, PVP thuộc PVT, PLC thuộc PLX đều nằm trong rổ.',
                               'Rổ trộn nhiều mô hình (thượng nguồn, khí, vận tải, lọc dầu BSR, phân phối xăng dầu) với độ nhạy Brent khác nhau, có khi ngược chiều.',
                               'Mã chi phối có tỷ trọng 0,43-0,62 (chuyên gia đoán GAS, chưa xác minh); còn survivorship bias.']},
    'ship': {'primary': 'pb',
             'primary_reason': 'Vận tải biển nặng tài sản: VCSH ổn định hơn LNST (cước, lãi bán tàu, Hormuz). P/E thấp nhất trùng đỉnh ROE (H4: 10/10 tháng). Giữ P/B, xác nhận bằng pb_resid.',
             'universe_notes': ['PVT chi phối: 38,96% hiện tại, tối đa 65,68%, trên 60% ở 23/109 tháng; PVP-PVT bị đếm trùng.',
                                'Rổ trộn 3 mô hình chu kỳ khác nhau: tàu dầu, hàng rời, container (hàng rời và container dưới 3 mã).',
                                'Chỉ 8 mã, chưa dò survivorship; có thể thiếu mã UPCoM vốn hóa lớn (ví dụ MVN, chưa kiểm).']},
    're': {'primary': 'pb',
           'primary_reason': 'BĐS dân cư ghi nhận doanh thu theo bàn giao nên LNST lên xuống theo lịch bàn giao; VCSH ổn định hơn. P/E 4,97 hiện nay đến từ đỉnh lợi nhuận (EPS +271%). Giữ P/B, đọc kèm pe_norm và pb_resid.',
           'universe_notes': ['VHM chi phối: trên 60% vốn hóa ở 37/109 tháng, cuối kỳ 73%; chỉ số thực chất là chỉ số VHM.',
                              'VRE (cho thuê TTTM) và DXS (môi giới) khác mô hình, nằm trong rổ định giá nhưng bị loại khỏi rổ chu kỳ.',
                              'Chưa dò mã hủy niêm yết; có thể thiếu một số mã BĐS (chưa rõ đã loại có chủ ý hay chưa).']},
    'plastic': {'primary': 'pe',
                'primary_reason': 'Giữ P/E theo quy ước hiện tại; chuyên gia khuyến nghị pe_norm vì P/E thô 8,31 rẻ do LNST đỉnh (pe_norm 12,78) và 9/9 tháng P/E thấp trùng đỉnh LNST. Đọc kèm pe_norm.',
                'universe_notes': ['Mã chi phối top1 0,32-0,37 (nhiều khả năng BMP, suy luận); P/B tổng hợp 1,42 lệch xa pb_median 0,81.',
                                   'Rổ trộn ống nhựa, bao bì, phụ gia, công nghệ; DNP đã thành holding đa ngành, nhóm An Phát (AAA, HII) có thể đếm trùng.',
                                   'Rổ nhỏ 9-11 mã, chưa dò survivorship (có thể thiếu DAG, RDP).']},
    'sugar': {'primary': 'pb',
              'primary_reason': 'Lợi nhuận mía đường theo giá bán và giá mía đầu vụ, còn tài sản ổn định nên VCSH là mỏ neo hơn LNST; Spearman P/B với excess 6T -0,36, P/E -0,10 (mô tả). Giữ P/B, đối chiếu pe_norm.',
              'universe_notes': ['Tập trung cao: SBT 0,5043 hiện tại, QNS tối đa 0,6027; 3 mã còn lại (SLS, LSS, KTS) thanh khoản thấp.',
                                 'QNS nằm trong rổ định giá nhưng bị loại khỏi rổ chu kỳ; SBT tích hợp thương mại, niên độ có thể lệch năm dương lịch.',
                                 'Chưa rà survivorship; dữ liệu chỉ từ 2017-12.']},
    'livestock': {'primary': 'pe',
                  'primary_reason': 'Giữ P/E theo quy ước hiện tại; chuyên gia khuyến nghị P/B kèm pe_norm vì giá heo hơi làm LNST âm/vọt (P/E N/M 2019, 225,7 ở 2021-10) và tín hiệu P/E bị đảo chiều.',
                  'universe_notes': ['Rổ chỉ 5 mã (DBC, HAG, MML, BAF, HPA); 2017-12 đến 2019-11 chỉ có 2 mã nên chuỗi đầu không so sánh được.',
                                     'Mô hình khác nhau: HAG (đa ngành, từng tái cơ cấu nợ), MML, DBC, BAF, HPA (chuỗi khép kín).',
                                     'Nhóm thức ăn chăn nuôi không có doanh nghiệp niêm yết lớn (FDI chưa niêm yết); chưa dò survivorship.']},
    'kcn': {'primary': 'pb',
            'primary_reason': 'Doanh thu cho thuê đất ghi nhận theo đợt bàn giao nên LNST TTM dao động mạnh (EPS +55,9% rồi -40%); VCSH ổn định hơn. Giữ P/B, đọc kèm pb_resid và pe_norm; P/B không phản ánh RNAV.',
            'universe_notes': ['BCM và VGC (đa ngành) nằm trong rổ định giá nhưng không có trong rổ chu kỳ KCN thuần; top1 dao động 0,29-0,59.',
                               'D2D có mảng nhà ở, SIP có doanh thu điện nước lớn nên mô hình không đồng nhất.',
                               'Rổ đổi 7 mã (2017-12), 8 mã (2018), 10 mã từ 2019-06; còn survivorship bias.']},
    'port': {'primary': 'pe',
             'primary_reason': 'Giữ P/E theo quy ước hiện tại; chuyên gia khuyến nghị P/B vì LNST cảng có đột biến không lặp lại (lãi thoái vốn) làm P/E nhảy không do giá, còn ROE ổn định 12,5-21%. Đọc kèm pe_norm.',
             'universe_notes': ['Rổ định giá 12 mã khác rổ chu kỳ 7 mã; HAH trùng rổ ship, SCS và SGN là dịch vụ hàng không, TCL và STG là logistics.',
                                'GMD chiếm 0,3856 vốn hóa và đang tăng; GMD, SGP có liên doanh/logistics nên LNST không thuần cảng.',
                                'Thiếu các mã cảng như MVN, CLL, DXP, TOS, PAP (chưa kiểm lại); còn survivorship bias.']},
    'steel': {'primary': 'pb',
              'primary_reason': 'Lợi nhuận thép méo theo chênh lệch giá thép/nguyên liệu: P/E N/M 2023-04..12, Spearman P/E dương (bẫy chu kỳ), P/B đúng chiều. Giữ P/B; vẫn chịu méo cấu trúc do vốn đầu tư lớn.',
              'universe_notes': ['HPG chiếm 88,4% vốn hóa (tối đa 89,2%) ở 109/109 tháng: P/E, P/B ngành gần như là của HPG.',
                                 'Rổ 8 mã gồm 3 mô hình: lò cao tích hợp (HPG, POM, TVN), tôn mạ (HSG, NKG, VGS), thương mại (TLH, SMC).',
                                 'Có thể thiếu mã UPCoM (ví dụ GDA, chưa kiểm); chưa dò survivorship; POM chuyển HOSE sang UPCoM 2024-05-23.']},
    'construction': {'primary': 'pb',
                     'primary_reason': 'Nhà thầu biên mỏng, LNST theo công trình và khoản bất thường (P/E 104,8-118,05 ở 2023-07..09, HBC lỗ). Giữ P/B; Spearman 12T P/B -0,61, P/E -0,25 (n_eff 5, mô tả). Hiển thị kèm pb_resid và pe_norm.',
                     'universe_notes': ['Rổ 17 mã trộn nhà thầu, BOT, xi măng, đá/VLXD, nhựa đường và Viglacera; rổ chu kỳ chỉ 10 mã.',
                                        'Lợi nhuận bị một mã chi phối theo từng quý (VCG 2025Q3, HBC 2022Q4, CII 2022Q1) dù vốn hóa không vượt 0,6.',
                                        'Chưa rà survivorship; có thể thiếu một số nhà thầu hoặc hạ tầng khác.']},
    'aviation': {'primary': 'pb',
                 'primary_reason': PRIMARY_REASON['aviation'],
                 'universe_notes': ['ACV chiếm trên 60% vốn hóa ở 35/109 tháng (tối đa 0,6861, cuối kỳ 0,4061); NCT bị tính trùng do HVN hợp nhất.',
                                    'Rổ trộn hãng bay (HVN, VJC), cảng (ACV), nhà ga hàng hóa và dịch vụ; HVN có VCSH âm 2021-08 đến 2025-09 làm méo P/B.',
                                    'Chỉ 8 mã, chưa dò survivorship; lịch sử từ 2017-12 chỉ có một chu kỳ đầy đủ, bị Covid chi phối.']},
    'textile': {'primary': 'pb',
                'primary_reason': 'May gia công biên mỏng, lợi nhuận theo đơn hàng Mỹ/EU (LNST TTM -65,1% rồi +109,0%): P/E đảo nghĩa (22,09 ở đáy, 5,06 ở đỉnh). Giữ P/B, đọc kèm ROE TTM/pe_norm; P/B chưa là tín hiệu (rho 0,023).',
                'universe_notes': ['VGT hợp nhất HTG nên bị đếm trùng; VGT từng chi phối (tối đa 54,8%), hiện 29,95%.',
                                   'GIL (gia dụng, BĐS KCN) khác mô hình; rổ định giá 9 mã khác rổ chu kỳ 7 mã; sợi (STK, ADS) chỉ 2 mã.',
                                   'Chưa rà survivorship; chuỗi 8-9 mã chỉ từ 2017-12.']},
    'auto': {'primary': 'pe',
             'primary_reason': 'Lợi nhuận rổ gần như là lãi liên doanh của VEA (holding ROE 19-30%), ổn định nên P/E có nghĩa; P/B chủ yếu phản ánh ROE (pb_resid R2 0,132). Giữ P/E, đọc kèm pe_norm; thực chất là P/E của VEA.',
             'universe_notes': ['VEA chiếm 0,87-0,96 vốn hóa từ 2018-07 (hiện 0,897): P/E, P/B ngành gần như là của VEA.',
                                'Rổ 5 mã, 3 mô hình: owner VEA, dealer HAX/SVC/CTF, maker TMT; THACO, Hyundai Thành Công, VinFast không niêm yết.',
                                'Trước 2018-07 rổ chỉ 4 mã; còn survivorship vì rổ lấy theo danh sách hiện tại.']},
    'seafood': {'primary': 'pe',
                'primary_reason': 'Giữ P/E theo quy ước hiện tại; chuyên gia khuyến nghị pe_norm vì LNST dao động 4.715 -> 2.317 -> 5.278 -> 1.362 tỷ và Spearman P/E với excess dương (sai chiều); pe_norm vùng cao đúng chiều.',
                'universe_notes': ['Rổ 7 mã (ANV, ASM, CMX, FMC, IDI, MPC, VHC), top1 khoảng 0,35-0,45 (nhiều khả năng VHC, chưa kiểm).',
                                   'Rổ gộp cá tra (VHC, ANV, IDI) và tôm (FMC, CMX, MPC) lệch pha chu kỳ; ASM là tập đoàn đa ngành.',
                                   'MPC trên UPCoM thanh khoản thấp; chưa rà survivorship.']},
    'rubber': {'primary': 'pe',
               'primary_reason': 'Giữ P/E tổng hợp theo quy ước hiện tại; chuyên gia chưa đưa khuyến nghị riêng về chỉ số chính cho rổ cao su VNDirect (chỉ đánh giá nguồn Wi).',
               'universe_notes': ['Chưa có đánh giá riêng về rổ cao su VNDirect; hạn chế chuyên gia nêu thuộc nguồn Wi (sector 622).',
                                  'Rổ Wi 622 khác rổ dashboard (13 mã); GVR chi phối, không biết thành phần theo ngày nên không kiểm được survivorship.']},
    'fertilizer': {'primary': 'pe',
                   'primary_reason': 'Giữ P/E tổng hợp theo quy ước hiện tại; chuyên gia chưa đưa khuyến nghị riêng về chỉ số chính cho rổ phân bón VNDirect (chỉ đánh giá nguồn Wi).',
                   'universe_notes': ['Chưa có đánh giá riêng về rổ phân bón VNDirect; hạn chế chuyên gia nêu thuộc nguồn Wi (sector 595).',
                                      'Rổ Wi khác rổ dashboard (DPM DCM DHB DDV LAS VAF NFC BFC SFG); vài mã lớn (DPM, DCM) chi phối, không kiểm được survivorship.']},
    'chloralkali': {'primary': 'pe_norm',
                    'primary_reason': 'Chuyên gia đề xuất đổi từ P/E thô sang pe_norm hoặc pb; chốt dùng pe_norm (P/E chuẩn hóa 5 năm, chỉ từ 2018-03).',
                    'universe_notes': ['Rổ dashboard 3 mã (CSV, HVT, DGC): chỉ HVT là xút-clo thuần, DGC chủ yếu phốt pho.',
                                       'Theo nguồn Wi (7 mã), DGC áp đảo vốn hóa nên chuỗi phản ánh chủ yếu DGC; rổ nhỏ, rủi ro mã chi phối.',
                                       'Chưa có thành phần theo ngày nên survivorship chưa rõ.']},
    'telecom': {'primary': 'pe', 'descriptive_only': True,
                'primary_reason': 'Rổ 11 mã, FOX chi phối (80,1%), P/E có nghĩa nhưng P/B lệch do ROE cao (pb_resid -0,007). Percentile P/E 60T phần lớn so với quá khứ LNST gần 0 (2019-2023); chỉ mô tả, chưa chỉ số nào qua kiểm định.',
                'universe_notes': ['FOX chiếm 80,1% vốn hóa nên "ngành" thực chất là FOX; thiếu nhà mạng lớn không niêm yết (Viettel, VNPT, MobiFone).',
                                   'Mô hình khác nhau: FOX cáp quang, CTR hạ tầng, VGI nhà mạng nước ngoài, nhóm dịch vụ và thiết bị.',
                                   'Mã vào rổ muộn (MFS 2019-04, VGI 2018-09, ICT 2020-01); chưa dò survivorship.']},
    'beer': {'primary': 'pe_norm',
             'primary_reason': 'Bia tài sản nhẹ, ROE cao nên P/E hợp hơn P/B (P/B giảm 8,7 -> 2,29 do ROE giảm). Lợi nhuận bị chính sách bóp (NĐ 100, Covid, tiêu dùng yếu): dùng pe_norm làm chính, P/E thô đối chiếu.',
             'universe_notes': ['SAB chiếm 79,6-89,2% vốn hóa (hiện 84,9%): P/E ngành gần như là P/E SAB.',
                                '12 mã gộp 3 mô hình: nhãn hiệu (SAB, BHN), nhà máy bia và thương mại (HAT); Heineken VN, Carlsberg VN không niêm yết.',
                                'Nhà máy nhỏ thanh khoản thấp (nhiều mã UPCOM); chưa rà survivorship, dữ liệu chỉ từ 2017-12.']},
    'retail': {'primary': 'pe_norm',
               'primary_reason': 'Bán lẻ tài sản nhẹ nên P/E hợp hơn P/B, nhưng P/E thô méo (72,35 khi ROE 5,2% so pe_norm 29,79; hiện 10,42 so 19,69). Dùng pe_norm (chỉ từ 2018-03, 5 năm danh nghĩa, không phải CAPE).',
               'universe_notes': ['Rổ chỉ 7 mã (DGW, FRT, KDC, MSN, MWG, PET, PNJ); top1 từ 54,8% (2017-12) xuống 38,4% hiện nay (nhiều khả năng MWG, suy luận).',
                                  'Rổ trộn bán lẻ hiện đại, phân phối, trang sức và FMCG; MSN, KDC biên và đòn bẩy khác bán lẻ thuần, rổ chu kỳ chỉ 5 mã.',
                                  'FRT vào rổ 2018-04-26 nên chuỗi sớm lệch cơ cấu; chưa rà survivorship.']},
    'agri': {'primary': 'pb_resid',
             'primary_reason': 'Giá nông sản, nợ và đất làm LNST bất ổn: P/E thô nhảy 11,2 -> 29,7 -> 38,1 -> 12,6 vì mẫu số; Spearman P/E với excess 6T chỉ 0,185 (p_eff 0,64). Dùng pb_resid (R2 thấp, chỉ đối chiếu), kèm pe_norm.',
             'universe_notes': ['GVR chi phối: 0,4799 hiện tại, tối đa 0,598 (chưa chạm ngưỡng cờ 0,6).',
                                'Rổ 20 mã trộn cao su, đường, chăn nuôi, gạo/quả/giống nên P/E trộn nhiều chu kỳ; rổ chu kỳ chỉ 9 mã.',
                                'Mới dò survivorship LTG (hủy 2026-08-25); percentile 60T chỉ 74 tháng, 3 mã lỗ trên 20.']},
    'pharma': {'primary': 'pe_norm',
               'primary_reason': 'Dược tài sản nhẹ, ROE cao, dòng lợi nhuận ổn định nên P/E đúng, nhưng P/E thô nhiễu theo lịch thầu và mã lỗ (14,36 so pe_norm 19,88). P/B không phải chính vì pb_resid R2 0,0115. Dùng pe_norm.',
               'universe_notes': ['Rổ 8 mã: FRT (bán lẻ Long Châu) và TNH (bệnh viện) khác mô hình với 6 mã sản xuất; rổ chu kỳ chỉ phủ 6 mã sản xuất.',
                                  'Có thể thiếu mã dược/y tế niêm yết khác (không kiểm được từ file).',
                                  'Chưa dò survivorship; percentile 60T từ 2020-11, chỉ 73 tháng.']},
    'dairy': {'primary': 'pe',
              'primary_reason': 'Sữa tài sản nhẹ, ROE cao nên P/B chủ yếu phản ánh ROE (11,1 -> 2,96); giữ P/E, hiển thị song song pe_norm vì LNST TTM +34,5% làm P/E 10,39 thấp giả (pe_norm 12,30).',
              'universe_notes': ['VNM chiếm trên 60% vốn hóa ở 109/109 tháng (hiện 75,45%, tối đa 96,19%): P/E, P/B ngành gần như là của VNM.',
                                 'Rổ 5 mã đa mô hình; QNS có trong rổ định giá nhưng không có trong rổ chu kỳ; n_const chỉ 3-5 mã (3 mã giai đoạn 2017-2019).',
                                 'Chưa dò survivorship; percentile 60T chỉ 74 tháng, 4 sự kiện T1 không chồng lấn.']},
    # Điện (vòng 3 kiểm toán, F-02): chỉ ghi chú rổ, không đổi chỉ số chính (vẫn mặc định 'pe').
    'power': {'primary': 'pe',
              'primary_reason': 'Giữ P/E mặc định, chưa đăng ký chỉ số riêng cho Điện. LNST TTM đang ở pha cao nên P/E thấp chưa chắc là rẻ: đọc kèm P/E chuẩn hóa và P/B.',
              'universe_notes': ['Rổ định giá tính trùng mẹ-con (POW và NT2, PGV và BTP, REE và VSH) và có GEX, TV2 không thuần phát điện; rổ chu kỳ chỉ gồm mã phát điện và bỏ công ty con khi có mẹ, nên hai tab dùng hai rổ khác nhau.',
                                 'POW là mã lớn nhất của rổ; REE và GEX là doanh nghiệp đa ngành nên P/E ngành không thuần điện.',
                                 'LNST ngành đang ở pha cao: đọc P/E kèm P/E chuẩn hóa, không coi P/E thấp là rẻ.']},
}
PRIMARY_IDS = ('pe', 'pb', 'pe_norm', 'pb_resid')
EXTRA_METRICS = ('pe_norm', 'pb_resid', 'pe_ex_top1', 'pb_ex_top1')   # chuỗi thêm lấy từ input monthly (nếu có)
TOP1_NOW = 0.40; TOP1_LONG = 0.50; TOP1_LONG_MONTHS = 12            # điều kiện tạo pe_ex_top1/pb_ex_top1


OUTCOME_INFORMED = frozenset({'ship', 'sugar', 'livestock', 'steel', 'construction', 'textile', 'seafood', 'agri', 'plastic'})


def sector_profile(key):
    """Hồ sơ ngành đã chuẩn hóa; ngành không khai báo giữ hành vi cũ (PRIMARY_PB -> 'pb', còn lại 'pe')."""
    p = SECTOR_PROFILES.get(key) or {}
    prim = p.get('primary') or ('pb' if key in PRIMARY_PB else 'pe')
    return {'primary': prim, 'primary_reason': p.get('primary_reason') or PRIMARY_REASON.get(key),
            'descriptive_only': bool(p.get('descriptive_only')), 'universe_notes': list(p.get('universe_notes') or []), 'declared': bool(p),
            'informed_by_outcomes': key in OUTCOME_INFORMED}


def top1_gate(share, ticker, mdates):
    """Quyết định có tạo chuỗi bỏ mã lớn nhất hay không từ tỷ trọng mã lớn nhất theo tháng (input) và ghi chú tập trung.
    Điều kiện: >= 40% ở tháng cuối có dữ liệu, hoặc >= 50% ở hơn 12 tháng bất kỳ. Trả dict {include, now, months_ge50, by_month, ticker_now}."""
    s = np.asarray([np.nan if v is None else v for v in (share if share is not None else [])], float)
    if not len(s) or not np.isfinite(s).any():
        return {'include': False, 'now': None, 'months_ge50': 0, 'by_month': None, 'ticker_now': None}
    last = int(np.where(np.isfinite(s))[0][-1]); now = float(s[last]); ge = int((s >= TOP1_LONG).sum())
    tk = list(ticker) if ticker is not None else None
    by = [[str(mdates[i])[:7], tk[i], round(float(s[i]), 3)] for i in range(len(s)) if tk is not None and tk[i] is not None and np.isfinite(s[i])] if tk else None
    return {'include': bool(now >= TOP1_NOW or ge > TOP1_LONG_MONTHS), 'now': now, 'months_ge50': ge, 'by_month': by,
            'ticker_now': (tk[last] if tk is not None else None)}
PE_NM_MAX = 200   # P/E chuẩn hóa > 200 coi là N/M (mẫu số < 0,5% vốn hóa); khớp valuation_factors.PE_NM_MAX
CONFIG = {
    'primary_horizon': 6, 'primary_window': 60, 'edges': EDGES, 'horizons': H_LIST, 'windows': WINDOWS,
    'low_candidates': LOW_CANDS, 'high_candidates': HIGH_CANDS, 'bootstrap': {'method': 'stationary (Politis-Romano 1994)', 'B': 5000,
        'block': 'bằng 2 x horizon tháng (vbt-3.1; trước đó = horizon); độ nhạy x0,5, x1, x2, x4 horizon', 'ci': 0.95, 'resample': 'chỉ số tháng đồng thời (valuation, ngành, VN-Index)'},
    'min_obs': 30, 'min_episodes': 10,
    'favorable': {'win_rel_min': 0.65, 'lift_rel_min': 0.10, 'median_ret_gt0': True, 'median_ex_gt0': True, 'holm_p_lt': 0.05, 'half_consistent_same_sign': True,
                  'note': 'Tiêu chí nghiên cứu, không phải khuyến nghị. half_consistent = cùng dấu ở hai nửa mẫu (TRONG mẫu, không phải OOS) và không còn là điều kiện gán validated (vbt-3.1). Vùng cao đối xứng: win_rel <= 35%, lift_rel <= -10đ.p., median excess < 0.'},
    'primary_outcome': 'relative win (excess > 0) và median excess',
    'episode': 'đợt trạng thái: lần đầu vào vùng; tái kích hoạt sau khi rời vùng >= 1 tháng',
    'multiple_testing': 'Holm = phương pháp chính cho họ xác nhận đã ghi trước (chỉ số chính x cửa sổ 60 x mọi horizon x mọi bucket); BH/BY chỉ cho bảng thăm dò; Reality Check chỉ cho tìm quy tắc thắng; hàng khác: Bonferroni theo kích thước họ',
    'oos': {'train_min': 60, 'test': 12, 'refit': 'Q', 'purge': 'h tháng'},
    'strategy': {'rule': 'nắm chỉ số ngành khi percentile (60T) của chỉ số chính <= ngưỡng thấp chọn trong train, ngược lại tiền mặt 0%',
                 'threshold_selection': 'max lift_rel trong train, n >= 15 (cố định, không dùng test)', 'cost': 'mua 0,15%, bán 0,15% + thuế 0,1%',
                 'execution': 'quyết định cuối tháng, khớp phiên kế tiếp, hưởng lợi nhuận từ phiên sau đó'},
    'logistic': {'features': 'percentile 60T của P/E và P/B', 'l2_lambda': 1.0, 'target': 'excess 6M > 0'},
    'cost': {'buy': 0.0015, 'sell': 0.0015, 'sell_tax': 0.001},
}
_EP = np.finfo(float).eps


# ---------------------------------------------------------------- horizon đủ kỳ + giai đoạn loại trừ
def _add_months(d, h):
    import calendar
    import datetime as _dt
    d = _dt.date.fromisoformat(str(d)[:10]); m = d.month - 1 + h; y = d.year + m // 12; m = m % 12 + 1
    r = _dt.date(y, m, min(d.day, calendar.monthrange(y, m)[1]))
    while r.weekday() >= 5:      # ngày đích rơi cuối tuần: lùi về thứ Sáu gần nhất (không có phiên cuối tuần)
        r -= _dt.timedelta(days=1)
    return r


def horizon_ok(mdates, h, excluded=None, last_session=None):
    """Bool theo tháng t: forward h tháng chỉ ĐỦ KỲ khi t+h < T và phiên đích mdates[t+h] >= ngày vào + h tháng (lịch); ngày cuối dữ liệu
    không phải cuối tháng (vd 08/12) KHÔNG đủ kỳ cho vào cuối tháng 6. excluded: tập 'YYYY-MM' bị loại khỏi backtest;
    cửa sổ [t, t+h] giao tập này thì không hợp lệ (loại khỏi mẫu)."""
    T = len(mdates); ok = np.zeros(T, bool); ex = set(excluded or ())
    ms = [str(d)[:7] for d in mdates]
    for t in range(T - h):
        if str(mdates[t + h])[:10] < _add_months(mdates[t], h).isoformat():
            continue
        if ex and any(m in ex for m in ms[t:t + h + 1]):
            continue
        ok[t] = True
    return ok


def excl_windows(mdates, h, excluded):
    """Bool: cửa sổ [t, t+h] giao giai đoạn loại (để phân biệt 'excluded' với 'pending')."""
    ex = set(excluded or ()); ms = [str(d)[:7] for d in mdates]
    return np.array([bool(ex) and any(m in ex for m in ms[t:t + h + 1]) for t in range(len(ms))], bool)


def cycle_exclusions(key):
    """(tập 'YYYY-MM' kỳ stress đã gắn cờ trong chu kỳ ghép với ngành, ghi chú). Cờ = excl_bt/stress của dòng, hoặc nhãn 'loại khỏi backtest'.
    Từ vbt-3.0 cờ CHỈ dùng cho độ nhạy sensitivity.no_covid và hiển thị, không loại khỏi kết quả chính."""
    try:
        import valuation_cycle_join as vcj  # noqa: PLC0415
        ck, view, _ = vcj.resolve_cycle(key)
        cyc, path = vcj.load_cycle(ck)
        if cyc is None:
            return set(), None
        rows = ((cyc.get('views') or {}).get(view) or {}).get('op', {}).get('rows') or []
        ex = {r['p'] for r in rows if r.get('excl_bt') or r.get('stress') or 'loại khỏi backtest' in str(r.get('flag') or '')}
        return ex, (f'{path.name}: {len(ex)} kỳ {min(ex)}..{max(ex)} (cờ stress của chu kỳ)' if ex else None)
    except Exception:  # noqa: BLE001
        return set(), None


def window_obs(x, window):
    """Số quan sát hữu hạn trong cửa sổ <= t (cùng quy tắc rolling_stats)."""
    x = np.asarray(x, float); out = np.zeros(len(x), int)
    for t in range(len(x)):
        lo = 0 if window is None else max(0, t - window + 1)
        out[t] = int(np.isfinite(x[lo:t + 1]).sum())
    return out


# ---------------------------------------------------------------- tiện ích
def to_arr(x):
    return np.array([np.nan if v is None else float(v) for v in x], float)


def holm(p):
    p = np.asarray(p, float); m = len(p); o = np.argsort(p); adj = np.empty(m)
    run = 0.0
    for r, i in enumerate(o):
        run = max(run, (m - r) * p[i]); adj[i] = min(1.0, run)
    return adj


def bh(p):
    p = np.asarray(p, float); m = len(p); o = np.argsort(p)[::-1]; adj = np.empty(m)
    run = 1.0
    for r, i in enumerate(o):
        k = m - r; run = min(run, p[i] * m / k); adj[i] = min(1.0, run)
    return adj


def rolling_stats(x, window, min_obs, qs=(10, 20, 40, 60, 80, 90)):
    """Percentile (0-100, mid-rank) + trung vị/quantile của x[t] trong cửa sổ <= t. window=None: expanding."""
    x = np.asarray(x, float); T = len(x)
    pct = np.full(T, np.nan); med = np.full(T, np.nan); q = {k: np.full(T, np.nan) for k in qs}
    for t in range(T):
        if not np.isfinite(x[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = x[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) < min_obs:
            continue
        pct[t] = 100.0 * ((w < x[t]).sum() + 0.5 * (w == x[t]).sum()) / len(w)
        med[t] = np.median(w)
        for k, v in zip(qs, np.percentile(w, qs)):
            q[k][t] = v
    return {'pct': pct, 'med': med, 'q': q}


def rolling_percentile(x, window, min_obs=24):
    return rolling_stats(x, window, min_obs)['pct']


def month_index(mdates):
    """Số tháng lịch (năm*12 + tháng-1) của từng mốc, dùng để đo cửa sổ bằng tháng lịch chứ không bằng số dòng."""
    return np.array([int(str(d)[:4]) * 12 + int(str(d)[5:7]) - 1 for d in mdates], dtype=int)


def pit_stats(x, mdates, L, min_valid, qs=(10, 20, 40, 60, 80, 90)):
    """Percentile PIT nghiêm ngặt (SPEC mục 6): q = 100/n * sum[1(V_{t-j} < V_t) + 0.5*1(V_{t-j} = V_t)] trên các giá trị HỢP LỆ trong L tháng lịch
    TRƯỚC t (không gồm t). Cần V_t hợp lệ và >= min_valid giá trị hợp lệ trong cửa sổ, ngược lại N/A (nan); N/M không bao giờ coi là 0.
    L=60 và min_valid=60: đủ 60/60 tháng (mẫu số = 60). L=None: mọi tháng trước t (expanding). Mẫu số n thực trả ở 'n'. Trả {'pct','med','q','n'}."""
    x = np.asarray(x, float); T = len(x); mk = month_index(mdates)
    pct = np.full(T, np.nan); med = np.full(T, np.nan); n = np.zeros(T, int); q = {k: np.full(T, np.nan) for k in qs}
    for t in range(T):
        if not np.isfinite(x[t]):
            continue
        hi = int(np.searchsorted(mk, mk[t], side='left'))
        lo = 0 if L is None else int(np.searchsorted(mk, mk[t] - L, side='left'))
        w = x[lo:hi]; w = w[np.isfinite(w)]
        n[t] = len(w)
        if len(w) < max(1, min_valid):
            continue
        pct[t] = 100.0 * ((w < x[t]).sum() + 0.5 * (w == x[t]).sum()) / len(w)
        med[t] = np.median(w)
        for k, v in zip(qs, np.percentile(w, qs)):
            q[k][t] = v
    return {'pct': pct, 'med': med, 'q': q, 'n': n}


def _log_or_level(x):
    """log(x) khi mọi giá trị hữu hạn > 0 (P/E, P/B: hành vi cũ); chuỗi có giá trị <= 0 (pb_resid = log P/B - hồi quy ROE) dùng mức gốc."""
    x = np.asarray(x, float); f = np.isfinite(x)
    if f.any() and x[f].min() <= 0:
        return np.where(f, x, np.nan)
    return np.where(x > 0, np.log(np.where(x > 0, x, 1.0)), np.nan)


def robust_z(x, window, min_obs=24):
    """Robust Z (median/MAD*1.4826) trên log(x) (mức gốc nếu chuỗi có giá trị <= 0), cửa sổ <= t."""
    x = np.asarray(x, float); lx = _log_or_level(x); T = len(x); z = np.full(T, np.nan)
    for t in range(T):
        if not np.isfinite(lx[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = lx[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) < min_obs:
            continue
        m = np.median(w); mad = 1.4826 * np.median(np.abs(w - m))
        if mad > 1e-12:
            z[t] = (lx[t] - m) / mad
    return z


def zscore(x, window, min_obs=24):
    x = np.asarray(x, float); lx = _log_or_level(x); T = len(x); z = np.full(T, np.nan)
    for t in range(T):
        if not np.isfinite(lx[t]):
            continue
        lo = 0 if window is None else max(0, t - window + 1)
        w = lx[lo:t + 1]; w = w[np.isfinite(w)]
        if len(w) >= min_obs and w.std() > 1e-12:
            z[t] = (lx[t] - w.mean()) / w.std()
    return z


def bucket_index(pct, edges=EDGES):
    pct = np.asarray(pct, float); out = np.digitize(np.where(np.isfinite(pct), pct, 0), edges[1:-1]).astype(int)
    out[~np.isfinite(pct)] = -1
    return out


def forward_returns(px, h):
    px = np.asarray(px, float); T = len(px); r = np.full(T, np.nan)
    if T > h:
        r[:T - h] = px[h:] / px[:T - h] - 1
    return r


def forward_excess(px, bench, h):
    return forward_returns(px, h) - forward_returns(bench, h)


def path_metrics(px, didx, h):
    """Theo từng tháng t: entry drawdown (đáy so với giá vào) và MDD peak-to-trough trong (t, t+h], dùng giá ngày."""
    px = np.asarray(px, float); T = len(didx); entry = np.full(T, np.nan); mdd = np.full(T, np.nan)
    for t in range(T - h):
        d0, d1 = didx[t], didx[t + h]
        if d0 < 0 or d1 < 0 or not np.isfinite(px[d0]):
            continue
        seg = px[d0:d1 + 1]; seg = seg[np.isfinite(seg)]
        entry[t] = seg.min() / seg[0] - 1
        mdd[t] = (seg / np.maximum.accumulate(seg) - 1).min()
    return entry, mdd


DOWN_D = (10, 15, 20)


def net_outcomes(px, vni, didx, h, cost=None):
    """Kết quả NAV net theo từng tháng vào t (SPEC mục 5), giá ĐÓNG CỬA hằng ngày (chỉ số giá, không gồm cổ tức).
    W(0)=1; mua trừ phí mua; phí bán + thuế bán chỉ trừ tại h. rnet = W(h)/W(0)-1; MAE = min_{0<=u<=h}(W(u)/W(0)-1) (u<h chưa trừ phí bán);
    rnet_b = cùng quy tắc chi phí cho VN-Index; ex = rnet - rnet_b (hiệu lợi suất, điểm %). Đường chưa đủ h tháng = nan (chưa hoàn tất, không gán 0).
    Trả (rnet, ex, mae) mỗi mảng độ dài T."""
    cost = cost or CONFIG['cost']; buy = cost['buy']; sell = cost['sell'] + cost['sell_tax']
    px = np.asarray(px, float); vni = np.asarray(vni, float); T = len(didx)
    rn = np.full(T, np.nan); ex = np.full(T, np.nan); mae = np.full(T, np.nan)
    for t in range(T - h):
        d0, d1 = didx[t], didx[t + h]
        if d0 < 0 or d1 < 0 or not (np.isfinite(px[d0]) and np.isfinite(px[d1])) or px[d0] <= 0:
            continue
        seg = px[d0:d1 + 1]; seg = seg[np.isfinite(seg)]; nav = (1 - buy) * seg / px[d0]
        rn[t] = nav[-1] * (1 - sell) - 1
        mae[t] = min(nav[:-1].min(), nav[-1] * (1 - sell)) - 1
        if np.isfinite(vni[d0]) and np.isfinite(vni[d1]) and vni[d0] > 0:
            ex[t] = rn[t] - ((1 - buy) * vni[d1] / vni[d0] * (1 - sell) - 1)
    return rn, ex, mae


def net_stats(rn, xn, mae):
    """Thống kê net trên các mảng (đã chọn quan sát): p_abs, p_rel, p_down10/15/20, mean_win/mean_loss, mae_median, mean/median excess net."""
    rn = rn[np.isfinite(rn)]; xn = xn[np.isfinite(xn)]; ma = mae[np.isfinite(mae)]; o = {}
    if len(rn):
        o['p_abs'] = (rn > 0).mean()
        if (rn > 0).any():
            o['mean_win'] = rn[rn > 0].mean()
        if (rn < 0).any():
            o['mean_loss'] = rn[rn < 0].mean()
    if len(xn):
        o['p_rel'] = (xn > 0).mean(); o['mean_ex_net'] = xn.mean(); o['med_ex_net'] = np.median(xn)
    if len(ma):
        for d in DOWN_D:
            o[f'p_down{d}'] = (ma < -d / 100).mean()
        o['mae_median'] = np.median(ma)
    return o


def hit_times(px, dates, didx, thresholds, maxh=24):
    """Số ngày từ giá vào tới lần đầu giảm >= x% (nan nếu chưa chạm trong cửa sổ <= maxh tháng hoặc hết dữ liệu); cens[h] riêng."""
    px = np.asarray(px, float); T = len(didx); n = len(px)
    out = {x: np.full(T, np.nan) for x in thresholds}
    for t in range(T):
        d0 = didx[t]
        if d0 < 0 or not np.isfinite(px[d0]):
            continue
        d1 = didx[t + maxh] if t + maxh < T else n - 1
        seg = px[d0:d1 + 1]; ok = np.isfinite(seg); pos = np.where(ok)[0]
        dd = seg[ok] / seg[0] - 1
        for x in thresholds:
            hit = np.where(dd <= -x / 100.0)[0]
            if len(hit):
                out[x][t] = float((dates[d0 + pos[hit[0]]] - dates[d0]) / np.timedelta64(1, 'D'))
    return out


def km_curve(time, event):
    """Kaplan-Meier: trả (thời điểm sự kiện, S)."""
    time = np.asarray(time, float); event = np.asarray(event, bool)
    if len(time) == 0:
        return np.array([]), np.array([])
    ts = np.unique(time[event]); S = 1.0; out = []
    for u in ts:
        at_risk = (time >= u).sum(); d = ((time == u) & event).sum()
        S *= 1 - d / at_risk; out.append(S)
    return ts, np.array(out)


def km_median(time, event):
    ts, S = km_curve(time, event)
    k = np.where(S <= 0.5)[0]
    return float(ts[k[0]]) if len(k) else None


def episode_starts(mask):
    """True tại t khi vào vùng (mask[t] và không mask[t-1]) = lần đầu hoặc tái kích hoạt sau >= 1 tháng ngoài vùng."""
    m = np.asarray(mask, bool); prev = np.concatenate([[False], m[:-1]])
    return m & ~prev


BLOCK_MULT = 2       # vbt-3.1 (Q-04): khối bootstrap chính = 2 x horizon tháng (quan sát forward return chồng lấn h tháng; khối = h bác bỏ H0 quá 5% trong mô phỏng)


def main_block(h):
    """Độ dài khối trung bình (tháng) của bootstrap dừng cho horizon h: max(2, BLOCK_MULT x h)."""
    return max(2, int(round(BLOCK_MULT * h)))


def stationary_bootstrap_idx(N, B, L, rng):
    p = 1.0 / max(1.0, L)
    idx = np.empty((B, N), dtype=np.int64); idx[:, 0] = rng.integers(0, N, B)
    new = rng.random((B, N)) < p; st = rng.integers(0, N, (B, N))
    for i in range(1, N):
        idx[:, i] = np.where(new[:, i], st[:, i], (idx[:, i - 1] + 1) % N)
    return idx


def _masked_median(vals, mask):
    """Median theo hàng của vals[mask]; hàng rỗng -> nan."""
    v = np.where(mask, vals, np.inf); v.sort(axis=1); cnt = mask.sum(1)
    lo = np.clip((cnt - 1) // 2, 0, v.shape[1] - 1)[:, None]; hi = np.clip(cnt // 2, 0, v.shape[1] - 1)[:, None]
    m = 0.5 * (np.take_along_axis(v, lo, 1) + np.take_along_axis(v, hi, 1))[:, 0]
    m[cnt == 0] = np.nan
    return m


def _ci(a, lvl=0.95):
    a = a[np.isfinite(a)]
    if len(a) < 20:
        return None
    return [float(np.percentile(a, 100 * (1 - lvl) / 2)), float(np.percentile(a, 100 * (1 + lvl) / 2))]


def _pboot(a):
    a = a[np.isfinite(a)]
    if len(a) < 20:
        return None
    lo = (1 + (a <= 0).sum()) / (len(a) + 1); hi = (1 + (a >= 0).sum()) / (len(a) + 1)
    return float(min(1.0, 2 * min(lo, hi)))


def reliability(row, side, min_n=30, min_ep=10, cfg=CONFIG['favorable']):
    """insufficient | indicative | not_supported (vbt-3.1: KHÔNG gán 'validated' từ thống kê trong mẫu; chỉ kiểm OOS thật mới nâng bậc, xem evidence/ladder).
    side: 'low' | 'high' | 'mid'. half_consistent (dấu lift_rel giống nhau ở hai nửa mẫu, bucket chọn trên toàn mẫu) chỉ là mô tả nhất quán trong mẫu, không phải OOS."""
    if row.get('n', 0) < min_n or row.get('ep', 0) < min_ep or row.get('lift_rel') is None:
        return 'insufficient'
    lr = row['lift_rel']; ex = row.get('med_ex'); med = row.get('med'); wr = row.get('win_rel')
    p = row.get('p')
    d = 1 if side == 'low' else -1 if side == 'high' else (1 if lr > 0 else -1)
    if d * lr > 0 and ex is not None and d * ex > 0 and p is not None and p < 0.05:
        return 'indicative'
    return 'not_supported'


def _side(lo, hi):
    return 'low' if hi <= 40 else 'high' if lo >= 60 else 'mid'


# ---------------------------------------------------------------- thống kê bucket
def bucket_stats(pct, ret, ex, h, B, rng, edges=EDGES, block=None, min_n=30, min_ep=10, boot=True, net=None):
    """Trả (rows, info). rows theo bucket; có CI bootstrap đồng thời (cùng chỉ số tháng) cho lift/median/win."""
    pct = np.asarray(pct, float); valid = np.isfinite(pct) & np.isfinite(ret) & np.isfinite(ex)
    ot = np.where(valid)[0]; N = len(ot); nb = len(edges) - 1
    bk_all = bucket_index(pct, edges)
    rows = []
    if N == 0:
        return [dict(b=f'P{edges[k]}-{edges[k+1]}', lo=edges[k], hi=edges[k + 1], n=0, ep=0, rel='insufficient') for k in range(nb)], {'N': 0}
    R = ret[ot]; X = ex[ot]; bk = bk_all[ot]; W = R > 0; WR = X > 0
    NR, NX, NM = (None, None, None) if net is None else (net[0][ot], net[1][ot], net[2][ot])   # net NAV: rnet, excess net, MAE (cùng chỉ số quan sát)
    base, base_rel = W.mean(), WR.mean()
    half = N // 2
    if boot and N >= 8:
        idx = stationary_bootstrap_idx(N, B, block or main_block(h), rng)
        Rb, Xb, Bb = R[idx], X[idx], bk[idx]; bW = Rb > 0; bWR = Xb > 0
        base_b, base_rel_b = bW.mean(1), bWR.mean(1)
    for k in range(nb):
        m = bk == k; n = int(m.sum())
        row = dict(b=f'P{edges[k]}-{edges[k+1]}', lo=edges[k], hi=edges[k + 1], n=n)
        mem = np.zeros(len(pct), bool); mem[ot[m]] = True
        row['ep'] = int(episode_starts(mem).sum())
        if n == 0:
            row['rel'] = 'insufficient'; rows.append(row); continue
        r = R[m]; x = X[m]
        win, win_rel = W[m].mean(), WR[m].mean()
        gains, losses = r[r > 0], r[r < 0]
        k10 = max(1, int(math.ceil(0.1 * n)))
        row.update(mean=r.mean(), med=np.median(r), p10=np.percentile(r, 10), p25=np.percentile(r, 25), p75=np.percentile(r, 75),
                   p90=np.percentile(r, 90), sd=r.std(ddof=1) if n > 1 else None, win=win, win_rel=win_rel, base=base, base_rel=base_rel,
                   lift=win - base, lift_rel=win_rel - base_rel, med_ex=np.median(x),
                   payoff=(gains.mean() / abs(losses.mean())) if len(gains) and len(losses) else None,
                   es10=np.sort(r)[:k10].mean(), pgt={str(c): float((r > c / 100).mean()) for c in (5, 10, 20, 30)})
        if NR is not None:
            row.update(net_stats(NR[m], NX[m], NM[m]))
        # Nhất quán hai nửa mẫu (TRONG mẫu, không phải OOS): lift_rel cùng dấu ở cả hai nửa (mỗi nửa >= 5 quan sát trong bucket)
        hs = []
        for sl in (slice(0, half), slice(half, N)):
            mm = m[sl]
            hs.append((WR[sl][mm].mean() - WR[sl].mean()) if mm.sum() >= 5 else None)
        if None not in hs:
            row['half_consistent'] = int(np.sign(hs[0]) == np.sign(hs[1]) and hs[0] != 0)
        if boot and N >= 8 and n >= 5:
            M = Bb == k; cnt = M.sum(1)
            with np.errstate(invalid='ignore', divide='ignore'):
                winb = (bW & M).sum(1) / cnt; relb = (bWR & M).sum(1) / cnt
            row['win_ci'] = _ci(winb); row['rel_ci'] = _ci(relb)
            lb = winb - base_b; lrb = relb - base_rel_b
            row['lift_ci'] = _ci(lb); row['lift_rel_ci'] = _ci(lrb)
            row['med_ci'] = _ci(_masked_median(Rb, M)); row['med_ex_ci'] = _ci(_masked_median(Xb, M))
            row['p'] = _pboot(lrb)
        rows.append(row)
    return rows, {'N': N, 'base': base, 'base_rel': base_rel}


# ---------------------------------------------------------------- correction / drawdown
def correction_rows(pct, ret, entry, mdd, hit, cens, val, valmed, h, edges=EDGES, thr_entry=(5, 10, 15, 20, 30), thr_hit=(10, 15, 20), mae=None):
    pct = np.asarray(pct, float); T = len(pct); bk = bucket_index(pct, edges)
    complete = np.isfinite(pct) & np.isfinite(entry) & np.isfinite(mdd) & np.isfinite(ret)
    allv = np.isfinite(pct) & np.isfinite(cens)

    def pack(sel, selkm, k):
        n = int(sel.sum()); o = {'n': n}
        if n == 0:
            return o
        o['neg'] = float((ret[sel] < 0).mean())
        o['entry'] = {str(x): float((entry[sel] <= -x / 100).mean()) for x in thr_entry}
        o['ptt'] = {str(x): float((mdd[sel] <= -x / 100).mean()) for x in thr_entry}
        o['mdd_med'] = float(np.median(mdd[sel]))       # MDD (đỉnh-đáy trong kỳ) khác MAE (đáy so với NAV vào, net chi phí mua)
        if mae is not None and np.isfinite(mae[sel]).any():
            ma = mae[sel][np.isfinite(mae[sel])]; o['mae_median'] = float(np.median(ma))
            for d_ in DOWN_D:
                o[f'p_down{d_}'] = float((ma < -d_ / 100).mean())
        th = {}
        for x in thr_hit:
            tm = np.where(np.isfinite(hit[x]), np.minimum(hit[x], cens), cens)
            ev = np.isfinite(hit[x]) & (hit[x] <= cens)
            med = km_median(tm[selkm] / 30.4375, ev[selkm]) if selkm.sum() else None
            th[str(x)] = med
        o['t_hit_med'] = th
        if k is not None:
            side = _side(edges[k], edges[k + 1])
            if side in ('low', 'high'):
                ok = []
                for t in np.where(sel)[0]:
                    fut = val[t + 1:t + h + 1]; f = fut[np.isfinite(fut)]
                    if np.isfinite(valmed[t]) and len(f):
                        ok.append((f.max() >= valmed[t]) if side == 'low' else (f.min() <= valmed[t]))
                if ok:
                    o['back_to_median'] = float(np.mean(ok))
        return o

    base = pack(complete, allv, None)
    rows = []
    for k in range(len(edges) - 1):
        r = pack(complete & (bk == k), allv & (bk == k), k)
        r['b'] = f'P{edges[k]}-{edges[k+1]}'; r['base'] = base
        rows.append(r)
    return rows


# ---------------------------------------------------------------- kiểm định thống kê
def ar1_halflife(x):
    x = np.asarray(x, float); x = x[np.isfinite(x)]
    if len(x) < 24:
        return None
    y, z = x[1:], x[:-1]; A = np.column_stack([np.ones(len(z)), z]); b = np.linalg.lstsq(A, y, rcond=None)[0]
    phi = float(b[1]); hl = float(np.log(0.5) / np.log(phi)) if 0 < phi < 1 else None
    return {'phi': phi, 'half_life': hl, 'n': int(len(x))}


def stationarity_tests(x, log=True):
    """ADF và KPSS trên log(x) (chỉ phần dương); log=False (chuỗi có giá trị <= 0, vd pb_resid): trên mức gốc, bỏ NaN."""
    from statsmodels.tsa.stattools import adfuller, kpss
    xa = np.asarray(x, float)
    lx = np.log(xa[xa > 0]) if log else xa[np.isfinite(xa)]; out = {}
    if len(lx) < 30:
        return {'adf': None, 'kpss': None}
    try:
        a = adfuller(lx, autolag='AIC'); out['adf'] = {'stat': a[0], 'p': a[1], 'lags': int(a[2]), 'n': int(a[3])}
    except Exception as e:  # noqa: BLE001
        out['adf'] = {'error': str(e)[:80]}
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            k = kpss(lx, regression='c', nlags='auto'); out['kpss'] = {'stat': k[0], 'p': k[1], 'note': 'p bị chặn trong [0,01; 0,10]'}
    except Exception as e:  # noqa: BLE001
        out['kpss'] = {'error': str(e)[:80]}
    return out


def bai_perron(y, max_breaks=4, trim=0.15):
    """Đa điểm gãy trên trung bình bằng quy hoạch động, chọn số gãy theo BIC. Trả chỉ số bắt đầu đoạn mới."""
    y = np.asarray(y, float); n = len(y)
    m = max(12, int(trim * n))
    if n < 3 * m:
        return []
    c1 = np.concatenate([[0], np.cumsum(y)]); c2 = np.concatenate([[0], np.cumsum(y * y)])

    def cost(i, j):
        s = c1[j] - c1[i]; return (c2[j] - c2[i]) - s * s / (j - i)
    INF = float('inf'); best = {}
    prev = {j: cost(0, j) if j >= m else INF for j in range(n + 1)}  # 0 gãy
    sol = {0: (prev[n], [])}
    back = []
    for k in range(1, max_breaks + 1):
        cur = {}; bp = {}
        for j in range(m * (k + 1), n + 1):
            bestv = INF; bi = None
            for i in range(m * k, j - m + 1):
                v = prev.get(i, INF) + cost(i, j)
                if v < bestv:
                    bestv, bi = v, i
            cur[j] = bestv; bp[j] = bi
        back.append(bp); prev = cur
        if n in cur and np.isfinite(cur[n]):
            br = []; j = n
            for kk in range(k, 0, -1):
                j = back[kk - 1][j]; br.append(j)
            sol[k] = (cur[n], sorted(br))
    bic = {k: n * math.log(max(s, 1e-12) / n) + (2 * k + 1) * math.log(n) for k, (s, _) in sol.items()}
    kb = min(bic, key=bic.get)
    return sol[kb][1]


def hac_ols(y, X, lag):
    import statsmodels.api as sm
    A = sm.add_constant(np.asarray(X, float), has_constant='add')
    res = sm.OLS(np.asarray(y, float), A).fit(cov_type='HAC', cov_kwds={'maxlags': max(1, lag)})
    return {'coef': res.params, 'se': res.bse, 't': res.tvalues, 'p': res.pvalues, 'r2': float(res.rsquared), 'n': int(res.nobs)}


def stambaugh(x, r1):
    """Bias xấp xỉ của hệ số hồi quy dự báo khi regressor dai dẳng: -(1+3phi)/T * cov(u,v)/var(v)."""
    x = np.asarray(x, float); r1 = np.asarray(r1, float)
    ok = np.isfinite(x[:-1]) & np.isfinite(x[1:]) & np.isfinite(r1[:-1])
    xl, xn, rn = x[:-1][ok], x[1:][ok], r1[:-1][ok]
    if len(xl) < 36:
        return None
    A = np.column_stack([np.ones(len(xl)), xl])
    bu = np.linalg.lstsq(A, rn, rcond=None)[0]; u = rn - A @ bu
    bv = np.linalg.lstsq(A, xn, rcond=None)[0]; v = xn - A @ bv
    phi = float(bv[1]); T = len(xl)
    bias = -(1 + 3 * phi) / T * np.cov(u, v)[0, 1] / np.var(v, ddof=1)
    return {'phi': phi, 'bias': float(bias), 'T': int(T), 'slope_1m': float(bu[1]),
            'note': 'Stambaugh (1999): regressor dai dẳng (phi gần 1) làm lệch dương hệ số; Campbell-Yogo (2006): t-stat chuẩn không đáng tin khi phi > 0,95.'}


def reality_check(F, idx, chunk=250):
    """White (2000). F: (N,K) hiệu suất so với benchmark 0. Trả p-value, thống kê, k tốt nhất."""
    N, K = F.shape; fbar = F.mean(0); V = float(np.sqrt(N) * max(0.0, fbar.max()))
    Vb = np.empty(idx.shape[0])
    for s in range(0, idx.shape[0], chunk):
        sub = F[idx[s:s + chunk]].mean(1)  # (c,K)
        Vb[s:s + chunk] = np.sqrt(N) * np.maximum(0.0, (sub - fbar).max(1))
    return {'p': float((1 + (Vb >= V).sum()) / (len(Vb) + 1)), 'stat': V, 'best': int(fbar.argmax())}


# ---------------------------------------------------------------- mô hình dự báo
def logit_fit(X, y, lam=1.0, iters=60):
    X = np.asarray(X, float); y = np.asarray(y, float); A = np.column_stack([np.ones(len(X)), X]); k = A.shape[1]
    w = np.zeros(k); pen = lam * np.eye(k); pen[0, 0] = 0
    for _ in range(iters):
        p = 1 / (1 + np.exp(-np.clip(A @ w, -30, 30)))
        g = A.T @ (y - p) - pen @ w; H = A.T @ (A * (p * (1 - p))[:, None]) + pen + 1e-9 * np.eye(k)
        st = np.linalg.solve(H, g); w += st
        if np.abs(st).max() < 1e-8:
            break
    return w


def logit_predict(w, X):
    A = np.column_stack([np.ones(len(X)), np.asarray(X, float)])
    return 1 / (1 + np.exp(-np.clip(A @ w, -30, 30)))


def auc_score(p, y):
    y = np.asarray(y, bool)
    if y.all() or (~y).all():
        return None
    r = sps.rankdata(p); n1 = y.sum(); n0 = len(y) - n1
    return float((r[y].sum() - n1 * (n1 + 1) / 2) / (n1 * n0))


def calibration(p, y, bins=5):
    out = []
    q = np.quantile(p, np.linspace(0, 1, bins + 1)); q[-1] += 1e-12
    for i in range(bins):
        m = (p >= q[i]) & (p < q[i + 1])
        if m.sum():
            out.append([float(p[m].mean()), float(y[m].mean()), int(m.sum())])
    return out


def walk_forward_model(feats, y, h, train_min=60, refit=3, lam=1.0, roll=None):
    """Logistic L2 walk-forward: tại tháng t chỉ dùng nhãn đã hoàn tất (s <= t-h). Trả predictions p[t] và baseline[t]."""
    T = len(y); p = np.full(T, np.nan); b = np.full(T, np.nan)
    ok = np.isfinite(feats).all(1) & np.isfinite(y)
    start = None; w = None; base = None
    for t in range(T):
        lo = 0 if roll is None else max(0, t - roll)
        tr = np.where(ok & (np.arange(T) <= t - h) & (np.arange(T) > lo - 1 if roll else True))[0]
        if len(tr) < train_min:
            continue
        if start is None:
            start = t
        if (t - start) % refit == 0 or w is None:
            w = logit_fit(feats[tr], y[tr], lam); base = float(y[tr].mean())
        if np.isfinite(feats[t]).all():
            p[t] = logit_predict(w, feats[t:t + 1])[0]; b[t] = base
    return p, b, start


def oos_r2(x, ret, h, train_min=60, refit=3):
    """R2 OOS (Campbell-Thompson/Welch-Goyal) so với trung bình lịch sử, huấn luyện chỉ trên nhãn hoàn tất (purge h)."""
    T = len(x); pred = np.full(T, np.nan); bench = np.full(T, np.nan); start = None; ab = None; mu = None
    ok = np.isfinite(x) & np.isfinite(ret)
    for t in range(T):
        tr = np.where(ok & (np.arange(T) <= t - h))[0]
        if len(tr) < train_min:
            continue
        if start is None:
            start = t
        if (t - start) % refit == 0 or ab is None:
            A = np.column_stack([np.ones(len(tr)), x[tr]]); ab = np.linalg.lstsq(A, ret[tr], rcond=None)[0]; mu = ret[tr].mean()
        if np.isfinite(x[t]):
            pred[t] = ab[0] + ab[1] * x[t]; bench[t] = mu
    ev = np.isfinite(pred) & np.isfinite(ret)
    if ev.sum() < 12:
        return None
    se_m = ((ret[ev] - pred[ev]) ** 2).sum(); se_b = ((ret[ev] - bench[ev]) ** 2).sum()
    return {'r2': float(1 - se_m / se_b), 'n': int(ev.sum()), 'note': 'quan sát chồng lấn, không độc lập'}


def quantreg(pct, ret, qs=(0.1, 0.25, 0.5, 0.75, 0.9)):
    from statsmodels.regression.quantile_regression import QuantReg
    ok = np.isfinite(pct) & np.isfinite(ret)
    if ok.sum() < 30:
        return None
    x = pct[ok]; y = ret[ok]; A = np.column_stack([np.ones(len(x)), x]); out = {}
    for q in qs:
        try:
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                b = QuantReg(y, A).fit(q=q, max_iter=2000).params
            out[f'q{int(q*100)}'] = [float(b[0]), float(b[1])]
        except Exception:  # noqa: BLE001
            out[f'q{int(q*100)}'] = None
    out['support'] = [float(pct[ok].min()), float(pct[ok].max())]; out['n'] = int(ok.sum())
    return out


# ---------------------------------------------------------------- ngưỡng kiểm chứng tại t (zone) và chiến lược
def validated_thresholds(pct, ret, ex, t, h, min_n=30, min_ep=10, side='low'):
    """Ngưỡng ứng viên thỏa tiêu chí dùng nhãn hoàn tất tại t (s <= t-h). Kiểm định episode (z), Bonferroni theo số ứng viên."""
    T = len(pct); ar = np.arange(T)
    tr = np.isfinite(pct) & np.isfinite(ret) & np.isfinite(ex) & (ar <= t - h)
    if tr.sum() < min_n:
        return None, 'insufficient'
    base = (ex[tr] > 0).mean(); cands = LOW_CANDS if side == 'low' else HIGH_CANDS
    zc = sps.norm.ppf(1 - 0.05 / len(cands)); best = None; sbest = -1
    for thr in cands:
        mem = np.isfinite(pct) & ((pct <= thr) if side == 'low' else (pct >= thr))
        st = episode_starts(mem) & tr; sel = mem & tr
        n = int(sel.sum()); ep = int(st.sum())
        if n < min_n or ep < min_ep:
            continue
        wr = (ex[sel] > 0).mean(); lift = wr - base; mr = np.median(ret[sel]); mx = np.median(ex[sel])
        ph = (ex[st] > 0).mean(); sd = math.sqrt(max(base * (1 - base), 1e-9) / ep); z = (ph - base) / sd
        if side == 'low':
            good = wr >= 0.65 and lift >= 0.10 and mr > 0 and mx > 0 and z >= zc; s = z
        else:
            good = wr <= 0.35 and lift <= -0.10 and mx < 0 and z <= -zc; s = -z
        if good and s > sbest:
            best, sbest = thr, s
    return best, 'ok'


def zone_series(pct, ret, ex, h=6):
    T = len(pct); z = np.array([None] * T, dtype=object)
    for t in range(T):
        if not np.isfinite(pct[t]):
            continue
        lo, s1 = validated_thresholds(pct, ret, ex, t, h, side='low'); hi, s2 = validated_thresholds(pct, ret, ex, t, h, side='high')
        if s1 == 'insufficient':
            z[t] = None; continue
        if pct[t] <= 50:
            z[t] = 'fav' if (lo is not None and pct[t] <= lo) else ('neutral' if lo is not None else 'unval')
        else:
            z[t] = 'risk' if (hi is not None and pct[t] >= hi) else ('neutral' if hi is not None else 'unval')
    return z


def known_win(pct, ret, h, min_n=30, edges=EDGES):
    """Win rate (ret>0) có điều kiện cùng bucket với tháng t, chỉ dùng nhãn hoàn tất tại t."""
    T = len(pct); bk = bucket_index(pct, edges); out = np.full(T, np.nan); ar = np.arange(T)
    okl = np.isfinite(ret) & (bk >= 0)
    for t in range(T):
        if bk[t] < 0:
            continue
        sel = okl & (bk == bk[t]) & (ar <= t - h)
        if sel.sum() >= min_n:
            out[t] = (ret[sel] > 0).mean()
    return out


def select_threshold(pct, ex, t, h, lo_bound=0, min_n=15):
    T = len(pct); ar = np.arange(T)
    tr = np.isfinite(pct) & np.isfinite(ex) & (ar <= t - h) & (ar >= lo_bound)
    if tr.sum() < 30:
        return None
    base = (ex[tr] > 0).mean(); best = None; bl = -9
    for thr in LOW_CANDS:
        sel = tr & (pct <= thr)
        if sel.sum() < min_n:
            continue
        lift = (ex[sel] > 0).mean() - base
        if lift > bl:
            bl, best = lift, thr
    return best if best is not None and bl > 0 else None


def metrics_from_returns(r, pos=None, cost=None, years=None):
    r = np.asarray(r, float); r = r[np.isfinite(r)]
    if len(r) < 20:
        return None
    w = np.cumprod(1 + r); yrs = years or len(r) / 252.0
    cagr = w[-1] ** (1 / yrs) - 1 if w[-1] > 0 else -1.0
    vol = r.std(ddof=1) * math.sqrt(252); sh = (r.mean() * 252) / vol if vol > 0 else None
    dn = r[r < 0]; dsd = math.sqrt((dn ** 2).sum() / len(r)) * math.sqrt(252) if len(dn) else None
    so = (r.mean() * 252) / dsd if dsd else None
    mdd = float((w / np.maximum.accumulate(w) - 1).min())
    if yrs < 1:
        cagr = None  # không quy năm cho kỳ < 1 năm
    o = {'years': yrs, 'cagr': cagr, 'vol': vol, 'sharpe': sh, 'sortino': so, 'mdd': mdd}
    if pos is not None:
        o['turnover'] = float(np.abs(np.diff(pos)).sum() / yrs)
        o['invested'] = float(np.mean(pos))
    if cost is not None:
        o['cost_bps'] = float(cost.sum() / yrs * 1e4)
    return o


def simulate_strategy(px, didx, signal, start_t, cfg=CONFIG['cost']):
    """signal[m] in {0,1}: quyết định cuối tháng m, khớp phiên kế tiếp (m+1), hưởng lợi nhuận ngày từ m+2. Trả r_strat, pos, cost, d0."""
    px = np.asarray(px, float); n = len(px); T = len(didx); pos = np.zeros(n)
    for m in range(start_t, T):
        d = didx[m]
        if d >= 0 and d + 2 < n:
            pos[d + 2:] = signal[m] if np.isfinite(signal[m]) else 0.0
    d0 = didx[start_t]
    ret = np.zeros(n); ret[1:] = np.where(np.isfinite(px[1:]) & np.isfinite(px[:-1]), px[1:] / px[:-1] - 1, 0.0)
    prev = np.concatenate([[0.0], pos[:-1]]); dp = pos - prev
    cost = np.where(dp > 0, cfg['buy'], np.where(dp < 0, cfg['sell'] + cfg['sell_tax'], 0.0)) * np.abs(dp)
    r = pos * ret - cost
    sl = slice(d0 + 1, n)
    return r[sl], pos[sl], cost[sl], d0


def event_study(pct, px_m, vni_m, regimes, K=12):
    T = len(pct); out = {}
    for name, f in regimes.items():
        mem = np.isfinite(pct) & f(pct); st = np.where(episode_starts(mem))[0]
        P = np.full((len(st), K + 1), np.nan); V = np.full_like(P, np.nan)
        for i, e in enumerate(st):
            for k in range(K + 1):
                if e + k < T:
                    P[i, k] = px_m[e + k] / px_m[e] - 1; V[i, k] = vni_m[e + k] / vni_m[e] - 1
        if len(st) == 0:
            out[name] = {'n_ep': 0}; continue

        def qq(a, q):
            res = []
            for k in range(K + 1):
                c = a[:, k]; c = c[np.isfinite(c)]
                res.append(float(np.percentile(c, q)) if len(c) >= 5 else None)
            return res
        out[name] = {'t': list(range(K + 1)), 'med': qq(P, 50), 'p25': qq(P, 25), 'p75': qq(P, 75), 'p10': qq(P, 10), 'p90': qq(P, 90),
                     'vni_med': qq(V, 50), 'n_ep': int(len(st)), 'n_full': int(np.isfinite(P[:, K]).sum())}
    return out


# ---------------------------------------------------------------- làm sạch đầu ra
def rnd(v):
    if v is None:
        return None
    a = abs(v)
    if a < 0.01:
        return round(v, 6)
    return round(v, 1) if a >= 1000 else round(v, 2) if a >= 10 else round(v, 4)


def clean(o, drop=True):
    if isinstance(o, dict):
        d = {}
        for k, v in o.items():
            c = clean(v, drop)
            if drop and (c is None or c == {} or c == []):
                continue
            d[str(k)] = c
        return d
    if isinstance(o, (list, tuple)):
        return [clean(v, drop) for v in o]
    if isinstance(o, np.ndarray):
        return clean(o.tolist(), drop)
    if isinstance(o, (np.bool_, bool)):
        return bool(o)
    if isinstance(o, (np.integer, int)):
        return int(o)
    if isinstance(o, (np.floating, float)):
        f = float(o)
        return rnd(f) if math.isfinite(f) else None
    return o


def _lst(a, nd=None):
    return [None if not np.isfinite(v) else v for v in np.asarray(a, float)]


# ---------------------------------------------------------------- hao hụt mẫu, độ nhạy stress, thang bằng chứng (vbt-3.0)
LADDER = ('descriptive', 'exploratory_retro', 'oos_retro', 'oos_criteria', 'monitoring', 'insufficient')
LADDER_VI = {'descriptive': 'Mô tả', 'exploratory_retro': 'Thăm dò hồi cứu', 'oos_retro': 'Đã đánh giá ngoài mẫu hồi cứu',
             'oos_criteria': 'Có bằng chứng OOS đáp ứng tiêu chí đã khóa', 'monitoring': 'Đang theo dõi', 'insufficient': 'Chưa đủ bằng chứng'}
OLD_TO_LADDER = {'Insufficient Evidence': 'insufficient', 'Exploratory': 'exploratory_retro', 'Out-of-sample Tested': 'oos_retro', 'Validated': 'oos_retro'}


def sample_attrition(mdates, val_p, px_m, vni_m, pct_p, rz_p, fwd_ex, mae6, oos_n, train_n, n_signal, h_list=(3, 6, 12, 24)):
    """Bảng hao hụt mẫu (SPEC mục 4). Đếm thời điểm DUY NHẤT (không cộng lại quan sát train qua các lần refit)."""
    T = len(mdates); mk = month_index(mdates)
    pit_ok = np.isfinite(val_p) & np.isfinite(px_m) & np.isfinite(vni_m)
    warm = pit_ok & np.isfinite(pct_p) & np.isfinite(rz_p)
    lab = {h: warm & np.isfinite(fwd_ex[h]) for h in h_list}
    state = np.where(np.isfinite(pct_p), np.where(pct_p <= 20, 0, np.where(pct_p >= 80, 2, 1)), -1)
    ep_state = int(sum(1 for t in range(T) if state[t] >= 0 and (t == 0 or state[t] != state[t - 1])))
    detail = {nm: int(sum(1 for t in range(T) if state[t] == k and (t == 0 or state[t - 1] != k))) for k, nm in ((0, 'cheap'), (1, 'neutral'), (2, 'expensive'))}
    nonov = {}
    for h in (3, 6, 12):
        last = -10 ** 6; c = 0
        for t in np.where(lab[h])[0]:
            if t - last >= h:
                c += 1; last = t
        nonov[str(h)] = c
    l6 = warm & np.isfinite(mae6); dn_e = {}; dn_b = {}
    for d in DOWN_D:
        ev = np.where(l6 & (mae6 < -d / 100))[0]; dn_e[str(d)] = int(len(ev)); dn_b[str(d)] = int(len({int(mk[t]) // 6 for t in ev}))
    return {'raw_months': int(T), 'pit_ok_months': int(pit_ok.sum()), 'warmup_ok_months': int(warm.sum()),
            'labels_done': {str(h): int(lab[h].sum()) for h in h_list},
            'split': {'train': int(train_n), 'validation': 0, 'test': int(oos_n)},
            'episodes_state': ep_state, 'episodes_state_detail': detail, 'episodes_signal': int(n_signal), 'nonoverlap_windows': nonov,
            'down_events': dn_e, 'down_blocks': dn_b, 'oos_points_unique': int(oos_n),
            'definitions': {'pit_ok_months': 'tháng có giá trị chỉ số chính hợp lệ (không N/M) và giá ngành, VN-Index',
                            'warmup_ok_months': 'pit_ok và percentile PIT 60T (60 tháng lịch) và robust Z đều có giá trị (hết warm-up mọi feature)',
                            'labels_done': 'số tháng vào t sau warm-up có nhãn excess h tháng đã hoàn tất (đủ h tháng)',
                            'split': 'walk-forward mở rộng, logistic cố định (lambda 1, không có tập validation): train = nhãn hoàn tất trước điểm OOS đầu tiên, test = số thời điểm OOS duy nhất',
                            'episodes_state': 'số đợt trạng thái = số lần vào một trong 3 vùng liên tiếp của percentile chính (rẻ <= P20, trung tính, đắt >= P80); N/A ngắt đợt',
                            'episodes_signal': 'số sự kiện tín hiệu T1-T4 sau loại trùng (hysteresis, cooldown)',
                            'nonoverlap_windows': 'số cửa sổ không chồng lấn tối đa theo h (chọn tham lam cách >= h tháng)',
                            'down_events': 'số mốc vào t (h=6) có MAE net < -d; mốc liền kề chồng lấn nên không phải số biến cố độc nhất',
                            'down_blocks': 'số khối lịch 6 tháng chứa >= 1 mốc có MAE net < -d'}}


def no_covid_sensitivity(mdates, stress, pct_p, fwd6, net6, B, rng, primary):
    """Độ nhạy: kết quả chính (chỉ số chính, h=6, cửa sổ 60) tính lại khi bỏ quan sát có cửa sổ [t, t+6] giao tháng có cờ stress. Percentile gốc giữ nguyên."""
    if not stress:
        return None
    ok = horizon_ok(mdates, 6, stress); mk_ = lambda a: np.where(ok, a, np.nan)  # noqa: E731
    rt = mk_(fwd6[0]); ex = mk_(fwd6[1]); nt = tuple(mk_(a) for a in net6)
    rows, info = bucket_stats(pct_p, rt, ex, 6, B, rng, net=nt)
    keep = ('b', 'n', 'ep', 'win', 'win_rel', 'med', 'med_ex', 'p_abs', 'p_rel', 'mean_ex_net', 'med_ex_net', 'p_down10', 'p_down15', 'p_down20', 'mean_win', 'mean_loss', 'mae_median', 'rel')
    return {'metric': primary, 'h': 6, 'window': 60, 'flagged_months': sorted(stress), 'n_flagged_months': len(stress),
            'n_obs': int(info.get('N', 0)), 'n_obs_removed': int((np.isfinite(fwd6[0]) & np.isfinite(pct_p)).sum() - info.get('N', 0)),
            'rule': 'bỏ quan sát vào t có cửa sổ [t, t+6] giao tháng có cờ stress; percentile PIT giữ nguyên (tháng cờ vẫn trong cửa sổ 60T); không là mặc định',
            'rows': [{k: r[k] for k in keep if k in r} for r in rows]}


def apply_ladder(out, pit_grade, descriptive_only=False, informed=False):
    """evidence.ladder (SPEC mục 11) + criteria_locked=false; giữ evidence.class cũ. Cấp PIT 3 hoặc thiếu mẫu -> tối đa descriptive; cấp PIT 2 -> tối đa
    exploratory_retro (chỉ cấp 1 được xét nâng hạng dự báo); criteria_locked=false nên không ngành nào đạt oos_criteria."""
    ev = out.setdefault('evidence', {}); old = ev.get('class_computed') or ev.get('class'); reasons = []
    base = OLD_TO_LADDER.get(old, 'insufficient')
    if descriptive_only:
        lad = 'descriptive'; reasons.append('hồ sơ ngành descriptive_only')
    elif base == 'insufficient':
        lad = 'insufficient'; reasons.append('thiếu mẫu (lớp cũ Insufficient Evidence)')
    elif pit_grade >= 3:
        lad = 'descriptive'; reasons.append('dữ liệu PIT cấp 3 (số mới nhất chiếu về quá khứ): tối đa Mô tả')
    elif pit_grade == 2:
        lad = 'exploratory_retro'; reasons.append('PIT cấp 2 (giả lập, ngày công bố ước lượng): tối đa Thăm dò hồi cứu')
    else:
        lad = base
    if informed and lad not in ('insufficient', 'descriptive'):
        lad = 'descriptive'; reasons.append('chỉ số chính có thể đã chọn sau khi nhìn kết quả (primary_informed_by_outcomes): họ Holm chưa gồm việc chọn giữa các chỉ số, tối đa Mô tả')
    if lad in ('oos_criteria', 'monitoring'):
        lad = 'oos_retro'
    reasons.append('criteria_locked = false (δ, d, π_max chưa được người dùng chốt): không có ngành nào đạt "Có bằng chứng OOS đáp ứng tiêu chí đã khóa"')
    ev['ladder'] = lad; ev['ladder_label_vi'] = LADDER_VI[lad]; ev['criteria_locked'] = False; ev['pit_grade'] = pit_grade
    ev['ladder_reasons'] = reasons; ev['ladder_scale'] = [{'id': k, 'label': LADDER_VI[k]} for k in LADDER]
    return ev


# ---------------------------------------------------------------- pipeline
def build_output(inp, B=5000, seed=20261209, built_at=None, quiet=True):
    inp = apply_coverage_gate(inp)
    rng = np.random.default_rng(seed)
    key = inp['key']; mo = inp['monthly']; dd = inp['daily']
    prof = sector_profile(key); primary = prof['primary']
    dates = np.array(dd['dates'], dtype='datetime64[D]'); mdates = np.array(mo['dates'], dtype='datetime64[D]')
    T = len(mdates)
    didx = np.searchsorted(dates, mdates, side='right') - 1
    px = to_arr(dd['px']); vni = to_arr(dd['vni'])
    pxl = to_arr(dd['px_liq']) if dd.get('px_liq') else None
    px_m = px[didx]; vni_m = vni[didx]
    pxl_m = pxl[didx] if pxl is not None else None
    stress, stress_note = cycle_exclusions(key)          # cờ giai đoạn stress (vd Covid): CHỈ mô tả + độ nhạy no_covid, KHÔNG loại khỏi kết quả chính (SPEC mục 2)
    excl, excl_note = set(), None
    exm = np.zeros(T, bool)
    val_raw = {'pe': to_arr(mo['pe_agg']), 'pb': to_arr(mo['pb_agg'])}
    gate = top1_gate(mo.get('top1_mcap_share'), mo.get('top1_ticker'), mo['dates'])
    for k in EXTRA_METRICS:                # chuỗi thêm từ input; ex_top1 chỉ khi mã lớn nhất đủ chi phối (top1_gate)
        if mo.get(k) is None or (k.endswith('_ex_top1') and not gate['include']):
            continue
        a = to_arr(mo[k])
        if k == 'pe_norm':
            a = np.where(a > PE_NM_MAX, np.nan, a)
        if np.isfinite(a).sum() >= (1 if k == primary else MIN_OBS_PCT['60']):
            val_raw[k] = a
    primary_requested = primary
    if primary not in val_raw:             # chuỗi chỉ số chính đã đăng ký không có trong input: về mặc định cũ, ghi vào config
        primary = 'pb' if key in PRIMARY_PB else 'pe'
    METS = list(val_raw); BASE = ('pe', 'pb')
    FULLSET = tuple(dict.fromkeys(BASE + (primary,)))                  # đủ cửa sổ 36/60/120/exp, mọi kỳ hạn, correction, scatter, event study
    STD = tuple(m for m in METS if m in ('pe_norm', 'pb_resid') and m not in FULLSET)   # bucket cửa sổ 60, mọi kỳ hạn (D.buckets[metric])
    QSET = FULLSET + STD
    wins = lambda m: WINDOWS if m in FULLSET else ['60']  # noqa: E731
    hz = lambda m, w: H_LIST if (w == '60' and m in QSET) else [6, 12]  # noqa: E731
    val = {m: np.where(exm, np.nan, v) for m, v in val_raw.items()}     # thống kê dùng chuỗi đã loại giai đoạn loại trừ; hiển thị dùng val_raw
    val_liq = {m: (np.where(exm, np.nan, to_arr(mo[f'{m}_liq'])) if mo.get(f'{m}_liq') else None) for m in BASE}
    asof = str(mdates[-1])

    h_ok = {h: horizon_ok(mdates, h, excl) for h in H_LIST}              # đủ kỳ (phiên >= vào + h tháng) và không giao giai đoạn loại
    h_excl = {h: excl_windows(mdates, h, excl) for h in H_LIST}
    mk = lambda a, h: np.where(h_ok[h], a, np.nan)  # noqa: E731
    fwd = {h: mk(forward_returns(px_m, h), h) for h in H_LIST}
    fwd_ex = {h: mk(forward_excess(px_m, vni_m, h), h) for h in H_LIST}
    fwd_l = {h: mk(forward_returns(pxl_m, h), h) for h in H_LIST} if pxl_m is not None else None
    fwd_ex_l = {h: mk(forward_excess(pxl_m, vni_m, h), h) for h in H_LIST} if pxl_m is not None else None
    path = {h: tuple(mk(a, h) for a in path_metrics(px, didx, h)) for h in H_LIST}
    net = {h: tuple(mk(a, h) for a in net_outcomes(px, vni, didx, h)) for h in H_LIST}     # (rnet, excess net, MAE) theo NAV net chi phí
    hit = hit_times(px, dates, didx, (10, 15, 20))
    n_d = len(px); cens = {}
    for h in H_LIST:
        c = np.full(T, np.nan)
        for t in range(T):
            e = didx[t + h] if t + h < T else n_d - 1
            c[t] = float((dates[e] - dates[didx[t]]) / np.timedelta64(1, 'D'))
        cens[h] = c

    roll = {m: {} for m in METS}; pcts = {m: {} for m in METS}; pcts_l = {m: {} for m in METS}
    for m in METS:
        for w in wins(m):
            s = pit_stats(val[m], mdates, WIN_MONTHS[w], MIN_OBS_PCT[w]); pcts[m][w] = s['pct']
            roll[m][w] = {'med': s['med'], 'p10': s['q'][10], 'p20': s['q'][20], 'p40': s['q'][40], 'p60': s['q'][60], 'p80': s['q'][80],
                          'p90': s['q'][90], 'pct': s['pct']}
            if m in BASE and val_liq[m] is not None and w == '60':
                pcts_l[m][w] = pit_stats(val_liq[m], mdates, 60, MIN_OBS_PCT[w])['pct']
    rz = {m: robust_z(val[m], 60, 36) for m in FULLSET}; zz = {m: zscore(val[m], 60, 36) for m in FULLSET}

    # ---- bucket + bootstrap
    rng_x = np.random.default_rng(seed + 104729)
    buckets = {m: {} for m in METS}; all_rows = []
    sens_block = {}
    for m in METS:
        for w in wins(m):
            for h in hz(m, w):
                for uni in (['full', 'liquid'] if (w == '60' and m in BASE) else ['full']):
                    if uni == 'liquid':
                        if fwd_l is None or not len(pcts_l[m]):
                            continue
                        pc, rt, ex = pcts_l[m]['60'], fwd_l[h], fwd_ex_l[h]
                    else:
                        pc, rt, ex = pcts[m][w], fwd[h], fwd_ex[h]
                    rows, info = bucket_stats(pc, rt, ex, h, B, rng if m in BASE else rng_x, net=net[h] if uni == 'full' else None)   # rng riêng cho chuỗi thêm: kết quả P/E, P/B không đổi
                    buckets[m].setdefault(w, {}).setdefault(str(h), {})[uni] = rows
                    for r in rows:
                        r['_k'] = (m, w, h, uni)
                        all_rows.append(r)
    # Holm/BH trên họ chính
    fam = [r for r in all_rows if r['_k'][0] == primary and r['_k'][1] == '60' and r['_k'][3] == 'full' and r.get('p') is not None]
    fam_p = np.array([r['p'] for r in fam]); fam_holm = holm(fam_p) if len(fam) else np.array([]); fam_bh = bh(fam_p) if len(fam) else np.array([])
    for r, a, b_ in zip(fam, fam_holm, fam_bh):
        r['p_adj'] = float(a); r['p_bh'] = float(b_)
    mfam = max(1, len(fam))
    for r in all_rows:
        if 'p_adj' not in r and r.get('p') is not None:
            r['p_adj'] = min(1.0, r['p'] * mfam)
        r['rel'] = reliability(r, _side(r['lo'], r['hi']))
    multiple = {'family': f'{primary} x cửa sổ 60 x horizon {H_LIST} x 7 bucket, universe full; n_tests={len(fam)}',
                'primary_metric': primary,
                'rows': [[r['_k'][2], r['b'], r['p'], float(a), float(b_)] for r, a, b_ in zip(fam, fam_holm, fam_bh)],
                'holm': [float(a) for a in fam_holm], 'bh': [float(a) for a in fam_bh],
                'note': 'rows = [horizon, bucket, p bootstrap 2 phía, p Holm, q BH]; hàng ngoài họ chính dùng Bonferroni theo kích thước họ'}
    for r in all_rows:
        r.pop('_k', None)

    # ---- correction
    correction = {m: {} for m in QSET}
    for m in QSET:
        for h in (H_LIST if m in FULLSET else (6,)):
            correction[m][str(h)] = {'rows': correction_rows(pcts[m]['60'], fwd[h], path[h][0], path[h][1], hit, cens[h], val[m],
                                                             roll[m]['60']['med'], h, mae=net[h][2])}
    for m in FULLSET:
        for h in H_LIST:
            correction[m][str(h)]['dist'] = {'entry': [v for v in path[h][0] if np.isfinite(v)], 'ptt': [v for v in path[h][1] if np.isfinite(v)]}

    # ---- scatter, qreg, spearman
    scatter = {m: {} for m in FULLSET}; qreg = {m: {} for m in FULLSET}; spear = {m: {} for m in FULLSET}
    for m in FULLSET:
        pc = pcts[m]['60']
        for h in H_LIST:
            ok = np.isfinite(pc) & np.isfinite(fwd[h]) & np.isfinite(fwd_ex[h])
            if m in FULLSET:
                scatter[m][str(h)] = [[round(float(pc[t]), 1), round(float(fwd[h][t]), 3), round(float(fwd_ex[h][t]), 3), str(mdates[t])[:7]]
                                      for t in np.where(ok)[0]]
            qreg[m][str(h)] = quantreg(pc, fwd[h])
            if ok.sum() >= 12:
                rho, p = sps.spearmanr(pc[ok], fwd[h][ok]); rho2, p2 = sps.spearmanr(pc[ok], fwd_ex[h][ok])
                neff = max(4, int(ok.sum() / h))
                tt = lambda r_: r_ * math.sqrt((neff - 2) / max(1e-9, 1 - r_ * r_))
                spear[m][str(h)] = {'rho': rho, 'p': p, 'rho_ex': rho2, 'p_ex': p2, 'n': int(ok.sum()), 'n_eff': neff,
                                    'p_eff': float(2 * sps.t.sf(abs(tt(rho)), neff - 2))}

    # ---- joint P/E x P/B
    joint = {}
    pe60, pb60 = pcts['pe']['60'], pcts['pb']['60']
    qi = lambda p_: np.where(np.isfinite(p_), np.minimum(4, (np.where(np.isfinite(p_), p_, 0) // 20)), -1).astype(int)
    qpe, qpb = qi(pe60), qi(pb60)
    lastj = np.where((qpe >= 0) & (qpb >= 0))[0]
    cur = [int(qpe[lastj[-1]]), int(qpb[lastj[-1]])] if len(lastj) and lastj[-1] == T - 1 else None
    for h in H_LIST:
        v = (qpe >= 0) & (qpb >= 0) & np.isfinite(fwd[h]) & np.isfinite(fwd_ex[h]) & np.isfinite(path[h][0])
        ot = np.where(v)[0]; N = len(ot); cells = [[{'n': 0} for _ in range(5)] for _ in range(5)]
        if N >= 8:
            idx = stationary_bootstrap_idx(N, B, main_block(h), rng); cb = (qpe[ot] * 5 + qpb[ot]); Wb = (fwd[h][ot] > 0)[idx]; Cb = cb[idx]
            for i in range(5):
                for j in range(5):
                    sel = ot[(qpe[ot] == i) & (qpb[ot] == j)]; c = {'n': int(len(sel))}
                    if len(sel) >= 5:
                        M = Cb == i * 5 + j; cnt = M.sum(1)
                        with np.errstate(invalid='ignore', divide='ignore'):
                            wb = (Wb & M).sum(1) / cnt
                        c.update(win=(fwd[h][sel] > 0).mean(), win_rel=(fwd_ex[h][sel] > 0).mean(), med=np.median(fwd[h][sel]),
                                 med_ex=np.median(fwd_ex[h][sel]), corr15=(path[h][0][sel] <= -0.15).mean(), mdd=np.median(path[h][1][sel]),
                                 ci_win=_ci(wb))
                    cells[i][j] = c
        joint[str(h)] = {'cells': cells, 'cur': cur}

    # ---- event study
    regimes = {'low10': lambda p_: p_ <= 10, 'low20': lambda p_: p_ <= 20, 'high80': lambda p_: p_ >= 80, 'high90': lambda p_: p_ >= 90}
    event = {m: event_study(pcts[m]['60'], px_m, vni_m, regimes) for m in FULLSET}

    # ---- tests
    tests = {}
    pv = val[primary]; use_log = bool(np.isfinite(pv).any() and np.nanmin(pv) > 0)   # pb_resid có giá trị <= 0: kiểm định trên mức gốc
    tests.update(stationarity_tests(pv, log=use_log))
    lv = np.log(np.where(pv > 0, pv, np.nan)) if use_log else np.where(np.isfinite(pv), pv, np.nan)
    tests['ar1'] = ar1_halflife(lv); okv = np.isfinite(lv)
    bp = bai_perron(lv[okv]); vd = mdates[okv]
    tests['breaks'] = {'dates': [str(vd[i]) for i in bp], 'method': 'Bai-Perron đơn giản: DP trên trung bình log, trim 15%, tối đa 4 gãy, chọn theo BIC; chỉ mô tả lịch sử, không dùng trong tín hiệu'}
    tests['spearman'] = spear
    reg = {'m1': {}, 'm2': {}}
    mom12 = np.full(T, np.nan); mom12[12:] = (px_m[12:] / px_m[:-12] - 1) - (vni_m[12:] / vni_m[:-12] - 1)
    for h in H_LIST:
        for name, y, X in (('m1', fwd[h], [rz[primary]]), ('m2', fwd_ex[h], [rz['pe'], rz['pb'], mom12])):
            Xm = np.column_stack(X); ok = np.isfinite(y) & np.isfinite(Xm).all(1)
            if ok.sum() >= 36 + (0 if name == 'm1' else 0):
                try:
                    r_ = hac_ols(y[ok], Xm[ok], h)
                    reg[name][str(h)] = {'coef': r_['coef'], 't': r_['t'], 'p': r_['p'], 'r2': r_['r2'], 'n': r_['n'], 'hac_lag': h,
                                         'vars': ['const', f'rz_{primary}'] if name == 'm1' else ['const', 'rz_pe', 'rz_pb', 'mom12_ex']}
                except Exception:  # noqa: BLE001
                    pass
    tests['reg'] = reg
    r1 = fwd[1]
    tests['stambaugh_bias'] = stambaugh(rz[primary], r1)

    # reality check
    cols = []; names = []
    for m in FULLSET:
        for thr in LOW_CANDS:
            cols.append(('low', m, thr)); names.append(f'{m} <= P{thr}')
        for thr in HIGH_CANDS:
            cols.append(('high', m, thr)); names.append(f'{m} >= P{thr}')
    ex6 = fwd_ex[6]; okr = np.isfinite(ex6) & np.any([np.isfinite(pcts[m]['60']) for m in FULLSET], axis=0)
    rc = None
    if okr.sum() >= 30:
        ot = np.where(okr)[0]; F = np.zeros((len(ot), len(cols)))
        for j, (sd, m, thr) in enumerate(cols):
            pc = pcts[m]['60'][ot]; sig = np.isfinite(pc) & ((pc <= thr) if sd == 'low' else (pc >= thr))
            F[:, j] = sig * (ex6[ot] if sd == 'low' else -ex6[ot])
        idx = stationary_bootstrap_idx(len(ot), B, main_block(6), rng)
        rc = reality_check(F, idx); rc['best'] = names[rc['best']]; rc['n_rules'] = len(cols); rc['n'] = int(len(ot))
        rc['note'] = 'Hiệu suất = tín hiệu x excess 6M (âm cho vùng cao), benchmark 0; H0: không quy tắc nào hơn benchmark'
    tests['reality_check'] = rc

    # block-length sensitivity cho bucket hiện tại (chỉ số chính, horizon 6)
    sens = {}
    for m in FULLSET:
        pc = pcts[m]['60']; cur_t = np.where(np.isfinite(pc))[0]
        if not len(cur_t):
            continue
        cb = int(bucket_index(pc[cur_t[-1]:cur_t[-1] + 1])[0])
        for mult in (0.5, 1, 2, 4):
            rows, _ = bucket_stats(pc, fwd[6], fwd_ex[6], 6, B, rng if m in BASE else rng_x, block=max(1, int(round(6 * mult))))
            r = rows[cb]
            sens.setdefault(m, {})[str(mult)] = {'block': max(1, int(round(6 * mult))), 'is_main': mult == BLOCK_MULT, 'lift_ci': r.get('lift_ci'), 'lift_rel_ci': r.get('lift_rel_ci'),
                                                  'med_ci': r.get('med_ci'), 'p': r.get('p')}
    tests['block_sensitivity'] = sens

    # ---- zone, known win
    zone = {m: zone_series(pcts[m]['60'], fwd[6], fwd_ex[6], 6) for m in FULLSET}
    known = {m: known_win(pcts[m]['60'], fwd[6], 6) for m in FULLSET}

    # ---- OOS: strategy + model
    oos = _oos(key, primary, pcts, rz, fwd, fwd_ex, px, didx, vni, mdates, T)
    tests['oos_r2_by_metric'] = None
    # ---- snapshot
    snap = _snapshot(primary, val, pcts, buckets, correction, sens, asof)

    # ---- fundamental
    roe = to_arr(mo['roe_ttm']) if mo.get('roe_ttm') else np.full(T, np.nan)
    g = to_arr(mo['eps_growth_yoy']) if mo.get('eps_growth_yoy') else np.full(T, np.nan)
    ey = to_arr(mo['ey']) if mo.get('ey') else np.full(T, np.nan)
    ms = pit_stats(ey, mdates, 60, MIN_OBS_PCT['60'])
    norm_ey = ey - ms['med']
    state = np.where(~np.isfinite(g), -1, np.where(g > 0.10, 2, np.where(g < -0.10, 0, 1)))
    cyc = {}
    for s, nm in ((2, 'eps_up'), (1, 'eps_flat'), (0, 'eps_down')):
        sel = (state == s) & np.isfinite(fwd[6]) & np.isfinite(fwd_ex[6]); n = int(sel.sum())
        cyc[nm] = {'n': n}
        if n >= 5:
            cyc[nm].update(med=np.median(fwd[6][sel]), win=(fwd[6][sel] > 0).mean(), med_ex=np.median(fwd_ex[6][sel]), win_rel=(fwd_ex[6][sel] > 0).mean())
    mc = to_arr(mo['mcap']) if mo.get('mcap') else None
    P = mc if mc is not None and np.isfinite(mc).sum() > 12 else px_m
    pe_pos = np.where(val['pe'] > 0, val['pe'], np.nan)
    lP = np.log(P); lpe = np.log(pe_pos); dP = np.diff(lP); dpe = np.diff(lpe)
    okA = np.isfinite(dP) & np.isfinite(dpe); dE = np.where(okA, dP - dpe, 0.0); dR = np.where(okA, dpe, 0.0)
    attr = {'dates': [str(d)[:7] for d in mdates[1:]], 'eps': np.cumsum(dE), 'rerating': np.cumsum(dR),
            'basis': 'log vốn hóa = log P/E + log lợi nhuận TTM; "eps" gồm cả thay đổi số cổ phiếu (phát hành); tháng thiếu P/E tính 0'}
    if dd.get('tr'):
        tr = to_arr(dd['tr'])[didx]; attr['div'] = np.cumsum(np.where(np.isfinite(np.diff(np.log(tr))) & np.isfinite(np.diff(np.log(px_m))), np.diff(np.log(tr)) - np.diff(np.log(px_m)), 0.0))
    fundamental = {'pb_roe': [[roe[t], val['pb'][t], str(mdates[t])[:7]] for t in range(T) if np.isfinite(roe[t]) and np.isfinite(val['pb'][t])],
                   'pe_growth': [[g[t], val['pe'][t], str(mdates[t])[:7]] for t in range(T) if np.isfinite(g[t]) and np.isfinite(val['pe'][t])],
                   'norm_ey': norm_ey, 'cycle': {'state': cyc, 'rule': 'eps_growth_yoy > +10% / trong ±10% / < -10%; thống kê excess 6M'}, 'attribution': attr}

    # ---- data quality + tried
    dq = dict(inp.get('data_quality') or {})
    warns = []
    first_pct = {m: (str(mdates[np.where(np.isfinite(pcts[m]['60']))[0][0]])[:7] if np.isfinite(pcts[m]['60']).any() else None) for m in FULLSET}
    warns.append(f'Percentile PIT 60T (60 tháng lịch trước t, đủ 60/60) chỉ có từ {first_pct}; phần lớn bucket quá ít quan sát/đợt trạng thái nên phân loại insufficient là bình thường.')
    warns.append('Quan sát forward return chồng lấn (tháng liền kề dùng chung cửa sổ): CI bootstrap dừng đồng thời với khối trung bình 2 x horizon, không phải mẫu không chồng lấn; số quan sát hiệu dụng ~ n / horizon nên CI vẫn có thể hẹp hơn thực tế.')
    warns.append('Lợi nhuận tính trên chỉ số giá (không gồm cổ tức); rổ là danh sách mã hiện tại nếu input ghi survivorship.')
    if tests.get('ar1') and tests['ar1'].get('half_life') is None:
        warns.append('AR(1) của log chỉ số chính có phi ngoài (0,1): không tính half-life.')
    wn = {}
    for m in FULLSET:
        pc_ = pcts[m]['60']; nv = int(np.isfinite(val[m]).sum()); npc = int(np.isfinite(pc_).sum())
        wn[m] = {'n_months_short_window': 0, 'min_obs': MIN_OBS_PCT['60'], 'obs_min_max': None, 'first': None, 'last': None,
                 'n_valid_months': nv, 'n_pct_months': npc, 'n_na_months': nv - npc}
    window_note = ("Percentile 'cửa sổ 60T' (PIT nghiêm ngặt) = vị trí mid-rank của giá trị tháng t trong đúng 60 tháng LỊCH trước t (không gồm t); cần giá trị tháng t hợp lệ "
                   f"và đủ 60/60 giá trị hợp lệ, thiếu thì N/A (N/M không bao giờ coi là 0): P/E có percentile ở {wn['pe']['n_pct_months']}/{wn['pe']['n_valid_months']} tháng hợp lệ, "
                   f"P/B ở {wn['pb']['n_pct_months']}/{wn['pb']['n_valid_months']}.")
    if primary not in BASE:
        window_note += f" Chỉ số chính {primary}: {wn[primary]['n_pct_months']}/{wn[primary]['n_valid_months']} tháng hợp lệ có percentile."
    window_note += ' Cửa sổ 36T, 120T (tối thiểu 60 giá trị) và expanding (tối thiểu 36) chỉ là độ nhạy.'
    dq['window_note'] = window_note; dq['min_obs_pct'] = dict(MIN_OBS_PCT); dq['short_window'] = wn
    dq['pit_percentile'] = {'rule': 'mid-rank, 60 tháng lịch trước t, không gồm t', 'window_months': 60, 'min_valid': MIN_OBS_PCT['60'], 'denominator': 60,
                            'sensitivity': {w: {'months': WIN_MONTHS[w], 'min_valid': MIN_OBS_PCT[w]} for w in ('36', '120', 'exp')}}
    warns.append(window_note)
    if stress:
        warns.append(f'Giai đoạn stress được gắn cờ ({len(stress)} tháng, {stress_note}) nhưng GIỮ trong kết quả chính; bản loại tháng cờ nằm ở sensitivity.no_covid.')
    # ---- vbt-3.1: giới hạn phương pháp hiển thị (Q-07, Q-12, Q-14, Q-15, Q-18)
    cg = inp.get('_coverage_gate') or {}
    if cg.get('applied') and cg.get('n_months_nulled'):
        warns.append(f"Độ phủ dữ liệu thấp: {cg['n_months_nulled']} tháng ({cg['first']} đến {cg['last']}) có coverage < {cg['min']:.0%} nên P/E, P/B = null; cửa sổ percentile 60T chứa tháng null cũng N/A (đòi đủ 60/60).")
    nc_arr = to_arr(mo['n_const']) if mo.get('n_const') else None
    if nc_arr is not None and np.isfinite(nc_arr).any():
        n_small = int((nc_arr < 5).sum())
        if n_small:
            warns.append(f'Rổ nhỏ: {n_small}/{int(np.isfinite(nc_arr).sum())} tháng có dưới 5 mã; rổ là danh sách mã hiện tại (survivorship), rà hệ thống mã hủy niêm yết mới có cho ngành Điện.')
    warns.append('Percentile PIT 60T dùng mid-rank trên 60 tháng trước t (không gồm t). Robust Z, percentile của tab Chu kỳ và Sector-Intelligence định nghĩa khác (gồm t hoặc đếm <=): không so trực tiếp, không coi là PIT nghiêm.')
    warns.append('Sharpe/Sortino dùng Rf = 0 và tiền mặt lãi 0%; chiến lược minh họa đã trừ phí, mua giữ và VN-Index không trừ phí.')
    if str(key).endswith('_wi'):
        warns.append(f'pe_norm nguồn Wi: lợi nhuận = vốn hóa / P/E chỉ khi P/E > 0 (bỏ năm lỗ) nên lợi nhuận bình quân cao hơn và pe_norm thấp hơn chuỗi dashboard; ngưỡng N/M {PE_NM_MAX} tùy ý.')
    dq['engine_warnings'] = warns
    tried = [f'window {w}' for w in WINDOWS] + [f'horizon {h}M' for h in H_LIST] + \
        [f'ngưỡng thấp P{x}' for x in LOW_CANDS] + [f'ngưỡng cao P{x}' for x in HIGH_CANDS] + \
        ['bucket edges ' + str(EDGES), f'bootstrap B={B}, block = 2 x horizon (độ nhạy x0,5, x1, x2, x4 horizon)', 'universe full và liquid (chỉ cửa sổ 60)',
         'bucket cửa sổ 36/120/exp chỉ horizon 6 và 12 (giảm kích thước)', 'logistic L2 lambda=1 cố định (không dò)',
         'chiến lược: chọn ngưỡng thấp trong train theo max lift_rel, n>=15; expanding (chính) và rolling 120',
         'zone: ngưỡng validated trên dữ liệu đến t, Bonferroni theo số ứng viên', (f'chỉ số chính = {primary} (hồ sơ SECTOR_PROFILES đăng ký 10/12/2026 SAU output 09/12/2026; hồ sơ trích kết quả kiểm định nên chỉ số có thể đã chọn sau khi nhìn kết quả: primary_informed_by_outcomes)' if prof['informed_by_outcomes'] else f'chỉ số chính = {primary} (hồ sơ SECTOR_PROFILES đăng ký 10/12/2026 theo logic kinh tế; hồ sơ không trích kết quả backtest nhưng đăng ký sau output 09/12/2026)'),
         'hồi quy M1 (ret ~ rz chỉ số chính), M2 (excess ~ rz_pe + rz_pb + mom12), HAC lag=h', 'quantile regression 10/25/50/75/90 trên percentile 60T',
         'event study 4 regime: P<=10, P<=20, P>=80, P>=90', 'ma trận P/E x P/B 5x5 theo quintile percentile 60T']
    tests['tried'] = tried
    tests['multiple'] = multiple

    cfg = dict(CONFIG); cfg['primary_metric'] = primary; cfg['default_valuation'] = primary; cfg['units'] = {'prob': 'fraction', 'ret': 'fraction', 'pct': 'percent'}; cfg['bootstrap'] = dict(CONFIG['bootstrap'], B=B)
    cfg['min_obs_pct'] = dict(MIN_OBS_PCT)
    cfg['horizon_rule'] = 'forward h tháng chỉ đủ kỳ khi có phiên >= ngày vào + h tháng (lịch); ngược lại pending, không điền số'
    cfg['win_rel_rule'] = 'win_rel/excess chỉ tính trên quan sát có cả lợi suất ngành lẫn VN-Index; thiếu VN-Index thì loại khỏi mẫu (trigger: status no_benchmark, đếm riêng)'
    cfg['pe_norm_rule'] = f'P/E chuẩn hóa > {PE_NM_MAX} (mẫu số < {100 / PE_NM_MAX:.1f}% vốn hóa) coi là N/M'
    cfg['primary_reason'] = prof['primary_reason']
    cfg['primary_informed_by_outcomes'] = prof['informed_by_outcomes']
    cfg['primary_informed_note'] = ('primary_reason trích số liệu kết quả kiểm định (Spearman/rho/H4...) nên lựa chọn chỉ số chính có thể đã nhìn kết quả; họ Holm chỉ gồm chỉ số chính đã chọn, chưa gồm việc chọn giữa pe/pb/pe_norm/pb_resid; bậc bằng chứng tối đa Mô tả.' if prof['informed_by_outcomes'] else None)
    if prof['primary_reason']:
        cfg['primary_metric_reason'] = prof['primary_reason']          # tên cũ, giữ cho tương thích
    cfg['descriptive_only'] = prof['descriptive_only']; cfg['universe_notes'] = prof['universe_notes']
    cfg['profile_declared'] = prof['declared']
    if primary != primary_requested:
        cfg['primary_metric_requested'] = primary_requested
        cfg['primary_metric_fallback'] = f'chuỗi {primary_requested} không có hoặc dưới {MIN_OBS_PCT["60"]} tháng hữu hạn trong input; dùng {primary} như quy ước cũ'
    cfg['metric_scope'] = {m: ('primary' if m == primary else 'base' if m in BASE else 'std' if m in STD else 'ex_top1') for m in METS}
    cfg['excluded_periods'] = None            # vbt-3.0: không loại giai đoạn nào khỏi kết quả chính
    cfg['stress_flags'] = {'months': sorted(stress), 'source': stress_note, 'in_main_results': True,
                           'rule': 'cờ giai đoạn stress (vd Covid) chỉ để mô tả và độ nhạy sensitivity.no_covid; tháng có cờ vẫn nằm trong percentile, bucket, trigger và ngưỡng chính'} if stress else None
    cfg['methodology_version'] = METHODOLOGY
    cfg['targets'] = {'basis': 'NAV theo chỉ số giá đóng cửa (không gồm cổ tức); W(0)=1, trừ phí mua 0,15%; phí bán 0,15% + thuế 0,1% chỉ trừ tại h; VN-Index cùng quy tắc chi phí',
                      'rnet': 'R_net = W(h)/W(0) - 1', 'excess': 'excess net = R_net ngành - R_net VN-Index, là HIỆU lợi suất (điểm phần trăm), không dùng tỷ số (1+Rs)/(1+Rb)-1',
                      'p_rel': 'P(excess net > 0)', 'p_abs': 'P(R_net > 0), tách biệt với p_rel',
                      'mae': 'MAE = min_{0<=u<=h} (W(u)/W(0) - 1), đáy so với NAV vào (net phí mua; u<h chưa trừ phí bán); MAE theo đóng cửa (không có giá trong ngày)',
                      'p_down': 'p_down{10,15,20} = P(MAE < -d), d = 10/15/20% báo cả ba, không chọn d làm mục tiêu kiểm định chính',
                      'mdd': 'MDD (đỉnh-đáy trong kỳ, mdd_med trong correction) là chỉ tiêu khác MAE', 'incomplete': 'đường chưa đủ h tháng = chưa hoàn tất, không gán 0',
                      'size': 'mean_win = lợi suất net trung bình khi thắng; mean_loss = khi thua; mean_ex_net/med_ex_net = excess net trung bình/trung vị',
                      'legacy_keys': 'win, win_rel, mean, med, med_ex... giữ nguyên nghĩa cũ (lợi suất giá gộp, chưa trừ chi phí)'}
    cfg['buckets_scope'] = ('chỉ số chính, P/E, P/B: cửa sổ 60 mọi horizon (full + liquid nếu có), cửa sổ 36/120/exp horizon 6 và 12 (full); '
                            'pe_norm, pb_resid (khi không là chỉ số chính): cửa sổ 60 mọi horizon (full), correction horizon 6, không scatter/qreg/event study/zone; '
                            'pe_ex_top1, pb_ex_top1: cửa sổ 60, horizon 6 và 12 (giảm độ phân giải để giữ kích thước file); '
                            'series.roll của pe_norm/pb_resid phụ chỉ có cửa sổ 60 và 4 khóa med, p20, p80, pct; của ex_top1 chỉ med, pct')

    series = {'dates': [str(d)[:7] if False else str(d) for d in mdates], 'pe': val_raw['pe'], 'pb': val_raw['pb'],
              'ey': to_arr(mo['ey']) if mo.get('ey') else None, 'pe_pos': to_arr(mo['pe_pos']) if mo.get('pe_pos') else None,
              'pe_median': to_arr(mo['pe_median']) if mo.get('pe_median') else None,
              'roll': {m: {w: {k: v for k, v in roll[m][w].items() if m in FULLSET or k in (('med', 'pct') if m.endswith('_ex_top1') else ('med', 'p20', 'p80', 'pct'))} for w in wins(m)} for m in METS},
              'rz': rz, 'z': zz, 'zone': {m: list(zone[m]) for m in zone}, 'known_win6': known,
              'fwd': {str(h): fwd[h] for h in H_LIST}, 'fwd_ex': {str(h): fwd_ex[h] for h in H_LIST}, 'px': px_m, 'vni': vni_m}
    for k in ('loss_ratio', 'loss_mcap_ratio', 'neg_equity_mcap_ratio', 'roe_agg', 'pe_norm', 'pe_norm_cov', 'pb_resid', 'pb_resid_r2', 'pb_just', 'pe_rel', 'pb_rel'):
        if mo.get(k) is not None:
            a = to_arr(mo[k])
            series[k] = np.where(a > PE_NM_MAX, np.nan, a) if k == 'pe_norm' else a
    for k in METS:
        if k.endswith('_ex_top1'):
            series[k] = val_raw[k]
    series['excluded'] = []                                    # không còn tháng bị loại; cờ stress ở stress_months (chỉ mô tả)
    series['stress_months'] = sorted(stress)
    out = {'window_note': window_note, 'schema': 1, 'key': key, 'label': inp.get('label'), 'methodology_version': METHODOLOGY, 'built_at': built_at, 'asof': asof, 'config': cfg,
           'sources': inp.get('sources'), 'snapshot': snap, 'series': series, 'buckets': buckets, 'correction': correction, 'scatter': scatter,
           'qreg': qreg, 'joint': joint, 'event_study': event, 'oos': oos, 'tests': tests, 'fundamental': fundamental, 'data_quality': dq}
    for k in ('methods', 'metric_catalog'):
        if inp.get(k) is not None:
            out[k] = inp[k]
    ex_ids = [k for k in METS if k.endswith('_ex_top1')]
    if ex_ids:
        labels = {'pe_ex_top1': 'P/E bỏ mã lớn nhất', 'pb_ex_top1': 'P/B bỏ mã lớn nhất'}
        cat = [dict(c) for c in (out.get('metric_catalog') or [])]
        for k in ex_ids:
            nv = int(np.isfinite(val_raw[k]).sum())
            cat.append({'id': k, 'label': labels[k], 'available': nv >= MIN_OBS_PCT['60'], 'why_not': None if nv >= MIN_OBS_PCT['60'] else f'Chỉ {nv} tháng hợp lệ',
                        'caveat': f"Bỏ mã vốn hóa lớn nhất ({gate['ticker_now']}, {gate['now']:.0%} hiện tại) tại mỗi tháng; tháng còn < 3 mã = null"})
        out['metric_catalog'] = cat
        if isinstance(out.get('methods'), list):
            out['methods'] = list(out['methods']) + [{'id': 'ex_top1', 'label': 'P/E, P/B bỏ mã lớn nhất',
                'formula': 'Σ vốn hóa / Σ LNST TTM (hoặc VCSH) của rổ sau khi bỏ mã có vốn hóa lớn nhất tại chính tháng t',
                'normalization': 'cùng PIT với P/E, P/B tổng hợp (mã bỏ chọn theo vốn hóa tại t, không nhìn tương lai)',
                'limits': 'Còn < 3 mã sau khi bỏ -> null. Chỉ tạo khi mã lớn nhất >= 40% vốn hóa tháng cuối hoặc >= 50% ở hơn 12 tháng; rổ nhỏ nên nhiễu.'}]
    dqo = out['data_quality']; conc = dict(dqo.get('concentration') or {})
    if gate['ticker_now'] is not None:
        conc.update(top1_ticker_now=gate['ticker_now'], top1_share_now=round(gate['now'], 4), top1_by_month=gate['by_month'])
    dqo['concentration'] = conc
    dqo['ex_top1'] = {'created': bool(ex_ids), 'metrics': ex_ids, 'rule': f'tạo khi mã lớn nhất >= {TOP1_NOW:.0%} vốn hóa tháng cuối hoặc >= {TOP1_LONG:.0%} ở hơn {TOP1_LONG_MONTHS} tháng',
                      'share_now': None if gate['now'] is None else round(gate['now'], 4), 'months_ge_50pct': gate['months_ge50'],
                      'resolution': 'bucket cửa sổ 60, horizon 6 và 12; không correction/scatter, series.roll rút gọn (giữ kích thước file)',
                      'why_not': None if ex_ids else ('input chưa có top1_mcap_share/pe_ex_top1' if mo.get('pe_ex_top1') is None or gate['now'] is None else 'mã lớn nhất không đủ chi phối theo quy tắc')}
    # ---- v2: trigger, ngưỡng, mô hình, chiến lược, attribution (module riêng; lỗi không làm hỏng phần v1)
    try:
        import valuation_triggers as vt
        extra = {}
        for k in ('pe_norm', 'pb_resid', 'pe_rel', 'pb_rel'):
            if mo.get(k) is None:
                continue
            a = to_arr(mo[k])
            if k == 'pe_norm':
                a = np.where(a > PE_NM_MAX, np.nan, a)
            a = np.where(exm, np.nan, a)
            if np.isfinite(a).sum() >= 48 or k == primary:
                extra[k] = a
        pc2 = {'pe': pcts['pe']['60'], 'pb': pcts['pb']['60']}
        for k, a in extra.items():
            pc2[k] = pit_stats(a, mdates, 60, MIN_OBS_PCT['60'])['pct']
        ctx = {'key': key, 'primary': primary, 'mdates': mdates, 'T': T, 'didx': didx, 'dates': dates, 'px': px, 'vni': vni, 'px_m': px_m, 'vni_m': vni_m,
               'tr_m': to_arr(dd['tr'])[didx] if dd.get('tr') else None, 'val': val, 'pcts': pc2, 'fwd': fwd, 'fwd_ex': fwd_ex, 'path': path, 'hit': hit,
               'cens': cens, 'h_ok': h_ok, 'h_excl': h_excl, 'net': net, 'roe': roe, 'eps_g': g, 'mcap': to_arr(mo['mcap']) if mo.get('mcap') else px_m,
               'n_const': to_arr(mo['n_const']) if mo.get('n_const') else None,
               'top1': to_arr(mo['top1_mcap_share']) if mo.get('top1_mcap_share') else None, 'seed': seed, 'B': B}
        out.update(vt.build_v2(ctx))
        if prof['descriptive_only'] and isinstance(out.get('evidence'), dict):   # hồ sơ ngành: chỉ mô tả, không gắn lớp bằng chứng kiểm định nào
            ev = out['evidence']
            ev['class_computed'] = ev.get('class'); ev['class'] = 'Descriptive Only'; ev['descriptive_only'] = True
            ev['reasons'] = ['Hồ sơ ngành khai báo descriptive_only: chuỗi chỉ dùng để mô tả, không xếp lớp bằng chứng kiểm định '
                             f"(lớp tính theo quy tắc chung: {ev.get('class_computed')}; lớp từng loại trigger giữ trong triggers.by_type)."] + list(ev.get('reasons') or [])
    except Exception as e:  # noqa: BLE001
        import sys
        import traceback
        traceback.print_exc(file=sys.stderr)
        out['data_quality'] = dict(out['data_quality'], v2_error=f'{type(e).__name__}: {e}')
    # ---- vbt-3.0: PIT, hao hụt mẫu, độ nhạy stress, thang bằng chứng, vai trò đa kiểm định
    pit = (inp.get('data_quality') or {}).get('pit')
    pit = dict(pit) if isinstance(pit, dict) and pit.get('grade') in (1, 2, 3) else {'grade': 3, 'reason': 'chưa phân loại'}
    out['data_quality']['pit'] = pit
    if inp.get('_coverage_gate'):
        out['data_quality']['coverage_gate'] = inp['_coverage_gate']
    om = (oos.get('model') or {}); oos_n = int(om.get('n') or 0)
    train_n = int(om.get('train_n') or 0)
    n_sig = len((out.get('triggers') or {}).get('events') or [])
    out['sample_attrition'] = sample_attrition(mdates, val[primary], px_m, vni_m, pcts[primary]['60'], rz[primary], fwd_ex, net[6][2], oos_n, train_n, n_sig)
    nc = no_covid_sensitivity(mdates, stress, pcts[primary]['60'], (fwd[6], fwd_ex[6]), net[6], B, np.random.default_rng(seed + 31337), primary)
    if nc:
        out['sensitivity'] = {'no_covid': nc}
    apply_ladder(out, pit['grade'], prof['descriptive_only'], prof['informed_by_outcomes'])
    mt = out.setdefault('multiple_testing', {})
    mt['roles'] = {'confirmatory': 'Holm', 'exploratory': 'BH', 'winner_search': 'Reality Check'}
    mt['roles_note'] = ('Holm: họ xác nhận nhỏ đã ghi trước (phương pháp chính duy nhất cho kết luận xác nhận); BH/BY: bảng thăm dò; Reality Check: chỉ cho tìm quy tắc thắng trong nhiều quy tắc. '
                        'Không báo nhiều hiệu chỉnh rồi chọn kết quả đẹp.')
    out['tests']['diagnostics_note'] = 'Stambaugh, ADF, KPSS, AR(1), Bai-Perron là CHẨN ĐOÁN đặc tính chuỗi, không phải bộ sửa lỗi đa kiểm định chung.'
    for k in ('stambaugh_bias', 'adf', 'kpss'):
        if isinstance(out['tests'].get(k), dict):
            out['tests'][k]['role'] = 'chẩn đoán'
    res = clean(out)
    run_models_hook(res, inp)
    res['config']['universe_notes'] = list(prof['universe_notes'])      # clean() bỏ khóa rỗng; các khóa hồ sơ luôn có mặt
    res['config']['primary_reason'] = prof['primary_reason']
    return res



def run_models_hook(res, inp):
    """Hook mô-đun D (models2, policy): thiếu hàm hoặc lỗi thì ghi v2_errors, không làm hỏng phần còn lại.
    Gọi lại sau khi gắn series.cycle (valuation_cycle_join.attach) để M-RSVC có pha chu kỳ (vbt-3.1, Q-03); sau đó cập nhật hao hụt mẫu từ models2 (Q-08)."""
    for _mod, _fn, _key in (('valuation_models', 'build_models2', 'models2'), ('valuation_policy', 'build_policy', 'policy')):
        try:
            _m = __import__(_mod)
            _f = getattr(_m, _fn, None)
            if _f is None:
                continue
            _r = _f(res, inp)
            if _r is not None:
                res[_key] = clean(_r)
            res.get('v2_errors', {}).pop(_key, None)
        except ModuleNotFoundError as e:
            if getattr(e, 'name', None) != _mod:
                res.setdefault('v2_errors', {})[_key] = str(e)
        except Exception as e:  # noqa: BLE001
            res.setdefault('v2_errors', {})[_key] = str(e)
    if not res.get('v2_errors'):
        res.pop('v2_errors', None)
    attrition_from_models2(res)
    return res


def attrition_from_models2(res):
    """Q-08: số điểm OOS/train của sample_attrition lấy từ models2 (mục tiêu `rel`, h=6) thay vì mô hình logistic legacy.
    train = số nhãn hoàn tất tại lần fit đầu của M0 trừ phần validation nội bộ chọn lambda; validation = 30% nhãn cuối của train (tối thiểu 8) tại lần fit đầu;
    test = số điểm dự báo OOS duy nhất (hợp mọi mô hình của mục tiêu rel). Không có models2 thì giữ số legacy."""
    a = res.get('sample_attrition'); m2 = res.get('models2')
    if not isinstance(a, dict) or not isinstance(m2, dict):
        return
    tg = (m2.get('targets') or {}).get('rel') or {}
    n_test = tg.get('n_forecast_points_unique')
    m0 = next((m for m in tg.get('models') or [] if m.get('id') == 'M0'), None)
    if n_test is None or not m0 or m0.get('n_train_first') is None:
        return
    n_tr = int(m0['n_train_first']); nv = max(8, int(round(0.3 * n_tr)))
    a['split'] = {'train': max(0, n_tr - nv), 'validation': nv, 'test': int(n_test)}
    a['oos_points_unique'] = int(n_test)
    d = a.setdefault('definitions', {})
    d['split'] = ('walk-forward mở rộng của models2 (mục tiêu rel, h=6): tại lần fit đầu, train + validation = nhãn hoàn tất (validation = 30% nhãn cuối, tối thiểu 8, dùng chọn lambda ridge), '
                  'test = số thời điểm dự báo OOS duy nhất; nguồn models2, không phải mô hình logistic legacy')
    d['oos_points_unique'] = 'số thời điểm dự báo ngoài mẫu duy nhất của models2 (mục tiêu rel, h=6)'


def _snapshot(primary, val, pcts, buckets, correction, sens, asof):
    out = {'window': 60, 'primary_metric': primary}
    by = {}
    for m in [m for m in buckets if m in correction and '6' in correction[m]]:
        pc = pcts[m]['60']; ok = np.where(np.isfinite(pc))[0]
        d = {}
        if len(ok) and ok[-1] == len(pc) - 1:
            t = ok[-1]; k = int(bucket_index(pc[t:t + 1])[0])
            row = buckets[m]['60']['6']['full'][k]
            crow = correction[m]['6']['rows'][k]
            d = {'v': val[m][t], 'pct': pc[t], 'bucket': row['b'], 'win6': row.get('win'), 'win6_base': row.get('base'), 'win6_ci': row.get('win_ci'),
                 'rel6': row.get('win_rel'), 'rel6_base': row.get('base_rel'), 'med6': row.get('med'), 'med6_ci': row.get('med_ci'),
                 'corr15': (crow.get('entry') or {}).get('15'), 'corr15_base': ((crow.get('base') or {}).get('entry') or {}).get('15'),
                 'n': row.get('n'), 'ep': row.get('ep'), 'reliability': row.get('rel')}
        by[m] = d
    p = by.get(primary) or {}
    out['pe_val'] = (by.get('pe') or {}).get('v'); out['pb_val'] = (by.get('pb') or {}).get('v')
    for k in ('win6', 'win6_base', 'win6_ci', 'rel6', 'rel6_base', 'med6', 'med6_ci', 'corr15', 'corr15_base', 'reliability'):
        out[k] = p.get(k)
    out['pe_pct'] = (by.get('pe') or {}).get('pct'); out['pb_pct'] = (by.get('pb') or {}).get('pct')
    out['bucket_pe'] = (by.get('pe') or {}).get('bucket'); out['bucket_pb'] = (by.get('pb') or {}).get('bucket')
    out['pe'] = out.pop('pe_val'); out['pb'] = out.pop('pb_val')
    out['by_metric'] = {'pe': None, 'pb': None}
    for m, d in by.items():                      # pe_norm, pb_resid (chỉ số chính hoặc phụ): cùng cấu trúc với snapshot gốc
        if m not in ('pe', 'pb') and d:
            out['by_metric'][m] = d
    return out


def _oos(key, primary, pcts, rz, fwd, fwd_ex, px, didx, vni, mdates, T, h=6):
    cfg = CONFIG['oos']; out = {'rules': CONFIG['strategy']['rule'], 'scheme': {'train_min': cfg['train_min'], 'test': cfg['test'], 'refit': 'Q', 'purge': h}}
    pc = pcts[primary]['60']; ex = fwd_ex[h]
    res = {}
    for name, roll in (('expanding', None), ('rolling120', 120)):
        sig = np.full(T, np.nan); start = None; thr = None
        for t in range(T):
            lo = 0 if roll is None else max(0, t - roll)
            tr = np.isfinite(pc) & np.isfinite(ex) & (np.arange(T) <= t - h) & (np.arange(T) >= lo)
            if tr.sum() < cfg['train_min']:
                continue
            if start is None:
                start = t
            if (t - start) % 3 == 0:
                thr = select_threshold(pc, ex, t, h, lo)
            sig[t] = 1.0 if (thr is not None and np.isfinite(pc[t]) and pc[t] <= thr) else 0.0
        res[name] = (sig, start)
    start = res['expanding'][1]
    if start is None or start >= T - 3:
        out['note'] = 'Không đủ lịch sử cho walk-forward (train_min 60 quan sát có nhãn hoàn tất + purge); không có số OOS.'
        out['model'] = {'show': False, 'reason': 'insufficient_history'}
        return out
    d0 = didx[start]; vni_d = vni
    r_s, pos, cost, _ = simulate_strategy(px, didx, res['expanding'][0], start)
    px_ret = np.zeros(len(px)); px_ret[1:] = np.where(np.isfinite(px[1:]) & np.isfinite(px[:-1]), px[1:] / px[:-1] - 1, 0.0)
    r_bh = px_ret[d0 + 1:]
    vr = np.zeros(len(vni_d)); vr[1:] = np.where(np.isfinite(vni_d[1:]) & np.isfinite(vni_d[:-1]), vni_d[1:] / vni_d[:-1] - 1, 0.0)
    r_v = vr[d0 + 1:]
    metrics = {'strat': metrics_from_returns(r_s, pos, cost), 'bh': metrics_from_returns(r_bh), 'vni': metrics_from_returns(r_v)}
    if res['rolling120'][1] is not None:
        r2, p2, c2, _ = simulate_strategy(px, didx, res['rolling120'][0], res['rolling120'][1])
        metrics['strat_roll120'] = metrics_from_returns(r2, p2, c2); metrics['strat_roll120']['start'] = str(mdates[res['rolling120'][1]])
    out['metrics'] = metrics
    ms = np.arange(start, T)
    di = didx[ms] - (d0 + 1); di = np.clip(di, 0, len(r_s) - 1)
    ws = np.cumprod(1 + r_s); wb = np.cumprod(1 + r_bh); wv = np.cumprod(1 + r_v)
    out['wealth'] = {'dates': [str(mdates[m]) for m in ms], 'strat': 100 * ws[di], 'bh': 100 * wb[di], 'vni': 100 * wv[di]}
    out['dd'] = {'strat': ws[di] / np.maximum.accumulate(ws[di]) - 1, 'bh': wb[di] / np.maximum.accumulate(wb[di]) - 1}
    rolling = []
    for i in range(len(ms)):
        j = i - 12
        rolling.append(None if j < 0 else (ws[di[i]] / ws[di[j]] - 1) - (wb[di[i]] / wb[di[j]] - 1))
    out['rolling_ex'] = rolling
    out['start'] = str(mdates[start]); out['threshold_last'] = None
    # model logistic
    feats = np.column_stack([pcts['pe']['60'] / 100, pcts['pb']['60'] / 100]); y = np.where(np.isfinite(ex), (ex > 0).astype(float), np.nan)
    p, b, st = walk_forward_model(feats, y, h, cfg['train_min'])
    ev = np.isfinite(p) & np.isfinite(y)
    tr_n = int((np.isfinite(feats).all(1) & np.isfinite(y) & (np.arange(T) <= st - h)).sum()) if st is not None else 0   # nhãn hoàn tất trước điểm OOS đầu tiên
    if ev.sum() >= 12:
        pp = np.clip(p[ev], 1e-4, 1 - 1e-4); bb = np.clip(b[ev], 1e-4, 1 - 1e-4); yy = y[ev]
        br = float(((pp - yy) ** 2).mean()); bbr = float(((bb - yy) ** 2).mean())
        ll = float(-(yy * np.log(pp) + (1 - yy) * np.log(1 - pp)).mean()); bl = float(-(yy * np.log(bb) + (1 - yy) * np.log(1 - bb)).mean())
        out['model'] = {'brier': br, 'logloss': ll, 'auc': auc_score(pp, yy), 'base_brier': bbr, 'base_logloss': bl, 'calib': calibration(pp, yy),
                        'n': int(ev.sum()), 'train_n': tr_n, 'show': True, 'beats_baseline': bool(br < bbr and ll < bl)}   # vbt-3.1: luôn hiển thị, kể cả khi thua baseline (nhãn beats_baseline)
    else:
        out['model'] = {'show': False, 'reason': 'insufficient_oos_obs', 'n': int(ev.sum()), 'train_n': tr_n}
    out['oos_r2'] = {m: oos_r2(rz[m], fwd[h], h, cfg['train_min']) for m in rz}
    return out
