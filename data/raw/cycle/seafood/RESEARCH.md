# Chu kỳ ngành Thủy sản (khóa `seafood`: trang Ca-tra + Tom) — nghiên cứu 10/12/2026

## 1. Chuỗi kinh tế
Người trả tiền: nhà nhập khẩu/phân phối Mỹ, Trung Quốc-HK, EU, Nhật, Hàn, Brazil, Mexico (>90% doanh thu xuất khẩu). Sản lượng = nhu cầu NK x thị phần VN (bị chi phối bởi thuế chống bán phá giá POR/thuế đối ứng/Mục 301 ở Mỹ). Giá bán = giá nguyên liệu (chu kỳ nuôi) + phần bù chế biến. Chi phí = nguyên liệu (cá/tôm, 70-80% giá vốn của DN mua ngoài) + thức ăn (khô đậu, bột cá; 50-70% giá thành nuôi) + FX/cước.
Chuỗi: Cầu NK + chính sách -> Volume xuất khẩu; Cung nuôi (thả giống 6-8 tháng trước) -> Giá nguyên liệu (ASP) -> Biên gộp (DN khép kín hưởng giá cao, DN mua ngoài chịu) -> LNST -> Dòng tiền (vốn lưu động/tồn kho tăng khi giá lên) -> Cổ phiếu (định giá phản ứng trước, theo kỳ vọng thuế và giá nguyên liệu; không đồng pha với lợi nhuận).
Cá tra: chu kỳ giá nguyên liệu rõ (TB năm 2016 20,6; 2018 31,0; 2020 18,6; 2022 29,0; 2025-26 ~31 nghìn đ/kg): giá cao -> nông dân thả nhiều -> cung dư 12-18 tháng sau -> giá giảm. Tôm: giá thế giới chịu cung Ecuador/Ấn Độ (ngành không có chu kỳ giá nội địa riêng); dữ liệu giá nội địa chỉ từ 2022.

## 2. Chỉ báo (file: `data/raw/cycle/seafood/series/<id>.json`, tải 10/12/2026)
| id | vai trò / chiều | độ trễ | nguồn | phủ | TT |
|---|---|---|---|---|---|
| pang_raw_price | coincident +, (biến điều khiển cá tra) | 7d | VASEP/WiData 74384 | 2016-01..2026-11 (131) | actual |
| pang_fry_price | leading (6-8 th) | 7d | WiData 264825 | 2023-06.. (42) | partial |
| pang_export_value | coincident + | ~25d (known=ngày bài VASEP) | VASEP/Hải quan | 2023-01.. (43; thiếu 2023-03,04,07, 2024-12) | partial |
| us_pang_fillet_value/kg/unit | coincident + | 60d | NOAA FOSS HTS 0304620020 | 2018-01..2026-09 (105) | actual |
| eu_imp_0304_vn_kg/eur | coincident + | 60d | Eurostat qua WiData | 2019-01..2026-09 | proxy (HS 0304 gồm cá khác) |
| pang_output_ytd_yoy / _kt | leading - (cung) | 3d | NSO | 2023-02..2026-11 (25, không đều tháng) | partial |
| soymeal_usd, fishmeal_usd, maize_usd | leading - (chi phí) | 40d | IMF/FRED | 2015-01..2026-10 (142) | actual |
| shrimp_price_camau | coincident + | 7d | WiData 74379 | 2022-01..2026-11 (59) | partial |
| shrimp_export_value / _yoy_reported | coincident + | ~25d | VASEP/Hải quan | 2024-01..2026-11 (35 / 22) | partial |
| us_shrimp_value_{vn,all,ec,in,id}, _kg_vn, _unit_vn | coincident +/-(đối thủ -) | 60d | NOAA FOSS | 2023-01..2026-09 (45) | actual |
| us_imp_0306_vn / _all | coincident + | 50d | US Census qua WiData | 2019-01..2026-09 (93) | proxy (gồm cua, tôm hùm; không gồm HS 1605) |
| ecuador_shrimp_export_kg | leading - | 45d | CNA Ecuador | 2023-01..2026-05 (41) | partial |
| seafood_export_total, seafood_exp_us, seafood_exp_cn | coincident + (dùng chung 2 view) | 7d / 45d | NSO/Hải quan qua WiData | 2019-01..2026-11 / 2026-10 (95/94) | proxy (cả ngành, không tách cá tra/tôm) |
Kiểm tra sơ bộ (tương quan Pearson, yoy quý, n=27, chưa HAC/hiệu chỉnh bội, CHỈ để chọn ứng viên): doanh thu 3 mã cá tra gộp vs seafood_export_total 0,87 (lag 0), vs pang_raw_price 0,75, vs us_pang_fillet_value 0,58; doanh thu 3 mã tôm gộp vs seafood_export_total 0,80, vs seafood_exp_us 0,59, vs us_imp_0306_vn lag 1 quý 0,49; giá tôm Cà Mau chỉ 0,38 (n=15). Thức ăn (khô đậu, bột cá) không tương quan rõ với doanh thu (ảnh hưởng biên, cần kiểm định riêng trên biên gộp).

