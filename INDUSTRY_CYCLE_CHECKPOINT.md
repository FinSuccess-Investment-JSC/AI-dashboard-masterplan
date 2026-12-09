# INDUSTRY CYCLE — CHECKPOINT

## 10/12/2026 (điều phối viên: main session)
- Đã làm: worktree `wt-cycle-rollout` (nhánh `industry-cycle-rollout` từ origin/main), MASTER_PLAN + PROGRESS (26 ngành trong hàng đợi, 6 trang ngoài phạm vi có lý do).
- Đang chạy (Sonnet, nền): E1 builder+schema+pilot Thép · E2 market fetch + backtest theo pha · U1 UI chung + tự gắn tab · 6 data scout (Cảng biển, Hàng không, Vận tải biển, Dầu khí, Phân bón, Nhựa) → ghi `data/raw/cycle/<key>/series/*.json` + `RESEARCH.md`.
- Next: khi E1 xong SCHEMA + steel → launch agent cấu hình/triển khai từng ngành (đọc RESEARCH.md của scout nếu có); scout đợt 2: Đường, Chăn nuôi, Dệt may, Ô tô, Xây dựng, VLXD, BĐS, BĐS KCN; đợt 3: nhóm B/C.
- Quy ước: agent KHÔNG git; điều phối viên commit theo nhóm, rebase origin/main, prepare_release 1 lần, Draft MR, KHÔNG merge main khi chưa có duyệt của người dùng.

## 10/12/2026 — cập nhật giữa đêm
- Xong: E1 (builder `scripts/sector_cycle_build.py`, `cycle_adapters.py`, `data/cycle/SCHEMA.md`, pilot Thép: 3 view, 6 chỉ báo, validation 3 supported/21 weak/6 insufficient). Scout xong: fertilizer, port, aviation, oil, construction, textile, livestock, plastic, re, auto, kcn.
- Đang chạy: E2 (market+backtest), U1 (UI), impl port/aviation/oil/fertilizer/construction/textile, scout ship/sugar/construction_materials/rubber/chloralkali/agri/seafood.
- Việc điều phối: có 2 script fetch trùng (`fetch_sector_cycle_market.py` của E1, `fetch_cycle_market.py` của E2) → chọn 1 sau khi E2 xong. Inbox WiData dùng chung ở repo chính (`AI-dashboard-masterplan/data/raw/wi/.inbox/`).
- Next: impl livestock/plastic/re/auto/kcn khi có slot; scout nhóm B/C còn lại (Bán lẻ, Ngân hàng, Sữa, Bia, Dược, Viễn thông); gắn UI vào 26 trang khi U1 xong; chạy research; QA; prepare_release; Draft MR.


## 10/12/2026 (cuối đợt)
- 26 trang/25 cấu hình có dữ liệu chu kỳ thật; UI chung gắn 25 trang (Bank: blocker iframe).
- Việc tiếp: chạy prepare_release, commit, Draft MR (không merge khi chưa duyệt); sau MR: Hàng không regime_flags, builder gross null, bảng mục 05, UI Bank ở repo bank-dashboard.
