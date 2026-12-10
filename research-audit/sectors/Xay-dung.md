# Audit nghiên cứu: Xây dựng (Xay-dung, khóa chu kỳ `construction`)

Phạm vi: audit chỉ đọc, worktree `wt-research-audit`, ngày 11/12/2026. Chi tiết: `Xay-dung.audit.json`.
`Dau-tu-cong/` chỉ là redirect sang `Xay-dung/`. Có chạy Playwright cục bộ để đếm chart và đọc dataset; không tải dữ liệu mới, chưa QA thị giác.

## 1. Cấu trúc trang (runtime: 90 chart = 80 Chart.js + 10 SVG, 52 bảng)

| Tab | Nội dung | Chart |
|---|---|---|
| mt1 Tổng quan | 00 Bản đồ ngành (3 sơ đồ chuỗi giá trị), 01 Triển vọng (đánh giá ngành trống, mốc dự án, xd-02) | 3 svg |
| mt2 Bức tranh ngành | 01 Toàn thị trường (GDP, tín dụng), 02 Dân dụng (CTD, HBC), 03 Hạ tầng (vốn NSNN, rổ giá, 5 mã), 04 BOT (12 khối), 05 Chính sách (3 tab, 6 mô-đun), 06 Trúng thầu (5 mã) | ~37 |
| mt14 Tài chính ngành | 01 Tài chính (14 chart xd-fin-*), 02 Doanh nghiệp, 03 Định giá (vbt-v2 x10 + 5 peer), 04 Consensus (5) | ~37 |
| mt7 Chủ đề nóng | luồng tin hub.json (24 bài, 23 sự kiện) | 0 |
| mt15 Chu kỳ ngành | s1 vị trí, s2 động lực, s3 5 chỉ báo (+1 thẻ lỗi), s4 kiểm định, s5 backtest | 19 |

## 2. Chuỗi driver
Vốn NSNN/tín dụng -> tạm ứng/backlog -> khối lượng thi công -> vật liệu, lãi vay -> biên gộp -> LNST và CFO -> P/B -> cổ phiếu.
Khoảng trống: giải ngân % kế hoạch (chỉ vài điểm), giá nhựa đường/thép nội địa dài hạn, hợp đồng mới công bố, doanh thu BOT chuỗi dài.

## 3. Truy xuất 6 chỉ báo chu kỳ về Bức tranh ngành

| Chỉ báo | Chart gốc | Khớp? |
|---|---|---|
| pub_inv | `chPubInv` xd-40, `chPubYtd` xd-41 (mt2/Hạ tầng) | Khớp số (T11/26 129.254,557; 0/96 lệch). Chart bug Dec=0 |
| credit_construction | `chCredit` xd-30 (mt2/Toàn thị trường) | Khớp số; chart 21/93 tháng; điểm 09/2026 -10,4% m/m |
| contractor_backlog_adv | `xd-fin-balances` (mt14/Tài chính) | Khớp dữ liệu, lệch phạm vi: mặc định civil 12.725 vs 21.064 (7 mã) |
| cement_output | Không có trên trang; `chCement` ở Vat-lieu-xay-dung | Cùng chuỗi, khác trang |
| gdp_construction | `chGdpCons` xd-31 | LỆCH: cycle real +58-64% (gãy năm gốc) vs chart nominal 19,35% |
| asphalt_shfe | `chBasket` xd-72, đường Nhựa đường | Khớp (5.091/5.204/4.330); chart thêm T12 chưa trọn tháng |

Bằng chứng kiểm định: 43 cặp, 0 supported. pub_inv -> doanh thu r = 0,045 (n=27); backlog -> doanh thu lag 6 r = -0,180 (ngược chiều); xi măng -> LNST r = -0,404. Nhựa đường n=7-8 (insufficient).

## 4. Phát hiện chính (20 mục trong JSON)

P0
- XD-01 GDP xây dựng (giá so sánh) trong Chu kỳ gãy năm gốc: YoY 57,8%/63,7%/58,2% (Q1-Q3/2026) so 8-11% trước; chart Bức tranh đã tự ghi "không vẽ chuỗi giá so sánh" (`construction-dashboard.js:146`). Cùng trang có 3 số: 12,22% (xd-02), 19,35% (xd-31), +60% (cycle).
- XD-02 `chPubInv` vẽ Địa phương = 0 khi thiếu số (`construction-dashboard.js:164`): T12/23, T12/24 chỉ 14,2 và 13,8 nghìn tỷ thay vì 77,3 và 86,4.

