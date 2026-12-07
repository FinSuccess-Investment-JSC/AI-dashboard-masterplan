# Kiểm kê cấp công ty điện lực tỉnh/thành (PC_<MÃ>) — điện thương phẩm

Ngày khảo sát: 07/12/2026. File thô: `raw/provincial_pc.json` — **0 bản ghi** (không PC nào có chuỗi tháng/quý đủ tốt để nạp).

## Phương pháp (khảo sát mẫu, chưa phải toàn bộ 60+ PC)

1. Nhóm EVNCPC (8 PC sau 01/07/2025: Quảng Trị, Đà Nẵng, Huế, Quảng Ngãi, Gia Lai, Đắk Lắk, Khánh Hòa, ...): mở trang chủ các website `pcdanang/pchue/pcquangtri/pcquangngai/pcgialai/pcdaklak/pckhanhhoa.cpc.vn`. Duyệt toàn bộ mục tin của `pcgialai.cpc.vn` (341 trang, 580 bài) làm mẫu; PC Đà Nẵng và PC Huế không có phân trang dạng duyệt được bằng cách này nên chỉ kiểm tra trang chủ.
2. Nhóm EVNSPC: `pcdongnai.evnspc.vn`, `pccantho.evnspc.vn` (truy cập được; trang chủ chỉ có tin, thông báo giá điện, phương thức vận hành). Các tên miền PC của EVNNPC đoán (`pchaiphong.evnnpc.vn`, `pcquangninh.evnnpc.vn`, `pcthanhhoa.evnnpc.vn`, `pcnghean.evnnpc.vn`) **không phân giải được** — chưa biết tên miền đúng, cần danh sách chính thức.
3. Tìm kiếm web theo PC Hải Phòng, Đồng Nai, Quảng Ninh, Cần Thơ.

## Kết quả

Không PC nào có chuyên mục/đều đặn công bố điện thương phẩm theo tháng hoặc quý. Số liệu chỉ rời rạc trong bài tin (lũy kế 6 tháng/9 tháng/năm, một số bài có tăng trưởng theo nhóm), không có chuỗi, không có GWh theo nhóm:

| PC | Gì khai thác được | Kỳ | Breakdown nhóm | URL | Quyết định |
|---|---|---|---|---|---|
| PC Gia Lai (mới, gộp Gia Lai + Bình Định từ 01/07/2025) | lũy kế 6T/2026 2.525 triệu kWh (+10,72%) | 6T/2026 | không | `https://pcgialai.cpc.vn/Tin-tuc-su-kien/Tin-tuc-chi-tiet/articleId/110291` | không nạp (điểm đơn lẻ) |
| PC Gia Lai | lũy kế 9T/2026 3.804,54 triệu kWh (+9,71%); **YoY theo nhóm**: nông-lâm-thủy sản +16,63%, công nghiệp-xây dựng +6,82%, thương mại-khách sạn-nhà hàng +9,41%, quản lý tiêu dùng +9,29% | 9T/2026 | chỉ YoY lũy kế, không GWh | `.../articleId/113953` (05/10/2026) | không nạp (một điểm; không đủ chuỗi) |
| Điện lực Chư Păh (đơn vị con PC Gia Lai) | sản lượng năm 2021 42,15 triệu kWh → 2026 dự kiến 74,38 triệu kWh | năm | không | `.../articleId/114999` | ngoài phạm vi PC |
| PC Đồng Nai | kế hoạch 2026 (20.815 triệu kWh); lũy kế 7T/2022 8.969 triệu kWh (qua báo) | rời rạc | không | `https://pcdongnai.evnspc.vn/` | không nạp |
| PC Hải Phòng | dự báo 2026 19.080 triệu kWh (+8,95%) trong văn bản UBND TP | năm (kế hoạch) | không | `https://cdn.haiphong.gov.vn/gov-hpg/6813/tintuc/2026/7/231-phuong-an-cung-cap-dien-thanh-pho-gd-2026-2030..signed639202464875816471.pdf` | không nạp (kế hoạch) |

## Thay đổi địa bàn PC (từ 01/07/2025)

Số PC tỉnh giảm do sáp nhập: EVNCPC 13 → 8 (xem `evncpc.md`), EVNHCMC nhận PC Bình Dương và PC Bà Rịa – Vũng Tàu từ EVNSPC (xem `evnhcmc.md`), EVNSPC 19 → 8 (theo báo), PC Đắk Nông chuyển EVNCPC → EVNSPC, PC Ninh Thuận chuyển EVNSPC → EVNCPC. Mọi PC tỉnh đều đổi phạm vi tại mốc này (mã PC cũ như `PC_BINHDINH`, `PC_QUANGNAM`... không còn tương đương mã mới `PC_GIALAI`, `PC_DANANG`...). Nếu sau này nạp PC, bắt buộc tách scope trước/sau `2025-07`.

## Hướng khai thác tiếp (ngoài phạm vi website PC)

- "Bản tin EVN" (`https://evn.com.vn/userfile/User/tcdl/files/<năm>/<tháng>/BanTinEVNSo...pdf`) và báo cáo Sở Công Thương/Cục Thống kê tỉnh (ví dụ báo cáo Thanh Hóa: công nghiệp-xây dựng ~277 triệu kWh/tháng 12) có thể có số cấp tỉnh theo thành phần, đúng nhóm chuẩn hơn; **chưa kiểm** (thuộc nguồn khác, không phải website PC).
- Nếu cần cấp tỉnh hằng tháng cho Chart 10–12, nên dùng các tổng công ty (xem kết luận) thay vì PC.
