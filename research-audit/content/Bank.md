# Content log · Bank · 11/12/2026

Mọi thay đổi chữ nằm trong `Bank/app/bank-wi.js` (khôi phục: `git show HEAD:Bank/app/bank-wi.js`). Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp.

| Vị trí | Nguyên văn cũ (rút gọn) | Lý do | Nội dung tương đương còn ở đâu |
|---|---|---|---|
| Insight deposit-rates | "Mức tăng ~120 bps trong 10 tháng đi thẳng vào COF ... Kỳ hạn 1–3 tháng SOBs 2,375% thấp hơn nhiều ... đường cong huy động dốc." | Số cứng ngược dữ liệu (LS SOBs đã hạ từ 5,9% xuống 5,40%); 2,375% không kiểm được | Chuỗi và bảng niêm yết từng bank trong cùng card; câu mới tính từ dữ liệu (đỉnh, hiện tại) |
| Insight money-market | "...kỳ hạn 1 tháng vẫn gần trần cho vay qua đêm NHNN (5%) ... (0,75%–12,49%) ... giữ 4,5% từ Q2/2023" | Sai số: 1T = 6,8% > 5%; min ON = 0,48%; "từ Q2/2023" không kiểm được | Câu mới: min/max tính từ dữ liệu, lãi suất điều hành kèm ngày cập nhật |
| Insight omo | "dưới đỉnh ~300 nghìn tỷ hồi tháng 6 ... ON hạ trong khi OMO lưu hành tăng lại là điều hòa thanh khoản" | Đỉnh dữ liệu = 255 nghìn tỷ (09/09); kết luận không có căn cứ | Đỉnh tính từ dữ liệu; chart OMO giữ nguyên |
| Insight fx | "áp lực VND đã dịu khi DXY về 104,7 ... rủi ro đảo chiều nếu DXY quay lại vùng 101" | Ngược số: DXY 104,7 là đỉnh mẫu (98,3–104,7) | Câu mới có điều kiện theo dữ liệu (đỉnh mẫu hay không) |
| Insight bonds-macro | "lợi suất trúng 10Y 4,43% nhích lên mỗi tuần từ 4,35% (7/2026) — chi phí vốn dài hạn đang tăng dần" | Dữ liệu 10Y chỉ có 4,43% (14/10, 21/10) | Hai mốc 10Y sớm nhất/mới nhất lấy từ bảng đấu thầu trong card |
| Insight macro (không render) | "GDP thực Q2/2026 ... 8T ... 6T ... thặng dư 20 tỷ USD năm 2025" | Nhãn kỳ sai (điểm cuối Q3, 10T, 9T) | Nhãn lấy từ điểm cuối từng chuỗi; cán cân cùng kỳ năm trước lấy từ chuỗi nếu có |
| Insight bonds | "tháng 8/2026 ... cao hơn lãi suất 12 tháng niêm yết ~5,9–6,0%" và gap "Tháng 9/2026 mới là snapshot đến 11/09 ..." | Hardcode lỗi thời | Tháng cuối trong dữ liệu + ngày quan sát; LS SOBs cùng tháng lấy từ dữ liệu |
| Insight valuation | "...thị trường đang chiết khấu biên nén và nợ sớm tăng ... TPB/SHB/OCB/VAB dưới 0,9x với ROE 13–17%" | Đánh đồng định giá thấp với nguyên nhân; danh sách cứng | Quan sát có số, nhóm dưới 0,9x tính từ dữ liệu, ghi rõ chưa tách được nguyên nhân |
| Đọc nhanh (mt1) | "ROE ngành vẫn 17,6% nhờ CIR hạ; P/B ngành đang chiết khấu biên nén và nợ sớm." | Nhân quả không kiểm định; ROE chứa VCB Q2 | Câu mới: ROE TTM + CIR + cờ VCB, P/B kèm ngày |
| Đọc nhanh (mt1) | "Lãi suất 12T SOBs 5,9% (+~120 bps từ T9/2025) chưa phản ánh hết vào COF; dự báo 12T cuối 2026 dao động 6,0–8,3%." | LS hiện 5,40%; dự báo thuộc block forecast không hiển thị | LS niêm yết lấy từ dữ liệu; chart deposit-rates |
| Đọc nhanh (mt1) | "hệ thống bù bằng GTCG (coupon 8–9,7%) và cửa sổ OMO" | Hardcode coupon; nhân quả | Số phát hành, coupon, OMO lưu hành lấy từ dữ liệu kèm kỳ |
| Đọc nhanh (mt1) | "Trạng thái ngành theo quy tắc: quy mô tăng nhanh nhưng giá vốn và nợ sớm xấu đi → tăng trưởng có điều kiện" | Câu cố định bất kể dữ liệu | Sinh từ 3 điều kiện thực tế (chênh tín dụng/huy động, COF vs YEA, nhóm 2 và bao phủ) |
| Insight services-demand | "...nhưng cán cân chuyển sang thâm hụt YTD" | Block không có chuỗi YTD | Ghi chú cán cân tháng dưới chart; YTD ở block macro |
| Insight income | "63–95% TOI quý 2/2026", "thu khác 9–15%", "(thu hồi nợ đã xử lý)" | Hardcode | Khoảng min–max tính từ dữ liệu; "có thể gồm" thay cho khẳng định |
| Insight repricing | "17–22% tài sản ở chứng khoán AFS" | Hardcode | Tính từ afs_pct |
| Insight bank-ratios | "VPB/HDB/MBB NIM trên 4%, BID/SHB/VCB dưới 3%; CASA cao (TCB, MBB, VCB >32%)" | Danh sách cứng, không kiểm được | Top/bottom 3 NIM tính từ dữ liệu; bảng từng bank trong card |
| Insight credit | "Nếu 7 tháng đã dùng ..." | Dữ liệu đã đến tháng 8 | Nhãn tháng từ dữ liệu |
| Hero (JS, không còn hiển thị) | "Dữ liệu ngoài Wi có nguồn xác minh. Wi: 20/20 nhóm đã nối" | Sai: 5 block đã nối nhưng chưa có host | "Wi: 20 nhóm đã nối, 15 đang hiển thị"; global-gap liệt kê 5 block chưa hiển thị |
| Tiền tố insight | "AI · 11/09/2026 · dữ liệu Wi kiểm ..." | Ngày gắn lên số tính lại 02/12 | "AI · khung 11/09/2026, số tính lại từ dữ liệu Wi kiểm ..." |

Không làm: gập 5 thẻ trống (cash, refinancing, credit-room, safety, property-proxy) vào danh sách; gộp 3 khối chữ giới hạn dữ liệu (global-gap, hero-aside, bank-framework). Lý do: thay đổi layout/cấu trúc và khối chữ chứa cảnh báo phương pháp; chuyển thành quyết định của điều phối viên.
