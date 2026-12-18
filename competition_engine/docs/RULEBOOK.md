# Rulebook (thể lệ) — BẢN NHÁP ĐỀ XUẤT

**Đây KHÔNG phải thể lệ chính thức.** Là bộ tham số mặc định đề xuất để hệ thống chạy ở trạng thái **DRAFT**. Mọi dòng đánh dấu **[CẦN ADMIN XÁC NHẬN]** phải được người quản trị xác nhận (và lưu bằng rule version đã duyệt) trước khi công bố bảng xếp hạng OFFICIAL. Nếu thể lệ gốc của cuộc thi khác, **thể lệ gốc thắng**; không hồi tố đổi quy tắc sau khi đã thấy kết quả.

## 1. Bảng tham số (master prompt §1)

| Tham số | Giá trị mặc định đề xuất | Ý nghĩa | Xác nhận |
|---|---|---|---|
| `competition_name` | (admin nhập) | Tên cuộc thi | [CẦN ADMIN XÁC NHẬN] |
| `competition_year` | **không mặc định**; demo: 2030 | Năm thật của cuộc thi, không lấy năm hiện tại | [CẦN ADMIN XÁC NHẬN] bắt buộc |
| `start_date` | (nếu áp dụng) | Ngày mở nhận đề xuất. Pick nộp trước ngày này bị đặt REVIEW_REQUIRED (không tự loại) | [CẦN ADMIN XÁC NHẬN] |
| `submission_deadline` | (nếu áp dụng) | Hạn nộp; nộp sau hạn -> INELIGIBLE. Không áp dụng nếu thể lệ không quy định | [CẦN ADMIN XÁC NHẬN] |
| `end_date` | 30/09 của `competition_year` (cuối Q3) nếu thể lệ gốc không khác | Ngày cuối kỳ. Phiên cuối = phiên giao dịch cuối không muộn hơn ngày này | [CẦN ADMIN XÁC NHẬN] |
| `timezone` | `Asia/Ho_Chi_Minh` | | mặc định hợp lý |
| `permitted_exchanges` | HOSE, HNX, UPCOM | Sàn được phép | [CẦN ADMIN XÁC NHẬN] theo thể lệ thật |
| `entry_policy` | `NEXT_SESSION_CLOSE` | Giá vào = đóng cửa **phiên kế tiếp** sau ngày đề xuất (kể cả khi ngày đề xuất là ngày giao dịch; ngày nghỉ -> phiên đầu tiên sau đó). Bảo thủ vì chỉ biết ngày, không biết giờ khóa đề xuất, tránh dùng giá đã biết lúc gửi | [CẦN ADMIN XÁC NHẬN] bắt buộc trước OFFICIAL |
| | `PRIOR_FRIDAY_CLOSE` (từng dùng cho cuộc thi thật, **đã bỏ 18/12/2026 theo người dùng**, còn trong engine để tham khảo) | Căn cứ **ngày nộp (submission_date) trong form khảo sát**: giá vào = đóng cửa phiên giao dịch cuối cùng ≤ **thứ Sáu gần nhất không muộn hơn ngày nộp** (nộp T6 -> giá đóng cửa chính T6 đó; nộp T7/CN -> T6 vừa qua cùng tuần; nộp T2 đến T5 -> T6 tuần trước). T6 nghỉ lễ/không có phiên -> lùi về phiên trước, ghi trong `entry_reason` (vd "Nộp Thứ Hai 05/10/2026 → T6 02/10/2026"). Giá thành viên tự khai trong form ("chốt giá") **không được dùng** (kể cả khi `allow_manual_entry_price=true`). Ngày nộp sau `end_date` -> INELIGIBLE; thiếu giá phiên đó -> MISSING_ENTRY/PENDING (không backfill) | Không dùng cho cuộc thi thật |
| | `SAME_DAY_CLOSE` (lựa chọn) | Đóng cửa ngày đề xuất nếu đủ điều kiện trước cutoff và thị trường giao dịch; ngày nghỉ -> phiên kế tiếp. Chỉ dùng nếu thể lệ cũ quy định | |
| `exit_policy` | Đóng cửa phiên cuối kỳ (hoặc phiên cuối ≤ as_of) | Giá cuối được phép trong kỳ | [CẦN ADMIN XÁC NHẬN] |
| `return_basis` | `PRICE_RETURN` | Loại cổ tức tiền; vẫn trung hòa chia tách/cổ phiếu thưởng. `TOTAL_RETURN` chỉ khi nguồn xác minh được sổ corporate action đủ | [CẦN ADMIN XÁC NHẬN] |
| `benchmark_id` | `VNINDEX` | Có thể đổi theo thể lệ | [CẦN ADMIN XÁC NHẬN] |
| `benchmark_basis` | `PRICE` | VN-Index là chỉ số giá. Cổ phiếu TOTAL_RETURN vs benchmark PRICE = "basis mismatch": mặc định KHÔNG dùng cho excess OFFICIAL | [CẦN ADMIN XÁC NHẬN] |
| `ranking_metric` | `RAW_RETURN` | Lợi suất tuyệt đối. Tùy chọn `EXCESS_RETURN_PPT`, `RELATIVE_RETURN`. Sắp xếp phụ trên giao diện KHÔNG đổi hạng OFFICIAL | [CẦN ADMIN XÁC NHẬN] bắt buộc |
| `member_aggregation` | `EQUAL_WEIGHT_PER_PICK` | Điểm thành viên = trung bình đơn giản các pick đủ điều kiện (đây là mean pick return, KHÔNG phải NAV danh mục). `ONE_PICK_PER_MEMBER`: mỗi người đúng một pick, không tự chọn pick tốt nhất | [CẦN ADMIN XÁC NHẬN] |
| `tie_policy` | `DENSE_RANK` | Đồng hạng khi điểm bằng nhau ở độ chính xác quy định (1, 2, 2, 3). Không dùng chỉ số phụ để phá đồng hạng ngầm | [CẦN ADMIN XÁC NHẬN] |
| `official_precision` | 4 chữ số thập phân (lợi suất dạng phân số, tức 0,01%) | Làm tròn một lần khi xếp hạng, ROUND_HALF_EVEN. Xác nhận trước khi freeze | [CẦN ADMIN XÁC NHẬN] |
| `max_stale_sessions` | 0 | Số phiên giá cũ chấp nhận cho định giá tạm tính. 0 = mã không có giá đúng phiên định giá thì REVIEW_REQUIRED | [CẦN ADMIN XÁC NHẬN] |
| `transaction_costs` | 0 | Cuộc thi chọn cổ phiếu, không phải thực thi giao dịch | mặc định hợp lý |
| `cash_dividend_policy` | `CASH_HELD` | Chỉ áp dụng cho TOTAL_RETURN: cổ tức giữ tiền mặt (khác `REINVEST`) | [CẦN ADMIN XÁC NHẬN] nếu TOTAL_RETURN |
| `allow_manual_entry_price` | `false` | Chỉ bật khi có giá vào được tổ chức chấp nhận kèm tài liệu | [CẦN ADMIN XÁC NHẬN] |
| `min_picks_per_member` | (không đặt) | Chỉ theo thể lệ; không tự đặt rào cản | [CẦN ADMIN XÁC NHẬN] |

