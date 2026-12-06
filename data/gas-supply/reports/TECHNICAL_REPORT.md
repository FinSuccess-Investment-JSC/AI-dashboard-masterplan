# Báo cáo kỹ thuật — Vietnam Natural Gas Supply Tracker (06/12/2026)

Báo cáo nội bộ, không hiển thị trên dashboard. Chi tiết từng nguồn: `reports/data-1..6.md`, `ui-a.md`, `ui-b.md`, `ui-core-api.md`.

## 1. Dataset đã thu thập

| Dataset | Obs | Kỳ sớm nhất | Kỳ gần nhất | Tần suất thực tế |
|---|---|---|---|---|
| domestic_gas_production_monthly (NSO) | 168 (274 revision) | 2012-10 | 2026-11 | tháng; thiếu 2012-11, 2019-10 |
| domestic_gas_production_annual | 46 (3 series: NSO, tổng 12T derived, EIA khí khô) | 2000 | 2025 | năm |
| regional_gas_availability (PGV, ĐNB, cho sản xuất điện) | 101 | 2021-01 | 2026-10 | tháng; thiếu 2021-04→12, 2022-01, 2024-01→03, 2024-05, 2024-12, 2025-01, 2025-12 |
| regional_gas_deliveries (PGV) | 180 | 2020-07 | 2026-10 | tháng/năm + 1 bán niên (Tây Nam Bộ 6T/2026) |
| domestic_gas_landed | 3 | 2025-12 | 2026-09 | lũy kế (không có chuỗi tháng/quý) |
| pm3_caa_quarterly (Hibiscus) | 264 (76 hiện hành) | 2022-Q1 (lẻ) | 2026-Q3 | quý, 18 quý liên tục từ Q2/2022 |
| gas_field_operational_uptime | 66 (19 hiện hành) | 2022-03 | 2026-09 | quý |
| vsp_gas (Vietsovpetro) | 6 | 2024 | Q1/2026 | năm/quý, từ báo chí |
| gas_field_production, gas_basin_production | 0 | — | — | không có nguồn công khai |
| gas_project_milestones / capacity | 8 / 3 | — | — | planned, nguồn báo chí chưa đối chiếu chính thức |
| lng_imports_monthly / by_origin (Comtrade HS 271111) | 39 / 48 | 2016-11 | 2023-07 | chỉ 8 tháng có LNG; **2024+ không có số VN trên Comtrade** |
| lng_mirror_exports | 23 | 2023-07 | 2026-09 | tháng, thưa (Comtrade, 1 điểm EIA, 1 điểm ABS SITC 343) |
| lng_confirmed_receipts | 8 | 2023-07 | 2026-06 | 5 lô Thị Vải + 3 số tổng hợp (không đầy đủ) |
| lng_regasified_volume | 1 | 2025-05 (lũy kế 5T) | — | — |
| lng_terminal_capacity / milestones | 6 / 7 | — | 2026 | điểm thời gian / sự kiện |
| lng_terminal_throughput, lng_replacement_metrics | 0 | — | — | không đủ dữ liệu |
| gas_supply_derived_metrics, lng_trade_derived_metrics | 1 / 2 | — | — | tỷ trọng LNG ĐNB 5T/2025 = 12,51% |

Asset master: 23 tài sản (`assets.json`). Source registry: 20 nguồn (`source_registry.json`).

## 2. Publication lag thực tế
- NSO: 0–6 ngày sau cuối tháng (đo được từ 2021).
- PGV: trung vị 22 ngày (14–144).
- Hibiscus CBU: 47–60 ngày sau cuối quý (TB 54,7).
- PV GAS tổng hợp 6T/2026: ~6 tuần; lô LNG: 0–4 ngày.
- Comtrade Việt Nam: chưa có số từ 2024.

## 3. Cập nhật tự động
- `nso_gas.py all` (hàng tháng, ~ngày 6), `pgv_gas.py`, `hibiscus_pm3.py`, `lng_trade.py`, `lng_mirror.py` (Comtrade/EIA/ABS; không chạy song song vì quota Comtrade).
- Sau mỗi lần: `build_registry.py`, `build_bundle.py`.

