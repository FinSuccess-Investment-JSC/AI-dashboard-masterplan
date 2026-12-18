# Project instructions

## Repo ở GitLab công ty (từ 02/12/2026)
- Repo nguồn nằm ở **gitlab.fisc.vn** (group `finsuccess`): `origin` phải là GitLab. Trước khi sửa `git pull origin main`, xong `git push origin main`. **Không đẩy lên GitHub** (GitHub chỉ còn phục vụ website; main bị khóa ghi, đẩy vào sẽ báo GH013).
- Clone mới: `git clone https://gitlab.fisc.vn/finsuccess/AI-dashboard-masterplan.git`. Nếu `git remote -v` còn trỏ github.com thì đổi: `git remote set-url origin https://gitlab.fisc.vn/finsuccess/AI-dashboard-masterplan.git`.
- Không dùng `gh`/PR GitHub; dùng Merge Request trên GitLab. CI chạy bằng `.gitlab-ci.yml` (GitHub Actions đã tắt).

## Nhật ký chuyên viên ngành (người dùng chốt 11/12/2026)
- Tab lớn "Nhật ký chuyên viên" cuối thanh tab mọi trang ngành có `nav.majortabs` (hash `#mtj`). Nguồn duy nhất `assets/sector-journal.js`; `python scripts/sync_sector_journal.py` chép vào `<Ngành>/app/` và nạp cuối `<body>` (ngành mới phải chạy lại; `--check` để kiểm). Dữ liệu `<Ngành>/journal.json`.
- Tín hiệu tự động (11/12/2026): `config/sector-journal.json` khai từng ngành — chuỗi giá (`key` trong `data/daily-data.js` hoặc `file`+`path` trong JSON ngành, `freq`, `back`, ngưỡng `day`/`week`) và báo cáo dự báo (`outlooks`). Đang có tín hiệu giá/số liệu ở mọi ngành có tab trừ Viễn thông, BĐS KCN (chỉ theo dõi báo cáo quý), Xi măng, Sector-Intelligence; `yoy:true` cho sản lượng/doanh số tháng. Gồm Dầu khí, Cao su, Phân bón, Nông nghiệp, Thép, Vận tải biển, Cảng biển, Dệt may, Cá tra, Tôm, Chăn nuôi, Đường, Điện, Xây dựng, VLXD, Sữa. Ngành chưa có chuỗi giá trong `data/` thì chưa khai. Script đồng bộ nhận mọi `<nav class="majortabs …">`.
- Năm loại: Short note · Biến động giá & số liệu · Báo cáo & dự báo · Tin đồn · Tổng hợp tuần. Analyst mở khóa bằng token GitLab (quyền api trên repo này) để viết/sửa/xóa/duyệt, ghi qua GitLab Files API.
- AI soạn nháp (`status:"draft"`, chỉ analyst thấy, bấm Duyệt mới đăng; không bao giờ tự đăng): job `sector-journal` (SCHED=journal 8:30/16:30, SCHED=weekly thứ Hai 8:00) chạy `scripts/sector_journal_scan.py` (ngưỡng ở `config/sector-journal.json`: giá biến động mạnh, kỳ mới của EIA STEO/OPEC MOMR/IEA OMR/OPEC+) rồi Claude theo `updates/sector-journal-routine.md`. Hiện cấu hình Dầu khí; ngành khác thêm khóa trong config.

## Chế độ chỉ xem trong website tổng (05/12/2026)
- fisc.vn (terminal, mục Ngành) gắn `?fisc_mode=view` vào URL iframe cho thành viên hạng Vàng, `?fisc_mode=full` cho Kim cương. Chỉ xem: cuộn, chuyển ngành (thanh ngành, Tra cứu ngành), tab, sub-tab, tab mô hình kinh doanh, nhóm/mục lục tab Chính sách, Mục lục ☰, link "→" mục tiếp theo, Gọn/Đầy đủ, `<details>`, ⓘ; khóa thao tác chart/bản đồ, Bảng, Phóng to, Ghép, CSV, Chia sẻ ảnh, bảng, Bố cục, ⌘K, sáng/tối, Khách/Analyst. Cùng cách làm với Stock dashboard (`_template/view-only.js` bên repo nguồn Stock).
- Nguồn duy nhất `assets/view-only.js`; `python scripts/sync_view_only.py` chép vào `<Ngành>/app/` và nạp nó đầu tiên trong `<head>` mọi trang (rồi chạy `prepare_release.py`). **Ngành/trang mới phải chạy lại script này**; `--check` để kiểm. Vùng điều hướng mới cần bấm được thì thêm selector vào `ZONES`/`ITEMS` trong file đó.
- Ngân hàng, Bảo hiểm, Chứng khoán: `site-navigation.js` chuyển tiếp `fisc_mode=view` vào iframe bank-dashboard; bên bank-dashboard tự xử lý (chưa có thì phần trong iframe vẫn tương tác được). Đây là giới hạn giao diện: link công khai mở thẳng vẫn dùng đầy đủ.


- **Dữ liệu Wi (người dùng chốt 26/10/2026):** được dùng lại WiMCP/WiData/Wifeed cho mọi dashboard (bỏ lệnh cấm ngoài Bank ngày 16/10/2026). Các script nguồn công khai (`scripts/build_sector_public.py`, `scripts/fetch_public_fs.py`) vẫn giữ làm nguồn bổ sung/đối chiếu.


Before changing sector dashboards, read [DASHBOARD_WORKFLOW.md](DASHBOARD_WORKFLOW.md) and follow its shared chart annotation, data classification and QA rules. Use shared assets in `assets/` for consistent behavior. Preserve visible data limitations and existing data when doing UI-only changes.

For design, color and typography changes, read [DESIGN_RULES.md](DESIGN_RULES.md). Apply the shared FinSuccess theme in `assets/fin-success-theme.css` across the hub and all sector dashboards.

Read `AI_WORKSPACE/README.md` and current status/task/update notes when available. Do not overwrite unrelated user edits.

`AI_WORKSPACE/` is not part of this repository: it is the private repository `FinSuccess-Investment-JSC/AI-dashboard-notes`, cloned into `AI_WORKSPACE/`. If the folder is missing (new machine or cloud session such as claude.ai/code), clone it there before starting. After changing notes, commit and push that repository too.

The user's standing preferences for this project live in `AI_WORKSPACE/claude-memory/` (start from `MEMORY.md`). When no Claude project memory is loaded for this folder (cloud session, new machine), read those files first and follow them like memory; when a preference changes, update the file there and push the notes repository. In a cloud session without a real browser, state that visual/browser QA was not done instead of claiming it passed.

Hydro reservoir data (Điện dashboard): EVN's reservoir site blocks non-Vietnamese IPs, so no cloud job can fetch it. Since 28/10/2026 a launchd job on the user's Mac (`com.finsuccess.sector.vn-runner`, 06:40 and 18:40, separate clone `~/FinSuccess-runner/AI-dashboard-masterplan`) runs `scripts/hydro_capture_run.sh` automatically. At the start of a local session still check the newest file in `data/raw/evn-reservoirs/`; if it is more than 3 days old (the Mac was off), check `~/FinSuccess-runner/sector-vn-runner.log` and run `bash scripts/hydro_capture_run.sh` (it backfills every missing day, also refreshes the Foreign Investment Agency FDI and Hanoi Department of Construction prices, which block GitHub IPs too, and publishes) and mention the result briefly. Skip this in cloud sessions.
