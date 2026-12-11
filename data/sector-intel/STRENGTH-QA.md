# STRENGTH-QA — Kiểm định độc lập Sector Strength Percentile Heatmap

Ngày kiểm: 11/12/2026. Dữ liệu: `strength.json` (strength-1.0.0, tuần hoàn thành cuối 2026-W49, tuần 2026-W50 đang dở). Người kiểm: Agent 10 (độc lập, không dùng lại hàm của `scripts/si_derived.py` hay `build_sector_strength.py`).
Quy ước kết quả: PASS / FAIL / LƯU Ý. Mọi số dưới đây đo thật; test unit hiện có chạy lại: `si-strength` 43 OK, `si-index-variants` 18 OK, `si-strength-backtest` 39 OK (0 fail).

## 1. Tái tính tay percentile, robust Z, composite

Cách làm: viết lại độc lập (median, MAD x 1.4826, clip ±3, average rank, EMA3 gap_restart 2) và chạy trên TOÀN BỘ tuần hoàn thành x 28 ngành, không chỉ 2 tuần mẫu.

| Phép tính | Số ô so sánh | Sai lệch tối đa | Kết quả |
|---|---|---|---|
| rs_raw = 0.2·ra_rs_4w + 0.4·ra_rs_13w + 0.4·ra_rs_26w | 11 404 | 8e-5 | PASS |
| breadth_raw = 0.3·out4 + 0.3·out13 + 0.2·ma10 + 0.2·ma26 | 11 251 | 0.005 (làm tròn 3 chữ số lưu trữ) | PASS |
| Robust Z của rs_raw / breadth_raw / trading_raw | 11 404 / 11 251 / 11 760 | 6.6e-4 / 2.4e-4 / 4.9e-4 | PASS |
| z_trading có khóa chiều (ex_log_13w <= 0 thì min(z,0)) | 11 526 | 4.9e-4 | PASS |
| composite_raw = 0.6·z_rs + 0.25·z_breadth + 0.15·z_trading | 10 450 | 9.5e-5 | PASS |
| composite_smoothed = EMA3(composite_raw) | 10 450 | 7.8e-5 | PASS |
| pct_xs = 100·(N − rank)/(N − 1), average rank | 10 450 ô, 0 lệch null | 14 ô lệch (7 cặp) tối đa 2.4 điểm | PASS có giải thích |
| ra_rs_4w/13w/26w tính lại từ ret_cap25 và VN-Index (index-variants) | 34 674 | 5e-5, 0 ô > 1e-3 | PASS |

Giải thích 14 ô lệch percentile: hai ngành có composite_smoothed giống nhau tới 4 chữ số thập phân (giá trị lưu đã làm tròn) nên khi tái tính từ giá trị đã làm tròn thì thành đồng hạng; engine dùng giá trị chưa làm tròn nên phân hạng đúng. Không phải lỗi.

Bảng tay (kết quả "của tôi" khớp "đã lưu" tới 4 chữ số):

2026-W49 (N = 28 có rs_raw, median −0.0461, MAD 0.5043)
| Ngành | rs_raw | z_rs | z_breadth | z_trading | composite_raw | EMA3 | pct |
|---|---|---|---|---|---|---|---|
| Sữa | 1.4587 | 2.0126 | 3.0000 (chạm clip) | 0.6397 | 2.0535 | 1.5739 | 100.0 |
| Đường | 0.4697 | 0.6899 | 0.4216 | 0.7344 | 0.6295 | 0.4841 | 76.92 |
| Ngân hàng | 0.5488 | 0.7957 | 0.9397 | −1.6865 | 0.4594 | 0.2943 | 65.38 |

2025-W19 (N = 28, median −0.3493, MAD 0.5537)
| Ngành | rs_raw | z_rs | z_breadth | z_trading | composite_raw | EMA3 | pct |
|---|---|---|---|---|---|---|---|
| Sữa | −1.2585 | −1.1075 | −2.4089 | −0.6644 | −1.3664 | −0.9263 | 15.38 |
| Đường | 0.6817 | 1.2557 | 0.1205 | 0.0747 | 0.7948 | 1.0395 | 84.62 |
| Ngân hàng | −0.2473 | 0.1242 | 0.3453 | −0.3877 | 0.1027 | 0.5577 | 76.92 |

