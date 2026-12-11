# Xay-dung: thay đổi đợt 2 (11/12/2026)

Worktree `wt-research-audit`, cổng Playwright 8935. Không commit, không chạy prepare_release (nên `?v=` trong `Xay-dung/index.html` chưa đổi: điều phối viên chạy).

## 1. Bảng finding

| ID | Trạng thái | Ghi chú |
|---|---|---|
| XD-01 GDP real gãy năm gốc | fixed (một phần chọn lọc) | Adapter đặt v=None + cờ cho 3 quý 2026 (Q1-Q3); status -> partial; chuỗi gốc giữ nguyên ở raw. Xem 3.1 |
| XD-02 chPubInv Dec=0 | fixed | T12/23: Địa phương 0 -> 63,13 (= 77,35 - 14,22); T12/24: 0 -> 72,55 (= 86,38 - 13,83); ghi "suy ra" ở nguồn + dấu * ở bảng |
| XD-03 nhãn Q0/2026 | not-fixed | Lỗi ở `assets/sector-cycle-core.js` (file dùng chung): handoff |
| XD-04 pha danh nghĩa | partial | Thêm câu giới hạn vào `phase_note` (builder, đã build); nhãn "Giảm tốc" ở assets: handoff |
| XD-05 dải kết luận VCG | not-fixed | `assets/sector-cycle.js` (shared): handoff, dữ liệu `npat_yoy_ex_top` đã có |
| XD-06 backlog = tạm ứng | fixed | Nhãn driver, ghi chú chart `xd-fin-balances`, `transform_note` |
| XD-07 17 vs 10 mã | not-fixed | Cần sửa `peer-valuation.js`/`valuation-backtest.js` (shared): handoff |
| XD-08 bảng 6T gõ cứng | partial | Thêm dòng BCTC cạnh số báo; CONFLICT giữ cả hai (HBC, VCG, DPG, C4G, HUT); chưa chuyển sang đọc động |
| XD-09 thẻ xd-02 cũ | fixed | Số than/nhựa đường động, nhãn 12,22%, thêm giải ngân mới nhất, bỏ "40-50%" |
| XD-10 câu gõ cứng | fixed | 11T thay 9T; bỏ vế "nhanh hơn tín dụng chung"; dự phóng cả năm tính từ tỷ trọng (ước tính) |
| XD-11 rổ giá bậc thang | partial | Ghi chú ffill/giá đá tại mỏ; chưa vẽ nét đứt/điểm Bắc Ninh |
| XD-12 chart rút lịch sử | partial | Tín dụng: bảng đủ 93 tháng, chart 36 tháng (từ 21) bằng ghép Wi (trùng 0 lệch). GDP (vintage khác nhau) và vốn NSNN 36/96 giữ nguyên |
| XD-13 vintage/điểm 09/2026 | partial | Ghi chú điểm T9/26 trên chart (động khi m/m < -5%); note vintage trong config |
| XD-14 xi măng chart ở trang khác | not-fixed | Xác nhận không có chart gốc trên Xay-dung; không gắn source_chart; liên kết chéo trang là UI chung |
| XD-15 P/B 0% n=49 | not-fixed | `assets/valuation-backtest.js` shared: handoff |
| XD-16 hai vintage | not-fixed | Ghi nguồn đã có; thống nhất nguồn cần quyết định, ghi CONFLICT |
| XD-17 điểm T12 chưa trọn | fixed | Nhãn `T12/26*` + chú thích |
| XD-18 đánh giá ngành trống | not-fixed | Cần điểm/luận điểm của chuyên viên; không bịa |
| XD-19 BOT chưa nối | not-fixed | UI chu kỳ chung |
| XD-20 trục consensus | not-fixed | `sector-consensus.js` dùng chung: handoff |

## 2. Thay đổi cụ thể (trước -> sau)
- `scripts/cycle_configs/construction.py`: GDP real 2026Q1-Q3 v: 129.255,8 / 175.312,1 / 187.480,7 (quý lẻ) -> None, YoY 57,8% / 63,7% / 58,2% -> bỏ; status actual -> partial; thêm `source_chart` + `transform_note` cho 5 chỉ báo (xi măng: để trống, có lý do); driver d_backlog đổi nhãn; `phase_note` thêm câu giới hạn.
- `data/cycle/construction.json|js`: build lại bằng builder (chưa copy `source_chart` do builder đang được sửa; sẽ có sau khi build lại). Validation thay đổi (3.1).
- `Xay-dung/app/construction-dashboard.js`: chPubInv (suy ra địa phương, null khi thiếu tổng), 4 insight, chart/bảng tín dụng, chú thích điểm T9/26, chBasket (dấu *, ghi chú), điền động thẻ xd-02.
- `Xay-dung/app/xd-finance.js`: ghi chú chart xd-fin-balances.
- `Xay-dung/index.html`: thẻ xd-02 (3 chỗ), bảng xd-60 (dòng BCTC, lưu ý).
- `tests/test_cycle_construction.py`: test GDP khớp bản mới + test 2026 trống.
- `research-audit/mapping/construction.json`, `content/Xay-dung.md`, `tools/xd_*.py`.

