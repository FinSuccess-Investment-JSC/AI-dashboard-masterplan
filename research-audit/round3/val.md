# Vòng 3 · Valuation & layout owner

## Mục backlog

| Mục | Kết quả | Ghi chú |
|---|---|---|
| Điện F-02 (rổ 20 mã) | done (ghi chú) / skip (đổi rổ) | Không phải lỗi dựng rổ mà là cấu thành rổ (mẹ-con POW/NT2, PGV/BTP, REE/VSH; GEX, TV2 không thuần phát điện). Không dựng lại được offline vì input chỉ có chuỗi gộp, không có giá/LNST từng mã (cần build_valuation_bt_input.py, gọi mạng). Đã thêm hồ sơ `power` trong `SECTOR_PROFILES` (universe_notes + primary_reason, chỉ số chính vẫn `pe`), chạy lại `run_valuation_backtest.py power`: chỉ đổi `config.universe_notes`, `config.profile_declared`, `built_at`, `config.primary_reason`. Ghi chú hiện trong khung "lưu ý về dữ liệu" và chip "Chỉ số chính". Số P/E, backtest không đổi. |
| Điện F-03 (P/E percentile 0 trên LNST đỉnh) | done | `assets/valuation-backtest.js`: dòng cảnh báo hiển thị ngay đầu khối định giá khi P/E percentile <= 20 và P/E chuẩn hóa (`snapshot.by_metric.pe_norm.v`) >= 1,2 lần P/E. Số lấy từ snapshot, không nhập tay. Điện: "P/E 7,1x đang ở P0 nhưng P/E chuẩn hóa là 12,0x (P3)...". Hiện thêm ở Dược, Dầu khí, Chăn nuôi, Nhựa... (cùng điều kiện). |
| Điện F-10 phần valuation | partial | Thêm `cycNote()`: "Pha chưa rõ X/N tháng (%), đổi nhãn K lần" (Điện: 33/118 tháng, 28%, 58 lần, khớp audit). Hiện ở chú thích ma trận định giá x pha; hiện tại mọi ô ma trận đều thiếu mẫu nên nó hiện trong mục "Chưa có dữ liệu cho N mục". n sự kiện đã có sẵn trong từng ô/tooltip. skip: đổi sang regime xác nhận 2 tháng (cần sửa `valuation_cycle_join.py` + chạy lại cycle, đụng logic pha T03 do người dùng quyết). |
| Q-13 peer-valuation.js | done | Tooltip cột "P/B/P/E so trung vị 5N" thêm "chưa kiểm điểm-thời-gian (PIT)"; cột P/E thêm "ngành chu kỳ P/E thấp ở đỉnh lợi nhuận không phải tín hiệu rẻ". Chart `pb_med`, `pe_med` thêm ghi chú nguồn tương ứng. Đã áp cho 26 bản chép `*/app/peer-valuation.js` bằng thay chuỗi tại chỗ (bản chép các trang ở nhiều phiên bản khác `assets/`, không đồng bộ cả file để khỏi kéo thay đổi khác). |
| build_sector_smoothing_backtest.py nhãn price-return | done (script) | Dòng 609, 673 đổi sang "giá điều chỉnh adClose, không phải price return thuần", benchmark "chỉ số giá". Chạy `--no-write` OK (offline). Chưa ghi lại `data/sector-intel/smoothing-backtest.json|js` (ngoài phạm vi sở hữu): handoff. |
| Xút-clo XC-13 | done (không cần dựng lại) | Chạy lại `run_valuation_backtest.py chloralkali`: kết quả y hệt bản commit, chỉ khác `built_at` (đã khôi phục file cũ). Input không đổi nên không có gì cần dựng lại; ghi chú rổ 3 mã/DGC chi phối đã có trong hồ sơ `chloralkali` và chip "Ngành ≈ DGC x%". |
| research-layout.js gỡ block duoc-60 và hero VLXD | không phải lỗi, không sửa | Có chủ ý. Hero: dòng 197-198 "Remove the previous summary from the product flow" thay bằng `<header class="research-header">` rồi `hero.remove()` (nguồn/link giữ qua `preserveProvenance`). duoc-60: `legacyPlayerNodes` (các node tab cũ pane 6) bị gỡ khi chuyển vào tổng quan; bảng đối thủ thay bằng `FinancialComparison.mount` (tab Tài chính ngành). Số đã sửa trong index.html của hai khối này không hiển thị là hệ quả của thiết kế, không phải lỗi bố cục. Đề xuất: ngành nào cần số đó thì đưa vào config của `FinancialComparison`, hoặc xóa khối chết khỏi index.html (cần người quyết). |
| CK-05, CK-08 | limitation only | Chứng khoán: không có dữ liệu P/B-ROE theo ngành và doanh thu/LN toàn ngành trong repo; không sửa mã. Trang Chứng khoán nhúng iframe repo khác nên ngoài phạm vi. |
| CONFLICT nguồn | không đụng | Không chọn nguồn nào. |