## 2. Quy tắc phiên vào
- `submission_date` (ngày đề xuất gốc) và `submission_timestamp` giữ nguyên, không ghi đè. Giá/phiên vào chính thức lưu riêng (`entry_session`, `entry_price`, nguồn, cơ sở).
- Có giá mua tham chiếu đã thống nhất lúc phát động: dùng giá đó kèm tài liệu (chỉ khi bật `allow_manual_entry_price`).
- Phiên vào sau `end_date` -> INELIGIBLE. Không có giá vào chính xác -> MISSING_ENTRY/PENDING, **không backfill** bằng giá ngày trước.
- Cùng mã do nhiều người chọn ở các ngày khác nhau = các pick độc lập, cùng dữ liệu giá nhưng phiên vào riêng.
- `PRIOR_FRIDAY_CLOSE`: phiên vào = phiên cuối cùng ≤ T6 gần nhất không muộn hơn `submission_date`; nhiều thành viên chọn cùng mã trong cùng một tuần (khác ngày nộp) có chung phiên/giá vào. `sync` tải giá lùi 14 ngày lịch trước ngày nộp sớm nhất để có giá T6 (và các phiên lùi do nghỉ lễ).
- `NEXT_SESSION_OPEN` chưa triển khai.

## 3. Phương pháp tính
- Stock return = giá nhất quán cuối / giá nhất quán tại phiên vào - 1, dựng từ **close RAW + sổ corporate action** (không dùng `adjusted_close` của nguồn làm total return; nó chỉ để đối chiếu).
- Benchmark return cùng cửa sổ phiên vào -> phiên định giá của **từng pick** (không lấy từ đầu kỳ cho mọi người).
- Excess (điểm %) = (R_stock - R_benchmark) x 100. Relative = (1+R_stock)/(1+R_benchmark) - 1. HoldingSessions = số phiên sau phiên vào đến phiên định giá; HoldingDays = số ngày lịch.
- Max drawdown trên wealth series; volatility là độ lệch chuẩn mẫu return ngày liên phiên, không annualize, không dùng để xếp hạng; không báo volatility 0 khi chỉ có một giá. Không gọi excess là Jensen's alpha.
- Không dùng annualized return để xếp hạng pick ngắn hạn.