## 3. Đề xuất
- Mode: `cycle` cho view Cá tra (chu kỳ giá nguyên liệu rõ, 10 năm dữ liệu). View Tôm: nghiêng về `momentum` (hoặc `cycle` thận trọng với op=seafood_export_total) vì lịch sử riêng của tôm chỉ 2022/2023+ và tương quan yếu; backtest có thể ghi "chưa đủ bằng chứng".
- Chỉ báo điều khiển pha (op): Cá tra = `pang_raw_price` yoy3m (dài nhất, gắn trực tiếp ASP/biên; xác nhận bằng pang_export_value và us_pang_fillet_value). Tôm = `seafood_export_total` yoy3m (2019+, tháng, trễ 7 ngày; proxy cả ngành, ghi rõ hạn chế), xác nhận bằng shrimp_export_yoy_reported và us_shrimp_value_vn; chi phí: fishmeal_usd.
- Phân ngành (danh sách trong `data/seafood-financials.json`, khớp `data/seafood-public-data.json` sector_ratio): view `pang` = VHC, ANV, IDI (3 mã; ASM loại vì mô hình hỗn hợp thức ăn/gạo/BĐS, chỉ hợp nhất IDI); view `shrimp` = FMC, CMX, MPC (đúng 3 mã, sát ngưỡng). Không có tài chính cho ACL, AAM, SEA, TS4, ABT... nên không dùng.
- Sự kiện (không phải chuỗi số): POR/AD cá tra A-552-801 và tôm A-552-802 (`data/raw/public/federal-register-por.json`, `data/pangasius/policy/*`, `data/shrimp/policy.json`: thuế Mỹ 10%->20%->10%->12,5% (Mục 301), CVD tôm 12/2024), EVFTA, cảnh báo IUU/MMPA.

## 4. Lỗ hổng / blocker
- NOAA FOSS trả 503 lúc tải (10/12): không kéo dài tôm Mỹ trước 2023 và cá tra trước 2018, không cập nhật sau 2026-09; chỉ dùng được dữ liệu sẵn có trong repo.
- Không có kim ngạch cá tra tháng trước 2023 và tôm trước 2024 (VASEP bản trả phí; Hải quan chi tiết HS chưa lấy). Cần Comtrade/ITC Trade Map/Hải quan theo HS 0304/1604/0306/1605 để có yoy sớm; nên thử khi FOSS/Comtrade có lại.
- Giá cá tra giống chỉ từ 2023-06; giá tôm từ 2022-01 (WiData không sớm hơn). Thiếu cá tra tháng 2023-03/04/07 và 2024-12 (không nội suy).
- Tôm VN: một số tháng có 2 bài với số khác nhau (ví dụ 2025-01 311 vs 273,3; 2025-05 415 vs 363); đã chọn bài mới nhất, xung đột ghi trong `note` của shrimp_export_value; kim ngạch tháng 11/2026 (cá tra, tôm) là ước tính. Ecuador CNA chưa đăng sau 2026-05.
- NSO điều chỉnh số tháng trước nên sản lượng lũy kế không chuyển được thành chuỗi tháng.
- Tài chính: MPC doanh thu quý lệch bất thường (2026Q1 5.706 tỷ, Q2 1.849, Q3 4.742) — cần đối chiếu BCTC; ba mã/nhóm là ngưỡng tối thiểu nên kiểm định nhóm dễ thiếu sức mạnh.
- Hook wi_capture không ghi vào `.inbox` trong worktree: số giá tôm 2022-01..2023-11 được chép từ kết quả WiData 74379 (get_values, nén monthly) vào chuỗi, ghi trong `definition`.

## 5. Câu hỏi phương pháp
1. Đặt op tôm bằng proxy cả ngành thủy sản (NSO) có chấp nhận không, hay chờ HS 0306/1605 từ Hải quan? 2. Với chuỗi giá (raw price) cần phân biệt tác động ngược nhau theo mô hình (khép kín VHC/ANV hưởng, mua ngoài IDI chịu) khi gộp rổ. 3. Biên gộp có nên là mục tiêu kiểm định chính (giá nguyên liệu, thức ăn) thay vì chỉ doanh thu/LNST? 4. Dùng yoy VASEP công bố (shrimp_export_yoy_reported) để dựng g khi thiếu mức 2023 có hợp lệ không (chuỗi định nghĩa mức khác nhau giữa các bài).

## 6. Quyết định (agent cấu hình, 10/12/2026)
- Config: `scripts/cycle_configs/seafood.py`; một config, hai view (`pang`, `shrimp`), `mode=cycle` cho cả hai (builder chỉ có một chế độ cho cả ngành; view Tôm thận trọng).
- op Cá tra = `pang_raw_price` (131 tháng, 2016-2026) YoY 3 tháng; op Tôm = `seafood_export_total` (proxy cả ngành, 2019+, YoY từ 2020). lag 1, xác nhận 3 tháng, band_g 3%, band_d 2%.
- Chỉ báo (10): giá cá tra, giá cá giống, kim ngạch cá tra, NK phi lê Mỹ, kim ngạch thủy sản cả nước (chung), khô đậu (chung), bột cá, kim ngạch tôm, NK tôm Mỹ từ VN, giá tôm Cà Mau. Bỏ: sản lượng NSO lũy kế, Ecuador CNA, EU/Mỹ HS gộp, YoY VASEP công bố, ngô (trùng thức ăn).
- Khô đậu/bột cá chỉ kiểm định với LNST và biên (hướng -1), không với doanh thu.
- MPC doanh thu quý lệch (2026Q1 5.706 / Q2 1.849 / Q3 4.742 tỷ): giữ số thật, gắn cảnh báo trong `data_quality.notes`; chưa đối chiếu được BCTC gốc.
- Kết quả: giá cá tra đồng pha (lag 0) với doanh thu/LNST/biên, supported; kim ngạch thủy sản cả nước supported với doanh thu cả hai view. Các chuỗi tôm/giống/kim ngạch cá tra < 16 quý -> insufficient.
