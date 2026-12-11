# Content log: Vien-thong

Không xóa chart, bảng hay dữ liệu. Chỉ các thay đổi chữ sau:

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| Vien-thong/index.html:82 (fiscbar) | `Dashboard ngành · Viễn thông · khung nghiên cứu 25/11/2026` | Ngày cứng lệch dữ liệu (VT-17), sẽ lỗi thời | Ngày dữ liệu hiện ở nguồn/kỳ dưới từng chart và ô số | Thêm lại ` · khung nghiên cứu 25/11/2026` vào span |
| data/telecom/value-chain.json:725 (CTR, yếu tố ten, trường `r`) | `Doanh thu tăng mà chi phí trạm gần như giữ nguyên, nên biên lợi nhuận tăng` | Dữ liệu bác kết luận (VT-08): biên gộp hạ tầng 31,0% (2023) -> 28,88% (2025), tenancy phẳng ~1,03 | Câu mới giữ cơ chế dưới dạng điều kiện kèm số | Chép lại câu cũ |
| Vien-thong/app/telecom-finance.js:301 (series vt-fin-conversion) | `Biên CFO (%) ÷ 100` | Nhãn trộn % và bội số (VT-20) | Nhãn mới `Biên CFO (tỷ lệ, 0,2 = 20%)`, giá trị không đổi | Đổi lại nhãn |
| telecom-dashboard.js, note chart vt-5g-coverage | `...các đợt công bố thực hiện có thể khác cách đo giữa nguồn` | Nói rõ cận trên và bước nhảy giữa các điểm (VT-12) | Câu mới bao gồm nội dung cũ | Chép lại câu cũ |

Ứng viên tinh gọn khác trong audit (content_candidates: dataBrief lead, towerPane sublead, leadMarket, policy insight, next_check) KHÔNG đụng: cần người xác nhận, ưu tiên không bỏ chữ khi chưa chắc.
