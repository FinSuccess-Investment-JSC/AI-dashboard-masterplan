/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'World Bank; ICE (Sugar No.11); USDA PSD; báo chí tổng hợp giá trong nước', items: [
  {t: 'Giá đường thế giới', nums: [{kpi: 'spk-world'}, {kpi: 'spk-sg-fut'}],
   imp: 'Giá đường trong nước chịu sức ép từ đường nhập khẩu (chính ngạch và lậu); giá thế giới thấp làm hẹp khoảng giá mà doanh nghiệp mía đường trong nước giữ được.',
   next: 'giá Sugar No.11 hằng tuần; giá đường World Bank tháng tới', link: '?sub=world#mt2', lab: 'Bức tranh ngành › Thị trường thế giới'},
  {t: 'Cân đối cung cầu thế giới', nums: [{kpi: 'spk-sg-bal'}, {kpi: 'spk-sg-stu'}],
   imp: 'Niên vụ dư cung làm tồn kho tăng và gây áp lực lên giá; niên vụ thiếu cung thì ngược lại.',
   next: 'dự báo USDA PSD kỳ tới (tháng 5 và tháng 11)', link: '?sub=world#mt2', lab: 'Bức tranh ngành › Thị trường thế giới'},
  {t: 'Sản lượng, nhập khẩu và giá mía trong nước', nums: [{kpi: 'spk-prod'}, {kpi: 'spk-imp'}, {kpi: 'spk-cane'}],
   imp: 'Doanh nghiệp mía đường có lãi khi giá bán đường vượt giá mía nguyên liệu và chi phí ép; nhập khẩu nhiều thì giá bán trong nước khó tăng.',
   next: 'kết quả vụ ép 2026/27; hạn ngạch nhập khẩu đường', link: '?sub=vn#mt2', lab: 'Bức tranh ngành › Việt Nam'},
]};
