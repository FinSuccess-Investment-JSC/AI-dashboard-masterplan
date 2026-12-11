# STRENGTH-RESEARCH — Cơ sở học thuật cho Sector Strength Percentile Heatmap

Phiên bản: 2026-12-11 (viết lại theo đúng danh sách 10 tài liệu ở mục 2 của TASK3.md). Dữ liệu kiểm định lấy từ `strength-backtest.json` (data_as_of 2026-12-10, tuần hoàn tất cuối 2026-W49), `STRENGTH-STAT-REVIEW.md`, `STRENGTH-QA.md`, `STRENGTH-DATA-AUDIT.md`.

## 0. Phạm vi và mức xác minh

- Mỗi tài liệu được tra bằng WebSearch (trang RePEc/IDEAS/EconPapers/NBER/MSCI/EconBiz) để xác nhận citation và phát hiện chính. **Không có bài nào được đọc toàn văn**: phần lớn nằm sau paywall (JSTOR, ScienceDirect, Wiley, Palgrave). Mức xác minh dùng 3 bậc:
  - **Abstract/metadata**: xác nhận citation, DOI và nội dung abstract (hoặc bản tóm tắt abstract trên trang lưu trữ).
  - **Tóm tắt thứ cấp**: citation xác nhận, nội dung chỉ qua mô tả của bài khác hoặc trang tổng hợp.
  - **Không truy cập được**: không lấy được nội dung đáng tin.
- Mọi "phát hiện" dưới đây là nội dung abstract, **không phải số liệu đọc từ bảng trong bài**. Không trích con số cụ thể từ bài.
- Tất cả bài (trừ Vo & Truong 2018) nghiên cứu thị trường Mỹ/quốc tế phát triển. Không mặc định kết quả quốc tế áp dụng cho VN. Bài duy nhất về VN dùng cổ phiếu riêng lẻ trên HOSE, không phải chỉ số ngành.
- Nguyên tắc: không gán paper cho phương pháp không liên quan. Các phần không có bài tương ứng (trọng số 60/25/15, hysteresis, capped FF, reliability) ghi rõ là giả định FinSuccess.
- Phân loại 4 cấp theo TASK3: (a) có cơ sở học thuật, (b) điều chỉnh cho VN, (c) giả định FinSuccess, (d) đã kiểm định trên dữ liệu.

## 1. Mười tài liệu theo TASK3

### 1.1 Moskowitz & Grinblatt (1999)
- Citation: Moskowitz, T.J. & Grinblatt, M. (1999). "Do Industries Explain Momentum?" *Journal of Finance* 54(4), 1249-1290. DOI 10.1111/0022-1082.00146.
- Mức xác minh: **abstract** (EconPapers/IDEAS).
- Phát hiện: momentum rõ rệt và phổ biến ở thành phần ngành của lợi suất; chiến lược momentum ngành vẫn sinh lời sau khi kiểm soát size, book-to-market, momentum cổ phiếu riêng, dispersion và microstructure; momentum cổ phiếu riêng mất phần lớn lợi nhuận khi kiểm soát momentum ngành.
- Dùng cho: cơ sở trực tiếp nhất cho việc xếp hạng sức mạnh ở cấp ngành (percentile liên ngành).
- Giới hạn VN: ngành Mỹ, số mã lớn; 28 ngành FinSuccess có ngành chỉ vài mã, tập trung vốn hóa cao. Chưa có bằng chứng tái lập ở VN.

### 1.2 Swinkels (2002)
- Citation: Swinkels, L. (2002). "International industry momentum." *Journal of Asset Management* 3(2), 124-141. (Palgrave Macmillan.)
- Mức xác minh: **tóm tắt thứ cấp** (trang IDEAS và các bài trích dẫn). Không lấy được abstract đầy đủ.
- Phát hiện (chưa xác minh chi tiết): bổ sung bằng chứng cho momentum ngành ở Mỹ và châu Âu, dùng khoảng 40 chỉ số ngành Datastream, giai đoạn 1973-2000 (theo bài khác mô tả).
- Dùng cho: hỗ trợ thứ hai cho momentum ngành quốc tế (ngoài Moskowitz-Grinblatt). Không dùng làm nguồn cho tham số cụ thể nào.
- Giới hạn VN: mẫu Mỹ/châu Âu; không có bằng chứng thị trường mới nổi. Số liệu cụ thể chưa xác minh.

