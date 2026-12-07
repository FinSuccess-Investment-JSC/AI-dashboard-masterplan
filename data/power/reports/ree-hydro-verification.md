# Đối chiếu danh mục thủy điện REE (dataset người dùng 07/12/2026)

Nội bộ, ngoài giao diện. Đầu vào: `data/raw/ree-hydro/ree_hydro_dataset_user_2026-12-07.csv` (18 dòng, bị cắt ở `REE_HYD_019`).
Nguồn chính đã mở: Báo cáo thường niên REE 2025 (sơ đồ cơ cấu + TM BCTC hợp nhất; https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf; bản PDF này mất dấu tiếng Việt khi trích văn bản, đọc theo số và vị trí), `data/power/plants/ownership.json` (đã có 22 dòng thủy điện của REE, trích từ chính BCTN này), TMP BCTN 2023, SHP BCTN 2022/2024, báo chí về Sử Pán 2 và Trà Khúc 2.

## 1. Kết quả theo dòng (18)

Tổng: 14 OK, 2 lệch nhẹ, 2 chưa xác minh. Không dòng nào sai tỷ lệ hay công suất so với sơ đồ REE 2025.

| plant_id | Nhà máy | Kết luận | Ghi chú |
|---|---|---|---|
| 001 | Vĩnh Sơn 66 MW | OK | VSH 52,58% (sơ đồ REE 2025; TM BCTC); VSH tổng 356 MW = 66+70+220 |
| 002 | Sông Hinh 70 MW | OK | như trên |
| 003 | Thượng Kon Tum 220 MW | OK | nhà máy của VSH; tỉnh mới Quảng Ngãi (Kon Tum sáp nhập 2025) |
| 004 | Thác Bà 120 MW | OK | TBC 60,42% |
| 005 | Mường Hum 32 MW | Lệch nhẹ | MHP: 79,84% (TM BCTC) so với 79,87% (sơ đồ cơ cấu cùng BCTN); nên dùng 79,84, ghi chú làm tròn |
| 006 | Bản Xèo 2,8 MW | Lệch nhẹ | như trên; MHP tổng 34,8 MW (sơ đồ ghi 35 MW) |
| 007 | Thác Bà 2 18,9 MW | OK | 35,60% (sơ đồ + TM); BCTN mô tả vị trí giáp ranh Tuyên Quang, Yên Bái, Phú Thọ; tỉnh hiện tại "Lào Cai - Tuyên Quang" hợp lý sau sáp nhập nhưng chưa có văn bản hành chính |
| 008 | Nậm Ban 2 22 MW | OK | IED 99,99%, Lai Châu |
| 009 | Đắk Nghé 7 MW | OK | GE Tây Nguyên 99,99%, Quảng Ngãi (REE Energy nhận chuyển nhượng Q3/2025) |
| 010 | Thác Mơ 150 MW | OK | TMP 42,63%; tổng TMP trong sơ đồ REE là 170 MW |
| 011 | Đại Nga 10 MW | OK | 42,63% x 99,92% (TMP nắm 99,92% Mỹ Hưng Tây Nguyên, TMP BCTN 2023) = 42,595896 đúng từng chữ số |
| 012 | Đắk Rơ Sa 7,5 MW | Chưa xác minh | 26,076771 = 42,63% x 61,17%: cần xác nhận TMP nắm 61,17% Đăkrơsa (BCTN TMP 2023 chỉ hiện tên công ty con, phần tỷ lệ bị cắt). Công suất khớp gián tiếp: 150+10+7,5+2,4 = 169,9 ≈ 170 MW |
| 013 | Đắk Rơ Sa 2 2,4 MW | Chưa xác minh | như trên |
| 014 | Srok Phu Miêng 51 MW | OK | ISH 34,30% |
| 015 | Sông Ba Hạ 220 MW | OK | SBH 25,76% (SBH là công ty con của EVNGENCO 2 61,78%) |
| 016 | Bình Điền 44 MW | OK | BDH 25,47% |
| 017 | A Lưới 170 MW | OK | CHP 24,25%; CHP tổng 222 MW trong sơ đồ gồm cả tài sản không phải thủy điện (điện mặt trời Cư Jút 50 MWp) |
| 018 | Đa Siat 13,5 MW | OK về dòng, thiếu nhà máy cùng chủ | SHP 11,09%; SHP có 3 nhà máy tổng 122,5 MW (BCTN REE 2025 ghi 123 MW). Xem mục 2 |