## 4. Trạng thái pick
VALID, STALE_PROVISIONAL (giá cũ trong ngưỡng, chỉ tạm tính), PENDING (chưa có giá/phiên vào), REVIEW_REQUIRED (rights, sáp nhập, hủy niêm yết, stale quá ngưỡng, nghi thiếu corporate action...), INELIGIBLE (vào sau kỳ, nộp sau hạn...), WITHDRAWN/DISQUALIFIED (admin đặt, có lý do + audit). Không hard delete; pick lỗi/loại luôn hiển thị, không bị âm thầm bỏ.

## 5. Corporate action
- Tự xử lý: chia tách, cổ phiếu thưởng, cổ tức cổ phiếu (nhân đơn vị cổ phần tại ex_date); cổ tức tiền (PRICE_RETURN bỏ qua; TOTAL_RETURN CASH_HELD cộng tiền mặt, REINVEST tái đầu tư tại close ngày ex).
- **Quyền mua (RIGHTS)**: chỉ tính khi sự kiện đã verified và có `ratio_pct` + `subscription_price` (giá phát hành thấp hơn giá cum). Điều chỉnh theo giá lý thuyết sau phát hành (TERP): `units *= P_cum*(1+r)/(P_cum+r*K)`, P_cum = close phiên liền trước ngày ex, không giả định cổ đông mua thêm (không thêm tiền), cùng cách điều chỉnh giá của sàn/vendor. Nguồn VND chỉ được tự verified khi hệ số adjusted_close/close nhảy đúng ±2% so với hệ số TERP tại ngày ex. Ví dụ SCL (ex 09/11/2026, 15,45% ở giá 12.500): giá thô −10,9% nhưng sau điều chỉnh −3,45%.
- **Không đoán**: SPINOFF/DELISTING/MERGER, RIGHTS thiếu terms/chưa verified, sự kiện chưa verified hoặc terms hỏng -> REVIEW_REQUIRED với lý do. TOTAL_RETURN mà độ phủ sự kiện không phải COMPLETE -> REVIEW_REQUIRED (không gọi là total return).
- Quy trình review: admin xem lý do, quyết định (loại/giữ/nhập tay có tài liệu), lưu có lý do; mọi sửa đổi tạo audit event.

## 6. Tạm ngừng, hủy niêm yết, thiếu giá
- Phân biệt ngày nghỉ thị trường / mã tạm ngừng / thiếu dữ liệu nguồn / hủy niêm yết. Không forward-fill.
- Giá cũ trong `max_stale_sessions`: STALE_PROVISIONAL (ghi rõ ngày và số phiên cũ); vượt ngưỡng: REVIEW_REQUIRED, loại khỏi OFFICIAL, không coi là 0% và không lấy giá sau cutoff.
- Khi giá cổ phiếu cũ khác ngày benchmark không trả excess OFFICIAL âm thầm.