## 4. Cập nhật bán tự động / thủ công
- Petrovietnam, PV GAS (pvgas.com.vn trả 403 Cloudflare): nhập tay khi có thông cáo.
- Lô LNG mới: thêm vào `EVENTS` trong `lng_receipts.py`.
- Vietsovpetro: báo chí; báo cáo ngày nằm trong intranet/Google Sheets nội bộ, không truy cập.
- Global Energy Monitor: cần tải CSV tay (`goget_assets.py --goget <csv>`).
- Snapshot WiData cần phiên có WiMCP.
- Adapter Rystad / S&P EDIN / Wood Mackenzie / Kpler / LSEG / ICIS: tắt mặc định, chỉ bật khi có credential.

## 5. Chart
**Triển khai và có dữ liệu (kiểm tra 06/12/2026):** nhóm B (B1–B8, NSO), KPI domestic, C3, C6, C7, E1–E5 (Hibiscus), F2–F4 (Vietsovpetro, ít điểm, hiển thị tùy số điểm), G1–G3; LNG: B1, B4–B7, C2, C5, D3, E2–E4, F5 và các KPI có số.

**Ẩn do thiếu dữ liệu:**
- C1/C2/C4/C5 (khí khai thác vs về bờ, Tây Nam Bộ dạng chuỗi): chỉ có số lũy kế/bán niên.
- D1–D4 (bể, mỏ): không có sản lượng theo mỏ/bể công khai.
- E6: Hibiscus không công bố phân bổ Việt Nam/Malaysia.
- F1, F5 (Vietsovpetro): không có số khí thu gom; chỉ 2–3 điểm.
- G4: chưa mỏ mới nào có sản lượng thực hiện công bố.
- LNG: B2–B3, B8, C1, C3, C4, C6 (thiếu chuỗi liên tục), D1–D2, E1/E5, F1–F4, G1–G6 (thiếu chuỗi cùng phạm vi; G cần metric `domestic_gas_supplied`, `lng_regasified_supplied`, `total_gas_supplied`).

## 6. Rủi ro dữ liệu cần lưu ý
- Comtrade không có LNG Việt Nam từ 2024 → các chart nhập khẩu hải quan dừng ở 2023-07; thiếu do nguồn, không phải bằng 0. Cần nguồn thay thế (Hải quan VN chỉ có LPG; PV GAS không công bố khối lượng đầy đủ).
- Tiếp nhận xác nhận (E-group) chỉ ~55% so với số PV GAS 6T/2026 (196 kt vs 354 kt) → luôn gắn nhãn Confirmed Receipts/partial.
- Khả năng cấp khí PGV là phần cho sản xuất điện, không phải toàn bộ khí ĐNB.
- NSO lệch WiData ở 140 tháng; chỉ dùng NSO.
- Mốc dự án (Lô B first gas Q4/2026 vs Q3/2027) mâu thuẫn giữa các nguồn, chưa đối chiếu chính thức.

## 7. File và component đã chỉnh sửa
- UI: `Dien/index.html`, `Dien/app/{gas-supply.js, gas-supply.css, gas-core.js, gas-domestic.js, gas-lng.js, research-layout.js}`.
- Dữ liệu: `data/gas-supply/*.json`, `data/gas-supply.js` (bundle), `data/raw/gas-supply/` (gitignored).
- Script: `scripts/gas_supply/` (nso_gas, pgv_gas, petrovietnam_gas, pvgas_gas, hibiscus_pm3, vietsovpetro_gas, goget_assets, projects, lng_trade, lng_mirror, lng_receipts, lng_regas, lng_terminal, derive_supply, build_registry, build_bundle, _gas_common, adapters/).

## 8. Việc còn lại trước release
- Re-stamp `?v=` các file gas và `research-layout.js`.
- Tách nhánh, commit, MR theo quy trình GitLab.
- Tìm nguồn LNG nhập khẩu VN 2024→nay và chuỗi khí nội địa/LNG cung cấp cùng phạm vi cho G1–G6.
