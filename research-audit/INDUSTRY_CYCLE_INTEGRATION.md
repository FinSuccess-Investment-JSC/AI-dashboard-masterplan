# INDUSTRY CYCLE × BỨC TRANH NGÀNH — tích hợp (11/12/2026)

Thiết kế: `LINK_DESIGN.md`. Mapping nội bộ đầy đủ (driver → chart gốc → dataset → transformation → chỉ báo → earnings → backtest, kèm lý do, độ trễ, hạn chế): `INDICATOR_MAPPING.json` (gộp `mapping/<key>.json`).

## Cơ chế đã triển khai

- Dữ liệu: `indicators[].source_chart` `{el|block, tab, sub, label, page}` (một hoặc mảng) + `transform_note`, khai trong `scripts/cycle_configs/<key>.py`; builder `sector_cycle_build.py` chép sang `data/cycle/<key>.json`. Ghép nhanh không tính lại: `python -X utf8 scripts/cycle_link_merge.py <key> [--check]`.
- UI: `assets/cycle-link.js` (nạp động từ `sector-cycle.js` / `power-cycle.js`, không sửa index.html).
  - Chu kỳ → Bức tranh: liên kết nhỏ "Xem chart gốc" ở dòng nguồn của thẻ chỉ báo; mở đúng tab/sub-tab (suy từ DOM), cuộn, nháy `fs-flash`. Deep link `?chart=<id>&from=cy#<tab>`.
  - Bức tranh → Chu kỳ: card chart gốc nhận liên kết "Chu kỳ ngành" → `?cy=<view>&ind=<id>#<tab chu kỳ>`, tự đổi phân ngành, mở nhóm gập.
  - Giữ nguyên `#mtN`, `?cy=`, `?asof=`, `?sub=`; Back/Forward hoạt động.
- Điện: bảng `SRC_CHART` trong `Dien/app/power-cycle.js` (8/14 chỉ báo: output, pmax, mix, oni, coal_px, jkm, lng_jp, fmp).
- Đồng bộ gói trang: `python -X utf8 scripts/sync_cycle_link.py [--check]`.
- Kiểm thử: `tests/cycle-link.test.cjs`, `tests/test_cycle_links.py` (mọi id trỏ tới phần tử có thật hoặc khai `dynamic`).

## Độ phủ truy xuất

| Khóa | Truy được / tổng | | Khóa | Truy được / tổng |
|---|---:|---|---|---:|
| agri | 7/7 | | kcn | 4/7 |
| auto | 5/8 | | livestock | 5/7 |
| aviation | 6/7 | | oil | 6/7 |
| bank | 7/7 (trang không nạp) | | pharma | 6/6 |
| beer | 6/7 | | plastic | 4/8 |
| chloralkali | 4/6 | | port | 5/5 |
| construction | 5/6 | | re | 5/8 |
| construction_materials | 7/8 | | retail | 5/6 |
| dairy | 6/7 | | rubber | 7/8 |
| fertilizer | 7/8 | | seafood (Cá tra + Tôm) | 10/10 |
| ship | 5/8 | | steel | 5/6 |
| sugar | 2/6 | | telecom | 5/6 |
| textile | 7/7 | | **Tổng 25 khóa** | **141/176 (80%)** |
| power (Điện) | 8/14 | | | |

Chỉ báo không có chart gốc (35 + 6 Điện): spread/chỉ số tổng hợp chỉ tồn tại trong tab Chu kỳ, hoặc chuỗi khác định nghĩa với chart Bức tranh ngành (lý do từng chỉ báo trong `INDICATOR_MAPPING.json`). Không ép liên kết tới chart khác chuỗi.

## Fundamental cycle ≠ market cycle

- Nhãn tab Chu kỳ: rổ cổ phiếu là "giá điều chỉnh, gồm cổ tức tiền"; benchmark "VN-Index (chỉ số giá, không gồm cổ tức)" — trước đây ghi "price return", làm "vượt VN-Index" nghiêng có lợi cho rổ.
- "Cải thiện/Suy yếu" của Chu kỳ (đà vận hành) tách khỏi "RS cải thiện/RS suy yếu" của Sector Intelligence (giá tương đối tuần).
- Chỉ báo có kỳ cuối quá cũ (>4 tháng với chuỗi tháng, >6 tháng với chuỗi quý) có chip "cũ", không bị bỏ.
- Backtest pha (vbt-3.1): sau khi sửa p-value cho quan sát chồng lấn (mô phỏng H0 cho sai số loại I cũ 17–44%), 0 ô "supported" và 0 ô "contrary" còn lại; walk-forward 50 → 4 supported, 46 "dấu dương, chưa kiểm định". Kết luận trung thực: **chưa có ngành nào có bằng chứng thống kê rằng pha chu kỳ vận hành dự báo được lợi suất vượt trội**; tab Chu kỳ là công cụ đọc trạng thái fundamentals, không phải tín hiệu giao dịch đã kiểm chứng.

## Chưa làm

- Điện dùng ngưỡng pha cố định 1%/1 đ.p., 25 ngành dùng deadband 0,5×MAD (T03) — chờ người dùng quyết có thống nhất không.
- Bank, Bảo hiểm, Chứng khoán: trang nhúng iframe Vercel (repo khác), chưa có tab Chu kỳ.
- Thép/VLXD: vài chart chỉ dựng khi mở tab lần đầu → liên kết "Xem chart gốc" ẩn tới khi đã mở tab (xem HANDOFF_BACKLOG).
