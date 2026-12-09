# INDUSTRY CYCLE — Lỗ hổng dữ liệu & hạn chế phương pháp (cập nhật 10/12/2026)

## A. Hạn chế chung (mọi ngành)
- **Bằng chứng thống kê mỏng:** mọi ngành 2–13 episode độc lập mỗi pha; backtest theo pha hầu hết `weak`/`insufficient`, không ngành nào có ô `investable=true`. UI phải hiện "Chưa đủ bằng chứng", không tạo win rate.
- **Nhãn "dẫn dắt" chỉ là giả thuyết kinh tế:** kiểm định lag cho thấy phần lớn chỉ báo đồng pha (Brent, kim ngạch, giá hàng hóa, doanh số). Sự kiện B (lợi nhuận xác nhận) nhiều lần đến trước A (Dầu khí, Cảng biển, Dệt may, BĐS, Cao su, Ngân hàng).
- **Thiên lệch sống sót chưa đo:** repo không có giá mã đã hủy niêm yết (trừ LTG đã khai báo ở Nông nghiệp).
- **Free-float lịch sử không có công khai:** rổ free-float luôn `null`.
- **Chi phí giao dịch/slippage chỉ là proxy;** rổ thanh khoản nhiều ngành chỉ còn 1–3 mã đạt chuẩn → "không đại diện".
- **Vintage:** số NSO/Hải quan là bản hiệu chỉnh mới nhất; `known` là lịch ước bảo thủ → look-ahead nhẹ (đã ghi cờ).
- **Chuỗi thô của scout là ảnh chụp tĩnh** (`data/raw/cycle/<ngành>/series/`). Chỉ phần đọc trực tiếp file đã có CI làm mới (BCTC, giá, nhiều chuỗi NSO/Wi) tự cập nhật; chuỗi do scout dựng cần chạy lại script thu thập khi muốn nới tới kỳ mới (ghi trong RESEARCH.md từng ngành).
- **Giá cổ phiếu (`market.json`) không commit** — `scripts/run_sector_cycles.py` tải lại trong CI.

## B. Theo ngành
| Ngành | Thiếu / blocker chính |
|---|---|
| Thép | (xem RESEARCH) pilot |
| Cảng biển | không có TEU/WCI/FBX lịch sử dài; khối lượng hàng NSO không tương quan → pha chỉ từ 2020 |
| Dệt may | chỉ báo đồng pha; chưa có chỉ báo dẫn trước chứng minh được; B trước A ở 2025-02 |
| Dầu khí | không có day rate giàn PVD, rig count ASEAN; Brent đồng pha; cú sốc 2026 giữ nguyên |
| Hàng không | thiếu load factor, yield, đội tàu bay, hedge nhiên liệu; Covid (2/2020-3/2023) đã được loại khỏi backtest qua `regime_flags` (dòng `excl_bt`); LNST HVN/VJC có khoản bất thường |
| Phân bón | thiếu giá khí thực DPM/DCM, chính sách XK Trung Quốc, tồn kho; DHB 2023Q4 gross null (đã xử lý tạm ở config) |
| Xây dựng | thiếu giải ngân %KH, giấy phép XD, lưu lượng BOT; mức tăng phụ thuộc CTD (bỏ CTD: DT YoY 29,3%→11,5%) |
| VLXD | thiếu tiêu thụ xi măng theo lượng, giá xi măng/than nội địa; xi măng NSO gãy 2025-05 (cách ly) |
| Cao su | thiếu tồn kho/sản lượng thế giới, giá lốp; GVR ~98% đóng góp LNST |
| Chăn nuôi | thiếu đàn nái quý, ASF, nhập khẩu thịt; giá heo trước 2023-08 khác định nghĩa nhẹ |
| Ô tô | VAMA không gồm VinFast/Hyundai TC; 6 tháng khuyết; thiếu lãi vay mua xe, đăng ký xe; HAX gãy phạm vi 2026Q2 |
| Sữa | thiếu USD/VND tháng để quy SMP/WMP ra VND, CPI sữa, giá GDT; rổ chi phối bởi IDP kém thanh khoản |
| Nhựa | không có giá bán/khối lượng bán nhựa → không dựng được spread; khối lượng nhập chỉ suy ra |
| Nông nghiệp | Hải quan chỉ từ 2019; thiếu tồn kho USDA; LTG hủy niêm yết |
| Bia | không có tiêu thụ bia tháng, ASP; thuế TTĐB 2026–31 chưa đủ quan sát |
| Xút-clo | DGC ~85–95% LNST; thiếu giá xút nội địa, muối, tồn kho; HVT kém thanh khoản; nhập NaOH dừng 2023 |
| BĐS KCN | hấp thụ CBRE từ 2022; thiếu giá thuê/lấp đầy dài, FDI theo tỉnh; BCTC dùng TTM |
| BĐS dân cư | thiếu lãi vay mua nhà, giá sơ cấp, hấp thụ; lợi suất TPCP 10Y trước 2024; VHC/VHM chi phối |
| Thủy sản (Cá tra+Tôm) | NOAA FOSS 503; kim ngạch cá tra tháng từ 2023, tôm từ 2024; MPC doanh thu quý lệch (cần đối chiếu BCTC); mỗi nhóm đúng 3 mã |
| Bán lẻ | không có số cửa hàng, SSSG, tín dụng tiêu dùng; tín dụng/tiền gửi dừng 2026-08; PNJ LNST âm (thật) |
| Dược | không có ETC/OTC theo quý, thầu 5 quý, BHYT thưa; nhập khẩu 2026-11 known 15/12 (rebuild sau đó) |
| Viễn thông | không có chuỗi tháng/quý cấp ngành; NSO 6 quý; op = doanh thu quý chia đều 3 tháng (chỉ nhấn tháng cuối quý) |
| Ngân hàng | NIM/NPL/CASA chỉ 10 quý; interbank từ 06/2026; `fetch_cycle_market` không lấy report_dates → chạy `data/raw/cycle/bank/_bank_report_dates.py` sau fetch rồi build lại; VCB 2026Q2 LNST bất thường |
| Vận tải biển | không SCFI/CCFI; Fearnleys từ 2024; orderbook 2 điểm; Hormuz từ 03/2026 gắn cờ; tháng cuối op `v=null` |
| Đường | thiếu giá đường nội địa VSSA, giá mía, TRQ; Comtrade dừng 2021-11; NSO chỉ dùng từ 2020 |

## C. Ngoài phạm vi
Bảo hiểm, Chứng khoán (dashboard riêng), Thủy sản (đã tách Cá tra/Tôm), Đấu thầu, Đầu tư công, duong (không phải ngành), Điện (đã là chuẩn).
