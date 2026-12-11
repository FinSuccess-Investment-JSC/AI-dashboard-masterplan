# CONTENT REMOVAL LOG

Gộp từ `content/<Trang>.md`. Mỗi mục: vị trí, nguyên văn cũ, lý do, nơi còn nội dung tương đương, cách khôi phục (`git show 32dd3b2d8:<file>`). Không chart nào bị xóa.


## Ban-le

### Content log Ban-le (11/12/2026)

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


## Bank

### Content log · Bank · 11/12/2026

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


## Bao-hiem

### Content log: Bao-hiem (đợt 2)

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


## Bat-dong-san-KCN

### Content log: Bat-dong-san-KCN (đợt 2)

Không xóa chart, bảng dữ liệu, nguồn, cảnh báo. Chỉ các thay đổi chữ sau.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Bat-dong-san-KCN/app/kcn-charts.js` insight `chKcnRent` (markup đã gỡ khỏi DOM, là fallback) | "Giá thuê đất miền Nam cao hơn miền Bắc khoảng 35% và tăng chậm hơn, trong khi lấp đầy cũng cao hơn (76% so với 64%): cầu miền Nam bị giới hạn bởi quỹ đất, miền Bắc bị giới hạn bởi cung mới. Đây là giá chào, không phải giá ký thực tế." | Số cứng đã cũ (dữ liệu hiện Nam 75,8%, Bắc 65,0%; 64% là Q2), nhận định nhân quả không kiểm chứng | Chart "Nguồn cung và lấp đầy" (kcn-su-occ / kcn-mk-supply) và ma trận kcn-re-power vẫn đọc số động; câu mới giữ cảnh báo "giá chào" | git diff của file |
| 2 | `kcn-charts.js` insight `chFdiMfg` (markup đã gỡ) | "...FDI nhóm này là chỉ báo cầu sớm 2–6 quý trước khi doanh nghiệp KCN ghi doanh thu bàn giao đất." | Viết như kết luận trong khi kiểm định 0/42 supported | Câu mới: "được giả thuyết... kiểm định ở tab Chu kỳ chưa xác nhận độ trễ" | git diff |
| 3 | `scripts/cycle_configs/kcn.py` note `fdi_registered_ttm`, driver `d_fdi_commit`, meta_notes | "Giả thuyết dẫn doanh thu KCN khoảng 5-6 quý..." / "Vốn FDI đăng ký là tín hiệu sớm của cầu thuê đất KCN" | Thêm phạm vi (toàn nền kinh tế, gồm TP.HCM, góp vốn) và "kiểm định chưa xác nhận" (không ghi p để khỏi lỗi thời; số nằm ở validation) | Thêm, không bỏ ý cũ | git diff |
| 4 | `index.html` dòng 128, 142, 267 | "25/11/2026", "rà 25/11/2026" | Ngày cũ hơn dữ liệu (workbook build 04/12, HSC 01/12, BCTC 10/12) | Ngày mới | git diff |

Không thực hiện (giữ nguyên, có lý do):
- C1 bảng kcn-03 (Doanh nghiệp theo dõi và biến quyết định): là bảng doanh nghiệp với cột "biến quyết định" riêng, không lặp nguyên văn Explorer/Tài chính ngành, theo quy tắc không xóa bảng doanh nghiệp.
- C2 dataline Bắc 9T/2026 trong kcn-workspace.js: có nguồn, kỳ; con số trùng news.json nhưng chuyển vào dữ liệu cần sửa builder workbook (ngoài phạm vi an toàn). Giữ.
- C4 chart-sub dài: không tìm thấy câu trùng nguyên văn đủ rõ để gọn mà không mất cảnh báo; giữ.
- Kết luận/catalyst: các thẻ kcn-insights là luật có bằng chứng và ngưỡng hiển thị (quan sát có số -> hàm ý), không viết lại.
- F16 sector-assessment rỗng: cần chủ sở hữu duyệt, không tự điền.


## Bat-dong-san

### Content log: Bat-dong-san (11/12/2026)

Chỉ ghi chữ bị thay hoặc làm nhẹ. Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp. Khôi phục: `git diff -- <file>` rồi hoàn tác hunk tương ứng (worktree `wt-research-audit`, chưa commit).

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Bat-dong-san/index.html` bds-02, ô tóm tắt | "Đã qua đỉnh khối lượng, giá bắt đầu quay đầu. ... Cả ba bước đã xuất hiện; riêng ..." | Kết luận "giá quay đầu" dựa 1 điểm CBRE nhạy cơ cấu dự án (Q4/2025 đã giảm 13%) | Câu mới nêu giá giảm ở Q3/2026 và "một quý giảm cùng kỳ, nhạy cơ cấu dự án"; số liệu nằm trong bảng ngay dưới | hoàn tác hunk bds-02 |
| 2 | index.html bds-02, hàng Giá sơ cấp HN | "−9% so quý trước, lần giảm đầu tiên của chu kỳ" | Sai: Q4/2025 giảm 13% (90 → 78, hn_series.json) | "−9% so quý trước, −6% so cùng kỳ (CBRE); Q4/2025 đã giảm 13% (90 → 78), giá nhạy cơ cấu dự án" (−6% lấy từ ghi chú hn_series Q3/2026) | như trên |
| 3 | index.html bds-02, tiêu đề cột | "Mốc đỉnh" | Mốc không phải đỉnh chu kỳ (giao dịch đỉnh 2022Q2 = 282.097; tồn kho mới nhất mới là cực đại) | "Mốc so sánh"; ô giao dịch ghi "cao nhất trong chuỗi Q1/2023–Q3/2026; WiData ghi đỉnh 2022Q2 là 282.097" | như trên |
| 4 | index.html bds-02, Hàm ý | (kết thúc ở "VHM đã có quý giảm đầu tiên.") | Tách fundamentals khỏi giá cổ phiếu | Thêm 1 câu: "Đây là nhận định về kết quả kinh doanh, chưa phải về giá cổ phiếu hay định giá." (thêm, không bớt) | bỏ câu thêm |
| 5 | index.html bds-03, cột "Đọc ở tab" | "Pháp lý dự án · Vốn & Trái phiếu"; "Cung – Cầu (CPI nhà ở, FDI)"; "Cung – Cầu (Nhà ở)" | Tên tab cũ, không còn trong khung hiện tại | "Bức tranh ngành › 06 Chính sách ... · 02 Đất, vốn & chi phí", "› 01 Toàn thị trường", "› 04 Giao dịch, giá & tồn kho" | hoàn tác hunk bds-03 |
| 6 | index.html bds-35 | "+11,59% YTD, +16,59% YoY" | Lệch dataset (credit_total: 20.769.227 / 18.594.930 = +11,69%; / 17.780.780 = +16,81%) | Số tự tính đứng trước, số báo chí giữ trong câu ("báo chí nêu +11,59% và +16,59%") | hoàn tác hunk |
| 7 | realestate-dashboard.js insight chFdiRe | "FDI vào bất động sản chủ yếu chảy vào khu công nghiệp, kho vận và nhà ở cao cấp, nên là tín hiệu cho nhóm KCN và cho thuê hơn là nhà ở đại chúng." | Không có số tách phân khúc trong repo | Câu mới: "Nguồn chưa tách phần chảy vào khu công nghiệp, kho vận hay nhà ở nên chưa quy được cho nhóm niêm yết nào." Câu về vốn đăng ký dồn vào thương vụ lớn giữ nguyên | hoàn tác hunk |
| 8 | insight chSteel | "giá tăng 10% làm chi phí xây dựng căn hộ tăng khoảng 1–2% tùy loại hình" | Số không có nguồn | "dashboard chưa có tỷ trọng thép trong chi phí xây dựng nên không quy đổi ra %"; luận điểm biên/giá sơ cấp giữ, đổi thành "có thể" | hoàn tác hunk |
| 9 | insight chCreditGap | "khoảng cách này đi trước lãi suất vay mua nhà vài tháng và đi trước room tín dụng" | Khẳng định thời điểm không kiểm được (không có lãi suất vay mua nhà theo tháng) | "là giả thuyết ...; dashboard chưa có lãi suất vay mua nhà theo tháng để kiểm" | hoàn tác hunk |
| 10 | insight chCpiHousing | "nằm ở tab Giá – Chi phí – Margin" | Tên tab cũ | "Bức tranh ngành › 04 Giao dịch, giá & tồn kho" | hoàn tác hunk |
| 11 | insight chGdpRe | "Quý IV luôn cao vì ghi nhận bàn giao cuối năm" | Nguyên nhân không có bằng chứng; "luôn" không gắn số | Câu động, đếm trên chuỗi hiển thị: "Quý IV cao hơn quý III ở n/m năm trong chuỗi hiển thị (a–b)." (hàm q4note) | hoàn tác hunk + hàm q4note |
| 12 | re-finance.js | nhãn "LNST", "LNST TTM nhóm đã chọn", sub-title ROE | Không nói rõ hợp nhất vs cổ đông mẹ (Chu kỳ dùng cổ đông mẹ) | "LNST hợp nhất", ghi chú "tính trên LNST hợp nhất (cả phần cổ đông thiểu số; tab Chu kỳ dùng LNST cổ đông mẹ)" | hoàn tác hunk |
| 13 | scripts/cycle_configs/re.py, note txn + mode docstring | "Q3/2023 và Q3/2024 bị loại vì trùng 121.000 ... Chỉ 13 quý YoY sạch" | Đã sửa dữ liệu: Q3/2023 giữ, Q3/2024 thay 141.363, thêm Q3/2026 | note mới nêu nguồn và CONFLICT Q2/2024 | hoàn tác re.py + re_txn_q.json |

Không tinh gọn chữ lặp ở bds-02 / ba insight trái phiếu / lớp nguồn-phương pháp: các câu này mang số hoặc cảnh báo riêng, chưa có chỗ details/tooltip an toàn để chuyển mà không đụng cấu trúc, nên giữ nguyên (ứng viên content_candidates: not-done).


## Bia

### Content log: Bia (11/12/2026)