### 1.3 Novy-Marx (2012)
- Citation: Novy-Marx, R. (2012). "Is momentum really momentum?" *Journal of Financial Economics* 103(3), 429-453. DOI 10.1016/j.jfineco.2011.05.003.
- Mức xác minh: **abstract** (EconPapers).
- Phát hiện: momentum chủ yếu đến từ hiệu suất ở khoảng 12-7 tháng trước, không phải từ xu hướng gần nhất; chiến lược dựa trên hiệu suất gần đây vẫn dương nhưng yếu hơn, rõ nhất ở cổ phiếu lớn thanh khoản. Có phản biện (Goyal & Wahal, JFQA 2015 "Is Momentum an Echo?"), tôi chưa đọc bản gốc phản biện.
- Dùng cho: lý do không chỉ dựa vào kỳ 4 tuần và cân nhắc kỳ dài (26 tuần, thử 39-52 tuần) hoặc loại kỳ gần nhất.
- Giới hạn VN: bài ở cấp cổ phiếu Mỹ. Cửa sổ 26 tuần (~6 tháng) chưa chạm 7-12 tháng của bài. Chưa kiểm định "bỏ kỳ gần nhất" trên dữ liệu ngành VN.

### 1.4 Blitz, Huij & Martens (2011)
- Citation: Blitz, D., Huij, J. & Martens, M. (2011). "Residual momentum." *Journal of Empirical Finance* 18(3), 506-521. DOI 10.1016/j.jempfin.2011.01.003.
- Mức xác minh: **abstract/tóm tắt** (IDEAS, EconBiz, kho EUR); câu chữ là diễn giải, không trích nguyên văn.
- Phát hiện: xếp hạng theo lợi suất residual (sau khi loại phơi nhiễm nhân tố Fama-French) có phơi nhiễm nhân tố thay đổi theo thời gian nhỏ hơn, lợi nhuận hiệu chỉnh rủi ro khoảng gấp đôi momentum tổng, biến động chiến lược thấp hơn; kết quả không phù hợp với giải thích rủi ro nhân tố có giá hay microstructure. Phản biện: Ehsani & Linnainmaa (2022) cho rằng residual momentum lẫn với các nhân tố khác (chưa đọc).
- Dùng cho: cơ sở (xấp xỉ) cho RS hiệu chỉnh beta/risk-adjusted so với VN-Index.
- Giới hạn VN: bài dùng residual theo mô hình 3 nhân tố FF ở cấp cổ phiếu. FinSuccess chỉ có một nhân tố (thị trường, beta trailing) và risk-adjusted = excess log return / active vol; **không tương đương** residual momentum của bài.

### 1.5 Lee & Swaminathan (2000)
- Citation: Lee, C.M.C. & Swaminathan, B. (2000). "Price Momentum and Trading Volume." *Journal of Finance* 55(5), 2017-2069. DOI 10.1111/0022-1082.00280.
- Mức xác minh: **abstract** (EconPapers, Kellogg).
- Phát hiện: turnover quá khứ dự báo độ lớn và độ bền của momentum; công ty turnover cao mang đặc tính "glamour" với lợi suất tương lai thấp hơn; momentum đảo chiều trong khoảng 5 năm, nhanh hơn ở winner có volume cao.
- Dùng cho: chỉ cho thấy volume mang thông tin về momentum; hướng tác động không đơn giản (turnover cao ở winner liên quan đảo chiều nhanh hơn). Là cơ sở **một phần, nhập nhằng** cho thành phần Trading Activity, dùng làm xác nhận/phủ nhận, không phải bằng chứng "volume cao thì mạnh hơn".
- Giới hạn VN: bài dùng turnover cấp cổ phiếu; FinSuccess dùng tỷ trọng GTGD ngành, relative volume 26 tuần, turnover FF. Định nghĩa khác. Trọng số 15% là giả định.

