# Báo cáo khoảng trống dữ liệu: inventory và sales (Agent E, 10/12/2026)

Phạm vi: bảng `project_inventory_snapshots` (4 dòng) và `project_sales_metrics` (32 dòng) tạo từ dữ liệu ĐÃ CÓ trong repo
(`data/realestate/manual.json`, khối `observations` của `data/realestate/map/du-lieu-ban-do-bds-dan-dung.json`).
Nguồn mới đặt tên `em-*` nằm ở `staging/data_sources_agentE.json`. Không dùng số Wi cho bảng này (chưa có số Wi nào trong repo ở cấp dự án).
Lệnh cào: xem `SCRAPE_PROMPTS.md`.

Ký hiệu: **A** = có số actual do doanh nghiệp công bố · **E** = chỉ có ước tính/dự phóng CTCK (estimate/forecast) · **P** = chỉ có proxy khác khái niệm (không được dùng thay) · **—** = thiếu hoàn toàn.
Hầu hết số "có" ở cấp CÔNG TY, nguồn thứ cấp (báo/CTCK); cấp DỰ ÁN gần như trống.

## Ma trận ticker ưu tiên

| Ticker | units_launched | units_sold | units_remaining | presales_bn | handover | unbilled_bn | ASP | tiền SDĐ | tọa độ | mốc pháp lý |
|---|---|---|---|---|---|---|---|---|---|---|
| VHM | — | — | — | A: 9T/26 219,6 nghìn tỷ, Q3 71,5, FY25 205,3; E: plan 26. Thiếu chuỗi quý 2022-Q2/26 (H1/26 148.104 chưa có URL) | — (số căn/giá trị bàn giao từng dự án) | A: cuối 9/26 185,6 nghìn tỷ (thiếu chuỗi, thiếu theo dự án) | — | — | — | — |
| NVL | E: "hơn 2.100 sẵn sàng bán" (kế hoạch) | A: 218 căn 9T/26, 19 căn Q3 | — | — NVL không công bố tỷ đồng; E: Vietcap FY25/26 | A: 9T/26 cấp cụm (Aqua City 267, Hồ Tràm 31, Phan Thiết 19), lũy kế 12/25 (3 dự án) | — (227 nghìn tỷ Q1/26 là "giá trị đã giới thiệu", ẩn, không phải unbilled) | — | — | — | — |
| KDH | — | — (Gladia ~500 căn, ~90%: chưa trích được bài gốc) | — | E: Shinhan H1/26 300 tỷ; Vietcap FY25 6.000 (mâu thuẫn VDSC ~4.900). KDH không công bố định kỳ | — | P: người mua trả trước 1,86 nghìn tỷ Q3/26 | — | — | — | — |
| NLG | — | — | — | A: 9T/26 5.726, Q3 647, FY25 11.855, plan 26 23.460 (nguồn cộng đồng/báo; thiếu IR gốc). Thiếu quý 2022-Q2/26 | — | A: ~13.000 tỷ cuối 9/26 (Southgate ~7.800; chưa có hồ sơ Southgate trong bản đồ) | — | — | — | — |
| DXG | — | E: The Privé >1.500 căn lũy kế 1H/26 (~60%) | — | E: Vietcap The Privé FY25 10.800. Không có số DXG công bố | — | P: người mua trả trước 9.057 tỷ | — | — | — | — |
| PDR | — | — | — | — 2026 chủ yếu chuyển nhượng dự án/bán sỉ; E: dự phóng 2027 (239 CMT8 5.222, Poulo Condor 2.211) | — | P: người mua trả trước 5.812 tỷ (chủ yếu The EverRich 2, giao dịch chuyển nhượng) | — | — | — | — |
| DIG | — | — | — | — | — | P: người mua trả trước 2.464 tỷ | — | — | — | — |

## Ma trận các mã còn lại