Cách khôi phục chung: `git diff -- <file>` / `git show HEAD:<file>`. Không xóa chart, bảng dữ liệu, nguồn hay cảnh báo phương pháp. Các insight thay bằng câu có số động (hàm tính lúc vẽ từ dữ liệu nạp trên trang).

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu |
|---|---|---|---|---|
| 1 | Bia/app/beer-config.js, insight chBeer (bia-10) | "Sản lượng sản xuất toàn ngành phản ánh cầu và mức chạy máy trước các mốc thuế. Kiểm tiếp sản lượng tháng 12–1 quanh mốc thuế TTĐB 70% (1/1/2027) để tách phần sản xuất kéo trước." | Chung chung, câu "Kiểm tiếp..." lặp ở mọi chart (CC3); thay bằng số tháng cuối + YoY + lũy kế | Số tháng cuối, YoY, lũy kế tính động; cảnh báo DSC/Heineken tích hàng vẫn nằm trong câu mới; next_check ở news.json |
| 2 | idem, insight IIP | "IIP là chỉ số sản xuất, không phải doanh thu; dùng để thấy nhịp chạy máy của nhóm đồ uống so với thực phẩm. Kiểm tiếp IIP đồ uống quý I/2027 sau mốc thuế mới." | Thay bằng IIP đồ uống vs thực phẩm kỳ cuối (động) | Lưu ý "không phải doanh thu" giữ trong câu mới |
| 3 | idem, insight CPI | "Khi CPI nhóm đồ uống tăng nhanh hơn CPI chung, doanh nghiệp đang chuyển được thuế và chi phí vào giá bán. Kiểm tiếp nhóm này tháng 1–2/2027 khi bậc thuế 70% áp dụng." | Khẳng định nhân quả không có bằng chứng (CPI lẫn thuốc lá, cpi_bev -> gm_chg weak, dấu ngược) (F09) | Câu mới nêu số 2 chuỗi và hạn chế "lẫn thuốc lá, chưa có giá bia riêng" |
| 4 | idem, insight khách quốc tế | "Khách quốc tế đi vào sản lượng bia qua kênh nhà hàng, quán, nơi giá bán cao hơn kênh siêu thị. Kiểm tiếp mùa cao điểm quý IV–quý I." | Giả thuyết trình bày như sự thật; tourists -> doanh thu weak (p_adj 0,218) | Câu mới: số liệu kỳ cuối + ghi giả thuyết |
| 5 | idem, insight chBeerGM | "Biên gộp bia phản ánh giá malt, nhôm đã mua và phần thuế TTĐB không chuyển được vào giá. Kiểm tiếp biên gộp quý I/2027 sau mốc thuế 70%." | Nhân quả chưa kiểm chứng (F08), lặp "Kiểm tiếp" | Câu mới: biên gộp SAB/BHN quý cuối và thay đổi điểm % so cùng quý (động) |
| 6 | idem, insight chBeerRev | "Doanh thu quý đi theo mùa vụ (cao nhất quanh Tết) và sản lượng; lợi nhuận còn phụ thuộc chi phí bán hàng, quảng cáo. Kiểm tiếp quý IV và quý I/2027." | Chung chung | Câu mới: doanh thu và LNST SAB quý cuối YoY (động) |
| 7 | idem, insight chSinTax (chart chưa render) | "Mỗi bậc thuế buộc doanh nghiệp chọn giữa tăng giá (mất sản lượng) và giữ giá (mất biên). Kiểm tiếp giá bán lẻ bia đầu năm 2027 và sản lượng tháng 1–2 so cùng kỳ." | Rút gọn, bỏ câu "Kiểm tiếp" lặp | Còn nguyên ý chính + ghi "chưa có số sau bậc 70%"; next_check ở news.json |
| 8 | idem, insight chBeerPE | "P/E bia đọc cùng lộ trình thuế: thị trường thường chiết khấu trước các bậc thuế dù lợi nhuận hiện tại còn tốt. Kiểm tiếp lợi nhuận quý I/2027." | Câu "thị trường thường chiết khấu trước" không bằng chứng; đánh đồng giá cổ phiếu với lợi nhuận (F10) | Câu mới: P/E SAB và trung vị 5 năm từ COMPANY_VALUATION (động), ghi rõ P/E một mã |
| 9 | idem, chBeerPlan tiles + method | Ô "Kết quả 9T/2026 · SAB / 3.761 tỷ LNST / +8,9% so cùng kỳ · 76% kế hoạch"; method "% kế hoạch = LNST 9T/2026 ÷ LNST kế hoạch 2026 (3.761 ÷ 4.937)" | Số cứng, thiếu nhãn gồm CĐ không kiểm soát (F03) | Ô mới đọc BEER_FIN, hiển thị cả 3.761 (76%) và cổ đông mẹ 3.584 (73%); số cũ giữ làm dự phòng khi thiếu dữ liệu |
| 10 | Bia/app/beer-input.js, insight chBIRaw | "Tháng …, lúa mạch ở mức X (2019 = 100), … % so cùng kỳ; gạo X, đường X." | Lặp giá trị đã có trong chart/bảng (CC1) | % YoY ba chuỗi giữ; bảng chi tiết có chỉ số; thêm ghi chú proxy Canada |
| 11 | idem, chBIMaltPx | "…giá malt đi sau giá lúa mạch vì hợp đồng mua thường chốt trước theo vụ." | 2023 malt +28,7% khi lúa mạch -25,9%: trái khẳng định (F09) | Thay bằng mô tả cùng/ngược chiều (động) + "chưa kiểm chứng" |
| 12 | idem, chBIMalt | "…nên giá lúa mạch Úc và tỷ giá USD/VND đi thẳng vào chi phí malt của ngành." | Chuỗi trong trang là Canada, không phải Úc (F09) | Câu mới ghi proxy Canada |
| 13 | idem, chBIFx | "Tỷ giá trung tâm tháng … là X VND/USD, …% so cùng kỳ; malt và nhôm đều mua theo giá USD." | Lặp mức tuyệt đối có trong chart | YoY giữ; thêm hạn chế chiều tác động lên biên |
| 14 | idem, insight cơ cấu chi phí | "…là khoản lớn nhất, nên giá malt, nhôm, gạo quyết định phần lớn biến động chi phí." | "quyết định" quá mạnh, chưa kiểm chứng (F08) | Số % nguyên liệu giữ nguyên; kết luận hạ thành "yếu tố cần theo dõi" |
| 15 | Bia/index.html hero | "Sản lượng và sức mua quyết định doanh thu; … giá malt, nhôm quyết định biên." | F08 | Câu mới nêu giả thuyết, chu kỳ chưa kiểm chứng |
| 16 | Bia/index.html thẻ bia-t1 | "Giảm VAT 2% hết hiệu lực 31/12/2026" (gạch đầu dòng); "SAB đã tăng giá 3 đợt (T4, T5, T7/2026)" | Bia chịu TTĐB không thuộc diện giảm VAT (F02); nguồn mâu thuẫn đợt tăng giá (F14) | Gạch mới: "VAT bia giữ 10%", nêu nguồn nói T7 hoặc T10, thêm dòng Q3/2026 (DT +6%, lãi ròng -11%, từ news e15) |
| 17 | data/beer/news.json e1 + data/beer-news.js | Tiêu đề "…, giảm 2% VAT hết hạn cuối năm"; new_information "TTĐB +5 điểm % và VAT có thể quay lại 10%"; key_figure "Giảm thuế GTGT 10% → 8% … áp dụng đến 31/12/2026" | F02 (P0) | Bản mới ghi rõ bia không thuộc diện giảm, VAT giữ 10% (nguồn exposure.json, tax_scenario.json) |
| 18 | Bia/app/beer-config.js, timeline VAT | name "Hết giảm 2% VAT…", who "Cả ngành", v "Giá bán cuối cùng" | F02 (beerTimeline hiện không render) | Bản mới: who "Không áp dụng cho bia" |
| 19 | beer-config.js, nhãn KPI spk-pe | "P/E rổ Bia" | Rổ chỉ có SAB (F10) | "P/E SAB (đại diện ngành)" |


## Ca-tra

### Content log: Ca-tra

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


## Cang-bien

### Content log: Cang-bien (11/12/2026)

Khôi phục: mọi mục dưới đây là diff của `Cang-bien/app/port-dashboard.js`, `Cang-bien/index.html`; lấy lại nguyên văn bằng `git diff` hoặc `git show HEAD:<file>`. Không xóa bảng dữ liệu, chart, nguồn, cảnh báo phương pháp nào.

| # | Vị trí | Nguyên văn cũ (rút gọn) | Lý do | Nội dung tương đương nay ở đâu |
|---|---|---|---|---|
| 1 | port-dashboard.js, insight chTrade | "Kim ngạch XNK là chỉ báo cầu sớm nhất của cảng container, có hằng tháng trong khi sản lượng cảng chỉ công bố theo quý." | Lỗi thời (VPA đã công bố TEU tháng 10), và "sớm nhất" trái kiểm định đồng pha | Cảnh báo "không suy thẳng TEU từ USD" giữ; kiểm định đồng pha ở tab Chu kỳ |
| 2 | cùng chỗ | "...cho thấy phần lớn tăng trưởng đến từ hàng giá trị cao (điện tử, máy tính) ít container" | Nhận định không có chuỗi giá trị theo mặt hàng trong repo | Câu mới so sánh XNK lũy kế với container (số tính động) |
| 3 | insight chThroughput | "Container tăng nhanh hơn năm 2025 (+14% so với +11%) là tín hiệu cầu tốt..." | Sai chiều sau 9T/11T (giảm tốc xuống +9%, +8%) | Câu mới nêu chuỗi +14%, +9%, +8% so +11% |
| 4 | insight chPortCalls | "Lượt tàu dẫn trước sản lượng TEU công bố theo quý khoảng 1–3 tháng: ...; nhịp tàu Sài Gòn giảm trong khi Cái Mép tăng là hàng dịch từ cảng sông ra cảng nước sâu." | Chưa có kiểm định dẫn trước (PortWatch r âm với doanh thu); ý Sài Gòn/Cái Mép không có số trong repo cho câu này | Số lượt tàu và YoY động giữ; thêm "chưa có kiểm định dẫn trước". Cột "So cùng kỳ" từng cảng vẫn ở bảng tbl-portcalls |
| 5 | insight chPwMonthly | "Chuỗi này là sản lượng cảng theo tháng mà thống kê chính thức không có: so với XNK bằng USD, nó không bị giá hàng (điện tử) làm méo." | Trái bằng chứng: phủ một phần cảng, r âm với doanh thu | Câu mới nêu hạn chế và kết quả kiểm định |
| 6 | PORT_BRIEF row "Nhịp tàu container" | "...; dẫn trước TEU quý 1–3 tháng" | Như mục 4 | "đếm lượt tàu, chưa kiểm định dẫn trước TEU" |
| 7 | PORT_BRIEF row "Định giá" | tên "Định giá đã chiết khấu", điều kiện giữ nguyên | P/E trailing chứa khoản một lần của GMD, rổ 7 mã | Tên "P/E rổ 7 mã cảng" + ghi chú khoản một lần (PORT_BRIEF hiện chưa hiển thị trên trang, xem handoff) |
| 8 | index.html cg-02 đoạn 1 | "Sản lượng tăng hai chữ số. 5T/2026 hàng qua cảng >546 triệu tấn (+15%), container >15 triệu TEU (+14%); 6T/2026 PHP +31,5% TEU, Cái Mép Q1 +13%." | Lỗi thời: container giảm tốc | Đoạn mới giữ 5T, thêm 9T, 11T; PHP +31,5% và Cái Mép Q1 +13% giữ. Số 5T cũ còn ở bảng tbl-throughput |
| 9 | chart chThroughput | 2 cột (2025, 5T/2026) | Thêm cột 9T, 11T (không bỏ gì) | Bảng thêm 2 hàng, giữ 2 hàng cũ |

Không tinh gọn thêm chữ lặp ở: cột "Ý nghĩa" cg-09, cg-02 đoạn 2-3, tbl-throughput (đã có thêm số mới nên không còn là bản lặp), hero "Đọc nhanh" (không có trên trang), insight chTariff: để lại vì không dư thừa rõ ràng sau khi đối chiếu, tránh rủi ro mất nội dung.


## Cao-su

### Content log Cao su (đợt 2)

Không xóa chart/bảng nào. Chỉ chữ được viết lại (nhẹ hóa nhận định không có bằng chứng, thêm phạm vi dữ liệu). Khôi phục: `git diff HEAD -- <file>` rồi dán lại nguyên văn cũ bên dưới.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| Cao-su/app/outlook-config.js, mục "Cầu Trung Quốc", `imp` | "Trung Quốc là thị trường mua cao su lớn nhất của Việt Nam; sản lượng lốp và nhập khẩu cao su của Trung Quốc quyết định lượng hàng Việt Nam bán được." | Nhân quả chưa kiểm định: cn_import insufficient (n=14-15), export_qty weak | Câu mới giữ ý "thị trường lớn nhất", đánh dấu giả thuyết; số liệu ở cs-33, cs-31, cs-20 | dán lại câu cũ |
| outlook-config.js, mục "Cung và tồn kho", `imp` | "Thế giới thiếu cung và tồn kho trên sàn giảm thường đi cùng giá cao su tăng; tồn kho tăng trở lại thì ngược lại." | Chuỗi tồn kho sàn chỉ từ 2023, bị loại khỏi Chu kỳ (<16 quý), chưa kiểm định | Câu mới giữ cơ chế, ghi "giả thuyết, chưa kiểm định" | dán lại câu cũ |
| Cao-su/app/rubber-more.js cs-34 `sub` | "... (độ trễ của Comtrade)" | Lệch 23 tháng không phải "độ trễ"; hai định nghĩa TQ nhập khác nhau | Thay bằng "Comtrade chưa có kỳ sau · phạm vi HS 4001, khác chart GACC"; ngày cuối lấy động từ CN.latest | dán lại cụm cũ |
| rubber-more.js cs-60 `sub`, `info` | "... và LNST" ; "LNST năm = cộng 4 quý. Tiền đền bù..." | Nhãn LNST không nói rõ hợp nhất; dòng tiền quý có khoảng trống | Chỉ thêm chữ, không bỏ chữ cũ | bỏ phần thêm |
| rubber-more.js cs-43 `sub` | (thêm) | Cả 2 điểm là ước tính/dự báo | Thêm động từ AW.status và vintage | bỏ biểu thức thêm |
| rubber.js (đã làm trước đó) mtdYoy, brief, KPI; cs-16 `sub` | YoY tháng đang chạy so tháng đầy đủ; cs-16 không nói VAT | CS-15, CS-16 | MTD so cùng số ngày đầu tháng năm trước; sub cs-16 thêm "RU gồm VAT 13%..." | xem git diff |

Không có chữ/bảng nào bị bỏ hay chuyển vào tooltip.


## Chan-nuoi

### Chan-nuoi: nhật ký tinh gọn/sửa chữ (11/12/2026)

Khôi phục: `git diff -- Chan-nuoi/index.html Chan-nuoi/app/` trong nhánh research-audit-2026-12, hoặc dán lại nguyên văn bên dưới.

## 1. Chủ đề nóng cn-t1 (Chan-nuoi/index.html, mt7)
- Nguyên văn cũ: tiêu đề `data-topic-title="Giá heo giảm, thức ăn tăng"`; gạch 1 "Heo hơi 23/10/2026: **46.000–51.000 đ/kg** toàn quốc (06/10: cao nhất 56.000)"; gạch 2 "Đàn heo doanh nghiệp tăng nhanh (BAF xuất bán 6T +61%)"; dòng "**Mã chịu tác động:** ▼ DBC · BAF · HAG"; nguồn Báo Văn hóa 24/10/2026, Báo Lào Cai 06/10/2026, Tạp chí Công Thương.
- Lý do: snapshot 23/10 lỗi thời (giá cuối T10 44,5, cuối T11 54,333, +22% từ đáy; tiêu đề "giá giảm" không còn đúng); "Mã chịu tác động ▼" là kết luận không số, không căn cứ.
- Thay bằng: 3 dòng số tự tính (hog-dashboard.js hotTopic) từ dữ liệu trên trang (giá heo kèm kỳ/so cùng kỳ/so đáy 12 tháng; đàn heo NSO; khô đậu Pink Sheet) + 1 câu "Hàm ý" có điều kiện theo dấu của số. Tiêu đề thành "Giá heo và chi phí thức ăn". Khi thiếu dữ liệu, giữ snapshot cũ ghi rõ "Snapshot 23/10/2026" và "Snapshot 6T/2026: BAF xuất bán heo +61%".
- Nội dung tương đương còn ở: số giá heo ở cn-h1/cn-10; BAF +61% ở chLivePlan (cn-60) và Tài chính ngành; nguồn tin cũ vẫn nằm trong HTML làm fallback (id cnHotHogSrc). "Mã chịu tác động" bỏ, ảnh hưởng từng mã xem tab Tài chính ngành.

