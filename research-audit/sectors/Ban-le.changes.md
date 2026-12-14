# Ban-le: thay đổi đợt 2 (11/12/2026)

Worktree wt-research-audit. Không commit. Đo trước/sau bằng Playwright 1440x900 (cổng 8939): console/pageerror = 0 cả trước lẫn sau; số chart mỗi tab không đổi (canvas/svg: Tổng quan 4/2, Bức tranh 17/0, Tài chính 45/1, Chu kỳ 14/1, Chủ đề nóng 0/0). Ảnh: research-audit/shots/Ban-le-before-*.png, Ban-le-after-*.png, Ban-le-after-chCredit.png; số đếm: Ban-le-before.json / Ban-le-after.json.

## Finding -> trạng thái

| ID | Trạng thái | Thay đổi |
|---|---|---|
| BL-01 | fixed (phần cycle) | `scripts/cycle_configs/retail.py` thêm RESCALE: intl_tourists từ 2019-06 chia 1000 (lượt -> nghìn lượt, khớp unit). Build lại data/cycle/retail.json|js. Trước -> sau: 2019-06 v 1.185.445 -> 1.185,445; g3 2019-06..2020-05 từ +32.135%..+132.280% về −88%..+33%; validation intl_tourists/gm_chg corr 0,361 p_adj 0,0 hac_se 0 -> corr 0,052 p_adj 1,0 hac_se 0,0002; revenue_yoy corr 0,006 -> −0,078 (direction_ok True -> False); retail_goods/gm_chg p_adj 0,0425 -> 0,045; credit npat p_adj 0,606 -> 0,643. Verdict mọi cặp vẫn weak. Thêm test test_intl_tourists_unit_continuous, sửa test_indicators_match_source. Chưa sửa: data/retail-public-data.json (file dùng chung Bia, Nhua, O-to-xe-may, Sua) -> handoff |
| BL-02 | fixed | retail-dashboard.js: đường tiền gửi chCredit và cột YoY bảng lấy từ window.SECTOR_CYCLE.retail household_deposits_yoy (WiData, cùng cơ sở); thẻ script data/cycle/retail.js chuyển lên trước retail-dashboard.js. Trước -> sau (T8/2026): +46,55% -> +12,97%; T1/2026 +44,43% -> +11,34%. Ghi chú nêu khoảng YoY tự tính bị bỏ (+41%..+47%, tính động). Trục hết bẹt (tiền gửi 9-13%, tín dụng 17-20%). Hàng score dpY +47% -> +13% (T8/26), đổi tên hàng thành "Tiền gửi dân cư" (bảng catalyst không hiển thị ở Ban-le) |
| BL-03 | fixed | index.html bl-60 và bl-t1: Q2 −739 theo BCTC (số ước tính trước đó lỗ 283), Q3 ghi thêm BCTC −257. Đối chiếu company-quarterly: −738,876 / −256,865 |
| BL-04 | fixed | Tết Đinh Mùi 06/02/2027, Thần Tài ~15/02 (cũ 17/02, 26/02) ở insight chRetail và events |
| BL-05 | partial | Ghi P/E TTM chưa phản ánh KH lỗ 2026 PNJ, ngưỡng ẩn 60x, số điểm ẩn (27/435 trên điểm đã chọn), rổ vẽ ở chart-sub. Chưa thêm P/B cạnh P/E trên chart (P/B vẫn ở bảng; thêm series là đổi chart). vbt snapshot pe 10,42: thuộc valuation-backtest chung -> handoff |
| BL-06 | not-fixed (CONFLICT) | Hai vintage NSO retail_goods (90/106 tháng khác) không có căn cứ chọn: giữ nguyên, ghi vào mapping/retail.json limitations và transform_note của source_chart |
| BL-07 | partial | Sửa formula/note cycle (NSO chỉ công bố loại giá cộng dồn). Đính chính audit: proxy hàng hóa 9T/2026 = 12,09% − 4,52% = 7,57% gần NSO 7,8% (con số 9,3% của đợt 1 dùng tổng mức bán lẻ). Chỉ báo vẫn không có chart gốc |
| BL-08 | partial | Rổ ghi ở chart-sub chSectorVal và nhãn KPI P/E. universe_notes top1 trong data/valuation-backtest/input/retail.json chưa sửa (file valuation, ngoài phạm vi) -> handoff |
| BL-09 | partial | Ghi định nghĩa rõ ở chFinRev; bl-60 MWG 6T gắn "(LNST hợp nhất)". PNJ Q4/2025 981,4 vs 1.218,1 là CONFLICT, giữ số chart. Chưa đổi dữ liệu company-quarterly (dùng chung) |
| BL-10 | partial | Thêm note cycle: momentum cầu vĩ mô khác chu kỳ lợi nhuận, và nhãn "giả thuyết" cho vai trò dẫn credit/deposits trong note chỉ báo. Hiển thị npat_yoy_ex_top và đổi nhãn role trong UI cần sửa sector-cycle.js -> handoff |
| BL-11 | partial | Xác nhận bằng trình duyệt: catalyst-board.js không được nạp ở Ban-le nên RETAIL_BRIEF không hiển thị (window.RETAIL_BRIEF vẫn tồn tại). Đã sửa dữ liệu trong brief (Tết, dpY, bỏ "mạnh nhất từ 2022"). Không thêm script để không đổi bố cục; nếu muốn hiển thị cần quyết định của điều phối viên |
| BL-12 | fixed | chGoldGap thêm dòng "đã cũ 52 ngày: SJC 02/12/2026 130,0 so 144,8" (động từ blocks.gold). bl-14/15 trộn kỳ: chưa sửa |
| BL-13 | not-fixed | Chip "Chưa đủ bằng chứng" thuộc valuation-backtest.js (dùng chung) -> handoff |
| BL-14 | not-fixed | Thêm chỉ báo biên gộp/giá vàng vào indicators đổi họ kiểm định Holm và cấu trúc Chu kỳ; cần quyết định. Chuỗi gold_ring_price, fin_core5_gross_margin đã có trong repo |
| BL-15 | not-fixed | Chỉ ghi chú (không xóa code chết) |
| BL-16 | fixed | Trục hết bẹt nhờ BL-02; thêm ghi chú Tết ở chRetail |
| BL-17 | fixed | Tag "rà 11/12/2026" |

