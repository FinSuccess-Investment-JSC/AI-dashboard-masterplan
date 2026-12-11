/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'VRA; World Bank; SHFE, INE; Hải quan Việt Nam, Trung Quốc; NBS; ANRPC', items: [
  {t: 'Giá cao su', nums: [{lab: 'SVR 10 Việt Nam'}, {lab: 'TSR 20 thế giới'}, {lab: 'SHFE RU'}],
   imp: 'Doanh thu mủ cao su của doanh nghiệp trồng cao su bằng sản lượng khai thác nhân giá bán; giá bán đi theo giá SVR trong nước và giá khu vực.',
   next: 'giá SVR 10 hằng ngày (VRA); giá SHFE', link: '?sub=price#mt2', lab: 'Bức tranh ngành › Giá cao su'},
  {t: 'Cầu Trung Quốc', nums: [{lab: 'TQ nhập cao su'}, {lab: 'Lốp ô tô Trung Quốc'}],
   imp: 'Trung Quốc là thị trường mua cao su lớn nhất của Việt Nam. Giả thuyết cơ chế, chưa kiểm định (chuỗi nhập khẩu và lốp Trung Quốc chỉ từ 2022): nhập khẩu và sản lượng lốp Trung Quốc ảnh hưởng lượng hàng Việt Nam bán được.',
   next: 'nhập khẩu cao su và sản lượng lốp Trung Quốc tháng tới', link: '?sub=demand#mt2', lab: 'Bức tranh ngành › Cầu Trung Quốc'},
  {t: 'Cung và tồn kho', nums: [{lab: 'Sản lượng − tiêu thụ thế giới'}, {lab: 'Phiếu kho SHFE RU'}],
   imp: 'Giả thuyết cơ chế, chưa kiểm định (chuỗi tồn kho sàn chỉ từ 2023): thế giới thiếu cung và tồn kho trên sàn giảm đi cùng giá cao su tăng; tồn kho tăng trở lại thì ngược lại.',
   next: 'phiếu kho SHFE, INE hằng tuần; báo cáo ANRPC tháng tới', link: '?sub=supply#mt2', lab: 'Bức tranh ngành › Cung & tồn kho'},
]};
