# Dau-khi: thay đổi đợt 2 (nhánh research-audit-2026-12)

Chưa chạy `scripts/prepare_release.py` và chưa commit (theo quy tắc). Builder `sector_cycle_build.py oil` đã chạy (offline), kết quả `written`; `source_chart`/`transform_note` chưa được builder hiện tại chép sang `data/cycle/oil.json` (agent cyclelink đang sửa), nên điều phối viên cần build lại.

## 1. Bảng finding

| ID | Mức | Trạng thái | Ghi chú |
|---|---|---|---|
| DK-01 | P0 | partial | CONFLICT định nghĩa (chart gasoil 0,001%S tách sản phẩm, chu kỳ (RON92 + gasoil 0,05%S)/2): không có căn cứ chọn, giữ số. Đã khai rõ biến thể và chênh (09/2026: 39,41 vs 43,20) trong `transform_note` và `formula` của `sg_crack`. Handoff: chốt chuẩn rồi dựng lại chuỗi + validation |
| DK-02 | P0 | partial | Dubai Pink Sheet và KNOC lệch: CONFLICT, giữ. Đã sửa cờ Brent 2026 theo số thật (Pink Sheet Brent - Dubai: 03/2026 11,8; 04 27,7; 05 12,8; 06 7,7; 07 6,7; 08 11,2; 09 23,5; 10 22,3; 11 5,1 → "5,1-27,7, đỉnh 4/2026"), bỏ câu "thường dưới 5" và suy luận "nghẽn vùng Vịnh" |
| DK-03 | P0 | fixed | Hàm ý Triển vọng thẻ 1 viết lại, sinh từ số động (xem content log #3) |
| DK-04 | P0 | partial | Thêm 2 dòng cảnh báo vào `meta_notes` (pha chủ yếu weak/insufficient; rổ giá 12 mã gồm CNG, PLC, PVP tính trùng mẹ). Hiển thị ở mục "Giới hạn" tab Chu kỳ. Chưa đổi rổ, chưa thêm sensitivity no_covid (nằm trong `sector_cycle_research.py`, file dùng chung) |
| DK-05 | P1 | not-fixed | Cần sửa `sector-cycle.js` (file dùng chung): handoff |
| DK-06 | P1 | partial | Thêm cảnh báo `meta_notes` (kết quả supported nghiêng về doanh thu; BSR 72-99% LNST). Chưa tách ex_top trong kiểm định (builder dùng chung) |
| DK-07 | P1 | partial | Sửa nhãn thành "Giá khí nội địa cấp cho Phú Mỹ (EVNGENCO3)"; `known` lấy từ `field_source.domestic_gas_price_usd_mmbtu.publication_date` (68/99 tháng đổi, sau đó known muộn hơn, hết look-ahead tối đa ~34 ngày). Validation pgv không đổi (weak). Chưa thêm chart giá khí Phú Mỹ ở mt2 (handoff) |
| DK-08 | P1 | fixed | `note` + `transform_note` của `brent_usd` nêu Pink Sheet vs EIA (lệch 0,4-3,2 USD tháng sốc) |
| DK-09 | P1 | partial | Thẻ "LNST hợp nhất TTM", chân dk-fin-pnl khi chọn LNST ghi hợp nhất vs cổ đông mẹ. Chưa đối chiếu GAS npat_parent > npat (cần người xem) |
| DK-10 | P1 | not-fixed | Thuộc `valuation-backtest.js`/`peer-valuation.js` (dùng chung): handoff |
| DK-11 | P1 | fixed | Note + docstring theo số: tổng T1-T11 14.830 (2016), 7.430 (2024), 7.468 (2025), 8.176 (2026, +9,5%); đã đối chiếu `series/vn_crude_output.json` |
| DK-12 | P1 | not-fixed | Thêm chỉ báo mới (tồn kho, BDTI, PVD cover) đổi cấu trúc/validation; cần quyết định điều phối. Phần "gắn source_chart" đã làm |
| DK-13 | P1 | partial | KPI khai thác tính động từ chuỗi NSO (7,468 -> 8,176 nghìn tấn T1-T11: +9,5%). Mảng `brent24`/`ckD`/`ckG` trong index.html là fallback bị `sector-runtime.js` ghi đè; sửa một mảng sẽ lệch các mảng crack nên giữ |
| DK-14 | P1 | partial | Thêm dòng `meta_notes` về quý dùng hạn luật định (không nêu số cố định vì sẽ lỗi thời). Hiển thị số quý trên s4/s5 cần sửa `sector-cycle.js`: handoff |
| DK-15 | P2 | not-fixed | `ROUTES` của oil-frame cũng dựng nút tab; thêm `mt15` sẽ trùng nút do `sector-cycle.js` tạo. Giữ nguyên |
| DK-16 | P2 | fixed | Ghi "số liệu tới ..., chưa cập nhật" cạnh nhãn snapshot (dau-khi-02, dau-khi-14, hero) |
| DK-17 | P2 | fixed | "Sáu doanh nghiệp đại diện" |
| DK-18 | P2 | fixed | Ghi chú rigs lặp 11 điểm trong `transform_note` của `us_oil_rigs` |

## 2. Thay đổi cụ thể

- `scripts/cycle_configs/oil.py`: thêm `source_chart` + `transform_note` cho 6/7 chỉ báo (xem 3), sửa cờ/note (xem content log #8), thêm 4 dòng `meta_notes`. `data/cycle/oil.json|js` build lại; so sánh với bản cũ chỉ đổi: built_at, meta.notes, flag Brent 2026-03..11, note/formula, nhãn + known của pgv. Validation, rows số không đổi.
- `data/raw/cycle/oil/extract_series.py`: `known` của `pgv_domestic_gas_price` theo `field_source.publication_date` khi có. Chạy lại: chỉ `series/pgv_domestic_gas_price.json` đổi (các chuỗi khác idempotent).
- `Dau-khi/app/oil-frame.js`: hàm ý thẻ 1 Triển vọng; khóa KPI 'Khai thác dầu thô'.
- `Dau-khi/app/oil-output.js`: IIFE cập nhật KPI `#kpi-vn-crude`.
- `Dau-khi/app/oil-finance.js`: nhãn LNST hợp nhất.
- `Dau-khi/index.html`: hero bọc `<details>`, KPI khai thác, tiêu đề, nhãn snapshot.
- `research-audit/mapping/oil.json` (7 chỉ báo; verdict/lag/p_adj sao chép từ `validation.items`), `research-audit/content/Dau-khi.md`, `tests/test_oil_source_chart.py`.

## 3. source_chart (tab mt2; chart dựng động, không có data-block-id nên chỉ dùng `el`)

| Chỉ báo | el | sub |
|---|---|---|
| brent_usd | chRfBrentDubai | of-mt2-refining |
| us_oil_rigs | oc-us | of-mt2-crude |
| sg_crack | chRfCrack | of-mt2-refining |
| vn_crude_output | up-oil | of-mt2-upstream |
| vn_fuel_output | chRfVnOutput | of-mt2-refining |
| lng_japan | chGasBench | of-mt2-gas |
| pgv_gas_price | (trống) | không có chart giá khí nội địa Phú Mỹ |

Id đã xác minh bằng Playwright (tồn tại trên DOM, thuộc `.majorpane[mt2]`).

## 4. Logic kinh tế đã hiệu chỉnh

- Giá dầu truyền nhanh vào doanh thu hạ nguồn (PLX, BSR); doanh thu PVD, PVS đi theo backlog và giá thuê giàn, không theo Brent (r = -0,005 với doanh thu thượng nguồn).
- Sản lượng dầu thô nội địa không còn mô tả "giảm cấu trúc": giảm 2016-2024, hồi phục 2025-2026.
- Chênh Brent - Dubai chỉ nói theo số Pink Sheet; Dubai KNOC (crack) khác Pink Sheet nên ghi CONFLICT.
- Phân biệt: kiểm định "supported" chủ yếu ở doanh thu (truyền dẫn giá), pha là vị trí giá/động lượng chứ chưa phải bằng chứng dự báo excess return.

## 5. Kiểm thử

- `node --check` oil-frame.js, oil-output.js, oil-finance.js: OK.
- pytest: `test_cycle_oil.py`, `test_oil_output.py`, `test_oil_policy.py`, `test_oil_upstream.py`, `test_oil_public_feeds.py`, `test_build_oil_jodi.py`, `test_oil_source_chart.py`: 33 passed.
- Playwright (cổng 8921, 1440x900, bấm tab thật): console/pageerror = 0 lỗi sau sửa. Bản gốc `git archive HEAD` chạy cổng tạm 18921 báo 4 lỗi (404 + Event) do bản trích thiếu file ngoài `Dau-khi/data/assets`, không phải lỗi mới. Số chart (canvas/svg) trước = sau: mt1 4/29, mt2 99/291, mt14 75/240, mt7 0/0, mt15 17/105. Ảnh: `shots/Dau-khi-before-mt2.png`, `-mt15.png`, `Dau-khi-after-mt2.png`, `-mt15.png`.
- Kiểm trực quan: chỉ chụp, chưa soi từng chart; thẻ Triển vọng 1 in ra từ DOM đúng câu mới (r = -0,005).

## 6. Handoff

1. `sector-cycle.js` (dùng chung): s1 thêm "Đối chiếu cơ bản" (world_balance, wti_curve) và chú thích độ trễ pha (DK-05); hiển thị số quý dùng deadline (DK-14); tách mục tiêu revenue/npat và ex_top (DK-06).
2. `valuation-backtest.js`/`peer-valuation.js`: cảnh báo "P/E thấp ở đỉnh lợi nhuận", trạng thái EPS cạnh bucket (DK-10).
3. `sector_cycle_build.py`: chép `source_chart`, `transform_note` (agent cyclelink); sau đó build lại oil. `sector_cycle_research.py`: regime_flags/no_covid, thống nhất rổ giá với rổ LNST (DK-04); điều phối chạy lại research cuối đợt (data/cycle/oil-research.* có diff không do tôi).
4. Quyết định CONFLICT: chuẩn crack (gasoil 0,001% hay 0,05%S) và chuẩn Dubai (KNOC hay Pink Sheet); sau đó dựng lại `sg_crack` và validation.
5. Thêm chart giá khí nội địa Phú Mỹ ở mt2/Khí & LNG từ `data/gas-supply.js` để `pgv_gas_price` có chart gốc (DK-07); thêm chỉ báo PVT/PVS/PLX (DK-12).
6. Đối chiếu GAS 2026Q3 npat_parent 4.576,5 > npat 4.569,0.

## 7. Limitation

- Builder hiện chưa ghi `source_chart` vào JSON (chỉ vào config); không có liên kết UI tới khi cyclelink xong.
- `known` pgv đổi nên backtest/validation cần chạy lại research cuối đợt (kết quả validation hiện tại không đổi).
- Thẻ hàm ý đọc `SECTOR_CYCLE.oil.validation` (nạp sau cùng nên dựng lại thẻ một lần sau khi tải xong); nếu thiếu dữ liệu chu kỳ thì chỉ còn vế định tính.

## 8. scorecard_after

| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 10 | 12 | Khai rõ biến thể crack, Pink Sheet vs EIA, nhãn LNST, KPI từ dữ liệu, known pgv; CONFLICT Dubai/crack vẫn mở |
| Logic kinh tế | 13 | 15 | Hàm ý thẻ 1 sinh từ số động, note sản lượng theo số; s1 chưa có đối chiếu cơ bản |
| Insight đầu tư | 12 | 13 | Cảnh báo BSR 72-99%, pass-through; P/E đỉnh lợi nhuận chưa làm |
| Tích hợp Bức tranh x Chu kỳ | 9 | 13 | 6/7 chỉ báo có source_chart xác minh; chưa hiện trên UI |
| Quant | 5 | 5 | Không đổi thuật toán |
| Trình bày | 4 | 4 | Chưa kiểm trực quan chi tiết |
| Cross-tab | 4 | 4 | Không đổi |
| Tổng | 57 | 66 | |

## Vòng 3

| Mục | Kết quả | Ghi chú |
|---|---|---|
| DK-07 | done | Thêm chart "Giá khí nội địa cấp cho Phú Mỹ" (USD/MMBtu, tháng, 99/102 tháng có số, tháng thiếu để trống) ở mt2 Khí & LNG, đọc `window.GAS_SUPPLY` (data/gas-supply.js, bản tin PGV). Là chuỗi gốc của `pgv_gas_price`. Ghi chú nêu bản tin 2018-2019 không nói rõ Phú Mỹ. Chart mới, không đổi chart cũ |
| DK-09 | done (kiểm, không sửa) | GAS 2026Q3: LNST 4.568,97 < LNST cổ đông mẹ 4.576,46 tỷ: lỗ của cổ đông thiểu số 7,5 tỷ; khớp nguồn VNDirect, `checks.is_recon` không báo GAS. Không phải lỗi dữ liệu |
| DK-01/02 | skip: cần người dùng | CONFLICT crack/Dubai |
| DK-05/10/12/14/15 | skip: file dùng chung/quyết định | sector-cycle.js, valuation-backtest.js, peer-valuation.js |
| DK-13 mảng index.html | skip | fallback bị sector-runtime.js ghi đè |
| Điều phối (oil build, research) | skip | scripts chung, ngoài phạm vi |

File: `Dau-khi/app/gas-lng.js` (+13 dòng: hàm `chartDomPrice`, thêm vào danh sách build).
Kiểm thử: node --check OK; pytest test_cycle_oil, test_oil_source_chart, test_oil_output (kết quả ở dòng trên); Playwright cổng 9124: lỗi console 0 / pageerror 0 trước và sau; số canvas/svg mỗi tab giữ nguyên (mt1 4, mt2 99, mt4 7, mt14 75, mt15 17); #chGasDomPrice render 102 nhãn, 99 điểm.
