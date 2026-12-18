# Hướng dẫn chạy cuộc thi THẬT trên máy Windows (cho người không rành kỹ thuật)

Thể lệ đã chốt (18/12/2026): kỳ thi kết thúc **31/12/2026**; **giá vào = giá đóng cửa đúng ngày submit** (ngày nghỉ → phiên kế tiếp); xếp hạng theo **lợi suất tuyệt đối**; so sánh với **VNINDEX** (chỉ để tham khảo, không dùng xếp hạng); giá lấy từ nguồn **Widata**. Dữ liệu nhập là **file XLSX/CSV xuất từ form khảo sát**.

Tài liệu kỹ thuật chi tiết: [RUNBOOK.md](RUNBOOK.md) (xử lý sự cố), [RULEBOOK.md](RULEBOOK.md) (tham số luật). File này chỉ nói cách chạy từng bước.

---

## 0. Đọc trước: DỮ LIỆU THẬT KHÔNG ĐƯỢC LÊN GITLAB/GITHUB

Danh sách thành viên và pick của họ là dữ liệu riêng tư. Repo này công khai ra website, nên:

- **KHÔNG** `git add`, commit, push các thư mục/tệp: `competition_engine\var\` (DB, file import, log, sao lưu, export), `data\competition\_real\` (dữ liệu xuất cho trang xem), mọi file `.xlsx` `.csv` `.db` `.zip` của cuộc thi thật. Các thư mục này **đã được `.gitignore` chặn**, nên lệnh `git add .` bình thường sẽ bỏ qua. Đừng dùng `git add -f` (ép thêm) với chúng.
- Kiểm tra trước khi commit bất kỳ việc gì khác: `git status` **không được** hiện `_real`, `var`, tên file xlsx/csv của cuộc thi. Nếu thấy, dừng lại và hỏi người phụ trách kỹ thuật.
- Chỉ thư mục `data\competition\demo\` và `demo-final\` (dữ liệu giả AAA, BBB...) là được phép commit.
- **Công bố kết quả cho thành viên** (bảng xếp hạng thật) là quyết định của người dùng, không tự động. Nếu muốn công bố: xuất ảnh chụp bảng xếp hạng, hoặc file Excel đã duyệt (mục 9), rồi gửi có chủ đích. Không đưa thư mục `_real` lên GitLab/GitHub Pages/site fisc.vn. Muốn làm trang công khai có tên thật cần quyết định riêng và thiết kế riêng (ví dụ ẩn tên), không nằm trong tài liệu này.

### Ai được thấy gì

| Dữ liệu | Nằm ở đâu | Ai thấy | Lên git/site? |
|---|---|---|---|
| DB cuộc thi, file form gốc đã import, log | `competition_engine\var\` | Chỉ người dùng máy này (admin) | Không, tuyệt đối |
| Dữ liệu xuất cho trang xem (tên + pick + xếp hạng thật) | `data\competition\_real\` | Admin, qua `http://localhost:8000` trên chính máy này (server chỉ nghe 127.0.0.1) | Không, tuyệt đối |
| File Excel/zip xuất (kết quả chốt) | `competition_engine\var\exports\` | Admin; gửi cho ai là quyết định của admin | Không (gửi thủ công có chủ đích) |
| Bản sao lưu | `%USERPROFILE%\Backups\competition` (mặc định) | Admin | Không; để ngoài repo |
| Demo (dữ liệu giả AAA..III, năm 2030) | `data\competition\demo\` | Mọi người (đã công khai) | Có (là demo, nhãn DEMO) |
| Thành viên cuộc thi | không có truy cập hệ thống | Chỉ thấy cái admin chủ động gửi (ảnh/Excel) | Không |

---

## 1. Chuẩn bị máy (làm một lần)

1. Cài Python 3.12 trở lên (https://www.python.org/downloads/, nhớ tích "Add python.exe to PATH") và Git.
2. Mở PowerShell **trong thư mục repo/worktree chứa nhánh này** (VS Code: Terminal > New Terminal). Ví dụ `cd D:\Github\Repo-phan-tich-nganh\AI-dashboard-masterplan-cuoc-thi`.
3. Cài thư viện đọc Excel: `python -m pip install openpyxl`.
4. Nếu PowerShell báo "running scripts is disabled": chạy một lần `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (trả lời Y), hoặc chạy từng script kiểu `powershell -ExecutionPolicy Bypass -File competition_engine\scripts\<ten>.ps1`.
5. Tạo thư mục để để file form: `New-Item -ItemType Directory -Force competition_engine\var\input`.

