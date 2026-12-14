# Audit BĐS KCN (Bat-dong-san-KCN) - Phase 1-3, chỉ đọc

Ngày audit 10/12/2026 · worktree wt-research-audit · khóa chu kỳ `kcn` · chi tiết: `Bat-dong-san-KCN.audit.json`.
Giới hạn: không mở được trình duyệt (server localhost bị từ chối quyền), inventory dựng từ mã nguồn và dữ liệu.

## 1. Cấu trúc trang
- mt1 Tổng quan: sơ đồ chuỗi giá trị, bản đồ KCN, bảng mã theo dõi (tĩnh).
- mt2 Bức tranh ngành, 6 sub-tab: 01 Toàn thị trường · 02 Nhu cầu & FDI · 03 Nguồn cung & lấp đầy · 04 Giá thuê & địa phương · 05 Doanh nghiệp & Quỹ đất (Explorer) · 06 Chính sách.
- mt14 Tài chính ngành: tài chính 8+2 mã, so sánh định giá, P/E-P/B ngày, backtest định giá.
- mt7 Chủ đề nóng (22 sự kiện, 2 chủ đề). mt15 Chu kỳ ngành (JS gắn thêm, 5 khu).
- Pane mt3/mt4/mt6 có markup nhưng không có nút tab; bds-09/10/11/44/45/46/47 trong index.html bị JS gỡ.
- Tổng 43 mục chart trong inventory (nhóm chart gộp), 8 bảng, 9 khối chữ.

## 2. Chuỗi driver
Thuế quan Mỹ, FDI đăng ký → FDI thực hiện, IIP, PMI → hấp thụ đất, nguồn cung, lấp đầy → giá chào thuê → doanh thu theo bàn giao (lumpy) → biên gộp → LNST → định giá → cổ phiếu.
Khoảng trống: không có chart bàn giao ha theo quý, không có giá vốn đền bù/ha, không có P/E forward (lnst26f và pe_fwd = null cả 10 mã).

## 3. Truy xuất chỉ báo Chu kỳ → chart gốc (7 chỉ báo)
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| iip_mfg | kcn-de-iip (mt2/02, gập) | KHỚP 95/95 điểm, 19,31% T11/2026 |
| kcn_absorption_ttm | kcn-de-roll, kcn-de-abs | Cùng dataset; 567,0+220,4=787,4 ha, YoY +15,9% khớp. Lệch nhãn Q3/2026 (99/40 vs 101/39) |
| fdi_realized | chỉ gần: kcn-de-fdiflow (năm) | Cộng tháng 22,396/23,183/25,351/27,620 khớp HSC 22,4/23,2/25,4/27,6; 9T/2026 21.070 khớp |
| fdi_registered_ttm | chỉ gần: kcn-de-fdiflow, fdiprov | 2022/24/25 khớp; 2023 chuỗi 36,608 vs HSC 39,4 (lệch 2,8 tỷ) |
| fdi_mach_import | KHÔNG có | - |
| fdi_activity_z | KHÔNG có (dẫn xuất của hai chỉ báo trên) | - |
| pmi_mfg | KHÔNG có | - |

Kết luận: 2/7 có chart cùng chuỗi, 2/7 khớp ở mức năm, 3/7 không có chart gốc. Chart FDI tháng bị gỡ ngày 01-02/12/2026.

