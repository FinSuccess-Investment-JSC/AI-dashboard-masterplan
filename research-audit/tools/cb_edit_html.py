p='Cang-bien/index.html'
s=open(p,encoding='utf8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a))
    s=s.replace(a,b)
rep("""<mark class="key-phrase">Sản lượng tăng hai chữ số.</mark> 5T/2026 hàng qua cảng <b>&gt;546 triệu tấn (+15%)</b>, container <b>&gt;15 triệu TEU (+14%)</b>; 6T/2026 PHP <b>+31,5%</b> TEU, Cái Mép Q1 <b>+13%</b>.""",
"""<mark class="key-phrase">Container tăng nhưng giảm tốc.</mark> Cả nước <b>+14%</b> (5T/2026) → <b>+9%</b> (9T) → <b>+8%</b> (11T, <b>34,03 triệu TEU</b>), thấp hơn <b>+11%</b> của 2025; hàng qua cảng 11T <b>+15%</b> (gồm cảng thủy nội địa). Tăng trưởng dồn về cảng nước sâu: 6T/2026 PHP <b>+31,5%</b> TEU, Cái Mép Q1 <b>+13%</b>.""")
rep("Gemalink 2 vào Q4/2027, Cần Giờ 2030.","Gemalink 2 vào Q4/2027, Cần Giờ 2030 theo kế hoạch cũ (khởi công đã lùi sang 2027).")
rep("Cần Giờ 4,8 năm 2030 → công suất vùng","Cần Giờ 4,8 năm 2030 theo kế hoạch cũ, khởi công đã lùi sang 2027 → công suất vùng")
s=s.replace("rà soát 09/11/2026","rà soát 11/12/2026")
rep("""<div class="chart-sub">tỷ đồng · 6T/2026 trừ khi ghi khác</div>""","""<div class="chart-sub">tỷ đồng · 6T/2026 trừ khi ghi khác · số 9T/2026 của GMD, PHP, CDN, DVP ở tab Chủ đề nóng</div>""")
rep("""<summary>ⓘ Lưu ý dữ liệu</summary><div>Số PDN, SGN, SGP Q1 và kế hoạch VSC, DVP, SCS lấy từ đoạn trích kết quả tìm kiếm; chưa đối chiếu BCTC gốc.""","""<summary>ⓘ Lưu ý dữ liệu</summary><div>Chỉ tiêu kế hoạch khác nhau giữa các dòng (DT, LNTT, LNST, "LN" theo nguồn trích). Hai chỗ lệch với consensus (data/consensus-port.js), chưa chọn số nào: SGP kế hoạch "LN 481" so với kế hoạch LNST 385,12; DVP kế hoạch LNTT 460 so với kế hoạch LNST 273,6 (khác chỉ tiêu). Số PDN, SGN, SGP Q1 và kế hoạch VSC, DVP, SCS lấy từ đoạn trích kết quả tìm kiếm; chưa đối chiếu BCTC gốc.""")
open(p,'w',encoding='utf8').write(s)
