/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị.
   (Bản Triển vọng cũ của kcn-overview.js đã bỏ 27/11/2026; ngày 30/11/2026 người dùng yêu cầu mọi ngành có thẻ Triển vọng.) */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'Cushman & Wakefield; CBRE và Vietcap; Cục Đầu tư nước ngoài', items: [
  {t: 'Cầu thuê: FDI và diện tích hấp thụ', nums: [{lab: 'FDI đăng ký vào chế biến'}, {lab: 'Hấp thụ đất KCN lũy kế'}],
   imp: 'Vốn FDI chế biến, chế tạo đăng ký mới là nguồn khách thuê đất KCN; diện tích ký thuê trong kỳ quyết định tiền khách trả trước và doanh thu khi bàn giao.',
   next: 'FDI đăng ký tháng tới (Cục Đầu tư nước ngoài); hấp thụ quý tới (CBRE)', link: '?kcn=demand#mt2', lab: 'Bức tranh ngành › Nhu cầu'},
  {t: 'Nguồn cung mới và tỷ lệ lấp đầy', nums: [{lab: 'Lấp đầy đất KCN miền Bắc'}, {lab: 'Lấp đầy đất KCN miền Nam'}, {lab: 'Cung dự kiến 2026–2028'}],
   imp: 'Tỷ lệ lấp đầy cao và nguồn cung mới ít giữ được giá thuê; nguồn cung mới vào nhanh hơn cầu thì lấp đầy giảm và giá chào thuê khó tăng.',
   next: 'lấp đầy và nguồn cung quý tới (C&W MarketBeat)', link: '?kcn=supply#mt2', lab: 'Bức tranh ngành › Nguồn cung'},
  {t: 'Giá chào thuê đất', nums: [{lab: 'Giá chào thuê miền Bắc Q'}, {lab: 'Giá chào thuê miền Nam Q'}],
   imp: 'Doanh thu cho thuê đất bằng diện tích nhân giá thuê; giá chào thuê là mặt bằng tham chiếu, giá ký thực tế của từng doanh nghiệp có thể khác.',
   next: 'giá chào thuê quý tới (C&W); giá ký trong BCTN, giải trình KQKD của doanh nghiệp', link: '?kcn=rent#mt2', lab: 'Bức tranh ngành › Giá thuê'},
]};