### 1.6 Zaremba, Szyszka, Karathanasopoulos & Mikutowski (2021)
- Citation: Zaremba, A., Szyszka, A., Karathanasopoulos, A. & Mikutowski, M. (2021). "Herding for profits: Market breadth and the cross-section of global equity returns." *Economic Modelling* 97, 348-364. DOI 10.1016/j.econmod.2020.04.006.
- Mức xác minh: **tóm tắt abstract** (IDEAS/EconPapers/EconBiz); full text paywall.
- Phát hiện: breadth, đo bằng chênh lệch giữa số mã tăng và giảm trong một danh mục, dự báo lợi suất tương lai ở cấp thị trường và ngành; danh mục breadth cao vượt breadth thấp, kể cả sau kiểm soát size, style, biến động, skewness, momentum; hiệu ứng mạnh hơn ở thị trường có giới hạn arbitrage cao và sau giai đoạn tăng; tác giả lưu ý chi phí giao dịch khi cân bằng thường xuyên có thể ăn mòn lợi nhuận.
- Dùng cho: cơ sở học thuật **một phần** cho thành phần Breadth (đây là bài duy nhất trong danh sách bàn trực tiếp về breadth ở cấp ngành).
- Giới hạn VN: định nghĩa breadth của bài (tăng trừ giảm) khác biến FinSuccess (% mã outperform 4W/13W, % trên MA10W/MA26W). Bài là đa quốc gia, không riêng VN. Trọng số 30/30/20/20 và 25% của breadth là giả định FinSuccess.

### 1.7 Vo & Truong (2018)
- Citation: Vo, X.V. & Truong, Q.B. (2018). "Does momentum work? Evidence from Vietnam stock market." *Journal of Behavioral and Experimental Finance* 17, 10-15. DOI 10.1016/j.jbef.2017.12.002.
- Mức xác minh: **tóm tắt abstract** (EconPapers/IDEAS).
- Phát hiện: dùng cổ phiếu niêm yết trên sàn Hồ Chí Minh, 06/2007-10/2015; có hiệu ứng momentum; chiến lược chọn theo lợi suất 6 tháng trước, giữ 9 tháng sinh lời; tác giả cho rằng kết quả không ủng hộ giả thuyết thị trường hiệu quả. Nghiên cứu sau (Duong & Bertrand 2023, *Managerial Finance*) cho rằng momentum VN đến từ phản ứng thái quá (bài đó không thuộc danh sách, chỉ nhắc để thận trọng).
- Dùng cho: bằng chứng duy nhất đặc thù VN trong danh sách, ủng hộ kỳ nhìn lại ~6 tháng (26 tuần) và giữ trung hạn.
- Giới hạn: cổ phiếu riêng lẻ, chỉ HOSE, giai đoạn kết thúc 2015; không phải chỉ số ngành; mẫu cũ hơn nhiều so với dữ liệu FinSuccess (2018-2026). Không thay thế được kiểm định trên dữ liệu ngành.

### 1.8 Daniel & Moskowitz (2016)
- Citation: Daniel, K. & Moskowitz, T.J. (2016). "Momentum crashes." *Journal of Financial Economics* 122(2), 221-247. DOI 10.1016/j.jfineco.2015.12.002.
- Mức xác minh: **abstract bản working paper NBER w20439**; không lấy được abstract bản JFE đăng.
- Phát hiện: momentum có lợi nhuận trung bình cao nhưng có chuỗi âm hiếm và kéo dài; crash tập trung ở trạng thái căng thẳng (sau thị trường giảm, biến động cao, khi thị trường hồi), và một phần dự báo được; kết quả bền qua giai đoạn, thị trường quốc tế, lớp tài sản.
- Dùng cho: cơ sở phân tách regime trong backtest (bull/bear/biến động) và cảnh báo đảo chiều khi thị trường hồi mạnh sau giảm.
- Giới hạn VN: định nghĩa "panic" theo thị trường Mỹ; ngưỡng regime FinSuccess (VN-Index 26W ±10%, drawdown 52W ≤ -15%) là giả định, không lấy từ bài. Mẫu theo regime nhỏ.

