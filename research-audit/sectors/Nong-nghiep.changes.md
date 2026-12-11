# Nông nghiệp: thay đổi đợt 2 (11/12/2026)

Phạm vi sửa: `Nong-nghiep/app/agri.js`, `agri-finance.js`, `agri-listed.js`, `agri-listed-data.js`, `scripts/cycle_configs/agri.py` (+ `data/cycle/agri.json|js` qua builder), `data/raw/cycle/agri/{extract_series.py,series/ffpi_cereals.json,series/noaa_oni.json}`, `research-audit/mapping/agri.json`, `research-audit/content/Nong-nghiep.md`. Không commit, không chạy `prepare_release.py` (cần cập nhật `?v=` của `agri*.js` trong `Nong-nghiep/index.html`).

## Bảng finding
| ID | Trạng thái | Thay đổi / lý do |
|---|---|---|
| F01 P0 | not-fixed (handoff) | Headline P/E + percentile nằm trong `peer-valuation.js`/`valuation-history-chart.js` (file dùng chung). Cần hiển thị danh sách mã + trọng số rổ cạnh P/E và biến thể ex-GVR. |
| F02 P0 | partial | `agri-finance.js`: thêm dòng phạm vi dưới bộ lọc ("N mã trong K nhóm đang chọn; có nhóm Mía đường, Cao su thì GVR/SBT/QNS chi phối; tab Chu kỳ dùng rổ riêng nên tổng không so trực tiếp"). Mặc định bộ lọc giữ nguyên (đổi `default` là đổi hành vi bộ lọc, cần quyết định). Số 17.097 vs 3.879 tỷ không đổi. |
| F03 P1 | not-fixed (handoff) | Nhãn pha quý và npat_yoy_ex_top nằm ở `sector_cycle_build.py` + `sector-cycle.js` (dùng chung). |
| F04 P1 | not-fixed | Không xác minh được quy ước nhãn ONI offline; không đổi `known` (sẽ là chọn tùy ý). Đã ghi hạn chế vào `note` của `noaa_oni.json`, `extract_series.py` và thẻ nn-56. CONFLICT chờ kiểm tra NOAA. |
| F05 P1 | fixed phía Bức tranh; link chờ builder/UI | Thêm 3 chart mới: nn-48 (tổng 6 nhóm), nn-55 (FFPI ngũ cốc), nn-56 (ONI). Cả 7 chỉ báo nay có `source_chart` + `transform_note` trong `agri.py` (xác minh id host trong trình duyệt). Builder chưa chép 2 trường nên `data/cycle/agri.json` chưa có; điều phối viên build lại. |
| F06 P1 | partial | `agri.py`: `note` của `exp_agri_core_usd` ghi gạo ↔ TAR/VSF/LTG, rau quả ↔ HAG/HNG/PAN, cà phê/điều/tiêu/chè không có doanh nghiệp thuần trong rổ. Không tách chỉ báo theo nhóm (đổi phương pháp sau khi thấy kết quả). Nhãn `coincident` giữ nguyên. |
| F07 P1 | not-fixed (handoff) | Nhãn "giả thuyết chưa xác nhận" hiển thị trong `sector-cycle.js` (dùng chung). Không đổi dấu kỳ vọng. |
| F08 P1 | partial | Thẻ nn-41 (ⓘ) thêm đối chiếu Hải quan T1-T10: trị giá −5,2%, lượng +17,9%, đơn giá 4.546 USD/tấn, cạnh số MAE (−5,0%, +18,7%). CONFLICT hai nguồn, giữ cả hai. Chưa thêm chú thích tại KPI gạo/điều. |
| F09 P1 | partial | Cầu nối nn-41 vẫn dựng từ số làm tròn (P1 = 4.431); ghi rõ trong ⓘ so với đơn giá Hải quan 4.546. Không dựng lại cầu nối từ Hải quan (đổi nguồn của chart). |
| F10 P1 | fixed | nn-33 (ⓘ): `413,9 ... tháng 10/2026` → `437,1 USD/tấn T11/2026 (WB); FAO T11/2026: 457,8`, đọc từ series. |
| F11 P1 | partial | HYP: cột "Kỳ xác nhận" thành "... tháng kế tiếp"; nn-45 (ⓘ) chỉ tới chuỗi mới nhất. Catalyst Robusta T11 và `data/sector-assessment/agri.json`: cần analyst (handoff). nn-54 giữ (có nn-55 chuỗi tháng cạnh bên). |
| F12 P1 | fixed | nn-80: `P/E (trailing)`; `N/M` khi LNST mẹ TTM ≤ 0 (SSC 353,6x → N/M; TAR, HNG trước hiển thị `–` nay N/M kèm lý do); `*` + tooltip khi P/E > 100x (VSF 466,7x, BAF 136,5x). Forward P/E chưa có dữ liệu. |
| F13 P1 | partial | Cờ `*` + tooltip khi một quý TTM > 2 lần trung vị 4 quý (gắn cờ: NSC, LSS, SLS, DPR, PAN; HAG 5,4x không gắn vì trung vị 4 quý cao). Không tách được một lần (thiếu thuyết minh). |
| F14 P1 | not-fixed (handoff) | Cần analyst. |
| F15 P1 | not-fixed (handoff) | `valuation-history-chart.js`/`valuation-backtest.js` dùng chung. |
| F16 P1 | not-fixed (handoff) | Ghi "sơ bộ" cạnh g3 tháng cuối nằm trong `sector-cycle.js`. |
| F17 P2 | partial | nn-51: `(DB)` → `(dự báo)`, sub ghi rõ cột/đường cùng trục. Không tách trục phụ (cần đổi `chart-types.js` dùng chung). |
| F18 P2 | fixed | nn-31: bỏ chuỗi null `So cùng kỳ (%)` (mã chết, chart một chuỗi không đổi). |
| F19 P2 | fixed | Tiêu đề `25 doanh nghiệp` → số mã thực (21); chú thích `agri-listed-data.js`; `asof` listed lấy ngày P/E mới nhất của mọi mã (trước: chỉ SBT); `CORE_DEFAULT` thêm VSF, PAN (không bỏ mã nào). |
| F20 P2 | fixed | Dòng phạm vi dưới 6 ô KPI cả hai công tắc (thủy sản 10,44 tỷ USD nằm trong XK NLTS, đọc từ obs). |
| F21 P2 | fixed | `ffpi_cereals.json` role `coincident` → `leading` (khớp `agri.py`); ghi chú ONI nay đúng ngành; `extract_series.py` cập nhật tương ứng. |
| F22 P2 | not-fixed | Chưa có số tỉnh trong repo; không nạp mock. |

