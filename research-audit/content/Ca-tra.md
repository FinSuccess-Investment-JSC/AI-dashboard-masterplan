# Content log: Ca-tra

Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp. Mọi thay đổi chữ dưới đây là sửa hoặc làm rõ phạm vi; khôi phục bằng `git diff Ca-tra/` (chưa commit) hoặc chép lại nguyên văn cũ.

| Vị trí | Nguyên văn cũ | Mới | Lý do | Nội dung tương đương còn ở đâu |
|---|---|---|---|---|
| index.html fiscbar | "khung nghiên cứu gốc 09/10/2026 · rà soát 09/11/2026" | "khung nghiên cứu gốc 09/10/2026 · dữ liệu BCTC và giá cập nhật đến 10/12/2026" | Lỗi thời so dữ liệu (F17) | Ngày khung gốc 09/10/2026 giữ nguyên |
| index.html hero tag | "Bản nghiên cứu: 09/10/2026 · rà 09/11/2026" | "Bản nghiên cứu: 09/10/2026 · dữ liệu đến 10/12/2026" | như trên | như trên |
| index.html ts-03 chart-sub | "lần · rổ mã theo dõi (VNDirect) · mỗi 5 phiên · P/B ở bảng" | thêm "rổ 7 mã gồm tôm (FMC, CMX, MPC); IDI hợp nhất trong ASM nên tính trùng" | P/E rổ 7 mã không phải P/E cá tra (F11) | Danh sách mã vẫn ở dòng nguồn của chart |
| index.html KPI P/E sub + seafood-dashboard.js spk-pe | "VNDirect" / "P/E thủy sản · <ngày>" | "VNDirect · rổ 7 mã gồm tôm" / "P/E rổ 7 mã gồm tôm · <ngày>" | như trên | |
| seafood-dashboard.js sourceLine chSectorVal | "... Không phải toàn ngành. Vẽ mỗi 5 phiên." | thêm "IDI hợp nhất trong ASM nên tính trùng; rổ gồm 3 mã tôm...; phân vị lịch sử còn ngắn, bằng chứng của valuation-backtest chưa đủ: không đọc P/E thấp là rẻ." | Tránh đọc P/E thấp là rẻ khi evidence "Insufficient" (F11) | valuation-backtest (không đổi) |
| index.html ts-60 | Cột "Kết quả 6T/2026"; "LNST 779", "LNST 330 (−29%)", "LNST 106 (+70,9%)", "LNST 215 (+170%)" | Thêm nhãn phạm vi: "(phạm vi chưa rõ)", "hợp nhất = cổ đông mẹ", "LNST hợp nhất"; thêm cột "BCTC WiData: hợp nhất · cổ đông mẹ" điền động từ SEAFOOD_FIN (6T, 9T, % kế hoạch VHC) | Bảng trộn hợp nhất và cổ đông mẹ (F02) | Số báo cũ giữ nguyên cột cũ; cột mới do app/pang-audit-notes.js |
| index.html ts-60 ghi chú | "IDI: một nguồn khác ghi LNST 6T giảm — cần kiểm BCTC." | thêm câu phạm vi kế hoạch và nguồn cột BCTC | Làm rõ | |
| index.html ts-t1 (fold bố cục cũ) | "▲ VHC · ANV" | "▲ doanh nghiệp có tỷ trọng Trung Quốc: IDI ~30% (BCTN 2025), VHC ~10% (T8/2026); ANV chưa có tỷ trọng" | ANV không có bằng chứng tỷ trọng (F08) | company_market_share.json, overview.js firm_markets |
| index.html ts-t3 (fold) | Tiêu đề "Thức ăn đắt, biên cá tra hẹp"; "giá cá nguyên liệu, chi phí thức ăn, biên gộp nhóm cá tra" | Tiêu đề "Biên gộp cá tra thu hẹp"; thêm "giá cá nguyên liệu cao có lợi cho doanh nghiệp tự nuôi (VHC, ANV), chỉ ép doanh nghiệp mua cá ngoài" | Kiểm định chu kỳ cho thấy giá cá và biên rổ cùng chiều (r +0,76, n=27); nhân quả "thức ăn đắt" chưa có bằng chứng (r -0,16, weak) (F09) | Số Q2 ANV, giá thành nuôi giữ nguyên |
| index.html ts-05 "Hàm ý" (block bị gỡ khỏi DOM lúc chạy) | "doanh nghiệp bán nhiều sang Trung Quốc (VHC, ANV) có thêm đầu ra" | "Trung Quốc thêm đầu ra cho doanh nghiệp có tỷ trọng thị trường này (IDI ...; VHC ...; ANV chưa có tỷ trọng)" | F08; mã chết nhưng dễ bật lại | |
| index.html ts-02 (block bị gỡ lúc chạy) | "khô đậu <b>YoY</b>" | "khô đậu IMF ... YoY (CBOT tuần ở chart Chuỗi cá tra có số khác)" | CONFLICT IMF vs CBOT (F01) | |
| seafood-dashboard.js chPangDuty insight (mã chết, không có phần tử chPangDuty) | "đẩy ANV sang Trung Quốc, Brazil" | "làm giảm giá bán ròng vào Mỹ của ANV" | Không có bằng chứng ANV chuyển sang TQ/Brazil (F08) | Chart CBPG ở pang-policy.js |
| seafood-dashboard.js SEAFOOD_BRIEF (mã chết) | "Lợi nhuận quý III giảm do thuế Mỹ" | "LNST quý III của rổ VHC, ANV, IDI giảm so cùng kỳ; Mục 301 hiệu lực 24/07/2026 nhưng chưa tách được tác động" ; nhãn "khô đậu IMF YoY (CBOT tuần ở chart khác số)"; thêm chú thích mã chưa hiển thị | Nhân quả không số (F18) | |
| seafood-dashboard.js KPI spk-pang | "nghìn đ/kg · <ngày>" | "nghìn đ/kg · điểm giữa khoảng giá VASEP · <ngày>" | Định nghĩa giá cá (F04); xác minh trong scripts/fetch_vasep_prices.py midpoint() | |
| pang-chain.js pg-302, pg-322 sub | (không nhắc nguồn khô đậu của tab Chu kỳ) | thêm "tab Chu kỳ dùng khô đậu IMF/FRED, số khác nguồn này" | CONFLICT (F01) | |
| pang-overview.js pg-541 sub | "% kim ngạch xuất khẩu cá tra · năm · Trung Quốc của doanh nghiệp gồm Hồng Kông" | "... mỗi thanh ghi năm riêng, doanh nghiệp và toàn ngành không cùng kỳ · Trung Quốc của doanh nghiệp gồm Hồng Kông, toàn ngành theo VASEP chưa nêu có Hồng Kông" | Khác kỳ và phạm vi (F14) | |

Thêm mới (không phải tinh gọn): app/pang-audit-notes.js chèn một đoạn đầu mục 05 tab Chu kỳ (số ô được ủng hộ/tổng, số sự kiện, phân kỳ giá cá với LNST rổ quý gần nhất) và điền cột BCTC của ts-60. Số lấy động từ data/cycle/seafood*.js và SEAFOOD_FIN.

Ứng viên content_candidates (ts-02/ts-05/ts-t*/ts-04 lặp số): KHÔNG tinh gọn. ts-02, ts-04, ts-05 đã bị gỡ khỏi DOM lúc chạy (đo bằng Playwright), ts-t1..t3 nằm trong fold "bố cục cũ" đã thu gọn; không có gì hiển thị lặp thêm để gỡ.
