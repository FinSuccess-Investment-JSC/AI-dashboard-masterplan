# Content log Ban-le (11/12/2026)

Không xóa chart/bảng/nguồn. Không thực hiện tinh gọn CC-1..CC-5 (các ứng viên chỉ là chữ lặp; để nguyên vì rủi ro lệch nội dung trang và không cần thiết cho độ đúng). Dưới đây là mọi chữ đã đổi (nguyên văn cũ → mới).

| # | Vị trí | Nguyên văn cũ | Nội dung mới | Lý do | Khôi phục |
|---|---|---|---|---|---|
| 1 | index.html bl-60 (PNJ, cột KQ) | `Q2 lỗ 283 (dự phòng 865); 6T kiểm toán LNST mẹ 729 (−35%)` | `Q2 LNST −739 theo BCTC (số ước tính trước đó: lỗ 283; dự phòng ước tính 865); 6T kiểm toán LNST mẹ 729 (−35%)` | company-quarterly PNJ Q2/2026 = −738,876; 1.467,4 − 738,9 = 728,5 khớp 6T mẹ 729 | git diff Ban-le/index.html |
| 2 | index.html bl-t1 (Chủ đề nóng PNJ) | `Q2 lỗ 283 tỷ vì dự phòng 865 tỷ;` và `Q3 lỗ ròng <b>258 tỷ</b> (Q3/2025 lãi 496 tỷ)` | `Q2 LNST −739 tỷ theo BCTC (số ước tính trước đó lỗ 283 tỷ; dự phòng ước tính 865 tỷ);` và `Q3 lỗ ròng <b>258 tỷ</b> theo báo chí; BCTC trong bộ dữ liệu −257 tỷ (...)` | khớp data −738,876 / −256,865 | như trên |
| 3 | index.html bl-60 (MWG) | `6T: <b>6.112 · +82%</b>; 8T DT` | thêm `(LNST hợp nhất)` | số hợp nhất, khác Σ cổ đông mẹ 6.017 (audit BL-09) | như trên |
| 4 | index.html hero tag | `rà 09/11/2026` | `rà 11/12/2026` | BL-17 | như trên |
| 5 | index.html bl-03 chart-sub | `lần · rổ mã theo dõi (VNDirect) · mỗi 5 phiên · P/B ở bảng` | `lần · P/E TTM · rổ vẽ: MWG+FRT, DGW+PET, PNJ (không phải toàn ngành) · mỗi 5 phiên · P/B ở bảng` | BL-05/08 ghi rổ và định nghĩa P/E | như trên |
| 6 | index.html script | thẻ `data/cycle/retail.js` ở cuối trang | chuyển lên ngay trước `retail-dashboard.js` (không đổi nội dung) | chart chCredit đọc chỉ tiêu cycle lúc dựng | di chuyển lại thẻ |
| 7 | retail-dashboard.js chRetail insight | `Tết sớm 17/02/2027` | `Tết Đinh Mùi 06/02/2027, sớm hơn Tết 2026 ngày 17/02 nên T1–T2 so cùng kỳ bị lệch mùa vụ` | BL-04 (17/02 là Tết 2026) | git diff |
| 8 | retail-dashboard.js RETAIL_BRIEF.events | `17/02/2027 Tết Đinh Mùi ... Thần Tài ~26/02` | `06/02/2027 ... Thần Tài ~15/02` | BL-04 | git diff |
| 9 | chCredit method note | `NHNN đổi phương pháp ... so cùng kỳ quanh mốc này có sai lệch.` | giải thích đường tiền gửi lấy từ WiData cùng cơ sở, số YoY tự tính (+41%..+47%, tính động) không vẽ | BL-02 | git diff |
| 10 | chCredit bảng | cột `YoY` tiền gửi | `YoY (WiData, cùng cơ sở)`; giá trị từ chuỗi cycle | BL-02 | git diff |
| 11 | RETAIL_BRIEF hàng score (không hiển thị: catalyst-board.js không được nạp ở Ban-le) | `Hộ gia đình gửi tiết kiệm nhiều hơn` · `tiền gửi dân cư YoY` (+47%) | `Tiền gửi dân cư` · `... YoY · T8/26` (+13%) | BL-02; kết luận "gửi nhiều hơn" không còn được số hỗ trợ | git diff |
| 12 | RETAIL_BRIEF.headline | `mạnh nhất từ 2022` | `tăng hai chữ số danh nghĩa (chưa loại giá)` | không có chuỗi chứng minh "mạnh nhất từ 2022"; số là danh nghĩa | git diff |
| 13 | chSectorVal method note | `Không phải toàn ngành. Vẽ mỗi 5 phiên.` | thêm: P/E là TTM chưa phản ánh KH lỗ 2026 của PNJ, đọc cùng P/B; ngưỡng ẩn ≥60x hoặc ≤0 và số điểm bị ẩn (tính động) | BL-05 | git diff |
| 14 | KPI spk-pe sub | `P/E chuỗi bán lẻ · ngày` | `P/E TTM chuỗi bán lẻ (MWG, FRT) · ngày` | BL-08 rổ | git diff |
| 15 | chRetail method note | (không có) | thêm câu Tết 2026: 17/02, 2027: 06/02, đọc T1–T2 gộp | BL-16 | git diff |
| 16 | chGoldGap method note | (không có) | thêm "Số này đã cũ N ngày: SJC (WiData) <ngày> là <giá> triệu/lượng, so 144,8 ngày 11/10/2026" (N, giá lấy động từ blocks.gold) | BL-12 | git diff |
| 17 | chFinRev method note | `Lợi nhuận sau thuế theo định nghĩa nguồn (hợp nhất).` | doanh thu hợp nhất; LNST là cổ đông mẹ với MWG, mã khác chưa xác minh; PNJ Q4/2025 981,4 vs 1.218,1 (CONFLICT, giữ số chart) | BL-09 | git diff |
| 18 | scripts/cycle_configs/retail.py | formula real_yoy: `NSO không công bố deflator riêng cho bán lẻ` | NSO chỉ công bố mức loại trừ giá cộng dồn (9T/2026 +7,8%); proxy cùng kỳ ≈ +7,6% | BL-07 | git diff |
| 19 | retail.py notes | (không có) | thêm ghi chú: chế độ momentum là động lượng cầu vĩ mô, không phải chu kỳ lợi nhuận | BL-10 | git diff |
| 20 | retail.py note credit/deposits | thiếu | thêm "Vai trò dẫn là giả thuyết ..." | BL-10 | git diff |
