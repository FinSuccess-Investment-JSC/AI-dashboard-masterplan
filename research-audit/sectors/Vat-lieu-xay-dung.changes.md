# Vat-lieu-xay-dung: thay đổi đợt 2 (11/12/2026)

## Đo trước/sau (Playwright 1440x900, cổng 8936)
- Lỗi console/pageerror/reqfail: trước 0, sau 0.
- Số chart (canvas + svg lớn): mt1 0+1, mt2 93, mt14 37, mt7 0, mt15 15; trước = sau.
- Ảnh: shots/Vat-lieu-xay-dung-before-mt1|mt2|mt15.png, ...-after-*.png; số liệu shots/Vat-lieu-xay-dung-before.json, -after.json.
- Test: node --check 4 file JS sửa OK; pytest test_cycle_construction_materials, test_vlxd_assets, test_vlxd_policy, test_construction_policy: pass. Builder `sector_cycle_build.py construction_materials` chạy offline; so JSON cũ: chỉ khác built_at và indicators (thêm source_chart, transform_note, note); views/validation/phases giữ nguyên.

## Finding -> trạng thái
| ID | Trạng thái | Thay đổi |
|---|---|---|
| F01 P0 | fixed (nguồn) / dormant | Hero index.html đổi sang "Giả thuyết" + kết quả kiểm định lấy động từ validation (lag, corr, n, p_adj, verdict). Hero bị research-layout.js (file dùng chung) gỡ lúc chạy nên câu cũ cũng không hiển thị; xác minh trong DOM: không còn "kéo đá ... 1–3 quý". Chưa thêm chart vốn NSNN vào tab Xi măng, Đá (cần dựng chart mới, ngoài phạm vi); liên kết chart gốc qua source_chart xd-asph-dem. |
| F02 P0 | partial | Ghi chú chart xd-20 nêu gãy T4->T5/2025 (17,1 -> 10,0 triệu tấn, -42%, IIP +21,5%, số tính từ chuỗi); insight và 3 KPI (kCem, kCemYtd, bản tin dữ liệu) gắn cờ gãy mức. Chưa tính lại KPI lũy kế chỉ trên tháng cùng định nghĩa: 2025 sau gãy là CONFLICT (hai bản wi/public lệch 2025-11: 17,111 vs 10,223) không có căn cứ chọn, giữ nguyên số. |
| F03 P1 | fixed (phía dữ liệu) | source_chart + transform_note cho 7/8 chỉ báo trong config, builder đã chép vào data/cycle/construction_materials.json; mapping research-audit/mapping/construction_materials.json. credit_construction không có chart gốc trên VLXD (xd-30 chỉ ở trang Xây dựng): bỏ trống. Giao diện liên kết là việc agent cyclelink (ở trang đã thấy nút "Chu kỳ ngành" trên chart). |
| F04 P1 | partial | Ghi chú chart than (xd-cement-coal) nêu ICE cuối tháng từ 12/2024 và chu kỳ dùng World Bank bình quân tháng; transform_note ở config. Chưa vẽ thêm chuỗi WB lên chart (không thêm series ngoài phạm vi). |
| F05 P1 | not-fixed | Role/nhãn "giả thuyết" hiển thị nằm ở sector-cycle.js (file chung) và cycle_engine.py (HAC): handoff. |
| F06 P1 | not-fixed | Cần sửa sector-cycle.js: handoff. |
| F07 P1 | partial | Căn cứ chọn có: data/construction/evidence.json (>130, nội địa 75, XK 37,5). Config chu kỳ đổi theo (120 và 65-70 không nguồn bị bỏ). Insight, policy giữ nguyên. NSO 142,7 (trộn 2 định nghĩa) chưa xử lý. |
| F08 P1 | fixed | data/sector-assessment/materials.json: thêm 4 catalyst có ngày và nguồn (thuế clinker 31/12/2026, giá điện 01/11/2026, CBAM 30/09/2027, đường sắt tốc độ cao 12/2027) lấy từ policy.json/index.html. Chưa điền điểm, luận điểm (editorial, status vẫn "illustration"). CBAM "chứng chỉ từ 01/02/2027" trong audit không có trong policy.json nên dùng mốc 30/09/2027 trong policy. |
| F09 P1 | not-fixed | Khối valuation-backtest gắn ở mt14 (xác minh); dữ liệu data/valuation-backtest/construction.json và scripts chung: handoff. |
| F10 P1 | fixed | chPubInv: `?? 0` -> null (code ngủ ở VLXD; bản chép Xay-dung/app chưa sửa, ngoài phạm vi). |
| F11 P1 | fixed | insight chPubInv dùng tháng thực. Số cứng 643/62,9%/74,1% ở chPubPlan/Race ghi kèm mốc 9T/30-9 trong nguồn (số tài liệu), không đổi. |
| F12 P1 | not-fixed | Hiển thị ex-top/median ở sector-cycle.js: handoff. |
| F13 P1 | not-fixed | Chart tín dụng không có ở VLXD; cờ gãy đã ở config chu kỳ. |
| F14 P2 | partial | Mốc "rà" đổi 11/12/2026 (tag, footer). "Đọc nhanh: —" để nguyên (hero gỡ lúc chạy). hub.json chưa sửa (dữ liệu dùng chung Xây dựng). |
| F15 P2 | fixed | KPI PCB40: ghi quý, n, khoảng min-max, % so quý trước, link về tab Xi măng. |
| F16 P2 | fixed | Tiêu đề giá vùng: "mới nhất Q4/2025, chậm N quý" tính động. |
| F17 P2 | fixed | Hạn chế IIP ghi trong note chỉ báo (config). |
| F18 P2 | fixed | Foot chart Ứng trước/DT có ghi chú riêng cho nhà sản xuất VLXD. |

