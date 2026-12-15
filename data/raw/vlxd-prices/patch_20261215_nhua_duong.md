# Bản vá dữ liệu nhựa đường 15/12/2026 – nhật ký nạp

Nguồn: tệp người dùng gửi `du_lieu_nhua_duong_bo_sung_2026-12-15.md` (retrieved_as_of 2026-12-15). Không ghi đè chuỗi cũ; không nội suy; null giữ null.

## Đã nạp

| Nhóm | Nạp vào | Ghi chú |
| --- | --- | --- |
| Giá PLC 60/70 theo công văn (mục 1.1) | `observations_plc_cv.csv` → chuỗi `plc_{xa,phuy}_<kho>_cv` (7 kho) | Chuỗi riêng theo công văn PLC (publisher "Công văn giá PLC"), không nối với chuỗi theo Sở. Tháng nhiều công văn: lấy ngày áp dụng muộn nhất (cùng quy tắc build_vlxd_prices). 171 ô giá. |
| Đối chiếu mục 1.3 | S16 (4/2026), S14 (7, 8/2026) vào chuỗi `_cv` Thượng Lý | Khớp chuỗi Sở XD Ninh Bình đã kiểm ảnh (8/2026 19.500/20.700 cũng khớp, nên bỏ cờ review). |
| ADCo (mục 2) | `observations_plc_cv.csv`, `use_in_chain=no` (điểm rời) | Quảng Ninh 11/2025, Thái Nguyên 2/2026, Huế Chân Mây 7-9/2026. |
| WITS năm 2024-2025 (mục 3.1) | `data/raw/vlxd-trade/wits-mirror-annual.json` | Tổng tháng mirror khớp số năm (SGP, KOR, CHN 2024; SGP, THA, KOR, MYS 2025); THA 2024 −1,1%, MYS 2024 +4,5%. Trung Quốc 2025 chỉ có số năm. |
| Brent EIA, Dubai IMF (mục 4, 6.1) | `scripts/build_oil_benchmarks.py` → `data/oil-benchmarks.json` (FRED MCOILBRENTEU, POILDUBUSDM, CI) | Số FRED khớp từng giá trị của bản vá. Chuỗi riêng, không ghi đè Brent IMF. |
| Sản lượng PLC 2019, 2022 (mục 5) | `data/raw/asphalt-fin/observations.csv`, `observation_status=actual_rounded` | 196.000 và 272.000 tấn (FPTS, làm tròn nghìn tấn). |

## Không nạp

- S15 (Ninh Bình 5/2022, 16.100/17.900): đã có trong repo (điểm rời `ninhbinh-2022-05-plc-*-cập nhật`).
- A03 (ADCo Hưng Yên 6/2026, 18.600): trùng giá trị chuỗi `adco_hy` đã có.
- Brent EIA MTD tháng 12/2026 (98,84, tới 08/12): bình quân tháng chưa kết thúc, không đưa vào chuỗi tháng.
- Dubai World Bank qua IndexBox (mục 6.2): nguồn thứ cấp, `review_required`, khác chuỗi IMF.
- Mục 3.2, 6.3: `not_found` trong bản vá, không có số để nạp.

## Cần kiểm thêm

- Sản lượng 2022: 272 nghìn tấn ≈ +11,5% so 2021; bản vá ghi BCTN 2022 nêu +11,7%, còn ghi chú cũ trong `build_asphalt_fin.py` ghi 115,7% so 2021 – mở lại BCTN 2022 tr.62-63.
- Phần lớn giá công văn đọc lớp chữ PDF/HTML (`verification=text_only/html`); S01, S03, S05 đã kiểm ảnh trang.
