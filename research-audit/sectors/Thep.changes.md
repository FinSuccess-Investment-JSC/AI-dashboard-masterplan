# Thep: thay đổi đợt 2 (11/12/2026)

Worktree `wt-research-audit`, cổng kiểm thử 8934. Không commit. Chưa chạy `prepare_release.py` (hash `?v=` trong index.html chưa cập nhật).

## Finding -> trạng thái
| ID | Trạng thái | Ghi chú |
|---|---|---|
| TH-01 | partial | CONFLICT hai bản NSO (xlsx vs Wi): không chọn; thêm cảnh báo ở ghi chú th-rb-21, op/indicator note, transform_note |
| TH-02 | partial | Ghi "pha đo sản lượng, không phải lợi nhuận" ở op note steel_rolled/indicator note. Hiển thị cạnh verdict cần sửa sector-cycle.js (dùng chung): handoff |
| TH-03 | not-fixed | Cần sửa sector-cycle.js + kiểm định target ex-HPG (engine chung): handoff |
| TH-04 | partial | Sửa note spread/ore/coal ("chưa kiểm chứng dẫn trước", lag chạm biên, trái dấu). Không đổi `role` (cấu trúc UI/engine chung): handoff nếu muốn hạ role |
| TH-05 | partial | Ghi chú "đứng yên từ T7/2026" đã có ở th-rb-27; thêm vào note chỉ báo cycle. Chưa ngắt đường/bỏ điểm lặp khỏi yoy3m |
| TH-06 | partial | CONFLICT: không chọn chuỗi. Thêm note ở th-cn-16 và note coal_spot nêu hai chuỗi lệch 17-22% |
| TH-07 | partial | Note spread ghi hệ số giả định, dùng thép thanh không phải HRC, chưa có chart gốc. Chưa thêm chỉ báo spread HRC |
| TH-08 | fixed (phần config) | source_chart + transform_note cho 5/6 chỉ báo (spread: trống, có lý do). Builder đã chép; `CycleLink.locate` tìm thấy cả 5 trong DOM. Link UI do agent cyclelink |
| TH-09 | partial | CONFLICT: ghi cả hai (policy 24,7/23,2 worldsteel vs Wi 22,61/18,22) vào pitfall 3.2; sửa câu "chạm" |
| TH-10 | fixed | Ghi pitfall 3.1: 784 (NSO lũy kế, +19,8%) vs 781,1 cộng tháng (+22,8%, cùng kỳ 636,2) |
| TH-11 | partial | Sửa chart-sub th-60 và thêm ghi chú hợp nhất vs cổ đông mẹ (HPG 171.539/23.746 vs 170.274/23.582). Bảng th-60 chưa sinh từ STEEL_FIN; mốc "04/11/2026" ở fiscbar/tag/footer giữ vì là ngày khung gốc |
| TH-12 | not-fixed | data/consensus-steel.js + sector-consensus.js dùng chung nhiều ngành: handoff |
| TH-13 | fixed | KPI P/E: thêm "P/B x (nhóm Thép XD & HRC) · P/E theo lợi nhuận đã ghi nhận, ngành chu kỳ nên đọc cùng P/B". Chưa đối chiếu 3 P/B (rổ khác nhau) |
| TH-14 | fixed | steel-china.js lines(): đơn vị theo từng series ở tooltip/trục, `gaps:false` riêng th-cn-16 (spanGaps false; chart khác giữ true), note đơn vị |
| TH-15 | fixed | transform_note ở cycle + note th-rb-29 nêu "cuối tháng" vs "bình quân tháng" |
| TH-16 | fixed | steel-rebar.js: nhãn kỳ cuối lấy từ dữ liệu (th-rb-21v, th-rb-22, th-rb-213). Phát hiện thêm: VM cắt cứng ở 2026-03 làm ẩn T4-T6/2026 dù repo có số (prod/sales/dom/exp); nay mở theo dữ liệu (T3/26 -> T6/26, chế độ Tháng); th-rb-22 kỳ cuối T6/2026 |
| TH-17 | partial | Ghi vintage/hiệu chỉnh công suất vào note op/indicator; chưa đối chiếu VSA |
| TH-18 | not-fixed | Cần nội dung catalyst mới + nạp catalyst-board.js: handoff |
| TH-19 | not-fixed | Cần sửa verdictStrip (sector-cycle.js dùng chung): handoff |
| TH-20 | not-fixed | valuation-history-chart.js dùng chung: handoff |
| TH-21 | partial | Bỏ câu nhân quả policy 1.1, sửa hero tagline (xem content log); policy 3.1 giữ vì là quan sát có số |

