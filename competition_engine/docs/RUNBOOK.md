# Runbook vận hành

Áp dụng cho admin chạy trên một máy Windows (PowerShell, từ thư mục gốc repo). Lệnh chi tiết và cờ: `python -m competition_engine <lệnh> --help`. Hệ thống ở trạng thái DRAFT cho tới khi thể lệ được xác nhận; không có gì ở đây là "live"/"official" mặc định.

## 1. Vòng cập nhật hằng ngày (khi cuộc thi đang chạy)
1. Sau 15:30 giờ VN (provider chỉ nhận phiên hôm nay sau giờ này).
2. `python -m competition_engine sync -c <id> --provider vnd --cache-dir competition_engine\var\market_cache\vnd --cache-mode write`
3. Đọc báo cáo chất lượng (số `error`/`warning`). **Có `error` thì không tin kết quả**: xem mục 4.
4. `python -m competition_engine calculate -c <id>` (run mới; run cũ giữ nguyên) rồi `publish`.
5. Cuộc thi đã kết thúc: **không chạy tới "hôm nay"**; chỉ chạy lại khi sửa dữ liệu có kiểm soát hoặc admin yêu cầu rõ. `calculate` dùng `as_of` hiệu lực = min(yêu cầu, end_date, phiên cuối có dữ liệu).

## 2. Nhập pick
`import-preview` (không ghi pick) -> xem lỗi/dòng gần trùng -> `import-review ... --approve/--reject --reason "..."` -> `import-commit`. Import lại cùng file không sinh bản trùng. Ngày mơ hồ: truyền `--date-format dmy|mdy|ymd`. Hai người trùng tên: dùng `member_id`, không tự gộp. Pick rút/loại: `pick-status <pick_id> --status WITHDRAWN|DISQUALIFIED --reason "..."` (có audit, không xóa).

### 2b. Import file kết quả form khảo sát
File xuất từ form (cột `SN`, `Submitted on`, `Respondents`, "Bạn muốn chọn cổ phiếu…", "Bạn muốn chốt giá cổ phiếu…") nhập thẳng, không cần sửa tiêu đề: `python -m competition_engine import-preview -c <id> duong\dan\ket_qua_form.xlsx --create-members-by-name`.
- Một dòng nguồn có thể ra nhiều pick (ô nhiều mã tách theo dấu cách, phẩy, `;`, `&`, `/`, "và", xuống dòng). Preview in: số dòng nguồn, số pick sinh ra, số mã lạ và cảnh báo theo loại.
- Ngày vào lấy từ **ngày submit** (`Submitted on`), theo luật entry (vd PRIOR_FRIDAY_CLOSE: giá đóng cửa thứ Sáu gần nhất không muộn hơn ngày submit). Cột "chốt giá" chỉ lưu tham khảo trong ghi chú pick.
- Cảnh báo cần admin xem: `GUEST_MEMBER` (Guest User: ánh xạ bằng `--map "Guest User 12345=<member_id>"` nếu biết người), `MULTIPLE_SUBMISSIONS` (cùng tên gửi nhiều lần: giữ cả hai, admin quyết định rồi mới `pick-status` nếu cần), `EXCHANGE_UNRESOLVED` (form không có cột sàn; sàn điền từ `sync`, mã nào nguồn không biết sàn thì pick ở REVIEW_REQUIRED cho tới khi admin xác nhận).
- Mã lạ nằm trong dòng lỗi: sửa file nguồn rồi chạy lại (file mới = import mới; pick cũ báo DUPLICATE_EXISTING nhờ `external_pick_id` = `<SN>-<MÃ>`), hoặc `import-commit --allow-partial` để nhận phần hợp lệ trước.
- Dữ liệu thật của thành viên ở `competition_engine\var` (gitignored), không commit.

## 3. Quy trình kết thúc cuộc thi
1. Xác nhận ngày kết thúc, năm, rule version đã duyệt (`rules-approve`).
2. `sync` lần cuối; đảm bảo `data_quality` không còn lỗi chưa giải thích.
3. `calculate -c <id>`; `inspect` các pick PENDING/REVIEW_REQUIRED; xử lý từng pick: có dữ liệu thì sync lại; hoặc `pick-resolve <pick_id> --reason "..."` / `pick-status` (lý do bắt buộc).
4. `finalize -c <id> --check` liệt kê điều kiện còn thiếu (rule approved, run SUCCEEDED, không còn pick PENDING/REVIEW chưa xử lý).
5. **Sao lưu `competition_engine\var`**, rồi `finalize -c <id> --reason "..."`. Snapshot FINALIZED không bị `calculate` ghi đè; có `manifest_hash`.
6. `export -c <id> --format zip` (chứa bảng xếp hạng, pick input, luật, chất lượng dữ liệu, nguồn giá, metadata); `verify -c <id>` kiểm manifest.
7. Sửa sai sau finalize: `correct -c <id> --run <run_id> --reason "..." --approved-by "..."` tạo snapshot thay thế, giữ bản cũ.