## 2. Khối nguồn kỹ thuật cn-90 (index.html cuối trang)
- Không xóa chữ: tiêu đề `<h3>` thành `<summary>` của `<details>` đóng sẵn; toàn bộ đoạn script/đường dẫn giữ nguyên bên trong. Lý do: thông tin kỹ thuật lặp nguồn từng chart. Khôi phục: bỏ thẻ details.

## 3. Nhãn chuỗi giá heo (không xóa chữ, sửa cho đúng định nghĩa)
- "nghìn đ/kg · bình quân tháng · WiData" (cn-10) -> "... giá phiên cuối tháng ...". Legend "Giá heo hơi bình quân tháng" -> "Giá heo hơi cuối tháng"; legend cn-41 tương tự; tiêu đề cn-d2 "Biên gộp so với giá heo bình quân quý" -> "... giá heo (TB 3 giá cuối tháng của quý)"; legend/cột bảng "Giá heo BQ quý" -> "Giá heo TB 3 giá cuối tháng của quý". Lý do: chuỗi agri-public-data hog là giá phiên cuối tháng (kiểm 2026-10: 44,5 = điểm 31/10 trong khi trung bình 29 điểm tháng = 50,678).
- Đoạn nguồn cn-10: "${tháng} là bình quân các phiên đã có trong tháng, chưa phải số cả tháng" -> "là giá phiên mới nhất đã có trong tháng ... cũng nằm trong bình quân 12 tháng và đường mùa vụ năm hiện tại" (câu cũ sai định nghĩa).

## 4. Ô số đầu trang
- spk-hog: nhãn cũ "T12/26 · -21% so cùng kỳ" (so tháng chưa hết với giá cuối T12/2025 như số cả tháng) -> "phiên 09/12/2026 (tháng chưa hết)", "-21% so giá cuối T12/2025". Số không đổi.
- spk-soy: IMF/FRED -> Pink Sheet (xem changes.md F3). Số cũ T10/2026 488 (+53%); số mới T11/2026 450 (+9,5%). Chuỗi IMF còn nguyên trong data/agri-public-data.json.

## 5. Ứng viên chưa tinh gọn (cần người duyệt)
- livestock-policy khối chữ chính sách: chưa đọc đủ để rút gọn, không đụng.
- chLivePlan: giữ (số kế hoạch doanh nghiệp), chỉ ghi thêm cơ sở số BCTC.


## Chung-khoan

### Content log: Chung-khoan
Không có chữ/bảng nào bị tinh gọn. Trang chỉ có 1 câu dẫn + iframe nhúng; không sửa nội dung.


## Dau-khi

### Content log: Dầu khí (Dau-khi)

Mọi thay đổi chữ/bảng của đợt 2. Không xóa chart, bảng doanh nghiệp, nguồn hay cảnh báo phương pháp.

| # | Vị trí | Nguyên văn cũ | Đổi thành | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|---|---|
| 1 | `Dau-khi/index.html` dòng ~194, hero `.insight` "Đọc nhanh" | Đoạn dài hiển thị sẵn, bắt đầu "Đọc nhanh: thị trường đang ở chế độ sản phẩm dẫn dắt ... Brent ở 96,02 USD/thùng (01/09/2026) ..." | Cùng nguyên văn, bọc trong `<details>` đóng; dòng tóm tắt "Đọc nhanh · snapshot AI, số liệu tới 01/09/2026 (chưa cập nhật; số hiện hành xem KPI và chart bên dưới)" | Số cố định tới 01/09/2026 (Brent 96,02) cũ so với Brent hiện hành; lặp số có sẵn ở KPI và chart | Toàn văn trong `<details>` ngay tại chỗ | Bỏ cặp thẻ `<details><summary>..</summary>` và `</details>` |
| 2 | `Dau-khi/index.html` dòng ~228, KPI "Khai thác PVN 6T/2026" | Nhãn "Khai thác PVN 6T/2026", giá trị "8,7tr", delta "▲ 11,4% so cùng kỳ", nguồn petrotimes (tấn quy dầu) | KPI `#kpi-vn-crude` "Khai thác dầu thô T1–T11/2026": 8,18tr, ▲ 9,5% (tổng chuỗi tháng NSO, tính động trong `oil-output.js`; số tĩnh dự phòng cùng giá trị) | Số gõ cứng 6T trong khi `data/oil-output.json` có tới 11/2026; phạm vi khác (PVN quy dầu so với dầu thô NSO) nên ghi rõ trên nhãn | Số PVN 6T/2026 (8,7 triệu tấn quy dầu, +11,4%, petrotimes) chỉ còn trong log này; Tổng khai thác năm xem chart `up-oil` | Khôi phục khối `.kpi` cũ trong index.html và `['old', 'Khai thác PVN']` ở `oil-frame.js` dòng ~278; bỏ IIFE cuối `oil-output.js` |
| 3 | `Dau-khi/app/oil-frame.js` hàm `outlook()`, thẻ 1 "Hàm ý" | "Giá dầu cao đang đỡ giá bán khí (neo giá dầu) và dòng tiền thượng nguồn; nhưng giá kỳ hạn xa thấp hơn giá giao ngay và EIA dự báo dư cung — rủi ro giảm giá dầu cho GAS, PVS, PVD nếu dư cung thành hiện thực." | Câu sinh động: giá dầu truyền nhanh vào doanh thu PLX, BSR; doanh thu PVD/PVS theo backlog và giá thuê giàn, kèm r kiểm định (Brent với doanh thu thượng nguồn) lấy từ `SECTOR_CYCLE`; hướng đường cong WTI và dư/thiếu cung EIA lấy từ `SECTOR_DAILY` | Câu cũ gõ cứng, ngược với kiểm định nội bộ (upstream r = -0,005), "dư cung" cố định không theo số | Số Brent, WTI, EIA ở dòng số cùng thẻ; kiểm định ở tab Chu kỳ s4 | Dán lại chuỗi cũ thay cho IIFE |
| 4 | `Dau-khi/index.html` thẻ `dau-khi-02` (dòng ~250) | "Phân tích AI ngày 28/10/2026" | "Phân tích AI ngày 28/10/2026 (số liệu tới 20/10/2026, chưa cập nhật)" | Tránh nhầm số snapshot với số hiện hành | Nguyên nội dung giữ | Xóa phần ngoặc |
| 5 | `Dau-khi/index.html` thẻ `dau-khi-14` (dòng ~416) | "Đọc chế độ thị trường · Phân tích AI ngày 28/10/2026" | thêm "(snapshot, số liệu tới 28/10/2026)" | như trên | Nguyên nội dung giữ | Xóa phần ngoặc |
| 6 | `Dau-khi/index.html` thẻ `dau-khi-03` | "Sáu doanh nghiệp theo dõi trong dashboard này" | "Sáu doanh nghiệp đại diện trong dashboard này" | Dashboard theo dõi 12 mã; bảng chỉ liệt kê 6 | Bảng giữ nguyên | Đổi lại tiêu đề |
| 7 | `Dau-khi/app/oil-finance.js` | Thẻ "LNST TTM nhóm đã chọn"; chân chart dk-fin-pnl khi chọn LNST không nói phạm vi | Thẻ "LNST hợp nhất TTM nhóm đã chọn"; chân chart nêu "hợp nhất (gồm lợi ích CĐKKS; tab Chu kỳ và định giá dùng LNST cổ đông công ty mẹ)" | LNST hợp nhất khác cổ đông mẹ (PLX 2026Q3: 1.363,1 so với 1.240,9) | Chân ROE đã ghi "LNST hợp nhất" | Đổi lại hai chuỗi |
| 8 | `scripts/cycle_configs/oil.py` | Cờ Brent 2026: "chênh Brent - Dubai nới 12-28 USD (thường dưới 5), nhất quán với nghẽn nguồn cung vùng Vịnh"; note vn_crude_output: "Xu hướng giảm cấu trúc (mỏ già)..."; nhãn pgv "Giá khí khô PV GAS bán cho điện (đầu vào nhiệt điện)" | Cờ: "5,1-27,7 USD/thùng, đỉnh 4/2026 (Pink Sheet) ... CONFLICT chưa chốt chuẩn Dubai"; note sản lượng theo số (14.830 -> 7.430 -> 7.468 -> 8.176); nhãn "Giá khí nội địa cấp cho Phú Mỹ (EVNGENCO3)" | Số không khớp dữ liệu (chênh theo Pink Sheet 5,1-27,7); note lỗi thời; nhãn sai phạm vi | `data/raw/cycle/oil/series/*.json` | `git checkout` file config rồi chạy builder |


## Det-may

### Content log: Dệt may (Det-may), đợt 2, 11/12/2026

Mọi chữ bị thay hoặc bỏ. Không xóa bảng dữ liệu doanh nghiệp, dự án, key financials, valuation assumptions, nguồn hay cảnh báo phương pháp. Cách khôi phục chung: `git checkout HEAD -- <file>` cho file ghi trong cột "Vị trí" (hoặc dán lại nguyên văn bên dưới).

## C1. dm-02 "Vị trí trong chu kỳ", đoạn 1
- Vị trí: Det-may/index.html (card `data-block-id="dm-02"`, đoạn đầu).
- Nguyên văn cũ: `<mark class="key-phrase">Xuất khẩu đi ngang, phân hóa.</mark> 9T/2026 dệt may <b>35,72 tỷ USD (+3,3%)</b>, nhanh hơn 6T (+1,7%); may mặc 28,24 tỷ USD (+2,2%). Mục tiêu phấn đấu của VITAS: <b>48 tỷ USD</b> (trước đây nêu 49–49,5); Q4 cần ~12,3 tỷ USD.`
- Lý do: số VITAS (9T 35,72 tỷ) và chuỗi Hải quan nhóm "Hàng dệt, may" ở chart (9T 30,26 tỷ, +1,7%; 11T 36,85 tỷ, +2,4%) khác phạm vi nhưng đặt cạnh nhau không nhãn (TX-01). CONFLICT: không có căn cứ chọn một bộ số, nên giữ cả hai kèm nhãn nguồn.
- Bỏ hẳn: "nhanh hơn 6T (+1,7%)" (so sánh theo VITAS, đã lỗi thời), "(trước đây nêu 49–49,5)", "Q4 cần ~12,3 tỷ USD" (suy ra từ nền VITAS, không so được với nền 39,6 tỷ của chart). Số 49–49,5 còn ở data/textile/news.json (topic orders, ev6 "48–49 tỷ").
- Nội dung thay thế: dòng đầu của đoạn nay lấy động từ chuỗi Hải quan (span `#dm02-live`, điền ở Det-may/app/textile-dashboard.js): "11T/2026 36,85 tỷ USD (+2,4%) so cùng kỳ; Mỹ chiếm 46% (12 tháng đến T10/26)". Số VITAS 35,72 tỷ (+3,3%), may mặc 28,24 tỷ (+2,2%), mục tiêu 48 tỷ vẫn giữ, kèm câu nêu rõ phạm vi chưa đối chiếu được.

## C2. dm-02, đoạn 2 (thuế Mỹ)
- Nguyên văn cũ: giữ nguyên, chỉ THÊM câu: "Ngày 25/11/2026 USTR đề xuất thêm tối đa 35% (Mục 301 dư thừa công suất; 20% nếu ký hiệp định đối ứng), quyết định muộn nhất 11/03/2027." (lấy từ data/textile/news.json topic us_tariff). Không có chữ bị bỏ.

## C3. dm-02, đoạn 3 (chi phí)
- Nguyên văn cũ: `Lương tối thiểu vùng <b>+7,2%</b> từ 01/01/2026; bông ICE và xơ PSF cùng tăng trong 2026. Nhãn hàng: ...`
- Mới: "bông ICE và xơ PSF cùng tăng trong 2026" thay bằng span `#dm02-cost` điền từ dữ liệu: "; bông Cotlook A (IMF) +20% so cùng kỳ (T10/26), xơ PSF +19% (T12/26)". Lý do: chuỗi là IMF Cotlook A, không phải ICE (TX-18); số lấy động.
- Phần "Nhãn hàng: Nike, Gap ... Mỹ nhập may mặc 8T/2026 −7,4%, từ Việt Nam −0,8%" giữ nguyên.

## C4. dm-02, dòng nguồn
- Cũ: `Phân tích AI ngày 28/10/2026 · Nguồn: ...`. Mới: `Phân tích AI ngày 28/10/2026, số chuỗi Hải quan và chi phí tự cập nhật theo dữ liệu · Nguồn: ...` (liên kết giữ nguyên).

