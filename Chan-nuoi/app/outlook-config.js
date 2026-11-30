/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'NSO; giá heo hơi tổng hợp; giá nguyên liệu thức ăn nhập khẩu', items: [
  {t: 'Giá heo hơi', nums: [{kpi: 'spk-hog'}, {kpi: 'spk-pigout'}],
   imp: 'Doanh thu mảng chăn nuôi heo của các doanh nghiệp tích hợp đi theo giá heo hơi; phần giá vượt giá thành nuôi là biên lợi nhuận của mảng này.',
   next: 'giá heo hơi ba miền hằng tuần; sản lượng xuất chuồng quý tới (NSO)', link: '?sub=heo#mt2', lab: 'Bức tranh ngành › Chăn nuôi heo'},
  {t: 'Giá nguyên liệu thức ăn', nums: [{kpi: 'spk-soy'}, {kpi: 'spk-feed'}],
   imp: 'Ngô và khô đậu tương là phần lớn giá thành thức ăn, nên cũng là phần lớn giá thành nuôi heo; nguyên liệu tăng mà giá bán cám chưa tăng kịp thì biên thức ăn thu hẹp.',
   next: 'giá ngô, khô đậu nhập khẩu tháng tới; sản lượng thức ăn chăn nuôi (NSO)', link: '?sub=feed#mt2', lab: 'Bức tranh ngành › Thức ăn chăn nuôi'},
  {t: 'Tổng đàn heo', nums: [{kpi: 'spk-herd'}],
   imp: 'Tổng đàn hôm nay là nguồn heo xuất chuồng của các tháng sau; đàn tăng nhanh làm tăng nguồn cung, đàn giảm (dịch bệnh) làm giảm nguồn cung.',
   next: 'tổng đàn cuối tháng (NSO); tình hình dịch tả heo châu Phi', link: '?sub=heo#mt2', lab: 'Bức tranh ngành › Chăn nuôi heo'},
]};