## Truy xuất chỉ báo
source_chart và transform_note thêm vào 5/6 chỉ báo (chRetail+chRetailYoY, chCredit x2, chCpi, chTourist); retail_goods_real_yoy bỏ trống (không có chart gốc). Block/id đã xác minh trong DOM: bl-10, bl-16, bl-12, bl-11, bl-33; sub-pane thực tế rf-mt2-all. Builder đã chép vào data/cycle/retail.json|js. Mapping: research-audit/mapping/retail.json (verdict/lag/p_adj sao chép từ validation, không tính lại).

## Logic kinh tế đã hiệu chỉnh
- Tiền gửi dân cư: tách thay đổi phương pháp thống kê khỏi tăng trưởng thật (46% -> 13%), loại kết luận "hộ gửi tiết kiệm nhiều hơn".
- P/E TTM của PNJ không phải tín hiệu rẻ khi kế hoạch lỗ.
- Danh nghĩa khác thực: headline brief không còn gọi "mạnh nhất từ 2022"; real_yoy ghi là xấp xỉ.
- Động lượng cầu vĩ mô khác chu kỳ lợi nhuận doanh nghiệp (note cycle).

## Kiểm thử
node --check retail-dashboard.js ok; pytest tests/test_cycle_retail.py test_retail_policy.py test_page_structure.py test_bizmap.py: 19 passed; Playwright: 0 lỗi console/pageerror trước và sau, chart đếm bằng nhau, chCredit render (ảnh). Builder `sector_cycle_build.py retail` đã chạy ghi thật; `--check` trước đó OK.

## Handoff
- data/retail-public-data.json|js (dùng chung): tourists gãy thang 2019-05/06 (triệu -> nghìn); household_deposits lệch cơ sở với retail-wi-data (7,19 vs 9,32 triệu tỷ T1/2025).
- Ban-le/app/sector-cycle.js (shared): hiển thị npat_yoy_ex_top; đổi nhãn role leading -> giả thuyết.
- Ban-le/app/valuation-backtest.js + data/valuation-backtest/input/retail.json: chip "Chưa đủ bằng chứng" lan sang chSectorVal; sửa universe_notes top1 = MSN (không phải MWG).
- data/company-quarterly.json: PNJ Q4/2025 981,4 vs retail-financials 1.218,1 (CONFLICT).
- Điều phối viên: chạy lại sector_cycle_research.py cho retail; prepare_release.py cập nhật ?v= (retail.js đã đổi vị trí thẻ script, hash chưa cập nhật); quyết định BL-11, BL-14.

## Giới hạn
Không QA thị giác toàn trang ngoài ảnh before/after và chCredit; Tết 2027 dựa lịch âm; mapping backtest lấy p_adj thấp nhất trong 3 target.

## scorecard_after (bằng chứng)
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Dữ liệu | 10/20 | 14/20 | sửa BL-01/02/03/04; còn vintage NSO, PNJ Q4/2025, public tourists, hai cơ sở deposits |
| Logic kinh tế | 13/20 | 15/20 | P/E TTM, danh nghĩa vs thực, momentum ≠ chu kỳ lợi nhuận; chưa có ASP/SSSG |
| Insight đầu tư | 12/20 | 12/20 | không đổi |
| Tích hợp Bức tranh×Chu kỳ | 8/20 | 12/20 | 5/6 chỉ báo có source_chart, 2 khớp thêm (deposits, tourists); còn 3 driver trống |
| Quant | 5/10 | 6/10 | hết ngoại lai thang đo, hac_se > 0; vẫn 0/18 supported, n=27 |
| Viz | 4/5 | 4/5 | trục chCredit hết bẹt, không thêm chart |
| Chéo tab | 3/5 | 3/5 | rổ ghi rõ hơn nhưng vẫn 4 rổ |
| Tổng | 55 | 66 | |

## Vòng 3
- Sửa đơn vị `tourists` (data/retail-public-data.json|js, dùng chung Bia/Nhua/O-to-xe-may/Sua): 16 điểm 2018-01..2019-05 ở đơn vị triệu (1,43) nhân 1000 thành nghìn lượt (1.430,2), khớp đơn vị khai báo và các tháng sau. Chỉ đổi thang đơn vị, không thêm/bớt điểm. Bia đã có vá runtime cùng điều kiện (value<10) nên không bị nhân đôi. Lưu ý: nếu job refresh dựng lại file từ nguồn NSO cũ, lỗi thang có thể quay lại (builder không nằm trong phạm vi).
- skip: household_deposits lệch cơ sở với retail-wi-data (7,19 vs 9,32): CONFLICT nguồn. BL-05 P/B, BL-06, BL-09 PNJ Q4/2025: CONFLICT/cần quyết. BL-07/10/13/14 và universe_notes: file chung hoặc cần điều phối. BL-15: không dọn code chết khi chưa hỏi người dùng.
- Kiểm thử: Playwright cổng 9145, chart 84 -> 84, lỗi console 0 -> 0; pytest test_cycle_retail, test_retail_policy đạt.
