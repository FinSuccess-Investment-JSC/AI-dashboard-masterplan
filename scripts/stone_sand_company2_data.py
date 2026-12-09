# -*- coding: utf-8 -*-
# Du lieu (exec boi stone_sand_company2_build.py). Doc tu Co so du lieu thong tin cua Wi (BCTN), chi so THUC HIEN.
W = 'https://mcp.widata.vn/nguon/'
# ---- VLB 2020 theo mo (BCTN 2020 tr.13; nguon in don vi "m2" - nham, hieu la m3) ----
for mine, dt, sl in [('Tân Cang 1', 265996, 1642062), ('Thạnh Phú 1', 277620, 2060130), ('Thiện Tân 2', 282916, 2221546), ('Soklu 2', 35812, 237265), ('Soklu 5', 73875, 442607)]:
    u = W+'AeW50QHa_QINqk8Ubcm_BnhD'
    add('VLB', 0, 'sales_volume', 'Y', '2020', sl, 'm3', sl, 'm²(in nhầm)', 'VLB BCTN 2020', 13, '2021-04-16', u, mine=mine, prov='Đồng Nai', geo='pre_2025_07', notes='Sản lượng đá tiêu thụ theo mỏ năm 2020; nguồn in đơn vị "m²" (nhầm, các năm sau in m³ cùng quy mô).')
    add('VLB', 0, 'segment_revenue', 'Y', '2020', round(dt/1000, 3), 'billion_vnd', dt, 'million_vnd', 'VLB BCTN 2020', 13, '2021-04-16', u, mine=mine, prov='Đồng Nai', geo='pre_2025_07', notes='Doanh thu tiêu thụ đá theo mỏ năm 2020.')
# ---- KSB ----
add('KSB', 0, 'extraction_volume', 'Y', '2024', 2262051, 'm3', 2262051, 'm³', 'KSB BCTN 2024', 38, '2025-04-21', W+'AeLaWb-xASZ11fnsIoj32NI', geo='pre_2025_07', notes='"Sản lượng đá khai thác/tiêu thụ" thực hiện 2024 (kế hoạch 3.500.000, đạt 64,6%); BCTN 2024 không in theo mỏ.')
KSB_OLD = [  # nam, nguon, trang, pub, url, {mo: sl}, tong
 (2015, 'KSB BCTN 2016 (cột TH 2015)', 47, '2017-05-11', W+'Ad7bhQHB8QEvwJ1Qa8iBUV8R', {'Tân Đông Hiệp': 2057004, 'Phước Vĩnh': 677262, 'Tân Mỹ': 600129}, 3334395),
 (2016, 'KSB BCTN 2016', 47, '2017-05-11', W+'Ad7bhQHB8QEvwJ1Qa8iBUV8R', {'Tân Đông Hiệp': 2226153, 'Phước Vĩnh': 824107, 'Tân Mỹ': 832752}, 3883012),
 (2017, 'KSB BCTN 2017', 27, '2018-04-23', W+'AZPhiwHd9QEbgkzWk-WioHAB', {'Tân Đông Hiệp': 2156351, 'Phước Vĩnh': 1325079, 'Tân Mỹ': 763663}, 4245093),
 (2018, 'KSB BCTN 2018', 28, '2019-04-18', W+'AcvIgQHf7gEcIQ2ltwVLOQxe', {'Tân Đông Hiệp': 1452179, 'Phước Vĩnh': 1601354, 'Tân Mỹ': 933617, 'HTX Thăng Long (Thiện Tân 7)': 193099}, 4180250),
]
for y, src, pg, pub, url, d, tot in KSB_OLD:
    for mine, sl in d.items():
        add('KSB', 0, 'extraction_volume', 'Y', str(y), sl, 'm3', sl, 'm³', src, pg, pub, url, mine=mine, prov='Đồng Nai' if 'Thăng Long' in mine else 'Bình Dương', geo='pre_2025_07', notes='Khai thác đá hộc theo mỏ, cột thực hiện (không phải kế hoạch). Cùng định nghĩa/đơn vị m³ với KSB 2019-2021 trong obs_company.csv.')
    add('KSB', 0, 'extraction_volume', 'Y', str(y), tot, 'm3', tot, 'm³', src, pg, pub, url, geo='pre_2025_07', notes='Dòng tổng khai thác đá hộc của nguồn (cột thực hiện).')