| Ticker | Đã có | Thiếu |
|---|---|---|
| TCH | E: tiền thu BĐS Q2 FY26 835,7 tỷ; unbilled >10.000 tỷ (SHS); presales NĐTC25 ~9.000, dự phóng NĐTC26 9.200 (VDSC). Niên độ 01/04 | Số công ty công bố (presales, số căn, ASP); handover New City II; toàn bộ tọa độ, SDĐ, mốc pháp lý |
| CEO | P: người mua trả trước 483 tỷ | Mọi chỉ tiêu bán hàng/tồn kho (dự án nghỉ dưỡng, bàn giao chậm) |
| AGG | Chỉ tỷ lệ tiêu thụ The Gió Riverside 88%/2.640 sản phẩm tại 5/2026 (không lưu vì mốc tháng không khớp kỳ quý; QA `published >= cuối kỳ`); P: người mua trả trước >3.600 tỷ | Doanh số ký bán, số căn đã bán theo quý, ASP, doanh số chưa ghi nhận |
| NTL | Số căn NOXH đủ điều kiện bán 850 (không phải đã bán), 556 hồ sơ đủ điều kiện đợt 1; không có doanh thu BĐS 2025-2026 | Doanh số, tồn kho; NO11 Dịch Vọng chưa mở bán (kế hoạch Q1/2027) |
| HDC, HDG, VPI, TAL, KOS, NRC, SCR, LDG, DPG, NBB | NBB Garden III 2.747 căn hộ + 21 shophouse (quy mô sản phẩm, thuộc bảng projects, không phải tồn kho) | Toàn bộ 10 chỉ tiêu ở cấp dự án và công ty |

## Khoảng trống chung (mọi ticker)

1. **Tọa độ**: toàn bộ 110 hồ sơ bản đồ ở mức `province_only`, lat/lon null. Cần OSM/Wikidata/trang chủ đầu tư (prompt P6). Dự án lớn nên có polygon/điểm OSM trước (Vinhomes Ocean Park/Grand Park/Smart City, Aqua City, Waterpoint, Izumi, Mizuki).
2. **Mốc pháp lý** (1/500, giao đất, tiền SDĐ, đủ điều kiện bán, sổ hồng): chưa có bảng cấu trúc. Chỉ có nhãn trạng thái. Prompt P5.
3. **Tiền sử dụng đất đã nộp/còn nợ** (`land_levy_paid_bn`): chưa có dòng nào, kể cả HDC (nguồn `HDC_INFO` mới chỉ là thông báo làm rõ nghĩa vụ thuế, chưa trích số). Prompt P4.
4. **ASP (triệu đồng/m²)**: chưa có số nào. Đa số công ty chỉ nêu trong bản tin nhà đầu tư/CBTT mở bán. Prompt P2.
5. **Chuỗi theo quý 2022-Q3/2026**: hầu như chỉ có điểm cuối kỳ (9T/26, Q3/26, FY25). Cần quý từng kỳ: cào lại bản tin nhà đầu tư từng quý (P1).
6. **Tách đặt cọc/HĐMB/bàn giao/ghi nhận**: các số presales hiện có đều `sale_basis = null` (nguồn không tách). Cần xác minh trong bản tin gốc.
7. **Nguồn thứ cấp**: nhiều dòng dẫn báo/bài cộng đồng 24hmoney (VHM Q3, NLG Q3 và backlog), thông cáo gốc VHM trả 403. Cần thay bằng earnings presentation/IR chính thức (P1).
8. **Người mua trả trước ≠ unbilled**: 6 ticker chỉ có số người mua trả trước (KDH, DXG, PDR, DIG, CEO, AGG). Số này nên lấy từ BCĐKT trong `company_financials` (`buyer_prepay_bn`), không đưa vào `unbilled_bn`.
9. **Số bàn giao NVL không có quote/page**: 3 dòng lũy kế + 6 dòng 9T/26 lấy từ bản đồ, `quote = null`, chỉ có cảnh báo QA. Prompt P3 cần mở lại trang IR và điền.
10. Cặp số không dùng được vì thiếu quote/URL mở được (đã ghi trong `note`): VHM H1/26 148.104 tỷ; VHM unbilled cuối Q2 196.813 tỷ và cuối 2025 186,4 nghìn tỷ; NLG H1/26 5.079 tỷ, guidance 16.400 tỷ; DXG forecast 11,7 nghìn tỷ (Vietcap), MBS 12.250 tỷ; KDH VDSC 5.572 tỷ; TCH Q1 FY26 635,4 và 6T 1.471,1 tỷ.

## Mâu thuẫn nguồn cần người dùng quyết

- KDH FY2025 presales: Vietcap 6.000 tỷ vs VDSC (ngầm định ~4.900). Cả hai là estimate. Chưa có số KDH công bố.
- DXG FY2025: Vietcap 10.800 tỷ (The Privé) vs MBS (ngầm định ~9.400 tỷ).
- AGG tổng doanh thu The Gió Riverside: 9.500 tỷ (24hmoney/stockbiz) vs 5.500 tỷ (nhadautu).
