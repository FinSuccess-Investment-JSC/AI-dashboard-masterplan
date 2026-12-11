# Hang-khong - thay đổi đợt 2 (11/12/2026)

## Finding -> trạng thái
| Finding | Trạng thái | Ghi chú |
|---|---|---|
| HK-01 Long Thành mâu thuẫn | fixed | data/aviation/policy.json hk-cs-03: giữ số 5/10 (kèm ngày), thêm cập nhật 25/11 (88,63%, 76.953,8 tỷ, giải ngân 57%, không hoàn thành trong 2026; 24/12 là kế hoạch 30/10, chưa xác nhận); thêm dòng + nguồn |
| HK-02 thị phần QT hãng Việt | fixed | hk-t2: 41,4% -> cùng kỳ 6T 41,7% -> 36,6%; cả năm 2025 41,6% (19,4/46,6); số tính động từ obs |
| HK-03 "nhiên liệu gấp đôi" | fixed | hk-t1: tiêu đề trung tính; T11/2026 3,80 (+68,2%), đỉnh T10 4,48 (2,1x), ngày 08/12 2,96 (-34,0% so TB T10); IATA 154,76 (+71,9% so cùng kỳ); tự cập nhật từ AVIATION_DATA. policy 1.1 thêm tuần 20/11 |
| HK-04 hai định nghĩa LNST | fixed (ghi chú) | Tooltip KPI + mục phương pháp Tài chính ngành nêu rõ hợp nhất vs cổ đông mẹ; CONFIG chu kỳ có limitation tương ứng. Không đổi số (hai cơ sở đều đúng định nghĩa) |
| HK-05 ROE x P/B | fixed | aviation-listed.js: ROE = LNST mẹ TTM / VCSH mẹ (VCSH - NCI) bình quân, cùng cơ sở P/B; thiếu một vế thì null |
| HK-06 P/B trung vị méo | fixed | P/B trung vị 5N hiển thị N/M khi VCSH mẹ <= 0 trong cửa sổ; số gốc giữ ở tooltip |
| HK-07 chu kỳ không link chart gốc | fixed (config) | source_chart + transform_note cho 6/7 chỉ báo; brent không có chart gốc (IATA Brent trang là chuỗi khác); builder/cycle-link do điều phối viên |
| HK-08 raw NSO lỗi, đơn vị trộn | fixed | build_aviation_data.py: bỏ 7 điểm lỗi (air_pax 4, air_paxkm 1, air_freight 2) -> thiếu = không vẽ; nhân 1000 mốc cũ của visitors/tourists để cùng đơn vị lượt |
| HK-09 nhãn leading | fixed | visitors_air leading -> coincident (lag 0 theo kiểm định); jet fuel giữ leading theo cơ chế chi phí, note nêu kiểm định chưa supported |
| HK-10 phân kỳ pha khối lượng vs biên | partial | limitation thêm vào CONFIG (pha khối lượng, regime down là dấu gia tốc); không đổi thuật toán pha |
| HK-11 backtest pha | not-fixed | Thuộc engine dùng chung, cần thêm sự kiện; handoff |
| HK-12 LNST rổ bị HVN chi phối | partial | limitation nêu HVN ~1/2 LNST quý |
| HK-13 consensus HVN dải rộng | not-fixed | cần xử lý ở build_aviation_valuation/consensus (dùng chung pipeline định giá), handoff |
| HK-14 ACV npat_parent > hợp nhất, HVN Q2 3 số | not-fixed | CONFLICT chưa có căn cứ chọn, giữ nguyên |
| HK-15 fuel chỉ từ 2025-01 | fixed | aviation-config.js `fromFuel: '2018-01'`, pkg-dashboard.js: fuel vẽ từ 1/2018; tỷ giá giữ từ 2025-01 (chuỗi chỉ có từ 2025) |
| HK-16..19 (P2) | not-fixed | cự ly bình quân/vintage cần dữ liệu mới; NCT 8 vs 7 mã ghi trong phương pháp sẵn |

## File đã sửa
Hang-khong/index.html; Hang-khong/app/aviation-config.js, aviation-finance.js, aviation-listed.js, pkg-dashboard.js; data/aviation/policy.json (+ aviation-policy.js); data/aviation-data.json/.js (qua build_aviation_data.py); scripts/build_aviation_data.py; scripts/cycle_configs/aviation.py; data/cycle/aviation*.json|js (qua builder: chạy lại cho kết quả "unchanged"). Mapping: research-audit/mapping/aviation.json (7 chỉ báo, verdict/lag/p_adj sao chép từ validation). Content log: research-audit/content/Hang-khong.md.
Bản chép sector-cycle.js, valuation-backtest.js, sector-cycle.css, cycle-link.js trong Hang-khong/app là file dùng chung do điều phối viên/agent khác đồng bộ, không thuộc phạm vi.

## Kiểm thử
- node --check 4 file JS: ok. pytest test_aviation_domshare/passengers/policy + test_cycle_aviation: 24 passed.
- sector_cycle_build.py aviation: "unchanged" (md5 JSON/JS khớp).
- Playwright 1440x900, cổng 8941: không console error/pageerror (trước và sau). Số canvas/svg: mt1 3/34, mt2 31/69, mt14 44/140, mt15 15/86, mt7 0/0, bằng trước khi sửa. Ảnh: research-audit/shots/Hang-khong-before-*.png, after-*.png.
- Chưa tự kiểm bằng mắt nội dung ảnh after từng chart ngoài số đếm.

## Handoff
- Backtest pha thêm sự kiện, survivorship (HK-11): engine chu kỳ.
- Consensus LNST 2026F HVN dải 7,7 lần (HK-13): pipeline định giá chung.
- Điều phối viên: build lại chu kỳ để chép source_chart/transform_note sau khi cycle-link xong; chạy sector_cycle_research.py cuối đợt.
- CONFLICT HK-14 (ACV 2026Q3 npat_parent vs hợp nhất; HVN Q2/2026 -606/-663/-792): cần nguồn chốt.

## Limitation
Không thu thập dữ liệu mới. Thị phần hk-t2 phụ thuộc obs Cục HK trong repo. Fuel 2018-2024 vẽ từ chuỗi EIA sẵn có; tỷ giá vẫn chỉ từ 2025.

## scorecard_after (không nâng ở mục chưa sửa)
Nhất quán dữ liệu 16/20 (P0 HK-01..04 sửa; HK-13/14 còn); Logic kinh tế 14/20 (nhãn role, ROE/P-B cùng cơ sở; pha khối lượng vs biên mới ghi limitation); Insight 11/20 (không đổi); Tích hợp 12/20 (source_chart đã khai, chờ builder/cycle-link); Quant 5/10; Viz 5/5 (fuel đủ lịch sử); Cross-tab 4/5. Tổng 67/100.

## Vòng 3
- Không có mục nào trong phạm vi sở hữu còn làm được: HK-10/11/13 (engine, định giá chung), HK-14 CONFLICT, HK-16..19 cần dữ liệu mới = skip. HK-15 đã xong ở đợt 2 (`fromFuel: '2018-01'`).
- Kiểm thử: Playwright cổng 9146, chart 95 -> 95, lỗi console 0 -> 0; pytest test_aviation_policy, test_cycle_aviation đạt. Không đổi file.
