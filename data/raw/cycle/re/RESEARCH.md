# RESEARCH Bất động sản dân cư (key re) - 10/12/2026

**Chuỗi kinh tế.** Lãi suất/tín dụng/pháp lý dự án (driver) -> số căn đủ điều kiện bán, mở bán, giao dịch (volume) cùng giá bán -> doanh thu chỉ ghi nhận khi BÀN GIAO (VAS), nên lợi nhuận trễ 4-8 quý so với bán hàng -> biên (giá đất, chi phí xây, lãi vay vốn hóa) -> LNST -> dòng tiền (tiền người mua trả trước, trái phiếu đáo hạn) -> cổ phiếu. Người trả tiền: hộ gia đình (vay mua nhà, lãi suất huy động/cho vay) và nhà đầu tư đầu cơ; chủ đầu tư trả nợ bằng tiền bán hàng, TPDN và tín dụng. Biến đổi trước: lãi suất, pháp lý/cấp phép, tín dụng BĐS, tiền cọc/trả trước (leading); giao dịch, hấp thụ (coincident); doanh thu bàn giao, LNST, hoàn thành, nợ trái phiếu chậm trả (lagging). Cổ phiếu BĐS đi trước lợi nhuận 2-4 quý và rất nhạy lợi suất TPCP/lãi suất, thanh khoản. Phân biệt chu kỳ kinh doanh (bán hàng) / lợi nhuận (bàn giao, lệch pha) / giá cổ phiếu (kỳ vọng).

**Chỉ báo đề xuất** (data/raw/cycle/re/series/, nguồn, phủ, trạng thái):
- re_credit_bds_yoy (leading, +, M, trễ 40d; NHNN/Wi 75930; 2022-01..2026-09; proxy: nhóm "dịch vụ khác", không có tín dụng BĐS riêng).
- re_eligible_q (leading, +, Q, 45d; Bộ XD/Wi 75032; 2019Q3..2026Q2, thiếu 2025Q4; partial).
- re_permit_q (leading, +, Q; Wi 74973; 2019Q3..2025Q2; Q2/2026=103.205 nghi lỗi nên loại; partial).
- re_customer_prepay (leading, +, Q, 45-90d; BCTC 11 mã/VNDirect; 2023Q1..2026Q3; thiếu trước 2023 trong file hiện có; actual).
- re_gov_yield10y (leading, -, M; HNX; chỉ 2024-01..2026-09 trong repo, cần kéo dài về 2015); re_refi_rate (2023-06..; partial).
- re_txn_q (coincident, +, Q, 45d; Bộ XD/Wi 75017; 2019Q3..2026Q2; partial, 2 quý số nghi ước bị loại).
- re_bond_issuance / re_bond_principal_due / re_bond_ontime_ratio (coincident; HNX; 2018-01..2026-10/11); re_bond_late_debt (lagging, -; từ 2022 khi HNX ghi nhận; partial); re_fdi_registered_m (coincident, nhiễu, 2018-01..2026-09); re_gdp_re_q (coincident, 2011Q4..2026Q3, YoY).
- re_completed_q (lagging, Q, 2019Q3..2026Q2).

**Chỉ báo điều khiển pha (op) đề xuất:** re_txn_q (YoY 4 quý, coincident, phủ nhiều nhất) làm chuỗi vận hành; hướng d = thay đổi tăng trưởng; chỉ báo dẫn dắt xác nhận: tín dụng "dịch vụ khác" YoY + lợi suất 10 năm + số căn đủ điều kiện bán. Nếu cần chuỗi tháng thì dùng re_bond_issuance làm vận hành thay thế (tháng, nhưng là tài trợ chứ không phải bán hàng). Xác nhận lợi nhuận: doanh thu/LNST quý của 11 mã (data/re-financials.json, 2019Q1..2026Q3).

**Phân ngành + mã (data/re-financials.json):** mega VHM, NVL (2 mã); urban KDH, NLG, DXG, AGG (4); prov PDR, DIG, CEO, TCH, NTL (5); lease VRE (1); broker DXS (1). Chỉ đủ >=3 mã: urban và prov, nhưng mô hình kinh doanh giống nhau (bán dự án, bàn giao). Đề xuất MỘT nhóm "BĐS dân cư" 11 mã (VHM...NTL, loại VRE=bán lẻ cho thuê và DXS=môi giới vì mô hình khác; DXS/VRE giữ ngoài). Phân Bắc/Nam không đủ mã. NVL, PDR, TCH... lệch pha do tái cấu trúc nợ, cần đánh dấu ngoại lệ lợi nhuận. WiData ratio sector 160 (BĐS dân cư, 725 điểm P/E-P/B từ 2024-01) có sẵn trong data/realestate-public-data.json.

