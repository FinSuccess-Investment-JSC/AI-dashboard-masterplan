/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'NSO; Global Dairy Trade; BCTC hợp nhất quý', items: [
  {t: 'Sản lượng sữa và sức mua', nums: [{kpi: 'spk-milk'}, {kpi: 'spk-mp'}],
   imp: 'Doanh thu của doanh nghiệp sữa đi theo lượng bán; sữa bột là nhóm biên cao nên sản lượng sữa bột tác động mạnh hơn tới lợi nhuận.',
   next: 'sản lượng sữa tươi, sữa bột tháng tới (NSO)', link: '?sub=all#mt2', lab: 'Bức tranh ngành › Toàn ngành'},
  {t: 'Giá sữa bột nguyên liệu', nums: [{kpi: 'spk-wmp'}, {kpi: 'spk-smp'}],
   imp: 'Sữa bột nhập khẩu (WMP, SMP) là nguyên liệu chính; giá nguyên liệu tăng làm tăng giá vốn, với độ trễ do tồn kho nguyên liệu.',
   next: 'giá WMP, SMP các phiên GDT tới', link: '?sub=input#mt2', lab: 'Bức tranh ngành › Giá đầu vào'},
  {t: 'Biên gộp doanh nghiệp', nums: [{kpi: 'spk-gm-vnm'}, {kpi: 'spk-gm-mcm'}],
   imp: 'Biên gộp cho thấy phần chi phí đầu vào doanh nghiệp đã chuyển được sang giá bán; biên thu hẹp khi giá nguyên liệu tăng mà giá bán đứng yên.',
   next: 'biên gộp VNM, MCM trong BCTC quý tới', link: '?sub=input#mt2', lab: 'Bức tranh ngành › Giá đầu vào'},
]};
