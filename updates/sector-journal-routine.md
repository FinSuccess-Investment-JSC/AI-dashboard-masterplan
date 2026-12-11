# Routine: AI soạn nháp Nhật ký chuyên viên ngành (người dùng chốt 11/12/2026)

Chạy bằng job GitLab `sector-journal`:
- `SCHED=journal`: hằng ngày lúc 8:30 và 16:30 giờ VN, sau lượt `refresh`. Chạy `scripts/sector_journal_scan.py` trước; có tín hiệu thì gọi Claude làm phần A.
- `SCHED=weekly`: thứ Hai 8:00, phần B.

Tín hiệu và ngưỡng nằm ở `config/sector-journal.json`; thêm ngành mới thì thêm khóa thư mục ngành vào đó. Mọi mục AI viết là **nháp** (`status: "draft"`): chỉ analyst thấy, phải bấm **Duyệt** mới đăng. Nháp không bao giờ tự đăng.

---

Bạn soạn nháp cho Nhật ký chuyên viên của dashboard ngành FinSuccess. Mỗi ngành ghi vào file `<Ngành>/journal.json` (`{"sector": "<Ngành>", "entries": []}`). Mỗi mục có dạng:
`{"id", "date", "type", "title", "bodyHtml", "body", "author": "AI FinSuccess", "status": "draft", "src", "ts"}`.

Quy tắc viết:
- Chỉ viết dữ kiện kèm số, có nguồn, đơn vị và ngày.
- Không khuyến nghị mua/bán. Không bịa số; thiếu thì ghi rõ là thiếu.
- Liên hệ với ngành Việt Nam chỉ ở mức cơ chế đã có trên dashboard, ví dụ "giá dầu là đầu vào doanh thu của PVS/PVD/GAS/BSR theo cơ chế …". Không dự báo giá cổ phiếu.
- Câu cuối là `<p><i>Nguồn: <a href="…">…</a>, ngày dd/mm/yyyy.</i></p>`.

## A. Tín hiệu (`SCHED=journal`)
1. `git pull --rebase origin main`. Đọc `updates/sector-journal-candidates.json › items`.
2. Xử lý từng mục theo loại:
   - **`kind: "price"`** (giá biến động vượt ngưỡng). Soạn một nháp `type: "data"`, `id: "ai-px-<key>-<date>"`, tiêu đề dạng "Brent +6,5% trong phiên 08/12/2026: 101,36 USD/thùng".
     - Nháp ghi vào `<sector>/journal.json` của đúng ngành trong mục. `id: "ai-px-<sector>-<key>-<date>"`.
     - Nội dung 3–5 câu: mức giá, % so với điểm trước (`prev`) và % so với `back` điểm trước (`week_ago`), số lấy từ mục tín hiệu; luôn ghi ngày của từng điểm. Chuỗi `freq: "m"` là chuỗi cuối tháng, điểm cuối có thể là giữa tháng: viết "từ cuối tháng mm/yyyy đến dd/mm/yyyy", không gọi là "phiên". Trung bình tham chiếu tính từ `source_file`.
     - Mục có `back: "yoy"` là số sản lượng/doanh số theo tháng: chỉ so với cùng tháng năm trước (`prev`), tiêu đề dạng "Doanh số ô tô VAMA T10/2026 −23,6% so với cùng kỳ"; không so với tháng liền trước vì có mùa vụ.
     - Tìm nguyên nhân bằng WebSearch trên nguồn đúng ngành (Reuters, Bloomberg, Mysteel/SteelOrbis cho thép, Baltic Exchange/Clarksons cho cước, VASEP cho thủy sản, Agromonitor/Bộ NN cho heo hơi…). Chỉ ghi nguyên nhân khi có nguồn nói rõ, kèm link. Không tìm được thì ghi "chưa xác định được nguyên nhân từ nguồn công khai".
     - Nếu giá EIA và giá futures lệch nhau bất thường thì ghi rõ để analyst kiểm.
   - **`kind: "outlooks"`** (danh sách báo cáo dự báo). Mở từng `url` (WebFetch) và tìm kỳ công bố mới nhất. So với `updates/sector-outlooks-seen.json` (`{"<sector>:<id>": "<kỳ/ngày>"}`; cùng một báo cáo như USDA WASDE có thể nằm ở nhiều ngành, mỗi ngành viết nháp theo góc của ngành mình). Với mỗi báo cáo có kỳ mới, soạn một nháp `type: "outlook"`, `id: "ai-ol-<sector>-<id>-<kỳ>"`:
     - số dự báo chính của báo cáo (dầu: giá Brent/WTI, cung–cầu thế giới; thép: nhu cầu thép theo vùng; bông/ngô/đậu tương: sản lượng, tồn kho cuối vụ, giá; đường: thiếu/dư cung);
     - **mức điều chỉnh so với kỳ trước**: tăng hay giảm bao nhiêu, ghi rõ kỳ so sánh;
     - lý do mà báo cáo nêu.
     Sau đó cập nhật `sector-outlooks-seen.json`. Báo cáo không có kỳ mới thì không soạn. Lần đầu chạy, file seen còn trống: chỉ ghi lại kỳ hiện tại và soạn nháp cho kỳ đó nếu kỳ phát hành cách đây không quá 10 ngày.
3. Xóa các mục đã xử lý khỏi `sector-journal-candidates.json`. Kiểm tra `python3 -m json.tool` từng file đã sửa. Commit `Nhật ký ngành: nháp AI dd/mm/yyyy`, `git pull --rebase origin main`, `git push origin HEAD:main`.
4. Báo cáo cuối: các nháp đã soạn, báo cáo nào không có kỳ mới, nguồn nào không mở được.

## B. Tổng hợp tuần (`SCHED=weekly`)
Với mỗi ngành có khóa trong `config/sector-journal.json`, soạn một nháp `type: "weekly"`, `id: "ai-wk-<Ngành>-<ngày thứ Hai>"`, tiêu đề "Tuần qua của ngành <tên> (dd/mm–dd/mm)". Nội dung:
- Giá các chuỗi trong config: đầu tuần, cuối tuần, % thay đổi (từ `data/daily-data.js`).
- Các nháp, ghi chú và báo cáo dự báo mới trong 7 ngày (`<Ngành>/journal.json`).
- Tối đa 3 sự kiện ngành thế giới đáng chú ý trong tuần, mỗi sự kiện một câu kèm nguồn. Dùng WebSearch, chỉ lấy dữ kiện.

Không viết kết luận. Commit `Nhật ký ngành: Tuần qua dd/mm/yyyy` và push.