Mọi lệnh bên dưới gõ tại thư mục gốc repo. Các script `setup_real`, `daily_update`, `backup` có `-WhatIf` (chỉ in việc sẽ làm, không làm); mọi script xem được mô tả bằng `Get-Help .\competition_engine\scripts\<ten>.ps1` để xem mô tả.

## 2. Xuất file từ form

1. Từ công cụ form khảo sát, xuất ra **Excel (.xlsx)** hoặc CSV, giữ nguyên tiêu đề cột (SN, Submitted on, Respondents, câu hỏi "Bạn muốn chọn cổ phiếu...").
2. Lưu vào `competition_engine\var\input\` (ví dụ `form_dot1.xlsx`). Đừng sửa tay nội dung. Mỗi lần xuất mới, lưu file mới (đổi tên có ngày) và import lại: hệ thống nhận ra pick đã có và không tạo trùng.
3. Đừng để file này ở thư mục khác trong repo hay gửi qua kênh công khai.

## 3. Dựng cuộc thi (làm một lần)

```powershell
competition_engine\scripts\setup_real.ps1
```

Script tạo DB, tạo cuộc thi từ `sample\rules_2026_draft.json` (đến 31/12/2026, benchmark VNINDEX, giá vào = đóng cửa ngày submit) và **luật NHÁP**. Nó **không** tự duyệt luật. Bạn làm tiếp:

1. Đọc lại tham số thể lệ (`docs\RULEBOOK.md`). Còn để trống: ngày bắt đầu và hạn nộp. Để trống vẫn chạy; nhưng **chốt ngày trước khi nhập pick thật** (công cụ chưa có lệnh sửa ngày sau khi tạo). Điền bằng `-StartDate 2026-xx-xx -SubmissionDeadline 2026-xx-xx` ở lần chạy đầu.
2. Khi chắc chắn thể lệ đúng, **tự gõ** lệnh duyệt (script in sẵn):
   `python -m competition_engine rules-approve -c cuoc-thi-chon-co-phieu-2026 --version 1 --by "Tên bạn" --reason "Theo thể lệ ngày ..."`
   Chưa duyệt thì kết quả luôn mang nhãn DRAFT (nháp), không phải chính thức.

## 4. Nhập pick từ file form

```powershell
competition_engine\scripts\import_survey.ps1 -File competition_engine\var\input\form_dot1.xlsx -DateFormat dmy -CreateMembersByName
```

(`-DateFormat dmy` = ngày/tháng/năm; bắt buộc khi file có ngày như 05/12/2026. `-CreateMembersByName` = tự tạo thành viên theo tên. Hai người trùng tên: dùng `-MapFile`, xem phía dưới.)

Script **chỉ xem trước**, chưa ghi pick nào. Nó liệt kê:

- **Lỗi** (mã lạ, ngày hỏng...): sửa nguồn hoặc quyết định bỏ dòng (`--allow-partial`).
- **Cần review** (gần trùng...): với mỗi dòng gõ `import-review ... --approve` hoặc `--reject` kèm lý do (script in sẵn lệnh).
- **Cảnh báo không chặn:**
  - `GUEST_MEMBER` (Guest user ...): khách vãng lai, hệ thống coi mỗi tên là một thành viên riêng. Biết là ai thì lập file ánh xạ `{"Guest user 1234": "ten-thanh-vien"}` rồi chạy lại với `-MapFile`.
  - `MULTIPLE_SUBMISSIONS`: một người nộp nhiều lần. Hệ thống **giữ hết**, admin quyết theo thể lệ; pick nào không tính thì sau khi commit gõ `pick-status <pick_id> --status WITHDRAWN --reason "..."` (xem mã pick bằng `inspect`).
  - `EXCHANGE_UNRESOLVED`: bình thường (form không có cột sàn; sàn điền khi tải giá).

Khi đã hài lòng, **tự gõ** lệnh script in ra:
`python -m competition_engine import-commit IMP-xxxxxxxx --date-format dmy --create-members-by-name`

Chạy lại script với cùng file không sinh bản trùng. Giá khai trong form **không dùng**: giá vào luôn lấy từ giá đóng cửa đúng ngày submit.

## 5. Lần cập nhật đầu tiên (tải giá, tính, xuất)

```powershell
competition_engine\scripts\daily_update.ps1 -Force
```

Gồm 3 bước: tải giá (Widata/VND), tính kết quả, xuất ra `data\competition\_real\`. `-Force` bỏ kiểm tra giờ (dùng khi chạy tay ngoài giờ sau phiên). Đọc dòng "vấn đề dữ liệu: N lỗi": **có lỗi thì chưa tin kết quả**, xem tab "Dữ liệu & Chất lượng" và mục 4 của `docs\RUNBOOK.md`. Mã thoát 2 = chạy xong nhưng dữ liệu giá có lỗi. Nguồn giá chặn hoặc lỗi mạng thì script dừng, không đăng kết quả cũ như mới.

## 6. Xem trên máy mình

```powershell
competition_engine\scripts\serve_local.ps1
```

Mở link in ra: `http://localhost:8000/Cuoc-thi-chon-co-phieu/index.html?base=_real`. (Trang demo công khai vẫn là link không có `?base=_real`.) Tắt bằng Ctrl+C. Trang phải **không** có nhãn DEMO; trạng thái PROVISIONAL (tạm tính) hoặc DRAFT (nếu luật chưa duyệt). Server chỉ nghe trên máy này.