**Mode:** cycle (nhạy lãi suất/tín dụng/pháp lý, biến động mạnh 2021-2026: đỉnh giao dịch 2022Q2, đáy 2023, hồi 2024-25), nhưng lợi nhuận trễ bàn giao nên pha lợi nhuận khác pha bán hàng.

**Lỗ hổng/blocker:** (1) NHNN không công bố tín dụng BĐS riêng, chỉ proxy "dịch vụ khác"; (2) chuỗi Bộ XD quý ngắn (từ 2019Q3), thiếu quý và có outlier; (3) không có lãi suất cho vay mua nhà theo tháng; mới có lãi suất huy động 12T (Wi 202886, daily, chưa chép) và tái cấp vốn từ 2023-06; (4) lợi suất TPCP 10Y trong repo chỉ từ 2024; (5) chưa có giá sơ cấp/thứ cấp, hấp thụ (CBRE/DKRA/Savills trong data/realestate-market/*.json là bán định lượng theo quý, nguồn báo chí, từng thành phố, lịch sử ngắn); (6) customer_prepay chỉ 2023Q1 trở đi; (7) chưa tải 75847 (tín dụng tổng YoY) và 75931.

**Câu hỏi phương pháp:** có dùng chuỗi Bộ XD quý ngắn (~27 điểm) làm op và chấp nhận kiểm định yếu không (verdict insufficient), hay op = tín dụng + trái phiếu tháng? Cách xử lý doanh nghiệp tái cấu trúc nợ trong backtest. Pha lợi nhuận tính theo bàn giao nên cần độ trễ 4-8 quý khi kiểm định.

## Quyết định (agent cấu hình, 10/12/2026)
- **Chuỗi điều khiển pha (op):** dư nợ tín dụng nhóm "dịch vụ khác" (WiData 75930, tháng, 2015-01..2026-09; đã kéo dài từ 2022 về 2015 và ghi `series/re_credit_other_level.json`). Lý do: chuỗi quý Bộ XD không dùng được làm op vì (a) builder cần chuỗi tháng; (b) giao dịch có bước nhảy phạm vi x4 giữa 2021Q2 và 2021Q3, hai quý trùng 121.000 bị loại, chỉ còn 13 quý YoY sạch < 16; (c) tương quan thăm dò với doanh thu/LNST 11 mã đảo dấu theo lag. Tín dụng có 27 quý trùng BCTC, corr 0,57-0,67 ở lag ~6 tháng. Là proxy (không phải tín dụng BĐS riêng). Trái phiếu BĐS làm chỉ báo, không làm op (là tài trợ, nhiễu, thiếu 6 tháng).
- **Chế độ cycle**, lag 3 / confirm 3 / band_g 3% / band_d 1%. Tín dụng luôn tăng dương nên chỉ xuất hiện Mở rộng/Giảm tốc (không có Phục hồi/Suy giảm); đây là chu kỳ tín dụng, không phải chu kỳ lợi nhuận.
- **Lag kiểm định** theo giả thuyết bàn giao trễ 4-8 quý: chỉ báo dẫn dắt (tín dụng, căn đủ điều kiện, giao dịch) lag 6-24 tháng; người mua trả trước 3-24; phát hành TPDN 3-18; lợi suất 0-18; đồng pha/trễ 0-6. Nhãn role là giả thuyết, validation quyết định. p đã nhân số lag thử, Holm trên toàn bộ.
- **Một view 11 mã** (VHM, NVL, KDH, NLG, DXG, AGG, PDR, DIG, CEO, TCH, NTL); loại VRE, DXS. Ngoại lệ lợi nhuận NVL, PDR, DIG, NTL ghi ở `CONFIG['fin_exceptions']` và `data_quality.notes`; VHM chi phối tổng LNST (top_share trong bảng quý).
- **Loại giữ nguyên:** giao dịch Q3/2023, Q3/2024 (121.000), cấp phép Q2/2026 (103.205), giao dịch 2019Q3-2021Q2 (phạm vi), phát hành TPDN 2026-10 (chưa chốt).
- **Chưa làm được:** lợi suất TPCP 10Y trước 2024 (cần kéo `bonds_gov_yield_curve` 234526 về 2015, dữ liệu ngày lớn); lãi suất cho vay mua nhà; giá/hấp thụ sơ cấp; chưa dùng cấp phép (spike nghi lỗi 2019Q3, 2020Q3) và re_completed_q, re_customer_prepay (ngắn hơn adv_customers từ BCTC).
