# Ghi số của repo này vào Database - FinSuccess

Job `ghi-kho` trong `.gitlab-ci.yml` chạy mỗi ngày một lượt (lịch "Ghi Database - FinSuccess", biến `SCHED=ghikho`), đọc bảng khai báo ở thư mục này, lấy số trong các file của repo và ghi kỳ mới vào kho chung. Job không sửa gì trong repo này.

| File | Nội dung |
|---|---|
| `khai-bao.csv` | chuỗi ngành (mã `nganh.*`) |
| `khai-bao-doanh-nghiep.csv` | số doanh nghiệp (mã `dn.*`) lấy từ các file ngành của repo này |

- Mỗi dòng là một chuỗi: `file` và `khoa` chỉ chỗ lấy số; `tu` là kỳ bắt đầu ghi, kỳ cũ hơn giữ số đang có trong kho.
- `trang_thai` khác `san-sang` thì bot bỏ qua. `can-quyet` là dòng mà file có lẫn số dự phóng hoặc số năm chưa hết.
- Đổi tên file, đổi khóa hoặc đổi đơn vị thì sửa dòng tương ứng, nếu không job báo LỖI ở dòng đó (job vàng, không ảnh hưởng trang).
- Thêm chuỗi mới: thêm một dòng rồi thử trước khi commit:

```
python3 <thư mục finsuccess-database>/tools/ghi_khai_bao.py --project AI-dashboard-masterplan --khai kho/khai-bao.csv --goc . --thu
```

Quy ước đặt mã, đơn vị, chữ nguồn: `QUY_UOC.md` và `HUONG_DAN_CHUYEN_DU_LIEU.md` trong finsuccess-database. Cách viết cột `khoa`: đầu file `tools/ghi_khai_bao.py`.
