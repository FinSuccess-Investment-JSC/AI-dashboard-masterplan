# Duoc: thay đổi đợt 2 (11/12/2026)

Worktree wt-research-audit, chưa commit. Tiếp nối agent trước bị ngắt: giữ phần đã đúng (index.html, scripts/cycle_configs/pharma.py, mapping/pharma.json), hoàn thiện phần dở (index.html tham chiếu data-fin-kq và data-fin-summary nhưng chưa có mã điền; đã thêm).

## Đo trước/sau (Playwright, 1440x900, cổng 18945 vì 8945 đang bị một server khác chiếm, phục vụ sai thư mục)
- Lỗi console/pageerror: trước 0, sau 0.
- Chart (canvas/svg) và thẻ mỗi tab, trước = sau: Tổng quan 6/1 (11 thẻ); Bức tranh 47/0 (43); Tài chính 43/1 (49); Chu kỳ 14/1 (15); Chủ đề nóng 0/0 (3).
- Ảnh: shots/Duoc-before-{overview,cycle}.png, Duoc-after-{overview,cycle}.png. Chỉ chụp và kiểm văn bản DOM, không so pixel.
- Kiểm: node --check pharma-dashboard.js, pharma-production.js OK; pytest tests/test_cycle_pharma.py + test_pharma_{care,policy,production,social}.py 31 passed; node --test tests/pharma-production.test.cjs pass; `python scripts/sector_cycle_build.py pharma` chạy lại: "unchanged". Các test khác lỗi thu thập do thiếu `fcntl` trên Windows (không liên quan).

## Bảng finding
| Id | Trạng thái | Chi tiết |
|---|---|---|
| PH-01 bảng Key players lệch BCTC | fixed (nhưng block không hiển thị) | TRA Q2 58 (+38%) -> 52,1 (-24,7%); 6T 119 (+8%) -> 113,7 (+2,5%); DVN 263 (+22%) -> 282,6 (+31,5%); DMC "—" -> 109,4 (+39%); DBD "~80" -> 80,3 (-0,9%). Ô điền động từ PHARMA_FIN. Block duoc-60 bị research-layout.js (file chung) gỡ khỏi DOM lúc chạy nên người dùng không thấy bảng này; số vẫn đúng nếu bật lại. |
| PH-02 "phục hồi" dựa 6T | fixed | Thành "phân hóa" + câu động: Q3/2026 479,6 tỷ (-6,9%), 4/6 mã tăng, DHG -53%, bỏ DHG +24,8% (khớp audit). Kiểm trên DOM thật. |
| PH-03 "Nhà máy chạy" good do nền | fixed (nhãn) | Không chấm good khi có tháng nền < -10%; nay 'watch', evidence ghi T10/25 -19,2%. Chart IIP không đổi. KPI hero IIP TB3 +20,8% giữ (số thật). |
| PH-04 IIP 2026-10 hai giá trị | partial (CONFLICT giữ nguyên) | Chú thích động dưới chart duoc-p-iip nêu hai bản (43,3 vs 49,6). Không có căn cứ chọn; cần đối chiếu biểu NSO. |
| PH-05 "Định giá thấp" | fixed (nhãn) | Đổi thành "Định giá ngành dược (chưa kết luận rẻ/đắt)", ghi backtest chưa đủ. P/E 10,4x vẫn hiển thị, không đổi định nghĩa rổ (cần sửa file chung). |
| PH-06 BHYT 3 giá trị | partial | Văn bản trang (duoc-02, duoc-05) thống nhất 166,4 nghìn tỷ / 195,1 triệu (đối chiếu pharma-social.js). data/pharma-care.js (sub-tab Dịch vụ y tế, dữ liệu riêng) vẫn có 161.628 tỷ / 195,5 triệu làm "estimate" kèm ghi chú không khớp: giữ nguyên, CONFLICT cần chọn nguồn. |
| PH-07 nhập API hai chart lệch 27/94 tháng | not fixed | Cần đối chiếu vintage Hải quan; transform_note trong config đã ghi. Handoff. |
| PH-08 Chu kỳ không liên kết chart gốc | fixed (phía config) | 6/6 chỉ báo có source_chart + transform_note trong scripts/cycle_configs/pharma.py; data/cycle/pharma.json có trường này; UI hiện 5/6 liên kết (xem handoff 1). mapping/pharma.json đủ 6 chỉ báo, verdict/lag/p_adj sao chép từ validation. |
| PH-09 nhãn leading nhập API | fixed (chữ) | note và d_volume nêu "giả thuyết chưa kiểm định ủng hộ (0/17 supported; corr lag 1-3 quanh -0,05 đến -0,07)". Nhãn role vẫn 'leading' trong config (builder/UI dùng): để điều phối viên quyết. |
| PH-10 tổng bị DHG chi phối | partial | Câu duoc-02 nêu DHG chi phối và số bỏ DHG. Hiển thị ex-top cạnh pha ở tab Chu kỳ cần sửa file chung: handoff. |
| PH-11 BHYT visits n nhỏ | fixed (chữ) | note ghi "chỉ để tham khảo", n=4-5 insufficient, điểm 2026-11 khác cơ quan. |
| PH-12 CPI y tế nhảy 2025-01 | fixed | Adapter ind_cpi_health_yoy gắn cờ (flag) tại 2025-01, giá trị giữ nguyên; note giải thích do biểu giá dịch vụ/đổi kỳ gốc. |
| PH-13 npat gộp NCI, nhóm mặc định gồm FRT | not fixed | Nằm trong industry-fin.js/financial-comparison (chung). Handoff. |
| PH-14 "API ~80-90%" | fixed | Bỏ "~80-90%" ở hero và config (d_cost, d_margin, docstring); ghi "tỷ lệ API trong giá vốn chưa có số trong repo". Biên gộp thực 33,1% (Q3/2026) ở chart duoc-p-gross. |
| PH-15 P/B x10 trên trục P/E | not fixed | Chart dùng chung (peer-valuation/valuation-history). |
| PH-16 heatmap bão hòa 40% | partial | Ghi trong transform_note của cpi_health_yoy; tooltip cờ nền cần file chung. |
| PH-17 lịch thầu "hằng tuần" | fixed | Thành "Theo đợt" và chỉ về ngày dữ liệu cuối. |
| PH-18 giới hạn mẫu rổ giá, thẻ đánh giá rỗng | not fixed | Thẻ sector-assessment (chung). |
| PH-19 hardcode Long Châu, chart lặp | not fixed | Review list, không đụng. |
| Mới: lỗi chỉ số mảng ở bảng PHARMA_BRIEF | fixed | GDP y tế ghi đè nhầm hàng định giá (P/E hiện "+9%", "Cầu y tế" hiện "—%"); nay P/E 10,4x, GDP y tế +9% đúng hàng. |

