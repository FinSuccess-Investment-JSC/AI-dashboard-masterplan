# Vòng 3: CONFLICT nhóm energy (Dầu khí, Nhựa, Điện, Xút-clo)

Ngày 11/12/2026. Worktree wt-research-audit. Không commit. Không thu thập dữ liệu mới. Quy tắc: DECISIONS.md mục 3 (chính thức > sàn/bảng giá chuẩn > nhà tổng hợp; khác định nghĩa thì không phải conflict).

## Bảng quyết định

| Mục | Kết luận | Bản thắng / lý do | File:khóa |
|---|---|---|---|
| DC-06 Brent (phần energy: Dầu khí, Nhựa) | DECIDED | EIA Europe Brent Spot FOB, bình quân tháng (sàn/bảng giá chuẩn) thắng Pink Sheet và IMF/FRED (nhà tổng hợp). Cùng định nghĩa "Brent giao ngay bình quân tháng". | chu kỳ `oil` brent_usd, chu kỳ `plastic` brent |
| JKM ICE Feb27 vs Yahoo | NOT_CONFLICT (khác định nghĩa) + sửa nhãn | ICE = một hợp đồng cố định Feb27, Yahoo JKM=F = chuỗi liên tục: khác hợp đồng. Chart đã dùng ICE (ưu tiên) khi có, Yahoo chỉ đoạn trước 12/2024; thêm nhãn nêu rõ bước nhảy tại điểm nối. | Dau-khi/app/gas-lng.js (note chGasBench) |
| Crack gasoil 0,001%S vs 0,05%S | NOT_CONFLICT | Khác sản phẩm (hàm lượng lưu huỳnh): chart ghi gasoil 0,001%S tách sản phẩm; chu kỳ ghi (RON92 + gasoil 0,05%S)/2. Nhãn hai bên đã nêu đúng (config sg_crack formula/transform_note, oil-refinery.js note chRfCrack). | không đổi |
| Dubai KNOC vs Pink Sheet | NOT_CONFLICT + sửa nhãn | Khác cơ sở giá: KNOC Opinet là bảng giá ngày cùng phiên với giá sản phẩm Singapore (dùng để tính crack); Pink Sheet là bình quân tháng chuẩn để tính chênh Brent - Dubai. Bằng chứng khác phương pháp: KNOC Brent lệch EIA Brent tới 15,6 USD/thùng (TB 1,4) trong khi Pink Sheet Brent bám EIA (TB 0,5, tối đa 4,9), và Dubai KNOC 03/2026 128,5 so Pink Sheet 91,9. Hai chart không so trực tiếp; đã ghi trong note chart Brent - Dubai. | Dau-khi/app/oil-refinery.js (note chRfBrentDubai) |
| GSO vs EVN sản lượng điện | NOT_CONFLICT | DC-17: NSO "sản xuất và nhập khẩu" vs EVN "toàn hệ thống" (hai định nghĩa, cùng hạng nguồn chính thức, sai số TB 6,3%). Nhãn đã đúng: tab Chu kỳ ghi "điện sản xuất (GSO)" toàn ngành và "EVN" phân ngành, kèm câu chênh GSO vs EVN tính từ dữ liệu. Không trộn hai chuỗi trong một đường. | Dien/app/power-cycle.js:546,796-802 (không đổi) |
| Thủy điện 9T: lũy kế tháng 68,48 vs bản tin ngày 64,98 | DECIDED | Cùng nguồn EVN nhưng số lũy kế công bố (báo cáo tình hình hoạt động) là số cơ quan phát hành chính thức; bản tin ngày cộng thiếu 2-4 ngày 9T/năm nên khác phạm vi. Chart/KPI đã dùng số EVN công bố (68,48; 75,15). Bản tin ngày giữ làm đối chiếu. Đã bỏ câu "chưa chọn nguồn nào làm chuẩn". Cycle vẫn dùng bản tin ngày cho các tháng không có số báo cáo (EVN ngừng báo cáo theo nguồn từ giữa 2024), không đổi logic pha. | Dien/index.html (ⓘ Lưu ý dữ liệu, dien-11-sources) |
| XC-05 giá điện 2.159,9 vs 2.204,07 | NOT_CONFLICT | Hai kỳ hiệu lực liên tiếp, cùng định nghĩa giá bán lẻ bình quân: 2.204,07 từ 10/05/2025 (QĐ 1279), 2.159,9 từ 01/11/2026 (QĐ 2892, -2%). Chart xc-41 và policy ghi cả hai theo thời điểm; chu kỳ dừng ở 10/2026 có chủ đích vì QĐ 2892 chưa mở được văn bản gốc (test khóa), không phải bản số khác. | không đổi |
| XC-07 tỷ trọng điện 30/35/48/50% | NOT_CONFLICT | Bốn con số khác đối tượng và mẫu số: ~30% chi phí nguyên nhiên liệu DGC 2023; ~35% chi phí nguyên nhiên liệu HVT 2019-2024; 48% chi phí sản xuất P4 (FPTS ngành, ước tính); ~50% giá thành xút (FPTS 2024). Nhãn đã nêu đối tượng/năm/nguồn (chloralkali-chain.js, xc-56, policy.json). Định mức 2.216 (BREF) vs 3.360 kWh/t (FPTS, màng ion): khác công nghệ/phạm vi, đã ghi "cao hơn BREF" trong inputs.json. | không đổi |
| evn_tariff role (lagging vs coincident) | NOT_CONFLICT (phân loại) | Không phải hai bản số liệu: `role` trong series raw là nhãn lúc nạp, vai trò hiệu lực là coincident ở config (kiểm định lag 0). Đã ghi vào note của series raw để hết mơ hồ. | data/raw/cycle/chloralkali/series/evn_avg_tariff.json (note) |
| P/E VBT vs cycle (Điện) | NOT_CONFLICT | Khác rổ và cách dựng: VBT = rổ cap-weight theo ngày trên 28 mã niêm yết (Σ vốn hóa VNDirect ratios / Σ LNST TTM theo createdDate); tab Chu kỳ = 15 mã cố định (vốn hóa giá thô x số cp ngầm định, bỏ công ty con khi mẹ cùng nhóm). 2026-11: 7,26 vs 6,50. Nhãn mỗi bên đã nêu rổ/định nghĩa. | không đổi |