Tái dựng chuỗi dữ liệu thô (độc lập hoàn toàn với engine, từ `weekly-stocks.json`): với Sữa, Đường, Ô tô, Bia, Hóa chất tại 2026-W49 và 2025-W19, bộ lọc đủ điều kiện (ADTV trung vị 13 tuần t−13..t−1 >= 0.2 tỷ, tỷ lệ phiên giao dịch >= 0.8, tỷ lệ tuần giá không đổi <= 0.5, >= 13 tuần lịch sử) cho đúng `eligible_n`, return EW ngưỡng 0.2 trùng `ret_ew_thr_0p2` (sai lệch < 1e-6) và `out4_pct` trùng. PASS.

Kiểm chéo backtest: Rank IC toàn mẫu mô hình A (composite_raw_A, forward = tuần t+1..t+h, excess = chênh return tích lũy ngành cap25 trừ VN-Index): tôi tính h=4 là 0.0547 (n=420), h=13 là 0.0641 (n=411); `strength-backtest.json` ghi 0.0529 (n=416) và 0.0644 (n=407). Khớp trong 0.002; khác số tuần do A6 bỏ vài tuần cuối/biên. LƯU Ý nhỏ, không phải lỗi.

## 2. Đối chiếu giao diện với dữ liệu (Playwright Chromium, 1440 và 390)