## C5. Insight dưới chart (Det-may/app/textile-dashboard.js, hàm `insight()`)
| Chart | Nguyên văn cũ | Mới | Lý do |
|---|---|---|---|
| chExportMkt | "Mỹ chiếm khoảng một nửa kim ngạch nên thuế Mỹ quyết định nhịp ngành. ..." | "Mỹ chiếm {x}% kim ngạch (12 tháng đến T10/26), nên thuế Mỹ tác động lớn nhất tới nhịp ngành. ..." (x tính từ exp_textile_us / exp_textile) | "một nửa" không khớp 45-46% (TX-06) |
| chUsRetail | "Bán lẻ quần áo Mỹ là cầu cuối cùng của khoảng một nửa kim ngạch dệt may Việt Nam. Tăng trưởng dương và ổn định giúp nhãn hàng giải phóng tồn kho rồi đặt đơn mới sau 1–2 quý." | "Mỹ chiếm {x}% kim ngạch dệt may Việt Nam (12 tháng đến T10/26); bán lẻ quần áo Mỹ T10/26 +3,1% so cùng kỳ. Độ liên hệ với doanh thu, LNST doanh nghiệp niêm yết xem ở tab Chu kỳ ngành." | Bỏ khẳng định "sau 1–2 quý": kiểm định chu kỳ chọn độ trễ 0 (không dẫn trước) |
| chUsIS | "Tỷ lệ 2,1 lần là thấp nhất trong chuỗi từ 2019 trừ 2021: ..." | "Tỷ lệ tồn kho/doanh số T9/26 là 2,01 lần; chỉ 9/93 tháng từ 2019 có tỷ lệ thấp hơn (thấp nhất 1,78 lần, T6/21). Kênh bán lẻ Mỹ không dư hàng là điều kiện cần cho đơn hàng mới, chưa đủ nếu thuế làm giảm biên nhãn hàng." | Câu cũ cứng và sai hạng (TX-07) |
| chGarment | "Sản lượng đo việc làm của nhà máy, xuất khẩu đo doanh thu: sản lượng tăng nhanh hơn kim ngạch nghĩa là đơn giá gia công đang giảm hoặc chuyển sang hàng đơn giản." | "Sản lượng quần áo T11/26 +13,5% so cùng kỳ, kim ngạch xuất khẩu dệt may +6,4%. Hai chuỗi từng lệch lớn: 2023 sản lượng +28,5% khi kim ngạch −11,4% (nghi gãy chuỗi gốc NSO). Kiểm định ở tab Chu kỳ ngành cho dấu ngược với doanh thu, LNST nên không dùng sản lượng này làm tín hiệu." | Suy luận "đơn giá gia công giảm" không có bằng chứng, mâu thuẫn với dấu ngược (TX-02) |

## C6. Mảng dự phòng gõ tay `isr` (chUsIS)
- Vị trí: Det-may/app/textile-dashboard.js.
- Nguyên văn cũ: `const isr=[['2019',2.30],['2020',2.25],['2021',2.09],['2022',2.37],['2023',2.27],['2024',2.22],['2025',2.15],['T1/26',2.16],['T2/26',2.10],['T3/26',2.11],['T4/26',2.13],['T5/26',2.11],['T6/26',2.14],['T7/26',2.11]];`
- Lý do: số gõ tay lệch FRED (12/2025 2,06; 01/2026 2,08), chỉ dùng khi chuỗi FRED rỗng. Nay chart chỉ vẽ từ `us_apparel_is` (141 tháng, 93 tháng từ 2019, không đổi). Không mất dữ liệu đang hiển thị.

## C7. Hero "Đọc nhanh" và nhãn
- `Bông ICE ${...} cent/lb` thành `Bông Cotlook A (IMF) ${...} cent/lb`; `P/E ngành may ${...}x.` thành `P/E rổ May (VNDirect, gồm GIL) ${...}x.` (TX-18, TX-11). Số không đổi.

## C8. dm-35 (chart hiện ẩn trong layout, giữ nguyên chart)
- Tiêu đề cũ: "Kho Mỹ dẫn trước đơn hàng Việt Nam: tồn kho/doanh số (đảo chiều, dịch +6 tháng) và XK dệt may sang Mỹ YoY". Mới: "Tồn kho/doanh số Mỹ (đảo chiều, dịch 6 tháng) và XK dệt may sang Mỹ YoY". Thêm một câu vào ⓘ Lưu ý dữ liệu: quan hệ dẫn trước không ổn định; Chu kỳ ngành xếp đồng thời (lag 0). (TX-08)

## C9. dm-13 chart-sub
- Cũ: "lần · rổ mã theo dõi (VNDirect) · mỗi 5 phiên · P/B ở bảng". Mới: "lần · P/E trailing VNDirect · rổ May: TCM, TNG, MSH, GIL (có GIL; khác rổ 7 mã ở tab Chu kỳ ngành) · mỗi 5 phiên · P/B ở bảng". (TX-11)

## C10. data/textile/news.json (ev6, ev7 key_figures[0])
- Cũ: "XK 10T/2026: 39,836 tỷ USD, +3,9%" / "XK 9T/2026: 35,721 tỷ USD, +3,3%". Mới: thêm hậu tố phạm vi nguồn và số tương ứng của chuỗi Hải quan nhóm Hàng dệt, may (10T 33,66 tỷ, +2,0%; 9T 30,26 tỷ, +1,7%). Không xóa sự kiện (CC-02 gộp ev6/ev7: KHÔNG làm, vì hai sự kiện khác phạm vi và nguồn; chỉ gắn nhãn). data/textile-news.js dựng lại bằng scripts/build_textile_news.py.
- Giữ nguyên "Mỹ khoảng 40%" trong news (trích bài, nền VITAS ~46 tỷ USD). CONFLICT với 45-46% theo nền Hải quan: không chọn, xem changes.md.

## C11. Chart chImpYoy (nhãn)
- Cũ: "Tổng nhập khẩu (4 nhóm)". Mới: "Tổng 4 nhóm (gồm nguyên phụ liệu)" và THÊM đường "Vải + bông + xơ sợi (3 nhóm, như chỉ báo Chu kỳ)" (bật mặc định cạnh đường tổng). Chú thích chân chart được nối thêm. Không bỏ đường nào.

## Không đụng (ứng viên nhưng giữ)
- CC-03 (nhiều mốc ngày ở hero tag/fiscbar): chưa thống nhất vì cần quyết định biên tập (mốc nào là "dữ liệu đến"); các dải ngày hiện là mốc có nguồn riêng (08/10, 09/11, 28/10, 28/11).
- CC-04 TARIFF_ROWS: giữ dữ liệu.


## Dien

### Content log - Dien (11/12/2026)

Chỉ chữ/bảng được thu gọn hoặc đổi; không xóa chart, không xóa bảng dữ liệu.

## C-01 Bảng so sánh theo nguồn dưới chart "Sản lượng tăng chủ yếu từ nguồn nào?"
- Vị trí: Dien/index.html, card `dien-11-sources`, tbody `#tbl-output-sources-summary` (tìm "Xem bảng so sánh theo nguồn").
- Trước: bảng 5 cột (Nguồn, 9T/2025, 9T/2026, Tăng/giảm, So cùng kỳ) luôn hiển thị ngay dưới chart và dòng nhận xét; lặp đúng số của chart và của bảng trong `details.dtable` "Xem bảng dữ liệu" cuối thẻ (cùng 5 cột).
- Sau: bọc vào `<details class="dtable">` thu gọn, tiêu đề "Xem bảng so sánh theo nguồn (tăng/giảm, %)". Nội dung và id không đổi (JS vẫn ghi vào cùng tbody).
- Nội dung tương đương còn ở: chart `chOutputSources`, dòng "Than +17,39 tỷ kWh...", bảng `#tbl-output-sources`.
- Khôi phục: bỏ thẻ `<details ...><summary>...</summary>` và `</details>` bao quanh `<div class="tablewrap compare-table">`.

## C-02 Câu "Pmax kỷ lục ... (25/06/2026)" và "sẽ dồn vào tài chính EVN"
- Vị trí: Dien/index.html card `dien-02`.
- Trước: "Pmax kỷ lục 57.537 MW (25/06/2026)"; "nhiên liệu đắt lên sẽ dồn vào tài chính EVN và tiến độ thanh toán cho nhà máy."
- Sau: "(24/06/2026, cơ sở thương phẩm)"; "có thể dồn ... (xem phải thu và số ngày thu tiền ở tab Tài chính)". Lý do: ngày theo dữ liệu bản tin ngày; suy luận không có chuỗi bằng chứng trong đoạn nên làm nhẹ và dẫn chứng.
- Khôi phục: sửa lại hai cụm trên.

## Không thu gọn (giữ vì mang dữ liệu riêng)
- Bảng dien-03 (18 doanh nghiệp): có tài sản, biến lợi nhuận, sự kiện; không bỏ.
- Bảng mốc 2030 (dien-11): có hàng 9T/2026 và CAGR không có trên chart.
- `metrics` trong qpanel (power-picture.js): đã ẩn bằng CSS, không sinh thêm chữ hiển thị; để nguyên.
- Insight/ô độ rộng LNST ở power-cycle.js: file thuộc agent cyclelink, ghi handoff.


## Duoc

### Content log: Duoc

Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp. Thay đổi chữ dưới đây là sửa số/nhãn hoặc làm rõ phạm vi; khôi phục bằng `git diff Duoc/` (chưa commit) hoặc chép lại nguyên văn cũ. Bản gốc: `git show HEAD:Duoc/index.html`.

| Vị trí | Nguyên văn cũ | Mới | Lý do | Nội dung tương đương còn ở đâu |
|---|---|---|---|---|
| index.html hero | "Cầu tăng đều theo dân số già và BHYT; biên nhà sản xuất do giá API nhập, tỷ giá và giá trúng thầu quyết định." | "Cầu tăng theo dân số già và BHYT; biên nhà sản xuất chịu tác động của giá API nhập, tỷ giá và giá trúng thầu (giả thuyết, chưa có chuỗi đơn giá API)." | PH-14: không có chuỗi giá API trong repo | Biên gộp thực ở chart duoc-p-gross, duoc-p-bridge |
| index.html duoc-02 đoạn 1 | "Cầu phòng thủ, tăng đều. Tiền thuốc bình quân 78,3 USD/người (2025); chi KCB BHYT 2025 ước 161.628 tỷ đồng, +14,3%; bao phủ BHYT 95,1%." | "Cầu tăng chủ yếu nhờ chi/lượt. Chi KCB BHYT 2025 166,4 nghìn tỷ (+16,4%), lượt khám 195,1 triệu (+4,8%) (BHXH); bao phủ 95,1%, tiền thuốc 78,3 USD/người." | PH-06: một bộ BHYT (sub-tab An sinh xã hội: 166,4 nghìn tỷ, 195,1 triệu, xác minh trong data/pharma-social.js) | Chart duoc-s-504/505 |
| index.html duoc-02 đoạn 2 | "Lợi nhuận sản xuất phục hồi, Long Châu dẫn đầu. DHG 6T/2026 lãi 614 tỷ (+22%), DVN 263 tỷ (+22%); Long Châu doanh thu 6T 21.448 tỷ (+33%). TNH vẫn lỗ quý thứ 7 liên tiếp." | "Lợi nhuận sản xuất phân hóa." + câu động từ PHARMA_FIN (app/pharma-dashboard.js): "Q3/2026: LNST cổ đông mẹ 6 mã sản xuất 479,6 tỷ (-6,9% so cùng kỳ), 4/6 mã tăng. Tổng bị DHG chi phối (-53%); bỏ DHG còn +24,8%." | PH-02: 6T dựng kết luận "phục hồi", Q3 đảo chiều; số lấy động từ BCTC, tự cập nhật | Doanh thu Long Châu 6T 21.448 tỷ (+33%) và TNH lỗ vẫn ở bảng Key players (ô FRT, TNH) và chart Tài chính ngành |
| index.html bảng thầu (duoc-05) | "≈ 82% mức cả năm 2025 ước 161.628 tỷ"; "cả năm 2025 ước 195,5 triệu" | "≈ 80% mức cả năm 2025: 166,4 nghìn tỷ"; "cả năm 2025: 195,1 triệu" | PH-06 (133.300/166.400 = 80,1%) | Ghi chú dữ liệu đổi theo, nêu các số cũ đã thay |
| index.html ghi chú dữ liệu duoc-05 | "...một nguồn khác nêu 166.447 tỷ (chưa mở được trang gốc, không dùng)" | "...161.628 tỷ / 195,5 triệu từng ghi là số ước tính cũ, đã thay; BHXH công bố 17/04/2026" | PH-06 | data/pharma-care.js vẫn chứa số cũ làm bằng chứng (xem handoff) |
| index.html lịch | "Hằng tuần: Cục QLD công bố kết quả trúng thầu bệnh viện" | "Theo đợt: ... (ngày dữ liệu cuối ghi ở sub-tab Kênh bệnh viện và đấu thầu)" | PH-17: dữ liệu thầu dừng 2026-10-02 | |
| index.html Key players (duoc-60; block bị research-layout.js gỡ khỏi DOM lúc chạy, không hiển thị) | TRA "6T: 119 · +8%; Q2 58 (+38%)"; DVN "6T: 263 · +22%"; DBD "Q1: ~80 · đi ngang"; DMC "—"; cột "lãi ròng" | Ô gắn data-fin-kq, app/pharma-dashboard.js điền từ PHARMA_FIN (LNST cổ đông mẹ, kỳ mới nhất và lũy kế); tiêu đề "LNST cổ đông mẹ"; nguồn ghi "BCTC (số báo chí cũ ... không khớp)". Số tĩnh dự phòng: TRA 113,7 (+2,5%), Q2 52,1 (-24,7%); DVN 282,6 (+31,5%); DMC 109,4 (+39%) | PH-01. BCTC Q2 TRA 52,1 (-24,7%) thay "58 (+38%)" | Số báo chí cũ nêu trong cột Nguồn |
| pharma-dashboard.js bảng "Dược định giá thấp" | "Dược định giá thấp", "BCTC quý III (20–30/10)" | "Định giá ngành dược (chưa kết luận rẻ/đắt)", thêm "bằng chứng backtest: chưa đủ", "BCTC quý IV (từ 20/01)" | PH-05: backtest xếp Insufficient Evidence; lịch BCTC quý III đã qua | valuation-backtest trong tab Tài chính ngành |
| pharma-dashboard.js ô "Nhà máy chạy" | chấm 'good' từ TB3 IIP > 5% | không chấm 'good' khi có tháng nền cùng kỳ < -10% (hiện T10/25 -19,2%); evidence thêm "nền thấp: T10/25 -19,2% (hiệu ứng nền)" | PH-03 | Chart IIP không đổi |
| pharma-dashboard.js PHARMA_BRIEF.headline | "Cầu y tế tăng đều, nhà máy chạy cao hơn năm trước; tỷ giá ..." | "IIP thuốc TB 3 tháng +20,8% (có tháng nền thấp: T10/25 -19,2%); tỷ giá +2,2% YoY ..." | Câu chung chung -> quan sát có số, lấy động từ data | |
| pharma-dashboard.js sự kiện | "20–30/10: BCTC quý III" | "Từ 20/01: BCTC quý IV" | Lỗi thời | |
| pharma-dashboard.js (lỗi mã) | Dòng GDP y tế ghi đè lên hàng index 3 (định giá) làm P/E hiện "+9%" và hàng "Cầu y tế" hiện "—%" | Ghi đè đúng hàng index 2 | Lỗi chỉ số mảng có sẵn từ khi chèn hàng định giá | |
| pharma-production.js chart duoc-p-iip (chú thích dưới) | không nêu hai bản số | thêm "Lệch hai bản số (chưa đối chiếu biểu NSO): T10/2026: 43,3% ở đây vs 49,6% ở sub-tab Toàn ngành và Chu kỳ" (tự tính, chỉ hiện khi lệch > 0,5 điểm) | PH-04 CONFLICT: không có căn cứ chọn, giữ cả hai | Chart không đổi |

