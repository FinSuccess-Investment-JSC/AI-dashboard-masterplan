# Kiểm toán phương pháp định lượng: bản chính thức (đợt 2, 11/12/2026)

Phạm vi: engine định giá/backtest (`valuation_*`, `run_valuation_backtest`), nghiên cứu chu kỳ (`sector_cycle_research.py`), UI `assets/valuation-backtest.js`. Phiên bản phương pháp: vbt-3.1. Chi tiết kỹ thuật: `data/valuation-backtest/METHODOLOGY.md` mục "vbt-3.1". Danh sách lỗi gốc: `QUANT_METHODOLOGY_AUDIT.draft.md`, `quant.findings.json`.

## Kiểm tái lập (bước 0)
- Trước khi sửa: `run_valuation_backtest.py` trên input đã commit tái tạo y hệt 28 output (chỉ khác `built_at`); `sector_cycle_research.py <key>` tái tạo y hệt 25 file (chỉ khác `built_at`).
- Sau khi sửa đã chạy lại cả hai: 28 output định giá (`data/valuation-backtest/*.json|js`) và 25 file `data/cycle/<key>-research.json|js`. Không dùng dữ liệu ngoài repo.

## Đã sửa
| ID | Vấn đề | Sửa |
|---|---|---|
| Q-01 | E_net = TR ngành trừ VN-Index giá | E_net = R_net chỉ số giá ngành - R_net VN-Index giá (cùng chi phí). TR chỉ cho R_net tuyệt đối và MAE. Ghi `excess_basis = price_vs_price`. |
| Q-03 | M-RSVC không có pha chu kỳ (28/28 insufficient) | Gắn `series.cycle` rồi chạy lại models2/policy (`run_models_hook`). M-RSVC nay fit được ở 4/28 output (3 inconclusive, 1 worse vs M0); 24 vẫn thiếu mẫu. |
| Q-04 | Suy luận chồng lấn quá lạc quan | Định giá: khối bootstrap = 2h (độ nhạy 0,5/1/2/4h). Chu kỳ: alpha 0,05; khối max(2h,3); p = max(HAC Student t(n_nonoverlap-1), t-test tập không chồng lấn); họ Holm gộp ô toàn mẫu với trạng thái x horizon. |
| Q-05 | Walk-forward `supported` chỉ theo dấu | `supported` cần excess net (trừ chi phí) dương và CI khối loại 0; còn lại `sign_only` ("dấu dương, chưa kiểm định"). |
| Q-06 | "Không chọn theo kết quả" nhưng hồ sơ trích kết quả | Cờ `config.primary_informed_by_outcomes` = true cho 9 ngành (agri, construction, livestock, plastic, seafood, ship, steel, sugar, textile); chặn ở bậc `descriptive`; sửa câu trong code/METHODOLOGY. |
| Q-08 | sample_attrition OOS = 0 | Lấy từ models2: train 25, validation 11, test 58 (28 output; `*_wi` có test 104-109). |
| Q-09 | Mô hình thua baseline bị ẩn | `oos.model.show` luôn true, thêm `beats_baseline` và nhãn UI "kém hơn mức nền". |
| Q-10 | Màu vùng rẻ/đắt không gắn thang bằng chứng | Khi chưa đạt `oos_criteria`: nền xám, tooltip "vùng mô tả", chú giải đổi. |
| Q-12 | 4 định nghĩa percentile | Cảnh báo hiển thị (`engine_warnings`): không so trực tiếp. |
| Q-13 | median5 bỏ <=0, P/E hãng không PIT | Giới hạn ghi trong `update_valuation.py` (hiện ở lần cập nhật dữ liệu sau). |
| Q-14 | Coverage thấp nuôi percentile | Coverage < 0,70: P/E, P/B và chuỗi dẫn xuất = null (không nội suy); ghi `data_quality.coverage_gate`. |
| Q-15 | Rf, phí | Nhãn "Sharpe/Sortino (Rf=0)"; cảnh báo tiền mặt 0%, phí không đều giữa các đường. |
| Q-17 | `oos_ok` là chia nửa trong mẫu | Đổi tên `half_consistent`; không còn điều kiện `validated` (engine không gán `validated` từ thống kê trong mẫu). |
| Q-18 | pe_norm nguồn Wi bỏ năm lỗ | Giới hạn trong `engine_warnings` các output `*_wi`. |

