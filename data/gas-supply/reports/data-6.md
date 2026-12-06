# DATA-6 — LNG vật lý (PV GAS / Petrovietnam)

Chạy: `python scripts/gas_supply/{lng_receipts,lng_regas,lng_terminal,derive_supply}.py` (idempotent). Tài liệu gốc: `data/raw/gas-supply/pvgas-lng/`.

| Dataset | Obs | Kỳ đầu → cuối | Ghi chú |
|---|---|---|---|
| lng_confirmed_receipts | 8 (5 lô + 3 tổng hợp) | 2023-07-18 → 2026-06-07 | Confirmed Receipts, Thị Vải, KHÔNG đầy đủ |
| lng_regasified_volume | 1 | 5T/2025 (lũy kế, 150 triệu Sm3, ĐNB) | duy nhất xác minh được |
| lng_terminal_throughput | 0 | — | không có công bố → ẩn F3/F4 |
| lng_terminal_capacity | 6 | 2023-10 → 2026-04 | existing + planned 3 Mtpa |
| lng_terminal_project_milestones | 7 | 2019 → 2026-08 | Gantt F5 (1 mốc không ngày) |
| gas_supply_derived_metrics | 1 | 5T/2025 | LNG share ĐNB = 12,51% (150/1.199) |
| lng_replacement_metrics | 0 | — | thiếu kỳ 5T/2024 |
| lng_trade_derived_metrics | 2 | — | Sm3/tấn do nguồn nêu (1.381; 1.358) |

Gap: lô 4/4/2025 (không có khối lượng); lũy kế 6T/2026 = 354.000 t nhưng 5 lô chỉ ≈196.000 t → còn thiếu lô; chưa có terminal thứ hai; tái hóa theo tháng/quý không công khai.
Lag thực tế: lô 0-4 ngày; tổng hợp 6T/2026 đăng ~6 tuần sau kỳ.
Tự động: không (bán tự động — thêm lô mới vào EVENTS khi thông cáo PV GAS xuất hiện; kiểm hằng ngày qua WiData news_feed keyword "LNG Thị Vải").
Không lấy được: số tái hóa/sendout theo tháng; throughput từng terminal; hồ sơ chính thức Cái Mép/Sơn Mỹ/Liên Chiểu; pvgas.com.vn tải trực tiếp bị lỗi; "400 triệu m3 tái hóa 6T/2025" và "230.000 t lũy kế hết 4/2026" chỉ thấy trong tóm tắt tìm kiếm, chưa xác minh nên không dùng.
Chart khả thi: E1 (event, nhãn Confirmed Receipts, partial), E2/E3/E4 (rolling/cargo count — chỉ tính trên danh sách lô, nhãn partial; nên cân nhắc ẩn), F5 (Gantt Thị Vải), KPI "tiếp nhận xác nhận 30 ngày" = N/A (không có lô trong 30 ngày gần nhất). Ẩn: E5, F1 (1 điểm lũy kế), F2, F3, F4, G1–G6 (chờ DATA-2 + tái hóa cùng phạm vi).
Optional adapter Kpler/LSEG/ICIS: thuộc DATA-4, không làm ở đây. Chạy lại `derive_supply.py` khi DATA-2 ghi `regional_gas_deliveries.json`.
