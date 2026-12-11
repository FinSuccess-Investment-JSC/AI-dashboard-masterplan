# Tom: thay đổi đợt 2 (2026-12-11)

Phạm vi sửa: `Tom/index.html`, `Tom/app/seafood-dashboard.js`, `seafood-frame.js`, `seafood-finance.js`. Không sửa data, builder, file dùng chung, `seafood.py`. Không chạy builder chu kỳ (không đổi config/series). Không commit.

## Finding -> trạng thái
| ID | Trạng thái | Ghi chú |
|---|---|---|
| T01 pha Tôm theo ngành | not-fixed | cần `sector-cycle.js`/`seafood.py` (dùng chung); handoff |
| T02 khô đậu IMF 2026-09/10 | partial | trang Tôm: cờ động ở "Đọc nhanh" và ts-02 khi hai tháng cuối bằng nhau sau cú nhảy >20%. Dữ liệu IMF/CBOT mâu thuẫn, không có căn cứ chọn: CONFLICT, không sửa series (dùng chung, cần FRED mới) |
| T03 ts-06 thiếu MPC | fixed | thêm đường "Tôm đủ 3 mã" (SEAFOOD_FIN, 3 mã), giữ đường "Tôm" (FMC, CMX), FMC, CMX; ghi chú MPC 57% doanh thu. Q3/2026: 13,3% (3 mã) vs 16,3% (FMC+CMX); Q3/2025 15,6% vs 15,4% (khớp `fin.gm` cả nhóm: 13,25% / 15,63%) |
| T04 FMC Q1-Q2 hai bản số | CONFLICT | doanh thu Q1 1.391,5 vs 1.398,5; lãi gộp Q1 93,7 vs 100,7 (tổng 6T khớp). Không có căn cứ chọn; ghi chú trong ts-06, không sửa data |
| T05 ts-60 lệch | fixed (nhãn) | LNST nêu phạm vi: FMC hợp nhất 253 / cổ đông mẹ 210; MPC "415 (theo báo)" thêm BCTC 422,9 hợp nhất / 407,9 cổ đông mẹ; MPC kế hoạch "974 (báo)" cạnh Wi 1.104,5 (CONFLICT, giữ cả hai); CMX kế hoạch `—` -> "LNST 140 (Wi co_plans)" |
| T06 LNST hợp nhất vs mẹ | fixed | nhãn "LNST hợp nhất" ở tab Tài chính (tile TTM, bộ chọn chỉ tiêu, mùa vụ) + dòng đối chiếu với tab Chu kỳ (cổ đông mẹ) trong chú thích ts-fin-pnl |
| T07 Đồng Tháp đứng yên | fixed | ghi chú động trên ts-20 (13 quan sát liên tiếp 107,5 từ 18/12/2025); bỏ so sánh chéo hai vùng trong SEAFOOD_BRIEF |
| T08 nhãn kỳ lỗi thời | fixed | chMkt kỳ động (T10/26 theo nước, T11/26 tổng); bỏ "VHC +56%"; ts-12 "10T"; note ts-12 viết lại; dòng "Tháng 10 ước" -> "VASEP ước" + ghi số Hải quan tháng 10 cạnh (1.263,6 tr USD, +7,7%). Bonus: ngày "Kiểm" trong nguồn hiển thị "2-/-1/2026" do sai định dạng, đã sửa |
| T09-T11 truy xuất | partial | mapping `research-audit/mapping/seafood.Tom.json` (định nghĩa us_shrimp 0306+1605, cờ digitized/preliminary, CBOT vs IMF, bột cá không chart). Không thêm đường HTS 1605/bột cá vào chart (cần sửa `shrimp-market.js`/data dùng chung: handoff) |
| T12 quant 3 mã | not-fixed | thẻ chỉ báo thuộc `sector-cycle.js`; handoff |
| T13 mode cycle vs RESEARCH | not-fixed | `seafood.py`; handoff |
| T14 đánh giá ngành rỗng | not-fixed | `data/sector-assessment/shrimp.json` do analyst nhập qua sheet (`import_assessment_sheet.py` ghi đè); điểm/luận điểm không tự đặt. `catalyst-board.js` không nạp (file dùng chung) |
| T15 phạm vi P/E rổ 7 mã | fixed | chart-sub ts-03 nêu "rổ 7 mã"; thêm ghi chú động: nhóm Tôm 31% vốn hóa, P/E nhóm Tôm 6,1 lần (3/3 mã) từ SECTOR_CONSENSUS |
| T16 hai số 10T | fixed (nhãn) | ts-02: "VASEP" kèm ghi số Hải quan ở ô KPI tính từ chuỗi tháng |
| T17 kết luận chung | fixed | ts-05 biến 2 và chShrimp insight chuyển sang "số có kỳ -> hàm ý", lấy động từ data |
| T18 cột Khác | fixed | ghi chú: tổng toàn ngành trừ bốn nước, hai chuỗi khác nguồn, xấp xỉ |
| T19 Chu kỳ lộ view Cá tra | not-fixed | `sector-cycle.js` dùng chung; handoff |

