/* Dữ liệu bản đồ nhà máy nhóm nhiệt điện khí/LNG/than (Điện › Bức tranh ngành › 06 Sản lượng doanh nghiệp), lập 07/12/2026.
   Doanh nghiệp: POW (PV Power), PGV (EVNGENCO3), đúng 2 doanh nghiệp của nhóm Nhiệt điện trong data/power-corp-output.json.
   Tọa độ, công suất, COD, tỷ lệ sở hữu: data/power-plants.json (OpenStreetMap, Global Energy Monitor, báo cáo thường niên/BCTC POW và PGV).
   Tổ máy ghi "—" khi chưa có nguồn trong repo. approx:true = tọa độ gần đúng (cấp cụm/xã), không phải vị trí tổ máy.
   outs: các cột sản lượng của power-corp-output.json cộng vào nhà máy này (app cộng 12 tháng gần nhất khi dựng popup).
   Không vẽ lớp đường ống khí / kho LNG vì chưa có tọa độ công khai đáng tin trong repo. */
window.CORP_MAP_DATA = window.CORP_MAP_DATA || {};
window.CORP_MAP_DATA.thermal = {
  companies: [
    {code: 'POW', name: 'PV Power (POW)', color: '#2938A8'},
    {code: 'PGV', name: 'EVNGENCO3 (PGV)', color: '#861C52'}
  ],
  plants: [
    {id: 'camau', name: 'Cà Mau 1&2', company: 'POW', lat: 9.2401, lon: 105.0611, mw: 1500, status: 'op', type: 'Khí nội địa', prov: 'Cà Mau', cod: '2008',
      units: 'Cà Mau 1 và 2 (chu trình hỗn hợp)', stake: '100% (PV Power)', fuel: 'Khí PM3-CAA và Cái Nước',
      outs: [['POW', 'camau', 'Cà Mau 1&2']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM', 'https://www.openstreetmap.org/relation/11322122'], ['POW: BCTN 2025', 'https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/POW_Baocaothuongnien_2025.pdf']]},
    {id: 'nhontrach', name: 'Cụm Nhơn Trạch (NT1, NT2, NT3, NT4)', company: 'POW', lat: 10.6422, lon: 106.8378, mw: 2824, status: 'op', type: 'Khí + LNG', prov: 'Đồng Nai', cod: '2009–2025',
      units: 'NT1 450 (2009) · NT2 750 (2011) · NT3 812 và NT4 812 (2025) MW',
      stake: 'NT1, NT3, NT4: 100% · NT2: 59,37% (qua NT2)',
      fuel: 'NT1, NT2: khí Nam Côn Sơn/Cửu Long · NT3, NT4: LNG kho Thị Vải',
      outs: [['POW', 'nt1', 'Nhơn Trạch 1'], ['POW', 'nt2', 'Nhơn Trạch 2'], ['POW', 'nt34', 'Nhơn Trạch 3&4']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM (NT1)', 'https://www.openstreetmap.org/way/400202736'], ['Tọa độ: OSM (NT3)', 'https://www.openstreetmap.org/node/13574238475'], ['NT3&4: VnEconomy', 'https://en.vneconomy.vn/vietnams-first-lng-power-complex-starts-commercial-operation.htm'], ['POW: BCTN 2025', 'https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/POW_Baocaothuongnien_2025.pdf']]},
    {id: 'vungang1', name: 'Vũng Áng 1', company: 'POW', lat: 18.0965, lon: 106.3813, mw: 1200, status: 'op', type: 'Than', prov: 'Hà Tĩnh', cod: '2014',
      units: '—', stake: '100% (PV Power)', fuel: 'Than (nguồn: N/A)',
      outs: [['POW', 'va1', 'Vũng Áng 1']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM', 'https://www.openstreetmap.org/way/983545570'], ['POW: BCTN 2025', 'https://static2.vietstock.vn/data/HOSE/2025/BCTN/VN/POW_Baocaothuongnien_2025.pdf']]},
    {id: 'quynhlap', name: 'LNG Quỳnh Lập (đang xây)', company: 'POW', lat: 19.2756, lon: 105.7802, mw: 1500, status: 'con', type: 'LNG', prov: 'Nghệ An', cod: '2028 (dự kiến)', approx: true,
      units: '—', stake: 'Liên danh POW – SK Innovation – NASU (tỷ lệ: N/A)', fuel: 'LNG nhập',
      outs: [],
      src: [['PV Power', 'https://pvpower.vn/en/post/new-energy-landmark-emerges-as-quynh-lap-lng-project-breaks-ground-6925.htm'], ['Tọa độ: GEM', 'https://www.gem.wiki/Quynh_Lap_power_station']]},
    {id: 'lngqn', name: 'LNG Quảng Ninh (quy hoạch)', company: 'POW', lat: 21.0045, lon: 107.3551, mw: 1500, status: 'plan', type: 'LNG', prov: 'Quảng Ninh', cod: '2028–2029 (dự kiến)', approx: true,
      units: '—', stake: '30% (liên kết; cùng Colavi, Tokyo Gas, Marubeni)', fuel: 'LNG nhập',
      outs: [],
      src: [['Tiền Phong', 'https://tienphong.vn/du-an-dien-khi-hon-2-ty-usd-o-quang-ninh-nam-cho-khoi-cong-post1889053.tpo'], ['Tọa độ: GEM', 'https://www.gem.wiki/Quang_Ninh_Combined_Cycle_power_station']]},
    {id: 'vungang3', name: 'LNG Vũng Áng III (quy hoạch)', company: 'POW', lat: 18.0071, lon: 106.4383, mw: 1500, status: 'plan', type: 'LNG', prov: 'Hà Tĩnh', cod: '2031–2032 (dự kiến)', approx: true,
      units: '—', stake: 'Liên danh POW – Lilama – B.Grimm (tỷ lệ: N/A)', fuel: 'LNG nhập',
      outs: [],
      src: [['Báo Đầu tư', 'https://baodautu.vn/pvpower---lilama---bgrimm-dau-tu-dien-lng-vung-ang-iii-hon-2-ty-usd-d617138.html']]},

    {id: 'phumy', name: 'Cụm Phú Mỹ (PM1, PM2.1, PM2.1 MR, PM4)', company: 'PGV', lat: 10.6026, lon: 107.0369, mw: 2503, status: 'op', type: 'Khí + LNG', prov: 'Bà Rịa – Vũng Tàu', cod: '1997–2004',
      units: 'PM1 1.090 · PM2.1 477 · PM2.1 MR 468 · PM4 468 MW', stake: '100% (EVNGENCO3)',
      fuel: 'Khí Nam Côn Sơn/Cửu Long, trộn LNG (kho Thị Vải)',
      outs: [['PGV', 'phumy', 'Phú Mỹ']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM (PM1)', 'https://www.openstreetmap.org/node/12222792815'], ['PGV: BCTN 2022', 'https://static2.vietstock.vn/vietstock/2023/4/10/20230410_20230409___pgv___bao_cao_thuong_nien_nam_2022.pdf']]},
    {id: 'baria', name: 'Bà Rịa', company: 'PGV', lat: 10.4886, lon: 107.1666, mw: 390, status: 'op', type: 'Khí nội địa', prov: 'Bà Rịa – Vũng Tàu', cod: '1992',
      units: '—', stake: '79,56% (qua BTP)', fuel: 'Khí Cửu Long / Nam Côn Sơn',
      outs: [['PGV', 'baria', 'Bà Rịa']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM', 'https://www.openstreetmap.org/way/253422818'], ['PGV: BCTC 2025', 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/PGV_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf']]},
    {id: 'mongduong', name: 'Mông Dương 1', company: 'PGV', lat: 21.074, lon: 107.3459, mw: 1080, status: 'op', type: 'Than', prov: 'Quảng Ninh', cod: '2015',
      units: '—', stake: '100% (EVNGENCO3)', fuel: 'Than nội (TKV)',
      outs: [['PGV', 'mongduong', 'Mông Dương']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM', 'https://www.openstreetmap.org/way/1320784085'], ['PGV: BCTN 2022', 'https://static2.vietstock.vn/vietstock/2023/4/10/20230410_20230409___pgv___bao_cao_thuong_nien_nam_2022.pdf']]},
    {id: 'vt2', name: 'Vĩnh Tân 2', company: 'PGV', lat: 11.3143, lon: 108.8037, mw: 1244, status: 'op', type: 'Than', prov: 'Bình Thuận', cod: '2014',
      units: '—', stake: '100% (EVNGENCO3)', fuel: 'Than (nguồn: N/A)',
      outs: [['PGV', 'vt2', 'Vĩnh Tân 2']],
      src: [['Wikipedia', 'https://en.wikipedia.org/wiki/List_of_power_stations_in_Vietnam'], ['Tọa độ: OSM', 'https://www.openstreetmap.org/way/1317922271'], ['PGV: BCTN 2022', 'https://static2.vietstock.vn/vietstock/2023/4/10/20230410_20230409___pgv___bao_cao_thuong_nien_nam_2022.pdf']]},
    {id: 'ninhbinh', name: 'Ninh Bình', company: 'PGV', lat: 20.2549, lon: 105.9869, mw: 100, status: 'op', type: 'Than', prov: 'Ninh Bình', cod: '1976',
      units: '—', stake: '54,76% (qua NBP)', fuel: 'Than nội (TKV)',
      outs: [['PGV', 'ninhbinh', 'Ninh Bình']],
      src: [['Tọa độ: OSM', 'https://www.openstreetmap.org/way/841606874'], ['NBP: genco3.com', 'https://www.genco3.com/gioi-thieu.html'], ['PGV: BCTC 2025', 'https://static2.vietstock.vn/data/HOSE/2025/BCTC/VN/NAM/PGV_Baocaotaichinh_2025_Kiemtoan_Hopnhat.pdf']]},
    {id: 'linhhoatnb', name: 'Điện linh hoạt Ninh Bình (quy hoạch)', company: 'PGV', lat: null, lon: null, mw: 300, status: 'plan', type: 'LNG', prov: 'Ninh Bình', cod: 'N/A',
      units: '—', stake: 'Liên danh PGV – Thuận Hải (tỷ lệ: N/A)', fuel: 'LNG',
      note: 'Chưa có tọa độ công bố nên không vẽ trên bản đồ.',
      outs: [],
      src: [['Báo Đấu thầu', 'https://baodauthau.vn/lien-danh-evngenco3-thuan-hai-dang-ky-thuc-hien-du-an-nha-may-dien-linh-hoat-ninh-binh-post200163.html']]}
  ]
};