### 1.9 Harvey, Liu & Zhu (2016)
- Citation: Harvey, C.R., Liu, Y. & Zhu, H. (2016). "... and the Cross-Section of Expected Returns." *Review of Financial Studies* 29(1), 5-68. (NBER w20592.)
- Mức xác minh: **abstract** (NBER, IDEAS). Con số t > 3,0 có trong abstract bản NBER; abstract đăng trên IDEAS không nêu số này.
- Phát hiện: do hàng trăm nhân tố đã được thử, ngưỡng t = 2,0 quá thấp; nhân tố mới nên vượt t > 3,0; nhiều phát hiện công bố trong tài chính có khả năng sai; bài đề xuất khung kiểm định nhiều giả thuyết.
- Dùng cho: hiệu chỉnh multiple testing khi so nhiều model (A/B/C), nhiều mức làm mượt (Holm, bootstrap max-t, đối chiếu ngưỡng 3,0).
- Giới hạn VN: ngưỡng 3,0 tính cho tập nhân tố lớn ở Mỹ, chỉ là mức tham khảo cho mẫu 28 ngành × 420 tuần chồng lấn (~32 quan sát độc lập ở h=13).

### 1.10 MSCI Momentum Indexes Methodology
- Citation: MSCI. "MSCI Momentum Indexes Methodology" (nhiều phiên bản 2013-2025; bản 07/2025 tại msci.com/indexes/documents/methodology/2_MSCI_Momentum_Indexes_Methodology_20250725.pdf). Tài liệu của nhà cung cấp chỉ số, **không phải bài bình duyệt**.
- Mức xác minh: **kết quả tìm kiếm/trích đoạn** từ nhiều phiên bản; chưa mở toàn văn từng PDF. Cần đối chiếu bản hiện hành trước khi trích công khai.
- Phát hiện: momentum 6 và 12 tháng tính đến giá tháng T-1 (bỏ tháng gần nhất), bản 6 tháng trừ lãi suất phi rủi ro; chia cho biến động (độ lệch chuẩn hằng năm lợi suất giá tuần, 3 năm); chuẩn hóa z-score, kết hợp 50/50 rồi chuẩn hóa lại, winsorize ±3; xếp hạng dùng z chưa winsorize.
- Dùng cho: tiền lệ thực hành công nghiệp cho (a) chia lợi suất cho vol (risk-adjusted RS), (b) cắt z ±3, (c) bỏ kỳ gần nhất, (d) kết hợp đa kỳ.
- Giới hạn: MSCI áp dụng cho cổ phiếu riêng, 2 kỳ 6/12 tháng; FinSuccess dùng kỳ 4/13/26 tuần, robust z (MAD) và cắt ±3 ở cấp ngành. **Khác MSCI, không được gọi là "theo MSCI".**

## 2. Tham khảo bổ sung (ngoài danh sách TASK3)

- Jegadeesh & Titman (1993), *Journal of Finance* 48(1), 65-91. Mức xác minh: abstract (IDEAS). Mua thắng bán thua của 3-12 tháng trước sinh lời khi giữ 3-12 tháng, mẫu NYSE/AMEX 1965-1989. Là nền tảng chung cho RS đa kỳ; cửa sổ 4/13/26 tuần vẫn là lựa chọn FinSuccess.
- Barroso & Santa-Clara (2015), "Momentum has its moments," *Journal of Financial Economics* 116(1), 111-120. Mức xác minh: tóm tắt thứ cấp (EconPapers), chưa đọc bản gốc. Scale theo biến động thực hiện giảm rủi ro crash của momentum. Bài scale **tỷ trọng danh mục**; việc chia RS từng ngành cho vol là ứng dụng khác. Không có con số nào của bài được dùng ở đây.

## 3. Bảng phân loại thành phần

