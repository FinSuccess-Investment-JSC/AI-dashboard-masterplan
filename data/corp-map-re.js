/* Dữ liệu bản đồ nhà máy nhóm điện gió và điện mặt trời (Điện › 06 Sản lượng doanh nghiệp). Sinh từ data/power-plants.json (07/12/2026); doanh nghiệp chính của mỗi nhà máy = chủ sở hữu trực tiếp/hợp nhất có tỷ lệ cao nhất, các chủ khác nằm trong owners (không cộng trùng). */
window.CORP_MAP_DATA = window.CORP_MAP_DATA || {};
window.CORP_MAP_DATA.re = {
 "meta": {
  "built": "2026-12-07",
  "from": [
   "data/power-plants.json (checked_at 2026-11-26)",
   "data/solar/potential.json",
   "data/solar/master.json",
   "data/hydro/ree.json",
   "data/hydro/chp.json"
  ]
 },
 "ree": {
  "wind": {
   "q": "2026Q3",
   "gwh": 131.0,
   "price": 2152.7,
   "revBn": 282.0
  },
  "solar": {
   "q": "2026Q3",
   "gwh": 71.0,
   "price": 1042.3,
   "revBn": 74.0
  },
  "note": "Số của cả mảng REE (không tách theo nhà máy); giá bán = doanh thu mảng / sản lượng mảng, số tính toán, không phải giá hợp đồng",
  "src": "data/hydro/ree.json (model REE-Fisc.xlsx do người dùng cung cấp)"
 },
 "plants": [
  {
   "id": "dien-gio-ia-bang-1-wind",
   "name": "Điện gió Ia Bang 1",
   "kind": "wind",
   "company": "GEG",
   "mw": 50.0,
   "status": "op",
   "prov": "Gia Lai",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "GEG",
     "pct": 84.72,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Ia Bang"
    },
    {
     "t": "GHC",
     "pct": 39.53,
     "rel": "associate",
     "via": "CTCP Điện gió Ia Bang (IBE)"
    }
   ],
   "lat": 13.8461,
   "lon": 107.9893,
   "approx": false,
   "agg": false,
   "src": [
    [
     "renews.biz",
     "https://renews.biz/64051/vestas-nets-50mw-vietnamese-order/"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "GEG: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2026/BCTC/VN/QUY%203/GEG_Baocaotaichinh_Q3_2026_Hopnhat.pdf"
    ],
    [
     "GHC: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/UPCOM/2025/TAI LIEU DHCD/VN/GHC_TAILIEU_DHDCD thuong nien_2025.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-lien-lap-wind",
   "name": "Điện gió Liên Lập",
   "kind": "wind",
   "company": "PC1",
   "mw": 48.0,
   "status": "op",
   "prov": "Quảng Trị",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "PC1",
     "pct": 55.54,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Liên Lập"
    }
   ],
   "lat": 16.6304,
   "lon": 106.7018,
   "approx": false,
   "agg": false,
   "src": [
    [
     "baoquangtri.vn",
     "http://www.baoquangtri.vn/Ph%C3%B3ng-s%E1%BB%B1-Ghi-ch%C3%A9p/modid/412/ItemID/145515"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "PC1: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/4/21/20260420___pc1___bao_cao_thuong_nien_2025_signed.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-loi-hai-2-wind",
   "name": "Điện gió Lợi Hải 2",
   "kind": "wind",
   "company": "REE",
   "mw": 28.8,
   "status": "op",
   "prov": "Ninh Thuận",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "REE",
     "pct": 50.0,
     "rel": "subsidiary",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "TMP",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "DNH",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    }
   ],
   "lat": 11.7314,
   "lon": 109.0936,
   "approx": false,
   "agg": false,
   "src": [
    [
     "zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "TMP: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TMP_Baocaothuongnien_2025.pdf"
    ],
    [
     "DNH: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf"
    ]
   ],
   "note": null,
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-phong-huy-wind",
   "name": "Điện gió Phong Huy",
   "kind": "wind",
   "company": "PC1",
   "mw": 48.0,
   "status": "op",
   "prov": "Quảng Trị",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "PC1",
     "pct": 54.73,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Phong Huy"
    }
   ],
   "lat": 16.6774,
   "lon": 106.6574,
   "approx": false,
   "agg": false,
   "src": [
    [
     "nangluongsachvietnam.vn",
     "http://nangluongsachvietnam.vn/d6/vi-VN/news/Quang-Tri-dong-tho-3-nha-may-dien-gio-gan-5000-ty-dong-6-164-5600"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "PC1: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/4/21/20260420___pc1___bao_cao_thuong_nien_2025_signed.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-phong-nguyen-wind",
   "name": "Điện gió Phong Nguyên",
   "kind": "wind",
   "company": "PC1",
   "mw": 48.0,
   "status": "op",
   "prov": "Quảng Trị",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "PC1",
     "pct": 54.7,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Phong Nguyên"
    }
   ],
   "lat": 16.683,
   "lon": 106.5956,
   "approx": false,
   "agg": false,
   "src": [
    [
     "nangluongsachvietnam.vn",
     "http://nangluongsachvietnam.vn/d6/vi-VN/news/Quang-Tri-dong-tho-3-nha-may-dien-gio-gan-5000-ty-dong-6-164-5600"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "PC1: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/4/21/20260420___pc1___bao_cao_thuong_nien_2025_signed.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-phu-lac-giai-doan-1-wind",
   "name": "Điện gió Phú Lạc giai đoạn 1",
   "kind": "wind",
   "company": "REE",
   "mw": 24.0,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2016",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "REE",
     "pct": 50.0,
     "rel": "subsidiary",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "TMP",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "DNH",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    }
   ],
   "lat": 11.2246,
   "lon": 108.6911,
   "approx": false,
   "agg": false,
   "src": [
    [
     "gwec.net",
     "https://gwec.net/wp-content/uploads/2019/06/3.-Bui-van-Thinh-Phu-Lac-Wind-Farm-Successes-and-challenges.pdf,"
    ],
    [
     "Tọa độ: openstreetmap.org",
     "https://www.openstreetmap.org/relation/15988150"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "TMP: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TMP_Baocaothuongnien_2025.pdf"
    ],
    [
     "DNH: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf"
    ]
   ],
   "note": null,
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-phu-lac-giai-doan-2-wind",
   "name": "Điện gió Phú Lạc giai đoạn 2",
   "kind": "wind",
   "company": "REE",
   "mw": 25.2,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "REE",
     "pct": 50.0,
     "rel": "subsidiary",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "TMP",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    },
    {
     "t": "DNH",
     "pct": 20.0,
     "rel": "associate",
     "via": "CTCP Phong điện Thuận Bình (TBW)"
    }
   ],
   "lat": 11.2327,
   "lon": 108.6914,
   "approx": false,
   "agg": false,
   "src": [
    [
     "nangluongvietnam.vn",
     "http://nangluongvietnam.vn/news/vn/dien-hat-nhan-nang-luong-tai-tao/nang-luong-tai-tao/ifc-tai-tro-57-trieu-usd-cho-2-du-an-dien-gio-tai-binh-thuan-va-ninh-thuan.html"
    ],
    [
     "Tọa độ: openstreetmap.org",
     "https://www.openstreetmap.org/relation/15988171"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "TMP: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TMP_Baocaothuongnien_2025.pdf"
    ],
    [
     "DNH: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf"
    ]
   ],
   "note": null,
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-phuong-mai-1-wind",
   "name": "Điện gió Phương Mai 1",
   "kind": "wind",
   "company": "TTA",
   "mw": 26.4,
   "status": "op",
   "prov": "Bình Định",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh (đất liền, QĐ 39/2018)",
   "owners": [
    {
     "t": "TTA",
     "pct": 35,
     "rel": "associate",
     "via": "CTCP Phong điện Phương Mai"
    }
   ],
   "lat": 13.9092,
   "lon": 109.2479,
   "approx": false,
   "agg": false,
   "src": [
    [
     "baomoi.com",
     "https://baomoi.com/binh-dinh-dau-tu-du-an-dien-gio-nhon-hoi-1-va-2/c/34020911.epi"
    ],
    [
     "Tọa độ: openstreetmap.org",
     "https://www.openstreetmap.org/relation/13024841"
    ],
    [
     "TTA: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TTA_Baocaothuongnien_2025.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-so-3-v1-3-tra-vinh-giai-doan-1-wind",
   "name": "Điện gió Số 3 - V1-3 Trà Vinh giai đoạn 1",
   "kind": "wind",
   "company": "REE",
   "mw": 48.0,
   "status": "op",
   "prov": "Trà Vinh",
   "cod": null,
   "ppa": "FIT 9,8 UScent/kWh (trên biển/gần bờ, QĐ 39/2018)",
   "owners": [
    {
     "t": "REE",
     "pct": 100.0,
     "rel": "subsidiary",
     "via": "Công ty TNHH Điện gió REE Trà Vinh (RTV)"
    }
   ],
   "lat": 9.6624,
   "lon": 106.5762,
   "approx": false,
   "agg": false,
   "src": [
    [
     "fecon.com.vn",
     "https://www.fecon.com.vn/nha-may-dien-gio-tra-vinh-v13-dp235"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ]
   ],
   "note": null,
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-vpl-ben-tre-wind",
   "name": "Điện gió VPL Bến Tre",
   "kind": "wind",
   "company": "GEG",
   "mw": 29.4,
   "status": "op",
   "prov": "Bến Tre",
   "cod": null,
   "ppa": "FIT cho phần COD trước 1/11/2021; phần còn lại giá chuyển tiếp (giá tạm ≤50% khung giá QĐ 21/QĐ-BCT)",
   "owners": [
    {
     "t": "GEG",
     "pct": 88.84,
     "rel": "subsidiary",
     "via": "CTCP Năng lượng VPL"
    },
    {
     "t": "GHC",
     "pct": 29.72,
     "rel": "associate",
     "via": "CTCP Năng lượng VPL"
    }
   ],
   "lat": 10.172,
   "lon": 106.7521,
   "approx": false,
   "agg": false,
   "src": [
    [
     "evn.com.vn",
     "https://www.evn.com.vn/userfile/User/giangtcdl/files/2024/11/31102024capnhatCODduanNLTTchuyentiep.pdf"
    ],
    [
     "Tọa độ: zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "GEG: kbsec.com.vn",
     "https://kbsec.com.vn/pic/Service/KBSV_Baocaocapnhat_GEG_20250918.pdf"
    ],
    [
     "GHC: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/UPCOM/2025/TAI LIEU DHCD/VN/GHC_TAILIEU_DHDCD thuong nien_2025.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-tan-phu-dong-2-wind",
   "name": "Điện gió Tân Phú Đông 2",
   "kind": "wind",
   "company": "GEG",
   "mw": 50.0,
   "status": "op",
   "prov": "Tiền Giang",
   "cod": "2021",
   "ppa": "FIT 9,8 UScent/kWh (trên biển/gần bờ, QĐ 39/2018)",
   "owners": [
    {
     "t": "GEG",
     "pct": 54.93,
     "rel": "subsidiary",
     "via": "CTCP Năng lượng Điện gió Tiền Giang (TGE)"
    }
   ],
   "lat": 10.3917,
   "lon": 106.7791,
   "approx": false,
   "agg": false,
   "src": [
    [
     "zenodo.org",
     "https://zenodo.org/records/6517279"
    ],
    [
     "GEG: baodauthau.vn",
     "https://baodauthau.vn/dien-gia-lai-len-ke-hoach-dau-tu-du-an-dien-gio-tan-phu-dong-i-100mw-post119686.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-tan-phu-dong-1-wind",
   "name": "Điện gió Tân Phú Đông 1",
   "kind": "wind",
   "company": "GEG",
   "mw": 100.0,
   "status": "op",
   "prov": "Tiền Giang",
   "cod": "2023",
   "ppa": "giá chuyển tiếp (giá tạm ≤50% khung giá QĐ 21/QĐ-BCT)",
   "owners": [
    {
     "t": "GEG",
     "pct": 54.93,
     "rel": "subsidiary",
     "via": "CTCP Năng lượng Điện gió Tiền Giang (TGE)"
    }
   ],
   "lat": 10.2363,
   "lon": 106.7879,
   "approx": false,
   "agg": false,
   "src": [
    [
     "evn.com.vn",
     "https://www.evn.com.vn/userfile/User/giangtcdl/files/2024/11/31102024capnhatCODduanNLTTchuyentiep.pdf"
    ],
    [
     "Tọa độ: vi.wikipedia.org",
     "https://vi.wikipedia.org/wiki/Danh_s%C3%A1ch_nh%C3%A0_m%C3%A1y_%C4%91i%E1%BB%87n_gi%C3%B3_%E1%BB%9F_Vi%E1%BB%87t_Nam"
    ],
    [
     "GEG: kbsec.com.vn",
     "https://kbsec.com.vn/pic/Service/KBSV_Baocaocapnhat_GEG_20250918.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-duyen-hai-v1-4-wind",
   "name": "Điện gió Duyên Hải (V1-4)",
   "kind": "wind",
   "company": "REE",
   "mw": 48.0,
   "status": "con",
   "prov": "Trà Vinh",
   "cod": "2026",
   "ppa": "giá chuyển tiếp (giá tạm ≤50% khung giá QĐ 21/QĐ-BCT) (đã thống nhất giá tạm, chưa COD)",
   "owners": [
    {
     "t": "REE",
     "pct": 70.0,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Duyên Hải (DHWP)"
    }
   ],
   "lat": 9.5582,
   "lon": 106.451,
   "approx": true,
   "agg": false,
   "src": [
    [
     "evn.com.vn",
     "https://www.evn.com.vn/userfile/User/giangtcdl/files/2024/11/31102024capnhatCODduanNLTTchuyentiep.pdf"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "Tọa độ:",
     "https://gem.wiki/Duy%C3%AAn_Hai_wind_farm"
    ]
   ],
   "note": "Trạng thái theo bảng EVN cập nhật 31/10/2024, chưa xác minh 2025–2026. Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy",
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-v1-3-tra-vinh-giai-doan-2-wind",
   "name": "Điện gió V1-3 Trà Vinh giai đoạn 2",
   "kind": "wind",
   "company": "REE",
   "mw": 48.0,
   "status": "con",
   "prov": "Trà Vinh",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "REE",
     "pct": 100.0,
     "rel": "subsidiary",
     "via": "Công ty TNHH Điện gió REE Duyên Hải 2 (DHWP2)"
    }
   ],
   "lat": 9.6624,
   "lon": 106.5762,
   "approx": true,
   "agg": false,
   "src": [
    [
     "theinvestor.vn",
     "https://theinvestor.vn/vietnam-firms-partner-with-tokyo-gas-kumagai-gumi-to-build-4-wind-power-projects-in-southern-vietnam-d17214.html"
    ],
    [
     "Tọa độ:",
     "https://www.openstreetmap.org/way/1458350587"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy",
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-v1-5-v1-6-tra-vinh-giai-doan-2-wind",
   "name": "Điện gió V1-5 & V1-6 Trà Vinh giai đoạn 2",
   "kind": "wind",
   "company": "REE",
   "mw": 80.0,
   "status": "con",
   "prov": "Trà Vinh",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "REE",
     "pct": 100.0,
     "rel": "subsidiary",
     "via": "Công ty TNHH Điện gió REE Duyên Hải 3 (DHWP3)"
    }
   ],
   "lat": 9.7469,
   "lon": 106.5783,
   "approx": true,
   "agg": false,
   "src": [
    [
     "theinvestor.vn",
     "https://theinvestor.vn/vietnam-firms-partner-with-tokyo-gas-kumagai-gumi-to-build-4-wind-power-projects-in-southern-vietnam-d17214.html"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.wikidata.org/wiki/Q10767698"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy",
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-khai-long-ca-mau-giai-doan-1-wind",
   "name": "Điện gió Khai Long - Cà Mau giai đoạn 1",
   "kind": "wind",
   "company": "BCG",
   "mw": 100.0,
   "status": "con",
   "prov": "Cà Mau",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": null,
     "rel": "indirect",
     "via": "BCG Energy (góp vốn + BCC với CTCP Điện gió BCG Khai Long 1)"
    }
   ],
   "lat": 8.6003,
   "lon": 104.7564,
   "approx": true,
   "agg": false,
   "src": [
    [
     "vietnamplus.vn",
     "https://www.vietnamplus.vn/ca-mau-khoi-cong-du-an-nha-may-dien-gio-hon-6300-ty-dong-post1121607.vnp"
    ],
    [
     "BCG: cafefnew.mediacdn.vn",
     "https://cafefnew.mediacdn.vn/Images/Uploaded/DuLieuDownload/BCTC/BGE_000000017006584_CBTTBGE__BCHN__Consolidated_Q3_2026_VN_signed_signed_02112026145436.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.openstreetmap.org/node/14130351567"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy"
  },
  {
   "id": "dien-mat-troi-hong-phong-4-solar",
   "name": "Điện mặt trời Hồng Phong 4",
   "kind": "solar",
   "company": "HDG",
   "mw": 48.0,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2019",
   "ppa": "FIT1 9,35 UScent/kWh (chưa có CCA; EVN tạm thanh toán)",
   "owners": [
    {
     "t": "HDG",
     "pct": 83.22,
     "rel": "subsidiary",
     "via": "Công ty TNHH Hà Đô Bình Thuận"
    }
   ],
   "lat": 11.0443,
   "lon": 108.3225,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1085800907"
    ],
    [
     "HDG: hado.com.vn",
     "https://hado.com.vn/Uploads/files/20260419%20-%20HDG%20-%20BAO%20CAO%20THUONG%20NIEN%202025(1).pdf"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 48,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 435.7,
    "ghiAnom": 10.7,
    "yield": 323.1,
    "index": 110.6,
    "cf": null,
    "id": "solar-hdg-hong-phong-4"
   }
  },
  {
   "id": "dien-mat-troi-phu-my-solar",
   "name": "Điện mặt trời Phù Mỹ",
   "kind": "solar",
   "company": "BCG",
   "mw": 330.0,
   "status": "op",
   "prov": "Bình Định",
   "cod": "2020",
   "ppa": "216 MW FIT2 7,09 UScent/kWh; 114 MW giá chuyển tiếp",
   "owners": [
    {
     "t": "BCG",
     "pct": 19.69,
     "rel": "indirect",
     "via": "BCG Energy → CTCP Phát triển Tầm nhìn Năng lượng Sạch"
    }
   ],
   "lat": 14.302,
   "lon": 109.158,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1272088368"
    ],
    [
     "BCG: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/2_bge_2025_4_21_eebd51f_vi_baocaothuongnien_2024.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-krong-pa-solar",
   "name": "Điện mặt trời Krông Pa",
   "kind": "solar",
   "company": "GEG",
   "mw": 49.0,
   "status": "op",
   "prov": "Gia Lai",
   "cod": "2018",
   "ppa": "FIT1 9,35 UScent/kWh",
   "owners": [
    {
     "t": "GEG",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 13.2273,
   "lon": 108.6603,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1272547752"
    ],
    [
     "GEG: gem.wiki",
     "https://gem.wiki/Kr%C3%B4ng_Pa_solar_farm"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 69,
    "mwac": 49,
    "coordEst": true,
    "asof": "2026-12-04",
    "ghi": 409.1,
    "ghiAnom": 14.8,
    "yield": 305.7,
    "index": 113.5,
    "cf": 19.9,
    "id": "solar-geg-krong-pa"
   }
  },
  {
   "id": "dien-mat-troi-long-an-1-2-solar",
   "name": "Điện mặt trời Long An 1,2",
   "kind": "solar",
   "company": "BCG",
   "mw": 141.1,
   "status": "op",
   "prov": "Long An",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": 23.96,
     "rel": "indirect",
     "via": "BCG Energy → BCG GAIA → CTCP Năng lượng BCG - Băng Dương"
    }
   ],
   "lat": 10.6021,
   "lon": 106.168,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1317044016"
    ],
    [
     "BCG: cafefnew.mediacdn.vn",
     "https://cafefnew.mediacdn.vn/Images/Uploaded/DuLieuDownload/BCTC/BGE_000000017006584_CBTTBGE__BCHN__Consolidated_Q3_2026_VN_signed_signed_02112026145436.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-vinh-tan-2-solar",
   "name": "Điện mặt trời Vĩnh Tân 2",
   "kind": "solar",
   "company": "PGV",
   "mw": 42.65,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2019",
   "ppa": null,
   "owners": [
    {
     "t": "PGV",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 11.3362,
   "lon": 108.7899,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1317877923"
    ],
    [
     "PGV: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2023/4/10/20230410_20230409___pgv___bao_cao_thuong_nien_nam_2022.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-cu-jut-solar",
   "name": "Điện mặt trời Cư Jút",
   "kind": "solar",
   "company": "CHP",
   "mw": 50.0,
   "status": "op",
   "prov": "Đắk Nông",
   "cod": "2019",
   "ppa": "FiT 9,35 US cent/kWh (nhóm VHTM trước 30/6/2019)",
   "owners": [
    {
     "t": "CHP",
     "pct": 100.0,
     "rel": "own",
     "via": null
    },
    {
     "t": "REE",
     "pct": 24.25,
     "rel": "associate",
     "via": "CTCP Thủy điện Miền Trung (CHP)"
    }
   ],
   "lat": 12.5981,
   "lon": 107.8716,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1318145067"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "CHP: tapchicongthuong.vn",
     "https://tapchicongthuong.vn/thuy-dien-mien-trung--evnchp-nang-luong-xanh---huong-di-ben-vung-de-phat-trien-67312.htm"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 61.926,
    "mwac": 50,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 434.1,
    "ghiAnom": 12.5,
    "yield": 326.8,
    "index": 112.1,
    "cf": null,
    "id": "solar-chp-cu-jut"
   },
   "chp": {
    "year": 2025,
    "gwh": 76.3,
    "commGwh": 75.3,
    "revBn": 176.0,
    "curtail": 0.093,
    "ghi": 1759.0,
    "src": "data/hydro/chp.json (FPTS, công bố thông tin CHP)"
   }
  },
  {
   "id": "dien-mat-troi-vinh-long-solar",
   "name": "Điện mặt trời Vĩnh Long",
   "kind": "solar",
   "company": "BCG",
   "mw": 49.3,
   "status": "op",
   "prov": "Trà Vinh",
   "cod": "2020",
   "ppa": "FIT2 7,09 UScent/kWh (đang bị xem xét)",
   "owners": [
    {
     "t": "BCG",
     "pct": 24.09,
     "rel": "indirect",
     "via": "BCG Energy → CTCP BCG Vĩnh Long"
    }
   ],
   "lat": 10.0319,
   "lon": 106.2132,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/way/1320783737"
    ],
    [
     "BCG: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/2_bge_2025_4_21_eebd51f_vi_baocaothuongnien_2024.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-thac-mo-solar",
   "name": "Điện mặt trời Thác Mơ",
   "kind": "solar",
   "company": "TMP",
   "mw": 50.0,
   "status": "op",
   "prov": "Bình Phước",
   "cod": "2020",
   "ppa": "Giá bán điện theo USD (BCTN REE)",
   "owners": [
    {
     "t": "TMP",
     "pct": 100.0,
     "rel": "own",
     "via": null
    },
    {
     "t": "REE",
     "pct": 42.63,
     "rel": "associate",
     "via": "CTCP Thủy điện Thác Mơ (TMP)"
    }
   ],
   "lat": 11.8578,
   "lon": 107.0197,
   "approx": false,
   "agg": false,
   "src": [
    [
     "OpenStreetMap",
     "https://www.openstreetmap.org/relation/16135954"
    ],
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ],
    [
     "TMP: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2023/BCTN/VN/TMP_Baocaothuongnien_2023.pdf"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 50,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 430.7,
    "ghiAnom": 9.2,
    "yield": 317.1,
    "index": 108.6,
    "cf": null,
    "id": "solar-tmp-thac-mo"
   }
  },
  {
   "id": "dien-mat-troi-ap-mai-danh-muc-cua-pv-power-rec-solar",
   "name": "Điện mặt trời áp mái (danh mục của PV Power REC)",
   "kind": "solar",
   "company": "POW",
   "mw": null,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "POW",
     "pct": 51,
     "rel": "subsidiary",
     "via": "CTCP Năng lượng tái tạo Điện lực Dầu khí (PV Power REC)"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "POW: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/POW_Baocaothuongnien_2025.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-noi-ho-srepok-3-solar",
   "name": "Điện mặt trời nổi hồ Srêpốk 3",
   "kind": "solar",
   "company": "PGV",
   "mw": 110,
   "status": "plan",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "PGV",
     "pct": null,
     "rel": "own",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": false,
   "src": [
    [
     "PGV: baodautu.vn",
     "https://baodautu.vn/evngenco3-chuan-bi-trien-khai-nhieu-du-an-dien-moi-d485950.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-noi-ho-buon-kuop-solar",
   "name": "Điện mặt trời nổi hồ Buôn Kuốp",
   "kind": "solar",
   "company": "PGV",
   "mw": 140,
   "status": "plan",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "PGV",
     "pct": null,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 12.5761,
   "lon": 107.9255,
   "approx": true,
   "agg": false,
   "src": [
    [
     "PGV: baodautu.vn",
     "https://baodautu.vn/evngenco3-chuan-bi-trien-khai-nhieu-du-an-dien-moi-d485950.html"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ thủy điện Buôn Kuốp (hồ chứa), chưa phải tọa độ tấm pin"
  },
  {
   "id": "dien-mat-troi-ho-song-hinh-solar",
   "name": "Điện mặt trời hồ Sông Hinh",
   "kind": "solar",
   "company": "VSH",
   "mw": 200,
   "status": "plan",
   "prov": "Phú Yên",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "VSH",
     "pct": 100.0,
     "rel": "own",
     "via": null
    },
    {
     "t": "REE",
     "pct": 52.58,
     "rel": "indirect",
     "via": "CTCP Thủy điện Vĩnh Sơn – Sông Hinh (VSH)"
    }
   ],
   "lat": 12.9228,
   "lon": 109.0175,
   "approx": true,
   "agg": false,
   "src": [
    [
     "REE: vshpc.evn.com.vn",
     "https://vshpc.evn.com.vn/userfile/files/20260323---VSH---Annual-Report-2025-20260323162919406.pdf"
    ],
    [
     "VSH: vshpc.evn.com.vn",
     "https://vshpc.evn.com.vn/userfile/files/20260323---VSH---Annual-Report-2025-20260323162919406.pdf"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ thủy điện Sông Hinh (hồ chứa), chưa phải tọa độ tấm pin"
  },
  {
   "id": "dien-mat-troi-noi-ho-song-ba-ha-solar",
   "name": "Điện mặt trời nổi hồ Sông Ba Hạ",
   "kind": "solar",
   "company": "SBH",
   "mw": 220,
   "status": "plan",
   "prov": "Phú Yên",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "SBH",
     "pct": 100.0,
     "rel": "own",
     "via": null
    },
    {
     "t": "REE",
     "pct": 25.76,
     "rel": "indirect",
     "via": "CTCP Thủy điện Sông Ba Hạ (SBH)"
    }
   ],
   "lat": 13.0653,
   "lon": 108.9129,
   "approx": true,
   "agg": false,
   "src": [
    [
     "REE: finance.vietstock.vn",
     "https://finance.vietstock.vn/SBH/ho-so-doanh-nghiep.htm"
    ],
    [
     "SBH: finance.vietstock.vn",
     "https://finance.vietstock.vn/SBH/ho-so-doanh-nghiep.htm"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ thủy điện Sông Ba Hạ (hồ chứa), chưa phải tọa độ tấm pin"
  },
  {
   "id": "dien-gio-phu-cuong-1a-1b-giai-doan-1-wind",
   "name": "Điện gió Phú Cường 1A & 1B (giai đoạn 1)",
   "kind": "wind",
   "company": "REE",
   "mw": 200,
   "status": "con",
   "prov": "Sóc Trăng",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "REE",
     "pct": 100.0,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Phú Cường (qua REE Energy)"
    }
   ],
   "lat": 9.2501,
   "lon": 105.9156,
   "approx": true,
   "agg": false,
   "src": [
    [
     "REE: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/cong-ty-co-phan-co-dien-lanh-ree-lai-rong-9-thang-vuot-2-100-ty-dong-day-manh-giai-ngan-du-an-nang-luong.html"
    ],
    [
     "Tọa độ:",
     "https://gem.wiki/Phu_Cuong_Soc_Trang_Offshore_wind_farm"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy",
   "reeSeg": "wind"
  },
  {
   "id": "dien-gio-ngoai-khoi-nam-bo-3-wind",
   "name": "Điện gió ngoài khơi Nam Bộ 3",
   "kind": "wind",
   "company": "REE",
   "mw": 500,
   "status": "plan",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "REE",
     "pct": null,
     "rel": "own",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": false,
   "src": [
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "danh-muc-dien-mat-troi-ap-mai-ree-se-nhieu-du-an-solar",
   "name": "Danh mục điện mặt trời áp mái REE SE (nhiều dự án)",
   "kind": "solar",
   "company": "REE",
   "mw": 118.7,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "REE",
     "pct": 100.0,
     "rel": "subsidiary",
     "via": "Công ty TNHH REE SE Holdings"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "REE: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2026/3/17/20260316___ree___bao_cao_thuong_nien_nam_2025.pdf"
    ]
   ],
   "note": null,
   "reeSeg": "solar"
  },
  {
   "id": "dien-mat-troi-noi-da-mi-solar",
   "name": "Điện mặt trời nổi Đa Mi",
   "kind": "solar",
   "company": "DNH",
   "mw": 47.5,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2019",
   "ppa": null,
   "owners": [
    {
     "t": "DNH",
     "pct": 100.0,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 11.2194,
   "lon": 107.8335,
   "approx": true,
   "agg": false,
   "src": [
    [
     "DNH: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/3_dnh_2025_4_21_c54ec6a_en_annualreport_2024.pdf"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ thủy điện Đa Mi (hồ chứa), chưa phải tọa độ tấm pin"
  },
  {
   "id": "dien-mat-troi-noi-ho-thuy-dien-trung-thu-solar",
   "name": "Điện mặt trời nổi hồ thủy điện Trung Thu",
   "kind": "solar",
   "company": "PC1",
   "mw": 72,
   "status": "con",
   "prov": "Điện Biên",
   "cod": "2027",
   "ppa": null,
   "owners": [
    {
     "t": "PC1",
     "pct": 60.0,
     "rel": "subsidiary",
     "via": "CTCP Điện mặt trời Điện Biên"
    }
   ],
   "lat": 21.9372,
   "lon": 103.2545,
   "approx": true,
   "agg": false,
   "src": [
    [
     "PC1: vietnamenergy.vn",
     "https://vietnamenergy.vn/construction-begins-on-solar-power-project-on-trung-thu-hydropower-reservoir-36592.html"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ thủy điện Trung Thu (hồ chứa), chưa phải tọa độ tấm pin"
  },
  {
   "id": "dien-mat-troi-phong-dien-ttc-phong-dien-solar",
   "name": "Điện mặt trời Phong Điền (TTC Phong Điền)",
   "kind": "solar",
   "company": "GEG",
   "mw": 35,
   "status": "op",
   "prov": "Thừa Thiên Huế",
   "cod": "2018",
   "ppa": "FIT1 9,35 UScent/kWh",
   "owners": [
    {
     "t": "GEG",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 16.5935,
   "lon": 107.4668,
   "approx": true,
   "agg": false,
   "src": [
    [
     "GEG: tapchicongthuong.vn",
     "https://tapchicongthuong.vn/khanh-thanh-nha-may-dien-mat-troi-cong-suat-35-mw-dau-tien-tai-viet-nam-55858.htm"
    ]
   ],
   "note": null,
   "approxWhy": "Tọa độ ước lượng theo master điện mặt trời (data/solar/master.json, coord_estimated=true)",
   "pot": {
    "level": "B",
    "mwp": 48,
    "mwac": 35,
    "coordEst": true,
    "asof": "2026-12-04",
    "ghi": 339.7,
    "ghiAnom": 13.5,
    "yield": 259.5,
    "index": 111.9,
    "cf": 16.5,
    "id": "solar-geg-phong-dien"
   }
  },
  {
   "id": "dien-mat-troi-ttc-duc-hue-1-solar",
   "name": "Điện mặt trời TTC Đức Huệ 1",
   "kind": "solar",
   "company": "GEG",
   "mw": 49,
   "status": "op",
   "prov": "Long An",
   "cod": "2019",
   "ppa": "FIT1 9,35 UScent/kWh",
   "owners": [
    {
     "t": "GEG",
     "pct": 99.92,
     "rel": "subsidiary",
     "via": "CTCP Điện TTC Đức Huệ - Long An"
    }
   ],
   "lat": 10.9147,
   "lon": 106.2701,
   "approx": false,
   "agg": false,
   "src": [
    [
     "GEG: kbsec.com.vn",
     "https://kbsec.com.vn/pic/Service/KBSV_Baocaocapnhat_GEG_20250918.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.gem.wiki/%C4%90%E1%BB%A9c_Hu%E1%BB%87_TTC_solar_farm"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 49,
    "mwac": null,
    "coordEst": true,
    "asof": "2026-12-04",
    "ghi": 440.1,
    "ghiAnom": 9.4,
    "yield": 325.8,
    "index": 109.1,
    "cf": null,
    "id": "solar-geg-duc-hue-1"
   }
  },
  {
   "id": "dien-mat-troi-ttc-duc-hue-2-solar",
   "name": "Điện mặt trời TTC Đức Huệ 2",
   "kind": "solar",
   "company": "GEG",
   "mw": 49,
   "status": "op",
   "prov": "Long An",
   "cod": "2026",
   "ppa": "DPPA (Samsung Thái Nguyên), từ 01/06/2026",
   "owners": [
    {
     "t": "GEG",
     "pct": 99.92,
     "rel": "subsidiary",
     "via": "CTCP Điện TTC Đức Huệ - Long An"
    }
   ],
   "lat": 10.9462,
   "lon": 106.2454,
   "approx": false,
   "agg": false,
   "src": [
    [
     "GEG: baodautu.vn",
     "https://baodautu.vn/samsung-thai-nguyen-va-dien-mat-troi-duc-hue-2-van-hanh-dppa-dau-tien-tu-ngay-01062026-d608933.html"
    ],
    [
     "Tọa độ:",
     "https://www.wikidata.org/wiki/Q65172398"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-ttc-ham-phu-2-solar",
   "name": "Điện mặt trời TTC Hàm Phú 2",
   "kind": "solar",
   "company": "GHC",
   "mw": 49,
   "status": "op",
   "prov": "Bình Thuận",
   "cod": "2019",
   "ppa": "FIT1 9,35 UScent/kWh",
   "owners": [
    {
     "t": "GHC",
     "pct": 100,
     "rel": "own",
     "via": null
    },
    {
     "t": "GEG",
     "pct": 62.53,
     "rel": "subsidiary",
     "via": "CTCP Thủy điện Gia Lai (GHC)"
    }
   ],
   "lat": 11.155,
   "lon": 108.0701,
   "approx": false,
   "agg": false,
   "src": [
    [
     "GEG: kbsec.com.vn",
     "https://kbsec.com.vn/pic/Service/KBSV_Baocaocapnhat_GEG_20250918.pdf"
    ],
    [
     "GHC: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/thuy-dien-gia-lai-ghc-co-phieu-tang-36-lan-chuan-bi-chuyen-niem-yet-sang-hose-88055.html"
    ],
    [
     "Tọa độ:",
     "https://www.gem.wiki/Ham_Phu_solar_farm"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 49,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 435.4,
    "ghiAnom": 10.7,
    "yield": 322.8,
    "index": 110.6,
    "cf": null,
    "id": "solar-geg-ham-phu-2"
   }
  },
  {
   "id": "dien-mat-troi-truc-son-solar",
   "name": "Điện mặt trời Trúc Sơn",
   "kind": "solar",
   "company": "GEG",
   "mw": 44.4,
   "status": "op",
   "prov": "Đắk Nông",
   "cod": "2019",
   "ppa": "FIT1 9,35 UScent/kWh",
   "owners": [
    {
     "t": "GEG",
     "pct": 99.96,
     "rel": "subsidiary",
     "via": "CTCP Nhà máy Điện Mặt trời Trúc Sơn"
    }
   ],
   "lat": 12.59,
   "lon": 107.9274,
   "approx": false,
   "agg": false,
   "src": [
    [
     "GEG: tapchicongthuong.vn",
     "https://tapchicongthuong.vn/gec-van-hanh-thuong-mai-nha-may-dien-mat-troi-truc-son-63602.htm"
    ],
    [
     "Tọa độ: OpenStreetMap",
     "https://www.openstreetmap.org/way/1273328704"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 44.4,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 434.7,
    "ghiAnom": 12.6,
    "yield": 327.2,
    "index": 112.3,
    "cf": null,
    "id": "solar-geg-truc-son"
   }
  },
  {
   "id": "dien-mat-troi-mai-nha-danh-muc-ap-mai-solar",
   "name": "Điện mặt trời mái nhà (danh mục áp mái)",
   "kind": "solar",
   "company": "GEG",
   "mw": 39,
   "status": "op",
   "prov": null,
   "cod": "2019",
   "ppa": "FIT2 8,38 UScent/kWh",
   "owners": [
    {
     "t": "GEG",
     "pct": null,
     "rel": "subsidiary",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "GEG: mbs.com.vn",
     "https://mbs.com.vn/files/uploads/2025/08/GEG_Update_20250731.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-v-p-l-ben-tre-2-giai-doan-2-wind",
   "name": "Điện gió V.P.L Bến Tre 2 (giai đoạn 2)",
   "kind": "wind",
   "company": "GEG",
   "mw": 30,
   "status": "con",
   "prov": "Bến Tre",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GEG",
     "pct": null,
     "rel": null,
     "via": null
    }
   ],
   "lat": 10.172,
   "lon": 106.7521,
   "approx": true,
   "agg": false,
   "src": [
    [
     "GEG: mbs.com.vn",
     "https://mbs.com.vn/files/uploads/2025/08/GEG_Update_20250731.pdf"
    ]
   ],
   "note": null,
   "approxWhy": "Lấy theo tọa độ giai đoạn 1 VPL Bến Tre (cùng dự án)"
  },
  {
   "id": "dien-gio-tan-thanh-wind",
   "name": "Điện gió Tân Thành",
   "kind": "wind",
   "company": "GEG",
   "mw": 100,
   "status": "plan",
   "prov": "Tiền Giang",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GEG",
     "pct": 99.17,
     "rel": "subsidiary",
     "via": "CTCP Năng lượng Tái tạo Tân Thành"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": false,
   "src": [
    [
     "GEG: kbsec.com.vn",
     "https://kbsec.com.vn/pic/Service/KBSV_Baocaocapnhat_GEG_20250918.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-infra-1-sp-infra-1-ninh-phuoc-solar",
   "name": "Điện mặt trời Infra 1 (SP Infra 1, Ninh Phước)",
   "kind": "solar",
   "company": "HDG",
   "mw": 50,
   "status": "op",
   "prov": "Ninh Thuận",
   "cod": "2020",
   "ppa": "FIT1 9,35 UScent/kWh (ưu đãi Ninh Thuận; đang bị xem xét)",
   "owners": [
    {
     "t": "HDG",
     "pct": 99.97,
     "rel": "subsidiary",
     "via": "Công ty TNHH Năng lượng Surya Prakash Việt Nam"
    }
   ],
   "lat": 11.584,
   "lon": 108.862,
   "approx": false,
   "agg": false,
   "src": [
    [
     "HDG: hado.com.vn",
     "https://hado.com.vn/Uploads/files/20260419%20-%20HDG%20-%20BAO%20CAO%20THUONG%20NIEN%202025(1).pdf"
    ],
    [
     "Tọa độ:",
     "https://www.gem.wiki/Sp_Infra_1_solar_farm"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 50,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 443.1,
    "ghiAnom": 12.6,
    "yield": 331.2,
    "index": 112.8,
    "cf": null,
    "id": "solar-hdg-ha-do-ninh-phuoc"
   }
  },
  {
   "id": "dien-gio-7a-wind",
   "name": "Điện gió 7A",
   "kind": "wind",
   "company": "HDG",
   "mw": 50,
   "status": "op",
   "prov": "Ninh Thuận",
   "cod": "2021",
   "ppa": "FIT 8,5 UScent/kWh",
   "owners": [
    {
     "t": "HDG",
     "pct": 99.97,
     "rel": "subsidiary",
     "via": "Công ty TNHH MTV Điện gió Hà Đô Thuận Nam"
    }
   ],
   "lat": 11.4079,
   "lon": 108.8648,
   "approx": false,
   "agg": false,
   "src": [
    [
     "HDG: hado.com.vn",
     "https://hado.com.vn/Uploads/files/20260419%20-%20HDG%20-%20BAO%20CAO%20THUONG%20NIEN%202025(1).pdf"
    ],
    [
     "Tọa độ: bản ghi \"Điện gió 7A Ninh Thuận\" (zenodo.org)",
     "https://zenodo.org/records/6517279"
    ]
   ],
   "note": "Tọa độ lấy từ bản ghi cùng dự án \"Điện gió 7A Ninh Thuận\" (50 MW, chủ sở hữu Ha Do Group)"
  },
  {
   "id": "dien-gio-phuoc-huu-wind",
   "name": "Điện gió Phước Hữu",
   "kind": "wind",
   "company": "HDG",
   "mw": 50,
   "status": "plan",
   "prov": "Ninh Thuận",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "HDG",
     "pct": 99.97,
     "rel": "subsidiary",
     "via": "Công ty TNHH MTV Điện gió Hà Đô Thuận Nam"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": false,
   "src": [
    [
     "HDG: thuviennhadat.vn",
     "https://thuviennhadat.vn/phap-luat/tong-muc-dau-tu-nha-may-dien-gio-phuoc-huu-tai-khanh-hoa-714219.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-binh-gia-wind",
   "name": "Điện gió Bình Gia",
   "kind": "wind",
   "company": "HDG",
   "mw": 80,
   "status": "plan",
   "prov": "Lạng Sơn",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "HDG",
     "pct": 100,
     "rel": "subsidiary",
     "via": "CTCP Điện gió Bình Gia"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": false,
   "src": [
    [
     "HDG: hado.com.vn",
     "https://hado.com.vn/Uploads/files/CVDi%20357_%20CBTT%20bat%20thuong_%20Ban%20hanh%20NQ%2033%20nhan%20chuyen%20nhuong%20Binh%20Gia.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-krong-pa-2-solar",
   "name": "Điện mặt trời Krông Pa 2",
   "kind": "solar",
   "company": "BCG",
   "mw": 49,
   "status": "con",
   "prov": "Gia Lai",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": 45.84,
     "rel": "indirect",
     "via": "BCG Energy (51%) + Tracodi (49%) → TNHH ĐT&PT Năng lượng Thành Nguyên"
    }
   ],
   "lat": 13.2273,
   "lon": 108.6603,
   "approx": true,
   "agg": false,
   "src": [
    [
     "BCG: cafefnew.mediacdn.vn",
     "https://cafefnew.mediacdn.vn/Images/Uploaded/DuLieuDownload/BCTC/TCD_000000016993066_VI_Baocaotaichinh_Hopnhat_Q32026_02112026142820.pdf"
    ],
    [
     "Tọa độ: vị trí cụm điện mặt trời Krông Pa (OpenStreetMap)",
     "https://www.openstreetmap.org/way/1272547752"
    ]
   ],
   "note": null,
   "approxWhy": "Dùng chung tọa độ cụm điện mặt trời Krông Pa (giai đoạn mở rộng)"
  },
  {
   "id": "danh-muc-dien-mat-troi-ap-mai-bcg-energy-solar",
   "name": "Danh mục điện mặt trời áp mái BCG Energy",
   "kind": "solar",
   "company": "BCG",
   "mw": 85.7,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": null,
     "rel": "indirect",
     "via": "BCG Energy (Skylar, Herb/Orchid/Violet Solar, Gia Huy, Skylight Power...)"
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "BCG: static2.vietstock.vn",
     "https://static2.vietstock.vn/vietstock/2025/4/21/2_bge_2025_4_21_eebd51f_vi_baocaothuongnien_2024.pdf"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-gio-dong-thanh-1-wind",
   "name": "Điện gió Đông Thành 1",
   "kind": "wind",
   "company": "BCG",
   "mw": 80,
   "status": "plan",
   "prov": "Trà Vinh",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": 47.66,
     "rel": "indirect",
     "via": "BCG Energy → TNHH Điện gió Đông Thành 1"
    }
   ],
   "lat": 9.5569,
   "lon": 106.4378,
   "approx": true,
   "agg": false,
   "src": [
    [
     "BCG: cafefnew.mediacdn.vn",
     "https://cafefnew.mediacdn.vn/Images/Uploaded/DuLieuDownload/BCTC/BGE_000000017006584_CBTTBGE__BCHN__Consolidated_Q3_2026_VN_signed_signed_02112026145436.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.wikidata.org/wiki/Q10840746"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy"
  },
  {
   "id": "dien-gio-dong-thanh-2-wind",
   "name": "Điện gió Đông Thành 2",
   "kind": "wind",
   "company": "BCG",
   "mw": 120,
   "status": "plan",
   "prov": "Trà Vinh",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": 47.68,
     "rel": "indirect",
     "via": "BCG Energy → TNHH Điện gió Đông Thành 2"
    }
   ],
   "lat": 9.5569,
   "lon": 106.4378,
   "approx": true,
   "agg": false,
   "src": [
    [
     "BCG: cafefnew.mediacdn.vn",
     "https://cafefnew.mediacdn.vn/Images/Uploaded/DuLieuDownload/BCTC/BGE_000000017006584_CBTTBGE__BCHN__Consolidated_Q3_2026_VN_signed_signed_02112026145436.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.wikidata.org/wiki/Q10840746"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy"
  },
  {
   "id": "dien-gio-bcg-soc-trang-wind",
   "name": "Điện gió BCG Sóc Trăng",
   "kind": "wind",
   "company": "BCG",
   "mw": 50,
   "status": "plan",
   "prov": "Sóc Trăng",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "BCG",
     "pct": 42.94,
     "rel": "indirect",
     "via": "BCG Energy → CTCP BCG Wind Sóc Trăng"
    }
   ],
   "lat": 9.3426,
   "lon": 105.9219,
   "approx": true,
   "agg": false,
   "src": [
    [
     "BCG: gem.wiki",
     "https://gem.wiki/BCG_Soc_Trang_wind_farm"
    ],
    [
     "Tọa độ:",
     "https://gem.wiki/BCG_Soc_Trang_wind_farm"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy"
  },
  {
   "id": "dien-mat-troi-ap-mai-hau-giang-3-solar",
   "name": "Điện mặt trời áp mái Hậu Giang 3",
   "kind": "solar",
   "company": "GHC",
   "mw": 1,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GHC",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "GHC: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/thuy-dien-gia-lai-ghc-co-phieu-tang-36-lan-chuan-bi-chuyen-niem-yet-sang-hose-88055.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-ap-mai-dai-an-3-solar",
   "name": "Điện mặt trời áp mái Đại Ân 3",
   "kind": "solar",
   "company": "GHC",
   "mw": 1,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GHC",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "GHC: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/thuy-dien-gia-lai-ghc-co-phieu-tang-36-lan-chuan-bi-chuyen-niem-yet-sang-hose-88055.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-ap-mai-bau-can-2-solar",
   "name": "Điện mặt trời áp mái Bàu Cạn 2",
   "kind": "solar",
   "company": "GHC",
   "mw": 0.6,
   "status": "op",
   "prov": null,
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GHC",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": null,
   "lon": null,
   "approx": false,
   "agg": true,
   "src": [
    [
     "GHC: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/thuy-dien-gia-lai-ghc-co-phieu-tang-36-lan-chuan-bi-chuyen-niem-yet-sang-hose-88055.html"
    ]
   ],
   "note": null
  },
  {
   "id": "dien-mat-troi-ho-bau-ngu-solar",
   "name": "Điện mặt trời Hồ Bầu Ngứ",
   "kind": "solar",
   "company": "TTA",
   "mw": 61.776,
   "status": "op",
   "prov": "Ninh Thuận",
   "cod": "2019",
   "ppa": null,
   "owners": [
    {
     "t": "TTA",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 11.4699,
   "lon": 108.963,
   "approx": false,
   "agg": false,
   "src": [
    [
     "TTA: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TTA_Baocaothuongnien_2025.pdf"
    ],
    [
     "Tọa độ: OpenStreetMap",
     "https://www.openstreetmap.org/relation/18089020"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 61.776,
    "mwac": 50,
    "coordEst": true,
    "asof": "2026-12-04",
    "ghi": 442.5,
    "ghiAnom": 12.5,
    "yield": 330.7,
    "index": 112.7,
    "cf": 18.9,
    "id": "solar-tta-ho-bau-ngu"
   }
  },
  {
   "id": "dien-mat-troi-ho-nui-mot-1-solar",
   "name": "Điện mặt trời Hồ Núi Một 1",
   "kind": "solar",
   "company": "TTA",
   "mw": 50,
   "status": "op",
   "prov": "Ninh Thuận",
   "cod": "2020",
   "ppa": null,
   "owners": [
    {
     "t": "TTA",
     "pct": 100,
     "rel": "own",
     "via": null
    }
   ],
   "lat": 11.4214,
   "lon": 108.9597,
   "approx": false,
   "agg": false,
   "src": [
    [
     "TTA: static2.vietstock.vn",
     "https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/TTA_Baocaothuongnien_2025.pdf"
    ],
    [
     "Tọa độ:",
     "https://www.openstreetmap.org/way/1318145126"
    ]
   ],
   "note": null,
   "pot": {
    "level": "B",
    "mwp": 50,
    "mwac": null,
    "coordEst": false,
    "asof": "2026-12-04",
    "ghi": 441.9,
    "ghiAnom": 12.3,
    "yield": 330.3,
    "index": 112.5,
    "cf": null,
    "id": "solar-tta-ho-nui-mot-1"
   }
  },
  {
   "id": "dien-gio-gan-bo-vinh-hai-wind",
   "name": "Điện gió gần bờ Vĩnh Hải",
   "kind": "wind",
   "company": "GEX",
   "mw": 129,
   "status": "plan",
   "prov": "Sóc Trăng",
   "cod": null,
   "ppa": null,
   "owners": [
    {
     "t": "GEX",
     "pct": 70.21,
     "rel": "subsidiary",
     "via": "CTCP Hạ tầng GELEX (GEL)"
    }
   ],
   "lat": 9.3727,
   "lon": 106.1327,
   "approx": true,
   "agg": false,
   "src": [
    [
     "GEX: doanhnhan.baophapluat.vn",
     "https://doanhnhan.baophapluat.vn/can-tho-chap-thuan-dau-tu-nha-may-dien-gio-vinh-hai-gan-6-000-ty-dong.html"
    ],
    [
     "Tọa độ:",
     "https://www.openstreetmap.org/relation/15587702"
    ]
   ],
   "note": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy.",
   "approxWhy": "Tọa độ cấp xã (tâm xã theo nguồn), không phải vị trí nhà máy"
  }
 ]
};