## Giá trị trước -> sau (đối chiếu data)
- ts-06 Q3/2026: FMC+CMX 16,26% (580,8/3.571,9; company-quarterly) vs đường mới 3 mã 13,25% ((422,9+157,9+521,2)/(2.533,6+1.038,3+4.742,4) = 1.102,0/8.314,3; seafood-financials). Q2/2026: 13,4% vs 17,5%.
- ts-60: số trong `seafood-financials.json`: FMC 6T npat 202,1+50,8 = 252,9 (mẹ 210,3); MPC 214,6+208,2 = 422,8 (mẹ 407,9).
- P/E nhóm Tôm: vốn hóa 7.791 ÷ Σ(vốn hóa/P/E) từ `consensus-seafood.js`.
- Cà Mau T11/26 115 so đáy T6/26 95: +21%; YoY -12,9%. Đơn giá tôm VN tại Mỹ T9/26 12,266 vs 12,515 (-2,0%).

## Logic kinh tế hiệu chỉnh
- Phân biệt: kim ngạch ngành tăng (+11%) khác kim ngạch tôm (tháng 10 -6,1%); P/E rổ 7 mã khác P/E nhóm Tôm; LNST hợp nhất khác cổ đông mẹ; biên 2 mã khác biên 3 mã (ngược chiều Q3).
- Bỏ khẳng định "giá nguyên liệu giảm = biên mở rộng": câu hàm ý chọn theo dấu so với đơn giá bán tại Mỹ, kèm cảnh báo hai kỳ lệch.

## Kiểm thử
- `node --check` 3 file JS: đạt. `pytest tests/test_cycle_seafood.py tests/test_shrimp_policy.py`: 12 passed (không đổi config, không chạy builder).
- Playwright 1440x900, cổng 8932: lỗi console/pageerror trước = 0, sau = 0.
- Số chart (canvas/svg/card/table) trước = sau cả 5 tab (4/27/44+1svg/17+1svg/0 canvas; 9/31/51/20/3 card). Ảnh: `research-audit/shots/Tom-before-*.png`, `Tom-after-*.png` (tab Tổng quan/Bức tranh ngành và Chu kỳ; công cụ `research-audit/tools/tom_measure.py`).
- Lưu ý EOL: kho là LF; đã giữ LF cho các file sửa.

## Handoff
- `scripts/cycle_configs/seafood.py`: gộp `research-audit/mapping/seafood.Tom.json` (source_chart có `page:"Tom"`, transform_note); T01 cờ divergence tôm vs ngành, T13 chú thích "chu kỳ cầu XK", T10 data_status.
- `Tom/app/sector-cycle.js` (dùng chung): T19 ẩn nút Cá tra trên Tôm (`SECTOR_CYCLE_VIEW='shrimp'` đã đặt, nhưng nút vẫn hiện); T12 cờ mẫu 3 mã.
- `data/raw/cycle/seafood/series/soymeal_usd.json`, `data/seafood-public-data.json`: kiểm FRED 2026-09/10 (cần dữ liệu mới).
- `data/company-quarterly.json` vs `data/seafood-financials.json`: chốt nguồn FMC Q1-Q2/2026.
- `data/sector-assessment/shrimp.json`: analyst điền; `catalyst-board.js` chưa nạp.
- `Tom/app/sector-cycle.js`/`.css` và `cycle-link.js` đã có thay đổi chưa commit từ điều phối viên (không phải của tôi); file `sector-cycle.js` đang CRLF.
- Chưa mở rộng chart ts-70 (HTS 1605) / ts-74 (bột cá) / ts-20 (nối Cà Mau 2022-23): cần sửa `shrimp-market.js` + `build_shrimp_market.py` (thuộc Tom nhưng cần dữ liệu NOAA/IMF có sẵn, để đợt sau).

## Limitation
- Không đối chiếu BCTC gốc; số "theo báo" và Wi co_plans giữ cả hai khi lệch.
- Ghi chú FMC "hai bản số" là chữ cố định, cần gỡ khi hai nguồn được thống nhất.
- Chưa xác minh đơn vị CBOT bã đậu nành (USD/tấn vs short ton).

## scorecard_after
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 11 | 13 | T05/T06/T07/T08/T16/T18 sửa nhãn và kỳ; T02/T04 còn CONFLICT |
| Logic kinh tế | 11 | 13 | T03 đường 3 mã đảo chiều biên Q3; T17 hàm ý theo dấu; T01/T13 chưa |
| Insight đầu tư | 9 | 10 | ts-05 biến 2 số động; T14 chưa (đánh giá ngành rỗng) |
| Tích hợp Bức tranh x Chu kỳ | 9 | 9 | mapping đã viết nhưng chưa vào config |
| Quant | 6 | 6 | không đổi |
| Viz | 4 | 4 | không đổi |
| Cross-tab | 3 | 3 | T19 chưa |
| Tổng | 53 | 58 | |

## Vòng 3
| Mục | Trạng thái | Lý do |
|---|---|---|
| T09-T11 thêm HTS 1605, bột cá, nối Cà Mau 2022-23 | skip: cần dữ liệu mới | chưa có chuỗi trong repo; không mock |
| T02, T04 | skip | CONFLICT IMF/CBOT, FMC Q1-Q2 |
| T14 | skip | analyst nhập qua sheet |
| T01, T12, T13, T19 | skip | sector-cycle.js/seafood.py (chung) |
Không có thay đổi file của Tom/. news.json chung (feed_cost) chỉ hiện ở Cá tra (lines: pang), Tôm không bị ảnh hưởng. Kiểm thử: pytest 12 passed; không chạy Playwright (cổng 9125 bị từ chối quyền).