- Heatmap đọc DOM: 17 220 ô (28 ngành x 5 khoảng 13W/26W/52W/104W/Tất cả; 13+26+52+104+420 = 615 cột-tuần, đều đúng số cột) so với `pct_xs` làm tròn: 0 lệch. Ô thiếu dữ liệu đều là "–" nền xám (class `sx-nd`), không có số 0. PASS ở cả 1440 và 390.
- Không có tuần chưa hoàn thành (2026-W50) trong cột nào; cột cuối là T49/2026, in đậm (font-weight 800). PASS.
- 4 metric (Sức mạnh tổng hợp, Động lượng giá, Độ rộng, Hoạt động giao dịch): 728 ô mỗi metric so với `metric_pct`: 0 lệch. PASS.
- Thứ tự hàng: giống nhau ở mọi khoảng thời gian; thứ tự đúng bằng composite_smoothed giảm dần tuần cuối; ngành chưa xếp hạng (Bia) nằm cuối với rank "–". PASS.
- Cột Rank, SLCP (đủ điều kiện / Effective N), Δ4W, Δ13W, Độ tin cậy: 0 lệch với JSON. PASS.
- Tooltip (hover): Sữa W49 (100,0; hạng 1/27; composite 1,57; Δ4W +46,2; Eff.N 3,0; mô hình 100 (85–100); độ tin cậy Thấp kèm cờ) khớp JSON; đóng góp 1,21 / 0,75 / 0,10 = 0.6·z_rs / 0.25·z_b / 0.15·z_t. Ô thiếu dữ liệu (Sữa 2024-W19, Bia W49) tooltip nói "Thiếu dữ liệu ... không nội suy", không hiện số bịa. PASS.
- Link ngành: 28/28 link khớp `DashboardSite.href(route_key)`, 28/28 trả HTTP 200 (vd Sữa -> /Sua/, Hàng không -> /Hang-khong/). PASS.
- Sticky/freeze: cột Rank/Ngành/SLCP và thead có nền đặc (trắng / #f8f9fd), `position: sticky`; lỗi "cột đóng băng trong suốt" đã được sửa. PASS.
- Drill-down (bấm hàng Sữa): đủ 6 chart, cả 6 có SVG, không nodata; nút Đóng hoạt động. PASS.
- Tab Kiểm chứng sức mạnh (nhóm con thứ 5 của tab "Kiểm chứng định lượng"): 6 chart + bảng + phương pháp; số liệu bảng khớp `strength-backtest.json` (IC A_raw 4W 0,053 / t 2,30; 13W 0,064 / 2,13; IC ngoài mẫu −0,018 / −0,036; C_ema3 13W −0,043; baseline −0,056; CAGR Q5 net 15,8%, Sharpe 0,75, MDD 40,2%). PASS.

## 3. Dữ liệu bất thường, ngành ít mã

Tuần 2026-W49, tất cả hiển thị đúng cảnh báo:

| Ngành | Mã đủ ĐK | Effective N | Percentile | Độ tin cậy | Cờ |
|---|---|---|---|---|---|
| Sữa | 3 | 3.0 | 100 (hạng 1) | Thấp | few_constituents, moderate_effective_n, cap_infeasible |
| Ô tô - Xe máy | 3 | 3.0 | 85 | Thấp | như trên |
| Đường | 4 | 4.0 | 77 | Thấp | few_constituents, moderate_effective_n |
| Hóa chất (xút-clo) | 3 | 3.0 | 12 | Thấp | few_constituents, moderate_effective_n, cap_infeasible |
| Bia | 2 | 2.0 | không xếp hạng | none | n < 3: breadth không tính, pct = null |

Trong lịch sử, Sữa "thấp" ở 146/146 tuần có điểm, Hóa chất 196/196, Ô tô 411/462, Đường 319/462; Bia không bao giờ cao. Luật độ tin cậy kiểm tra độc lập trên 10 450 ô: 0 vi phạm (Effective N < 3 hoặc số mã < 5 thì không bao giờ cao; IQR > 30 thì không bao giờ cao). Phân bố: cao 3 030, vừa 5 219, thấp 2 201.
LƯU Ý: trong nhóm percentile >= 80 ở tuần cuối có 2 ngành "Thấp" (Sữa 100, Ô tô 85) và Chăn nuôi (88, 5 mã, Eff.N 4,6) xếp "Trung bình" đúng luật nhưng sát ngưỡng. Insight "percentile cao nhưng độ tin cậy thấp" của Sữa và Ô tô bị loại vì lặp tuần trước nên danh sách nhận định tuần này không nhắc; chỉ có badge "Thấp" ở hàng.

## 4. Rendering

- 7 tab chính và mọi nhóm con (tổng 22 nhóm con) mở được ở 1440 và 390: 0 lỗi console, 0 cảnh báo, 0 request 404/failed, trang không cuộn ngang (scrollWidth = innerWidth), không chart rỗng (khung heatmap/bảng là khung chứa chứ không phải chart rỗng).
- Heatmap có mặt ở tab Tổng quan (thay OV01) và tab Sức mạnh tương đối (thay RS02, mặc định mô tả "động lượng giá"). Các chart còn lại cùng số lượng thẻ như trước (ov 7, rs 5, rot 4, br 5, fv 5, bt 8 ở nhóm đầu).
- Hạn chế kiểm: worktree không có bản gốc để so từng pixel; so sánh với thư mục chính không hợp lệ (bản cũ hơn). Kết luận "không hỏng chart khác" dựa vào: có SVG, không nodata, không lỗi console. Chưa so từng số liệu của chart cũ.

## 5. Chỉ tuần hoàn thành; không null thành 0

- Tuần 2026-W50 (complete=false): 0 giá trị khác null ở mọi trường điểm/percentile/rotation/reliability/metric_pct; 0 sự kiện; heatmap không vẽ. PASS.
- Không có giá trị hiện diện khi `eligible_n` null hoặc 0 (kiểm 5 trường); 0 ô `out4_pct` với dưới 3 mã; 336 ô `eligible_n = 0` là số đếm thật (không mã đủ ĐK), không phải null bị ép thành 0. PASS.

## 6. Phát hiện cần xử lý (xếp theo mức độ)

Quan trọng
1. Lỗ hổng chuỗi: `weekly-stocks.json` tuần 2024-W13 chỉ có vốn hóa của 17/292 mã (các tuần kề có 292). Trọng số của tuần 2024-W14 dùng mcap t−1 nên `ret_cap25` null cho 18 ngành tại 2024-W14. Vì RS 13W/26W cần đủ cửa sổ, 18 ngành mất điểm suốt 26 tuần (2024-W14 đến 2024-W39), chỉ còn 10 ngành xếp hạng (N = 10, percentile thang khác hẳn tuần có 27 ngành, ví dụ Ngân hàng hạng 3/10). Heatmap hiện "–" cho 18 ngành trong 26 tuần đó, tooltip giải thích sai nguyên nhân ("không đủ mã đủ điều kiện hoặc chưa đủ lịch sử"). EW không bị ảnh hưởng. Hướng sửa: dùng mcap hợp lệ gần nhất trước t−1 có cờ (không âm thầm thay), hoặc ghi cờ tuần "universe nhỏ" và hạ độ tin cậy; UI nên ghi rõ "N ngành".
2. Mô hình chính thức đang là C (có 15% Trading) trong khi kiểm chứng của chính pipeline kết luận Trading không nên vào composite chính thức (cải thiện ở 25% fold, ΔIC trung bình −0,0133, không đạt điều kiện), IC ngoài mẫu <= 0 cho mọi mô hình, và không tổ hợp nào đạt p < 0,05 sau Holm. Heatmap vẫn dùng C_ema3 và phần phương pháp của heatmap không nói điều đó. Config ghi `official_model_status: provisional` nhưng người đọc heatmap không thấy. Yêu cầu gốc (mục 3.3) là chỉ đưa Trading vào composite chính thức nếu cải thiện ngoài mẫu ổn định. Hướng sửa: đổi mặc định sang A hoặc B, hoặc hiển thị rõ trên heatmap "C là tạm thời, kiểm chứng không ủng hộ".
3. Phương pháp backtest (STR_BT_METH) mở sẵn (`<details open>`) trong khi yêu cầu mục 16 là collapsible mặc định thu gọn. (Các collapsible của heatmap thì đóng đúng.)

Nhỏ
4. Tooltip thiếu Historical percentile (`pct_hist_156/260` có trong JSON nhưng giao diện không dùng), RS 26W, giá trị Breadth và Trading (chỉ có đóng góp); mục 7.4 đòi các trường này.
5. Ô chọn "Sắp xếp" thiếu: Breadth, Trading, Historical percentile (mục 7.3). Hiện có: điểm tuần mới nhất, Δ4W, Δ13W, độ tin cậy, Effective N, tên ngành.
6. Mobile 390: bảng tự là phần tử cuộn (`display:block; overflow:auto`, rộng 1 200 px trong khung 280 px) trong khi script đặt scrollLeft lên `.sx-scroll` (không cuộn), nên lúc mở trang cột tuần mới nhất và Δ/Độ tin cậy nằm ngoài màn hình; ba cột đóng băng chiếm 200/280 px, chỉ còn khoảng 2,5 cột tuần nhìn thấy. Dùng được (cuộn ngang) nhưng mặc định không thấy tuần mới nhất.
7. Văn bản phương pháp backtest có "0,3%% + trượt giá 0,1%%" (hai ký tự % do định dạng chuỗi) từ `build_sector_strength_backtest.py` dòng thuộc nhóm `assumptions`.
8. Danh sách nhận định lặp tên ngành ("Hàng không Hàng không: ..."): chip và câu đều mở đầu bằng tên ngành. Nhựa (percentile 81, nhóm dẫn đầu) bị mô tả "giá suy yếu" chỉ vì Δ13W −12; nên nói "giảm 12 điểm percentile".
9. Header cột tuần desktop bị cắt nhãn phụ ("7/(", "24/(") ở cột hẹp.
10. Tab "Kiểm chứng định lượng": nhóm con mặc định là backtest quartile Q1–Q4 cũ; backtest sức mạnh ngũ phân vị nằm ở nhóm con thứ 5; dễ bỏ sót.

## 7. Hạn chế của chính QA

- Chưa kiểm pixel/độ tương phản màu bằng công cụ; chỉ xem ảnh chụp 1440 và 390.
- Chưa tái tính tay toàn bộ backtest (walk-forward, HAC, bootstrap) — thuộc A7; chỉ kiểm chéo Rank IC của mô hình A.
- Chưa kiểm từng chart cũ ở các tab khác về giá trị; chỉ về số lượng, SVG, lỗi console.
- Free-float là snapshot hiện tại, rổ 300 mã còn sót (survivorship): đã được ghi trong `limitations`; QA không thể xác minh độc lập.