## Brent: trước -> sau (DC-06)

Chuỗi điều khiển pha/kiểm định (không phải chuỗi hiển thị) đổi sang EIA bình quân tháng; bản thua giữ.

Dầu khí (`data/raw/cycle/oil/series/brent_usd.json`, Pink Sheet -> EIA, 143 tháng 2015-01..2026-11, cả 143 điểm đổi nhẹ; TB lệch 0,5 USD/thùng):

| Tháng | Pink Sheet (trước) | EIA (sau) |
|---|---|---|
| 2020-04 | 23,3 | 18,378 |
| 2022-07 | 108,9 | 111,926 |
| 2026-03 | 103,7 | 103,135 |
| 2026-04 | 120,4 | 117,287 |
| 2026-09 | 116,8 | 114,159 |
| 2026-10 | 125,0 | 123,927 |
| 2026-11 | 95,3 | 95,662 |

Hệ quả (sau khi dựng lại oil và chạy research): verdict mọi mục brent_usd vẫn "weak"; lag downstream revenue_yoy 0 -> 2. Pha đổi ở 4 tháng lịch sử (không đổi pha hiện tại): 2016-06 và 2016-07 ổn định -> phục hồi; 2018-03 mở rộng -> ổn định; 2022-05 mở rộng -> ổn định (view Toàn ngành và Lọc hóa & phân phối; thượng nguồn dùng số giàn nên không đổi).

Nhựa (`data/raw/cycle/plastic/series/brent.json`, IMF/FRED POILBREUSDM -> EIA, 142 -> 143 tháng; thêm 2026-11 = 95,662):

| Tháng | IMF (trước) | EIA (sau) |
|---|---|---|
| 2020-04 | 26,849 | 18,378 |
| 2026-03 | 99,405 | 103,135 |
| 2026-04 | 102,814 | 117,287 |
| 2026-09 | 102,088 | 114,159 |
| 2026-10 | 108,413 | 123,927 |
| 2026-11 | (không có) | 95,662 |

Hệ quả: verdict mọi mục brent vẫn "weak" (p_adj đổi nhẹ, vd all revenue_yoy 0,524 -> 0,690); không pha nào đổi (Brent không phải chuỗi điều khiển pha của Nhựa).

