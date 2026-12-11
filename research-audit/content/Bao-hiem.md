# Content log: Bao-hiem (đợt 2)

Tất cả thay đổi chữ nằm trong `Bao-hiem/app/insurance-dashboard.js` (JS sinh insight) và `Bao-hiem/cu.html`. Khôi phục: `git diff -- Bao-hiem/app/insurance-dashboard.js Bao-hiem/cu.html` rồi hoàn tác hunk. Không xóa bảng dữ liệu doanh nghiệp, key financials, nguồn, cảnh báo phương pháp.

| Vị trí | Nguyên văn cũ (rút gọn) | Lý do | Nội dung tương đương còn ở đâu |
|---|---|---|---|
| chClaimLines insight | "Xe cơ giới bồi thường cao nhất (~40–45%) và sức khỏe đang tăng theo chi phí y tế ... PTI, MIG ... PVI, BVH chịu rủi ro thiên tai" | Số tĩnh, chart rỗng (thiếu cột Wi); nhận định nhà đầu tư không có dữ liệu | Thay bằng câu động (nghiệp vụ cao nhất quý gần nhất) chỉ hiện khi có dữ liệu; nguồn 9T ở chart chNlLines |
| chInvMix insight | "55–80% tiền gửi ... BVH ~25% TPCP dài hạn và ~54% tiền gửi ... cổ phiếu 1–10%" | Số tĩnh trên chart rỗng | Cơ chế tái tục giữ lại (câu ngắn), số theo chart khi có dữ liệu |
| chRevMix insight | "BIC nghiêng sức khỏe (~50–60% phí) ... sức khỏe tiếp tục +20%/năm" | Số tĩnh lặp chart/bảng; dự báo +20% không có nguồn | Chart + bảng tbl-rev-mix |
| chProfitMix insight | "BVH: lợi nhuận gần như toàn bộ từ tài chính ... là cổ phiếu lãi suất ... MIG, BIC nghiệp vụ lớn hơn tài chính" | Dựa trên 1 quý nhiễu (BVH Q3/26 bị loại do |x|>300%) | Bảng tbl-profit-mix (4 quý mỗi mã) + ghi chú nguồn nêu mã bị loại |
| chClaimQ insight | "hoa hồng và chi phí quản lý (thường 30–40% phí) ... mã trên ~55% gần như không còn lãi ... dưới 35% (MIG, BIC) là nhóm có lãi thật" | Số 30–40% không nguồn; danh sách mã tĩnh | Câu động (mã dưới 35% / trên 55% từ dữ liệu), ghi ngưỡng quy ước; combined ratio nêu ở note cu.html |
| chNlLoss insight | "đỉnh Q3/2024 (~49% do Yagi) ... VNR vượt 60–80%" | Số tĩnh sai (dữ liệu 47,8%) | Câu động: đỉnh 16 quý và VNR cao nhất tính từ dữ liệu |
| chNlSD insight | "Q3/2024 bồi thường vọt do bão Yagi; 2025 giảm lại về mức thường ... phí tăng nhanh hơn bồi thường thì lãi bảo hiểm gốc tốt lên" | Nhận định điều kiện không phản ánh Q3/26 (phí +15%, bồi thường +16%) | Câu động theo chênh lệch phí và bồi thường |
| chLifePrem insight | "gần như đi ngang từ 2023 ... chi trả ~x% là mức cao, phần lớn là đáo hạn và hủy hợp đồng" | Nguyên nhân không có dữ liệu | Câu động: YoY, quý trước, chi trả/phí thuần, cùng kỳ |
| chFin insight | "lãi suất tăng từ cuối 2025 bắt đầu vào kết quả ... động lực lợi nhuận chính 2026–2027" | Nhân quả/dự báo không kiểm định | Câu động: YoY + nguyên nhân khả dĩ |
| chYield insight | "tác động trễ 2–4 quý, mạnh nhất với nhân thọ" | Không kiểm định | Giữ cơ chế ở dạng giả định; so sánh cùng kỳ động |
| chYieldLag insight | "Lợi nhuận tài chính đi theo lãi suất của 2 quý trước ... đáy ~2,2–2,5% giữa 2024–2025" | Lag 2 quý không kiểm định; đáy thực tế 2,1% T2/24 | Câu động (đáy/mức cuối tính từ gbond) + ghi chưa kiểm định ở note nguồn |
| chNlDemand note/insight | "sản lượng xe là chỉ báo dẫn của phí xe cơ giới; xe mới bán ra ... hỗ trợ trực tiếp PTI, MIG, BIC" | Không kiểm định; sản lượng ≠ bán ra | Ghi "proxy, chưa kiểm định"; số lũy kế động |
| chNlLines insight | "tài sản kỹ thuật ... mạnh của PVI. Xe cơ giới tăng chậm nhất dù sản lượng xe tăng mạnh: cạnh tranh giá phí" | Nguyên nhân không có nguồn | Số 9T trong bảng dữ liệu của chart |
| chMarket insight | "Phần lớn chi trả là nhân thọ (đáo hạn, hủy hợp đồng); phi nhân thọ thì ngược lại ..." | Không có nguồn tách chi trả | Số phí +16,6% / −5,2% (nguồn Hiệp hội) |
| tbl-sens insight | "BVH ~1.670 tỷ ... gần nửa LNTT ... cổ phiếu lãi suất thuần; PVI, BIC, VNR nhạy 10–15% LNTT ... đã tăng gần 1 điểm % từ cuối 2025" | BIC/VNR không tính được (—); BVH tiền gửi là quỹ chịu lãi cam kết | Câu động chỉ nêu mã có số, ghi "cận trên, trước thuế, chưa trừ phần chia khách"; sens-note giữ nguyên |
| bh-01 chain-insight | "bồi thường + chi phí ≈ 95–100% phí ... nên lãi suất tiền gửi và TPCP tăng là tin tốt" | Số không nguồn; nhân thọ chịu lãi suất cam kết | Cơ chế giữ, bỏ số và kết luận một chiều |
| cu.html bh-02 đoạn 2-3 | "Phi nhân thọ đang ở pha tốt." / "Lãi suất đã quay đầu tăng ... Big4 5,9%" | Không bám dữ liệu Q3 (phí +15%, bồi thường +16%); 3 số lãi huy động | Câu mới + 2 span động (#bh02-nl, #bh02-rate); số Big4 giữ ở dạng fallback có nhãn nguồn |
| Catalyst headline | "ở pha tốt nhất nhiều năm ... tái bảo hiểm rẻ hơn" | Đánh đồng phí tăng với pha tốt | Headline động: phí vs bồi thường, TPCP, ROL kèm nguồn |
| Catalyst tên hàng | "Bồi thường thấp hơn tăng phí", "Nhân thọ chưa hồi", "PNT rẻ đi, BVH đắt lên" | Tên khẳng định không đúng dữ liệu | Tên trung tính; trạng thái vẫn tính từ ngưỡng |

Không còn ứng viên tinh gọn BH-18 (lặp số YoY với bảng): không tự xóa, chỉ thay các câu nêu số tĩnh bằng câu động ngắn.