## Kết quả kiểm định, verdict trước → sau
Nghiên cứu chu kỳ (`phase_backtest`, 25 ngành, tính từ file HEAD so với file chạy lại):
- Ô trạng thái x horizon x rổ: `supported` 30 → 0 (ngành có >= 1: bank 21, port 4, ship 3, re 2 → 0 ngành); `contrary` 33 → 0 (plastic 23, steel 3, auto 2, seafood 2...); `weak` 1630 → 1693; `insufficient` 1487 → 1487.
- Walk-forward: `supported` 50 → 4; `sign_only` (mới) 46; `weak` 119 và `insufficient` 359 không đổi.
- Giải thích: p mới bảo thủ hơn (max của hai kiểm định, t với n_nonoverlap-1 bậc) và alpha 0,05; mô phỏng H0 đợt 1 cho thấy p cũ có sai số loại I 17-44%. Kết quả xấu đi (mất `supported`, cả `contrary`) được giữ nguyên, không tối ưu tham số.

Định giá (28 output):
- Bậc bằng chứng không đổi: 27 `insufficient`, 1 `descriptive` (telecom); 0 ngành `validated`/`oos_criteria`.
- Mô hình models2 so M0 (Brier, CI khối 2h): M-RSV 4 inconclusive → 3 inconclusive + 1 worse; M-VOL worse 3 → 5, better 1 giữ; M-RS better 3 giữ. Thay đổi do cơ sở excess (Q-01) và khối 2h.
- Coverage gate: rubber (17 tháng), agri (17), kcn (4), re (4), livestock (1) mất phần percentile nhiều năm sau (cửa sổ chứa tháng null là N/A).

## Lệnh chạy lại
```
python -X utf8 scripts/run_valuation_backtest.py            # 28 output định giá
python -X utf8 scripts/sector_cycle_research.py <key>       # từng key chu kỳ (25 key)
python -X utf8 -m pytest -q tests/test_valuation*.py tests/test_cycle*.py
```
Điều phối viên chạy lại `sector_cycle_build.py` cho 25 key rồi `sector_cycle_research.py` cho 25 key ở cuối đợt (file research hiện chạy trên cycle JSON ở thời điểm 11/12).

## Kiểm thử
- `pytest tests/test_valuation*.py tests/test_cycle*.py`: 482 passed (gồm `tests/test_valuation_quant_fix.py` mới).
- `node --check assets/valuation-backtest.js` và mọi bản chép `*/app/valuation-backtest.js` (26 bản, cùng nội dung với assets): đạt.
- Playwright (cổng 8902): Thép, Điện, tab Tài chính ngành (khối Định giá) và Chu kỳ ngành: 0 lỗi console/pageerror, 9 chart `vbt` vẽ được. Không đo riêng bản trước sửa vì bản sau không có lỗi nào.

## Handoff
- `assets/sector-cycle.js` (cyclelink): hiển thị verdict walk-forward `sign_only` (nhãn "dấu dương, chưa kiểm định"; hiện chưa biết giá trị này nên có thể rơi vào nhánh mặc định); alpha 0,05 và khối bootstrap mới nằm trong `assumptions.phase_backtest`.
- `assets/peer-valuation.js` (dùng chung): cảnh báo median5/pegap không PIT và bẫy giá trị ở ngành chu kỳ (Q-13).
- `scripts/sector_cycle_build.py` (Q-02): rổ chu kỳ dùng adClose (đã cộng cổ tức) so VN-Index giá; nhãn UI "price return" sai. `hac_t` (n-2 df) và event study `events[*].A/B`, `early_vs_wait` chưa trừ phí.
- `build_sector_intel.py` (Q-11): excess dạng tỷ số, adClose gọi price-return.
- Chạy lại `update_valuation.py` ở lần cập nhật dữ liệu sau để ghi chữ `method` mới của median5.

## Hạn chế còn lại
- Q-02, Q-11 (ngoài phạm vi sở hữu), Q-07 (survivorship: rà hệ thống chỉ có Điện, rổ đầu mẫu 2-4 mã, chưa lượng hóa được vì không có dữ liệu mã hủy), Q-16 (residual momentum trong `rs.json`; RS riêng thay tercile liên ngành), Q-19 (cỡ mẫu nhãn 6T theo chỉ số chính, đã hiển thị n).
- Bootstrap 2h và p bảo thủ vẫn là xấp xỉ: số quan sát hiệu dụng ~ n/h. Holm chưa xuyên ngành/góc nhìn.
- Q-06: 9 ngành có chỉ số chính có thể đã chọn sau khi nhìn kết quả; họ Holm chưa gồm việc chọn giữa pe/pb/pe_norm/pb_resid.
- `validated` không được gán từ thống kê trong mẫu; chỉ walk-forward thật theo tiêu chí đã khóa (`criteria_locked = false`) mới nâng bậc.