## File đổi (trước -> sau)

- `assets/valuation-backtest.js` (+ 26 bản chép `*/app/valuation-backtest.js`, tất cả trước đó giống HEAD): thêm `peNormWarn()` + dòng cảnh báo trong `renderTop()`; thêm `cycNote()` dùng trong `heat2()`. Giữ CRLF.
- `assets/peer-valuation.js` (+ 26 bản chép): 4 dòng chữ (2 tooltip cột, 2 note chart).
- `scripts/valuation_backtest.py`: thêm hồ sơ `power` vào `SECTOR_PROFILES`.
- `tests/test_valuation_backtest.py`: số hồ sơ khai báo 23 -> 24.
- `data/valuation-backtest/power.json`, `power.js`: dựng lại (xem F-02).
- `scripts/build_sector_smoothing_backtest.py`: 2 chuỗi nhãn.
- Không đổi: `research-layout.js/css`, `valuation-history-chart.js`, `chloralkali*`.

## Kiểm thử

- `node --check` assets/valuation-backtest.js, assets/peer-valuation.js, Dien/app/*: OK.
- `pytest tests/test_valuation*.py`: 170 mục, đạt hết sau khi sửa số hồ sơ (một mục đỏ trước đó là do thêm hồ sơ, đã cập nhật test). Chạy lại test_valuation_backtest + cycle_join: 57 đạt.
- Tái lập offline: chloralkali và power dựng lại chỉ khác trường mong đợi.
- Playwright (cổng 9103, đo trước và sau): Điện, Dược, Thép, VLXD (thêm Đường ở lần sau): không có lỗi console/pageerror; số canvas/svg/thẻ vbt/pv mỗi tab giống hệt trước khi sửa. Dòng cảnh báo F-03 hiện trên Điện (cả hai nguồn), Dược, Dầu khí, Chăn nuôi, Nhựa; Bia, Sữa không hiện (không đủ điều kiện). Chưa chụp ảnh.
- `pytest -k "power or smoothing or sector_intel"` báo 4 lỗi thu thập (test_sugar_feeds và 3 file khác), không liên quan thay đổi này, chưa điều tra.

## Handoff còn lại

- Điều phối viên: chạy `python scripts/build_sector_smoothing_backtest.py` để ghi lại `data/sector-intel/smoothing-backtest.json|js` (nhãn adClose mới); refresh hash `?v=` trong index.html các trang đã đổi `valuation-backtest.js` / `peer-valuation.js` khi release (không chạy prepare_release trong vòng này).
- Điều phối viên: `update_valuation.py` lần sau để ghi chữ method mới (Q-13 phần dữ liệu).
- Người dùng: quyết nhóm "valuation" còn lại trong backlog chưa nằm trong danh sách việc vòng này: nhãn "Chưa đủ bằng chứng" cạnh percentile (TX-12, BL-13, XD-15, SUG-12), ngày as-of và trailing (RE-13), marker N/M (`valuation-history-chart.js`: TH-20, F17), cờ `basket_break` (CS-01/14), key construction 17 mã (F09), P/E rổ cá tra (`run_valuation_backtest.py`). Chưa làm.
- Dựng lại rổ Điện theo rổ phát điện của chu kỳ: cần chạy `build_valuation_bt_input.py` (mạng/VNDirect), ngoài phạm vi vòng này; cần người cho phép dữ liệu mới.
- Regime xác nhận trong ma trận (F-10), phase logic T03: cần người dùng quyết.
