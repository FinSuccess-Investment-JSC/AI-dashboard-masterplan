# obs_company.csv - dữ liệu vận hành doanh nghiệp đá (VLB, DHA, KSB)

Nguồn: "Cơ sở dữ liệu thông tin của Wi" (WiData document_miner: thuyết minh BCTC, BCTN, nghị quyết ĐHĐCĐ, giải trình KQKD). Số liệu gõ tay từ bảng trích dẫn vào `scripts/stone_sand_company_data.py`; `python scripts/stone_sand_company_build.py` sinh lại CSV + manifest. Không tự động cập nhật được (cần đọc tài liệu mới); mỗi kỳ BCTC mới phải thêm dòng.

Coverage thực tế
- VLB: sản lượng tiêu thụ theo 5 mỏ + tổng, doanh thu đá theo mỏ: năm 2023, 2024, 2025 (BCTN chỉ in theo mỏ từ BCTN 2023; năm 2019-2022 chưa tìm được bảng thực hiện). Doanh thu mục "bán đất, đá" (thuyết minh BCTC, gộp đất + đá): lũy kế + quý suy ra 2019-2025 (thiếu H1/2019, H1/2023, Q1/2025, Q1/2026) và 9T-2026 theo định nghĩa trình bày lại 2026 (không nối với chuỗi trước).
- DHA: sản lượng đá tiêu thụ toàn công ty và doanh thu bán hàng-CCDV theo năm 2019-2025 (không tách mỏ, không có số quý).
- KSB: khai thác đá theo mỏ (2019-2023; đơn vị in m3 2019-2021, "tấn" 2022-2023, không nối), sản lượng đá khai thác/tiêu thụ 2025 (tổng); doanh thu bộ phận khoáng sản / cho thuê KCN (2018, 2020, H1/2023, 2023, 2025, H1/2026); doanh thu hợp nhất quý tách bán hàng-dịch vụ vs cho thuê đất KCN (Q3/2023, Q3/2024, Q1-Q3 2025, Q1-Q3 2026).

Giới hạn
- Chưa có giá bán bình quân công bố trực tiếp (không tìm thấy); không có sản lượng theo quý của VLB/DHA/KSB.
- Doanh thu "đất, đá" của VLB gồm cả đất san lấp/đá phong hóa; doanh thu theo mỏ (năm) là đá thành phẩm.
- Quý suy ra từ lũy kế ghi rõ trong notes (metric `segment_revenue` freq Q); dòng lũy kế gốc ở metric `segment_revenue_ytd`.
- Không có doanh nghiệp khác (C32, NNC, CDN...) - chưa kiểm.
