/* Tổng quan ngành › 01 Triển vọng (§42.2, người dùng chốt 30/11/2026): ba biến quyết định các quý tới.
   Dựng bởi app/sector-overview.js khi engine ngành chưa có thẻ Triển vọng. Số mới nhất đọc lúc mở thẻ từ ô số đang có trên trang
   (kpi = id phần tử trong ô .kpi; lab = đầu nhãn ô số), không nhập tay, không tự tính. Hàm ý chỉ mô tả cơ chế, không khuyến nghị. */
window.SECTOR_OUTLOOK = {sub: 'Ba biến quyết định các quý tới', src: 'UN Comtrade; FPTS; BCTN doanh nghiệp; Bộ Công Thương; Sunsirs', items: [
  {t: 'Giá và lượng xút nhập khẩu', nums: [{lab: 'Xút rắn 2025'}, {lab: 'Xút dung dịch 2025'}],
   imp: 'Xút nhập khẩu là giá tham chiếu cho xút sản xuất trong nước; đơn giá nhập thấp làm hẹp khoảng giá bán của nhà sản xuất nội địa.',
   next: 'số nhập khẩu xút năm 2026 khi đối tác báo cáo (UN Comtrade)', link: '?sub=import#mt2', lab: 'Bức tranh ngành › Nhập khẩu & giá'},
  {t: 'Nguồn cung mới: Nghi Sơn', nums: [{lab: 'Công suất xút Nghi Sơn'}, {lab: 'Mốc vận hành theo công bố gần nhất'}],
   imp: 'Nhà máy mới vào vận hành làm tăng nguồn cung xút bán ra thị trường trong nước, cạnh tranh với các cơ sở đang bán ra.',
   next: 'công bố chạy thử, vận hành thực tế; XDCB dở dang trong BCTC', link: '?sub=nghison#mt2', lab: 'Bức tranh ngành › Nghi Sơn & gốc clo'},
  {t: 'Giá điện và giá P4', nums: [{lab: 'Giá điện bán lẻ bình quân'}, {lab: 'Giá P4 Trung Quốc'}],
   imp: 'Điện là khoản lớn trong giá thành xút theo ước tính FPTS; doanh nghiệp có thêm mảng phốt pho vàng (P4) chịu tác động của giá P4 Trung Quốc.',
   next: 'quyết định điều chỉnh giá điện; giá P4 hằng tuần', link: '?sub=cost#mt2', lab: 'Bức tranh ngành › Chi phí đầu vào'},
]};
