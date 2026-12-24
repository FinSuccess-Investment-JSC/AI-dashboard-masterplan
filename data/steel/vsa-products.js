/* Tiêu thụ và xuất khẩu thép toàn ngành Việt Nam theo sản phẩm, theo quý, đơn vị tấn.
   Nguồn: bảng "TOÀN NGÀNH" do người dùng cung cấp ngày 07/12/2026 (ảnh chụp bảng tính, không ghi nguồn gốc);
   dòng HRC trùng số VSA/VietnamBiz ở data/steel/hrc-sales.js phần lớn các quý (các quý lệch được ghi ở note).
   Ô trống trong bảng gốc = null: không điền 0, không nội suy. Tổng tiêu thụ ở Q3/2026 của bảng gốc không gồm CRC (ô CRC trống).
   unverified: quý chưa xác nhận → vẽ là khoảng trống. derived: quý tính lại từ số VSA (ghi cách tính).
   Cập nhật: thêm quý mới vào các mảng cùng thứ tự với quarters. */
window.STEEL_VSA_PRODUCTS = {
  updated: '2026-12-07',
  unit: 'tấn',
  quarters: ['2023-Q1','2023-Q2','2023-Q3','2023-Q4','2024-Q1','2024-Q2','2024-Q3','2024-Q4','2025-Q1','2025-Q2','2025-Q3','2025-Q4','2026-Q1','2026-Q2','2026-Q3'],
  products: [
    {key: 'rebar', name: 'Thép xây dựng', color: '#2938A8'},
    {key: 'hrc', name: 'HRC', color: '#59C5C8'},
    {key: 'crc', name: 'CRC', color: '#861C52'},
    {key: 'coat', name: 'Tôn mạ', color: '#c29100'},
    {key: 'pipe', name: 'Ống thép', color: '#27af95'}
  ],
  consumption: {
    rebar: [2627073,2166245,2947931,3164571,2563438,3258754,2883801,3207016,3074762,3562185,3092802,3567918,3970125,3672232,3991279],
    hrc:   [1483861,1903912,1561831,1858733,1749056,1563619,1803351,1482811,1909638,2065295,2015126,2464487,2360616,2977758,3113052],
    crc:   [441654,545769,404444,554060,573853,655749,724117,665981,694541,630977,544404,542873,574617,729299,null],
    coat:  [922580,1165485,979254,1204021,1267417,1457924,1409981,1299879,1196168,1295500,1156542,1093039,1064804,1195425,1348149],
    pipe:  [593038,null,628535,669356,530247,655048,657640,712334,626157,701020,699263,693228,691412,718619,707389]
  },
  // Tổng theo bảng gốc (kiểm tra chéo với tổng các sản phẩm có số)
  consumptionTotal: [6068206,null,6521995,7450741,6684011,7591094,7478890,7368021,7501266,8254977,7508137,8361545,8661574,9293333,9159869],
  exports: {
    rebar: [422513,412868,414190,488084,504632,509872,481043,425537,452151,397704,328167,355760,335502,381851,393045],
    hrc:   [621304,1134539,732793,916997,747270,434379,693110,309785,198318,239907,217589,231135,416013,342781,602147],
    crc:   [91809,147919,88680,120313,119078,119575,135091,159511,204660,154165,141246,139545,170487,175519,null],
    coat:  [439781,731580,465864,584542,806776,823773,785422,600761,471853,505650,314834,280532,282800,410886,589630],
    pipe:  [83865,null,75146,69694,75011,76164,83759,85250,87493,99419,101096,76348,93500,106248,108828]
  },
  // Q2/2023 (sửa 24/12/2026): bảng gốc chép nhầm số Q4/2023 sang Q2/2023. Q4/2023 trong bảng là số đúng: tháng 10+11+12/2023
  // của VSA cộng lại khớp từng tấn (thép xây dựng 870.541+1.120.612+1.173.418; HRC 652.387+609.839+596.507; xuất khẩu thép xây dựng
  // 168.227+145.328+174.529). Q2/2023 = cả năm 2023 (VSA, báo cáo thị trường thép năm 2023, Bảng 5) − Q1 − Q3 − Q4; khớp cách
  // thứ hai = lũy kế 11T/2023 (Bảng 3, báo cáo tháng 11/2023) − Q1 − Q3 − T10 − T11 (tôn mạ lệch 2–3 tấn). CRC cả năm lấy
  // 1.945.927 = tổng 26.353.164 − 4 nhóm còn lại (ô CRC trong bảng VSA in nhầm 19.451.927).
  // Ống thép: hai cách lệch ~33 nghìn tấn (tiêu thụ 530.811 vs 563.499; xuất khẩu 45.711 vs 75.902) do VSA chỉnh số cả năm → để trống.
  derived: {'2023-Q2': 'Q2/2023 tính lại = cả năm 2023 (VSA) − Q1 − Q3 − Q4; bảng gốc chép nhầm số Q4/2023 vào Q2/2023. Ống thép để trống vì hai cách tính lệch nhau.'},
  unverified: {}
};