# ---- DHA theo mo ----
DM = 'Mỏ '
D14 = W+'AYSGjwGt-QEeNSKieWkVwRZr'
for mine, a, b in [('Hóa An', 181302, 98554), ('Thường Tân', 236395, 276000), ('Núi Gió', 138935, 198924), ('Tân Cang 3', 243998, 315791), ('Thạnh Phú 2', 628766, 715936)]:
    for y, v in [(2013, a), (2014, b)]:
        add('DHA', 0, 'sales_volume', 'Y', str(y), v, 'm3', v, 'm3', 'DHA BCTN 2014', 30, '2015-04-13', D14, mine=DM+mine, notes='Sản lượng tiêu thụ theo mỏ (bảng "Hoạt động sản xuất và tiêu thụ của từng mỏ đá"), cột thực hiện 2013 và 2014.')
for y, v in [(2013, 1429396), (2014, 1605205)]:
    add('DHA', 0, 'sales_volume', 'Y', str(y), v, 'm3', v, 'm3', 'DHA BCTN 2014', 30, '2015-04-13', D14, notes='Tổng SL tiêu thụ các mỏ, dòng tổng của nguồn.')
DP = [  # nam, nguon, trang, pub, url, {mo: sl}, tong
 (2015, 'DHA BCTN 2015', 17, '2016-04-07', W+'AYrdjAG49wER1g50_PZKYFJi', {'Hóa An': 106294, 'Thường Tân': 76435, 'Núi Gió': 155077, 'Tân Cang 3': 322762, 'Thạnh Phú 2': 1109976}, 1770544),
 (2017, 'DHA BCTN 2017', 21, '2018-04-12', W+'AfHiiwHe9QEV2OpHYN_P1ImF', {'Núi Gió': 275562, 'Tân Cang 3': 417205, 'Thạnh Phú 2': 1026957}, 1719724),
 (2021, 'DHA BCTN 2021', 22, '2022-03-29', W+'AfrDa8bZARa3tpVbFoMhdDA', {'Núi Gió': 318747, 'Tân Cang 3': 668889, 'Thạnh Phú 2': 1151272}, 2138908),
]
for y, src, pg, pub, url, d, tot in DP:
    for mine, sl in d.items():
        add('DHA', 0, 'production_volume', 'Y', str(y), sl, 'm3', sl, 'm3', src, pg, pub, url, mine=DM+mine, notes='Sản phẩm đá các loại SẢN XUẤT theo mỏ (bảng chỉ tiêu, cột thực hiện); khác metric sales_volume.')
    add('DHA', 0, 'production_volume', 'Y', str(y), tot, 'm3', tot, 'm3', src, pg, pub, url, notes='Tổng sản phẩm sản xuất, dòng tổng của nguồn.')
