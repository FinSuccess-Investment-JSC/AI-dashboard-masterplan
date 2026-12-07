# Kiểm kê EVNCPC (Tổng công ty Điện lực miền Trung) — điện thương phẩm

Ngày khảo sát: 07/12/2026. File thô: `raw/evncpc.json` (59 bản ghi). Phạm vi: `EVNCPC`, scope `BASELINE` (trước 01/07/2025) và `2025-07` (sau).

## Kết luận ngắn

- cpc.vn **chỉ công bố tổng điện thương phẩm** (tháng/lũy kế/quý/năm). **Không có sản lượng GWh theo thành phần kinh tế** ở bất kỳ kỳ nào. Duy nhất một bài (tháng 2/2020) có **tăng trưởng lũy kế 2 tháng theo thành phần** (không có GWh, không có tỷ trọng).
- Chuỗi chính thức trên cpc.vn kết thúc ở bài quý I/2021 (đăng 05/04/2021). Từ 04/2021 đến 12/2026 **không có thông cáo sản xuất kinh doanh nào** trên cpc.vn (đã duyệt hết 31 trang mục "Thông cáo báo chí của EVNCPC"; mục này sau 2021 chỉ còn tin cung ứng điện lễ/bão/nắng nóng, tri ân khách hàng, cảnh báo lừa đảo). Mục "Thông cáo báo chí của EVN" là bản sao tin cấp tập đoàn (toàn quốc), không phải số riêng EVNCPC.
- Số 2026 duy nhất tìm được là lũy kế 6 tháng và 9 tháng do báo Công Thương đăng lại số liệu EVNCPC. Đã nạp ở dạng `PRELIMINARY`, `source_organization` ghi rõ là báo (lọc được). Chưa đối chiếu được với công bố gốc.

## Bản ghi đã nạp (theo kỳ, đều nhóm TOTAL trừ khi ghi khác)

| Kỳ | Dạng | Ghi chú |
|---|---|---|
| T2/2019 | tháng + YoY | "gần 1,343 tỷ kWh" |
| Q1/2019 | quý + YoY | nguồn viết "4,184,99 tỷ kWh" (sai dấu); hiểu 4.184,99 triệu kWh, khớp ngược với Q1/2020 4.400,88 (+5,16%) |
| T4/2019 | tháng + YoY; lũy kế 4T + YoY | |
| 5T/2019 | lũy kế + YoY | 7,53 tỷ kWh |
| 6T/2019 | lũy kế + YoY | "trên 9,346 tỷ kWh" |
| T7/2019, T8/2019 | tháng + YoY | "trên 1,797" và "trên 1.802 tỷ kWh" |
| 9T/2019, 10T/2019 | lũy kế + YoY | |
| Năm 2019 | năm + YoY | 19.303 triệu kWh |
| T2/2020 | tháng + YoY; lũy kế 2T + YoY; **YoY lũy kế 5 nhóm** | nông lâm nghiệp 35,43% (map AGRICULTURE); quản lý tiêu dùng 3,9% (RESIDENTIAL_ADMIN); thành phần khác 8,56% (OTHER); "công nghiệp" 5,61% và "thương mại-dịch vụ" 1,18% giữ `customer_segment_id = null` vì tên/phạm vi khác "Công nghiệp và xây dựng" / "Thương nghiệp, nhà hàng, khách sạn". Câu nguồn ghép tăng trưởng nhóm sau "lũy kế 2 tháng", "riêng tháng 2" nêu riêng cho thương mại-dịch vụ → hiểu là YoY lũy kế |
| Q1/2020 | YoY 5,16% (bài Q1/2020) + sản lượng 4.400,88 triệu kWh (số so sánh trong bài Q1/2021) | |
| T5–T9/2020 | tháng + YoY; lũy kế 5T–9T + YoY | |
| Q1/2021 | quý + YoY | 4.472,84 triệu kWh |
| 6T/2026, 9T/2026 | lũy kế + YoY, nguồn báo | scope `2025-07` |

Khoảng thiếu (không nội suy, không suy ngược): T1, T3, T5, T6, T9–T12/2019 đơn kỳ (có lũy kế/quý/năm khác bù một phần: pipeline tính được tháng 5 và 6/2019 từ lũy kế 4T→5T→6T, tháng 10/2019 từ 9T→10T); T1, T3, T4/2020 đơn kỳ; T10/2020–T12/2020; T2–T12/2021; toàn bộ 2022–2025; T1–T12/2026 (trừ lũy kế 6T, 9T báo). Các tháng 2026 không có trên cpc.vn.

## Tài liệu đã mở (cpc.vn, mục Công bố thông tin › Thông cáo báo chí của EVNCPC)

