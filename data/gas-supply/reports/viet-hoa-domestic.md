# Việt hóa khí trong nước (agent B)

Đã dịch toàn bộ chuỗi hiển thị trong `Dien/app/gas-domestic.js`: tiêu đề chart (giữ mã B1…G4), tiêu đề KPI, tên series/legend, nhãn selector, ghi chú, tiêu đề nhóm. Giữ nguyên PM3–CAA, Hibiscus, Vietsovpetro, PGV, TTM/YTD/CAGR/MA3/MA12 (thêm giải nghĩa tiếng Việt cho MA).

Chuỗi dùng chung do `gas-core.js` xuất, chưa đụng (agent E):
- Nhãn lọc thời gian: `All` (dòng 162 của gas-core.js).
- Nhãn tần suất `FREQ_LABEL` (D.FREQ_LABEL): kiểm tra đã là tiếng Việt (Tháng/Quý/…).
- Nút Fullscreen / Zoom / CSV / PNG, tooltip, "Nguồn", "Kỳ cuối": đối chiếu lại trong gas-core.js.
- `meta` (kỳ quan sát, ngày cập nhật) do core dựng.
Kiểm tra trình duyệt: các tiêu đề chart/KPI/nhóm của phần khí trong nước không còn chữ tiếng Anh; console không lỗi.