## Thay đổi cụ thể (trước -> sau)
- `scripts/cycle_configs/steel.py`: thêm source_chart/transform_note, sửa note; chạy lại `sector_cycle_build.py steel` (số liệu không đổi; chỉ notes, built_at, views notes). `--check` OK.
- `data/cycle/steel.json|js` (qua builder).
- `Thep/app/steel-china.js`: lines() đơn vị/spanGaps/note.
- `Thep/app/steel-rebar.js`: extendVM(), vsaLast(), nhãn kỳ cuối; note th-rb-21.
- `Thep/app/steel-rebar-inputs.js`: note th-rb-29.
- `Thep/app/steel-dashboard.js`: sub KPI P/E.
- `Thep/index.html`: hero tagline, th-60 chart-sub + lưu ý.
- `data/steel/policy.json` + `data/steel-policy.js` (builder): insight 1.1, 3.2, pitfall 3.1, 3.2.
- `research-audit/mapping/steel.json`, `content/Thep.md`, công cụ `tools/th_*.py`.
Đối chiếu số: 781.078,9 / 636.188,8 (rebar-monitor pub_inv 10T); crude_vn 22.607,7 / 18.218,9 (steel-public-data); steel-financials HPG 170.274 / 23.582.

## Logic kinh tế đã hiệu chỉnh
Pha sản lượng không còn gợi ý là chu kỳ lợi nhuận; ore/coal/spread không còn khẳng định dẫn trước biên; "chạm mục tiêu 2030" sửa theo số; P/E cổ phiếu chu kỳ kèm cảnh báo.

## Kiểm thử
node --check 4 file JS OK; pytest test_steel_policy, test_sector_cycle_build, test_cycle_engine, test_cycle_research: 98 passed; builder --check OK. Playwright 1440x900 cổng 8934: lỗi console/pageerror trước = 0, sau = 0. Đếm chart mỗi tab trước = sau (Tổng quan 4c+2s, Bức tranh 32c, Tài chính 42c+1s, Chu kỳ 17c+1s, Chủ đề nóng 0). th-rb-21v chế độ Tháng kết thúc T6/26; `CycleLink.locate` đúng 5/5. Ảnh: shots/Thep-before-*.png, Thep-after-*.png (chỉ tab Bức tranh/Chu kỳ ở màn đầu).

## Handoff
- sector-cycle.js (chung): hiển thị ghi chú pha-sản-lượng cạnh verdict (TH-02), headline npat_yoy ex-HPG (TH-03), divergence giá cổ phiếu vs LNST (TH-19).
- Engine/kiểm định: target ex-HPG, hạ role ore/coal (TH-03, TH-04).
- data/consensus-steel.js + sector-consensus.js (chung): lọc báo cáo sau Q3, nhãn dự báo (TH-12).
- valuation-history-chart.js (chung): marker N/M (TH-20).
- Chạy `prepare_release.py` cuối đợt để cập nhật `?v=`; chạy lại `sector_cycle_research.py steel`.
- Quyết định chốt: phiên bản NSO (TH-01), chuỗi than (TH-06), thép thô policy vs Wi (TH-09).
- data/sector-assessment/steel.json catalysts rỗng (TH-18).

## Limitation
Không kiểm hình ảnh chi tiết toàn trang; spread HRC chưa thêm; bảng th-60 vẫn hardcode.

## scorecard_after
Nhất quán dữ liệu 10/20 (+2: CONFLICT được ghi rõ, 781/784 giải thích, kỳ cuối đúng; hai NSO/hai than chưa chốt). Logic kinh tế 14/20 (+1: bỏ nhân quả, note kiểm định). Insight 11/20 (không đổi). Tích hợp Bức tranh x Chu kỳ 11/20 (+5: source_chart 5/6 định vị được trong DOM; UI link chờ agent khác). Quant 6/10, Viz 4/5 (+1: đơn vị/spanGaps th-cn-16, T4-T6 hiện lại), Liên tab 4/5. Tổng 60/100.


## Vòng 3

- TH-12: skip một phần. Cần lọc báo cáo sau Q3 trong data/consensus-steel.js (dữ liệu dựng chung, không thuộc phạm vi). Đã sửa nhãn mốc vẽ ở `Thep/app/sector-consensus.js` (cùng thay đổi như XD-20).
- TH-18, TH-19, TH-20, TH-02/03/04 (phần UI/engine): skip (catalyst-board, sector-cycle.js, valuation-history-chart.js, cycle_engine dùng chung; TH-18 cần nội dung mới).
- TH-01/06/09: skip CONFLICT. Bảng th-60 hardcode: không chuyển sang sinh động (bảng doanh nghiệp, rủi ro mất số).
- Builder chu kỳ steel: `--check` OK.
- Kiểm thử: node --check OK; Playwright 1440x900 cổng 9131 trước/sau: 48 canvas, lỗi console/pageerror 0 -> 0.