P1
- XD-03 Chỉ báo quý đặt ở 'YYYY-MM' làm engine lỗi: nhãn "Q0/2026", YoY quý báo "Chưa đủ dữ liệu", thẻ GDP mặc định hiện lỗi.
- XD-04 Pha "Mở rộng" do pub_inv điều khiển nhưng 0/43 supported; pha dựa tăng trưởng danh nghĩa (nhãn Giảm tốc khi +9%); LNST -74,9%, rổ -40,3% 1 năm (VN-Index -4,3%) không được giải thích.
- XD-05 LNST Q3/26 -74,9% chủ yếu là nền VCG Q3/25 (thu nhập tài chính 3.186 tỷ); bỏ VCG -27,5% có sẵn trong dữ liệu nhưng không lên dải.
- XD-06 "Backlog" thực là tạm ứng người mua; CTD 45,4% tổng; kiểm định ngược chiều; chart mặc định chỉ civil; trang gõ cứng "CTD backlog ~65.000 tỷ".
- XD-07 Phạm vi 17 mã (gồm 7 VLXD) ở Định giá/Consensus/backtest vs 10 mã ở Tài chính và Chu kỳ; 4 giá trị cùng gọi "P/B ngành" (0,889; 0,897; 0,78; 0,74).
- XD-08 Bảng 6T/2026 gõ cứng lệch BCTC: HBC "40, -29%" vs 50,0 (-2,6%); DPG "+11%" vs +18%; C4G "-24%" vs -11,8%; VCG "597" vs 644/572; Q3/2026 đã có.
- XD-09 Thẻ xd-02 (AI 11/10) cũ: "than đắt hơn 40-50%" (thực +24 đến +32%), 62,9% vs 74,37% (05/11).
- XD-10 Câu diễn giải gõ cứng: "9T/2026 ... 910 nghìn tỷ" (thực 11T); "tín dụng nhanh hơn tín dụng chung" (YoY rơi 24,4% -> 8,4%); "cả năm 0,95-1 triệu tỷ" (đã 909,9 ở T11).
- XD-11 Rổ giá: đá/xi măng Wi dạng bậc thang ffill, đá tại mỏ (index 110) mâu thuẫn đá công trình gấp đôi và Bắc Ninh +31-58%; rổ dừng T10 trong khi nhựa đường T11 -17%.
- XD-12 Chart rút ngắn lịch sử: tín dụng 21/93 tháng, GDP 7/31 quý, vốn NSNN 36/96 tháng.
- XD-13 Vintage đã điều chỉnh nhưng known là ngày công bố lần đầu; điểm tín dụng 09/2026 bất thường vào pha.
- XD-14 Xi măng trong Chu kỳ nhưng chart gốc ở trang VLXD; 5/9 cặp sai chiều.
- XD-15 P/B phân vị 0% chỉ trên 49 tháng; mọi trigger Insufficient Evidence; chưa đo survivorship.

P2: XD-16 hai vintage Wi/public song song; XD-17 điểm T12 chưa trọn tháng; XD-18 thẻ đánh giá ngành trống; XD-19 BOT chưa nối với Chu kỳ; XD-20 trục consensus kéo tới 31/12.

Sửa an toàn tự động được (auto_fixable): XD-02 (null/suy ra thay 0), XD-10 (nhãn 11T, bỏ vế tín dụng chung, dự phóng từ tỷ trọng Dec).

## 5. Ứng viên tinh gọn (chỉ chữ/bảng)
xd-02 (3 thẻ + Diễn giải); câu diễn giải ⓘ nhắc lại số chart; bảng xd-04 trùng sơ đồ chuỗi giá trị; bảng nguồn xd-90; tag nguồn hero thuộc VLXD; bảng xd-60 số gõ cứng.

## 6. Scorecard trước: 53/100

| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 9/20 | 5/6 chỉ báo khớp số; GDP gãy, Dec=0, phạm vi 17/10, bảng gõ cứng |
| Logic kinh tế | 11/20 | Chuỗi nhân quả rõ, lag có ghi; pha danh nghĩa, 0/43 supported, câu gõ cứng |
| Insight đầu tư | 12/20 | Tài chính ngành mạnh (dòng tiền, vốn lưu động); thiếu đánh giá ngành và nối giải ngân -> lợi nhuận -> giá |
| Tích hợp Bức tranh x Chu kỳ | 9/20 | 5/6 truy được; GDP lệch; lỗi nhãn Q0 |
| Quant | 6/10 | HAC, Holm, bootstrap, nhạy bỏ CTD; vintage, mẫu nhỏ, survivorship |
| Viz | 3/5 | Có nguồn và ⓘ; lỗi bar 0, điểm tháng chưa trọn |
| Cross-tab | 3/5 | Dữ liệu dùng chung; 3 số GDP, 4 "P/B ngành" |

## 7. Danh sách review (không đề xuất bỏ)
Chart chPubPlan/chPubRace còn trong code nhưng không render; chuỗi pub_inv_moc gãy 2024 (nghi sáp nhập bộ); điểm mục tiêu consensus tại 31/12; tiêu đề valuation-history "từ 2018" vs dữ liệu hiển thị từ 2021; chart BOT và Trúng thầu chưa đối chiếu chéo.
