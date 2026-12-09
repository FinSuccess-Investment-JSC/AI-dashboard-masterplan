# Hóa chất (xút-clo) — nghiên cứu chu kỳ (10/12/2026)

## Chuỗi kinh tế
Cầu công nghiệp (dệt, nhôm-alumina, giấy, xử lý nước, hóa chất, thực phẩm) + giá xút TQ/khu vực -> sản lượng/giá bán xút (CSV, HVT) -> biên gộp = giá xút - giá điện (khoảng 50% giá thành, ~2.200-2.500 kWh/t NaOH) và muối (hạn ngạch/thuế NK) -> LNST -> cổ phiếu. Clo là phụ phẩm khó bán (VN thiếu cầu PVC/EDC nội địa), nên xút quyết định doanh thu; giá xút thế giới và cung TQ đổi trước doanh thu VN 1-3 tháng. DGC khác hẳn: lợi nhuận chủ yếu từ P4/phốt phát vàng và hóa chất xuất khẩu (khoảng 69% doanh thu là XK), chịu giá P4, chi phí điện và quặng apatit, không phải chu kỳ xút. Chu kỳ lợi nhuận (biên) khác chu kỳ kinh doanh (sản lượng) và giá cổ phiếu (định giá DGC theo kỳ vọng tổ hợp Nghi Sơn).

## Chỉ báo đề xuất (data/raw/cycle/chloralkali/series/)
| id | vai trò | chiều | độ trễ | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| naoh_cn_spot | leading | + | 3 ngày | Sunsirs qua Wi 73964 | 2016-01..2026-11 (thiếu 2021-12) | actual |
| p4_cn_spot | coincident (DGC) | + | 3 ngày | Sunsirs qua Wi 73965 | cùng khoảng | actual |
| iip_mfg | coincident | + | 6 ngày | NSO | 2019-01..2026-11 | actual |
| iip_textile | coincident | + | 6 ngày | NSO | cùng | actual |
| iip_nonmetal | coincident | + | 6 ngày | NSO | cùng | actual |
| imp_materials | leading (proxy) | + | 15 ngày | Hải quan | 2019-01..2026-11 | proxy, đơn vị chưa rõ |
| naoh_import_vn | coincident | + | 90 ngày | UN Comtrade | 2018-01..2023-12 | partial (dừng 2023) |
| evn_avg_tariff | input cost | - | 0 | Bộ Công Thương | 7 mốc 2017-2026 | partial, QĐ 2892 chưa xác minh |
| fin_{csv,dgc,hvt}_{rev,gross,npat} | lagging (xác nhận) | + | 30 ngày (ước lượng) | VNDirect | 2019Q1..2026Q3 | actual |

Chỉ báo điều khiển pha đề xuất (op): naoh_cn_spot (yoy 3 tháng) làm pha giá xút, vì đổi trước lợi nhuận và có lịch sử 10 năm liên tục; iip_mfg/iip_textile làm xác nhận cầu. Không có sản lượng xút VN theo tháng (NSO không công bố mặt hàng này trong file đang có) nên "pha" là pha giá, không phải pha sản lượng. Nên gắn nhãn rõ.

## Mã, phân ngành, chế độ
Chỉ 3 mã trong dữ liệu: CSV (xút-clo, Miền Nam), HVT (super phosphate + xút/axit), DGC (P4, phốt phát, hóa chất). Không đủ 3 mã/nhóm để phân ngành. Đề xuất `mode: cycle`, MỘT view duy nhất ("Hóa chất cơ bản"), op = naoh_cn_spot; DGC đặt làm mã chịu thêm p4_cn_spot (chỉ báo phụ, không đổi pha). Nếu cần ít rủi ro suy diễn: `momentum` cho DGC riêng. Backtest theo pha với 3 mã chỉ cho n chu kỳ độc lập rất nhỏ (xút có khoảng 3 chu kỳ lớn: 2016-18 lên, 2019-21 xuống, 2021-22 đỉnh, 2023-26 đáy): kết luận mặc định "Chưa đủ bằng chứng"; không công bố win rate.

