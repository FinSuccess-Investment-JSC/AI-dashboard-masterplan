# O-to-xe-may: thay đổi đợt 2 (11/12/2026)

Phạm vi sở hữu. Tiếp nối agent bị ngắt: giữ phần đã đúng (đã kiểm từng diff), hoàn thiện F10/F11/F16/F18, mapping, content log, kiểm thử.

## Trạng thái finding
| ID | Trạng thái | Ghi chú |
|---|---|---|
| F01 P0 | partial | Thêm dòng đối chiếu cố định trong notes Chu kỳ (động từ auto-sales.json): YoY 3T đến T9/2026 CKD -12,3%, VAMA công bố +6,6%, Hyundai TC -10,8%, VinFast +80,5%, tổng 3 nguồn +24,8%. Nhãn pha vẫn do CKD (engine dùng chung, không sửa); chỉ báo phụ VinFast/reported chưa thêm (cần chạy lại validation, ngoài quyền) |
| F02 P0 | partial | chAutoPE insight tách P/E rổ HAX+SVC và nêu P/E rổ ngành gồm VEA. Chưa thêm ghi chú VEA 89,8% lên thẻ v2-hero và chưa thêm backtest rổ đại lý (file valuation-backtest.js/engine dùng chung) -> handoff |
| F03 P0 | fixed | KPI LNST đại lý TTM: 333,7 -> 192,5 tỷ (npat_parent), nhãn nêu cổ đông mẹ |
| F04 P1 | partial | Nhãn nguồn SRC.cq sửa khớp file. 31 ô lệch giữa company-quarterly và auto-financials: CONFLICT, không chọn (company-quarterly là file dùng chung) -> handoff |
| F05 P1 | partial | Thêm note kiểm định: LNST nhóm do VEA chi phối. Chưa có validation tập đại lý -> handoff (engine) |
| F06 P1 | not-fixed | Luật nhãn pha ở engine dùng chung (cycle_engine.py) |
| F07 P1 | fixed (phần config) | source_chart + transform_note cho 5/8 chỉ báo; 3 chỉ báo còn lại không có chart gốc (lý do trong mapping). Builder chưa chép trường (agent cyclelink) |
| F08 P1 | partial | Note "giả thuyết, chưa kiểm chứng" cho NK/tín dụng/lãi suất; covid_shock stress trong config; builder `unchanged` nên chưa thấy sensitivity ở output (cần engine hỗ trợ) |
| F09 P1 | not-fixed | UI sector-cycle.js dùng chung |
| F10 P1 | fixed | spk-vamm động; carTiles/chCarMix là cấu hình chết (không host) đã gỡ; chAutoPlan 6T -> động; oto-t1 VinFast: giữ cả 177.697 (VOV) và 181.482 (data), ghi CONFLICT |
| F11 P1 | partial | Bỏ mũi tên không số; số HAX 9T động ở chAutoPlan. Tồn kho và lãi vay chưa thêm (cần chart/dữ liệu riêng) |
| F12 P1 | fixed | Hai insight thay bằng câu số động (biên gộp TTM, SVC vs CKD) |
| F13 P1 | partial | Ghi chú KPI NK dùng chuỗi Hải quan khác; CONFLICT giữ cả hai |
| F14 P1 | partial | outlook imp thẻ 3 sửa; thêm mốc TTĐB 01/2026. Đánh giá ngành/consensus không có dữ liệu trong repo |
| F15 P1 | fixed | Timeline thêm TTĐB 01/2026, ghi chú method cập nhật |
| F16 P2 | fixed | news.json ev1 thêm nền MoM/YoY (số đối chiếu data) |
| F17 P2 | fixed | Cờ đếm trùng Hyundai nhập khẩu trên KPI tổng hợp |
| F18 P2 | partial | mEv ghi chú số điểm ít; chart giữ nguyên |
| F19 P2 | not-fixed | Cần sửa sơ đồ chuỗi; mở rộng rổ cần dữ liệu mới |
| F20 P2 | not-fixed | sector-cycle.js dùng chung |
| F21 P2 | partial | Ghi chú phạm vi HAX từ Q2/2026 ở nguồn chart oto-113 và method oto-06; marker trên chart chưa thêm |
| F22 P2 | not-fixed | data/consensus-auto.js dùng chung |