Bản thua giữ làm đối chiếu:
- Pink Sheet: `data/oil/refinery/refinery_crude_benchmarks.json` (nguồn chart chênh lệch Brent - Dubai, không đổi), `data/agri-data.json` wb_brent.
- IMF/FRED: `data/plastic-prices.json` series.brent (nguồn chart chNhPrice, không đổi) và bản sao `data/raw/cycle/plastic/series/brent_imf.json`.

Ngoại lệ chart có lý do (quy tắc tuyệt đối: không rút lịch sử): chart Nhựa chNhPrice vẫn vẽ IMF vì EIA chỉ có từ 2010-01 còn chỉ số gốc T1/2007; đổi sẽ mất 2007-2009 và đổi mốc gốc. Method của chart đã ghi rõ EIA là nguồn được ưu tiên, số lệch (04/2026 102,8 vs 117,3; 10/2026 108,4 vs 123,9). Chart chênh lệch Brent - Dubai (Dầu khí) giữ Pink Sheet cho cả hai chuẩn để chênh lệch cùng cơ sở (Dubai không có bản EIA); nhãn đã ghi.

Các chart Brent đã dùng EIA từ trước (không đổi): oil-crude.js oc-price, chBrent24, gas-output.js, geo-s6 q1.

## File đã sửa

- data/raw/cycle/oil/extract_series.py (brent_usd dựng từ data/daily-data.js EIA, chạy lại offline tái lập), data/raw/cycle/oil/series/brent_usd.json
- scripts/cycle_configs/oil.py (nguồn, source_chart -> oc-price, note/flag/meta_notes), tests/test_cycle_oil.py (kỳ vọng 123,927 / 95,662 / 18,378)
- data/cycle/oil.json|.js, data/cycle/oil-research.json|.js (build + research chạy lại)
- data/raw/cycle/plastic/series/brent.json (EIA), brent_imf.json (mới, bản thua), scripts/cycle_configs/plastic.py
- data/cycle/plastic.json|.js, data/cycle/plastic-research.json|.js
- research-audit/mapping/oil.json, research-audit/mapping/plastic.json (đồng bộ chỉ báo brent)
- Dau-khi/app/oil-refinery.js, Dau-khi/app/gas-lng.js, Nhua/app/plastic-config.js, Dien/index.html (chỉ câu chữ nhãn/ghi chú)
- data/raw/cycle/chloralkali/series/evn_avg_tariff.json (chỉ note)

## Handoff / skip

- skip: Brent ở các chu kỳ ngoài nhóm energy vẫn dùng Pink Sheet hoặc EIA cuối tháng: agri, fertilizer (brent_wb), rubber, sugar (raw series brent_wb = Pink Sheet); ship (shipping-public EIA cuối tháng, shipping-wi Wi: khác định nghĩa cuối tháng); aviation đã là EIA bình quân tháng. Cần agent nhóm đó áp cùng quy tắc: dùng `data/raw/cycle/aviation/series/brent.json` hoặc công thức trong extract_series.py của oil làm mẫu.
- skip: DC-13 Henry Hub (EIA vs World Bank) không thuộc danh sách này.
- Ghi chú kiểm thử: không khởi chạy được http.server (môi trường chặn), Playwright mở trang bằng file://; các lỗi console còn lại là `Fetch API cannot load file:///... URL scheme "file"` (fetch JSON tin tức/assessment), giống hệt trước khi sửa.
- tests/test_cycle_links.py::test_transform_note_is_short_text còn lỗi duy nhất ở seafood/pang_raw_price (420 ký tự), không thuộc nhóm này.

## Kiểm thử

- pytest: test_cycle_oil, test_oil_source_chart, test_oil_policy, test_oil_output, test_cycle_plastic, test_plastic_policy, test_cycle_chloralkali, test_cycle_engine: pass. test_cycle_links: chỉ lỗi seafood nêu trên.
- node --check: Dau-khi/app/oil-refinery.js, Dau-khi/app/gas-lng.js, Nhua/app/plastic-config.js: ok.
- Playwright (file://, Chromium): Dau-khi, Nhua, Dien, Xut-clo, số canvas từng tab và số lỗi console trước = sau (Dầu khí 99/75/17 canvas ở Bức tranh/Tài chính/Chu kỳ, 4 lỗi; Nhựa 9/45/17, 1 lỗi; Điện 35/45/28, 2 lỗi; Xút-clo 4/4/4/15, 1 lỗi). Không có lỗi mới. Dữ liệu đo: research-audit/round3/conf_energy_before.json, conf_energy_after.json; script conf_energy_measure.py.