Cột cuối lấy từ kết quả thật trong `strength-backtest.json`, `STRENGTH-STAT-REVIEW.md`, `STRENGTH-QA.md`. "Chỉ kiểm tra cài đặt" nghĩa là QA tái tính độc lập cho khớp công thức, **không** có nghĩa đã chứng minh khả năng dự báo.

| # | Thành phần | Cơ sở học thuật | Điều chỉnh cho VN | Giả định FinSuccess | Đã kiểm định trên dữ liệu |
|---|---|---|---|---|---|
| 1 | Xếp hạng momentum ở cấp ngành (percentile liên ngành) | Moskowitz-Grinblatt 1999; Swinkels 2002 (thứ cấp) | 28 ngành VN, ngành ít mã, survivorship (rổ ~300 mã hiện tại) | Phân ngành, universe | Rank IC toàn mẫu A_raw dương nhưng yếu: h=4 0,052 (t HAC 2,34), h=13 0,062 (2,00), h=26 0,075 (1,82); **0/80 kiểm định qua Holm**; IC ngoài mẫu ≤ 0 |
| 2 | RS đa kỳ 4W/13W/26W (20/40/40) | Jegadeesh-Titman 1993 (bổ sung); Novy-Marx 2012; Vo-Truong 2018 (6 tháng, cổ phiếu HOSE) | Kỳ theo tuần, benchmark VN-Index | Cửa sổ 4/13/26 và trọng số 20/40/40 | Nằm trong A_raw (kết quả như dòng 1). Baseline RS 13W thô: IC h=13 0,034 (t 1,11), không kém A_raw trong 1-SE ở validation. Không chứng minh đa kỳ hơn đơn kỳ |
| 3 | Risk-adjusted RS (excess log return / active vol) | MSCI (chia vol); Barroso-Santa-Clara (bổ sung, scale danh mục) | Vol tuần ngành nhiễu | Cửa sổ vol, đơn vị nhất quán | Chưa tách biệt thành biến thể riêng trong backtest; chỉ kiểm tra cài đặt (ra_rs tái tính sai số 5e-5, QA PASS). Chưa có bằng chứng dự báo tốt hơn RS thô |
| 4 | Beta-adjusted / residual RS | Blitz-Huij-Martens 2011 (xấp xỉ, 1 nhân tố) | Không có nhân tố FF cho VN; chỉ beta thị trường | Beta trailing | Chưa kiểm định riêng. Không tuyên bố tương đương residual momentum của bài |
| 5 | Loại kỳ gần nhất (skip) | MSCI (bỏ tháng gần nhất); Novy-Marx 2012 | Chưa quyết skip 1 hay 4 tuần | Có, nếu dùng | **Chưa kiểm định** (không có ứng viên skip trong 16 ứng viên backtest) |
| 6 | Market breadth (% mã outperform, % trên MA10W/MA26W) | Một phần: Zaremba et al. 2021 (định nghĩa khác) | Free-float VN, ngành ít mã (n<3 không tính) | Biến cụ thể, trọng số 30/30/20/20 | Chỉ kiểm tra cài đặt (breadth_raw khớp, QA PASS). Model B (RS 70% + breadth 30%) không được chọn; B và C không chứng minh giá trị gia tăng so với A/baseline |
| 7 | Trading confirmation (GTGD tương đối, rel. volume, turnover) | Một phần, hướng nhập nhằng: Lee-Swaminathan 2000 | Định nghĩa khác (tỷ trọng GTGD ngành) | Trọng số 15%; GTGD tăng ≠ dòng tiền mua ròng | **Không cải thiện**: C tốt hơn B ở 38% fold validation, ΔIC trung bình -0,0090; điều kiện đưa vào composite không đạt → **bỏ khỏi composite, giữ làm indicator xác nhận riêng** (`trading_in_composite = false`) |
| 8 | Trọng số composite 60/25/15 | Không | Không | Giả thuyết ban đầu của spec | Model C (mặc định hiện tại, EMA3): IC h=13 toàn mẫu 0,041, ngoài mẫu -0,043. Khuyến nghị theo validation: **model A provisional** (A_raw), kèm cờ ưu tiên Simple momentum nếu muốn đơn giản nhất. Chưa tự áp vào engine |
| 9 | Robust Z (MAD×1,4826), clip ±3 | Một phần: MSCI (z-score, winsorize ±3); MAD là khác biệt | Fallback rank-normalization cho ngành ít | MAD, ngưỡng fallback | Chỉ kiểm tra cài đặt: tái tính độc lập sai số ≤ 6,6e-4 (QA PASS). Không đo tác động lên dự báo |
| 10 | Percentile 100·(N−Rank)/(N−1), average rank | Không có bài riêng | N<2 không tính, N thay đổi theo tuần | Công thức theo spec | Chỉ kiểm tra cài đặt (QA PASS). Phát hiện QA: 2024-W14..W39 chỉ 10 ngành xếp hạng do mcap tuần 2024-W13 thiếu, thang phân vị khác tuần khác (ghi trong STRENGTH-QA) |
| 11 | Làm mượt EMA2/3/4/6 trên composite | Không | Không | EMA3 là mặc định hiện hữu | Lag-1 rank autocorr tăng (A: raw 0,886 → EMA3 0,953 → EMA6 0,974) nhưng IC validation không khác biệt rõ (A_raw ≈ A_ema6, chênh 0,004 << SE); khuyến nghị raw theo quy tắc 1-SE ưu tiên đơn giản |
| 12 | Độ tin cậy tín hiệu (IQR giữa model, Effective N, thanh khoản) | Không | Ngưỡng IQR 15/30 từ spec, cần đánh giá lại | Có | Chỉ kiểm tra cài đặt. Reliability ≠ predictive validity; chưa kiểm định liệu reliability cao có IC cao hơn |
| 13 | Chỉ số ngành capped FF (cap 25%) | Không | Free-float chỉ snapshot 2026-12-10, không point-in-time; một số ngành N_eff < 2 (thép 1,28, ô tô 1,24, sữa 1,33, bia 1,37) | Cap 25%, chọn làm primary | Dùng cap25 làm primary; **chưa kiểm định so sánh dự báo giữa EW/MCW/FF/capped trong backtest này**. Audit dữ liệu nêu hạn chế survivorship, FF không PIT |
| 14 | Regime / cảnh báo crash | Daniel-Moskowitz 2016 | Ngưỡng cho VN do FinSuccess đặt | Ngưỡng ±10%, dd -15% | Mô tả, mẫu nhỏ: A_raw bull (142 tuần) IC h=4 0,106; bear (69 tuần) IC h=4 -0,028 (t xấp xỉ -0,35); không có hiệu chỉnh đa kiểm định cho phần này |
| 15 | Walk-forward, HAC/Newey-West, block bootstrap, Holm | Harvey-Liu-Zhu 2016 (ngưỡng t>3, multiple testing) | HAC bắt buộc do chồng lấn; ~32 quan sát độc lập ở h=13 | Lag = h-1, embargo 4 tuần, purge | Soát xét độc lập: HAC khớp statsmodels, không look-ahead (thí nghiệm nhiễu tương lai: 0/115.215 ô lệch), purge/embargo đúng. Max \|t\| = 2,66; 17/80 có \|t\|>2; 0/80 có \|t\|>3; bootstrap max-t p họ = 0,074. Holm: không tổ hợp nào đạt |

