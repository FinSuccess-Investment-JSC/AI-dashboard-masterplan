/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'World Bank; Sàn Trịnh Châu; NSO; BCTC hợp nhất quý', items: [
  {t: 'Giá urê', nums: [{lab: 'Urê thế giới'}, {lab: 'Urê Trịnh Châu'}],
   imp: 'Doanh thu nhà sản xuất urê (DPM, DCM) đi theo giá urê; giá xuất khẩu theo giá thế giới, giá trong nước chịu tác động của cả giá thế giới và nguồn cung Trung Quốc.',
   next: 'giá urê World Bank tháng tới; giá urê Trịnh Châu hằng tuần', link: '?sub=urea#mt2', lab: 'Bức tranh ngành › Phân đạm (urê)'},
  {t: 'Giá khí và giá dầu đầu vào', nums: [{lab: 'Dầu Brent'}, {lab: 'Khí châu Âu (TTF)'}],
   imp: 'Khí là nguyên liệu chính để sản xuất urê; giá khí của nhà máy trong nước tính theo công thức gắn với giá dầu, nên dầu tăng làm giá vốn urê tăng.',
   next: 'giá Brent; giá khí bình quân trong BCTC quý tới', link: '?sub=gas#mt2', lab: 'Bức tranh ngành › Nguồn khí'},
  {t: 'Giá DAP, kali và sản lượng NPK', nums: [{lab: 'DAP'}, {lab: 'Kali clorua'}, {lab: 'Sản lượng NPK 10 tháng'}],
   imp: 'DAP và kali là nguyên liệu phối trộn NPK; giá nguyên liệu tăng mà giá NPK chưa tăng kịp thì biên của doanh nghiệp NPK thu hẹp.',
   next: 'giá DAP, kali tháng tới; sản lượng NPK (NSO)', link: '?sub=npk#mt2', lab: 'Bức tranh ngành › NPK & kali'},
]};