## Thay đổi cụ thể và logic kinh tế đã hiệu chỉnh
- Số cứng thành động: nn-33 (413,9 → 437,1 WB T11/2026), tiêu đề/ⓘ cà phê (+18,7%/−5% đọc từ obs). Hai nguồn (MAE làm tròn, Hải quan cộng tháng) đặt cạnh nhau, không chọn.
- Phân biệt "P/E thấp" ≠ "rẻ": N/M khi lãi âm; cờ khi lãi TTM do một quý chi phối hoặc P/E > 100x.
- Chỉ báo chu kỳ có chart gốc: nn-48 tổng 6 nhóm (tính tổng 6 `hq_x_*` chỉ tháng đủ cả 6, khớp cách `extract_series.py` lấy giao; cùng số Nov-2026 2.305,0454), nn-55 và nn-56 đọc `window.SECTOR_CYCLE.agri.indicators` (dữ liệu đã có trong repo, không nguồn mới).
- `mapping/agri.json`: 7 chỉ báo, verdict/lag/p_adj sao chép từ `validation.items` (1/19 supported: exp_rice_usd → revenue_yoy, p_adj 0,016).
- `data/cycle/agri.json|js` chỉ đổi `note` của `exp_agri_core_usd` (builder chạy lại; không đổi số).

## Kiểm thử
- `node --check` agri.js, agri-finance.js, agri-listed.js, agri-listed-data.js: OK.
- `pytest tests/test_agri.py tests/test_agri_policy.py tests/test_cycle_agri.py`: 32 passed.
- `sector_cycle_build.py agri` chạy lại: chỉ khác 1 dòng `note`.
- Playwright 1440x900, cổng 8929: console/pageerror trước = 0, sau = 0. Đếm canvas mỗi tab trước → sau: mt1 1 → 1, mt14 57 → 57 (listed 60 → 60), mt15 14 → 14, mt7 0 → 0, mt2 30 → 33 (sub trade 8 → 9, balance 4 → 6, còn lại bằng nhau); svg mt2 79 → 88. Ảnh trong `research-audit/shots/Nong-nghiep-{before,after}-*.png`, `Nong-nghiep-after-nn48.png`, `Nong-nghiep-after-nn55-56.png`. Đo trước chỉ có tab mặc định ở mt2; số liệu mt2 theo sub từ bản HEAD chạy qua route (`before2`).

