/* Bán lẻ › Bức tranh ngành › 04 Hàng tiêu dùng nhanh › chuỗi giá trị ngành FMCG (03/12/2026).
   Dữ liệu sơ đồ tách khỏi phần vẽ (Ban-le/app/retail-fmcg-chain.js). Chỉ tên doanh nghiệp/thương hiệu tham chiếu, không số liệu.
   company: {t: chữ hiện trên chip, n: tên đầy đủ, l: 1 = mã niêm yết/đăng ký giao dịch tại Việt Nam (t là mã cổ phiếu)}.
   Edge sinh theo cột: mọi upstream → khối sản xuất; khối sản xuất → mọi kênh; kênh → thị trường theo channels[].to. */
window.RETAIL_FMCG_CHAIN = {
  columns: [['up', 'Nguyên liệu'], ['prod', 'Sản xuất & thương hiệu'], ['ch', 'Phân phối'], ['mk', 'Tiêu thụ']],
  upstream: [
    {k: 'agri', t: 'Nông sản', d: 'gạo · ngô · đường · cà phê · trà · trái cây'},
    {k: 'food', t: 'Nguyên liệu thực phẩm', d: 'sữa · thịt · dầu thực vật · tinh bột · phụ gia'},
    {k: 'chem', t: 'Nguyên liệu hóa chất', d: 'chất hoạt động bề mặt · hương liệu · chất bảo quản'},
    {k: 'pack', t: 'Bao bì', d: 'nhựa · giấy, carton · nhôm · thủy tinh'},
  ],
  products: [
    {k: 'pfood', t: 'Thực phẩm đóng gói', d: 'mì ăn liền · gia vị, nước chấm · bánh kẹo · thực phẩm chế biến', co: [
      {t: 'MCH', n: 'CTCP Hàng tiêu dùng Masan (Masan Consumer), công ty con của Masan Group (MSN)', l: 1},
      {t: 'KDC', n: 'CTCP Tập đoàn KIDO', l: 1},
      {t: 'CMF', n: 'CTCP Thực phẩm Cholimex', l: 1},
      {t: 'Acecook', n: 'Công ty CP Acecook Việt Nam (vốn Nhật Bản)'},
      {t: 'Mondelez Kinh Đô', n: 'Mondelez Kinh Đô Việt Nam (Mondelez International)'}]},
    {k: 'bev', t: 'Đồ uống', d: 'bia · nước giải khát · nước đóng chai · trà · cà phê', co: [
      {t: 'SAB', n: 'Tổng CTCP Bia – Rượu – Nước giải khát Sài Gòn (Sabeco)', l: 1},
      {t: 'BHN', n: 'Tổng CTCP Bia – Rượu – Nước giải khát Hà Nội (Habeco)', l: 1},
      {t: 'VCF', n: 'CTCP Vinacafé Biên Hòa', l: 1},
      {t: 'MCH', n: 'Masan Consumer: nước tăng lực, nước khoáng, cà phê', l: 1},
      {t: 'Heineken', n: 'Heineken Việt Nam'}, {t: 'Coca-Cola', n: 'Coca-Cola Beverages Việt Nam'},
      {t: 'Suntory PepsiCo', n: 'Suntory PepsiCo Việt Nam'}, {t: 'Tân Hiệp Phát', n: 'Tập đoàn Tân Hiệp Phát (tư nhân)'}]},
    {k: 'dairy', t: 'Sữa & dinh dưỡng', d: 'sữa nước · sữa bột · sữa chua · sản phẩm dinh dưỡng', co: [
      {t: 'VNM', n: 'CTCP Sữa Việt Nam (Vinamilk)', l: 1},
      {t: 'IDP', n: 'CTCP Sữa Quốc tế (International Dairy Products)', l: 1},
      {t: 'TH true MILK', n: 'Công ty CP Sữa TH (Tập đoàn TH, tư nhân)'}, {t: 'Nutifood', n: 'Công ty CP Thực phẩm Dinh dưỡng Nutifood (tư nhân)'},
      {t: 'FrieslandCampina', n: 'FrieslandCampina Việt Nam (Hà Lan): Dutch Lady, Friso'}]},
    {k: 'pc', t: 'Chăm sóc cá nhân', d: 'dầu gội · sữa tắm · kem đánh răng · mỹ phẩm phổ thông', co: [
      {t: 'Unilever', n: 'Unilever Việt Nam'}, {t: 'P&G', n: 'Procter & Gamble Việt Nam'},
      {t: "L'Oréal", n: "L'Oréal Việt Nam"}, {t: 'Marico', n: 'Marico Việt Nam (thương hiệu X-Men)'}]},
    {k: 'hc', t: 'Chăm sóc gia đình', d: 'bột giặt · nước giặt · nước rửa chén · vệ sinh nhà cửa', co: [
      {t: 'LIX', n: 'CTCP Bột giặt LIX', l: 1}, {t: 'NET', n: 'CTCP Bột giặt NET', l: 1},
      {t: 'Unilever', n: 'Unilever Việt Nam'}, {t: 'P&G', n: 'Procter & Gamble Việt Nam'}]},
  ],
  models: ['Sở hữu thương hiệu & tự sản xuất', 'Sở hữu thương hiệu & thuê ngoài OEM/ODM'],
  channels: [
    {k: 'gt', t: 'Kênh truyền thống (GT)', d: 'nhà phân phối · bán buôn, đại lý · tạp hóa, chợ', to: ['ind', 'hh']},
    {k: 'mt', t: 'Kênh hiện đại (MT)', d: 'siêu thị · minimart · cửa hàng tiện lợi', co: ['WinCommerce', 'Bách Hóa Xanh', 'Co.opmart', 'GO!', 'AEON', 'Circle K'], to: ['ind', 'hh']},
    {k: 'ec', t: 'Thương mại điện tử & bán trực tiếp', d: 'sàn TMĐT · mạng xã hội · website thương hiệu', co: ['Shopee', 'Lazada', 'TikTok Shop'], to: ['ind', 'hh']},
    {k: 'hr', t: 'Nhà hàng, khách sạn & tổ chức', d: 'khách sạn · nhà hàng, quán ăn · khách hàng tổ chức', to: ['org']},
  ],
  markets: [
    {k: 'ind', t: 'Người tiêu dùng cá nhân'},
    {k: 'hh', t: 'Hộ gia đình'},
    {k: 'org', t: 'Tổ chức & dịch vụ ăn uống'},
  ],
  support: ['R&D, phát triển sản phẩm', 'Logistics & kho bãi', 'Marketing & thương hiệu', 'Trade marketing', 'Kiểm định chất lượng', 'Công nghệ & dữ liệu'],
  feedback: 'Dữ liệu bán hàng · Nhu cầu tiêu dùng · Phản hồi thị trường',
  source: 'Nguồn: FinSuccess tổng hợp từ công bố doanh nghiệp. Sơ đồ cấp ngành; doanh nghiệp là tham chiếu, không đầy đủ toàn thị trường.',
};