Ứng viên tinh gọn (duoc-02 lặp số, duoc-05 lặp duoc-s-50x, duoc-60 lặp duoc-fin-pnl, thẻ chủ đề cũ ẩn): KHÔNG tinh gọn thêm. duoc-60 đã bị gỡ khỏi DOM lúc chạy (đo Playwright: không có data-block-id duoc-60), duoc-02 vừa được viết lại ngắn hơn; duoc-05 mang bảng thầu và phân nhóm TT 40/2025 độc nhất nên giữ.


## Hang-khong

### Content log - Hang-khong (11/12/2026)

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| index.html, mt7 hk-t1 (tiêu đề + data-topic-title) | "Giá nhiên liệu bay gấp đôi cùng kỳ" | Lỗi thời: T11/2026 +68,2% (3,80 vs 2,26), giá ngày 08/12 2,96 USD/gal; "gấp đôi" chỉ đúng T10 | Bullet hk-t1-m nêu T10 gấp 2,1 lần; bullet hk-t1-m/d/i tự cập nhật từ AVIATION_DATA | Đặt lại 2 chuỗi chữ cũ |
| index.html, hk-t1 bullet IATA | "...cao hơn 71,9% so bình quân năm trước" | IATA báo yoy (so cùng kỳ), không phải bình quân năm | Cùng bullet, đổi thành "so cùng kỳ năm trước" | Đặt lại chữ cũ |
| index.html, hk-t2 bullet thị phần | "41,4% năm 2025 (Cục HK) -> 36,2% quý 1/2026 (5,06 / 13,99 triệu)" | 41,4% là thị phần sai (thực 19,4/46,6 = 41,6%); so cả năm với Q1 | Bullet hk-t2-s: cùng kỳ 6T 41,7% -> 36,6%, kèm cả năm 2025 41,6%; tự tính từ obs | Đặt lại chữ cũ |
| index.html, hk-90 "Nguồn dữ liệu và khả năng tự động cập nhật" | Khối source-note hiển thị luôn | Dài, lặp thông tin nguồn đã ghi dưới từng chart; chuyển vào details.dtable (không xóa) | Cùng khối, mở bằng bấm tiêu đề | Bỏ thẻ details/summary |


## Nhua

### Content log Nhua (đợt 2, 11/12/2026)

Không xóa bảng dữ liệu doanh nghiệp, nguồn hay cảnh báo phương pháp. Khôi phục: `git diff HEAD -- <file>` rồi hoàn tác đoạn tương ứng (với data/plastic-policy.js: chạy lại `python -X utf8 scripts/build_plastic_policy.py` sau khi hoàn tác data/plastic/policy.json).

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|
| Nhua/index.html hero | "Giá hạt nhựa theo dầu, khí quyết định biên; xây dựng, tiêu dùng và xuất khẩu quyết định sản lượng." | Kiểm định tab Chu kỳ: giá hạt nhập (r -0,81) và PPI hạt Mỹ dẫn biên; Brent lag 0, weak với biên; PPI Mỹ không theo khí (HH 4,26 -> 2,99, PPI 253,6 -> 283,9). Câu cũ gán "theo dầu, khí" không có bằng chứng. Mới: "Giá hạt nhựa nhập khẩu quyết định biên gộp; ..." | Thẻ Triển vọng biến 1, tab Chu kỳ (kiểm định) | git diff Nhua/index.html |
| Nhua/app/outlook-config.js biến 1 (imp) | "giá hạt nhựa đi theo giá dầu, khí nên khi giá dầu tăng thì giá vốn tăng với độ trễ tồn kho." | Cơ chế không kiểm chứng đủ; thay bằng kết quả kiểm định (giá hạt nghịch biên; Brent chỉ đi cùng doanh thu danh nghĩa) | Tab Chu kỳ, bảng kiểm định | git diff Nhua/app/outlook-config.js |
| outlook-config.js biến 2 (imp) | "...phản ánh nhu cầu sản xuất trong nước và mặt bằng giá nguyên liệu doanh nghiệp đang trả." | Bổ sung (không bỏ chữ) cảnh báo Long Sơn, tích trữ 03/2026 và 0/12 cặp có ý nghĩa; nums trỏ KPI spk-im không tồn tại nay đọc động từ data/cycle/plastic.js | - | như trên |
| outlook-config.js nums biến 1 và 3 | `{kpi: 'spk-resin'}, {kpi: 'spk-brent'}, {kpi: 'spk-ex'}` | Các ô .kpi bị pkg-frame.js gỡ rồi dựng thành .nh-tile nên thẻ hiện "Chưa đọc được số mới nhất"; đọc lại từ .nh-tile (cùng số, không nhập tay) | KPI đầu sub-tab Bức tranh ngành | như trên |
| Nhua/index.html chủ đề nh-t1, bullet 3 | "Nhập khẩu chất dẻo nguyên liệu 10T/2026: 8,0 triệu tấn, 11,55 tỷ USD; giá nhập bình quân 1.445 USD/tấn (cả năm 2025: 1.298)" | Lặp chart chNhImport; thêm tương quan lượng phẳng (+0,5%) / giá tăng. Bỏ "11,55 tỷ USD" | chNhImport (bảng Chi tiết dữ liệu có kim ngạch), chuỗi tháng ở tab Chu kỳ | git diff Nhua/index.html |
| index.html chủ đề nh-t2, bullet 3 | "Xuất khẩu sản phẩm nhựa 10T/2026: 6,94 tỷ USD, +12,7% so cùng kỳ" | Lặp đúng KPI spk-ex và chart chNhExport | KPI "Xuất khẩu sản phẩm nhựa" (Bức tranh ngành > Nhựa Việt Nam), chNhExport method | như trên |
| index.html footer | "cập nhật 26/11/2026" | Cũ hơn dữ liệu giá (02/12), tài chính, chu kỳ (10/12) | - | như trên |
| plastic-config.js KPI spk-law1, spk-law2 | sub "NĐ 05/2025 · từ 06/01/2025", delta "tái chế bắt buộc" | Module chính sách 1.2 ghi NĐ 110/2026 (hiệu lực 25/05/2026) giữ tỷ lệ; đồng bộ nhãn | Module 1.2 | git diff Nhua/app/plastic-config.js |
| data/plastic/policy.json module 1.1 insight | "ở giá nhập bình quân 1.445 USD/tấn (10T/2026), mỗi tấn hạt nhập theo thuế ưu đãi chịu thêm khoảng 29 USD." | 1.445 là giá bình quân mọi chất dẻo nguyên liệu, không riêng PE/PP; ghi rõ. Số 29 USD không đổi | explain module 1.1 | git diff data/plastic/policy.json |
| scripts/cycle_configs/plastic.py SHOCK_2026 + notes | "giá hạt PP/PE tăng ~50% từ 03/2026 cùng Brent trên 100 USD/thùng" | Không khớp data: Brent 03/2026 = 99,4; 06-08/2026 = 84,5-88,1; PVC TQ chỉ +12%. Thay bằng số thực theo từng chuỗi (cờ riêng) | data/raw/cycle/plastic/series | git diff scripts/cycle_configs/plastic.py rồi build lại |
| Cấu trúc trang (không phải chữ): chart chNhCostVN | bảng "Chi tiết dữ liệu" nằm trong thẻ | Thêm `method` cho chart (nguồn năm/mẫu số chưa rõ); chart-source.js chuyển bảng vào cửa sổ Nguồn như các chart có `method` khác. Bảng còn nguyên, 6 dòng | Cửa sổ "Nguồn" của thẻ nh-02 | bỏ `method` của chNhCostVN |

Ứng viên tinh gọn chưa làm: insight policy 3.2 (dài, lặp viz), ba KPI spk-law1..3 trùng module 1.1-1.2 (đã đồng bộ nhãn, giữ ô); lý do: không chắc nội dung không độc nhất.


## Nong-nghiep

### Content log Nông nghiệp (11/12/2026)

Không xóa bảng dữ liệu, nguồn, cảnh báo phương pháp. Chỉ thay chữ chứa số cứng hoặc mốc ngày sẽ lỗi thời bằng giá trị đọc từ dữ liệu. Khôi phục: `git diff -- Nong-nghiep/app/agri.js` rồi hoàn tác hunk tương ứng.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| mt2 sub 03, thẻ nn-33 (nút ⓘ) | `World Bank cũng có gạo Việt Nam 5% (413,9 USD/tấn tháng 10/2026), khác nguồn nên vẽ riêng ở 3.2.` | số cứng lỗi thời (WB T11/2026 = 437,1) | cùng câu, số và kỳ lấy từ series `wb_rice_vn5`, thêm số FAO cùng kỳ | agri.js, `const c3 = card('nn-33'` |
| mt2 sub 04, tiêu đề panel 4.2 | `Cà phê 10 tháng: lượng tăng 18,7% sao kim ngạch giảm 5%?` | số cứng, chỉ đúng với bản tin tháng 10 | cùng câu, % lấy từ obs `MAE_OCT26` (đổi khi nạp bản tin mới) | agri.js, `const q2 = panel(` |
| mt2 sub 04, thẻ nn-41 (ⓘ) | `(lượng +18,7%, trị giá −5%) ... (1 − 0,05)/(1 + 0,187) − 1` | số cứng | công thức dựng từ obs; thêm dòng đối chiếu Hải quan T1-T10 (trị giá, lượng, đơn giá) | agri.js, `info:` của nn-41 |
| mt1 sub 02, bảng HYP dòng Cà phê | tiêu đề `Cà phê: vì sao lượng +18,7% mà kim ngạch −5%?` | số cứng | `outlook()` dựng lại tiêu đề từ obs, có ghi kỳ (10T/2026, Bộ NN&MT) | agri.js, `const HYP` và `cfTitle` |
| mt1 sub 02, bảng HYP cột "Kỳ xác nhận" | `Hải quan T10–T11, Pink Sheet tháng 11`; `FAO giá tuần; USDA PSD tháng 12`; `Bản tin Bộ tháng 11; danh sách mã vùng trồng` | mốc đã qua (Hải quan, Pink Sheet T11 đã có), sẽ lỗi thời mỗi tháng | thay bằng `... tháng kế tiếp`; lịch cụ thể ở bảng 2.2 | agri.js, `const HYP` |
| mt2 sub 04, thẻ nn-45 (ⓘ) | (không có câu về kỳ mới nhất) | tiêu đề T4/2026 trong khi chuỗi Hải quan đến T11 | giữ nguyên bảng T4; thêm câu chỉ tới 4.1, 4.3, bảng lũy kế | agri.js, `info:` của nn-45 |
| mt2 sub 05, thẻ nn-51 | nhãn `(DB)`; sub `triệu tấn (cột) · % (đường) ...` | nhãn khó hiểu; cột và đường cùng một trục | `(dự báo)`; sub nói rõ đọc giá trị ở tooltip | agri.js, `const d2` |
| mt14 sub 02, thẻ nn-80 | nhãn `P/E`, hiển thị số khi pe > 0 | SSC 353,6x trong khi LNST TTM âm | `P/E (trailing)`; `N/M` khi LNST mẹ TTM ≤ 0; dấu `*` + tooltip khi P/E > 100x hoặc có quý > 2 lần trung vị | agri.js, hàm `peCell` |
| mt14 sub 02, tiêu đề thẻ | `So sánh 25 doanh nghiệp theo kỳ` | sai số mã (21) | `${ALL.length}` | agri-listed.js |

## Ứng viên tinh gọn chưa làm (để analyst/điều phối viên quyết định)
- nn-06 cột "Câu hỏi" lặp số với nn-41 và Đánh giá ngành t-coffee: chỉ làm tiêu đề dòng cà phê động, giữ nguyên các cột còn lại.
- ⓘ của nn-43, nn-45 còn số cứng (189.894 tấn, 822,54 triệu USD là bản sơ bộ T4 có nguồn, được giữ vì là so sánh hai vintage).
- KPI sub của mt2 và 3 luận điểm Đánh giá ngành (`data/sector-assessment/agri.json`) lặp số KPI: không đụng (dữ liệu analyst).


## O-to-xe-may

### Content log O-to-xe-may (11/12/2026)

Không xóa chart, bảng dữ liệu, nguồn. Không thực hiện tinh gọn thuần (CC: câu "Kiểm tiếp quý IV...", oto-90, subtitle tile): các câu "Kiểm tiếp..." đã được thay bằng câu có số (mục 2-4); oto-90 và subtitle tile giữ nguyên (nguồn/cảnh báo). Mọi chữ đã đổi, nguyên văn cũ -> mới. Khôi phục: `git diff` / `git show HEAD:<file>`.