## Lỗ hổng / blocker
1. Không có giá cổ phiếu lịch sử CSV/DGC/HVT trong repo (company-valuation chỉ 11 điểm; power-cycle-market không có 3 mã). Backtest cần chuỗi tuần/ngày từ 2019 (WiData/VNDirect, qua wi_capture hook): CHẶN backtest.
2. Không có sản lượng/giá bán nội địa xút theo tháng; giá nhập khẩu CIF; PVC; tồn kho; công suất TQ (chưa tìm nguồn mở).
3. naoh_import_vn dừng 12/2023 (Comtrade VN báo cáo chưa cập nhật); cần Hải quan HS 2815.
4. Wi nhãn ngày đầu tháng cho 2016-2021 (ngày quan sát cuối kỳ chưa xác nhận); 2021-12 thiếu; giá cuối tháng nhiễu (nên làm trung bình 3 tháng); nồng độ xút không rõ.
5. Ngày công bố BCTC quý là ước lượng (cuối quý + 30 ngày); chưa có ngày thật.
6. Giá điện bình quân QĐ 2892/2026 thấp hơn 2025: chưa xác minh.
7. Giá muối, nhập muối (HS 2501), chênh lệch xút - điện (spread) chưa dựng được vì thiếu giá muối và điện công nghiệp theo tháng.

## Câu hỏi phương pháp
- Chấp nhận pha giá thay pha sản lượng cho ngành chỉ 3 mã?
- Spread tham chiếu: (giá xút CNY quy VND) - 2.400 kWh x giá điện 110 kV: cần tỷ giá CNY và giá điện hiệu lực theo tháng (có thể dựng từ evn_avg_tariff + FX Wi).

## Quyết định (10/12/2026, agent cấu hình ngành)
- Chế độ `cycle`, MỘT view "Hóa chất cơ bản" (CSV, HVT, DGC): chỉ 3 mã nên không phân ngành. op = naoh_cn_spot, tăng trưởng 3 tháng (tổng 3 tháng so cùng kỳ), lag 1, confirm 3, band_g 5%, band_d 3 điểm %. Đây là pha GIÁ xút, không phải pha sản lượng (không có sản lượng/giá bán xút VN theo tháng); ghi trong op.note, mode_reason, phase_note.
- Chỉ báo giữ (6): naoh_cn_spot (leading, +), p4_cn_spot (coincident, +, riêng DGC, không đổi pha), iip_mfg, iip_textile (coincident, +, xác nhận cầu), naoh_import_vn (coincident, partial, dừng 2023-12), evn_tariff (chi phí, -, bậc thang 6 quyết định, chỉ kiểm định với biên). Nhãn vai trò là giả thuyết; lag chọn bởi validation.
- Loại: imp_materials (đơn vị chưa rõ), iip_nonmetal (liên hệ yếu), giá điện QĐ 2892/2026 (chưa xác minh, đổi cấp điện áp; không dùng làm op và không đưa vào chuỗi).
- Đối chiếu dữ liệu Wi: 24 điểm cuối quý 2018-2023 của naoh và p4 khớp 100% với data/chloralkali/naoh-price.json và p4-price.json (hook lưu file). Các tháng giữa quý chưa có nguồn thứ hai; điểm nhiễu (2021-09..2022-02) gắn cờ, không xóa. 2021-12 để trống.
- DGC lệch mô hình: giữ trong view nhưng p4_cn_spot là chỉ báo riêng; DGC chiếm ~85-95% LNST tổng hợp nên mọi kiểm định tổng hợp thực chất đọc DGC.
- Kết quả validation: naoh/P4 "supported" (r 0,82-0,94, n 25 quý) nhưng do giai đoạn 2021Q2-2023Q1 chi phối: bỏ giai đoạn đó r(LNST) còn 0,17 (n 19), r(doanh thu) 0,44. IIP, nhập khẩu NaOH, giá điện: weak. Không có kết luận "dẫn dắt" ngoài lag 1-3 tháng ước từ dữ liệu.
- Research (backtest theo pha): mọi ô weak/insufficient, không có supported, không investable; rổ liq không dựng được (HVT GTGD < 1 tỷ). Không công bố win rate.
- Lỗ hổng còn lại: giá cổ phiếu đã tải (fetch_cycle_market); vẫn thiếu sản lượng/giá bán xút nội địa, CIF, muối, tồn kho, ngày công bố BCTC thật; naoh_import_vn 2024-2026 (Hải quan HS 2815); tách view CSV+HVT cần thêm mã niêm yết.