## Thay đổi file
- O-to-xe-may/app/auto-config.js, auto-sales.js, outlook-config.js, pkg-dashboard.js, moto-sales.js, index.html: xem `content/O-to-xe-may.md` (nguyên văn cũ -> mới).
- scripts/cycle_configs/auto.py: source_chart/transform_note (5 chỉ báo), notes, `_recon_note`, covid_shock stress; chạy `sector_cycle_build.py auto` = unchanged (data/cycle/auto.json|js đã đồng bộ).
- data/auto/news.json (+ data/auto-news.js dựng lại bằng build_auto_news.py).
- research-audit/mapping/auto.json (8 chỉ báo, verdict/lag/p_adj sao chép từ validation).
- Bản chép sector-cycle.js/css, cycle-link.js, valuation-backtest.js trong O-to-xe-may/app do agent cyclelink/quant sửa, không thuộc phần tôi.

## Số liệu đã đối chiếu (trước -> sau)
LNST đại lý TTM 333,7 -> 192,5 tỷ (Σ npat_parent); VinFast 9T 177.697 (hardcode VOV) vs 181.482 (Σ data) giữ cả hai; VAMA 9T 282.029 khớp; ev1 YoY: 28.957/37.910 -23,6%, CKD 12.753/17.129 -25,5%, CBU 16.204/20.781 -22,0%.

## Kiểm thử
node --check 5 file JS sửa: ok. pytest tests/test_auto_policy.py test_cycle_auto.py test_moto_data.py: 18 passed. Playwright 1440x900, cổng 8944 vs HEAD cổng 8945: console/pageerror 0 trước và sau. Số canvas/svg mỗi tab trước = sau (mt1 0/31, mt2 12/46, mt14 44/140, mt15 15/92, mt7 0/0). Ảnh: research-audit/shots/O-to-xe-may-{before,after}-*.png. Công cụ: research-audit/tools/oto_measure.py.

## Handoff
- Điều phối viên: build lại `auto` sau khi builder chép source_chart; chạy sector_cycle_research.py.
- Engine/valuation dùng chung: nhãn pha khi g3 vượt deadband (F06); verdict backtest pha (F09); outlier dịch mức (F20); validation/backtest rổ đại lý HAX,SVC,CTF (F02, F05); ghi chú VEA 89,8% ở thẻ v2-hero; marker 2026Q2 trên oto-06/113.
- data/company-quarterly.json vs data/auto-financials.json lệch 31 ô (CONFLICT); data/consensus-auto.js pb_series nhảy (F22).

## Scorecard sau (không nâng khi chưa sửa)
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 11/20 | 14 | KPI LNST 192,5 khớp npat_parent; hardcode 6T/9T thành động; ev1 nền rõ; còn 31 ô lệch, 2 chuỗi NK |
| Logic kinh tế | 12/20 | 14 | Câu quan sát có số động; đối chiếu CKD vs tổng; pha vẫn bỏ 44% thị trường |
| Insight đầu tư | 10/20 | 11 | Biên gộp/doanh thu có số; vẫn thiếu ASP/consensus/forward |
| Tích hợp | 6/20 | 9 | source_chart 5/8 chỉ báo + mapping; UI liên kết do agent khác, chưa build |
| Quant | 6/10 | 6 | Không đổi engine; thêm ghi chú giả thuyết |
| Viz | 4/5 | 4 | Chạy trình duyệt: 0 lỗi, chart đủ |
| Cross-tab | 3/5 | 4 | oto-t1 giữ cả hai số VinFast, HAX số khớp chAutoPlan |
| Tổng | 52 | 62 | |

## Vòng 3
- F19 (một phần, done): tooltip sơ đồ chuỗi của DRC, CSM, SRC, PAC thêm "chưa có số tài chính trong rổ theo dõi (rổ gồm HAX, SVC, CTF, TMT, VEA)" (O-to-xe-may/app/auto-chain-data.js). Không mở rộng rổ (cần dữ liệu mới).
- skip: F21 marker trên chart (đã có ghi chú phạm vi HAX ở method), F04 CONFLICT, F06/F09/F20/F22/F02/F05 file chung.
- Kiểm thử: node --check đạt; Playwright cổng 9148, chart 75 -> 75, lỗi 0 -> 0; pytest test_auto_policy, test_cycle_auto đạt.