| # | Vị trí | Nguyên văn cũ | Nội dung mới | Lý do / nội dung tương đương còn ở đâu |
|---|---|---|---|---|
| 1 | auto-config.js, config carTiles | tile VAMA 9T/2026 282.029 xe, tháng 9 35.094 xe, VinFast 9T 177.697 xe + method + insight | gỡ | Cấu hình chết: index.html không có phần tử `carTiles` (T.tiles thoát khi không có host), không hiển thị. Số tương đương: chart asHero/asGrowth (oto-101/102), KPI Tổng quan. Số VinFast 9T trong data = 181.482 (Σ T1-T9), VAMA 282.029 khớp |
| 2 | auto-config.js, config chCarMix | hbar hybrid 64, nhập khẩu 22, VAMA 12, lắp ráp 2 (%, 9T/2026) | gỡ | Cấu hình chết như trên (không có host). Tương đương: asShare (oto-105 chế độ CKD/CBU), asPower (oto-107) |
| 3 | chAutoGM insight | `Biên gộp đại lý phụ thuộc chiết khấu từ hãng ... Kiểm tiếp doanh số theo hãng và tồn kho xe trong BCTC quý.` | câu động: biên gộp TTM ba đại lý đến quý mới nhất, chênh điểm % so cùng kỳ, doanh thu TTM YoY (tính từ AUTO_FIN) + cơ chế 1 câu | Quan sát có số -> hàm ý; số lấy động |
| 4 | chAutoRev insight | `Doanh thu đại lý đi sát số xe bán; ... Kiểm tiếp quý IV, mùa cao điểm.` | câu động: doanh thu SVC YoY so CKD VAMA và VAMA công bố cùng quý; HAX không cùng phạm vi từ Q2/2026 | câu cũ trái số (SVC không đi sát CKD) |
| 5 | chAutoPE insight | `P/E đại lý dao động mạnh ... Kiểm tiếp lợi nhuận 4 quý ...` | P/E TTM rổ HAX+SVC mới nhất (động, ngày phiên), ghi chỉ là P/E quá khứ, chưa có dự phóng CTCK; P/E rổ ngành tab Định giá gồm cả VEA | tách P/E đại lý khỏi P/E ngành do VEA (F02) |
| 6 | chAutoPlan tile HAX | `Kết quả 6T/2026 · HAX / LNTT 49,8 tỷ / 25% kế hoạch; Q2 doanh thu 1.559 tỷ (+52%)` | tính động từ AUTO_FIN: tổng LNTT các quý 2026 có số, % kế hoạch 180–200 tỷ, LNTT quý mới nhất, Q2 doanh thu + YoY; không đủ số thì rơi về câu cũ | 6T -> 9T theo data (F10/F11) |
| 7 | KPI spk-vamm | fixed `686.661 xe · Q3/2026 · +10,4% so cùng kỳ · 9T/2026: 2.054.213 xe` | calc vammKpi từ window.MOTO.vamm.q | hết hardcode (F10) |
| 8 | KPI LNST đại lý TTM | npat (hợp nhất, gồm NCI) 333,7 tỷ; nhãn `BCTC hợp nhất` | npat_parent (cổ đông mẹ) 192,5 tỷ; nhãn `LNST cổ đông mẹ, TTM` | F03 |
| 9 | KPI spk-carimp | không ghi chú | note: `Hải quan; chart nhập khẩu theo nước dùng chuỗi khác` | F13 (CONFLICT hai chuỗi, giữ cả hai) |
| 10 | Timeline chính sách | thiếu mốc | thêm `2026-01-01 Thuế TTĐB mới (Luật 66/2025/QH15)`; method nêu TTĐB hiện hành | F15 |
| 11 | outlook-config.js imp thẻ 3 | `Đại lý có biên gộp mỏng; khi hãng xe giảm giá cạnh tranh, biên của đại lý co lại dù số xe bán tăng.` | `Đại lý có biên gộp mỏng, chịu chiết khấu từ hãng và cơ cấu xe; đối chiếu với số xe bán ở Bức tranh ngành để tách tác động sản lượng.` | câu cũ là khẳng định không có số |
| 12 | auto-sales.js tile `Doanh số công bố tổng hợp` | sub kết thúc `VinFast ...` | thêm `· tổng có thể đếm trùng phần nhỏ xe Hyundai nhập nguyên chiếc` | F17 |
| 13 | auto-sales.js chCoGrowth src | không nêu | thêm: HAX hợp nhất đại lý VinFast từ Q2/2026, doanh thu không cùng phạm vi | F21 |
| 14 | pkg-dashboard.js SRC.cq | `BCTC hợp nhất quý (Stock Analysis · data/company-quarterly.js)`, url stockanalysis.com | `BCTC hợp nhất quý (VNDirect finfo, đối chiếu Stock Analysis · ...)`, url API finfo | khớp `source` khai trong data/company-quarterly.json (F04 phần nhãn) |
| 15 | index.html oto-t1, dòng VinFast | `VinFast 9T/2026 bàn giao 177.697 xe tại Việt Nam; tháng 9 đạt 23.624 xe` | `VinFast bàn giao tại Việt Nam: tháng 9/2026 đạt 23.624 xe; 9T/2026 theo VOV 177.697 xe, cộng dồn dữ liệu trang 181.482 xe (CONFLICT nguồn, chưa chọn)` | giữ cả hai số, không tự chọn (F10) |
| 16 | index.html oto-t1, dòng mã | `▲ HAX · ▼ đại lý chỉ bán xe xăng` | `HAX (hợp nhất đại lý VinFast từ Q2/2026; kết quả so kế hoạch ở thẻ Kế hoạch và kết quả, tab Tài chính ngành) · đại lý chỉ bán xe xăng (hướng tác động là giả thuyết, chưa có số kiểm chứng)` | mũi tên không số (F11); số HAX nằm ở chAutoPlan |
| 17 | moto-sales.js mEv src | không nêu | thêm `Số điểm VinFast còn ít (mốc năm/quý), đọc như mốc, không phải xu hướng` | F18 |
| 18 | data/auto/news.json ev1 (+ data/auto-news.js dựng lại) | `giảm 17,5%`, `lắp ráp (-7%)`, `nhập khẩu (-24%)` (không rõ nền) | thêm nền: `so tháng 9` và YoY `-23,6%` (28.957 vs 37.910), `-25,5%` (12.753 vs 17.129), `-22,0%` (16.204 vs 20.781) | F16; số đối chiếu data/auto-sales.json |
| 19 | scripts/cycle_configs/auto.py | notes không nêu giới hạn kiểm định; role/note chỉ báo lead | thêm notes: nhãn dẫn là giả thuyết, lag=0, tín dụng/lãi suất 9-10 quý; LNST nhóm do VEA chi phối; dòng đối chiếu YoY 3T động (`_recon_note`); covid_shock stress | F01, F05, F08 |


## Phan-bon

### Content log: Phan-bon (11/12/2026)

Khôi phục: `git diff HEAD -- <file>` rồi hoàn tác dòng tương ứng. Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|
| Phan-bon/app/fert-overview.js (chart mưa, c.ins) | "...tiến độ canh tác; xem 3.2 để đối chiếu." | Mục 3.2 không còn (tab 03 chỉ có 1 chart) | Phần còn lại của câu giữ nguyên | git diff |
| Phan-bon/app/fertilizer-cost.js (info pb-c-gas-brent) | "...công thức hợp đồng từng doanh nghiệp (2A.2)." | Mục 2A.2 không còn | Phần còn lại giữ nguyên | git diff |
| Phan-bon/app/fertilizer-cost.js (insight dưới chart biên gộp NPK) | "Hệ số âm nghĩa là giá urê tăng đi kèm biên gộp NPK giảm." | Diễn giải tương quan MỨC ~20 quý như quan hệ nhân quả; ngược kết quả YoY ở tab Chu kỳ | Thay bằng "Tương quan mức theo quý, mẫu nhỏ: không suy ra quan hệ nhân quả."; số hệ số vẫn hiện | git diff |
| Phan-bon/app/fertilizer-cost.js (insight dưới chart đạm) | "Tương quan là thống kê mô tả, không thay cho phân tích giá khí đầu vào." | Làm rõ bản chất tương quan mức, trỏ kiểm định YoY | Câu mới nêu cùng ý và thêm cảnh báo mẫu | git diff |
| scripts/cycle_configs/fertilizer.py drivers[d_volume].text | "Sản lượng urê và NPK trong nước ít biến động; chu kỳ chủ yếu do giá." | Sai với 2026 (urê Q3/26 +19,6% YoY, xuất khẩu đổi mạnh) | Câu có điều kiện không hardcode số | git diff |
| scripts/cycle_configs/fertilizer.py indicators[urea_output].note | "...công suất nhà máy cố định nên ít biến động, chu kỳ chủ yếu từ giá." | Cùng lý do | Câu mới + cảnh báo số NSO bị điều chỉnh | git diff |


## Sua

### Content log ngành Sữa (đợt 2, 11/12/2026)

Khôi phục: `git diff -- <file>` rồi `git checkout -p`, hoặc dán nguyên văn cũ dưới đây. Không xóa bảng dữ liệu, chart, nguồn.

| # | Vị trí | Nguyên văn cũ | Mới | Lý do | Nội dung tương đương còn ở |
|---|---|---|---|---|---|
| 1 | Sua/app/dairy-config.js chDairyPlan ô 2-3 | "Kết quả 6T/2026 · VNM / 5.643 tỷ LNST / +38% so cùng kỳ · 55% kế hoạch"; "Xuất khẩu 6T/2026 · VNM / 4.990 tỷ / +42% so cùng kỳ; nội địa +12,6%" | Ô 2: 9T/2026, 8.605 tỷ LNST, +30,6%, 87,6% kế hoạch (hợp nhất). Ô 3: doanh thu nước ngoài 9T 12.148 tỷ, +27,9%; nội địa +11,1% | Số 6T đã lỗi thời (có 9T trong data/dairy/news.json d2); 5.643/9.828 = 57,4% chứ không 55%; số "xuất khẩu 4.990" không khớp doanh thu nước ngoài Q3 3.747 + 6T (nguồn khác, CONFLICT) | Số 6T còn trong bài nguồn của thẻ sua-t1 (link DN&PL, Mekong ASEAN), không còn trên trang dạng số |
| 2 | Sua/index.html sua-t1 (mt7) | `<li>Xuất khẩu 6T/2026 4.990 tỷ đồng (+42%); doanh thu nội địa +12,6%</li><li>LNST 6T/2026 5.643 tỷ (+38%), đạt 55% kế hoạch 9.828 tỷ</li>` | `<li>Doanh thu nước ngoài 9T/2026 12.148 tỷ đồng (+27,9%); nội địa 41.313 tỷ (+11,1%)</li><li>LNST 9T/2026 8.605 tỷ (+30,6%, hợp nhất), đạt 87,6% kế hoạch 9.828 tỷ</li>` | Như trên | news.json event d2 |
| 3 | Sua/app/dairy-config.js chMilkPowder insight | "Sữa bột là mảng biên cao của ngành; sản lượng đi ngang phản ánh cạnh tranh của hàng nhập khẩu và tỷ lệ sinh giảm. Kiểm tiếp cơ cấu doanh thu sữa bột trong báo cáo quý của VNM." | "Chưa có số biên theo mảng nên chưa kết luận sữa bột tác động tới lợi nhuận mạnh hơn sữa tươi; kiểm định ở tab Chu kỳ ngành cho thấy sản lượng sữa bột không dẫn LNST hay biên gộp. Kiểm tiếp cơ cấu doanh thu sữa bột trong báo cáo quý của VNM." | Luận điểm "biên cao" và nguyên nhân "tỷ lệ sinh giảm" không có bằng chứng trong repo (kiểm định r=-0,09 với LNST, p_adj=1) | data/cycle/dairy.json validation.items[12..14] |
| 4 | Sua/app/outlook-config.js, thẻ 1 imp | "...sữa bột là nhóm biên cao nên sản lượng sữa bột tác động mạnh hơn tới lợi nhuận." | "...chưa có số biên theo mảng nên chưa kết luận sản lượng sữa bột tác động tới lợi nhuận mạnh hơn sữa tươi." | Như 3 | - |
| 5 | outlook-config.js src, next | src "NSO; Global Dairy Trade; BCTC hợp nhất quý"; next "giá WMP, SMP các phiên GDT tới" | src "NSO; FAO FPMA (giá WMP, SMP); BCTC hợp nhất quý"; next "giá WMP, SMP tháng tới (FAO FPMA, trễ khoảng 45 ngày so với phiên GDT)" | Số hiển thị là FAO FPMA, không phải GDT | chủ đề gdt trong news.json giữ nguyên |
| 6 | dairy-market.js drawMkt insight | "...trong khi doanh thu trong nước của Vinamilk đi ngang quanh X nghìn tỷ đồng: thị trường trong nước không còn tăng về giá trị." | "...(năm Y): ở các năm có số, thị trường trong nước chưa tăng về giá trị; chưa gồm kết quả quý của năm đang chạy." | Kết luận quá mạnh; nội địa VNM 9T/2026 +11,1% | news.json d2; X, Y lấy động từ data |
| 7 | dairy-config.js chDairyLag method | "...Không phải quan hệ đã kiểm định." | Độ trễ 2 quý chỉ là giả định để vẽ; dẫn kiểm định ở tab Chu kỳ (rổ VNM, IDP, HNM, 24 quý, tương quan không phải nhân quả; giá SMP, WMP dẫn biên gộp khoảng 5 tháng) | Mâu thuẫn với kiểm định đã có | data/cycle/dairy.json |
| 8 | Nhãn P/E (index.html 2 chỗ, config KPI, method chDairyPE) | "P/E rổ sữa", "P/E rổ sữa theo phiên", nhãn KPI "Sữa" | "P/E VNM (rổ Sữa VNDirect)", "... theo phiên", "Sữa (chỉ gồm VNM)"; method nêu các mức P/E khác nhau do nguồn/ngày/rổ | Rổ chỉ có VNM | - |
| 9 | chDairyInput method (thêm câu), chDairyChain method (thêm câu), chDairyGM method (thêm câu), mô tả sub-tab Tài chính ngành 01 | - | Thêm cảnh báo: FAO trễ ~45 ngày khác GDT; số NZ 28%/Mỹ 18% không ghi năm khác chart 2025; LNST Stock Analysis lệch VNDirect ở một số quý; rổ gồm QNS | Giới hạn dữ liệu cần hiển thị (SUA-11/13/01/05) | - |
| 10 | scripts/cycle_configs/dairy.py: label CPI, op phase_note, notes (thêm 2 dòng) | label "CPI nhóm lương thực, thực phẩm (so cùng kỳ)"; formula "CPI nhóm lương thực - thực phẩm so cùng kỳ ..." | "CPI hàng ăn và dịch vụ ăn uống (so cùng kỳ)" (theo nhãn nguồn dựng series, scripts/build_sector_public.py:52); thêm ghi chú composite chưa kiểm định, NSO 2023 bất thường, kiểm định mô tả rổ VNM-dominated | SUA-03/04/08/17 | data/cycle/dairy.json (đã build lại) |

