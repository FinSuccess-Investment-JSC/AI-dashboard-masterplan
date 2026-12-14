# Content log - Dien (11/12/2026)

Chỉ chữ/bảng được thu gọn hoặc đổi; không xóa chart, không xóa bảng dữ liệu.

## C-01 Bảng so sánh theo nguồn dưới chart "Sản lượng tăng chủ yếu từ nguồn nào?"
- Vị trí: Dien/index.html, card `dien-11-sources`, tbody `#tbl-output-sources-summary` (tìm "Xem bảng so sánh theo nguồn").
- Trước: bảng 5 cột (Nguồn, 9T/2025, 9T/2026, Tăng/giảm, So cùng kỳ) luôn hiển thị ngay dưới chart và dòng nhận xét; lặp đúng số của chart và của bảng trong `details.dtable` "Xem bảng dữ liệu" cuối thẻ (cùng 5 cột).
- Sau: bọc vào `<details class="dtable">` thu gọn, tiêu đề "Xem bảng so sánh theo nguồn (tăng/giảm, %)". Nội dung và id không đổi (JS vẫn ghi vào cùng tbody).
- Nội dung tương đương còn ở: chart `chOutputSources`, dòng "Than +17,39 tỷ kWh...", bảng `#tbl-output-sources`.
- Khôi phục: bỏ thẻ `<details ...><summary>...</summary>` và `</details>` bao quanh `<div class="tablewrap compare-table">`.

## C-02 Câu "Pmax kỷ lục ... (25/06/2026)" và "sẽ dồn vào tài chính EVN"
- Vị trí: Dien/index.html card `dien-02`.
- Trước: "Pmax kỷ lục 57.537 MW (25/06/2026)"; "nhiên liệu đắt lên sẽ dồn vào tài chính EVN và tiến độ thanh toán cho nhà máy."
- Sau: "(24/06/2026, cơ sở thương phẩm)"; "có thể dồn ... (xem phải thu và số ngày thu tiền ở tab Tài chính)". Lý do: ngày theo dữ liệu bản tin ngày; suy luận không có chuỗi bằng chứng trong đoạn nên làm nhẹ và dẫn chứng.
- Khôi phục: sửa lại hai cụm trên.

## Không thu gọn (giữ vì mang dữ liệu riêng)
- Bảng dien-03 (18 doanh nghiệp): có tài sản, biến lợi nhuận, sự kiện; không bỏ.
- Bảng mốc 2030 (dien-11): có hàng 9T/2026 và CAGR không có trên chart.
- `metrics` trong qpanel (power-picture.js): đã ẩn bằng CSS, không sinh thêm chữ hiển thị; để nguyên.
- Insight/ô độ rộng LNST ở power-cycle.js: file thuộc agent cyclelink, ghi handoff.
