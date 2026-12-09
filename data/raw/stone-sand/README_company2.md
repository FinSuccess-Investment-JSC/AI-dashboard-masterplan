# obs_company2.csv - bổ sung doanh nghiệp đá (NNC, MDG) và khe VLB/KSB/DHA

Nguồn: Cơ sở dữ liệu thông tin của Wi (WiData document_miner, BCTN loại 8). Gõ tay từ bảng trích vào `scripts/stone_sand_company2_data.py`; `python scripts/stone_sand_company2_build.py` sinh lại CSV + manifest. Chỉ số THỰC HIỆN, không lấy kế hoạch. Không tự động hóa được (đọc BCTN mới mỗi năm). `data/raw/*` bị .gitignore nên file CSV/manifest phải `git add -f`.

Coverage (năm)
- NNC (Đá Núi Nhỏ): khai thác m3 2019-2022; tiêu thụ tấn 2019-2020 và m3 2021-2022 (đổi đơn vị, không nối); doanh thu 2019-2022 (+2024, 2025 định nghĩa khác, use_in_chain=no). BCTN 2023-2025 không in sản lượng.
- MDG (Miền Đông): sản lượng đá xây dựng tấn 2022-2025 (BCTN 2020/2021 không tìm thấy bảng sản lượng).
- VLB: theo mỏ 2020 (BCTN 2020 tr.13). 2019, 2021, 2022 KHÔNG có: kho Wi không có BCTN 2019; BCTN 2021/2022 chỉ in cơ cấu doanh thu và kế hoạch, không in bảng sản lượng theo mỏ.
- KSB: tổng 2024 (BCTN 2024 không tách mỏ; KSB theo mỏ 2022 đã có trong obs_company.csv). Thêm lùi khai thác đá hộc theo mỏ (m3) 2015-2018: kéo dài chuỗi m3 2019-2021 của obs_company.csv về 2015.
- DHA: theo mỏ tiêu thụ 2013-2014, sản xuất 2015, 2017, 2021; tổng sản xuất 2022. Chỉ có tổng (không tách mỏ) cho các năm còn lại.

Loại: C32 (chỉ 1 kỳ, 2021: 164.560 m3), QNC (xi măng; chỉ có kế hoạch đá XD), VCS (đá nhân tạo), các mã khác không tìm thấy số vận hành.

Cần đối chiếu
- KSB 2019: BCTN 2019 tr.38 in Phước Vĩnh 1.735.871 m3 (tổng 5.519.902) trong khi obs_company.csv có 1.732.833 (tổng 5.516.864) từ bảng khác cùng BCTN.
- DHA 2022: sản xuất 2.382.913 (BCTN 2022 tr.22) vs tiêu thụ 2.328.913 trong obs_company.csv (tr.11); có thể gõ nhầm một số.
- DHA 2021: số "sản xuất" theo mỏ (tr.22) tổng = 2.138.908, trùng số "tiêu thụ" 2021 trong obs_company.csv.

Giới hạn: không có giá bán công bố trực tiếp; không có số quý/tháng; NNC và DHA không có tỉnh theo mỏ trong nguồn (để trống).
