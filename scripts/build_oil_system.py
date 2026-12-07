#!/usr/bin/env python3
"""Sinh data/oil/oil-system.json cho bản đồ Dầu khí › Tổng quan › 02 Hệ thống dầu (06/12/2026).

Nhập tay có nguồn từng dòng (cùng tinh thần data/fertilizer/gas-system.json): mỗi tài sản/tuyến có `sources` riêng (url, ngày, phạm vi).
Quy tắc: không tạo tọa độ, tuyến ống, lưu lượng; thiếu dữ liệu = None (null); vị trí chỉ cấp khu vực ghi `location_accuracy`.
Tài sản không có vị trí xác minh được để latitude/longitude = null: bản đồ không vẽ, chỉ liệt kê trong thẻ khi chọn bộ lọc.
Sửa dữ liệu ở file này rồi chạy: python scripts/build_oil_system.py
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'oil' / 'oil-system.json'
TODAY = '2026-12-06'

# ---- Nguồn (id → tiêu đề, url, ngày công bố) ----
SRC = {
 'bsr_dq': ('BSR · Giới thiệu Nhà máy Lọc dầu Dung Quất (trang tiếng Anh)', 'https://bsr.com.vn/web/bsr-eng/about-dung-quat-refinery', None),
 'bsr_bctn25': ('BSR · Báo cáo thường niên 2025', 'https://bsr.com.vn/c/document_library/get_file?uuid=bece7a50-0e45-ca15-d938-3a0b2f6929c5&groupId=37629&download=true', '2026-04-15'),
 'dbnd_bsr': ('Báo Đại biểu Nhân dân · BSR giữ vững nhịp vận hành an toàn, hiệu quả', 'https://daibieunhandan.vn/bsr-giu-vung-nhip-van-hanh-an-toan-hieu-qua-va-hat-nhan-tien-phong-ve-loc-hoa-dau-10442026.html', '2026-11-04'),
 'tuoitre_dq': ('Tuổi Trẻ · Dung Quất vận hành hết công suất giữa biến động thị trường', 'https://news.tuoitre.vn/vietnams-dung-quat-refinery-runs-at-full-capacity-amid-global-energy-market-volatility-103260309123923356.htm', '2026-03-09'),
 'tcta_bsr': ('Tạp chí Toàn Ảnh · BSR trong tầm nhìn phát triển trung tâm lọc hóa dầu', 'https://tapchitoaan.vn/index.php/bsr-trong-tam-nhin-phat-trien-trung-tam-loc-hoa-dau-va-nang-luong-quoc-gia16799.html', '2026-11-26'),
 'pvn_dq_upg': ('Petrovietnam · Dự án nâng cấp mở rộng NMLD Dung Quất bước vào giai đoạn mới', 'https://petrovietnam.vn/the-dung-quat-refinery-upgrade-project-enters-a-new-phase-of-development-34382', '2026-07-15'),
 'stockbiz_epc': ('Stockbiz · Ký hợp đồng EPC dự án nâng cấp mở rộng NMLD Dung Quất', 'https://stockbiz.vn/tin-tuc/ky-hop-dong-epc-du-an-nang-cap-mo-rong-nha-may-loc-dau-dung-quat/40834436', '2026-07-09'),
 'refinery_timeline': ('Dashboard · data/oil/refinery/dung_quat_expansion_timeline.json (VnEconomy 09/07/2026, Báo Nhân Dân 02/12/2026)', 'https://nhandan.vn/ban-giao-mat-bang-du-an-nang-cap-mo-rong-nha-may-loc-dau-dung-quat-cho-nha-thau-epc-post1006974.html', '2026-12-02'),
 'hp_ns': ('Hydrocarbon Processing · Nghi Son refinery secures crude supplies through November, mostly from Kuwait', 'https://hydrocarbonprocessing.com/news/2026/10/vietnams-nghi-son-refinery-secures-crude-supplies-through-november-mostly-from-kuwait/', '2026-10-02'),
 'ot_ns': ('Offshore Technology · Nghi Son Oil Refinery and Petrochemical Project (tài liệu trước khi vận hành)', 'https://www.offshore-technology.com/projects/nghi-son-oil-refinery-and-petrochemical-project/', None),
 'nsrp': ('NSRP · nsrp.vn (trang chủ)', 'https://nsrp.vn/', None),
 'oed_ruby': ('Offshore Energy Today/OE Digital · MISC, PTSC gia hạn FPSO Ruby II', 'https://www.oedigital.com/news/535760-misc-ptsc-extend-ruby-ii-fpso-operations-offshore-vietnam', '2026-02-16'),
 'yinson_fleet': ('Yinson Production · Fleet', 'https://yinson-production.com/our-business/fleet', None),
 'ot_chimsao': ('Offshore Technology · Chim Sáo oil field', 'https://www.offshore-technology.com/projects/chimsaooilfieldvietn/', None),
 'ot_stv': ('Offshore Technology · Sư Tử Vàng', 'https://www.offshore-technology.com/projects/su-tu-vang/', '2011-08-24'),
 'ml_ldv': ('MarineLink · Yinson Production đặt tên FSO cho mỏ Lạc Đà Vàng của Murphy', 'https://www.marinelink.com/news/yinson-production-names-fso-murphys-lac-540596', '2026-06-24'),
 'bcp_fso5': ('Báo Chính phủ · FSO-5 neo tại mỏ Bạch Hổ', 'https://en.baochinhphu.vn/fso5-to-anchor-at-bach-ho-field-1116930.htm', '2010-05-11'),
 'ot_bachho': ('Offshore Technology · Hồ sơ mỏ Bạch Hổ và Rồng', 'https://www.offshore-technology.com/marketdata/oil-gas-field-profile-bach-ho-white-tiger-and-rong-dragon-conventional-oil-field-vietnam/', '2024-11-06'),
 'vnplus_vsp': ('VietnamPlus · Vietsovpetro khôi phục sản lượng trên 3 triệu tấn quy dầu', 'https://en.vietnamplus.vn/vietsovpetro-restores-output-above-3-million-tonnes-of-oil-equivalent-post335428.vnp', '2026-01-05'),
 'pvn_psc151': ('Petrovietnam · Ký PSC Lô 15-1', 'https://petrovietnam.vn/signing-psc-block-15-1-ensuring-sustainable-production-output-of-petrovietnam-29345', '2025-06-23'),
 'ot_rangdong': ('Offshore Technology · Rạng Đông', 'https://www.offshore-technology.com/projects/rang-dong/', '2013-03-10'),
 'ot_stt': ('Offshore Technology · Sư Tử Trắng', 'https://www.offshore-technology.com/projects/su-tu-trang-gas-field-vietnam/', '2013-11-25'),
 'ot_daihung': ('Offshore Technology · Hồ sơ mỏ Đại Hùng', 'https://www.offshore-technology.com/marketdata/dai-hung-great-big-bear-conventional-oil-field-vietnam/', '2024-11-06'),
 'wiki_daihung': ('Wikipedia · Đại Hùng oilfield (tọa độ không dẫn nguồn)', 'https://en.wikipedia.org/wiki/Đại_Hùng_oilfield', None),
 'baodautu_dh3': ('Báo Đầu tư · Dự án Đại Hùng giai đoạn 3 đón dòng dầu thương mại đầu tiên', 'https://baodautu.vn/du-an-dai-hung-giai-doan-3-don-dong-dau-thuong-mai-dau-tien-d280549.html', '2025-05-09'),
 'pvn_pm3': ('Petrovietnam · Lô PM3-CAA', 'https://petrovietnam.vn/pm3-caa-block-a-symbol-of-international-partnership-for-peace-and-sustainable-development-28208', '2025-04-10'),
 'hibiscus': ('Hibiscus Petroleum · Tài sản tại Việt Nam (FY2026)', 'https://www.hibiscuspetroleum.com/asset-portfolio/vietnam/', None),
 'worldoil_ldv': ('World Oil · Murphy báo phát hiện dầu và khai thác đầu tiên tại Lạc Đà Vàng', 'https://worldoil.com/news/2026/10/12/murphy-oil-reports-vietnam-oil-discovery-first-production-at-lac-da-vang/', '2026-10-12'),
 'theleader_hsv': ('TheLEADER · Mỏ dầu Hải Sư Vàng: kỳ vọng và điểm nghẽn', 'https://theleader.vn/mo-dau-hai-su-vang-ky-vong-va-diem-nghen-khai-thac-dau-khi-d44141.html', '2026-01-29'),
 'vcci_st2b': ('VCCI · Đón nhận dòng khí đầu tiên từ Sư Tử Trắng giai đoạn 2B', 'https://vcci.com.vn/tin-tuc/chinh-thuc-don-nhan-dong-khi-dau-tien-vuot-xa-du-kien-tu-mo-su-tu-trang-giai-doan-2b', '2026-06-30'),
 'oilgas_crd': ('oilgas.vn · Repsol cam kết phát triển Cá Rồng Đỏ (bài 2016, đã cũ)', 'https://oilgas.vn/threads/repsol-committed-to-crd-development-offshore-vietnam.9236', None),
 'nhandan_nvp': ('Báo Nhân Dân · Kiến nghị sớm chấp thuận chủ trương tổ hợp lọc hóa dầu Nam Vân Phong', 'https://nhandan.vn/ocop/kien-nghi-som-chap-thuan-chu-truong-dau-tu-du-an-to-hop-loc-hoa-dau-nam-van-phong-post979635.html', '2026-08-04'),
 'vnb_reserve': ('VnBusiness · Thống nhất mô hình đầu tư kho dự trữ dầu thô tại Nghi Sơn', 'https://vnbusiness.vn/thong-nhat-mo-hinh-dau-tu-xay-dung-kho-du-tru-dau-tho-tai-nghi-son.html', '2026-04-01'),
 'tcct_b12': ('Tạp chí Công Thương · Đến với nguồn mạch quốc gia kỳ 3: B12 trên chặng đường mới', 'https://tapchicongthuong.vn/den-voi--nguon-mau-quoc-gia---ky-3--b12--tren-chang-duong-moi-23576.htm', '2014-07-24'),
 'tcct_dg': ('Tạp chí Công Thương · Thầm lặng Đức Giang', 'https://tapchicongthuong.vn/tham-lang-duc-giang-80498.htm', '2021-04-21'),
 'plx_nhabe': ('Petrolimex Sài Gòn · Tổng kho xăng dầu Nhà Bè', 'https://saigon.petrolimex.com.vn/content/introduction/nha-be-oil-terminal.html', '2013-06-17'),
 'vnb_vpt': ('VnBusiness · Petrolimex muốn biến kho ngoại quan Vân Phong thành điểm trung chuyển quốc tế', 'https://vnbusiness.vn/petrolimex-muon-bien-kho-ngoai-quan-van-phong-thanh-diem-trung-chuyen-quoc-te.html', '2016-03-07'),
 'hq_t10': ('Doanh nghiệp Kinh tế xanh · Nhập dầu thô từ Oman, UAE, Iraq 10 tháng đạt 10,69 triệu tấn (theo Hải quan)', 'https://doanhnghiepkinhtexanh.vn/viet-nam-nhap-dau-tho-tu-oman-uae-iraq-10-thang-dat-1069-trieu-tan-a56383.html', '2026-11-24'),
 'vietbao_t11': ('Vietbao · Nhập khẩu 9,5 triệu tấn xăng dầu đến giữa tháng 11/2026', 'https://vietbao.vn/viet-nam-chi-107-ty-usd-nhap-khau-95-trieu-tan-xang-dau-tinh-den-giua-thang-112026-616873.html', '2026-11-23'),
 'tctc_q1': ('Thời báo Tài chính Việt Nam · Xuất khẩu xăng dầu giảm sâu, nhập khẩu tăng mạnh', 'https://thoibaotaichinhvietnam.vn/xuat-khau-xang-dau-giam-sau-nhap-khau-tang-manh-phuc-vu-san-xuat-195896.html', '2026-04-17'),
 'vnb_oil25': ('VnBusiness · Xung đột Trung Đông làm thay đổi nguồn cung dầu của Việt Nam', 'https://vnbusiness.vn/xung-dot-trung-dong-lam-thay-doi-nguon-cung-dau-cua-viet-nam-ra-sao.html', '2026-05-14'),
 'sp_azeri': ('S&P Global · Việt Nam muốn có 2 triệu thùng/tháng Azeri Light cho Dung Quất (chỉ đọc đoạn tóm tắt kết quả tìm kiếm)', 'https://www.spglobal.com/energy/en/news-research/latest-news/refined-products/052025-vietnam-aims-to-secure-2-mil-barrelsmonth-of-azeri-light-to-feed-dung-quat-for-next-decade', '2025-05'),
 'refinery_master': ('Dashboard · data/oil/refinery/refinery_master.json', 'https://bsr.com.vn/', '2026-12-04'),
}

def S(*ids, scope=None):
    out = []
    for i in ids:
        t, u, d = SRC[i]
        out.append({'id': i, 'title': t, 'url': u, 'date': d, 'scope': scope})
    return out

APPROX_BASIN = 'approximate_basin'
CITY = 'approximate_city'
GM = ' Vị trí lấy lại từ bản đồ hệ thống khí (data/fertilizer/gas-system.json, xấp xỉ ±20–40 km).'

def asset(id, name, asset_type, lat=None, lon=None, acc=None, **kw):
    a = {'id': id, 'name': name, 'asset_type': asset_type, 'basin_id': kw.pop('basin', None), 'latitude': lat, 'longitude': lon, 'location_accuracy': acc,
         'operator': kw.pop('operator', None), 'owner': kw.pop('owner', None), 'status': kw.pop('status', None), 'commissioning_date': kw.pop('cod', None),
         'capacity': kw.pop('capacity', None), 'capacity_unit': kw.pop('unit', None), 'capacity_type': kw.pop('ctype', None), 'data_period': kw.pop('period', None),
         'source_url': None, 'source_date': None, 'last_verified_at': TODAY}
    srcs = kw.pop('src', [])
    a['sources'] = srcs
    if srcs:
        a['source_url'] = srcs[0]['url']; a['source_date'] = srcs[0]['date']
    a.update(kw)
    return a

D = {}
D['meta'] = {
    'updated': TODAY, 'schema': 'oil-system/1',
    'source_note': 'Petrovietnam, Vietsovpetro, PVEP, PTSC, BSR, NSRP, Petrolimex, Offshore Technology, Hải quan Việt Nam (qua báo chí), Hibiscus, Murphy Oil',
    'precision_note': 'Không có tài liệu công bố tọa độ khảo sát cho mỏ và công trình ngoài khơi: vị trí lấy lại từ bản đồ hệ thống khí (xấp xỉ ±20–40 km) hoặc ghi null; công trình trên bờ ở cấp thành phố/khu kinh tế. Tuyến ống trong nước là sơ đồ nối các nút, không phải tuyến khảo sát. Ô N/A là chưa có nguồn công bố.',
    'method': 'Nhập tay có nguồn từng dòng từ trang đã mở; số chỉ thấy ở kết quả tìm kiếm không đưa vào. Mâu thuẫn giữa các nguồn được ghi trong trường note thay vì chọn một số.',
    'notes': ['Chưa có bộ dữ liệu tọa độ cửa hàng xăng dầu đáng tin cậy nên không vẽ cây xăng và không dùng marker clustering.',
              'Không cộng sức chứa tổng kho với kho thành phần; sức chứa kho không phải tồn kho thực tế; công suất thiết kế không phải sản lượng.',
              'Số nhập khẩu theo quốc gia là số cấp quốc gia (Hải quan), không gán cho từng nhà máy hay kho cảng.'],
    'groups': ['oil_basins', 'oil_fields', 'offshore_facilities', 'crude_oil_terminals', 'refineries', 'product_terminals', 'oil_storage_facilities',
               'distribution_hubs', 'oil_supply_routes', 'oil_projects', 'oil_trade_flows', 'oil_asset_metrics', 'oil_data_sources'],
}
D['oil_basins'] = [
    {'id': 'cuu_long', 'name': 'Bể Cửu Long', 'geometry_ref': 'cuu_long', 'note': 'Polygon lấy lại từ data/fertilizer/gas-system.json.'},
    {'id': 'nam_con_son', 'name': 'Bể Nam Côn Sơn', 'geometry_ref': 'nam_con_son', 'note': 'Polygon lấy lại từ data/fertilizer/gas-system.json.'},
    {'id': 'malay_tho_chu', 'name': 'Bể Malay – Thổ Chu (phần Việt Nam)', 'geometry_ref': 'malay_tho_chu', 'note': 'Polygon lấy lại từ data/fertilizer/gas-system.json.'},
]

CL = {'basin_name': 'Bể Cửu Long'}; NCS = {'basin_name': 'Bể Nam Côn Sơn'}; MT = {'basin_name': 'Bể Malay – Thổ Chu'}
def det(base, **kw):
    d = dict(base); d.update(kw); return d

# ---- Mỏ ----
F = []
F.append(asset('bach_ho_rong', 'Bạch Hổ – Rồng (Lô 09-1)', 'oil_field', 9.75, 107.95, APPROX_BASIN, basin='cuu_long', operator='Vietsovpetro (liên doanh Việt – Nga)', owner='Petrovietnam và Zarubezhneft (tỷ lệ chưa công bố ở nguồn đã mở)',
    status='declining', short='Bạch Hổ – Rồng', zoom=1, rank=0, filters=['cuulong'], verification='partial', period='2025',
    detail=det(CL, block='09-1', partners='Vietsovpetro; Petrovietnam và Zarubezhneft (không có tỷ lệ)', fluid_type='Dầu thô',
        output_latest='Lô 09-1 đạt kế hoạch 2,7 triệu tấn ngày 13/12/2025; toàn Vietsovpetro 3,012 triệu tấn dầu + condensate năm 2025 (số cấp xí nghiệp, không phải riêng từng mỏ)', output_period='Năm 2025',
        handling_system='FSO-5 tại mỏ Bạch Hổ (xuất dầu); Bạch Hổ và Rồng được Offshore Technology xếp chung một hồ sơ. Đã thu hồi 95,78% trữ lượng thu hồi, giới hạn kinh tế 2033; nhóm mỏ chính suy giảm 15–17%/năm',
        member_fields=['Bạch Hổ', 'Rồng']),
    note='Rồng không có hồ sơ riêng trong nguồn đã mở nên gộp chung nút với Bạch Hổ. Năm bắt đầu khai thác dầu chưa thấy ở trang đã mở (null).' + GM,
    src=S('ot_bachho', 'vnplus_vsp')))
F.append(asset('su_tu_den', 'Sư Tử Đen (Lô 15-1)', 'oil_field', 10.38, 108.33, APPROX_BASIN, basin='cuu_long', operator='Cửu Long JOC', owner='PVEP 59%, Perenco 19,8%, KNOC 11,4%, SK 7,2%, Geopetrol 2,6% (PSC Lô 15-1 ký 20/06/2025)',
    status='producing', cod='2003', short='Sư Tử Đen', zoom=2, rank=2, filters=['cuulong'], verification='partial', display_offset=True,
    detail=det(CL, block='15-1', partners='PVEP 59%; Perenco 19,8%; KNOC 11,4%; SK 7,2%; Geopetrol 2,6% (cấp Lô 15-1, PSC 2025)', fluid_type='Dầu thô (khí đồng hành)',
        output_latest='Lô 15-1 lũy kế trên 426 triệu thùng dầu đến cuối 2024 (không có số riêng từng mỏ)', output_period='Lũy kế đến 2024', handling_system=None),
    note='Vị trí tương đối giữa Sư Tử Đen/Vàng/Nâu chỉ để tách ký hiệu trong cụm, không biểu diễn khoảng cách thật.' + GM, src=S('pvn_psc151')))
F.append(asset('su_tu_vang', 'Sư Tử Vàng (Lô 15-1)', 'oil_field', 10.34, 108.37, APPROX_BASIN, basin='cuu_long', operator='Cửu Long JOC', owner='Theo PSC Lô 15-1 (2025): PVEP 59%, Perenco 19,8%, KNOC 11,4%, SK 7,2%, Geopetrol 2,6%',
    status='producing', cod='2008 (Offshore Technology); trang Petrovietnam 2025 ghi 2005, mâu thuẫn', short='Sư Tử Vàng', zoom=2, rank=2, filters=['cuulong'], verification='partial', display_offset=True,
    detail=det(CL, block='15-1', partners='Cấp Lô 15-1 (PSC 2025): PVEP 59%; Perenco 19,8%; KNOC 11,4%; SK 7,2%; Geopetrol 2,6%', fluid_type='Dầu thô',
        output_latest='Thiết kế 100.000 thùng/ngày, sau đó khoảng 65.000 thùng/ngày (trang 2011, đã cũ)', output_period='2011',
        handling_system='Giàn xử lý trung tâm (CPP); FSO Queensway 1,1 triệu thùng cách CPP khoảng 2,4 km'), src=S('ot_stv', 'pvn_psc151')))
F.append(asset('su_tu_nau', 'Sư Tử Nâu (Lô 15-1)', 'oil_field', 10.31, 108.33, APPROX_BASIN, basin='cuu_long', operator='Cửu Long JOC', owner='Theo PSC Lô 15-1 (2025)',
    status='to_verify', cod='2008 (trang Petrovietnam 2025)', short='Sư Tử Nâu', zoom=2, rank=3, filters=['cuulong'], verification='to_verify', display_offset=True,
    detail=det(CL, block='15-1', partners='Cấp Lô 15-1 (PSC 2025)', fluid_type=None, output_latest=None, output_period=None, handling_system=None),
    note='Chỉ thấy tên và năm bắt đầu; trạng thái và loại dầu chưa có nguồn đã mở.', src=S('pvn_psc151')))
F.append(asset('su_tu_trang', 'Sư Tử Trắng (Lô 15-1)', 'oil_field', 10.45, 108.45, APPROX_BASIN, basin='cuu_long', operator='Cửu Long JOC (giai đoạn 2B do PVEP Cửu Long triển khai)', owner='Theo PSC Lô 15-1 (2025)',
    status='producing', cod='2012', short='Sư Tử Trắng', zoom=2, rank=2, filters=['cuulong'], verification='partial', period='06/2026',
    detail=det(CL, block='15-1', partners='Cấp Lô 15-1 (PSC 2025)', fluid_type='Khí và condensate (hỗn hợp khí – condensate)',
        output_latest='Giếng ST-9P thử khoảng 30,72 triệu bộ khối khí/ngày và 6.096 thùng condensate/ngày (giai đoạn 2B, 29/06/2026)', output_period='Thử giếng 29/06/2026',
        handling_system='Không có FPSO; giàn đầu giếng nối ống 12 inch dài 19,5 km tới CPP Sư Tử Vàng (trang 2013)'), src=S('ot_stt', 'vcci_st2b')))
F.append(asset('rang_dong', 'Rạng Đông (Lô 15-2)', 'oil_field', 10.05, 108.2, APPROX_BASIN, basin='cuu_long', operator='JVPC (JX Nippon)', owner='JVPC khoảng 46%, Perenco 36%, Petrovietnam 17,5% (số 2013, có thể đã thay đổi)',
    status='to_verify', cod='1998', short='Rạng Đông', zoom=2, rank=2, filters=['cuulong'], verification='partial', period='2009 / 2011',
    detail=det(CL, block='15-2', partners='JVPC khoảng 46–46,5%; Perenco 36%; Petrovietnam 17,5% (trang 2013, cũ)', fluid_type='Dầu thô và khí đồng hành',
        output_latest='2009: 7 triệu thùng dầu; 2011: 90.000 tấn (trang 2013, đã cũ; chưa có số mới)', output_period='2009 – 2011',
        handling_system='Giàn NI, S1, E1; FSO MV-17'), note='Trạng thái hiện tại chưa có nguồn mới nên ghi chưa xác minh.' + GM, src=S('ot_rangdong')))
F.append(asset('dai_hung', 'Đại Hùng (Lô 05-1a)', 'oil_field', 8.4392, 108.6875, 'approximate', basin='nam_con_son', operator='PVEP', owner='Petrovietnam / PVEP 100% (PSC 2009 theo Báo Đầu tư)',
    status='producing', cod='10/1994', short='Đại Hùng', zoom=2, rank=2, filters=['ncs'], verification='partial', period='2025',
    detail=det(NCS, block='05-1a', partners='PVEP 100%', fluid_type='Dầu thô',
        output_latest='Giai đoạn 3: khoảng 6.000 thùng/ngày ban đầu (dòng dầu thương mại đầu tiên 07/05/2025); đã thu hồi 72,59% trữ lượng thu hồi, giới hạn kinh tế 2034 (OT 06/11/2024)', output_period='05/2025',
        handling_system='Tàu chứa Hikari Orient 232.000 dwt theo Offshore Technology (chưa xác nhận còn dùng)'),
    note='Tọa độ lấy từ Wikipedia (không dẫn nguồn): vị trí gần đúng.', src=S('ot_daihung', 'baodautu_dh3', 'wiki_daihung')))
F.append(asset('hai_thach_moc_tinh', 'Hải Thạch – Mộc Tinh (condensate)', 'oil_field', 8.3, 109.1, APPROX_BASIN, basin='nam_con_son', operator=None, owner='PTSC đầu tư FSO; Yinson Production giữ 49% FSO',
    status='to_verify', short='Hải Thạch – Mộc Tinh', zoom=2, rank=3, filters=['ncs'], verification='partial',
    detail=det(NCS, block=None, partners=None, fluid_type='Khí và condensate', output_latest=None, output_period=None,
        handling_system='FSO PTSC Biển Đông 01 phục vụ cụm Hải Thạch – Mộc Tinh'),
    note='Đưa vào vì có FSO condensate xác nhận; mỏ chủ yếu là khí (xem tab Hệ thống khí).' + GM, src=S('yinson_fleet')))
F.append(asset('sao_vang_dai_nguyet', 'Sao Vàng – Đại Nguyệt (condensate)', 'oil_field', 8.6, 109.0, APPROX_BASIN, basin='nam_con_son', operator=None, owner='PTSC sở hữu FSO Golden Star',
    status='producing', short='Sao Vàng – Đại Nguyệt', zoom=2, rank=3, filters=['ncs', 'import'], verification='partial',
    detail=det(NCS, block=None, partners=None, fluid_type='Khí và condensate', output_latest=None, output_period=None,
        handling_system='FSO Golden Star (hoạt động đầy đủ năm 2025 theo Petrovietnam)'),
    note='BSR cho biết Dung Quất vừa thử chế biến dầu từ Sao Vàng – Đại Nguyệt (xem kết nối).' + GM, src=S('dbnd_bsr', 'yinson_fleet')))
F.append(asset('pm3_caa', 'PM3-CAA (Malaysia – Việt Nam)', 'oil_field', 7.15, 103.6, APPROX_BASIN, basin='malay_tho_chu', operator='Liên danh do Hibiscus Oil & Gas Malaysia dẫn dắt (nguồn không nêu một nhà điều hành)', owner='Hibiscus 35%, PVEP 30%, Petronas Carigali 35%',
    status='producing', short='PM3-CAA', zoom=2, rank=2, filters=['malay'], verification='partial', period='2025',
    detail=det(MT, block='PM3-CAA', partners='Hibiscus 35%; PVEP 30%; Petronas Carigali 35%', fluid_type='Dầu thô và khí',
        output_latest='Khoảng 20.000 thùng dầu/ngày và 200 triệu bộ khối khí/ngày; lũy kế khoảng 250 triệu thùng dầu đến cuối 2024', output_period='Theo bài 10/04/2025',
        handling_system='2 CPP, 2 FSO (không nêu tên), hơn 10 giàn đầu giếng; ống khí 298 km vào Cà Mau; PSC gia hạn 2028 → 2047'),
    note='Khu vực chồng lấn Malaysia – Việt Nam; PVEP là bên Việt Nam.' + GM, src=S('pvn_pm3')))
F.append(asset('cai_nuoc_46', 'Cái Nước (Lô 46)', 'oil_field', 7.45, 103.85, APPROX_BASIN, basin='malay_tho_chu', operator='Talisman Vietnam (Hibiscus)', owner='Hibiscus 70%; PVEP tham gia (tỷ lệ chưa nêu)',
    status='producing', short='Cái Nước', zoom=3, rank=3, filters=['malay'], verification='partial', period='Năm tài chính kết thúc 30/06/2026',
    detail=det(MT, block='46 Cái Nước', partners='Hibiscus 70%; PVEP (không nêu %)', fluid_type='Dầu',
        output_latest='139 thùng/ngày (phần Hibiscus, năm tài chính đến 30/06/2026)', output_period='FY đến 30/06/2026', handling_system='Nối về PM3-CAA'), note=GM.strip(), src=S('hibiscus')))

# Mỏ chưa có vị trí xác minh (không vẽ)
def unloc_field(id, name, basin, bd, **kw):
    return asset(id, name, 'oil_field', None, None, None, basin=basin, filters=kw.pop('filters', []), verification=kw.pop('verification', 'to_verify'), detail=det(bd, **kw.pop('detail', {})), **kw)
F.append(unloc_field('tho_trang', 'Thỏ Trắng', 'cuu_long', CL, status='to_verify', note='Không tìm thấy trang xác minh vị trí, trạng thái.', filters=['cuulong']))
F.append(unloc_field('gau_trang', 'Gấu Trắng', 'cuu_long', CL, status='to_verify', note='Không tìm thấy trang xác minh vị trí, trạng thái.', filters=['cuulong']))
F.append(unloc_field('ca_tam', 'Cá Tầm', 'cuu_long', CL, status='to_verify', note='Không tìm thấy trang xác minh vị trí, trạng thái.', filters=['cuulong']))
F.append(unloc_field('ca_ngu_vang', 'Cá Ngừ Vàng', 'cuu_long', CL, status='to_verify', operator='Hoàn Vũ JOC', owner='PVEP 50%, PTTEP Hoàn Vũ 25%, SOCO Vietnam 25% (trang 2015, có thể đã đổi)', cod='2008',
    detail={'block': '09-2', 'fluid_type': 'Dầu thô và khí ẩm', 'handling_system': 'Giàn đầu giếng không người nối về CPP3 Bạch Hổ của Vietsovpetro (trang 2015)'}, note='Trạng thái hiện tại chưa có nguồn mới; giếng CNV-7P bị đình chỉ cuối 2014.', filters=['cuulong'], verification='partial'))
F.append(unloc_field('te_giac_trang', 'Tê Giác Trắng (Lô 16-1)', 'cuu_long', CL, status='producing', operator='Hoàng Long JOC', cod='08/2011',
    detail={'block': '16-1', 'fluid_type': 'Dầu thô và khí đồng hành', 'partners': 'Chưa đối chiếu: Wikipedia và Offshore Technology ghi các số khác nhau',
            'output_latest': None, 'handling_system': 'FPSO Armada TGT 1; Giai đoạn 2 đang trình phê duyệt; đã thu hồi 56,65%, giới hạn kinh tế 2044 (OT 06/11/2024)'},
    note='Hải Sư Trắng, Hải Sư Đen: không tìm thấy trang xác minh nào dùng các tên này (có thể nhầm với Sư Tử Trắng/Đen). Một bài báo nói chúng nối vào Tê Giác Trắng, chưa đối chiếu.', filters=['cuulong'], verification='partial'))
F.append(unloc_field('hai_su_trang_den', 'Hải Sư Trắng – Hải Sư Đen', 'cuu_long', CL, status='to_verify', note='Không có trang đã mở nào xác nhận tên mỏ, vị trí hay trạng thái; chưa đưa lên bản đồ.', filters=['cuulong']))
F.append(unloc_field('phuong_dong', 'Phương Đông', 'cuu_long', CL, status='to_verify', note='Chưa có trang đã mở (Lô 15-2 theo kết quả tìm kiếm).', filters=['cuulong']))
F.append(unloc_field('ruby', 'Ruby (Lô 01&02)', 'cuu_long', CL, status='to_verify', cod='06/2010 (FPSO Ruby II)', detail={'block': '01&02', 'handling_system': 'FPSO Ruby II'}, note='Pearl, Topaz, Diamond: cùng nhóm Lô 01&02 theo kết quả tìm kiếm, chưa có trang xác minh nên không liệt kê riêng.', filters=['cuulong'], verification='partial'))
F.append(unloc_field('pearl_topaz_diamond', 'Pearl – Topaz – Diamond (Lô 01&02)', 'cuu_long', CL, status='to_verify', note='Diamond đưa dòng dầu đầu tiên 18/05/2014 (Tạp chí Công Thương, Petronas Carigali); Pearl, Topaz chưa có trang xác minh.', filters=['cuulong']))
F.append(unloc_field('thang_long_dong_do', 'Thăng Long – Đông Đô (Lô 01&02/97)', 'cuu_long', CL, status='producing', cod='06/2014', owner='Petronas và Petrovietnam (không có tỷ lệ)',
    detail={'block': '01&02/97', 'fluid_type': 'Dầu thô', 'handling_system': 'FPSO PTSC Lam Sơn (ống ngầm 2.640 m từ WHP-TL và 2.000 m từ WHP-DD)',
            'output_latest': None}, note='Đã thu hồi 60,64% trữ lượng thu hồi, giới hạn kinh tế 2033 (OT cập nhật 02/2024). Nhà điều hành chưa xác định (Lamson JOC hay PVEP sau 09/2017).', filters=['cuulong'], verification='partial'))
F.append(unloc_field('chim_sao_dua', 'Chim Sáo – Dừa (Lô 12W)', 'nam_con_son', NCS, status='producing', cod='10/2011',
    detail={'block': '12W', 'fluid_type': 'Dầu thô và khí đồng hành', 'partners': 'Chưa đối chiếu (nguồn tìm kiếm: EnQuest 53,125%, Bitexco 31,875%, PetroVietnam 15%)',
            'handling_system': 'FPSO Nexus 1 (660.000 thùng)'}, note='Đã thu hồi 88,69%, giới hạn kinh tế 2029 (OT 06/11/2024).', filters=['ncs'], verification='partial'))
F.append(unloc_field('song_doc', 'Sông Đốc (Lô 46/02)', 'malay_tho_chu', MT, status='to_verify', operator='PVEP', cod='11/2008',
    note='Offshore Technology ghi đang khai thác (giới hạn 2027); nguồn khác ghi đã ngừng: mâu thuẫn, chưa xác minh.', filters=['malay'], verification='partial'))
D['oil_fields'] = F

# ---- Công trình ngoài khơi ----
def fac(id, name, atype, lat, lon, acc, field, **kw):
    d = kw.pop('detail', {})
    d['served_fields'] = field
    return asset(id, name, atype, lat, lon, acc, filters=kw.pop('filters', []), detail=d, verification=kw.pop('verification', 'partial'), **kw)
O = []
O.append(fac('fso5_bach_ho', 'FSO-5 (mỏ Bạch Hổ)', 'fso', 9.78, 107.99, APPROX_BASIN, 'Bạch Hổ – Rồng', basin='cuu_long', short='FSO-5', zoom=2, rank=2, filters=['cuulong'], status='to_verify', cod='2010',
    owner='Petrovietnam (theo Báo Chính phủ 2010); một nguồn khác ghi PTSC', operator=None,
    detail={'storage_bbl': None, 'processing_bpd': None, 'note_dwt': 'Tàu 150.000 tấn (nguồn không ghi rõ DWT)'},
    note='Hiện trạng chưa có nguồn mới. Con số 1.086.000 thùng gán cho "FSO Vietsovpetro 01" chưa xác nhận là FSO-5, không đưa vào. Vị trí đặt lệch nhẹ khỏi mỏ để tách ký hiệu.', src=S('bcp_fso5')))
O.append(fac('fso_queensway', 'FSO Queensway (Sư Tử Vàng)', 'fso', 10.31, 108.40, APPROX_BASIN, 'Sư Tử Vàng (Cửu Long JOC)', basin='cuu_long', short='FSO Queensway', zoom=2, rank=3, filters=['cuulong'], status='to_verify',
    detail={'storage_bbl': '1.100.000 (trang 2011)', 'processing_bpd': None, 'loading_rate': '130.000 thùng/ngày; cách CPP khoảng 2,4 km'},
    note='Chủ sở hữu và hiện trạng chưa có nguồn mới (trang 2011: Tanker Pacific được giao EPCIC và vận hành).', src=S('ot_stv')))
O.append(fac('fso_mv17', 'FSO MV-17 (Rạng Đông)', 'fso', 10.08, 108.24, APPROX_BASIN, 'Rạng Đông (JVPC)', basin='cuu_long', short='FSO MV-17', zoom=3, rank=3, filters=['cuulong'], status='to_verify',
    detail={'storage_bbl': None, 'processing_bpd': None}, note='Chỉ có tên FSO trong trang 2013; sức chứa, chủ sở hữu, hiện trạng chưa có nguồn.', src=S('ot_rangdong')))
O.append(fac('fso_bien_dong_01', 'FSO PTSC Biển Đông 01', 'fso', 8.34, 109.14, APPROX_BASIN, 'Cụm Hải Thạch – Mộc Tinh (condensate)', basin='nam_con_son', short='FSO Biển Đông 01', zoom=3, rank=3, filters=['ncs'], status='operating', cod='2013',
    owner='PTSC; Yinson Production giữ 49%', detail={'storage_bbl': '350.000 (Yinson); nguồn khác ghi 870.000 chưa xác minh', 'processing_bpd': None},
    note='Hợp đồng cứng đến 2028, tùy chọn đến 2033 (Yinson).', src=S('yinson_fleet')))
O.append(fac('fso_golden_star', 'FSO Golden Star', 'fso', 8.64, 109.04, APPROX_BASIN, 'Sao Vàng – Đại Nguyệt', basin='nam_con_son', short='FSO Golden Star', zoom=3, rank=3, filters=['ncs'], status='operating', cod='trước 2020',
    owner='PTSC', detail={'storage_bbl': None, 'processing_bpd': None}, note='Báo cáo uptime 100% năm 2025 (Petrovietnam). Sức chứa chưa có nguồn đã mở.', src=S('yinson_fleet')))
# Chưa có vị trí
O.append(fac('fpso_ruby_ii', 'FPSO Ruby II', 'fpso', None, None, None, 'Mỏ Lô 01&02 (Petronas/PVEP)', basin='cuu_long', filters=['cuulong'], status='operating', cod='06/2010',
    owner='VOFT (liên doanh PTSC 60% – MISC 40%)', operator='VOFT; hợp đồng thuê và O&M với Petrovietnam', detail={'storage_bbl': 'Nguồn khác nhau: 645.000 và 654.000, chưa đối chiếu', 'processing_bpd': '39.000 (công suất tiếp nhận)'},
    note='Hợp đồng thuê gia hạn đến cuối 2027 (02/2026).', src=S('oed_ruby')))
O.append(fac('fpso_lam_son', 'FPSO PTSC Lam Sơn', 'fpso', None, None, None, 'Thăng Long – Đông Đô (Lô 01&02/97)', basin='cuu_long', filters=['cuulong'], status='operating', cod='2014',
    owner='Yinson Production giữ 49%; các chủ khác chưa nêu', detail={'storage_bbl': '350.000 (Yinson); các nguồn khác 600.000, 650.000: chưa đối chiếu', 'processing_bpd': 'Dầu 18.000 thùng/ngày; chất lỏng 31.000 thùng/ngày'},
    note='Hợp đồng đến 30/06/2026, tự gia hạn đến 31/12/2026 (theo trang Yinson, chưa rõ cập nhật).', src=S('yinson_fleet')))
O.append(fac('fpso_nexus1', 'FPSO Nexus 1 (Chim Sáo)', 'fpso', None, None, None, 'Chim Sáo – Dừa (Lô 12W)', basin='nam_con_son', filters=['ncs'], status='to_verify', cod='10/2011',
    owner='Liên doanh EOCP, Ezra, Keppel, PVTrans (thành lập 02/2010)', detail={'storage_bbl': '660.000', 'processing_bpd': 'Khoảng 50.000 thùng/ngày'}, note='Hiện trạng chưa có nguồn mới.', src=S('ot_chimsao')))
O.append(fac('fso_ptsc_ldv', 'FSO PTSC LDV (Lạc Đà Vàng)', 'fso', None, None, None, 'Lạc Đà Vàng (Lô 15-1/05)', basin='cuu_long', filters=['cuulong', 'projects'], status='operating', cod='27/09/2026',
    owner='PTSC; Yinson Production giữ 49%', operator='Yinson Production / PTSC', detail={'storage_bbl': 'Khoảng 500.000', 'processing_bpd': None}, note='Hợp đồng với Murphy 10 năm cố định + tối đa 5 năm tùy chọn.', src=S('ml_ldv', 'worldoil_ldv')))
O.append(fac('fpso_armada_tgt1', 'FPSO Armada TGT 1 (Tê Giác Trắng)', 'fpso', None, None, None, 'Tê Giác Trắng (Lô 16-1)', basin='cuu_long', filters=['cuulong'], status='to_verify',
    detail={'storage_bbl': None, 'processing_bpd': None}, note='Chỉ có tên từ Wikipedia (không có sức chứa); chưa xác minh.', src=[]))
D['offshore_facilities'] = O

# ---- Cảng nhập dầu thô (SPM): không có tọa độ công bố ----
D['crude_oil_terminals'] = [
    asset('spm_dung_quat', 'Phao SPM Dung Quất', 'spm', None, None, None, basin=None, operator='BSR', owner='BSR', status='operating', filters=['import', 'refining'],
          detail={'serves': 'NMLD Dung Quất (dầu thô nội địa và nhập khẩu)', 'vessel_dwt': '80.000–150.000 tấn (300.000 tấn sau nâng cấp, theo BSR); tàu 150.000 tấn từng cập (VietnamPlus 2014)',
                  'pipeline': 'Ống dầu thô SPM → khu bể chứa dài khoảng 4,2 km (khoảng 3,2 km dưới biển); phao 12 m, 6.000 m³/giờ'},
          note='Khoảng cách từ bờ không công bố; không có tọa độ nên không vẽ.', verification='partial', src=S('bsr_dq')),
    asset('spm_nghi_son', 'Phao SPM và hệ nhận dầu thô Nghi Sơn', 'spm', None, None, None, operator='NSRP', owner='NSRP', status='operating', filters=['import', 'refining'],
          detail={'serves': 'NMLD Nghi Sơn', 'vessel_dwt': None, 'pipeline': 'Ống 48 inch dài 35 km (33,5 km biển, 1,5 km bờ) từ SPM tới bể chứa (OT, tài liệu trước vận hành)'},
          note='Số phao, DWT tối đa, khoảng cách từ bờ chưa công bố ở nguồn đã mở.', verification='partial', src=S('ot_ns')),
]

# ---- Lọc hóa dầu ----
R = []
R.append(asset('dung_quat', 'Nhà máy Lọc dầu Dung Quất — BSR', 'refinery', 15.3525, 108.8297, 'approximate', operator='BSR (Công ty cổ phần Lọc hóa dầu Bình Sơn)', owner='BSR (Petrovietnam)', status='operating',
    cod='2009', capacity=148000, unit='thùng/ngày', ctype='công suất thiết kế (6,5 triệu tấn dầu thô/năm)', period='9T/2026', short='Dung Quất (BSR)', label_side='left', zoom=1, rank=0, filters=['refining', 'import'], verification='partial',
    detail={'province': 'Quảng Ngãi (KKT Dung Quất, huyện Bình Sơn cũ)', 'design_capacity': '6,5 triệu tấn dầu thô/năm = 148.000 thùng/ngày (BCTN BSR 2025)',
        'target_capacity': '171.000 thùng/ngày sau nâng cấp (báo chí, 2026); trang BSR tiếng Anh ghi 8,5 triệu tấn/năm và 192.000 thùng/ngày: mâu thuẫn, chưa đối chiếu',
        'operating_rate': 'Trên 119% công suất thiết kế năm 2025 (BCTN); khoảng 123% trong 9T/2026 (Báo Đại biểu Nhân dân 04/11/2026)',
        'crude_throughput': None, 'product_output': '2025: 7,94 triệu tấn sản xuất (BSR); 9T/2026: khoảng 6,15 triệu tấn; 10T/2026: 6,81 triệu tấn sản phẩm (báo chí trích BSR)',
        'feedstock': 'Giai đoạn 1 thiết kế chạy 100% Bạch Hổ hoặc dầu tương đương; theo Tuổi Trẻ 03/2026 khoảng 30–35% là dầu nhập (Tây Phi, Địa Trung Hải, Mỹ, Trung Đông); chế biến được 40 loại dầu, mới thử Erha và Sao Vàng – Đại Nguyệt',
        'crude_storage': 'Sức chứa làm việc 520.000 m³ (8 bể × 65.000 m³); sức chứa xây dựng 760.133 m³',
        'product_storage': '22 bể, sức chứa làm việc 393.073 m³ (bể trung gian 23 bể, 336.727 m³: không cộng chung)',
        'maintenance': 'Đại tu lần 6 (TA6) dự kiến 2027, chưa công bố ngày bắt đầu và thời gian',
        'upgrade': 'Nâng cấp mở rộng: vốn 36.397 tỷ đồng, EPC ký 09/07/2026, mục tiêu vận hành 2028 (xem Dự án mới)',
        'products': 'Xăng, diesel, Jet A1, FO, LPG, polypropylene (BSR còn propylene, lưu huỳnh)',
        'components': ['Phao nhập dầu thô SPM (tàu 80–150 nghìn tấn)', 'Ống dầu thô SPM → bể chứa khoảng 4,2 km', 'Khu bể chứa dầu thô (8 bể × 65.000 m³)', 'Nhà máy lọc dầu', 'Khu bể thành phẩm (22 bể)',
                       'Cảng xuất sản phẩm Vũng Dung Quất (6 bến 1.000–30.000 t, đê chắn sóng khoảng 1,6 km)', 'Trạm xuất đường bộ (2 giá nạp, 4 xe cùng lúc)']},
    note='Tọa độ lấy từ bản đồ hệ thống khí (tâm KKT Dung Quất); BSR không công bố tọa độ. Công suất thiết kế khác sản lượng thực tế.',
    src=S('bsr_bctn25', 'bsr_dq', 'dbnd_bsr', 'tuoitre_dq', 'tcta_bsr', scope=None)))
R.append(asset('nghi_son', 'Nhà máy Lọc hóa dầu Nghi Sơn — NSRP', 'refinery', 19.342, 105.798, CITY, operator='NSRP (Công ty TNHH Lọc hóa dầu Nghi Sơn)', owner='Idemitsu 35,1%, KPC 35,1%, Petrovietnam 25,1%, Mitsui Chemicals 4,7%', status='operating',
    cod='2018', capacity=200000, unit='thùng/ngày', ctype='công suất thiết kế (10 triệu tấn dầu thô/năm)', period='07/2026', short='Nghi Sơn (NSRP)', label_side='left', zoom=1, rank=0, filters=['refining', 'import'], verification='partial',
    detail={'province': 'Thanh Hóa (KKT Nghi Sơn, Tĩnh Gia)', 'design_capacity': '200.000 thùng/ngày; 10 triệu tấn dầu thô/năm', 'target_capacity': 'Khả năng mở rộng mục tiêu 2031, đang tìm đối tác (Hydrocarbon Processing 10/2026)',
        'operating_rate': '125% công suất thiết kế từ 07/2026, đã đảm bảo dầu thô đến hết 11/2026 (theo Tổng giám đốc NSRP)', 'crude_throughput': None,
        'product_output': 'Cung ứng nội địa năm 2026 trên 9,2 triệu tấn, quý IV: 2,69 triệu tấn (theo Hydrocarbon Processing; chưa rõ là số thực hiện hay kế hoạch)',
        'feedstock': 'Kuwait là nguồn thiết kế chủ lực; 75% các chuyến mới từ Kuwait, còn lại Oman, UAE, Mỹ, Iraq, Angola, Cộng hòa Congo; chế biến được khoảng 10 loại dầu, đã ngừng WTI; Kuwait không giao từ 04 đến 07/2026, nối lại 09/2026',
        'crude_storage': '8 hệ bể × 120.000 m³ (Offshore Technology, tài liệu trước vận hành; NSRP nói dự trữ khoảng 20 ngày)', 'product_storage': None,
        'maintenance': 'Đại tu định kỳ khoảng 50 ngày (4 năm/lần) dự kiến từ 08/2027; chưa rõ ngày chính thức',
        'upgrade': None, 'products': 'Xăng, diesel, Jet A1/dầu hỏa, FO, LPG, polypropylene, benzene, paraxylene, lưu huỳnh',
        'components': ['Phao nhập dầu thô SPM (số lượng, DWT chưa công bố)', 'Ống dầu thô 48 inch, 35 km (33,5 km biển, 1,5 km bờ)', 'Khu bể chứa nguyên liệu (8 hệ × 120.000 m³)', 'Nhà máy lọc hóa dầu',
                       'Khu bể thành phẩm (sức chứa chưa công bố)', 'Cảng xuất sản phẩm (DWT chưa công bố)']},
    note='Tọa độ cấp khu kinh tế (Wikipedia, không dẫn nguồn). Công suất vận hành vượt thiết kế không có nghĩa công suất thiết kế đã thay đổi.',
    src=S('nsrp', 'hp_ns', 'ot_ns')))
D['refineries'] = R

# ---- Kho cảng, tổng kho (cấp thành phố: không có tọa độ công bố) ----
def depot(id, name, atype, lat, lon, **kw):
    d = kw.pop('detail', {})
    return asset(id, name, atype, lat, lon, kw.pop('acc', CITY), filters=kw.pop('filters', ['depots']), detail=d, verification=kw.pop('verification', 'partial'), **kw)
P = []
P.append(depot('b12_k130', 'Cảng dầu B12 và kho K130 (Quảng Ninh)', 'port', 20.955, 107.05, short='B12 / K130', zoom=1, rank=1, operator='Công ty Xăng dầu B12 (Petrolimex)', owner='Petrolimex', status='operating', period='2014',
    detail={'location': 'Bãi Cháy, Hạ Long, Quảng Ninh', 'storage_type': 'Cảng nhập và đầu nguồn đường ống phía Bắc', 'capacity_m3': 'Mâu thuẫn trong cùng bài: "gần 100.000" và 377.200 (sau bể 18.000 m³ mới)',
            'products': None, 'vessel_dwt': '40.000 (2014)', 'handling': 'Tàu → bể → đường ống tới K131, K132, Đức Giang', 'throughput': 'Năng lực tiếp nhận 6,5 triệu m³/năm; đang chạy 4 triệu m³/năm (2014)'},
    note='Số liệu năm 2014; không cộng với kho thành phần khác. K130 là hệ bể và phòng điều khiển nằm trong cụm B12.', src=S('tcct_b12')))
P.append(depot('k131', 'Kho K131 (Hải Phòng)', 'tank', 20.86, 106.68, short='K131', zoom=2, rank=2, operator='Petrolimex', owner='Petrolimex', status='to_verify',
    detail={'location': 'Hải Phòng (cấp thành phố)', 'storage_type': 'Kho trung chuyển trên tuyến ống phía Bắc', 'capacity_m3': None, 'products': None, 'vessel_dwt': None, 'handling': 'Đường ống', 'throughput': None},
    note='Chỉ xác nhận K131 nằm trên tuyến B12 – Đức Giang (Tạp chí Công Thương); sức chứa, vị trí chính xác chưa có nguồn.', src=S('tcct_b12')))
P.append(depot('k132', 'Kho K132 (Hải Dương)', 'tank', 20.94, 106.33, short='K132', zoom=2, rank=2, operator='Petrolimex', owner='Petrolimex', status='to_verify',
    detail={'location': 'Hải Dương (cấp thành phố)', 'storage_type': 'Kho trung chuyển trên tuyến ống phía Bắc', 'capacity_m3': None, 'products': None, 'vessel_dwt': None, 'handling': 'Đường ống', 'throughput': None},
    note='Một bài báo ghi công ty K132 quản lý trên 100 km ống qua 4 tỉnh (chưa đối chiếu là đoạn nào).', src=S('tcct_b12')))
P.append(depot('duc_giang', 'Tổng kho xăng dầu Đức Giang (Hà Nội)', 'tank', 21.07, 105.9, short='Đức Giang', zoom=1, rank=1, operator='Petrolimex Hà Nội', owner='Petrolimex', status='operating', period='2021',
    detail={'location': 'Hà Nội', 'storage_type': 'Tổng kho phục vụ nội địa', 'capacity_m3': None, 'products': 'Xăng E5 phối trộn, diesel', 'vessel_dwt': None,
            'handling': 'Nhận bằng đường ống; xuất đường bộ (xe bồn)', 'throughput': 'Trên 5 triệu lít/ngày (2021)'},
    note='Sức chứa hiện tại chưa có nguồn (20.000 m³ năm 1956 chỉ là số lịch sử). Nhãn H101 chưa xác nhận trong nguồn.', src=S('tcct_dg')))
P.append(depot('nha_be', 'Tổng kho xăng dầu Nhà Bè (TP.HCM)', 'tank', 10.69, 106.75, short='Nhà Bè', zoom=1, rank=1, operator='Petrolimex Sài Gòn', owner='Petrolimex', status='operating', period='2013',
    detail={'location': 'Nhà Bè, TP.HCM', 'storage_type': 'Tổng kho phục vụ nội địa', 'capacity_m3': 'Trên 600.000 (trang 2013; các nguồn khác ghi khoảng 700.000–730.000, chưa đối chiếu)', 'products': None, 'vessel_dwt': '40.000; 9 cầu cảng (2013)',
            'handling': 'Tàu, sà lan, xe bồn', 'throughput': 'Năng lực trên 8 triệu m³–tấn/năm (2013)'}, note='Số liệu 2013.', src=S('plx_nhabe')))
P.append(depot('van_phong_ngoai_quan', 'Kho xăng dầu ngoại quan Vân Phong (Khánh Hòa)', 'tank', 12.6, 109.3, short='Vân Phong (ngoại quan)', zoom=2, rank=2, operator='Công ty Vân Phong (VPT)', owner='Petrolimex giữ đa số (các nguồn ghi 54,3%–87,56%: mâu thuẫn)', status='operating', period='2016',
    detail={'location': 'Vịnh Vân Phong, Khánh Hòa', 'storage_type': 'KHO NGOẠI QUAN (trung chuyển quốc tế), không phải dự trữ phục vụ thị trường nội địa', 'capacity_m3': None, 'products': None, 'vessel_dwt': None,
            'handling': 'Tàu – kho – tàu', 'throughput': 'Khoảng 8 triệu m³ lũy kế, khoảng 40 tàu/tháng, công suất sử dụng khoảng 80% (01/2016)'},
    note='Không tính sức chứa này là nguồn dự trữ của Việt Nam. Sức chứa 505.000 m³ chỉ thấy ở kết quả tìm kiếm nên không đưa vào.', src=S('vnb_vpt')))
for i, n, lat, lon, loc in [('khue_my', 'Tổng kho xăng dầu Đà Nẵng – Khuê Mỹ', 16.03, 108.25, 'Đà Nẵng'), ('thi_vai_cai_mep', 'Cụm kho cảng xăng dầu Thị Vải – Cái Mép', 10.52, 107.03, 'Bà Rịa – Vũng Tàu cũ, nay TP.HCM'),
        ('can_tho', 'Hệ thống kho xăng dầu Cần Thơ', 10.03, 105.77, 'Cần Thơ')]:
    P.append(depot(i, n, 'tank', lat, lon, short=n.split(' – ')[-1] if i == 'khue_my' else n.replace('Cụm kho cảng xăng dầu ', '').replace('Hệ thống kho xăng dầu ', 'Kho '), zoom=3, rank=3, status='to_verify', verification='to_verify',
        detail={'location': loc + ' (cấp thành phố)', 'storage_type': None, 'capacity_m3': None, 'products': None, 'vessel_dwt': None, 'handling': None, 'throughput': None},
        note='Chưa tìm thấy trang nguồn nêu sức chứa, chủ sở hữu và năng lực tàu; vị trí chỉ cấp thành phố.', src=[]))
D['product_terminals'] = [p for p in P if p['asset_type'] == 'port']
D['oil_storage_facilities'] = [p for p in P if p['asset_type'] == 'tank']

# ---- Phân phối ---- (điền ở bước sau khi có dữ liệu doanh nghiệp)
SRC['baodautu_33'] = ('Báo Đầu tư · Cả nước còn 33 thương nhân đầu mối, 250 thương nhân phân phối xăng dầu (theo Bộ Công Thương)', 'https://baodautu.vn/ca-nuoc-con-33-thuong-nhan-dau-moi-250-thuong-nhan-phan-phoi-xang-dau-d532049.html', '2026-02-24')
SRC['pvoil_ar25'] = ('PVOIL · Báo cáo thường niên 2025', 'https://static2.vietstock.vn/vietstock/2026/4/1/1_oil_2026_4_1_791158d_en_annualreport_2025.pdf', '2026-04-01')
SRC['viettimes_plx'] = ('Viettimes · Hai ông lớn xăng dầu PV Oil và Petrolimex kinh doanh ra sao', 'https://viettimes.vn/2-ong-lon-xang-dau-pv-oil-va-petrolimex-kinh-doanh-ra-sao-post194695.html', '2026-02-12')
SRC['vcci_plx'] = ('VCCI · Petrolimex 69 năm', 'https://www.vcci.com.vn/tin-tuc/petrolimex-69-nam-khang-dinh-tam-voc-tap-doan-xang-dau-trong-yeu', '2025-01-13')
SRC['vnb_stp'] = ('VnBusiness · Saigon Petro bị thu quyền sử dụng giấy phép xuất nhập khẩu xăng dầu', 'https://vnbusiness.vn/', '2022-09-06')
SRC['vcci_logi'] = ('VCCI · Chuỗi logistics xăng dầu, nền tảng của an ninh năng lượng', 'https://vcci.com.vn/tin-tuc/chuoi-logistics-xang-dau-nen-tang-cua-an-ninh-nang-luong', '2026-06-15')
END_USE = 'Mạng lưới bán lẻ, khách hàng công nghiệp, vận tải đường bộ, vận tải biển, hàng không (Jet A1): chưa có tỷ trọng công bố theo từng nhóm đầu ra'
def hub(id, name, lat, lon, **kw):
    d = kw.pop('detail', {})
    d.setdefault('end_use', END_USE)
    return asset(id, name, 'distribution_hub', lat, lon, CITY if lat else None, filters=['distribution'], detail=d, verification='partial', **kw)
D['distribution_hubs'] = [
    hub('plx', 'Petrolimex (PLX) — hệ thống phân phối', 21.02, 105.85, short='Petrolimex', zoom=1, rank=1, owner='Tập đoàn Xăng dầu Việt Nam (công ty cổ phần nhiều chủ sở hữu; tỷ lệ hiện tại chưa công bố ở nguồn đã mở)', operator='Petrolimex', status='operating', period='2025 – 2026',
        detail={'location': 'Trụ sở Hà Nội (Wikipedia, không ghi ngày); vị trí cấp thành phố', 'role': 'Thương nhân đầu mối; thị phần khoảng 50% (VCCI 13/01/2025; Viettimes 12/02/2026); hệ thống trên 5.000 cửa hàng (các nguồn ghi 2.800, trên 5.000, trên 5.500: chưa tách sở hữu và đại lý)'},
        note='Một marker đại diện doanh nghiệp, không phải từng cây xăng. Không phân chia lãnh thổ độc quyền.', src=S('vcci_plx', 'viettimes_plx', scope='thị phần, số cửa hàng')),
    hub('pvoil', 'PVOIL (OIL) — hệ thống phân phối', 10.78, 106.70, short='PVOIL', zoom=1, rank=1, owner='Công ty con của Petrovietnam (tỷ lệ sở hữu chưa tìm thấy)', operator='PVOIL', status='operating', period='Cuối 2025',
        detail={'location': 'Trụ sở TP.HCM (PetroVietnam Tower, 1–5 Lê Duẩn); vị trí cấp thành phố', 'role': 'Thương nhân đầu mối; thị phần khoảng 23% (BCTN 2025); khoảng 2.500 cửa hàng trên 34 tỉnh, thành (950 cửa hàng sở hữu, gần 1.600 đại lý); 30 kho, gần 970.000 m³ (31/12/2025), không có số từng kho; sản lượng 2025 khoảng 6,06 triệu m³/tấn'},
        note='Một marker đại diện doanh nghiệp. Sức chứa 30 kho là tổng cộng, không gán cho kho cụ thể.', src=S('pvoil_ar25', 'viettimes_plx', scope='cuối 2025')),
    hub('saigon_petro', 'Saigon Petro — hệ thống phân phối', None, None, short='Saigon Petro', status='to_verify', owner=None, operator='Công ty TNHH MTV Dầu khí TP.HCM',
        detail={'location': 'TP.HCM (địa chỉ chưa thấy)', 'role': 'Trên 1.000 cửa hàng trong hệ thống phân phối theo công ty (thư 05/09/2022, số đã cũ); năm 2022 bị thu quyền sử dụng giấy phép xuất nhập khẩu'}, note='Không đủ dữ liệu vị trí xác minh nên không vẽ.', src=S('vnb_stp')),
    hub('thanh_le', 'Thanh Lễ', None, None, short='Thanh Lễ', status='to_verify', operator='Tổng công ty Thương mại XNK Thanh Lễ',
        detail={'location': None, 'role': 'Thương nhân đầu mối có tên trong danh sách 24/02/2026'}, note='Không có số cửa hàng, kho, thị phần ở nguồn đã mở.', src=S('baodautu_33')),
    hub('mipec', 'Mipec (Hóa dầu Quân đội)', None, None, short='Mipec', status='to_verify', operator='Công ty cổ phần Hóa dầu Quân đội',
        detail={'location': None, 'role': 'Thương nhân đầu mối có tên trong danh sách 24/02/2026; Tổng công ty Xăng dầu Quân đội là thương nhân riêng'}, note='Không có số cửa hàng, kho, thị phần ở nguồn đã mở.', src=S('baodautu_33')),
    hub('hai_ha_petro', 'Hải Hà Petro', None, None, short='Hải Hà Petro', status='to_verify', operator=None,
        detail={'location': None, 'role': 'Chưa thấy tên trong danh sách đầu mối một phần (24/02/2026); kho Thái Bình 105.000 m³ chỉ thấy ở kết quả tìm kiếm nên không đưa vào'}, note='Chưa xác minh tư cách đầu mối.', src=S('baodautu_33')),
]
D['meta']['notes'].append('Cả nước còn 33 thương nhân đầu mối (cập nhật 24/02/2026, Bộ Công Thương qua Báo Đầu tư) và khoảng 250 thương nhân phân phối; danh sách đầy đủ cần lấy từ moit.gov.vn.')

# ---- Tuyến ----
def route(rid, o, d, mode, com, conn, acc, status, cls, label=None, note=None, filters=None, src=None, geometry=None, bend=None):
    r = {'route_id': rid, 'origin_id': o, 'destination_id': d, 'transport_mode': mode, 'commodity_type': com, 'connection_type': conn, 'geometry': geometry, 'geometry_accuracy': acc,
         'operational_status': status, 'flow_class': cls, 'label': label, 'note': note, 'filters': filters or [], 'sources': src or []}
    r['source_url'] = r['sources'][0]['url'] if r['sources'] else None
    r['source_date'] = r['sources'][0]['date'] if r['sources'] else None
    if bend is not None: r['bend'] = bend
    return r
RT = []
for rid, o, d, lbl, src in [('fso5', 'bach_ho_rong', 'fso5_bach_ho', 'Bạch Hổ – Rồng → FSO-5', S('bcp_fso5')), ('queensway', 'su_tu_vang', 'fso_queensway', 'Sư Tử Vàng → FSO Queensway', S('ot_stv')),
        ('mv17', 'rang_dong', 'fso_mv17', 'Rạng Đông → FSO MV-17', S('ot_rangdong')), ('bd01', 'hai_thach_moc_tinh', 'fso_bien_dong_01', 'Hải Thạch – Mộc Tinh → FSO Biển Đông 01', S('yinson_fleet')),
        ('gstar', 'sao_vang_dai_nguyet', 'fso_golden_star', 'Sao Vàng – Đại Nguyệt → FSO Golden Star', S('yinson_fleet'))]:
    RT.append(route('rt_' + rid, o, d, 'offshore', 'crude', 'confirmed_supply_relationship', 'schematic', 'operating', 'field_to_facility', lbl,
        'Tài liệu xác nhận FSO phục vụ mỏ; cấu hình kết nối (ống hay phao) không được công bố nên không vẽ như đường ống.', src=src,
        filters=['cuulong'] if o in ('bach_ho_rong', 'su_tu_vang', 'rang_dong') else ['ncs']))
RT.append(route('rt_bachho_dq', 'fso5_bach_ho', 'dung_quat', 'tanker', 'crude', 'confirmed_supply_relationship', 'schematic', 'operating', 'crude_domestic_to_refinery', 'Dầu Bạch Hổ → Dung Quất (qua SPM)',
    'Quan hệ cung ứng theo thiết kế nguyên liệu của BSR; đường cong chỉ minh họa luồng cung ứng bằng tàu, không phải hành trình tàu. Không có đường ống dầu từ mỏ tới nhà máy.',
    filters=['import', 'refining', 'cuulong'], src=S('bsr_dq'), bend=-.12))
RT.append(route('rt_savang_dq', 'sao_vang_dai_nguyet', 'dung_quat', 'tanker', 'condensate', 'confirmed_supply_relationship', 'schematic', 'operating', 'crude_domestic_to_refinery', 'Sao Vàng – Đại Nguyệt → Dung Quất (thử chế biến)',
    'BSR báo mới thử chế biến dầu từ Sao Vàng – Đại Nguyệt; chưa có thông tin khối lượng thường xuyên.', filters=['import', 'refining', 'ncs'], src=S('dbnd_bsr'), bend=.1))
for rid, o, d, lbl in [('b12_k131', 'b12_k130', 'k131', 'Ống B12/K130 → K131'), ('k131_k132', 'k131', 'k132', 'Ống K131 → K132'), ('k132_dg', 'k132', 'duc_giang', 'Ống K132 → Đức Giang')]:
    RT.append(route('rt_' + rid, o, d, 'pipeline', 'product', 'physical_pipeline', 'schematic_between_nodes', 'operating', 'product_pipeline', lbl,
        'Tuyến ống Petrolimex phía Bắc (xây 1968, vận hành 1973, nâng cấp 2012; mạng ống trên 500 km qua 6 tỉnh, thành). Đường vẽ nối các nút kho, không phải tuyến khảo sát; chiều dài và đường kính từng phân đoạn chưa công bố.',
        filters=['depots'], src=S('tcct_b12', 'tcct_dg')))
D['oil_supply_routes'] = RT

# ---- Luồng nhập – xuất ở rìa bản đồ ----
def flow(fid, direction, com, label, short, lat, lon, bearing, countries, targets=None, conn='schematic_supply_flow', src=None, period=None, note=None, breakdown=None, filters=None):
    return {'id': fid, 'direction': direction, 'commodity': com, 'label': label, 'label_short': short, 'anchor': {'lat': lat, 'lon': lon, 'bearing': bearing}, 'countries': countries, 'breakdown': breakdown or [],
            'target_ids': targets or [], 'connection_type': conn, 'sources': src or [], 'source_url': (src or [{}])[0].get('url'), 'source_date': (src or [{}])[0].get('date'), 'period': period, 'note': note, 'filters': filters or ['import']}
TF = []
TF.append(flow('kuwait_ns', 'import', 'crude', 'Nhập dầu thô từ Kuwait → Nghi Sơn', 'Kuwait → Nghi Sơn', 7.7, 110.3, 160,
    [{'name': 'Kuwait', 'volume': 4.12, 'unit': 'triệu tấn (toàn quốc)', 'period': '10T/2026', 'source_url': SRC['hq_t10'][1]}],
    ['nghi_son'], 'confirmed_supply_relationship', S('hp_ns', 'hq_t10'), '10T/2026',
    'Kuwait là nguồn dầu thiết kế chủ lực của Nghi Sơn. Số 4,12 triệu tấn là toàn quốc (Hải quan), không phải riêng Nghi Sơn; không có chuyến Kuwait từ 04 đến 07/2026. Đường cong chỉ hướng cung ứng.'))
TF.append(flow('other_crude_ns', 'import', 'crude', 'Nhập dầu thô nguồn khác → Nghi Sơn', 'Oman, UAE, Iraq… → Nghi Sơn', 8.9, 111.2, 165,
    [{'name': 'Oman', 'volume': 1.91, 'unit': 'triệu tấn (toàn quốc)', 'period': '10T/2026'}, {'name': 'UAE', 'volume': 1.45, 'unit': 'triệu tấn (toàn quốc)', 'period': '10T/2026'},
     {'name': 'Iraq', 'volume': 0.803, 'unit': 'triệu tấn (toàn quốc)', 'period': '10T/2026'}, {'name': 'Mỹ', 'volume': None, 'unit': None, 'period': None}, {'name': 'Angola', 'volume': None, 'unit': None, 'period': None},
     {'name': 'Cộng hòa Congo', 'volume': None, 'unit': None, 'period': None}],
    ['nghi_son'], 'confirmed_supply_relationship', S('hp_ns', 'hq_t10'), '10T/2026',
    'NSRP nêu các nguồn này trong các chuyến hàng mới. Khối lượng Oman, UAE, Iraq là số toàn quốc, không gán cho Nghi Sơn hay Dung Quất; Mỹ, Angola, Congo chưa có khối lượng.'))
TF.append(flow('imp_dq', 'import', 'crude', 'Nhập dầu thô → Dung Quất', 'Tây Phi, Địa Trung Hải, Mỹ, Trung Đông → Dung Quất', 10.2, 112.0, 170,
    [{'name': 'Tây Phi, Địa Trung Hải, Mỹ, Trung Đông (nhóm khu vực)', 'volume': None, 'unit': None, 'period': '03/2026'},
     {'name': 'Azerbaijan (thỏa thuận khung SOCAR, 2 triệu thùng/tháng từ 07/2025: chỉ là MOU, không phải khối lượng thực nhập)', 'volume': None, 'unit': None, 'period': None}],
    ['dung_quat'], 'confirmed_supply_relationship', S('tuoitre_dq', 'sp_azeri', scope='Azerbaijan chỉ đọc đoạn tóm tắt kết quả tìm kiếm'), '03/2026',
    'Dầu nhập khoảng 30–35% nguồn cấp theo Tuổi Trẻ 03/2026 (ước tính báo chí, chưa phải số BSR); không có khối lượng theo từng quốc gia.', filters=['import']))
TF.append(flow('exp_crude', 'export', 'crude', 'Xuất khẩu dầu thô nội địa', 'Xuất khẩu dầu thô', 13.0, 112.4, 20,
    [{'name': 'Úc', 'volume': 259, 'unit': 'nghìn tấn', 'period': 'Q1/2026'}, {'name': 'ASEAN', 'volume': 112, 'unit': 'nghìn tấn', 'period': 'Q1/2026'}],
    [], 'schematic_supply_flow', S('tctc_q1'), 'Q1/2026',
    'Tổng xuất khẩu dầu thô Q1/2026: 431 nghìn tấn. Chỉ có hai nhóm thị trường; không chỉ định mỏ hay FPSO/FSO xuất hàng nên không vẽ tuyến từ công trình cụ thể.', filters=['import']))
TF.append(flow('imp_products', 'import', 'product', 'Nhập khẩu xăng dầu thành phẩm', 'Nhập xăng dầu thành phẩm', 11.4, 111.4, 200,
    [{'name': 'Singapore', 'volume': 2.38, 'unit': 'triệu tấn', 'period': '10T/2026'}, {'name': 'Hàn Quốc', 'volume': 2.19, 'unit': 'triệu tấn', 'period': '10T/2026'}, {'name': 'Malaysia', 'volume': 1.72, 'unit': 'triệu tấn', 'period': '10T/2026'}],
    [], 'schematic_supply_flow', S('hq_t10', 'vietbao_t11'), '10T/2026',
    'Tổng nhập thành phẩm 10T/2026: 9,13 triệu tấn; ba thị trường nêu trên chiếm 6,29 triệu tấn, phần còn lại chưa phân tách. Không gán quốc gia cho từng kho cảng vì chỉ có số cấp quốc gia.',
    breakdown=[{'name': 'Diesel', 'volume': 5.3, 'unit': 'triệu tấn', 'period': '01–15/11/2026 (lũy kế, sơ bộ)'}, {'name': 'Jet A1', 'volume': 2.0, 'unit': 'triệu tấn (trên)', 'period': '01–15/11/2026'},
               {'name': 'Dầu FO', 'volume': 0.415, 'unit': 'triệu tấn (trên)', 'period': '01–15/11/2026'}, {'name': 'Xăng', 'volume': None, 'unit': 'giảm 11,7% so cùng kỳ, không có số tuyệt đối', 'period': '01–15/11/2026'},
               {'name': 'Dầu hỏa', 'volume': None, 'unit': None, 'period': None}], filters=['import', 'depots']))
# Trade Gateway (07/12/2026, người dùng): luồng nhập – xuất vẽ thành thẻ nhỏ ngoài khơi gần đầu mối tiếp nhận + một mũi tên ngắn, không vẽ tuyến riêng từng quốc gia.
# Vị trí thẻ chỉ là chỗ đặt ngoài khơi gần đầu mối (sơ đồ), không phải vị trí tàu. `card` = tên thị trường hiện trên thẻ (chỉ thị trường đã có nguồn); False = chỉ nằm trong popup.
GATEWAY = {
    'kuwait_ns': ('crude_ns', 'Nhập dầu thô → Nghi Sơn', 19.30, 106.70, None),
    'other_crude_ns': ('crude_ns', 'Nhập dầu thô → Nghi Sơn', 19.30, 106.70, None),
    'imp_dq': ('crude_dq', 'Nhập dầu thô → Dung Quất', 15.62, 109.85, None),
    'imp_products': ('product_import', 'Nhập xăng dầu thành phẩm qua kho cảng đầu mối', 11.30, 110.40, [[11.30, 109.95], [11.30, 109.40]]),
    'exp_crude': ('crude_export', 'Xuất khẩu dầu thô', 9.70, 110.05, [[9.70, 110.55], [9.70, 111.25]]),
}
CARD_LABEL = {'Tây Phi, Địa Trung Hải, Mỹ, Trung Đông (nhóm khu vực)': 'Tây Phi · Địa Trung Hải · Mỹ · Trung Đông', 'Cộng hòa Congo': 'Congo'}
for f in TF:
    g, title, la, lo, arrow = GATEWAY[f['id']]
    f['gateway'] = {'group': g, 'title': title, 'lat': la, 'lon': lo, 'arrow': ({'from': arrow[0], 'to': arrow[1]} if arrow else None)}
    f.pop('anchor', None)
    for c in f['countries']:
        if c['name'].startswith('Azerbaijan'):
            c['card'] = False
        else:
            c['card'] = CARD_LABEL.get(c['name'], c['name'])
D['oil_trade_flows'] = TF

# ---- Dự án ----
J = []
def proj(id, name, status, ref=None, lat=None, lon=None, acc=None, **kw):
    a = asset(id, name, 'project', lat, lon, acc, status=status, filters=kw.pop('filters', ['projects']), verification=kw.pop('verification', 'partial'), **kw)
    a['asset_ref'] = ref; return a
J.append(proj('lac_da_vang', 'Lạc Đà Vàng (Lô 15-1/05, Cửu Long)', 'operating', owner='Murphy 40%, PVEP 35%, SK Earthon 25%', operator='Murphy', cod='27/09/2026 (dòng dầu đầu tiên)', short='Lạc Đà Vàng', basin='cuu_long', filters=['projects', 'cuulong'],
    detail={'investment': 'Khoảng 700 triệu USD (TheLEADER 29/01/2026, trích họp báo Bộ Công Thương)', 'added_capacity': 'Phần ròng của Murphy đỉnh 10.000–15.000 thùng quy dầu/ngày năm 2028–2029', 'latest_milestone': 'Dòng dầu đầu tiên 27/09/2026, sớm hơn mục tiêu cuối Q4/2026; FSO PTSC LDV đã vào vận hành',
            'announced': '12/10/2026'}, note='Công bố trữ lượng khoảng 100 triệu thùng quy dầu (bài báo không gọi là trữ lượng). Chưa có vị trí xác minh nên không vẽ.', src=S('worldoil_ldv', 'theleader_hsv', 'ml_ldv')))
J.append(proj('lac_da_trang', 'Lạc Đà Trắng (North-1X, gần Lạc Đà Vàng)', 'planned', owner='Murphy (đối tác như Lạc Đà Vàng)', short='Lạc Đà Trắng', basin='cuu_long', filters=['projects', 'cuulong'],
    detail={'investment': None, 'added_capacity': None, 'latest_milestone': 'Giếng North-1X gặp 131 ft (40 m) tầng dầu hữu hiệu; phương án thẩm lượng/phát triển đang đánh giá', 'announced': '12/10/2026'}, src=S('worldoil_ldv')))
J.append(proj('hai_su_vang', 'Hải Sư Vàng (Lô 15-2/17)', 'planned', owner='Murphy 40%, PVEP 35%, SK Earthon 25%', short='Hải Sư Vàng', basin='cuu_long', filters=['projects', 'cuulong'],
    detail={'investment': None, 'added_capacity': None, 'latest_milestone': 'Giếng thẩm lượng HSV-2X thành công; ngân sách thẩm lượng 2026 của Murphy khoảng 75 triệu USD; chưa phê duyệt phát triển', 'announced': '29/01/2026'},
    note='Đang thẩm lượng, chưa quyết định phát triển, chưa có first oil.', src=S('theleader_hsv')))
J.append(proj('dai_hung_3', 'Đại Hùng giai đoạn 3 (Lô 05-1a)', 'operating', ref='dai_hung', owner='PVEP', operator='PVEP POC', cod='07/05/2025 (dòng dầu thương mại đầu tiên)', short='Đại Hùng GĐ3', basin='nam_con_son', filters=['projects', 'ncs'],
    detail={'investment': 'Không công bố (một nguồn tìm kiếm ghi trên 400 triệu USD, chưa mở trang)', 'added_capacity': 'Khoảng 6.000 thùng/ngày ban đầu', 'latest_milestone': 'Dòng dầu thương mại đầu tiên 07/05/2025, sớm 20 ngày so với tiến độ điều chỉnh', 'announced': '09/05/2025'},
    note='Đã vận hành, không phải dự án tương lai. Chưa tìm thấy giai đoạn tiếp theo được công bố chắc chắn.', src=S('baodautu_dh3')))
J.append(proj('su_tu_trang_2b', 'Sư Tử Trắng giai đoạn 2B (Lô 15-1)', 'operating', ref='su_tu_trang', owner='Cửu Long JOC / PVEP Cửu Long', operator='PVEP Cửu Long', cod='29/06/2026 (dòng khí đầu tiên)', short='Sư Tử Trắng 2B', basin='cuu_long', filters=['projects', 'cuulong'],
    detail={'investment': None, 'added_capacity': 'Giếng ST-9P thử khoảng 30,72 triệu bộ khối khí/ngày và 6.096 thùng condensate/ngày', 'latest_milestone': 'Dòng khí đầu tiên 29/06/2026; ST-10P (09/2026) và ST-4PST (11/2026) chưa xác nhận đã chạy', 'announced': '30/06/2026'},
    note='Sản phẩm chủ yếu khí và condensate.', src=S('vcci_st2b')))
J.append(proj('ca_rong_do', 'Cá Rồng Đỏ (Lô 07/03, Nam Côn Sơn)', 'to_verify', owner='Repsol (nhà điều hành)', short='Cá Rồng Đỏ', basin='nam_con_son', filters=['projects', 'ncs'], verification='to_verify',
    detail={'investment': None, 'added_capacity': None, 'latest_milestone': 'Không có thông tin 2026 ở trang đã mở; chỉ có bài 2016 (kế hoạch phát triển còn đang soạn)', 'announced': None}, note='Trạng thái hiện tại chưa xác minh.', src=S('oilgas_crd')))
J.append(proj('dung_quat_upgrade', 'Nâng cấp, mở rộng Nhà máy Lọc dầu Dung Quất', 'construction', ref='dung_quat', owner='BSR (Petrovietnam)', operator='BSR', cod='2028 (mục tiêu vận hành)', short='Nâng cấp Dung Quất', filters=['projects', 'refining'],
    capacity=23000, unit='thùng/ngày', ctype='bổ sung 148.000 → 171.000 thùng/ngày',
    detail={'investment': '36.397 tỷ đồng (khoảng 1,489 tỷ USD)', 'added_capacity': '+23.000 thùng/ngày (148.000 → 171.000); BSR tiếng Anh ghi 8,5 triệu tấn/năm, 192.000 thùng/ngày: mâu thuẫn',
            'latest_milestone': 'Ký hợp đồng EPC (Chengda – BPE) và PMC (Foster Wheeler) 09/07/2026; bàn giao mặt bằng cho nhà thầu EPC khoảng 02/12/2026', 'announced': '09/07/2026'},
    note='Thời hạn EPC là 37 tháng kể từ ngày hợp đồng có hiệu lực (chưa công bố) nên mốc 2028 cần theo dõi thêm.', src=S('pvn_dq_upg', 'stockbiz_epc', 'refinery_timeline')))
J.append(proj('nam_van_phong', 'Tổ hợp lọc hóa dầu Nam Vân Phong (Khánh Hòa)', 'planned', ref='van_phong_ngoai_quan', owner='INDEL (nhà đầu tư đề xuất)', short='Nam Vân Phong', filters=['projects'],
    detail={'investment': None, 'added_capacity': None, 'latest_milestone': 'Kiến nghị sớm chấp thuận chủ trương đầu tư (08/2026); cảng 150.000 DWT đưa vào quy hoạch cảng biển 2026–2030', 'announced': '04/08/2026'},
    note='Chưa được chấp thuận chủ trương; không có vốn, công suất đã xác nhận. Vị trí đặt theo kho Vân Phong (cấp vịnh), không phải địa điểm nhà máy.', src=S('nhandan_nvp')))
J.append(proj('kho_du_tru_ns', 'Kho dự trữ dầu thô chiến lược Nghi Sơn', 'preparing', ref='nghi_son', owner='Petrovietnam được giao dẫn dắt', short='Kho dự trữ Nghi Sơn', filters=['projects', 'refining'],
    detail={'investment': None, 'added_capacity': 'Chưa công bố (kế hoạch 3 kho dầu thô quốc gia Nghi Sơn, Dung Quất, Long Sơn, mỗi kho khoảng 1 triệu tấn: chưa xác nhận)', 'latest_milestone': 'Cuộc họp Thủ tướng 01/04/2026: xây dựng ngay, cho phép quy trình khẩn cấp', 'announced': '01/04/2026'},
    note='Sức chứa và vốn chưa công bố nên để null; vị trí đặt theo Nghi Sơn.', src=S('vnb_reserve')))
J.append(proj('long_son_petchem', 'Tổ hợp hóa dầu Long Sơn (SCG)', 'suspended', owner='SCG', short='Long Sơn', filters=['projects'], verification='to_verify',
    detail={'investment': None, 'added_capacity': None, 'latest_milestone': 'Tạm dừng từ cuối 05/2026 do gián đoạn nguyên liệu Trung Đông; kế hoạch chạy lại Q2/2027 (chỉ thấy ở kết quả tìm kiếm, chưa mở trang)', 'announced': None},
    note='Là tổ hợp hóa dầu, không chế biến dầu thô; trạng thái chưa đối chiếu nguồn gốc.', src=[]))
D['oil_projects'] = J

# ---- Số liệu ----
def met(aid, metric, val, unit, period, src, note=None):
    return {'asset_id': aid, 'metric': metric, 'value': val, 'unit': unit, 'period': period, 'source_url': SRC[src][1], 'source_date': SRC[src][2], 'note': note}
D['oil_asset_metrics'] = [
    met('bach_ho_rong', 'Sản lượng dầu + condensate toàn Vietsovpetro', 3.012, 'triệu tấn', '2025', 'vnplus_vsp', 'Cấp xí nghiệp, không phải riêng Bạch Hổ – Rồng'),
    met('dung_quat', 'Sản lượng sản xuất toàn BSR', 7.94, 'triệu tấn', '2025', 'bsr_bctn25'),
    met('dung_quat', 'Hệ số vận hành so công suất thiết kế', 119, '%', '2025', 'bsr_bctn25', 'Trên 119%'),
    met('nghi_son', 'Hệ số vận hành so công suất thiết kế', 125, '%', 'Từ 07/2026', 'hp_ns'),
    met('gw_crude_ns', 'Nhập dầu thô từ Kuwait (toàn quốc)', 4.12, 'triệu tấn', '10T/2026', 'hq_t10'),
    met('gw_product_import', 'Nhập xăng dầu thành phẩm (toàn quốc)', 9.13, 'triệu tấn', '10T/2026', 'hq_t10'),
    met('gw_crude_export', 'Xuất khẩu dầu thô', 431, 'nghìn tấn', 'Q1/2026', 'tctc_q1'),
]
D['oil_data_sources'] = [{'id': k, 'title': v[0], 'url': v[1], 'date': v[2]} for k, v in SRC.items()]

# nạp phân phối nếu có file bổ sung
extra = ROOT / 'scripts' / 'oil_system_distribution.json'
if extra.exists():
    D['distribution_hubs'] = json.loads(extra.read_text(encoding='utf-8'))

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(D, ensure_ascii=False, indent=1), encoding='utf-8')
n = {k: len(v) for k, v in D.items() if isinstance(v, list)}
print('ghi', OUT, n)
