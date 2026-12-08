# Thị trường giàn khoan ngoài khơi quốc tế (Dầu khí › Thượng nguồn VN)

Lớp dữ liệu thay chuỗi "Thị trường · PSI, Bloomberg (số ước đọc từ biểu đồ)" ở thẻ giá thuê/hiệu suất giàn của PVD
(`Dau-khi/app/pvd-rigs.js`). Chưa gắn vào chart: dashboard chưa đổi.

Chạy: `python scripts/offshore_rigs/update.py` (CI gọi trong `scripts/ci_public_feeds.sh` lúc 07:30 và 15:30; lịch từng nguồn do script tự quyết).
Test: `python -m unittest discover -s tests -p test_offshore_rigs.py`.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `raw/westwood/monthly/*.json` | phần "Offshore Drilling Rigs" của từng bản Offshore Energy Data Dashboard (văn bản + bảng backlog), sha256 cả trang |
| `raw/westwood/weekly/*.json` | bảng Weekly Global Offshore Rig Count + các dòng "week N as of …, YYYY" |
| `raw/sp_global/manual/`, `raw/baker_hughes/manual/`, `raw/supplementary/manual/` | số nhập tay có trích dẫn (xem bên dưới) |
| `raw/baker_hughes/inbox/` | file xlsx Baker Hughes tải bằng trình duyệt (chưa có parser) |
| `processed/*.json` | 7 dataset, long format theo schema chung |
| `processed/offshore_rigs_long.csv` | toàn bộ observation (REPORTED + DERIVED, mọi vintage) để dùng Excel / model |
| `../offshore-rigs.js` | bản gọn cho dashboard (`window.OFFSHORE_RIGS`) |
| `metadata/source_registry.json` | nguồn, truy cập, tự động hóa, quyền sử dụng |
| `metadata/data_dictionary.json` | schema, enum, định nghĩa từng chỉ tiêu |
| `metadata/coverage_report.json` | độ phủ từng chuỗi, đối chiếu số, kết quả kiểm tra, nhóm A/B/C |
| `metadata/update_status.json` | lần kiểm tra / thành công gần nhất từng nguồn, số mới, số bị sửa |
| `metadata/review_queue.json` | các chỗ parser không chắc (cần người xem) |
| `history/changes.jsonl` | số công bố bị nguồn sửa so với lần thu thập trước |

## Quy tắc đã áp dụng

- **Kỳ dữ liệu ≠ kỳ công bố.** Bản Westwood "November 2026" mô tả tháng 10/2026 → `period_date = 2026-10-31`, `publication_date = 2026-11`.
- **Giữ tên gốc.** Westwood dùng *committed*, không đổi thành contracted/working. Weekly đếm *jack-up* và *floating* (semi + drillship **gộp**, không tách được) → `rig_type = FLOATER`.
- **Định nghĩa thay đổi:** 04/2023 → 04/2024 Westwood ghi số committed jack-up là *averaged* (bình quân tháng) → metric riêng `committed_rigs_monthly_average`, không nối với `committed_rigs`.
- **Đối chiếu số thay cho định nghĩa thiếu.** Westwood không công bố định nghĩa. Mỗi tháng/loại giàn kiểm committed ÷ (committed + marketed available) ≈ marketed committed utilisation và committed ÷ (+ cold-stacked) ≈ total utilisation (dung sai 1 điểm % do làm tròn). Khớp → `VERIFIED`; lệch → `NEEDS_REVIEW`, giữ nguyên số nguồn. 139/147 kỳ khớp; 5 kỳ lệch do chính văn bản Westwood tự mâu thuẫn.
- **Backlog** là ảnh chụp; bản sau sửa số kỳ trước (vd 10/2026: 697,3 lần đầu → 731,8 bản sau). Chuỗi dùng ảnh chụp lần đầu; vintage sau giữ với cờ `NEEDS_REVIEW`.
- **Không đoán:** câu mơ hồ ("13 available and cold-stacked rigs") để trống; nhãn tuần sai ("Monday 7th May" 2024 không phải thứ Hai) bỏ qua; không nội suy, không forward-fill, không gán 0 (trừ khi nguồn ghi "No new fixtures"), không OCR biểu đồ.
- **Bước nhảy tuần 25/04/2022** (jack-up +27, floating +23 cùng lúc) nghi đổi phạm vi đếm; YoY đi qua mốc này gắn `NEEDS_REVIEW`.
- **Giá thuê:** chỉ có giá từng hợp đồng Westwood nêu làm ví dụ (`fixture_dayrate`), không phải giá bình quân thị trường; không nối thành chuỗi.
- **An toàn:** nguồn lỗi giữ raw cũ; observation cũ không còn parse ra được giữ lại (trừ `--rebuild`); kiểm tra có lỗi thì không ghi đè processed.

## Nhập tay có trích dẫn (S&P, Baker Hughes, nguồn bổ sung)

Chỉ nhập khi đã mở trang gốc. File `raw/<nguồn>/manual/<tên>.json`:

```json
{"observations": [{"period_date": "2026-11-28", "period_start": "2026-11-28", "period_end": "2026-11-28", "publication_date": "2026-11-28",
  "frequency": "WEEKLY", "region": "Southeast Asia", "country": null, "rig_type": "ALL_OFFSHORE", "metric": "marketed_utilisation",
  "original_metric_name": "Marketed Utilization", "value": 0, "unit": "%", "numerator": null, "denominator": null,
  "source_provider": "S&P Global Commodity Insights (Petrodata)", "source_url": "https://…", "source_title": "…",
  "source_excerpt": "dòng bảng gốc chứa số", "source_definition": "…", "data_status": "REPORTED", "retrieved_at": "2026-11-28T00:00:00Z", "quality_flag": "VERIFIED"}]}
```

Dòng thiếu `source_url` hoặc `source_excerpt` bị loại; giá trị không có trong đoạn trích bị đưa vào `review_queue.json`.

## Giới hạn quan trọng

- **Quyền sử dụng:** điều khoản westwoodenergy.com chỉ cho xem/in một bản, cấm sao chép/phân phối nội dung khi không được phép. Cần xác nhận quyền (hoặc chỉ dùng nội bộ / trích dẫn tối thiểu) trước khi đưa lên dashboard công khai.
- S&P Global Petrodata và Baker Hughes trả 403 cho request tự động (08/12/2026), nên chưa có chuỗi utilisation theo khu vực (Đông Nam Á, Trung Đông) và offshore rig count theo quốc gia.
- Westwood monthly dạng văn bản chỉ có từ 10/2022; weekly theo khu vực chỉ có ở dạng ảnh.