## 4. Kết quả kiểm định tóm tắt (để liên hệ với các bài ở mục 1)

- Không tổ hợp nào đạt ý nghĩa thống kê sau Holm (80 kiểm định = 16 ứng viên × 5 horizon). Đây là bằng chứng **không xác nhận**, không phải bằng chứng đảo chiều.
- Rank IC ngoài mẫu (2024-W51..2026-W49, 101 tuần, báo một lần) ≤ 0: A_raw h=4 -0,018, h=13 -0,036; baseline h=13 -0,056; C_ema3 h=13 -0,043 (p HAC 0,33-0,74 theo soát xét độc lập). Tín hiệu A_raw h=13 tập trung đầu mẫu (dev 0,093, t 2,76) rồi mất (test -0,036, t -0,49).
- Danh mục Q5 net trong đoạn test: tổng return -0,159 so với EW 28 ngành -0,037 (benchmark chính) và VN-Index +0,314 (chỉ tham khảo, khác cấu trúc rổ). Toàn mẫu Q5 net hơn EW 28 ngành khoảng 4,5 điểm %/năm, IR so EW 0,37; chênh so với VN-Index bị khuếch đại bởi rổ ngành và việc VN-Index là price index.
- Điều này đồng nhất với lưu ý của Harvey-Liu-Zhu: ngưỡng t ≈ 2 dễ cho kết quả "có ý nghĩa" giả; ở đây ngay cả ngưỡng t = 2 chỉ vượt ở một số cấu hình và ngưỡng 3 không cấu hình nào đạt.
- Model chính thức: **A provisional** theo validation; Trading là indicator xác nhận riêng. Baseline Simple momentum không kém trong 1-SE. Config hiện còn mặc định C_ema3: cần đồng bộ hoặc ghi rõ "tạm thời" trên giao diện (xem STRENGTH-QA).
- Lưu ý nhất quán số: `STRENGTH-STAT-REVIEW.md` tái tính ở một lần chạy trước (ví dụ IC A_raw h=4 0,0529, h=13 0,0644); `strength-backtest.json` hiện hành ghi 0,052 và 0,062. Chênh do lần chạy sau; bảng trên dùng số từ JSON hiện hành, kết luận không đổi.