## 4. Findings chính (18 mục, xem JSON)
- **F01 P0** `fdi_registered_ttm` là FDI toàn nền kinh tế: TTM 62.840 triệu USD, +55% YoY, percentile 1,0. TP.HCM 20,1/54,9 tỷ (36,7%, ×4,2) gồm góp vốn và AI data center; HSC: ngoài TP.HCM +30,2%, chế biến chế tạo +38%. Ba đỉnh quý (9,17; 9,84; 9,73 tỷ) vẫn vào TTM. Sửa: nhãn và note phạm vi (không cần dữ liệu mới); chuỗi CBCT cần dữ liệu.
- **F02 P1** "FDI dẫn doanh thu 5-6 quý" viết như kết luận; kiểm định 0/42 supported, tốt nhất lag 17T r=0,41 p_adj=1,0. R7 trong kcn-insights.js tự nhận chưa đủ quan sát.
- **F03 P1** Chỉ 2/7 chỉ báo có chart gốc; không có link chỉ báo → chart.
- **F04 P1** CBRE Q3/2026: chart vẽ 99,0/40,0 như số quan sát; KPI cạnh đó ">101"/39; cbre_qa: "DO NOT publish as directly observed".
- **F05 P1** Pha lợi nhuận 2026Q3 "Suy giảm" (-4,7%) do D2D 206,8 tỷ quý 2/2025 rơi khỏi TTM (top_share 105%); bỏ D2D +0,26%.
- **F06 P1** Tổng 8 mã trộn BCTC hợp nhất với BCTC riêng (LHG, NTC, D2D) nhưng nhãn ghi "hợp nhất".
- **F07 P1** Chu kỳ chỉ đo phía cầu; giá thuê, biên, doanh thu bàn giao không có chỉ báo; pha FDI "Mở rộng" đối nghịch pha lợi nhuận "Suy giảm" chưa được diễn giải.
- **F08 P1** FDI đăng ký 2023: HSC 39,4 vs NSO 36,6 (tỷ lệ thực hiện 58,9% vs 63,3%).
- **F09 P1** FDI CBCT 10T/2026: news 24,19 vs HSC 25,2 tỷ.
- **F10 P1** Bằng chứng: 0/42 chỉ báo, 0/56 ô backtest pha supported; expansion 6T median excess -4,8%; định giá Insufficient Evidence (percentile 60T chỉ 49 tháng); rổ theo mã hiện tại.
- P2: F11 known-date look-ahead nhẹ; F12 role dẫn/đồng pha không khớp; F13 số cứng và ngày cũ (25/11); F14 trục cứng 300 ha, 50-90%; F15 pane mồ côi và 3 rổ cổ phiếu khác nhau; F16 sector-assessment rỗng; F17 daily P/E dừng 30/11, P/E>60 bị ẩn; F18 ngưỡng ma trận giá tùy ý.

## 5. Điểm tốt cần giữ
Mọi chart Bức tranh có kỳ, nguồn, loại số (thực tế/ước tính/phái sinh), số thiếu để trống, vạch đổi phạm vi C&W Q3/2025, 15 cảnh báo dữ liệu, 38 kiểm tra build. Chu kỳ có known date, Holm, HAC, bootstrap khối, cờ top_share. Số liệu sơ cấp nhất quán (IIP, FDI thực hiện, hấp thụ).

## 6. Scorecard trước (thang 100): 55
| Mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 13/20 | Khớp IIP, FDI thực hiện, hấp thụ; lệch Q3 CBRE, FDI 2023, nhãn hợp nhất, số cứng |
| Logic kinh tế | 13/20 | Cơ chế đúng; FDI toàn nền kinh tế, thiếu giá/biên, giả thuyết như kết luận |
| Insight đầu tư | 9/20 | Đánh giá ngành rỗng, không P/E forward, định giá chưa đủ bằng chứng |
| Tích hợp Bức tranh × Chu kỳ | 7/20 | 2/7 chỉ báo có chart gốc |
| Quant | 6/10 | Minh bạch nhưng n nhỏ, 0 supported, one-off D2D |
| Viz | 4/5 | Nhất quán; trục cứng, pane mồ côi |
| Cross-tab | 3/5 | Ba rổ cổ phiếu khác nhau |

## 7. Tinh gọn chữ (không đụng chart)
C1 bảng kcn-03 lặp Explorer và nhóm mã ở Tài chính ngành; C2 dataline Bắc 9T/2026 hardcode trùng news.json; C3 insight chung chung của markup đã gỡ; C4 chart-sub dài trùng cảnh báo kcn-da-qa.

## 8. Cần người xem (không đề xuất bỏ)
kcn-re-power; Explorer ~15 chart; kcn-finance-charts mục 1-5; kcn-ov-regime; pane mt3/mt4/mt6; 7 module chính sách; kcn-map; chart rổ vs VN-Index mục 05 Chu kỳ.

## 9. Sửa an toàn, không cần dữ liệu mới (auto_fixable)
F02 (chữ), F04 (gạch chéo Q3), F05 (chip top_share), F06 (nhãn), F08-F14, F17, F18. F01, F03, F07, F15, F16 cần chủ sở hữu duyệt hoặc dữ liệu mới.
