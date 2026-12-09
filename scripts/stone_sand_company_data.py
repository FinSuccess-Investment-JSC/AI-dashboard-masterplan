# -*- coding: utf-8 -*-
# Du lieu (exec boi stone_sand_company_build.py). Don vi goc: dong -> value ty dong.
def B(x): return round(x / 1e9, 6)
W = 'https://mcp.widata.vn/nguon/'
# ---------------- VLB: san luong tieu thu theo mo (BCTN) ----------------
VLB_MINE = {  # nam: (nguon, trang, pub, url, {mo: (sl m3, dt trieu dong)})
 2023: ('VLB BCTN 2023', 11, '2024-04-12', W+'AbvHYNbRAQsrXN5QZO_mYxQ', {'Tân Cang 1': (1574343, 311902), 'Thạnh Phú 1': (1681612, 255334), 'Thiện Tân 2': (1446627, 224641), 'Soklu 2': (192591, 32693), 'Soklu 5': (425144, 73299)}),
 2024: ('VLB BCTN 2025 (cột năm 2024)', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM', {'Tân Cang 1': (2588510, 465358), 'Thạnh Phú 1': (2033253, 326592), 'Thiện Tân 2': (2073994, 319995), 'Soklu 2': (351489, 57956), 'Soklu 5': (356467, 64841)}),
 2025: ('VLB BCTN 2025', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM', {'Tân Cang 1': (2433917, 468012), 'Thạnh Phú 1': (2279768, 417836), 'Thiện Tân 2': (2229529, 378756), 'Soklu 2': (426811, 73894), 'Soklu 5': (232999, 40601)}),
}
for y, (src, pg, pub, url, d) in VLB_MINE.items():
    for mine, (sl, dt) in d.items():
        extra = ' BCTN 2024 trang 8 in đơn vị là "m²" (nhầm); BCTN 2025 in cùng số theo m³.' if y == 2024 else ''
        add('VLB', 0, 'sales_volume', 'Y', str(y), sl, 'm3', sl, 'm3', src, pg, pub, url, mine=mine, prov='Đồng Nai', geo='pre_2025_07', notes='Sản lượng đá các loại tiêu thụ theo mỏ (bảng "Sản lượng và doanh thu tiêu thụ đá").' + extra)
        add('VLB', 0, 'segment_revenue', 'Y', str(y), round(dt / 1000, 3), 'billion_vnd', dt, 'million_vnd', src, pg, pub, url, mine=mine, prov='Đồng Nai', geo='pre_2025_07', notes='Doanh thu tiêu thụ đá theo mỏ (đá thành phẩm).' + extra)
for y, sl, src, pg, pub, url in [(2024, 7403714, 'VLB BCTN 2025 (cột 2024)', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM'), (2025, 7603025, 'VLB BCTN 2025', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM')]:
    add('VLB', 0, 'sales_volume', 'Y', str(y), sl, 'm3', sl, 'm3', src, pg, pub, url, prov='Đồng Nai', geo='pre_2025_07', notes='Tổng sản lượng đá các loại tiêu thụ toàn công ty (số in trong bảng tổng cộng). Năm 2024 cũng nêu trong BCTN 2024 trang 36: 7.403.714 m3.')
for y, dt, src, pg, pub, url in [(2024, 1234742, 'VLB BCTN 2025 (cột 2024)', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM'), (2025, 1379099, 'VLB BCTN 2025', 16, '2026-04-14', W+'AbKfQeeGARBvumkqAJ95hiM')]:
    add('VLB', 0, 'segment_revenue', 'Y', str(y), round(dt/1000, 3), 'billion_vnd', dt, 'million_vnd', src, pg, pub, url, prov='Đồng Nai', geo='pre_2025_07', notes='Tổng doanh thu tiêu thụ đá toàn công ty (bảng tổng cộng).')
# ---------------- VLB: doanh thu "ban dat, da" (thuyet minh BCTC, luy ke) ----------------
# {nam: {ky: (dong, nguon, trang, pub, url)}}; ky: Q1,H1,9M,FY
VD = {
 2019: {'Q1': (151331551912, 'BCTC quý 1/2019', 20, '2019-04-19', W+'AdyjmQKBlAQU-2uxpYndxD1d'), '9M': (503046933366, 'BCTC quý 3/2019', 21, '2019-10-21', W+'AaygowLOrQQVTta6Ihu2510X'), 'FY': (704776005384, 'BCTC kiểm toán 2019', 29, '2020-03-24', W+'AeuzgAKC5gMdubmIVv46-ua5')},
 2020: {'Q1': (141029750226, 'BCTC quý 1/2020', 20, '2020-04-20', W+'Abix4wG8qwMU2aXneT6p-wo8'), 'H1': (306605783135, 'BCTC soát xét 6T/2021 (cột kỳ trước)', 28, '2021-08-17', W+'AajUygGI9QIcO_WGrUO0veic'), '9M': (486009281912, 'BCTC quý 3/2021 (cột kỳ trước)', 19, '2021-10-21', W+'AZLF7gHwxAMTFyMOvzWojstj'), 'FY': (705801280888, 'BCTC kiểm toán 2020', 30, '2021-04-02', W+'Ady6pAHdqAIeltfvLaXnEsPZ')},
 2021: {'Q1': (165582816954, 'BCTC quý 1/2021', 19, '2021-04-22', W+'AeGW4QGEpgMTOvyjiylXDjKL'), 'H1': (357069236893, 'BCTC soát xét 6T/2021', 28, '2021-08-17', W+'AajUygGI9QIcO_WGrUO0veic'), '9M': (463902683218, 'BCTC quý 3/2021', 19, '2021-10-21', W+'AZLF7gHwxAMTFyMOvzWojstj'), 'FY': (653385295675, 'BCTC kiểm toán 2021', 28, '2022-03-30', W+'AazioAHcnwIcsdCH_hTLFGp0')},
 2022: {'Q1': (197766690876, 'BCTC quý 1/2022', 19, '2022-04-23', W+'AYqt3wH9ogMTApY9oOH772-0'), 'H1': (431697892206, 'BCTC soát xét 6T/2022', 30, '2022-08-12', W+'AcjYwQHQ4gIeWO28faE1LyNB'), '9M': (633982853164, 'BCTC quý 3/2022', 19, '2022-10-20', W+'AZ6I7QG7wAMT7AxKcLEd1GlH'), 'FY': (867500749300, 'BCTC kiểm toán 2022', 30, '2023-03-30', W+'AdbklQGWiAIemnJHUPvuLeIM')},
 2023: {'Q1': (173410194477, 'BCTC quý 1/2023', 19, '2023-04-21', W+'AZzh3QH0nQMTe55dVd4umSFs'), '9M': (480274356181, 'BCTC quý 3/2023', 19, '2023-10-20', W+'AazS6wHQvQMTb8Twv2DajxpU'), 'FY': (688775882856, 'BCTC kiểm toán 2023', 30, '2024-03-31', W+'AcCTkgHggQIe4oUWKHfVXKjC')},
 2024: {'Q1': (212761886268, 'BCTC quý 1/2024', 18, '2024-04-19', W+'AdO93AGMmwMSxz0H0k3xzSDk'), 'H1': (454492094610, 'BCTC soát xét 6T/2025 (cột kỳ trước)', 29, '2025-08-14', W+'Ady4rAG2twIdeNGAG0Pam9nr'), '9M': (670716909606, 'BCTC quý 3/2024', 19, '2024-10-21', W+'Acux6AHktgMTB7UauQb99UTu'), 'FY': (914182359433, 'BCTC kiểm toán 2024', 30, '2025-03-28', W+'AaX2mgHklQIemVE-knPJtOAB')},
 2025: {'H1': (533323805967, 'BCTC soát xét 6T/2025', 29, '2025-08-14', W+'Ady4rAG2twIdeNGAG0Pam9nr'), '9M': (758761900052, 'BCTC quý 3/2025', 20, '2025-10-20', W+'Afr45QGosQMUONdhuOOMipGU'), 'FY': (1042457571785, 'BCTC kiểm toán 2025', 33, '2026-03-31', W+'AZatTLaXASGVryxY-RPMgh8')},
}
QEND = {'Q1': 1, 'H1': 2, '9M': 3, 'FY': 4}
PREV = {'H1': 'Q1', '9M': 'H1', 'FY': '9M'}
def G(y): return 'post_2025_07' if y >= 2025 else 'pre_2025_07'
def emit_vlb_rev(D, basis, tag, basis_note):
    MT = 'dat_da_' + basis
    for y, ks in D.items():
        for k, (v, src, pg, pub, url) in ks.items():
            q = QEND[k]
            add('VLB', 0, 'segment_revenue_ytd', 'Q', f'{y}Q{q}', B(v), 'billion_vnd', v, 'dong', src, pg, pub, url, prov='Đồng Nai', geo=G(y), mtype=MT, status='official_actual', notes=f'Doanh thu "bán đất, đá" lũy kế {k} (thuyết minh BCTC VI.1a). {basis_note}', use='yes' if k != 'Q1' else 'yes', spec=tag)
            if k == 'Q1':
                add('VLB', 0, 'segment_revenue', 'Q', f'{y}Q1', B(v), 'billion_vnd', v, 'dong', src, pg, pub, url, prov='Đồng Nai', geo=G(y), mtype=MT, notes=f'Doanh thu "bán đất, đá" quý 1 (= lũy kế Q1). {basis_note}', spec=tag)
            elif PREV[k] in ks:
                pv = ks[PREV[k]][0]
                add('VLB', 0, 'segment_revenue', 'Q', f'{y}Q{q}', B(v - pv), 'billion_vnd', v - pv, 'dong', src + ' − ' + ks[PREV[k]][1], pg, pub, url, prov='Đồng Nai', geo=G(y), mtype=MT, notes=f'Quý = lũy kế {k} − lũy kế {PREV[k]} (tự trừ từ hai số công bố cùng định nghĩa). {basis_note}', spec=tag)
emit_vlb_rev(VD, 'old', 'dat_da_dinh_nghia_truoc_2026', 'Mục gộp đất và đá (không tách riêng đá thành phẩm); định nghĩa trước tái phân loại 2026, không nối với số 2026.')
VD26 = {
 2025: {'H1': (715587702651, 'BCTC bán niên 2026 (cột kỳ trước, đã trình bày lại)', 34, '2026-08-14', W+'AevyGs9OIpWugfgLNhSkhg'), '9M': (1030729074145, 'BCTC quý 3/2026 (cột kỳ trước, đã trình bày lại)', 23, '2026-10-19', W+'AczlsQH9wQIX7a3H8BpCzMCB')},
 2026: {'H1': (790872867660, 'BCTC bán niên 2026', 34, '2026-08-14', W+'AevyGs9OIpWugfgLNhSkhg'), '9M': (1232521971894, 'BCTC quý 3/2026', 23, '2026-10-19', W+'AczlsQH9wQIX7a3H8BpCzMCB')},
}
emit_vlb_rev(VD26, 'new', 'dat_da_trinh_bay_lai_2026', 'Định nghĩa 2026: mục "bán đất, đá" lớn hơn nhiều so với số công bố gốc cùng kỳ 2025 (H1/2025 gốc 533,3 tỷ, 9T/2025 gốc 758,8 tỷ) do VLB trình bày lại/gộp thêm hàng hóa; KHÔNG nối với chuỗi trước.')
# ---------------- DHA ----------------
DHA = {  # nam: (sl m3, dt bhcc 1000d, nguon, trang, pub, url)
 2019: (2203449, 331527075, 'DHA BCTN 2019', 19, '2020-03-30', W+'AZP4jQHM-AETaeQ5fNBaGFxl'),
 2020: (2493016, 382489227, 'DHA BCTN 2020', 20, '2021-03-29', W+'AcjMjQGw-AEUnxA1PLsGDDoP'),
 2021: (2138908, 337422824, 'DHA BCTN 2022 (cột TH 2021)', 11, '2023-04-05', W+'Ac3DjQGp-AEL2MorVmVC6YiX'),
 2022: (2328913, 387820074, 'DHA BCTN 2022', 11, '2023-04-05', W+'Ac3DjQGp-AEL2MorVmVC6YiX'),
 2023: (2201128, 375398154, 'DHA BCTN 2023', 10, '2024-04-09', W+'AbrKcfzeAQqTqm6UQUsHGj4'),
 2024: (1677623, 296193414, 'DHA BCTN 2024', 7, '2025-05-12', W+'AY7rXfDPAQf80jDvWqcFYs0'),
 2025: (1808650, 395364600, 'DHA BCTN 2025', 6, '2026-04-08', W+'AZinCosuBt8uFaw5Oezpkg'),
}
for y, (sl, dt, src, pg, pub, url) in DHA.items():
    add('DHA', 0, 'sales_volume', 'Y', str(y), sl, 'm3', sl, 'm3', src, pg, pub, url, prov='Đồng Nai', geo='pre_2025_07', notes='"Tổng sản phẩm đá các loại tiêu thụ" toàn công ty (các mỏ Thạnh Phú 2, Tân Cang 3, Núi Gió…); BCTN không tách mỏ cho các năm này trong bảng chỉ tiêu.')
    add('DHA', 0, 'revenue', 'Y', str(y), round(dt / 1e6, 3), 'billion_vnd', dt, 'thousand_vnd', src, pg, pub, url, prov='Đồng Nai', geo='pre_2025_07', mtype='doanh_thu_ban_hang_ccdv', notes='Doanh thu bán hàng và cung cấp dịch vụ (gần như toàn bộ là đá).')