## 5. Giả định và việc chưa làm

1. Chưa kiểm định riêng: skip kỳ gần nhất, kỳ 39-52 tuần, beta-adjusted/residual so với excess thô, so sánh EW/MCW/FF/capped, ngưỡng thanh khoản khác nhau, tác động độc lập của breadth sau kiểm soát RS.
2. Chưa có bài nào đọc toàn văn; mọi con số của bài chưa được dùng. Nếu trích công khai cần đối chiếu bản gốc.
3. Swinkels 2002 và MSCI (bản hiện hành) chỉ xác minh ở mức thứ cấp/trích đoạn.
4. Không có nghiên cứu nào được xác minh về momentum **chỉ số ngành** ở VN; Vo & Truong 2018 là cổ phiếu riêng, mẫu đến 2015.
5. Survivorship và free-float không point-in-time là hạn chế cấu trúc đã công bố; không tuyên bố unbiased.
6. Holm chỉ phủ họ 80 IC; p ngoài họ (spread, dev/test, regime, độ nhạy) chỉ mang tính mô tả; p HAC là xấp xỉ chuẩn, nhạy lag.

## Nguồn đã truy cập qua WebSearch

- https://ideas.repec.org/a/bla/jfinan/v54y1999i4p1249-1290.html ; https://econpapers.repec.org/RePEc:bla:jfinan:v:54:y:1999:i:4:p:1249-1290
- https://ideas.repec.org/a/pal/assmgt/v3y2002i2d10.1057_palgrave.jam.2240071.html
- https://econpapers.repec.org/RePEc:eee:jfinec:v:103:y:2012:i:3:p:429-453
- https://ideas.repec.org/a/eee/empfin/v18y2011i3p506-521.html ; https://repub.eur.nl/pub/22252
- https://econpapers.repec.org/RePEc:bla:jfinan:v:55:y:2000:i:5:p:2017-2069
- https://ideas.repec.org/a/eee/ecmode/v97y2021icp348-364.html
- https://econpapers.repec.org/RePEc:eee:beexfi:v:17:y:2018:i:c:p:10-15
- https://www.nber.org/papers/w20439 ; https://econpapers.repec.org/RePEc:eee:jfinec:v:122:y:2016:i:2:p:221-247
- https://nber.org/papers/w20592 ; https://ideas.repec.org/a/oup/rfinst/v29y2016i1p5-68..html
- https://www.msci.com/indexes/documents/methodology/2_MSCI_Momentum_Indexes_Methodology_20250725.pdf
- https://ideas.repec.org/a/bla/jfinan/v48y1993i1p65-91.html ; https://econpapers.repec.org/RePEc:eee:jfinec:v:116:y:2015:i:1:p:111-120
