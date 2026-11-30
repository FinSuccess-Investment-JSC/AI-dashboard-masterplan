/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'NSO; Cục Hàng không Việt Nam; IATA; EIA; NHNN; ACV', items: [
  {t: 'Nhu cầu đi lại, nội địa và quốc tế', nums: [{kpi: 'spk-carried'}, {kpi: 'spk-visair'}, {kpi: 'spk-acv'}],
   imp: 'Doanh thu vận tải hành khách của hãng bay và doanh thu dịch vụ hàng không của ACV đi theo số lượt khách; khách quốc tế trả giá vé và phí phục vụ cao hơn khách nội địa.',
   next: 'số khách tháng tới (NSO, Cục Hàng không); lượt khách qua ACV quý tới', link: '?sub=demand#mt2', lab: 'Bức tranh ngành › Nhu cầu vận tải'},
  {t: 'Giá nhiên liệu bay và tỷ giá', nums: [{kpi: 'spk-iata'}, {kpi: 'spk-fuel'}, {kpi: 'spk-fx'}],
   imp: 'Nhiên liệu là khoản chi phí lớn nhất của hãng bay và được thanh toán theo USD; giá jet fuel hoặc USD/VND tăng làm chi phí mỗi ghế tăng.',
   next: 'giá jet fuel IATA hằng tuần; tỷ giá trung tâm', link: '?sub=cost#mt2', lab: 'Bức tranh ngành › Nhiên liệu & tỷ giá'},
  {t: 'Cung ghế và đội tàu bay', nums: [{kpi: 'spk-fleet'}, {kpi: 'spk-sched'}],
   imp: 'Số tàu bay khai thác được giới hạn số ghế hãng bán ra; tàu phải dừng chờ bảo dưỡng động cơ làm cung ghế tăng chậm hơn cầu.',
   next: 'số tàu bay đăng ký; lịch bay quốc tế mùa tới do Cục Hàng không duyệt', link: '?sub=supply#mt2', lab: 'Bức tranh ngành › Cung ghế & đội bay'},
]};
