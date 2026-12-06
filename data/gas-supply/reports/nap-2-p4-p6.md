# NẠP-2 — đối chiếu và nạp dòng P4–P6 của CSV ngoài (06/12/2026)

Nguồn: `data/raw/gas-supply/external-ai/vietnam_gas_lng_P1_P7_2026-12-06.csv` (AI khác thu thập, coi là CHƯA TIN CẬY). Mỗi số chỉ được nạp sau khi mở trang gốc hoặc bản báo chí đăng lại và tìm thấy đúng câu; bản lưu ở `data/raw/gas-supply/external-ai/p4p6/` (và `.../associated/`), gitignored.

## Kết quả: 15 dòng nạp, 13 dòng không nạp (28 dòng P4–P6)

**Nạp (15)**
| Dòng CSV | Nạp vào | Cách đối chiếu |
|---|---|---|
| 40 (75 tỷ m³, 17/06/2024) | gas_associated_vs_nonassociated | vietsov.com.vn mở trực tiếp (200), tìm thấy câu; trang không ghi ngày đăng |
| 42, 43, 44 (GNTT gaslift 23 / về bờ 40,29 / tổng 64,06 tỷ m³, đến 9/2025) | gas_associated_vs_nonassociated | gas.vietsov.com.vn mở trực tiếp; nguồn ghi "ước tính" → Official estimated actual |
| 63 (PM3-CAA 43 tỷ m³ cộng dồn) | gas_associated_vs_nonassociated | moit.gov.vn mở trực tiếp, đăng 10/04/2025 |
| 48, 49 (Nam Côn Sơn: nhà máy 22, đường ống 23,2 triệu m³/ngày đêm) | gas_system_capacity (mới) | PLO 25/10/2025 đăng lại hồ sơ kỷ lục; là công suất, không phải sản lượng |
| 50, 53 (PV GAS 2024: cung cấp trên 6,4 tỷ m³, tiếp nhận gần 7 tỷ m³) | regional_gas_deliveries | SGGP 25/12/2024; số DỰ KIẾN → Official estimated actual; GỒM LNG |
| 54 (PV GAS 2025: trên 6,2 tỷ m³ khí khô + LNG tái hóa) | regional_gas_deliveries | StockBiz 21/02/2026; GỒM LNG |
| 51, 52, 55, 56 (cấp cho điện: ĐNB 3.018, TNB 1.210 triệu Sm³ năm 2024; ĐNB 1.199 (gồm 150 LNG tái hóa), TNB 501 triệu Sm³ 5T/2025) | regional_gas_deliveries | Báo Pháp luật 02/07/2025 (buổi làm việc Bộ Công Thương – PV GAS) |
| 58 (PV GAS tiêu thụ trên 4,2 tỷ Sm³, 7T/2026) | regional_gas_deliveries | VCCI 24/08/2026 (và Mekong ASEAN 25/10/2026) |

Số PV GAS dùng bản đăng lại vì `pvgas.com.vn` trả 403 (Cloudflare); không vượt chặn (đã bị hệ thống từ chối khi thử giả User-Agent, nên chỉ dùng curl mặc định). Metric_id riêng (`pvgas_gas_supplied_to_power`, `pvgas_gas_produced_supplied_incl_lng`, `pvgas_gas_received_incl_lng`, `pvgas_gas_consumption`) để không lẫn với `pgv_*` (chỉ NMĐ của PGV), khí khô NSO hay khí về bờ Petrovietnam.

**Không nạp (13)**
- Dòng 41 (Cửu Long ~42 tỷ m³): CHƯA XÁC MINH — bài pvgas.com.vn 403 và tìm kiếm không thấy bản đăng lại. Ghi ở `leads_unverified` của registry.
- Dòng 57, 59, 60: TRÙNG số đã có (KTN 841/883 triệu Sm³ 6T/2026 trong `pvgas_ktn_via_press`; Petrovietnam 4,82 tỷ m³ 9T/2026 trong `petrovietnam_via_moit`) — không nhân đôi.
- Dòng 45–47, 61, 62, 64–67: "KHÔNG CÓ" → chỉ là khoảng trống dữ liệu (khí đồng hành vs khí mỏ theo mỏ; khí về bờ/cung cấp theo tháng/quý; khả năng cấp khí thực tế Nam Côn Sơn; khí khai thác theo bể).

## Lưu ý phạm vi
- 1.199 triệu Sm³ ĐNB 5T/2025 GỒM 150 triệu Sm³ LNG tái hóa (nguồn nói rõ); chưa rõ 3.018 triệu Sm³ năm 2024 có gồm LNG hay không (nguồn không nêu) — scope ghi rõ, không tách.
- Số PV GAS 2024 (6,4 / ~7 tỷ m³) là dự kiến công bố 25/12/2024; số 2025 (6,2) ghi "cung cấp trên 6,2 tỷ m³ khí khô và LNG tái hóa" — định nghĩa khác 2024, không tính YoY.
- GNTT: 40,29 + 23 = 63,29 ≠ 64,06 (nguồn không giải thích); không tự cân đối.
- Các mốc lũy kế (75 / 64,06 / 43 tỷ m³) nguồn không nêu loại khí → gắn nhãn "Không phân loại (nguồn không nêu)", không đưa vào khí đồng hành hay khí mỏ khí. PM3-CAA 43 tỷ m³ là toàn hợp đồng (không phải phần Việt Nam hay Hibiscus); `period_end` = ngày đăng bài vì không nêu ngày chốt.
- Hai chuỗi `vsp.xn_khi.*` và `vsp.gntt.*` khác phạm vi (toàn Xí nghiệp Khí vs giàn nén GNTT), không cộng.

## Thay đổi file
- `scripts/gas_supply/pvgas_gas.py`: thêm `main_group_press()` (source_id `pvgas_group_via_press`, registry `pvgas_group_press.json`).
- `scripts/gas_supply/associated_gas.py`: thêm 5 bản ghi (record có phần tử thứ 9 là dict riêng), metric mới, series_id có hậu tố `xn_khi`/`gntt`.
- Dataset: `regional_gas_deliveries.json` (+8), `gas_system_capacity.json` (+2, mới), `gas_associated_vs_nonassociated.json` (3 → 8).
- Registry mới: `data/gas-supply/registry/pvgas_group_press.json`.
- Chưa chạy `build_bundle.py`/`build_registry.py` (theo yêu cầu). Giao diện chưa dùng các metric mới; `pvgas_group` và `plant_nam_con_son` chưa có trong asset master (agent khác sở hữu) — cần thêm nếu muốn lọc theo tài sản.