Sửa thêm: ngày "Kiểm:" trên chart công khai bị hiển thị "2-/-1/2026" (parse sai ISO) -> "10/12/2026".

## Logic kinh tế hiệu chỉnh
- Giả thuyết vốn NSNN dẫn cầu vật liệu: không còn khẳng định độ trễ; kết quả kiểm định hiển thị thay.
- Dư công suất xi măng: dựa số có nguồn (130 vs 75 + 37,5), không dựa lũy kế bị gãy.

## Handoff (điều phối viên)
- sector-cycle.js: nhãn role = giả thuyết (F05), tách chu kỳ sản xuất khỏi tín hiệu thị trường và nêu backtest pha expansion âm (F06), hiển thị LNST ex-VGC/median (F12).
- valuation-backtest: dựng key riêng cho 7 mã vật liệu (F09).
- Xay-dung/app/construction-dashboard.js: cùng sửa F10, F11 và cemBreakNote.
- Chạy lại sector_cycle_research.py cuối đợt; builder chu kỳ đã chạy cho key construction_materials.
- data/construction/hub.json analysis_date (F14).

## Limitation
- Không chạy backtest/cycle_research. Không đối chiếu nguồn ngoài. Chưa kiểm hiển thị liên kết hai chiều (cycle-link do agent khác).

## scorecard_after (điểm tự đánh giá, có bằng chứng)
- data_consistency 13/20 (+2): cờ gãy xi măng ở chart/KPI, công suất thống nhất theo nguồn, nhãn 9T, null thay 0; còn 2 bản wi/public, than 3 định nghĩa.
- economic_logic 14/20 (+2): bỏ khẳng định lag 1-3 quý, thêm kết quả kiểm định.
- investment_insight 11/20 (+2): 4 catalyst có ngày/nguồn; chưa có thesis/điểm.
- integration 12/20 (+4): 7/8 chỉ báo có source_chart, mapping; giao diện do agent khác.
- quant 6/10, viz 3/5, cross_tab 3/5: không đổi (chưa sửa).
- Tổng 62 (từ 52).


## Vòng 3

- F10: đã sửa ở bản chép Xay-dung/app/construction-dashboard.js (chPubInv dùng null, không `?? 0`); không cần thêm.
- F05, F06, F09, F12: skip (sector-cycle.js, valuation-backtest, script/data định giá dùng chung).
- F02 KPI lũy kế (CONFLICT wi vs public 17,111 vs 10,223), F07 NSO 142,7: skip, giữ nguyên.
- F13: skip (không có chart tín dụng ở VLXD). F14 hub.json analysis_date: file dùng chung với Xây dựng, không sửa. F01 chart vốn NSNN ở tab Xi măng: skip (cần chart mới).
- Builder chu kỳ construction_materials: `--check` OK.
- File sửa: không có.
