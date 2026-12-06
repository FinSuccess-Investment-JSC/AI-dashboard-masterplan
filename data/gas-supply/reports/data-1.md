# DATA-1 — Cục Thống kê: sản lượng khí thiên nhiên (06/12/2026)

## Dataset
| Dataset | File | Observations | Kỳ đầu → cuối |
|---|---|---|---|
| domestic_gas_production_monthly | `data/gas-supply/domestic_gas_production_monthly.json` | 168 (bản mới nhất mỗi tháng) + 274 revisions | 2012-10 → 2026-11 |
| domestic_gas_production_annual | `data/gas-supply/domestic_gas_production_annual.json` | 46 (3 series) | 2010 → 2025 |
| registry | `data/gas-supply/registry/nso.json` | 4 nguồn | — |

Annual có 3 series riêng, KHÔNG cộng/so trực tiếp: `vn_gas_production_nso_annual` (cột năm trong báo cáo tháng 12; 2018–2025, 8 năm), `vn_gas_production_nso_annual_sum12m` (derived, tổng 12 tháng, 2013–2018 và 2020–2025; thiếu 2019 vì thiếu 2019-10), `vn_dry_gas_production_eia_annual` (EIA khí khô, tỷ m³, 2000–2025 qua WiData — định nghĩa khác NSO, là nguồn duy nhất cho 2010–2012).

Chart mặc định dùng `observations` (is_latest=true). `revisions` chứa mọi phiên bản (ước tính → thực hiện → điều chỉnh), `revision_id` = `nso-YYYY-MM-rN`.

## Coverage
- Tháng NSO có file gốc: 168/170 tháng trong 2012-10…2026-11. **Missing: 2012-11, 2019-10** (báo cáo T10/2019 không có file đính kèm; file T11/2019 chưa có trong kho; không nội suy).
- Trước 2012-10 chưa thu thập (script `--since 2013` bỏ bài cũ hơn; mở rộng được bằng `--since`).
- Data status tháng: 106 Reported actual (“Thực hiện”), 59 Official estimated actual (“Ước tính”, chưa có bản thực hiện), 3 Official preliminary (“Sơ bộ”).
- Quý (từ biểu SPCNquy) đối chiếu với tổng 3 tháng: 37 quý kiểm tra, phần lớn lệch < 50 triệu m³; lệch lớn ở Q4 (2020: 131; 2021: 190) do NSO điều chỉnh tháng 12 khi chốt năm. Chi tiết trong registry.
- Một số tháng NSO công bố trùng giá trị liên tiếp (ví dụ 4 và 5/2026 đều 574,56) — giữ nguyên theo nguồn.

## Publication lag
Báo cáo tháng đăng 0–6 ngày sau cuối tháng (median 6; n=32 tháng 2021+ có ngày đăng hợp lệ). Báo cáo trước 2021 là ngày đăng lại kho lưu trữ (2019–2020), không dùng tính lag. Số "Thực hiện" của tháng t xuất hiện trong báo cáo tháng t+1.

## WiData (WiMCP, AGENTS.md cho phép)
- `wi_macro_82080` (SLSX Khí đốt thiên nhiên dạng khí, triệu m³): 167 tháng 2013-01…2026-11. **Lệch NSO >0,5 ở 140 tháng** (chuỗi Wi dồn tăng ở tháng 2/3/5/12; ví dụ 2022-05: NSO 698,17 vs Wi 867,41) → KHÔNG đưa vào chart, chỉ lưu `data/raw/gas-supply/nso/wi_snapshot_20261206.json` để đối chiếu. Wi còn có 2019-10=910,4 nhưng không dùng lấp.
- `wi_industry_1265367` (EIA dry gas): dùng cho series annual EIA riêng.

## Nguồn 7 — thống kê địa phương
`thongkehochiminh.nso.gov.vn` truy cập được (200) nhưng trang chủ/tìm kiếm "khí đốt thiên nhiên" không trả chỉ tiêu khai thác khí; chưa ingest. Cần tìm niên giám/Bà Rịa–Vũng Tàu, Cà Mau riêng.

## Tự động / bán tự động
- Tự động: `python scripts/gas_supply/nso_gas.py all` (fetch → extract → build, incremental, idempotent; file gốc lưu `data/raw/gas-supply/nso/files/`, manifest, extracted.json). Chạy hằng tháng ~ngày 6.
- Bán tự động: snapshot WiData (cần phiên MCP); Word/PDF của năm cũ không có bảng xlsx; T11/2019.
- Cần tay: annual NSO chính thức 2013–2017 (chỉ có tổng 12 tháng derived).

## File
`scripts/gas_supply/nso_gas.py`, `data/raw/gas-supply/nso/{manifest.json,extracted.json,wi_snapshot_20261206.json,files/}`, `data/gas-supply/domestic_gas_production_{monthly,annual}.json`, `data/gas-supply/registry/nso.json`, báo cáo này.
