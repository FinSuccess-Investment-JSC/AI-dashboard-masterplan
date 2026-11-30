/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'BLS (PPI hạt nhựa Mỹ); EIA; Hải quan Việt Nam', items: [
  {t: 'Giá hạt nhựa và giá dầu', nums: [{kpi: 'spk-resin'}, {kpi: 'spk-brent'}],
   imp: 'Hạt nhựa là chi phí lớn nhất của doanh nghiệp ống nhựa và bao bì; giá hạt nhựa đi theo giá dầu, khí nên khi giá dầu tăng thì giá vốn tăng với độ trễ tồn kho.',
   next: 'PPI hạt nhựa tháng tới; giá Brent', link: '?sub=world#mt2', lab: 'Bức tranh ngành › Nhựa thế giới'},
  {t: 'Nhập khẩu hạt nhựa', nums: [{kpi: 'spk-im'}],
   imp: 'Việt Nam nhập phần lớn hạt nhựa; lượng và trị giá nhập phản ánh nhu cầu sản xuất trong nước và mặt bằng giá nguyên liệu doanh nghiệp đang trả.',
   next: 'nhập khẩu chất dẻo nguyên liệu tháng tới (Hải quan)', link: '?sub=vn#mt2', lab: 'Bức tranh ngành › Nhựa Việt Nam'},
  {t: 'Xuất khẩu sản phẩm nhựa', nums: [{kpi: 'spk-ex'}],
   imp: 'Doanh nghiệp bao bì, túi nhựa xuất khẩu phụ thuộc đơn hàng nước ngoài và các vụ phòng vệ thương mại ở thị trường nhập khẩu.',
   next: 'xuất khẩu sản phẩm nhựa tháng tới (Hải quan)', link: '?sub=vn#mt2', lab: 'Bức tranh ngành › Nhựa Việt Nam'},
]};
