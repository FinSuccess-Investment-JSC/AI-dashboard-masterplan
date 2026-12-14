# Content log - Vat-lieu-xay-dung (11/12/2026)

Không xóa bảng dữ liệu, nguồn, cảnh báo. Chỉ viết lại chữ, mọi chỗ ghi dưới đây.

| # | Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|---|
| 1 | Vat-lieu-xay-dung/index.html hero (đoạn đầu; hero bị research-layout.js gỡ lúc chạy nên không hiển thị) | "Đầu tư công là cầu đi trước: vốn ngân sách đến nhà thầu hạ tầng, rồi kéo đá, nhựa đường, xi măng 1–3 quý sau." | Kiểm định lag tốt nhất 0 tháng, p_adj 1,0 (weak): không có bằng chứng "1-3 quý sau" | Câu mới: "Giả thuyết: ... Kiểm định nội bộ ... " số lấy động từ data/cycle/construction_materials.json validation | git diff index.html |
| 2 | construction-dashboard.js, ghi chú chart chCement (xd-20) | "Chuỗi xi măng có tháng nhảy bất thường (vd T3/2026 16,6 triệu tấn rồi T4 10,5) do cách NSO cập nhật ước tính; đọc theo lũy kế." | Mâu thuẫn kết luận của chu kỳ (gãy định nghĩa 05/2025) và khuyên đọc lũy kế (cũng trộn hai mức) | hàm cemBreakNote: nêu gãy T4->T5/2025 (số tính từ chuỗi), ví dụ T3->T4/2026 giữ lại | git diff |
| 3 | construction-dashboard.js, insight chCement | "Sản lượng tăng nhưng ngành vẫn dư công suất (...)" | "Sản lượng tăng" dựa trên lũy kế trộn hai mức | Câu mới: lũy kế gắn cờ gãy; công suất 130 vs tiêu thụ 75 + XK 37,5 (evidence.json) -> dư công suất | git diff |
| 4 | construction-dashboard.js insight chPubInv (dormant ở VLXD) | "9T/" + y | Nhãn kỳ cứng sai tháng | Number(m)+'T/' | git diff |
| 5 | scripts/cycle_configs/construction_materials.py, note cement_export_usd | "công suất ~120 triệu tấn so cầu nội địa ~65-70 triệu" | Không nguồn; trang và policy.json có nguồn: >130, nội địa 2025 ước 75, XK 37,5 (data/construction/evidence.json) | Câu mới trong cùng note | git diff |
| 6 | xd-frame.js kCp (KPI Xi măng PCB40) | sub: "dd/mm/yyyy · Sở Xây dựng Hà Nội"; link ?section=stone | Thiếu quý, n, khoảng; link sang tab đã gỡ xd-24 | sub mới: quý, n mã, khoảng min-max, chưa VAT, % so quý trước; link tab Xi măng | git diff |

Không tinh gọn (ghi lý do):
- C1 insight chPubPlan/chPubRace: chart nằm ở trang Xây dựng, ngủ ở VLXD; xóa sẽ không đổi gì hiển thị VLXD và chữ còn dùng ở Xây dựng (bản chép khác).
- C2 xd-02: bị xd-frame.js gỡ khỏi trang VLXD lúc chạy (xác minh bằng trình duyệt: không có block xd-02 trong DOM).
- C3 policy.json explain.quick: mang nguồn và dữ kiện, không tinh gọn.