## 7. Tự cập nhật hằng ngày (Task Scheduler)

`daily_update.ps1` tự bỏ qua: cuối tuần, trước 15:45 giờ Việt Nam, và sau ngày kết thúc cuộc thi. Nên hẹn **16:00 thứ Hai đến thứ Sáu**. Chạy lại nhiều lần trong ngày vô hại (sync báo "không đổi"). Log: `competition_engine\var\logs\daily_YYYYMMDD.log`.

Mở PowerShell (không cần quyền Admin), sửa đường dẫn rồi dán:

```powershell
$repo = "D:\Github\Repo-phan-tich-nganh\AI-dashboard-masterplan-cuoc-thi"
$act  = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$repo\competition_engine\scripts\daily_update.ps1`"" -WorkingDirectory $repo
$trg  = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At 16:00
$set  = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName "CuocThiCoPhieu_DailyUpdate" -Action $act -Trigger $trg -Settings $set
```

Hoặc dùng `schtasks` (không có tùy chọn "chạy bù khi máy tắt"):

```powershell
schtasks /Create /TN "CuocThiCoPhieu_DailyUpdate" /SC WEEKLY /D MON,TUE,WED,THU,FRI /ST 16:00 /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"D:\Github\Repo-phan-tich-nganh\AI-dashboard-masterplan-cuoc-thi\competition_engine\scripts\daily_update.ps1\"" /F
```

Ghi chú: máy phải bật và đăng nhập tại 16:00 (hoặc dùng `-StartWhenAvailable` để chạy bù khi bật máy). Đồng hồ Windows nên đúng múi giờ Việt Nam; script tự đổi giờ sang giờ Việt Nam để kiểm tra. Xóa lịch: `Unregister-ScheduledTask -TaskName CuocThiCoPhieu_DailyUpdate -Confirm:$false`. Dùng nhánh nào cũng phải để nhánh đó được checkout đúng thư mục `$repo`.

Nên chạy `competition_engine\scripts\backup.ps1` mỗi tuần (hoặc sau mỗi lần import).

## 8. Chốt kết quả (từ ngày đầu 2027)

Kỳ kết thúc 31/12/2026 (thứ Năm). Các việc:

1. Sau 15:45 ngày 31/12/2026 đảm bảo bản cập nhật cuối đã chạy (tự động, hoặc tay `daily_update.ps1 -Force`). Từ 1/1/2027 `daily_update.ps1` tự dừng vì đã quá ngày kết thúc.
2. Kiểm tra điều kiện: `competition_engine\scripts\finalize_real.ps1`. Script chỉ **kiểm tra**; nếu thiếu gì nó liệt kê (pick còn PENDING/REVIEW cần xử lý có lý do, luật chưa duyệt, import chưa xong...). Xử lý xong chạy lại tới khi báo "ĐỦ điều kiện".
3. Sao lưu: `competition_engine\scripts\backup.ps1 -Dest D:\Backup`.
4. **Finalize thật (tự gõ tay, không hoàn tác được):**
   `python -m competition_engine finalize --reason "Chốt kết quả cuộc thi 2026"`
5. Kiểm: `python -m competition_engine verify` phải báo KHỚP. Xuất: `python -m competition_engine export --format zip --out competition_engine\var\exports` (gồm bảng xếp hạng, pick, luật, chất lượng dữ liệu, nguồn giá, mã băm).
6. Sau finalize không sửa được pick/luật; chỉ sửa sai kết quả bằng lệnh `correct` (tạo snapshot thay thế, giữ bản cũ). Xem `docs\RUNBOOK.md` mục 3.

## 9. Công bố cho thành viên (quyết định của người dùng)

Hệ thống **không** tự công bố. Khi người dùng quyết định, các cách an toàn:
- Chụp ảnh bảng xếp hạng từ trang xem local (`?base=_real`) sau khi finalize (nhãn OFFICIAL).
- Gửi file Excel/zip trong `var\exports\` (đã được duyệt, có mã băm xác minh).
- Chỉ công bố tên/hạng theo cách thành viên đã đồng ý (kiểm tra quy định riêng tư của cuộc thi).

Không đưa `data\competition\_real` hoặc `var` lên GitLab/GitHub, website fisc.vn hay bất kỳ nơi công khai nào.

---

## Bảng lệnh nhanh

| Việc | Lệnh |
|---|---|
| Dựng lần đầu | `competition_engine\scripts\setup_real.ps1` |
| Xem trước file form | `competition_engine\scripts\import_survey.ps1 -File <file> -DateFormat dmy -CreateMembersByName` |
| Cập nhật tay | `competition_engine\scripts\daily_update.ps1 -Force` |
| Xem trên máy | `competition_engine\scripts\serve_local.ps1` |
| Sao lưu | `competition_engine\scripts\backup.ps1 [-Dest D:\Backup] [-Zip]` |
| Kiểm điều kiện chốt | `competition_engine\scripts\finalize_real.ps1` |
| Tình trạng DB | `python -m competition_engine status` |
| Xem một pick | `python -m competition_engine inspect --pick <pick_id>` |

## Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| "running scripts is disabled" | Mục 1, bước 4 |
| "Không tìm thấy Python" | Cài Python, bật "Add to PATH", mở lại PowerShell |
| "Thiếu thư viện đọc Excel" | `python -m pip install openpyxl` |
| Trang `?base=_real` báo "Chưa có dữ liệu" | Chưa chạy `daily_update.ps1 -Force` |
| sync thất bại / nguồn từ chối truy cập | Đợi rồi chạy lại. Nếu cần tính lại bằng dữ liệu đã tải: `daily_update.ps1 -Force -SkipSync`. Chi tiết `docs\RUNBOOK.md` mục 4 |
| "Thư mục xuất KHÔNG nằm trong .gitignore" | Đừng dùng `-Out` trỏ vào thư mục khác trong repo; dùng mặc định hoặc thư mục ngoài repo |
| "Đang có một lần daily_update khác chạy" | Đợi vài phút; nếu máy từng tắt đột ngột, xóa `competition_engine\var\logs\daily_update.lock` |

## Đưa kết quả thật lên site công khai (đã được người dùng đồng ý 18/12/2026, với tên rút gọn)

```powershell
python -m competition_engine publish --include-real --anonymize-names --out data/competition -c cuoc-thi-2026
```

`--anonymize-names` rút gọn tên ("Trần Minh Anh" → "Trần M. A."), thay "Guest User NNNNN" bằng "Khách ẩn danh N" và đổi `member_id` (vốn chứa tên) thành `TV-NN`; lệnh tự dừng nếu còn sót tên gốc. Không có cờ này, `publish --include-real` vào thư mục `data/` bị từ chối. Sau đó commit `data/competition/cuoc-thi-2026/view.json` và `index.json` rồi push như thường. Mỗi lần cập nhật số liệu (`daily_update`), chạy lại lệnh này nếu muốn bản công khai cập nhật.

## Sửa ngày bắt đầu / hạn nộp / ngày kết thúc sau khi đã tạo cuộc thi

```powershell
python -m competition_engine update-competition -c cuoc-thi-2026 --deadline 2026-10-06 --reason "Lý do"
python -m competition_engine rules-draft -c cuoc-thi-2026 --set entry_policy=SAME_DAY_CLOSE --set ranking_metric=RAW_RETURN --set return_basis=PRICE_RETURN --set benchmark_basis=PRICE
python -m competition_engine rules-approve -c cuoc-thi-2026 --version <số version mới> --by "Admin" --reason "..."
```

Lệnh ghi audit `UPDATE_DATES`, không dùng được khi cuộc thi đã FINALIZED. Thể lệ đã duyệt chứa các ngày này nên bị khóa: phải `rules-draft` (nhớ truyền lại các `--set` cũ) rồi `rules-approve` version mới rồi `calculate` lại. Hạn nộp tính cả ngày đó: pick nộp sau hạn bị INELIGIBLE.