## Handoff
- Điều phối viên: build lại sau khi builder chép `source_chart`/`transform_note`; chạy `prepare_release.py` (cập nhật `?v=` của agri*.js); chạy `sector_cycle_research.py` cuối đợt.
- `sector-cycle.js` (F03, F07, F16): ẩn nhãn pha quý no_phase, nhãn giả thuyết chưa xác nhận, ghi sơ bộ cạnh g3.
- `peer-valuation.js`, `valuation-history-chart.js`, `valuation-backtest.js` (F01, F15): rổ + trọng số cạnh P/E, ex-GVR, nhãn "chưa đủ bằng chứng" cạnh percentile.
- Analyst (F11, F14): `data/sector-assessment/agri.json` catalyst Robusta T11 (-30% yoy), Đánh giá ngành.
- CONFLICT: ONI known (F04); giá gạo WB vs FAO (khác nguồn, khác số cùng tháng); MAE vs Hải quan 10T/2026.
- Dữ liệu dùng chung nhiều ngành, không sửa: `wb_rice_vn5`, `wb_urea` (Phân bón), `noaa_oni` (Phân bón).

## Limitation
- `?v=` trong `index.html` chưa đổi nên cache trình duyệt có thể giữ agri.js cũ tới khi release.
- Chip "Xem chart gốc" chưa hiện vì UI chung chưa xong.
- Không kiểm tra Chrome thật ngoài Chromium Playwright; không kiểm dark theme.

## scorecard_after (điểm trước 50/100)
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Dữ liệu (20) | 11 | 12 | số cứng WB/MAE thành động (F10, cà phê), N/M và cờ P/E, đối chiếu Hải quan nn-41; chưa đổi nguồn cầu nối |
| Logic kinh tế (20) | 12 | 13 | F06 ghi ánh xạ chỉ báo-mã; F12/F13 tách "P/E thấp" khỏi "rẻ"; F03/F07 chưa sửa |
| Insight (20) | 9 | 9 | Đánh giá ngành vẫn placeholder (F14) |
| Tích hợp Bức tranh x Chu kỳ (20) | 6 | 8 | 7/7 chỉ báo có chart gốc thật + `mapping/agri.json`; liên kết hai chiều chưa chạy |
| Quant (10) | 6 | 6 | F04/F15/F16 chưa sửa |
| Viz (5) | 4 | 4 | nn-51 chỉ đổi nhãn; thêm 3 chart không đổi theme |
| Cross-tab (5) | 2 | 3 | dòng phạm vi tài chính ngành và KPI |
| Tổng | 50 | 55 | |

## Vòng 3

Kết quả: không có mục nào còn lại nằm trọn trong phạm vi sở hữu và không cần người dùng/dữ liệu mới/file chung. Không sửa file nào của trang.

| Mục | Trạng thái |
|---|---|
| F01, F03, F07, F15, F16 | skip: nằm trong peer-valuation.js, valuation-*.js, sector-cycle.js, sector_cycle_build.py (file dùng chung của agent khác) |
| F14, F11 (catalyst), F22 | skip: cần người dùng/analyst hoặc dữ liệu mới (số tỉnh chưa có trong repo) |
| F02 (đổi default bộ lọc) | skip: đổi hành vi bộ lọc, cần người dùng quyết |
| F04, F08, F09 (CONFLICT ONI, gạo WB vs FAO, MAE vs Hải quan) | skip: không có căn cứ chọn nguồn, giữ nguyên |
| Tinh gọn chữ còn tồn | skip: không có đoạn nào lặp rõ ràng ngoài phạm vi đã log; không xóa chữ khi chưa chắc |
| Build lại data/cycle/agri.json, ?v= | skip: việc của điều phối viên (data/cycle, prepare_release.py) |

File trước -> sau: không đổi.
Kiểm thử: không có thay đổi mã nên không cần node --check/pytest/Playwright mới.