add('DHA', 0, 'production_volume', 'Y', '2022', 2382913, 'm3', 2382913, 'm3', 'DHA BCTN 2022', 22, '2023-04-05', W+'AfHDjQGp-AEW0LWgIT31puLr', notes='Tổng sản phẩm đá các loại (thực hiện 2022). Lưu ý obs_company.csv ghi sản lượng TIÊU THỤ 2022 = 2.328.913 (BCTN 2022 tr.11): chênh 54.000 so với số sản xuất này; cần đối chiếu tờ gốc.')
# ---- NNC (Da Nui Nho; Nui Nho Binh Duong + chi nhanh Mui Tau Binh Phuoc, tong cong ty) ----
N = [  # nam, nguon, trang, pub, url, khai thac m3, tieu thu, don vi tieu thu, doanh thu 1000d
 (2019, 'NNC BCTN 2020 (cột TH 2019)', 9, '2021-04-13', W+'AdPg0QGbgQMJMBEJ5hYdD7EN', 2689855, 3062232, 'tonne', 516456886),
 (2020, 'NNC BCTN 2020', 9, '2021-04-13', W+'AdPg0QGbgQMJMBEJ5hYdD7EN', 1463404, 2186101, 'tonne', 401540601),
 (2021, 'NNC BCTN 2021', 8, '2022-04-14', W+'AYmaba7bAQh5INYEA53EprQ', 746525, 821093, 'm3', 170536181),
 (2022, 'NNC BCTN 2022', 15, '2023-04-13', W+'AeOYxAGQ4gIP0CVHJovArR_e', 418073, 458396, 'm3', 127283000),
]
for y, src, pg, pub, url, kt, tt, tu, dt in N:
    add('NNC', 0, 'extraction_volume', 'Y', str(y), kt, 'm3', kt, 'm³', src, pg, pub, url, notes='Đá khai thác (m³), cột thực hiện. Toàn công ty (mỏ Núi Nhỏ Bình Dương + Mũi Tàu Bình Phước), BCTN không tách mỏ.')
    add('NNC', 0, 'sales_volume', 'Y', str(y), tt, tu, tt, 'tấn' if tu == 'tonne' else 'm³', src, pg, pub, url, notes='Đá tiêu thụ. Đơn vị in "Tấn" cho 2019-2020 (khác m³ của 2021-2022; không quy đổi, không nối chuỗi).' if tu == 'tonne' else 'Đá tiêu thụ (m³), cột thực hiện.', use='yes')
    add('NNC', 0, 'revenue', 'Y', str(y), round(dt/1e6, 3), 'billion_vnd', dt, 'thousand_vnd', src, pg, pub, url, mtype='doanh_thu_cung_cap_hang_hoa_dich_vu', notes='Doanh thu (bảng kết quả SXKD).' + (' Gồm 36,296 tỷ hoàn tiền thuê đất; doanh thu SXKD 90,987 tỷ.' if y == 2022 else ''))
for y, v, src, pg, pub, u in [(2024, 291.036, 'NNC BCTN 2024', 14, '2025-04-11', W+'Aa_bXefPAQ6EpM4XnYgj8l8'), (2025, 409.872, 'NNC BCTN 2025', 14, '2026-03-26', W+'Af2SBNctDvXDjBMaA1VERw')]:
    add('NNC', 0, 'revenue', 'Y', str(y), v, 'billion_vnd', v*1000, 'million_vnd', src, pg, pub, u, mtype='doanh_thu_tong', notes='Doanh thu thực hiện (BCTN 2024/2025 chỉ in doanh thu và lợi nhuận, không in sản lượng; định nghĩa tổng doanh thu, không nối với chuỗi 2019-2022).', use='no')
# ---- MDG (Mien Dong; Xi nghiep San xuat da Mien Dong, Binh Duong) ----
for y, v, pg, pub, u in [(2022, 1584257, 45, '2023-03-30', 'Aaj2cLjeAS0uUPCNt1XVIHA'), (2023, 1232048, 43, '2024-04-04', 'AbybrgGfuQIryabev2PWrhpw'), (2024, 1011177, 68, '2025-04-14', 'Ab3YpwGQrQJEqIyQpZFWSd6N'), (2025, 1016061, 48, '2026-03-21', 'AeSHDP4vMNU65jHojIwkSQ')]:
    add('MDG', 0, 'production_volume', 'Y', str(y), v, 'tonne', v, 'tấn', f'MDG BCTN {y}', pg, pub, W+u, prov='Bình Dương', geo='pre_2025_07' if y < 2025 else 'post_2025_07', notes='"Sản lượng năm — Sản phẩm đá xây dựng" (mục Quản lý nguồn nguyên liệu), đơn vị tấn. Là sản lượng sản xuất/bán ra theo nguồn gọi là "sản lượng"; không rõ khai thác hay tiêu thụ. Tỉnh theo BCTN 2020 (XN đá Miền Đông, Bình Dương); 2025 sau sáp nhập chưa kiểm tên tỉnh.')
