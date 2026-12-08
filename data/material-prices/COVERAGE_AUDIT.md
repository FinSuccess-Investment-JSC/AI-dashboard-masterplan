# Coverage audit — giá vật liệu xây dựng (VLXD › Bức tranh ngành › 01 Toàn ngành)

Tạo tự động bởi `scripts/build_material_prices.py` lúc 2026-12-08T09:30:53Z. Bảng đầy đủ: `coverage-audit.csv`; quan sát chuẩn hóa: `observations.csv`.

## Tóm tắt

| Phân loại | Số chuỗi |
|---|---:|
| PASS | 36 |
| HISTORICAL_ONLY | 8 |
| FAIL_MISSING_DATA | 10 |
| FAIL_INCONSISTENT_DEFINITION | 2 |
| FAIL_INSUFFICIENT_HISTORY | 8 |
| FAIL_STALE_SOURCE | 10 |
| FAIL_UNVERIFIED_DATA | 0 |

Quan sát đã chọn: 1718 (quý: 696, tháng: 1022); tổng dòng gồm bản bị thay/loại: 3022.

## Quyết định đối chiếu nguồn

- Loại cả bảng `stone` trong `2025q3-phu-luc-kem-theo-quy-3-2025-19-9-2025`: số lệch các bản khác ở >50% ô chồng kỳ (bảng dán nhầm kỳ, giá trị trùng bảng các quý trước).
- `ivc.asphalt.V1` 2025Q1: bản `2025q4-chuan-phu-luc-kem-theo-quy-4-2025-16-12-2025` ghi 6.263; dùng 16.263 theo `2025q3-phu-luc-kem-theo-quy-3-2025-19-9-2025` (các bản khác cùng ghi số này).

## Từng chuỗi

| Chuỗi | Kỳ | Coverage | Liên tục dài nhất | Phân loại | Lên chart | Lý do |
|---|---|---:|---|---|---|---|
| ivc.asphalt.HCM | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.asphalt.HN | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.asphalt.V1 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có | có ô lấy theo bản báo cáo khác vì bản mới nhất ghi sai (xem observations.csv, cờ outlier_not_used) |
| ivc.asphalt.V2 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.asphalt.V3 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | FAIL_INCONSISTENT_DEFINITION | không | Bản Q3/2025, Q4/2025 công bố lại cả chuỗi lịch sử, lệch >3% so với các bản trước (vd Q1/2024: 13.272 so với 15.867 đ/kg) → khác định nghĩa, không nối. |
| ivc.asphalt.V4 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | FAIL_INCONSISTENT_DEFINITION | không | Bản Q3/2025, Q4/2025 công bố lại cả chuỗi lịch sử, lệch >3% so với các bản trước (vd Q1/2024: 13.272 so với 15.867 đ/kg) → khác định nghĩa, không nối. |
| ivc.asphalt.V5 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.asphalt.V6 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.brick.HCM | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.HN | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V1 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V2 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V3 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V4 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V5 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.brick.V6 | 2024Q4–2025Q4 | 100.0% | 2024Q4–2025Q4 (5 quý) | FAIL_INSUFFICIENT_HISTORY | không | chỉ có 5 quý (tối thiểu 8 quý để xem lịch sử, 12 quý để vào màn hình chính) |
| ivc.cement.HCM | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | không | trùng hoàn toàn Vùng 5, Vùng 6 ở mọi kỳ → không vẽ hai lần |
| ivc.cement.HN | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | không | trùng hoàn toàn Vùng 1, Vùng 2 ở mọi kỳ → không vẽ hai lần |
| ivc.cement.V1 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement.V2 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement.V3 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement.V4 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement.V5 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement.V6 | 2024Q1–2025Q4 | 100.0% | 2024Q1–2025Q4 (8 quý) | HISTORICAL_ONLY | có | chỉ có 8 quý liên tục (chuẩn 12); nguồn chỉ có bảng theo vùng từ Q1/2024 |
| ivc.cement_plant.bútsơnpcb30bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.bỉmsơnpcb30bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.hoàngmaipcb40bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.hoàngthạchpcb30bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.hàtiên1pcb40bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.hảiphòngpcb30bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.hảivânpcb40bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.cement_plant.tamđiệppcb40bao | 2022Q1–2024Q2 | 100.0% | 2022Q1–2024Q2 (10 quý) | FAIL_STALE_SOURCE | không | Viện KTXD chỉ ghi giá theo nhà máy đến Q2/2024, từ Q1/2025 chuyển sang giá theo vùng (định nghĩa khác) → không nối. |
| ivc.sand.HCM | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.HN | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | không | trùng hoàn toàn Vùng 2 ở mọi kỳ → không vẽ hai lần |
| ivc.sand.V1 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.V2 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.V3 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.V4 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.V5 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.sand.V6 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.HCM | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.HN | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V1 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V2 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V3 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V4 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V5 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.steel.V6 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.HCM | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | không | trùng hoàn toàn Vùng 5 ở mọi kỳ → không vẽ hai lần |
| ivc.stone.HN | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | không | trùng hoàn toàn Vùng 2 ở mọi kỳ → không vẽ hai lần |
| ivc.stone.V1 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.V2 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.V3 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.V4 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.V5 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| ivc.stone.V6 | 2022Q1–2025Q4 | 100.0% | 2022Q1–2025Q4 (16 quý) | PASS | có |  |
| wi.steel.cb240.hpg | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.cb240.vy | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.cb240.vd | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.cb240.kyoei | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.cb240.vjs | 2022-01–2026-11 | 89.8% | 2022-01–2025-02 (38 tháng) | FAIL_STALE_SOURCE | không | báo giá cuối cùng 2026-07-29 |
| wi.steel.cb240.pomina | 2022-01–2026-11 | 93.2% | 2022-01–2024-12 (36 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-01, 2025-02, 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.cb240.vas | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.cb240.vsing | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.cb240.tungho | 2022-01–2026-11 | 93.2% | 2022-10–2025-02 (29 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2022-08, 2022-09, 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.d10.hpg | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.d10.vy | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.d10.vd | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.d10.kyoei | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.d10.vjs | 2022-01–2026-11 | 89.8% | 2022-01–2025-02 (38 tháng) | FAIL_STALE_SOURCE | không | báo giá cuối cùng 2026-07-29 |
| wi.steel.d10.pomina | 2022-01–2026-11 | 93.2% | 2022-01–2024-12 (36 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-01, 2025-02, 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.d10.vas | 2022-01–2026-11 | 96.6% | 2022-01–2025-02 (38 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
| wi.steel.d10.vsing | 2022-01–2026-11 | 100.0% | 2022-01–2026-11 (59 tháng) | PASS | có |  |
| wi.steel.d10.tungho | 2022-01–2026-11 | 93.2% | 2022-10–2025-02 (29 tháng) | FAIL_MISSING_DATA | không | thiếu báo giá cuối tháng: 2022-08, 2022-09, 2025-03, 2025-04 (đoạn liên tục gần nhất 19 tháng < 24) |