Không tinh gọn (giữ nguyên): câu "Kiểm tiếp ..." cuối insight (gộp thành dòng Theo dõi chung cần đổi cấu trúc chart-insight dùng chung), thẻ sua-t1 (chỉ cập nhật số, giữ nguyên cấu trúc).


## Sugar

### Content log Sugar (đợt 2, 11/12/2026)

Không xóa bảng dữ liệu, nguồn hay cảnh báo phương pháp. Chỉ viết lại các câu dưới đây. Khôi phục: `git diff HEAD -- Sugar/index.html Sugar/app/sector-layout.js` rồi hoàn tác đoạn tương ứng.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|
| index.html thẻ sugar-02 (fallback tĩnh) và sector-layout.js (bản động) | "Giá thế giới ... Trong nước dư cung: tồn kho cuối vụ 25/26 426k tấn (USDA), cao nhất 16 vụ. Giá thế giới hồi làm đường nhập đắt lên, đỡ giá trong nước; tồn kho cao giới hạn đà tăng." (+ câu ICE 19,2 cent, -9% từ 21,13) | Số 426k là PSD cũ (PSD sống 376); "dư cung", "đỡ giá trong nước" không có chuỗi giá nội địa kiểm chứng. Thay bằng quan sát có số, tính từ SECTOR_DAILY | KPI Tồn kho, chart chStocks, tile Sugar No.11 futures ở đầu tab | git diff |
| index.html KPI Tồn kho 25/26 | 426k, ▲ 2,2%, "cao nhất 16 vụ" | PSD sống: 376 (24/25: 417), tồn/tiêu thụ 17,9% vs 19,9% | sector-layout.js cập nhật động từ sugar_vn_balance | git diff |
| KPI Nhập khẩu 25/26 | 820k, ▼ 2,5% | PSD sống: 816 vs 973 (24/25) = ▼ 16,1% | như trên | git diff |
| KPI Giá mía 25/26* | "▼ 20,7% (1 nhà máy)" | Không khớp chart (1070 vs 1250 = -14,4%) | Ghi mốc so sánh, không bỏ KPI | git diff |
| index.html kịch bản cơ sở (scenarioText.base) | "tồn kho 426 nghìn tấn (cao nhất 16 niên vụ) khiến giá khó phục hồi ..." | Số cũ | Câu mới nêu 376 nghìn tấn, giảm so vụ trước | git diff |
| Hero insight "Đọc nhanh" (426k, cao nhất 16 niên vụ) | không đổi | Đã nằm trong khối lưu trữ "Bản phân tích AI lưu 17/08/2026" do sector-layout.js dựng | giữ nguyên làm bản lưu | - |
| index.html chHfcs | 2025 (7T)* = 126,024 | Trộn 7 tháng với năm đủ; số năm đủ 229,588 có sẵn ở data/sugar/policy.json mục 3.2 | 2026 (7T)* = 131,4 giữ; thêm 2026 (10T)* = 205,885 (news.json) | git diff |
| sector-layout.js FC | ISO (01/09) -0,2; Green Pool (27/08) -3,2 | Vintage cũ, news 26-27/11 có số mới (ISO -1,0; Green Pool -6,91) | Czarnikow, Covrig, StoneX giữ | git diff |
| index.html footer | "Cập nhật 09/11/2026." | Sai ngày so dữ liệu tới 12/2026 | Ngày ghi trên từng thẻ | git diff |
| index.html tham chiếu "tab 2 Cung–Cầu", "tab 6. Key players" | tên tab cũ | Cây tab hiện tại | Tên tab hiện hành | git diff |
| sugar-finance.js mô tả 1.2 | "(giá bông, giá xơ, giá gia công, tỷ giá)" | Chữ dệt may | "(giá mía thu mua, giá đường thô/nhập, giá bán nội địa, tồn kho)" | git diff |

Ứng viên tinh gọn chưa làm (cần người xem): sugar-17 trùng module policy 2.1/2.2, mt7 legacy 3 đoạn định tính, sugar-03 trùng sugar-vc-co, chart-insight khái quát. Lý do: không chắc nội dung không độc nhất, nên giữ.


## Thep

### Content log: Thep (11/12/2026)

Khôi phục: `git diff` / `git show HEAD:<file>` trên `Thep/index.html`, `data/steel/policy.json` (và `data/steel-policy.js` sinh lại bằng `PYTHONUTF8=1 python scripts/build_steel_policy.py`). Không xóa bảng dữ liệu, chart, nguồn, cảnh báo phương pháp.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương nay ở đâu |
|---|---|---|---|---|
| 1 | policy 1.1 insight | "...đắt thêm khoảng một phần tư trị giá, lợi thế giá thuộc về HRC của Hòa Phát và tôn mạ của Hoa Sen, Nam Kim." | Nhân quả không có số kiểm chứng (giá nhập CFR vs giá HPG) | Phần số thuế giữ nguyên; chart các mức thuế giữ nguyên |
| 2 | policy 3.2 insight | "...9T/2026 đã 23,2 triệu tấn (+29%), chạm dải mục tiêu 2030 là 25–26 triệu tấn...; phần còn phải làm là tự đáp ứng 80–85%..." | 23,2 < 25 nên "chạm" sai; câu "phần còn phải làm" là nhận định | Câu mới nêu 23,2 so với 25–26 và mục tiêu 80–85%; chart `ranges` giữ nguyên |
| 3 | index.html hero tagline | "Thép xây dựng theo cầu nội địa; HRC và tôn mạ theo giá Trung Quốc và thuế phòng vệ." | Khẳng định cơ chế mà kiểm định chu kỳ không ủng hộ (r=0,27 doanh thu) | "gắn với cầu nội địa ... chịu cạnh tranh từ giá Trung Quốc và thuế phòng vệ" |
| 4 | index.html th-60 chart-sub | "số BCTC giữ như 04/11/2026, chưa cập nhật 9T đợt này" | Lỗi thời: STEEL_FIN đã có 2026Q3 | Dòng mới nêu ngày lấy số và chỉ tab Tài chính |
| 5 | policy 3.1 / 3.2 pitfall | (thêm, không bỏ) | Ghi hai cách tính 784 vs 781,1 và hai nguồn thép thô | cùng ô |

Không tinh gọn thêm (th-60 "Chi tiết", steel-news background, policy 2.1/2.2, th-90): các ô chứa số/nguồn duy nhất của từng mã hoặc nguồn cập nhật, bỏ sẽ mất dữ liệu; chuyển sang đợt sau nếu cần sinh từ STEEL_FIN.


## Thuy-san

### Content log Thuy-san (đợt 2)

Không có chữ/bảng nào bị tinh gọn. Lý do: `Thuy-san/index.html` chỉ là trang chọn (redirect sang Ca-tra/ hoặc Tom/), không có `Thuy-san/app/`. Các ứng viên tinh gọn (ts-02, insight chVasep/chMkt2, khối "Thẻ chủ đề bố cục cũ" mt7, bảng nguồn ts-90) nằm trong `Ca-tra/`, `Tom/` (ngoài phạm vi sở hữu) nên chuyển handoff cho agent Ca-tra/Tom.


## Tom

### Content log Tom (đợt 2)