`https://cpc.vn/vi-vn/Cong-bo-thong-tin/Thong-cao-bao-chi-chi-tiet/articleId/<id>` với id: 24105 (năm 2018, ngoài phạm vi), 25294, 25297, 25298, 25299, 25497, 26200, 26384, 26385, 26386, 29328, 29397, 29548, 31980, 33319, 34486, 34834, 38181, 45160.
Danh mục: `https://cpc.vn/vi-vn/cong-bo-thong-tin/thong-cao-bao-chi-cua-evncpc` (31 trang). Trang giới thiệu `https://cpc.vn/vi-vn/gioi-thieu` chỉ có kế hoạch 2026 "dự kiến 28,7 tỷ kWh" (không nạp: kế hoạch). Bài tài liệu truyền thống `articleId/37059` (năm 2020 "ước trên 20,840 tỷ kWh": là kế hoạch/ước, không nạp).
Báo: `https://congthuong.vn/evncpc-quyet-tam-hoan-thanh-toan-dien-ke-hoach-nam-2026-464575.html` (6T/2026), `https://congthuong.vn/evncpc-tap-trung-nguon-luc-hoan-thanh-cac-chi-tieu-ke-hoach-nam-2026-477652.html` và `https://dantri.com.vn/kinh-doanh/evncpc-tap-trung-nguon-luc-hoan-thanh-ke-hoach-nam-2026-20261019200110585.htm` (9T/2026, cùng số). Các số 7T (17,25 tỷ kWh, +10,6%) và 8T (20,09 tỷ kWh, +10,19%) 2026 chỉ thấy qua kết quả tìm kiếm, chưa mở bài gốc nên **không nạp**.

## Số không nhất quán / lưu ý chất lượng

- Một số bài viết dấu thập phân/hàng nghìn lẫn lộn ("4,184,99 tỷ", "1.802 tỷ", "1,797 tỷ"). Đã chuẩn hóa theo ngữ cảnh, giữ nguyên câu gốc trong `source_quote`.
- Tháng "gần/trên/đạt trên" ở nhiều bài: là số làm tròn lên/xuống của nguồn.
- Kiểm tra chéo đã làm: T8/2020 1,707 giảm 5,28% khớp T8/2019 1,802; Q1/2020 4.400,88 / Q1/2019 4.184,99 = +5,16% khớp; 6T/2020 9,375 so 6T/2019 9,34(6) khớp +0,30%.
- Không có breakdown nhóm để đối chiếu tổng nhóm với tổng.

## Thay đổi địa bàn sau sáp nhập hành chính 2025 (đã dùng scope `2025-07`)

- **01/07/2025**: EVNCPC còn 8 công ty điện lực thành viên (từ 13). Các cặp sáp nhập nêu trong nguồn: Quảng Bình + Quảng Trị → PC Quảng Trị; Đà Nẵng + Quảng Nam → PC Đà Nẵng; Quảng Ngãi + Kon Tum → PC Quảng Ngãi; Gia Lai + Bình Định → PC Gia Lai; Đắk Lắk + Phú Yên → PC Đắk Lắk; **tiếp nhận PC Ninh Thuận (từ EVNSPC) để lập PC Khánh Hòa**; **chuyển PC Đắk Nông về EVNSPC**. Nguồn chính thức EVNHCMC tường thuật lời EVNCPC: `https://www.evnhcmc.vn/Tintuc/chitiet/1659` (ngày đăng 13/11/2026). Số lượng 13 → 8 công ty và "127 đơn vị điện lực thành viên": `https://congthuong.vn/evncpc-tap-trung-nguon-luc-hoan-thanh-cac-chi-tieu-ke-hoach-nam-2026-477652.html`. Ngày hiệu lực 01/07/2025 lấy từ tìm kiếm báo (EVNSPC hoàn thành sắp xếp đến 1/7/2025); **chưa tìm được văn bản gốc trên cpc.vn nêu ngày**.
- Hệ quả: bất kỳ so sánh trước/sau 07/2025 của EVNCPC không cùng phạm vi (mất Đắk Nông, thêm Ninh Thuận). YoY 2026 công bố (+10,25% 6T, +9,79% 9T) tính trên nền đã quy đổi của nguồn; không có số 2025 quy đổi từng tháng để pipeline tự tính.
- Các năm 2019–2021 dùng scope `BASELINE` (13 tỉnh, gồm Đắk Nông, không có Ninh Thuận). Cần người điều phối thêm dòng `2025-07` vào `geography.json` (hiện cảnh báo "scope_version chưa có trong geography.json").
- Công ty CP Điện lực Khánh Hòa (058) vẫn liệt kê là đơn vị thành viên; chưa xác định sản lượng thương phẩm Khánh Hòa cũ có nằm trong số EVNCPC công bố trước 2025 hay không (khả năng không; cần xác minh).
