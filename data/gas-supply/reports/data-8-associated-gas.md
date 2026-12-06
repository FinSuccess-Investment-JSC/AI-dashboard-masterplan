# DATA-8 — Khí đồng hành vs khí mỏ khí (06/12/2026)

**Kết luận:** không có nguồn công khai nào chia khí trong nước thành khí đồng hành / khí mỏ khí theo tháng, quý hoặc năm. Chỉ nạp được 3 mốc sản lượng LŨY KẾ. Không suy ngược, không lấy hiệu giữa các mốc.

## Dataset `gas_associated_vs_nonassociated` (3 observations, frequency `cumulative_to_date`)
| metric_id | asset_id | Mốc | Giá trị | Nguồn |
|---|---|---|---|---|
| associated_gas_cumulative_collected | vsp | 2017-10-01 | 50 tỷ m³ (thu gom + xử lý, gồm gaslift và đưa về bờ; khí đồng hành Cửu Long + Lô 04-3) | Báo Đầu tư 02/10/2017 |
| associated_gas_cumulative_delivered_onshore | vsp | 2017-10-01 | trên 32 tỷ m³ (cận dưới, tập con của dòng trên, không cộng) | Báo Đầu tư 02/10/2017 |
| non_associated_gas_cumulative_commercial | field_hai_thach_moc_tinh | 2025-12-08 | 20 tỷ m³ thương phẩm | Thương hiệu & Công luận 09/12/2025 (BIENDONG POC) |

Data status: Reported actual. File gốc: `data/raw/gas-supply/associated/`. Script `scripts/gas_supply/associated_gas.py` chỉ phát hành bản ghi khi chuỗi chứng minh còn nguyên văn trong bản lưu. Registry: `registry/associated_gas.json`. Đã chạy lại `build_registry.py` và `build_bundle.py`.

## Gợi ý cho agent giao diện
- 3 điểm lũy kế không đủ để vẽ chart theo kỳ; chỉ hiển thị dạng thẻ KPI "mốc lũy kế" có nhãn kỳ + nguồn (hoặc ẩn). Không vẽ cột, không nối đường.
- Khí đồng hành theo kỳ duy nhất có sẵn: dataset `vsp_gas`, metric `vsp_associated_gas_block09_1_onshore` (năm 2024 = 149,5 triệu m³, Lô 09-1; tập con của khí Vietsovpetro đưa về bờ).
- Không cộng Hải Thạch – Mộc Tinh với số Vietsovpetro; không gộp với NSO khí thiên nhiên.
- Nhãn tiếng Việt gợi ý: "Khí đồng hành" / "Khí mỏ khí (không đồng hành)".

## Đã thử, không có số
- Petrovietnam/PVN, Bộ Công Thương: chỉ tổng khí về bờ (35,21 tỷ m³ 2021–2025; 4,82 tỷ m³ 9T/2026), không chia loại khí.
- PV GAS (Dinh Cố, GPP Cà Mau, hệ thống Nam Côn Sơn): chỉ số lũy kế/mốc vận chuyển toàn hệ thống (ví dụ Nam Côn Sơn 110 tỷ m³ đến 08/2025), không chia khí đồng hành/khí mỏ; pvgas.com.vn trả 403.
- Báo cáo thường niên PVN/PVS/PVD/PV GAS/PGV: không tìm được bản công khai có phân tách.
- WiData: chỉ có IIP khai thác dầu thô + khí đốt tự nhiên (gộp, % YoY), không có khối lượng chia loại.
- Giàn nén khí mỏ Rồng (mốc 5 tỷ m³, VietnamPlus): trang tải về không đọc được chuỗi số, không nạp.
- Dinh Cố 44,9 tỷ m³ khí ẩm lũy kế: chỉ thấy trong tóm tắt tìm kiếm, chưa mở nguồn gốc, và là khí hỗn hợp Cửu Long + Nam Côn Sơn nên không phải số phân tách, không nạp.

## Cần để có chuỗi thật
Số liệu nội bộ/đăng ký của PVN (báo cáo sản xuất theo mỏ), PV GAS (khí tiếp nhận theo nguồn), hoặc dữ liệu thương mại cấp mỏ (Rystad/WoodMac) — nằm ngoài nguồn công khai.