### 3.1 Hệ quả của XD-01 (cần rà)
Sau khi loại 3 quý 2026 hỏng, kiểm định GDP -> doanh thu toàn ngành lag 0: r = 0,285 -> 0,585 (n 27 -> 24), p_adj 1,0 -> 0,0245, verdict weak -> supported (1/43 cặp supported; trước 0/43). Đây là kết quả engine, không tự chỉnh. HAC SE 0,997 trông bất thường; điều phối viên chạy lại `sector_cycle_research.py` để cập nhật `construction-research.*` và rà cặp này.

## 4. Logic kinh tế đã hiệu chỉnh
Tách fundamentals (giải ngân, GDP) khỏi định giá/giá cổ phiếu ở insight tín dụng (không kết luận "tín dụng nhanh hơn" thành "có thêm đơn hàng"); xd-02 ghi rõ GTTT giá so sánh vs giá hiện hành; backlog công bố vs tạm ứng BCTC; dự phóng cả năm gắn nhãn ước tính từ tỷ trọng lịch sử.

## 5. Kiểm thử
- `node --check` construction-dashboard.js, xd-finance.js: OK.
- `pytest tests/test_cycle_construction.py tests/test_construction_policy.py tests/test_sector_cycle_build.py tests/test_vlxd_assets.py`: pass (14 + 17).
- Playwright 1440x900 cổng 8935: lỗi console/pageerror trước 0, sau 0. Chart (canvas + svg) mỗi tab trước = sau: mt1 3, mt2 22, mt14 39, mt15 16, mt7 0. Ảnh: `shots/Xay-dung-{before,after}-{overview,cycle}.png`; chưa soi ảnh bằng mắt chi tiết.
- `sector_cycle_build.py construction --check` OK trước khi sửa (tái tạo đúng JSON).

## 6. Handoff
- Điều phối viên: build lại sau agent cyclelink (để `source_chart` vào JSON), chạy `sector_cycle_research.py`, `prepare_release.py`.
- Shared: XD-03 (qLabel/qAdd với `YYYY-MM` cho chỉ báo quý), XD-04 (nhãn pha), XD-05 (hiện `npat_yoy_ex_top`), XD-07, XD-15, XD-20; liên kết "xem chart gốc ở trang VLXD" cho xi măng.
- `data/sector-assessment/construction.json` cần điểm/luận điểm từ chuyên viên.

## 7. Limitation
Số bảng xd-60 chưa so với bài gốc; chưa đọc kỹ ảnh chụp; XD-12 GDP/vốn NSNN chưa mở rộng; không động tới 52 bảng khác; tinh gọn (CC-03/04/05) chưa làm.

## 8. scorecard_after
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 9 | 12 | Bỏ Dec=0, bỏ GDP gãy khỏi chu kỳ, nhãn 11T, BCTC cạnh số báo; còn 17/10 mã, 3 số GDP vẫn giải thích bằng nhãn |
| Logic kinh tế | 11 | 12 | Câu gõ cứng thành động/ước tính; pha nhãn chưa sửa |
| Insight đầu tư | 12 | 12 | Không đổi (thẻ đánh giá ngành vẫn trống) |
| Tích hợp Bức tranh x Chu kỳ | 9 | 12 | source_chart + transform_note cho 5/6, GDP khác định nghĩa đã ghi; chưa hiện trên UI |
| Quant | 6 | 6 | Không đổi; lưu ý kiểm định GDP mới |
| Viz | 3 | 4 | Bar Dec, dấu * tháng chưa trọn, ghi chú điểm tín dụng |
| Cross-tab | 3 | 3 | Không đổi |
| Tổng | 53 | 61 | |


## Vòng 3

- XD-20: done. `Xay-dung/app/sector-consensus.js`: legend chart P/B ngành "(31/12)" -> "(mốc vẽ 31/12, không phải ngày đạt mục tiêu)"; tooltip "(giá mục tiêu)" -> "(mốc vẽ giá mục tiêu, không phải ngày đạt)". Trục và marker giữ nguyên, không đổi số. Bản chép cùng thay đổi ở Thep/app/sector-consensus.js; các ngành khác còn bản cũ (handoff điều phối: đồng bộ nếu muốn).
- Builder chu kỳ construction: đã có source_chart/transform_note; `--check` OK.
- XD-03, XD-04 nhãn, XD-05, XD-07, XD-15: skip (file dùng chung).
- XD-08 bảng xd-60 sinh động từ XD_FIN: skip (bảng doanh nghiệp, đổi cấu trúc dễ mất số; cần so bài gốc).
- XD-11 nét đứt điểm ffill/Bắc Ninh: skip (chuỗi chưa có cờ ffill; cần đổi dữ liệu).
- XD-12 GDP/NSNN mở rộng: skip (cần dữ liệu mới). XD-14, XD-19: skip (UI chung). XD-16: skip CONFLICT. XD-18: skip (cần chuyên viên).
- CC-03/04/05 tinh gọn: không làm (bảng doanh nghiệp/nguồn, giữ nguyên).
- Kiểm thử: node --check OK; Playwright 1440x900 cổng 9131 trước/sau: 47 canvas, lỗi console/pageerror 0 -> 0.
