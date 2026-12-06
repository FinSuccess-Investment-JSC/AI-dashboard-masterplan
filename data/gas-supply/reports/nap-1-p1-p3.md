# NẠP-1: đối chiếu và nạp dòng P1–P3 của CSV do AI khác thu thập (06/12/2026)

File gốc: `data/raw/gas-supply/external-ai/vietnam_gas_lng_P1_P7_2026-12-06.csv` (gitignored). Mỗi dòng A-rated được đối chiếu với nguồn gốc; không có dòng nào nạp chỉ vì CSV ghi "A".

## Đã nạp (đối chiếu được)
| Dòng CSV | Cách đối chiếu | Dataset |
|---|---|---|
| GIIGNL VN 2024 = 0,3 Mt | PDF GIIGNL 2025 tr.13 (văn bản) và tr.16 (bảng): "Vietnam imported 0.3 MT (+0.2 MT vs 2023)" | lng_imports_thirdparty (đã có từ trước; bổ sung trang tr.16 trong báo cáo) |
| GIIGNL VN 2025 = 0,5 Mt | PDF GIIGNL 2026 PDF tr.9 (in 15): hàng Vietnam 0,5, +0,2 so 2024 (khớp 0,3) | lng_imports_thirdparty, vn_total |
| Ma trận GIIGNL 2025: Brunei 0,1; Malaysia 0,2; Qatar 0,1; Russia Asia 0,1 | PDF GIIGNL 2026 tr.11, ánh xạ cột theo toạ độ chữ trong PDF: Brunei, Malaysia, Qatar, Russia Asia đúng; Asia Pacific Basin 0,4 = 0,1+0,2+0,1; tổng 0,5 | lng_imports_thirdparty, metric lng_import_volume_giignl_by_origin (4 dòng). Dòng "Middle East Basin 0,1" là nhóm của Qatar, không cộng |
| WITS/Comtrade năm: Qatar 2024 (333,379 kt; 189,98 triệu USD), Indonesia 2024 (131,173 kt; 99,29), Brunei 2024 (130,170 kt; 88,84), Malaysia 2025 (154,058 kt; 80,92), Brunei 2025 (58,481 kt; 33,54) | Tải trang WITS, đọc bảng đúng 5 hàng. Indonesia 2024 = dòng tháng 2024-05 (131,173) và Malaysia 2025 = tổng 3 tháng đã có (56,302+64,265+33,491=154,058) | lng_mirror_exports, source_id wits_comtrade_annual (10 dòng, series năm riêng) |
| Chuyến Al Jassasiya 11/04/2024 (~70.000 t, Qatar), Hoegh Gandria 29/04/2024 (~60.000 t, Malaysia), Point Fortin 13/05/2024 (~60.000 t, Indonesia), AMANI 12/06/2024 (~70.000 t, Brunei) | pvgas.com.vn trả 403 (Cloudflare), không vượt chặn; đối chiếu qua lngprime.com, PV GAS EN, lngindustry.com. AMANI chỉ xác minh qua lngprime (thứ tự "chuyến 5" và năm chưa mở được trang PV GAS) | lng_confirmed_receipts (4 dòng event, ghi "gần/khoảng" trong note) |

## Không nạp (lý do)
- **PV GAS LNG "52 chuyến năm 2026" và "1,53 tỷ Sm³ ≈ 57 triệu MMBtu ước 2026"** (ngày 03/12/2026): trang gốc 403, tìm kiếm không thấy bài nào. 52 chuyến vô lý so với tin đã có (3 chuyến đến 8/4; 354 kt 6T/2026). Số 1,53 tỷ Sm³ nghe hợp lý (≈1,1 Mt) nhưng không có nguồn xác minh.
- **PV GAS "nhập khẩu hơn 500 triệu m³ 2025"**: đã có sẵn (lng_imported_annual_mm3, cận dưới); search xác nhận lại câu của Tổng giám đốc. Không tạo bản sao.
- **Lô Maran Gas Achilles 10/07/2023**: đã có (kỳ 10–18/07/2023), không thêm.
- **123 kt lũy kế đến 8/4/2026**: đã có.
- **LNG tái hóa 150 triệu Sm³ 5T/2025**: đã có; không đối chiếu lại.
- **Dòng "KHÔNG CÓ"** (nhập khẩu HS 271111 theo reporter Việt Nam 2024+, danh mục chuyến đầy đủ, sendout theo kho/khách hàng): giữ nguyên là thiếu.

## Lệch nguồn / lưu ý
- CSV ghi GIIGNL 2024 ở "trang 16" của báo cáo 2025 — đúng (số 0,3 nằm ở bảng tr.16, và trong văn bản tr.13).
- GIIGNL 2025 ghi Qatar 0,1 Mt trong khi WITS 2025 không có hàng Qatar (WITS chỉ liệt kê Malaysia và Brunei): hai cơ sở khác nhau (GIIGNL tính LNG nhận theo nguồn cung, WITS theo khai báo xuất khẩu); không điều hoà, không cộng.
- Ngày xuất bản GIIGNL 2026 chưa xác định (publication_date để null).

## Cập nhật
- Bán tự động: GIIGNL (thêm vào FACTS/ORIGINS), lô tàu PV GAS (EVENTS). Tự động: `python scripts/gas_supply/lng_mirror.py --wits-only`.
- Chưa chạy build_bundle.py/build_registry.py (agent điều phối chạy).