## Thay đổi cụ thể
- Duoc/index.html: hero, duoc-02, duoc-05, lịch, duoc-60 (xem content/Duoc.md).
- Duoc/app/pharma-dashboard.js: khối mới cuối file điền data-fin-kq/data-fin-summary từ PHARMA_FIN; nền IIP trong bảng điểm; đổi nhãn định giá; headline; sự kiện BCTC; sửa chỉ số hàng GDP.
- Duoc/app/pharma-production.js: chú thích vintage dưới duoc-p-iip.
- scripts/cycle_configs/pharma.py: source_chart + transform_note 6 chỉ báo; adapter cờ CPI 2025-01; ghi chú giả thuyết; sửa drivers. Chạy lại builder: data/cycle/pharma.json|js khớp.
- research-audit/mapping/pharma.json (đã có, kiểm: 6 chỉ báo đều có trong data/cycle/pharma.json; block id động dánh dynamic:true).
- Không sửa file dùng chung. Duoc/app/sector-cycle.*, cycle-link.js, valuation-backtest.js khác HEAD là do agent cyclelink/điều phối viên.

## Logic kinh tế đã hiệu chỉnh
- Fundamentals ≠ giá ≠ định giá: "lợi nhuận phục hồi" (từ 6T) đổi thành phân hóa theo Q3; P/E 10,4x không còn gắn nhãn "thấp".
- yoy IIP cao do nền thấp không được tính là nhà máy "chạy tốt".
- Giá API/biên: nêu rõ là giả thuyết, không có chuỗi đơn giá.

## Handoff cho điều phối viên
1. Liên kết duoc-p-origin-host (tỷ trọng Trung Quốc trong nhập API) bị ẩn vì chart dựng lười (lazy) khi mở sub-tab Sản xuất dược; cycle-link nên phân giải lười hoặc thử lại sau khi sub-tab dựng. Với nhập API, link đang trỏ pm-duoc-m-142 (lệch 27/94 tháng) thay vì duoc-p-api (khớp 106/106): xem thứ tự ưu tiên khi nhiều source_chart.
2. research-layout.js gỡ block duoc-60 (Key players) khỏi DOM: xác nhận có chủ ý.
3. Chạy lại sector_cycle_research.py cho pharma; thêm hiển thị ex-top và cờ nền (PH-10, PH-16).
4. data/pharma-care.js vs pharma-social.js BHYT 2025 (CONFLICT, PH-06); IIP 2026-10 NSO (PH-04); nhập API Hải quan vintage (PH-07).
5. Cổng 8945 đang bị một tiến trình python http.server khác (PID 26208, không phải của agent này) chiếm.

## Limitation
- QA trực quan chỉ qua ảnh và văn bản DOM, không so pixel. Các chart hover/tooltip không kiểm.
- Bảng Key players không hiển thị trên trang nên sửa số ở đó không nhìn thấy được.

## scorecard_after (không nâng quá bằng chứng)
- Nhất quán dữ liệu 8 -> 11/20: văn bản BHYT/LNST/TRA/DVN khớp nguồn; IIP, nhập API, pharma-care còn CONFLICT.
- Logic kinh tế 12 -> 15/20: bỏ "phục hồi", "định giá thấp", "API ~80-90%", hiệu ứng nền, lỗi chỉ số hàng.
- Insight đầu tư 11 -> 12/20: câu có số động Q3 và ex-DHG; chưa thêm chuỗi dữ liệu mới.
- Tích hợp Bức tranh x Chu kỳ 7 -> 14/20: source_chart 6/6 trong config, mapping đủ; UI hiện 5/6 liên kết, 1 ẩn do chart lazy.
- Quant 5 -> 5/10: không đổi (kiểm định giữ nguyên, chỉ sửa chữ giải thích).
- Viz 3 -> 3/5; Cross-tab 2 -> 3/5 (link Chu kỳ -> chart gốc).
- Tổng: 48 -> ~63.

## Vòng 3
- skip hết: PH-19 chStores gõ cứng trong index.html chạy trước script defer nạp pharma-care.js và data/pharma-care.js không có chuỗi trung tâm tiêm chủng, nên đổi sang đọc dữ liệu sẽ làm mất series (chưa làm). PH-04/06/07 CONFLICT hoặc cần đối chiếu Hải quan; PH-10/13/15/16/18 file chung.
- Kiểm thử: Playwright cổng 9149, chart 113 -> 113, lỗi 0 -> 0; pytest test_pharma_care, test_cycle_pharma đạt. Không đổi file.
