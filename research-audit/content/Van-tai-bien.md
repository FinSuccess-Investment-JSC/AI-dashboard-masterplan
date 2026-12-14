# Content log Vận tải biển (11/12/2026)

Không xóa chart, bảng, nguồn hay cảnh báo nào. Chỉ viết lại câu sai/lỗi thời; chữ cũ ghi dưới đây để khôi phục (git diff Van-tai-bien/index.html, Van-tai-bien/app/shipping-dashboard.js).

| Vị trí | Nguyên văn cũ | Lý do | Nội dung mới / còn ở đâu |
|---|---|---|---|
| shipping-dashboard.js insight chTanker | "BDTI N điểm là mức cao nhất của chuỗi, gấp hơn 5 lần một năm trước; BCTI cũng gấp gần 4 lần. Nguyên nhân là Hormuz gần như đóng từ tháng 3/2026 ..." | Sai: BDTI 5.198 (09/12/2026) < đỉnh 7.019 (30/10/2026); gấp 3,9 lần, không phải 5 | Câu sinh từ dữ liệu: giá trị, tỷ lệ cùng kỳ, đỉnh chuỗi và % so với đỉnh; nhân quả Hormuz viết là "cùng lúc", ghi cước không đơn điệu theo lưu lượng |
| catalyst hàng 1 (Cước tàu dầu thô) | tên "Cước tàu dầu thô lập đỉnh"; "Cao nhất chuỗi từ 2023" | Sai như trên | "Cước tàu dầu thô ở vùng cao"; "Đỉnh chuỗi X (ngày), hiện Y% đỉnh; đáy 12 tháng Z" tính động |
| catalyst hàng BDI | "Vùng 2.900–3.200 từ T5/2026; đáy đầu 2025 735" | Số cứng lệch dữ liệu (T6 2.501) | Đáy/đỉnh 12 tháng cuối tháng, tính động |
| catalyst TC Aframax | "(ký ~55)" / "về dưới 55" | Số cứng không ghi nguồn/ngày | Ghi "ACBS 8/2026" |
| catalyst định giá + headline | "Thị trường chưa trả cho cước đột biến"; "định giá chưa phản ánh"; "Hormuz đóng và Biển Đỏ chưa hồi đẩy cước tanker lên đỉnh" | Đánh đồng P/E trailing thấp với định giá rẻ khi lợi nhuận ở đỉnh chu kỳ; nhân quả khẳng định quá mức | "P/E trailing thấp khi lợi nhuận ở đỉnh chu kỳ"; headline "cước tanker cao cùng lúc Hormuz gián đoạn ..." |
| insight chBdi | "cầu than, quặng, ngũ cốc tốt trong khi orderbook hàng rời thấp. Đây là cửa sổ để VOS, VNA bán tàu cũ giá cao hoặc ký TC dài." | Không có chuỗi cầu từng loại hàng; orderbook hàng rời đang tăng (Breakwave 11,0% -> 16,1%) | Nêu 14% (Clarksons giữa 2026) và 16,1%/11,0% (Breakwave, có ngày) |
| insight chOrderbook | "Hàng rời 14% là phân khúc cung chặt nhất, giữ cước VOS, VNA lâu hơn." | Như trên; "giữ cước lâu hơn" không có bằng chứng | "orderbook thấp nhất ba phân khúc; Breakwave 30/11/2026 đo 16,1% ..., đang tăng" |
| insight chSea | "Lũy kế 9T/2026 ... khớp với cước cao ... quãng đường dài hơn là dấu hiệu tuyến đi vòng" | Nhãn kỳ cứng 9T, số tính tới T11 | Nhãn kỳ động (11T/2026); "tương thích với tuyến đi vòng nhưng NSO không tách nguyên nhân" |
| insight chTrade | "XNK tăng trên 25% lũy kế là nền cầu tốt ..." | Dữ liệu 11T +46% | Tính động lũy kế XNK (+46%), ghi giá trị USD không phải TEU |
| insight chChoke | "... đây là lý do BDTI lập đỉnh ... Hai eo mở lại là rủi ro giảm cước lớn nhất" | Không đơn điệu: BDTI cuối tháng T3 3.705, T6 1.914, T10 7.019; "rủi ro lớn nhất" không có bằng chứng | Nêu 3 điểm BDTI từ dữ liệu, Biển Đỏ so 2023 và T1–T7; "kịch bản làm tấn-dặm giảm"; ghi tháng chưa đủ ngày |
| insight chuỗi giá trị | "lợi nhuận đi sau cước 2–4 quý" | Mâu thuẫn config (0–1 quý) và kiểm định (lag 0–4 tháng, chưa chắc) | "độ trễ tùy tỷ trọng TC; kiểm định thử lag 0–4 tháng, chưa ủng hộ chắc chắn" |
| index.html vt-02 đoạn 1 | "Cước tanker ở đỉnh vì Hormuz đóng ... BDTI gấp hơn 5 lần cùng kỳ" | Sai số, nhân quả | Tiêu đề "cùng lúc Hormuz bị gián đoạn"; "gấp N lần (ngày)" nạp động vào span vt02-bdti-x |
| index.html vt-02 đoạn 2 | "Biển Đỏ hồi một nửa." | Bab el-Mandeb ~35% mức 2023 (27,8 vs 79), giảm từ ~35 (T1–T7) còn ~27 (từ T8) | "Biển Đỏ chưa hồi, Bab el-Mandeb còn ~35% mức 2023"; Suez ~54% |
| index.html vt-02 đoạn 3 | "Hàng rời là phân khúc cung chặt nhất." | Như chOrderbook | Orderbook thấp nhất (14%) nhưng đang tăng (16,1%) |
| fiscbar + footer | "rà soát 09/11/2026" | Dữ liệu tới 09/12/2026 | "rà soát 11/12/2026" (+ ghi số cứng có ngày) |
| KPI spk-pe, chSectorVal | "P/E vận tải đường thủy" | Không rõ trailing | "P/E trailing ..."; sourceLine ghi trailing tại đỉnh và PVP tính trùng |
| ship-finance.js | tile "LNST TTM nhóm đã chọn" | Hợp nhất vs cổ đông mẹ lệch 15-18% | "LNST hợp nhất TTM ..." + dòng giải thích trong Phương pháp |
| index.html vt-60 | (giữ nguyên số cũ) | Số báo chí lệch ship-financials.json | Thêm dòng nhỏ "VNDirect (hợp nhất)" 6T, 9T, cổ đông mẹ, %KH 9T mỗi mã; ghi lệch PVT, VTO trong ⓘ |

Ứng viên tinh gọn chưa làm (vì chữ mang số liệu độc nhất, không an toàn tự động):
- C1 vt-02: ba đoạn có số PortWatch, Breakwave (bảo hiểm chiến tranh 7,5–12,5%), container +54% không lặp ở chỗ khác. Chỉ sửa câu sai.
- C2 vt-62: bảng cuối 2025/Q2/mới nhất là snapshot có nguồn (Handybulk, HARPEX), không lặp chính xác với chBdi.
- C3 vt-t1..t4 (ẩn): không đụng.