Không xóa bảng dữ liệu, chart, nguồn hay cảnh báo phương pháp. Chỉ thay chữ lỗi thời hoặc không có bằng chứng. Khôi phục: `git diff -- Tom/index.html Tom/app/seafood-dashboard.js Tom/app/seafood-frame.js Tom/app/seafood-finance.js` rồi hoàn tác hunk tương ứng. Các câu chart-insight nằm trong popover ⓘ của chart (shared script gỡ khỏi thân thẻ), nên ảnh hưởng hiển thị nhỏ.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Tom/index.html` ts-02 (Tổng quan › Triển vọng, details) đoạn 3 | "Biên phân hóa. Cá tra nguyên liệu [pang] nghìn đ/kg ([ngày]; giá thành nuôi 24–26 nghìn); khô đậu [yoy] YoY — ANV biên gộp Q2 còn 16,1%; nhà tôm hưởng giá tôm nguyên liệu giảm." | Nội dung cá tra trên trang Tôm; "nhà tôm hưởng giá giảm" tĩnh, sai chiều khi Cà Mau +21% từ đáy 6/2026 | Số cá tra ở trang Ca-tra; đoạn mới lấy số động (giá Cà Mau, % so đáy 12 tháng, khô đậu YoY) | hoàn tác hunk ts-02 |
| 2 | ts-05 biến 2, `sf-ol-ev` | "Nhà chế biến tôm chủ yếu thu mua tôm của hộ nuôi; giá tôm nguyên liệu giảm là chi phí đầu vào giảm." | Kết luận tĩnh; hiện giá tăng từ đáy | Câu mô tả còn (bỏ nhánh "giảm"), thêm số Cà Mau, kim ngạch tôm (động) | hoàn tác hunk |
| 3 | ts-05 biến 2, `sf-ol-imp` | "Hàm ý: giá nguyên liệu giảm hỗ trợ biên khi giá bán giữ được; thị phần ở Mỹ giảm so với Ấn Độ cho thấy sức ép giá bán lớn hơn." | Hardcode hướng giá; "thị phần giảm" không kiểm cùng kỳ | Câu mới: so YoY giá nguyên liệu với đơn giá tôm thô VN tại Mỹ (NOAA), chọn câu theo dấu; thị phần Mỹ vẫn ở `usshare` dòng số | hoàn tác hunk |
| 4 | `seafood-dashboard.js` chMkt insight | "Lũy kế 8T/2026: sang Trung Quốc …, sang Mỹ …. Trung Quốc lớn hơn Mỹ và là thị trường lớn duy nhất tăng mạnh; thuế Mục 301 … làm Mỹ khó phục hồi. Doanh nghiệp bán nhiều sang Trung Quốc (VHC +56% tháng 8) bù được phần mất ở Mỹ; doanh nghiệp phụ thuộc Mỹ thì không." | Nhãn 8T lỗi thời (dữ liệu tới T10), "duy nhất" và VHC (cá tra) không kiểm được | Câu mới nêu kỳ động + Mục 301/CBPG; chart + bảng giữ nguyên | hoàn tác hunk |
| 5 | chMkt method-note | "Số theo nước có đến tháng 8; tổng có đến tháng 9." | Lỗi thời | Kỳ động + giải thích cột "Khác" xấp xỉ | – |
| 6 | chVasep insight | "…Tăng trưởng 10 tháng dựa vào nhóm cá và thị trường châu Á." | Không có số trong repo để kiểm | Câu mới có số (4,22 tỷ +9,0% vs ngành +12,1%, cá tra +11%, tháng 10 −6,1%) | – |
| 7 | ts-12 chart-sub / note | "9T/2026" và "số 9T … báo dẫn VASEP (Thanh tra 14/10/2026)…số Mỹ vẫn là 8T" | Nhãn lỗi thời, dữ liệu là 10T từ bản tin VASEP 04/11 | Note mới + nguồn đã có | – |
| 8 | chShrimp insight | "…giá nguyên liệu giảm nhanh hơn giá bán XK thì biên mở rộng." | Định nghĩa chung, không đối chiếu | Số Cà Mau, % so đáy 12 tháng, cờ chuỗi Đồng Tháp đứng yên | – |
| 9 | ts-06 "Cách tính" | "Tôm = FMC, CMX (MPC chưa có BCTC quý trong bộ dữ liệu)" | MPC có trong seafood-financials (57% doanh thu) | Thêm đường "Tôm đủ 3 mã" + ghi chú | – |
| 10 | `SEAFOOD_BRIEF` (mã chết, catalyst-board.js không nạp) | "VHC TQ tháng 8 +56%", "VHC Mỹ tháng 8 −15%", hàng "Tôm nguyên liệu rẻ" (Đồng Tháp, "đỉnh 146" trộn vùng) | VHC là cá tra; trộn hai vùng | Hàng mới dùng Cà Mau | – |

Thêm, không bớt: ts-60 (nhãn hợp nhất/cổ đông mẹ, kế hoạch Wi, CMX 140), ts-03 chart-sub phạm vi rổ 7 mã, ghi chú P/E nhóm Tôm riêng, nhãn "LNST hợp nhất" ở tab Tài chính, nguồn "Kiểm" sửa định dạng ngày.

Ứng viên tinh gọn không làm: ts-t1/t2/t4, ts-02 cũ, ts-42/ts-44 bảng, insight chShrimpDuty/chMkt2/chMkt2T. Lý do: đã thu gọn (details) hoặc nằm trong popover ⓘ; bảng chính sách là dữ liệu vụ việc, chuyển phán đoán cho người dùng.


## Van-tai-bien

### Content log Vận tải biển (11/12/2026)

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


## Vat-lieu-xay-dung

### Content log - Vat-lieu-xay-dung (11/12/2026)

Không xóa bảng dữ liệu, nguồn, cảnh báo. Chỉ viết lại chữ, mọi chỗ ghi dưới đây.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | Vat-lieu-xay-dung/index.html hero (đoạn đầu; hero bị research-layout.js gỡ lúc chạy nên không hiển thị) | "Đầu tư công là cầu đi trước: vốn ngân sách đến nhà thầu hạ tầng, rồi kéo đá, nhựa đường, xi măng 1–3 quý sau." | Kiểm định lag tốt nhất 0 tháng, p_adj 1,0 (weak): không có bằng chứng "1-3 quý sau" | Câu mới: "Giả thuyết: ... Kiểm định nội bộ ... " số lấy động từ data/cycle/construction_materials.json validation | git diff index.html |
| 2 | construction-dashboard.js, ghi chú chart chCement (xd-20) | "Chuỗi xi măng có tháng nhảy bất thường (vd T3/2026 16,6 triệu tấn rồi T4 10,5) do cách NSO cập nhật ước tính; đọc theo lũy kế." | Mâu thuẫn kết luận của chu kỳ (gãy định nghĩa 05/2025) và khuyên đọc lũy kế (cũng trộn hai mức) | hàm cemBreakNote: nêu gãy T4->T5/2025 (số tính từ chuỗi), ví dụ T3->T4/2026 giữ lại | git diff |
| 3 | construction-dashboard.js, insight chCement | "Sản lượng tăng nhưng ngành vẫn dư công suất (...)" | "Sản lượng tăng" dựa trên lũy kế trộn hai mức | Câu mới: lũy kế gắn cờ gãy; công suất 130 vs tiêu thụ 75 + XK 37,5 (evidence.json) -> dư công suất | git diff |
| 4 | construction-dashboard.js insight chPubInv (dormant ở VLXD) | "9T/" + y | Nhãn kỳ cứng sai tháng | Number(m)+'T/' | git diff |
| 5 | scripts/cycle_configs/construction_materials.py, note cement_export_usd | "công suất ~120 triệu tấn so cầu nội địa ~65-70 triệu" | Không nguồn; trang và policy.json có nguồn: >130, nội địa 2025 ước 75, XK 37,5 (data/construction/evidence.json) | Câu mới trong cùng note | git diff |
| 6 | xd-frame.js kCp (KPI Xi măng PCB40) | sub: "dd/mm/yyyy · Sở Xây dựng Hà Nội"; link ?section=stone | Thiếu quý, n, khoảng; link sang tab đã gỡ xd-24 | sub mới: quý, n mã, khoảng min-max, chưa VAT, % so quý trước; link tab Xi măng | git diff |

Không tinh gọn (ghi lý do):
- C1 insight chPubPlan/chPubRace: chart nằm ở trang Xây dựng, ngủ ở VLXD; xóa sẽ không đổi gì hiển thị VLXD và chữ còn dùng ở Xây dựng (bản chép khác).
- C2 xd-02: bị xd-frame.js gỡ khỏi trang VLXD lúc chạy (xác minh bằng trình duyệt: không có block xd-02 trong DOM).
- C3 policy.json explain.quick: mang nguồn và dữ kiện, không tinh gọn.


## Vien-thong

### Content log: Vien-thong

Không xóa chart, bảng hay dữ liệu. Chỉ các thay đổi chữ sau:

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| Vien-thong/index.html:82 (fiscbar) | `Dashboard ngành · Viễn thông · khung nghiên cứu 25/11/2026` | Ngày cứng lệch dữ liệu (VT-17), sẽ lỗi thời | Ngày dữ liệu hiện ở nguồn/kỳ dưới từng chart và ô số | Thêm lại ` · khung nghiên cứu 25/11/2026` vào span |
| data/telecom/value-chain.json:725 (CTR, yếu tố ten, trường `r`) | `Doanh thu tăng mà chi phí trạm gần như giữ nguyên, nên biên lợi nhuận tăng` | Dữ liệu bác kết luận (VT-08): biên gộp hạ tầng 31,0% (2023) -> 28,88% (2025), tenancy phẳng ~1,03 | Câu mới giữ cơ chế dưới dạng điều kiện kèm số | Chép lại câu cũ |
| Vien-thong/app/telecom-finance.js:301 (series vt-fin-conversion) | `Biên CFO (%) ÷ 100` | Nhãn trộn % và bội số (VT-20) | Nhãn mới `Biên CFO (tỷ lệ, 0,2 = 20%)`, giá trị không đổi | Đổi lại nhãn |
| telecom-dashboard.js, note chart vt-5g-coverage | `...các đợt công bố thực hiện có thể khác cách đo giữa nguồn` | Nói rõ cận trên và bước nhảy giữa các điểm (VT-12) | Câu mới bao gồm nội dung cũ | Chép lại câu cũ |

Ứng viên tinh gọn khác trong audit (content_candidates: dataBrief lead, towerPane sublead, leadMarket, policy insight, next_check) KHÔNG đụng: cần người xác nhận, ưu tiên không bỏ chữ khi chưa chắc.


## Xay-dung

### Content log: Xay-dung (đợt 2)

Khôi phục: `git diff -- <file>` trong worktree, hoặc `git show HEAD:<file>` rồi dán lại đoạn cũ.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | `Xay-dung/app/construction-dashboard.js` insight `chPubInv` | "9T/2026 vốn NSNN thực hiện 910 nghìn tỷ, +24% so cùng kỳ; tháng 11 +29%. Địa phương chiếm ~85% và tăng nhanh — sau sáp nhập tỉnh, vốn dồn vào dự án liên tỉnh, vành đai. Vốn Trung ương qua Bộ Xây dựng (gồm cao tốc) lại thấp hơn năm ngoái: các dự án cao tốc lớn đã qua đỉnh giải ngân, nhóm mới (đường sắt) chưa vào khối lượng." | Nhãn "9T" sai (số là 11T); "~85%" gõ cứng; vế giải thích nguyên nhân (đã qua đỉnh, sáp nhập tỉnh dồn vốn) không có số trong repo. | Số 11T, YoY, tỷ trọng địa phương nay tính động trong cùng câu; số tháng trong bảng của thẻ; vế Bộ Xây dựng giữ dạng YoY động kèm cảnh báo đổi phạm vi chuỗi. | Dán lại câu cũ vào `insight('chPubInv', ...)`. |
| 2 | cùng file, insight `chPubYtd` | "Đường 2026 nằm trên mọi năm trước từ tháng 2 và khoảng cách với 2025 đang mở rộng. Theo mùa vụ, quý IV thường chiếm 30–35% cả năm, nên cả năm 2026 có thể quanh 0,95–1 triệu tỷ nếu giữ nhịp." | Dự phóng gõ cứng 0,95-1 triệu tỷ đã thấp hơn lũy kế thực (909,9 nghìn tỷ ở T11 và Dec các năm trước 77-112). | Lũy kế và YoY nay động; "ước tính cả năm" tính từ tỷ trọng lũy kế cùng tháng so cả năm của 3 năm trước (ghi rõ là ước tính). Hình chart vẫn cho thấy đường các năm. | như trên |
| 3 | cùng file, insight `chCredit` | "Tín dụng xây dựng +8% YoY, nhanh hơn tăng trưởng tín dụng chung: nhà thầu vay vốn lưu động theo khối lượng đầu tư công và nhà ở. Mặt trái là nợ vay và phải thu của nhà thầu tăng cùng (xem Key players)." | Vế "nhanh hơn tín dụng chung" sai/không có số tín dụng chung (YoY rơi 24,4% -> 8,4%, tháng cuối -10,4% m/m); "tăng cùng" chưa kiểm; trỏ tới tab Key players đã gỡ. | Số YoY và m/m động trong câu; tài chính nhà thầu ở tab Tài chính ngành. | như trên |
| 4 | cùng file, insight `chGdpCons` | "GDP xây dựng giá hiện hành 9T/2026 +19%. Phần tăng gồm cả giá vật liệu; khối lượng thực tăng ít hơn." | Nhãn kỳ gõ cứng; "khối lượng ít hơn" không có số trên chart. | Kỳ và YoY nay động. Số giá so sánh 12,22% còn ở thẻ xd-02. | như trên |
| 5 | `Xay-dung/index.html` thẻ xd-02, đoạn 1 | "Đầu tư công ở pha tăng tốc." ... "GTTT ngành xây dựng 9T +12,22%." | "Pha tăng tốc" là nhãn kết luận không số; 12,22% (giá so sánh) đặt cạnh chart +19% (hiện hành) không giải thích. | Số giải ngân giữ nguyên; thêm câu "mới nhất" (WEEK) và chú thích định nghĩa 12,22%. | `git diff` |
| 6 | cùng thẻ, đoạn 2 | "nhựa đường, than đắt hơn 40–50% so cùng kỳ ... Nhà thầu dân dụng có backlog kỷ lục (CTD ~65 nghìn tỷ) nhưng nợ vay, phải thu tăng cùng." | Than thực tế +24% đến +32% (T9-T11); "backlog kỷ lục" trộn backlog công bố với tạm ứng BCTC. | Nhựa đường, than nay là số YoY động (phiên cuối trong dữ liệu); biên gộp C4G/LCG Q3/2026 từ BCTC; câu backlog giữ số ~65 nghìn tỷ nhưng ghi là số công ty. | `git diff` |
| 7 | Bảng xd-60 (index.html) | Giữ nguyên các số báo chí (HBC, VCG, DPG, C4G, HUT) | Lệch BCTC trong repo | Không xóa: thêm dòng "BCTC trong repo (6T/2026)" dưới mỗi ô, ghi CONFLICT trong lưu ý | Xóa các thẻ `<br><i>BCTC trong repo...` |
| 8 | Lưu ý thẻ rổ giá `chBasket` | (không có cảnh báo ffill) | XD-11/17 | Thêm câu giải thích bậc thang, giá đá tại mỏ, dấu * tháng chưa trọn | `git diff` |

Không rút gọn: bảng xd-04, xd-90, hero tag nguồn (CC-03/04/05) - chưa làm, xem changes.md.


## Xut-clo

### Content log Xut-clo (11/12/2026)

Không xóa bảng/chart/chữ lớn. Chỉ thay chữ gõ cứng lỗi thời bằng chữ có kỳ hoặc sinh từ dữ liệu.

| Vị trí | Nguyên văn cũ | Mới | Lý do | Khôi phục |
|---|---|---|---|---|
| Xut-clo/app/chloralkali.js, lead Tổng quan | "Dự án xút – clo Nghi Sơn của DGC (50 nghìn tấn NaOH/năm) dự kiến chạy dây chuyền xút Q4/2026." | "...: mốc vận hành theo công bố gần nhất <planned_date> (<ngày công bố>)" lấy từ plants.json nghison_timeline | Mốc gõ cứng lỗi thời (nguồn mới nhất ghi Q4/2026 / Q1/2027) | git show HEAD:Xut-clo/app/chloralkali.js |
| chloralkali.js, KPI Nghi Sơn | '151' | đọc nghison_products.latest "Tổng công suất thiết kế" (fallback 151000) | Số gõ cứng | như trên |
| chloralkali-chain.js (node P4 thương phẩm + thẻ DGC) | "~80% doanh thu DGC từ xuất khẩu" / "Xuất khẩu ~80% doanh thu (FPTS)" | "72-82% giai đoạn 2019-2023 (FPTS), 68,4% năm 2024 (BCTN DGC)" | dgc-export-share.json = 68,4% (2024) | như trên |
| chloralkali.js xc-15, xc-51 (sub + info) | "giá ngày cuối quý" | "ngày ghi nhận cuối quý của nguồn" + thêm ghi chú 17/25 điểm mùng 1, Q1/2024 hai giá, xc-15 chưa rõ nồng độ | XC-04, XC-24 (thêm chữ, không bớt) | như trên |
| chloralkali-finance.js foot() | (không có) | thêm "Lưu ý: tổng 4 quý không khớp LCTT cả năm ở HVT (2019..2023); DGC (2023)" cho xc-fin-conversion/fcf/capex, đọc từ D.checks.cf_year_mismatch | XC-21 | như trên |
| scripts/chloralkali_fin_items.py nhóm project | "Dự án Nghi Sơn (DGC hợp nhất)" | "DGC (P4, hóa chất phốt pho; xút Nghi Sơn đang xây)" | XC-08: Nghi Sơn chưa có doanh thu | như trên (rebuild data/chloralkali-data.*) |

Chưa tinh gọn chữ lặp (insight Chính sách lặp số chart, lead xc-00, notes Chu kỳ): không đủ thời gian xác minh chữ nào không mang dữ liệu độc nhất; giữ nguyên.