Quy đổi theo dataset: tổng công suất 1.227,1 MW; công suất quy đổi theo tỷ lệ REE ≈ 522,1 MW (công ty con 323,2; liên kết 190,5; gián tiếp 6,8; thiểu số 1,5).

## 2. Việc cần người dùng quyết

1. **Dòng bị cắt `REE_HYD_019`**: trong ownership.json đã có, nhiều khả năng là **Trà Khúc 2** (30 MW, đang xây dựng, REE Energy 99,99% theo sơ đồ REE 2025, Quảng Ngãi; mốc phát điện chủ đầu tư nêu Q3/2026 và một bài báo nêu Q4/2026, chưa xác nhận hoàn thành đến 07/12/2026). Đề xuất bổ sung `status=construction`. Chưa thêm vào dataset.
2. **SHP: thêm Đa M'bri 75 MW và Đa Dâng 2 34 MW** cùng 11,09% (cùng Đa Siat 13,5 MW = 122,5 MW, đều ở Lâm Đồng, vận hành 2010). Dataset hiện chỉ có Đa Siat. Chưa thêm.
3. **Dự án mở rộng/kế hoạch đã có trong ownership.json** (status planned): Vĩnh Sơn mở rộng 40 MW, Sông Hinh mở rộng 70 MW (VSH BCTN 2025), Sông Ba Hạ mở rộng 60 MW. Dataset không có; quyết định có đưa vào danh mục "dự án" không.
4. **Đã thoái vốn (giữ lịch sử)**: **Thủy điện Sử Pán 2** (34,5 MW, Lào Cai; REE nắm 34,99% cuối 2025, tăng từ 28,88%). Báo chí: REE Energy đăng ký bán toàn bộ 39,12% từ 14 đến 30/09/2026 cho CTCP Phát triển Năng lượng Hà Thành, ĐHĐCĐ bất thường SP2 duyệt 24/08/2026; số 34,99% (BCTC) và 39,12% (báo chí) chưa thống nhất; ngày hoàn tất chưa xác định. Đề xuất `status=divested`, `divested_date` để trống. Ngoài thủy điện: Nhiệt điện Ninh Bình đã thoái 2025.
5. **Đắk Rơ Sa 61,17%**: cần một nguồn (BCTN/BCTC TMP 2024 hoặc 2025) để chuyển 012–013 sang OK.
6. **Mường Hum**: dùng 79,84 (TM BCTC) hay 79,87 (sơ đồ)?

## 3. Nguy cơ đếm trùng công suất quy đổi

- Thượng Kon Tum, Vĩnh Sơn, Sông Hinh thuộc **VSH** (356 MW): đếm theo nhà máy hoặc theo VSH, không cả hai.
- **TMP 170 MW** = Thác Mơ 150 + Đại Nga 10 + Đắk Rơ Sa 7,5 + Đắk Rơ Sa 2 2,4: không cộng thêm dòng "TMP 170 MW" cấp công ty.
- **CHP 222 MW** có điện mặt trời; chỉ lấy 170 MW A Lưới cho thủy điện.
- **VSH còn do PGV nắm 30,55%**: giữ tỷ lệ riêng từng chủ, không gộp ra trên 100%.
- **Thác Bà 2 (35,60%)** là tỷ lệ cuối của REE, không nhân thêm với TBC 60,42%.
- **Sông Ba Hạ** có EVNGENCO 2 làm công ty mẹ: dùng 25,76% là lợi ích kinh tế REE, không quyền biểu quyết.
- Hai bản ghi cùng tên trong repo (`power-hydro-assets.json` có các hồ Vĩnh Sơn A/B/C): đếm một nhà máy 66 MW, không đếm theo hồ.

## 4. Lưu ý về bản đồ

`data/power-plants.json` có 36 bản ghi liên quan REE trong 503 nhà máy; ownership.json có 22 dòng thủy điện của REE (kể cả dự án), nhiều hơn số nhà máy bản đồ đang hiển thị, nên khác biệt "5 nhà máy" nhiều khả năng đến từ cách lọc hoặc tọa độ, không phải do thiếu danh mục. Cần đọc lại cách bản đồ chọn nhà máy (`Dien/app/power-plant-map.js`).