## 4. Xử lý sự cố
| Hiện tượng | Nguyên nhân thường gặp | Xử lý |
|---|---|---|
| `PROVIDER_ERROR` / "Nguồn từ chối truy cập (HTTP 403/429...)" | API VND chặn/giới hạn tần suất | Không vượt rào. Chờ rồi thử lại; hoặc dùng `--provider csv` với dữ liệu admin cấp; hoặc `--cache-mode offline` nếu đã có cache |
| "Chế độ offline: không có bản cache" | Chưa từng sync online cho cửa sổ đó | Chạy một lần với `--cache-mode write` |
| `SECURITY_NO_DATA` | Mã sai/chưa niêm yết/nguồn không có | Kiểm tra mã và sàn trong pick; dùng CSV bổ sung |
| `MISSING_SESSION` / `ENTRY_PRICE_MISSING` | Nguồn thiếu dòng giá một số phiên | Không điền bằng giá ngày khác. Lấy bổ sung từ nguồn khác (CSV) hoặc để pick PENDING/REVIEW kèm lý do |
| `SUSPENDED_SESSIONS`, mã `stale` | Mã tạm ngừng giao dịch | Theo `max_stale_sessions`: STALE_PROVISIONAL hoặc REVIEW_REQUIRED. Với API VND không có cờ ngừng giao dịch: ghi `status=SUSPENDED` trong CSV nếu xác minh được |
| `UNIT_SUSPECT` | Giá bị tính nghìn đồng | Với CSV: `price_multiplier=1000`; với API: provider đã nhân 1000, báo bug nếu vẫn xuất hiện |
| `SUSPECTED_CORPORATE_ACTION` / `ADJUSTMENT_CHANGE_UNEXPLAINED` | Giá nhảy vượt biên độ/adjusted đổi mà sổ sự kiện không có | Đối chiếu thông báo HOSE/HNX; bổ sung vào `corporate_actions.csv` có nguồn; engine có thể đặt REVIEW_REQUIRED |
| `ACTIONS_COVERAGE_UNKNOWN` | Nguồn không đảm bảo sổ sự kiện đủ | Chấp nhận cho PRICE_RETURN (có cờ); TOTAL_RETURN cần xác minh thủ công |
| `INCOMPLETE_SESSION_EXCLUDED` | Chạy giữa phiên/trước 15:30 | Bình thường; chạy lại sau 15:30 |
| Hạng không khớp kỳ vọng | Sai rule version/entry_policy | Xem `inspect`: phiên vào, giá vào, lý do; so với RULEBOOK |
| Kết quả cũ đổi sau khi sync lại | Nguồn hiệu chỉnh dữ liệu | `data_revision`/`content_hash` đổi; run cũ vẫn tái lập được theo revision cũ; snapshot FINALIZED không đổi |

## 5. Sao lưu và khôi phục
- Sao lưu toàn bộ `competition_engine\var` (DB SQLite + cache thô) khi **đóng ứng dụng/không chạy lệnh ghi**: `Copy-Item -Recurse competition_engine\var D:\Backup\competition_var_<ngày>`. Lưu cả file `.db-wal`/`.db-shm` nếu có (hoặc sao lưu sau khi mọi lệnh đã kết thúc).
- Khôi phục: đóng lệnh đang chạy, chép lại thư mục `var`, chạy `python -m competition_engine status` rồi `verify`.
- Không commit `var/` (đã gitignore). Chỉ `data/competition/demo/` và `demo-final/` được commit.

## 6. Dữ liệu thật và công khai
Site là tĩnh và công khai: **không `publish` dữ liệu thật của thành viên lên site công khai** trừ khi chủ ý (cờ `--include-real`) và đã có quyết định về quyền riêng tư. Kết quả thật chỉ ở `var/` và file export.