## 7. Thành viên
- Điểm thành viên = trung bình return (và excess) các pick hợp lệ, trọng số bằng nhau. Hiển thị số pick đăng ký/đủ dữ liệu/loại/pending, tỷ lệ pick vượt benchmark, mean holding.
- **Giả định hiện tại của engine [CẦN ADMIN XÁC NHẬN]:** (a) pick bị loại theo luật (INELIGIBLE) hoặc do admin (WITHDRAWN/DISQUALIFIED) **không** chặn thành viên OFFICIAL, nhưng được đếm; PENDING/STALE/REVIEW **chặn** (thành viên chỉ PROVISIONAL, không có hạng OFFICIAL, không được bỏ pick lỗi để làm đẹp). (b) Ngày nộp trước `start_date` -> REVIEW_REQUIRED. (c) Metric xếp hạng EXCESS/RELATIVE mà thiếu benchmark -> pick PENDING. (d) `ONE_PICK_PER_MEMBER` bị vi phạm -> thành viên PROVISIONAL.

## 8. Vòng đời và công bố
DRAFT -> ACTIVE/PROVISIONAL -> REVIEW -> FINALIZED. Chỉ OFFICIAL khi: rule version đã duyệt, dữ liệu đủ cho pick đủ điều kiện (hoặc có xử lý admin có lý do), run thành công, không còn pick PENDING/REVIEW chưa xử lý. Finalize khóa manifest (băm SHA-256); tính lại không ghi đè; chỉnh sửa tạo snapshot mới `supersedes_id`, giữ bản cũ.

## 9. Không làm
Không phải công cụ khuyến nghị mua bán, backtest chiến lược hay hệ thống giao dịch. Điểm theo pick không phải lợi nhuận đầu tư có vốn thực. Các pick vào ở ngày khác nhau có phơi nhiễm rủi ro/thời gian khác nhau; benchmark cùng cửa sổ giảm nhưng không loại bỏ khác biệt này, nên **không quảng cáo là "hoàn toàn công bằng"**.


## Tổng lợi suất (TOTAL_RETURN) cho cuộc thi 2026 — người dùng chốt 18/12/2026

- **Lợi suất cổ phiếu** = (giá cuối + cổ tức tiền đã nhận) / giá vào − 1 (`cash_dividend_policy = CASH_HELD`: cổ tức tiền giữ dạng tiền, không tái đầu tư). Cổ tức/thưởng cổ phiếu và quyền mua điều chỉnh số cổ phiếu như trước. Chỉ tính sự kiện có ngày chốt quyền (ex) sau ngày vào, đến hết phiên định giá.
- **Xác minh tự động (nguồn VND)**: một sự kiện chỉ được dùng khi hệ số giá điều chỉnh của VND (adClose/close) nhảy đúng tại ngày ex: `f = ((P − c) / P) / m`, P = close thô phiên liền trước, c = cổ tức tiền, m = hệ số cổ phiếu (cùng ngày: cộng tỷ lệ thưởng và cổ tức cổ phiếu; chia tách, quyền mua TERP nhân). Dung sai: chỉ cổ tức tiền 0,1%; có cổ phiếu 0,5%; có quyền mua 2%. Không khớp -> pick vào REVIEW_REQUIRED.
- **Độ phủ sự kiện (`actions_coverage`)**: COMPLETE khi mọi lần adClose/close đổi giữa hai phiên liên tiếp đều có sự kiện đã xác minh giải thích, và mọi sự kiện ảnh hưởng giá sau phiên đầu của dữ liệu đều đã xác minh. Đây là bằng chứng gián tiếp (vendor tự điều chỉnh giá), không phải cam kết của nguồn sự kiện. Còn nhảy không giải thích được -> UNKNOWN -> TOTAL_RETURN bị chặn (REVIEW_REQUIRED).
- **Benchmark**: VN-Index là chỉ số GIÁ nên lệch basis so với lợi suất tổng; cuộc thi bật `allow_basis_mismatch_excess` vì xếp hạng chỉ theo lợi suất tuyệt đối (RAW_RETURN), benchmark chỉ để so sánh tham khảo. Mỗi pick vẫn mang cờ `BASIS_MISMATCH`.
- Ví dụ NT2 (cổ tức 1.000đ, ex 29/10/2026, giá vào 22.300, giá cuối 22.750): giá thô +2,02%, tổng lợi suất +6,50%.
